const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const token = () => crypto.randomBytes(32).toString('hex');
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const validEmail = value => typeof value === 'string' && value.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const validPassword = value => typeof value === 'string' && value.length >= 15 && value.length <= 128 && Buffer.byteLength(value, 'utf8') <= 512;
let active = 0;
async function derive(password, salt) {
  if (active >= 3) throw Object.assign(new Error('Authentication is busy. Try again shortly.'), { status: 429 });
  active++;
  try { return await scrypt(password, salt, 64, options); } finally { active--; }
}
async function hashPassword(password) {
  if (!validPassword(password)) throw Object.assign(new Error('Use a password of 15–128 characters.'), { status: 400 });
  const salt = crypto.randomBytes(16).toString('hex');
  const result = await derive(password, salt);
  return salt + ':' + result.toString('hex');
}
async function verifyPassword(password, encoded) {
  if (typeof password !== 'string' || password.length > 128 || Buffer.byteLength(password, 'utf8') > 512) return false;
  const valid = typeof encoded === 'string' && /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(encoded);
  // Same expensive derivation for a nonexistent account to reduce timing disclosure.
  const [salt, expected] = valid ? encoded.split(':') : ['0'.repeat(32), '0'.repeat(128)];
  const actual = await derive(password, salt);
  return crypto.timingSafeEqual(actual, Buffer.from(expected, 'hex')) && valid;
}
function parseToken(cookie, name) {
  const value = (cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  const raw = value?.slice(name.length + 1);
  return /^[a-f0-9]{64}$/.test(raw || '') ? raw : null;
}
function productInput(body) {
  const { name, category, image, new_price, old_price, sizes } = body || {};
  if (typeof name !== 'string' || !name.trim() || name.length > 150 || !['men', 'women', 'kid'].includes(category)) throw Object.assign(new Error('Provide a valid name and category.'), { status: 400 });
  if (typeof image !== 'string' || image.length > 1000 || !(/^product_\d+\.png$/.test(image) || /^https:\/\/[^\s]+$/.test(image))) throw Object.assign(new Error('Use an HTTPS image URL or an existing product_N.png asset.'), { status: 400 });
  if (!Number.isFinite(new_price) || new_price < 1 || new_price > 100000 || !Number.isFinite(old_price) || old_price < new_price || old_price > 100000) throw Object.assign(new Error('Enter valid INR prices; old price cannot be below selling price.'), { status: 400 });
  if (!Array.isArray(sizes) || !sizes.length || sizes.length > 15 || sizes.some(s => typeof s !== 'string' || !/^[\w -]{1,20}$/.test(s.trim()))) throw Object.assign(new Error('Enter valid sizes (letters, digits, spaces or hyphens).'), { status: 400 });
  return { name: name.trim(), category, image, new_price: Math.round(new_price * 100) / 100, old_price: Math.round(old_price * 100) / 100, sizes: [...new Set(sizes.map(s => s.trim()))] };
}
module.exports = { token, digest, validEmail, validPassword, hashPassword, verifyPassword, parseToken, productInput };
