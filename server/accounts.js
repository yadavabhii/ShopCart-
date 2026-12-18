const express = require('express');
const {mountExtras,initExtras}=require('./storeExtras');
const { rateLimit } = require('express-rate-limit');
const crypto = require('node:crypto');
const { User, Session } = require('./accountModels');
const { token, digest, validEmail, validPassword, hashPassword, verifyPassword, parseToken, productInput } = require('./accountSecurity');
const SESSION_MS = 8 * 60 * 60 * 1000;
const secure = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
const cookieName = secure ? '__Host-shopcart_session' : 'shopcart_session';
const cookieOptions = { httpOnly: true, secure, sameSite: 'lax', path: '/' };
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const publicUser = u => ({ id: String(u._id), name: u.name, email: u.email, role: u.role });
const allowedOrigin = () => String(process.env.CLIENT_ORIGIN || 'http://localhost:3000').replace(/\/$/, '');
const originAllowed = req => req.get('Origin') === allowedOrigin();
function originGuard(req, _res, next) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !originAllowed(req)) return next(fail('Request origin not allowed.', 403));
  next();
}
function noStore(_req, res, next) { res.set('Cache-Control', 'private, no-store'); next(); }
async function optionalAccount(req, _res, next) {
  const raw = parseToken(req.headers.cookie, cookieName);
  if (raw) {
    const session = await Session.findOne({ tokenHash: digest(raw), expiresAt: { $gt: new Date() } }).lean();
    if (session) {
      const user = await User.findById(session.userId).select('name email role').lean();
      if (user) { req.account = user; req.sessionId = session._id; }
    }
  }
  next();
}
function requireAccount(req, _res, next) { if (!req.account) return next(fail('Please sign in.', 401)); next(); }
function requireAdmin(req, _res, next) { if (req.account?.role !== 'admin') return next(fail('Administrator access required.', 403)); next(); }
async function beginSession(req, res, user) {
  const previous = parseToken(req.headers.cookie, cookieName);
  if (previous) await Session.deleteOne({ tokenHash: digest(previous) });
  const raw = token();
  await Session.create({ tokenHash: digest(raw), userId: user._id, expiresAt: new Date(Date.now() + SESSION_MS) });
  res.cookie(cookieName, raw, { ...cookieOptions, maxAge: SESSION_MS });
  return publicUser(user);
}
function orderView(o) {
  return {shipmentStatus:o.shipmentStatus||'placed', id: String(o._id), items: o.items, amount: o.amount, currency: o.currency, mode: o.mode, status: o.status, createdAt: o.createdAt, paymentId: o.paymentId };
}
function mountAccounts(app, Product, Order) {
  const auth = express.Router();
  const attempts = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many authentication attempts. Try again later.' } });
  auth.use(noStore, originGuard);
  auth.post('/register', attempts, async (req, res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80 || !validEmail(email) || !validPassword(password)) throw fail('Enter a valid name, email and password of 15–128 characters.');
    const hashed = await hashPassword(password);
    let user;
    try { user = await User.create({ name: name.trim(), email: email.trim().toLowerCase(), passwordHash: hashed, role: 'customer' }); }
    catch (e) { if (e.code === 11000) throw fail('Unable to create account with these details.', 409); throw e; }
    res.status(201).json({ user: await beginSession(req, res, user) });
  });
  auth.post('/login', attempts, async (req, res) => {
    const { email, password } = req.body || {};
    if (!validEmail(email) || typeof password !== 'string' || password.length > 128) throw fail('Invalid email or password.', 401);
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!await verifyPassword(password, user?.passwordHash)) throw fail('Invalid email or password.', 401);
    res.json({ user: await beginSession(req, res, user) });
  });
  auth.get('/me', optionalAccount, (req, res) => res.json({ user: req.account ? publicUser(req.account) : null }));
  auth.post('/logout', optionalAccount, async (req, res) => {
    if (req.sessionId) await Session.deleteOne({ _id: req.sessionId });
    res.clearCookie(cookieName, cookieOptions);
    res.json({ ok: true });
  });
  app.use('/api/auth', auth);
  app.get('/api/my-orders', noStore, optionalAccount, requireAccount, async (req, res) => {
    const orders = await Order.find({ userId: req.account._id }).sort({ createdAt: -1 }).limit(100).select('items amount currency mode status createdAt paymentId shipmentStatus').lean();
    res.json(orders.map(orderView));
  });
  // Only attach account ownership to new orders. Never trust a client-supplied user ID.
  app.post('/api/orders', noStore, optionalAccount, (req, _res, next) => {
    if (req.account && !originAllowed(req)) return next(fail('Request origin not allowed.', 403));
    next();
  });
  const admin = express.Router();
  admin.use(noStore, originGuard, optionalAccount, requireAccount, requireAdmin);
  admin.get('/orders', async (_req, res) => {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(100).select('items amount currency mode status createdAt paymentId shipmentStatus').lean();
    res.json(orders.map(orderView));
  });
  admin.post('/products', async (req, res) => {
    const data = productInput(req.body);
    for (let i = 0; i < 5; i++) {
      try {
        const p = await Product.create({ id: crypto.randomInt(300000, 1000000000), ...data });
        return res.status(201).json(p);
      } catch (e) { if (e.code !== 11000) throw e; }
    }
    throw fail('Could not allocate product ID. Try again.', 409);
  });
  const productId = req => { const id = Number(req.params.id); if (!Number.isSafeInteger(id) || id < 1) throw fail('Invalid product ID.'); return id; };
  admin.put('/products/:id', async (req, res) => {
    const p = await Product.findOneAndUpdate({ id: productId(req) }, { $set: productInput(req.body) }, { new: true, runValidators: true });
    if (!p) throw fail('Product not found.', 404);
    res.json(p);
  });
  admin.delete('/products/:id', async (req, res) => {
    const p = await Product.findOneAndDelete({ id: productId(req) });
    if (!p) throw fail('Product not found.', 404);
    res.json({ ok: true });
  });
  app.use('/api/admin', admin);
  mountExtras(app,Product,Order,{optionalAccount,requireAccount,requireAdmin,originGuard,noStore});
}
module.exports={mountAccounts,User,Session,initExtras};
