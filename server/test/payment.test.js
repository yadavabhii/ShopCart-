const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { priceOrder, validateCustomer, signatureValid, capturedPaymentMatches } = require('../payment');
const products = [{ id: 1, name: 'Top', sizes: ['M', 'L'], new_price: 499.50 }];
test('authoritative price ignores client price', () => assert.equal(priceOrder([{ productId: 1, size: 'M', quantity: 2, price: 1 }], products).amount, 99900));
test('invalid quantities, sizes, products and duplicate lines rejected', () => {
  for (const item of [{ productId: 1, size: 'M', quantity: -1 }, { productId: 1, size: 'M', quantity: 1.5 }, { productId: 1, size: 'XX', quantity: 1 }, { productId: 2, size: 'M', quantity: 1 }]) assert.throws(() => priceOrder([item], products));
  const item = { productId: 1, size: 'M', quantity: 1 }; assert.throws(() => priceOrder([item, item], products));
});
test('valid HMAC, forged HMAC, wrong order rejected', () => {
  const sig = crypto.createHmac('sha256', 'test_secret').update('order_a|pay_a').digest('hex');
  assert.equal(signatureValid('order_a', 'pay_a', sig, 'test_secret'), true);
  assert.equal(signatureValid('order_b', 'pay_a', sig, 'test_secret'), false);
  assert.equal(signatureValid('order_a', 'pay_a', 'fake', 'test_secret'), false);
});
test('captured UPI must match stored amount, currency and order', () => {
  const order = { gatewayOrderId: 'order_a', amount: 49950, currency: 'INR' };
  const payment = { order_id: 'order_a', amount: 49950, currency: 'INR', status: 'captured', method: 'upi' };
  assert.equal(capturedPaymentMatches(payment, order), true);
  for (const change of [{ amount: 1 }, { currency: 'USD' }, { status: 'authorized' }, { order_id: 'order_b' }, { method: 'card' }]) assert.equal(capturedPaymentMatches({ ...payment, ...change }, order), false);
});
test('valid delivery and invalid PIN', () => { const customer = { name: 'Demo', email: 'demo@example.com', phone: '9999999999', address: 'Demo address', city: 'Patna', pincode: '800001' }; assert.deepEqual(validateCustomer(customer), customer); assert.throws(() => validateCustomer({ ...customer, pincode: '123' })); });
