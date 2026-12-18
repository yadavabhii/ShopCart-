const mongoose = require('mongoose');
const { Schema } = mongoose;
const userSchema = new Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, maxlength: 150 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer', required: true }
}, { timestamps: true });
const sessionSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true, select: false },
  userId: { type: Schema.Types.ObjectId, ref: 'ShopUser', required: true, index: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
}, { timestamps: true });
module.exports = {
  User: mongoose.models.ShopUser || mongoose.model('ShopUser', userSchema),
  Session: mongoose.models.ShopSession || mongoose.model('ShopSession', sessionSchema)
};
