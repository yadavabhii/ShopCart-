const crypto = require('node:crypto');
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
function rawSignatureValid(raw, signature, secret) {
  if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = crypto.createHmac('sha256', secret).update(raw).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}
function signatureValid(orderId,paymentId,signature,secret){return rawSignatureValid(orderId+'|'+paymentId,signature,secret);}
function priceOrder(items, products) {
  if (!Array.isArray(items) || !items.length || items.length > 50) throw fail('Invalid or empty cart.');
  const seen = new Set();
  let amount = 0;
  const lines = items.map(item => {
    if (!item || !Number.isInteger(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10 || typeof item.size !== 'string') throw fail('Invalid cart item.');
    const key = item.productId + ':' + item.size;
    if (seen.has(key)) throw fail('Duplicate cart line.');
    seen.add(key);
    const product = products.find(p => p.id === item.productId);
    if (!product || !product.sizes.includes(item.size)) throw fail('Product or size unavailable.');
    const unitAmount = Math.round(product.new_price * 100);
    if (!Number.isSafeInteger(unitAmount) || unitAmount <= 0) throw fail('Invalid product price.');
    amount += unitAmount * item.quantity;
    return { productId: product.id, name: product.name, size: item.size, quantity: item.quantity, unitAmount };
  });
  if (!Number.isSafeInteger(amount) || amount > 100000000) throw fail('Order amount exceeds configured catalog limit.');
  return { amount, lines };
}
function validateCustomer(c) {
  if (!c || typeof c !== 'object') throw fail('Delivery details required.');
  const result = {};
  for (const [key, max] of Object.entries({name:100,email:150,phone:10,address:300,city:100,pincode:6})) {
    if (typeof c[key] !== 'string' || !c[key].trim() || c[key].trim().length > max) throw fail('Invalid delivery field: ' + key);
    result[key] = c[key].trim();
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email) || !/^\d{10}$/.test(result.phone) || !/^[1-9]\d{5}$/.test(result.pincode)) throw fail('Enter a valid email, 10-digit phone and 6-digit PIN code.');
  return result;
}
function capturedPaymentMatches(payment, order) {
  return payment && typeof payment.id === 'string' && /^pay_[a-zA-Z0-9]+$/.test(payment.id) && payment.order_id === order.gatewayOrderId && payment.amount === order.amount &&
    payment.currency === order.currency && payment.status === 'captured' && payment.method === 'upi' && Number(payment.amount_refunded || 0) === 0;
}
module.exports = { fail, hash, signatureValid, rawSignatureValid, priceOrder, validateCustomer, capturedPaymentMatches };
