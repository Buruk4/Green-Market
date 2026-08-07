const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const { verifyTelegram } = require('../middleware/verifyTelegram');
const { notifySeller } = require('../bot');

// Validation helpers
function isValidPhone(phone) {
  if (!phone) return false;
  const cleanPhone = phone.replace(/[\s\-()]/g, '');
  // Ethiopian format (09/07 or +2519/+2517 with 8 digits) or standard 9-13 digit format
  return /^(\+251|0)[79]\d{8}$/.test(cleanPhone) || /^\+?\d{9,13}$/.test(cleanPhone);
}

function isValidEmail(email) {
  if (!email) return true; // Optional field
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// GET /api/orders (user's order history)
router.post('/my-orders', verifyTelegram, async (req, res) => {
  try {
    const tgUser = req.telegramUser;
    const orders = await Order.find({ telegramId: tgUser.id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    console.error('Fetch my-orders error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/orders
// Creates order, notifies seller, awards points
router.post('/', verifyTelegram, async (req, res) => {
  try {
    const tgUser = req.telegramUser;
    const { items, phone, email, pickupAddress, note } = req.body;

    // Validate required fields
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one item is required' });
    }
    
    // Strict phone validation
    const cleanPhone = (phone || '').trim();
    if (!cleanPhone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }
    if (!isValidPhone(cleanPhone)) {
      return res.status(400).json({ error: 'Invalid phone number format. Please enter a valid number (e.g. 0912345678 or +251912345678)' });
    }

    // Email validation
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email address format' });
    }

    // Pickup address validation
    const cleanAddress = (pickupAddress || '').trim();
    if (!cleanAddress) {
      return res.status(400).json({ error: 'Pickup address is required' });
    }

    // Find the user
    const user = await User.findOne({ telegramId: tgUser.id });
    if (!user) {
      return res.status(404).json({ error: 'User not found. Please consent first.' });
    }

    // Build order items with product info
    let totalPrice = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ error: `Product ${item.productId} not found` });
      }
      const quantity = item.quantity || 1;
      orderItems.push({
        productId: product._id,
        productName: product.name,
        price: product.price,
        quantity,
      });
      totalPrice += product.price * quantity;
    }

    // Create order
    const order = await Order.create({
      userId: user._id,
      telegramId: tgUser.id,
      items: orderItems,
      totalPrice,
      phone: cleanPhone,
      email: (email || '').trim(),
      pickupAddress: cleanAddress,
      note: (note || '').trim(),
      status: 'new',
    });

    // Update user profile default pickupAddress and phone if not set
    if (!user.pickupAddress) {
      user.pickupAddress = cleanAddress;
    }
    if (!user.pickupPhone) {
      user.pickupPhone = cleanPhone;
    }

    // Award points (1 point per order placed)
    user.points = (user.points || 0) + 1;
    await user.save();

    // Notify seller asynchronously
    notifySeller(order, user).catch(console.error);

    res.status(201).json({ order, earnedPoints: 1, userPoints: user.points });
  } catch (err) {
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
