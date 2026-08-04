require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');

const demoProducts = [
  {
    name: 'Samsung Galaxy S24 Ultra',
    price: 85000,
    currency: 'Br',
    category: 'Phones',
    images: [
      'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=600&h=600&fit=crop',
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&h=600&fit=crop',
    ],
    description: 'The Samsung Galaxy S24 Ultra features a stunning 6.8" Dynamic AMOLED display, S Pen, 200MP camera, and the powerful Snapdragon 8 Gen 3 processor. Premium titanium build.',
    inStock: true,
  },
  {
    name: 'iPhone 15 Pro Max',
    price: 95000,
    currency: 'Br',
    category: 'Phones',
    images: [
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600&h=600&fit=crop',
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&h=600&fit=crop',
    ],
    description: 'Apple iPhone 15 Pro Max with A17 Pro chip, titanium design, 48MP camera system, and all-day battery life. The most powerful iPhone ever.',
    inStock: true,
  },
  {
    name: 'Xiaomi Redmi Note 13',
    price: 12000,
    currency: 'Br',
    category: 'Phones',
    images: [
      'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&h=600&fit=crop',
    ],
    description: 'Xiaomi Redmi Note 13 with 6.67" AMOLED display, 108MP camera, 5000mAh battery, and 33W fast charging. Incredible value.',
    inStock: true,
  },
  {
    name: 'AirPods Pro (2nd Gen)',
    price: 15000,
    currency: 'Br',
    category: 'Accessories',
    images: [
      'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=600&h=600&fit=crop',
    ],
    description: 'Apple AirPods Pro 2nd generation with Active Noise Cancellation, Adaptive Transparency, Personalized Spatial Audio, and USB-C charging case.',
    inStock: true,
  },
  {
    name: 'Samsung Galaxy Buds2 Pro',
    price: 8500,
    currency: 'Br',
    category: 'Accessories',
    images: [
      'https://images.unsplash.com/photo-1590658268037-6bf12f032f55?w=600&h=600&fit=crop',
    ],
    description: 'Samsung Galaxy Buds2 Pro with intelligent ANC, 360 Audio, Hi-Fi 24bit sound, and comfortable ergonomic design. IPX7 water resistant.',
    inStock: true,
  },
  {
    name: 'Anker 65W USB-C Charger',
    price: 3200,
    currency: 'Br',
    category: 'Accessories',
    images: [
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&h=600&fit=crop',
    ],
    description: 'Anker 65W GaN USB-C charger. Ultra-compact design, powers laptops and phones. PPS fast charging support for Samsung and iPhone.',
    inStock: true,
  },
  {
    name: 'JBL Flip 6 Speaker',
    price: 7500,
    currency: 'Br',
    category: 'Accessories',
    images: [
      'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&h=600&fit=crop',
    ],
    description: 'JBL Flip 6 portable Bluetooth speaker with powerful sound, IP67 waterproof and dustproof, 12 hours playtime.',
    inStock: false,
  },
  {
    name: 'Tecno Spark 20 Pro',
    price: 8000,
    currency: 'Br',
    category: 'Phones',
    images: [
      'https://images.unsplash.com/photo-1580910051074-3eb694886f2b?w=600&h=600&fit=crop',
    ],
    description: 'Tecno Spark 20 Pro with 6.78" display, 108MP camera, 8GB RAM + 256GB storage, and 5000mAh battery with 33W fast charge.',
    inStock: true,
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing products
    await Product.deleteMany({});
    console.log('🗑️  Cleared existing products');

    // Insert demo products
    const inserted = await Product.insertMany(demoProducts);
    console.log(`🌱 Seeded ${inserted.length} demo products:`);
    inserted.forEach((p) => {
      console.log(`   • ${p.name} — ${p.price} ${p.currency} [${p.category}]`);
    });

    await mongoose.disconnect();
    console.log('✅ Done');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
