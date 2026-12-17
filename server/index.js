require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');
const crypto = require('node:crypto');
const { Product, Order } = require('./models');
const { fail, hash, signatureValid, priceOrder, validateCustomer, capturedPaymentMatches } = require('./payment');

const mode = process.env.PAYMENT_MODE || 'shopcart';
const keyId = process.env.RAZORPAY_KEY_ID || '';
const secret = process.env.RAZORPAY_KEY_SECRET || '';

if (!['demo', 'razorpay_test'].includes(mode)) throw Error('Only demo and Razorpay test mode are supported.');
if (mode === 'razorpay_test' && (!keyId.startsWith('rzp_test_') || !secret)) throw Error('Set Razorpay TEST credentials only.');

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000' }));
app.use(express.json({ limit: '32kb' }));
app.use('/api/orders', rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many requests. Try again in a minute.' } }));

async function gateway(path, body) {
  const response = await fetch('https://api.razorpay.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + Buffer.from(keyId + ':' + secret).toString('base64'), 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw fail('Razorpay test API could not complete the request.', 502);
  return response.json();
}
async function authorizedOrder(req) {
  const token = req.get('X-Order-Token');
  if (!mongoose.isValidObjectId(req.params.id) || !token || !/^[a-f0-9]{64}$/.test(token)) throw fail('Order not found.', 404);
  const order = await Order.findOne({ _id: req.params.id, tokenHash: hash(token) });
  if (!order) throw fail('Order not found.', 404);
  return order;
}
function publicOrder(order) {
  return { id: order.id, amount: order.amount, currency: order.currency, status: order.status, mode: order.mode, paymentId: order.paymentId, items: order.items };
}
async function markPaid(order, paymentId) {
  const updated = await Order.findOneAndUpdate({ _id: order._id, status: 'pending' }, { $set: { status: order.mode === 'demo' ? 'demo_paid' : 'test_paid', paymentId } }, { new: true });
  const result = updated || await Order.findById(order._id);
  if (result.paymentId !== paymentId) throw fail('Order already completed.', 409);
  return result;
}
app.get('/api/health', (_req, res) => res.json({ ok: mongoose.connection.readyState === 1, mode }));
app.get('/api/products', async (_req, res) => res.json(await Product.find().sort({ id: 1 }).select('-_id -__v').lean()));
app.post('/api/orders', async (req, res) => {
  const customer = validateCustomer(req.body.customer);
  const items = req.body.items;
  if (!Array.isArray(items) || items.length > 50) throw fail('Invalid cart.');
  const ids = items.map(i => i?.productId).filter(Number.isInteger);
  const products = await Product.find({ id: { $in: ids } }).lean();
  const { amount, lines } = priceOrder(items, products);
  const token = crypto.randomBytes(32).toString('hex');
  const order = new Order({ tokenHash: hash(token), items: lines, customer, amount, mode });
  if (mode === 'razorpay_test') {
    const gatewayOrder = await gateway('orders', { amount, currency: 'INR', receipt: order.id });
    if (gatewayOrder.amount !== amount || gatewayOrder.currency !== 'INR' || !gatewayOrder.id) throw fail('Invalid payment order.', 502);
    order.gatewayOrderId = gatewayOrder.id;
  }
  await order.save();
  res.status(201).json({ ...publicOrder(order), token, gatewayOrderId: order.gatewayOrderId, keyId: mode === 'razorpay_test' ? keyId : undefined });
});
app.post('/api/orders/:id/demo', async (req, res) => {
  const order = await authorizedOrder(req);
  if (mode !== 'demo' || order.mode !== 'demo') throw fail('Demo payments disabled.', 403);
  if (req.body.result !== 'success') throw fail('Simulated payment failed. No money was charged.');
  res.json(publicOrder(await markPaid(order, 'demo_' + order.id)));
});
app.post('/api/orders/:id/verify', async (req, res) => {
  const order = await authorizedOrder(req);
  if (mode !== 'razorpay_test' || order.mode !== mode) throw fail('Test payment verification unavailable.', 403);
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (razorpay_order_id !== order.gatewayOrderId || typeof razorpay_payment_id !== 'string' || !/^pay_[a-zA-Z0-9]+$/.test(razorpay_payment_id) || !signatureValid(order.gatewayOrderId, razorpay_payment_id, razorpay_signature, secret)) throw fail('Invalid payment signature.', 400);
  const payment = await gateway('payments/' + encodeURIComponent(razorpay_payment_id));
  if (!capturedPaymentMatches(payment, order)) throw fail('UPI payment is not captured or does not match the order.', 409);
  res.json(publicOrder(await markPaid(order, payment.id)));
});
app.post('/api/orders/:id/status', async (req, res) => {
  let order = await authorizedOrder(req);
  // Recovery from a missing checkout callback: use the authenticated gateway API.
  if (mode === 'razorpay_test' && order.mode === mode && order.status === 'pending') {
    const payments = await gateway('orders/' + encodeURIComponent(order.gatewayOrderId) + '/payments');
    const paid = payments.items?.find(p => capturedPaymentMatches(p, order));
    if (paid) order = await markPaid(order, paid.id);
  }
  res.json(publicOrder(order));
});
app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));
app.use((err, _req, res, _next) => {
  if (!err.status) console.error(err.name, err.code || '');
  res.status(err.status || 500).json({ error: err.status && err.status < 500 ? err.message : 'Server error. Check the backend console and configuration.' });
});
async function start() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopcart');
  await Promise.all([Product.init(), Order.init()]);
  const port = Number(process.env.PORT || 5000);
  app.listen(port, process.env.HOST || '127.0.0.1', () => console.log('ShopCart API ready on port ' + port + ' (' + mode + ')'));
}
start().catch(e => { console.error('Backend failed:', e.message); process.exitCode = 1; });
