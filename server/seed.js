require('dotenv').config();
const mongoose = require('mongoose');
const { Product } = require('./models');
const catalog = require('./catalog.json');
async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopcart');
  await Product.init();
  await Product.bulkWrite(catalog.map(p => ({ updateOne: { filter: { id: p.id }, update: { $setOnInsert: p }, upsert: true } })));
  console.log('Catalog ready:', await Product.countDocuments(), 'products. Existing products preserved.');
}
seed().catch(e => { console.error('Seed failed:', e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
