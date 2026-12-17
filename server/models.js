const mongoose = require('mongoose');
const { Schema } = mongoose;
const productSchema = new Schema({
  id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  category: { type: String, enum: ['women', 'men', 'kid'], required: true },
  image: { type: String, required: true },
  new_price: { type: Number, required: true, min: 1 },
  old_price: { type: Number, required: true },
  sizes: [{ type: String, required: true }]
});
const lineSchema = new Schema({
  productId: Number, name: String, size: String, quantity: Number, unitAmount: Number
}, { _id: false });
const orderSchema = new Schema({
  tokenHash: { type: String, required: true, select: false },
  items: [lineSchema],
  customer: { name: String, email: String, phone: String, address: String, city: String, pincode: String },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  mode: { type: String, enum: ['demo', 'razorpay_test'], required: true },
  status: { type: String, enum: ['pending', 'demo_paid', 'test_paid'], default: 'pending' },
  gatewayOrderId: { type: String, unique: true, sparse: true },
  paymentId: { type: String, unique: true, sparse: true }
}, { timestamps: true });
module.exports = { Product: mongoose.model('Product', productSchema), Order: mongoose.model('Order', orderSchema) };
