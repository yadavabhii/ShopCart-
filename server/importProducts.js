require('dotenv').config();

const mongoose = require('mongoose');
const { Product } = require('./models');

const API_URL = 'https://dummyjson.com/products?limit=0';

const clothingSizes = ['S', 'M', 'L', 'XL', 'XXL'];
const shoeSizes = ['6', '7', '8', '9', '10'];

const categories = {
    'mens-shirts': ['men', clothingSizes],
    'mens-shoes': ['men', shoeSizes],
    'mens-watches': ['men', ['One Size']],

    'womens-dresses': ['women', clothingSizes],
    'tops': ['women', clothingSizes],
    'womens-shoes': ['women', shoeSizes],
    'womens-bags': ['women', ['One Size']],
    'womens-watches': ['women', ['One Size']],
    'womens-jewellery': ['women', ['One Size']]
};

async function importProducts() {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is missing');
    }

    console.log('Connecting to MongoDB...');

    await mongoose.connect(process.env.MONGODB_URI);
    await Product.init();

    console.log('Fetching products...');

    const response = await fetch(API_URL, {
        signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();

    const products = data.products
        .filter(p => categories[p.category])
        .map(p => {
            const [category, sizes] = categories[p.category];

            // Sample INR pricing for demo purposes
            const newPrice = Math.max(199, Math.round(p.price * 80));
            const discount = Math.min(90, Math.max(0, p.discountPercentage || 0));

            return {
                id: 100000 + p.id,
                name: p.title,
                category: category,
                image: p.thumbnail,
                new_price: newPrice,
                old_price: Math.round(newPrice / (1 - discount / 100)),
                sizes: sizes
            };
        });

    if (!products.length) {
        throw new Error('No fashion products found');
    }

    for (const product of products) {
        await new Product(product).validate();
    }

    const operations = products.map(product => ({
        updateOne: {
            filter: { id: product.id },
            update: { $setOnInsert: product },
            upsert: true
        }
    }));

    const result = await Product.bulkWrite(operations);

    console.log('Products imported successfully!');
    console.log('Database:', mongoose.connection.name);
    console.log('New products:', result.upsertedCount);
    console.log('Already existing:', result.matchedCount);
    console.log('Total products:', await Product.countDocuments());
}

importProducts()
    .catch(error => {
        console.error('Import failed:', error.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());