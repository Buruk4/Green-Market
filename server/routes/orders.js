const express = require('express');
const router = express.Router();
const { Telegraf } = require('telegraf');
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const { verifyTelegram } = require('../middleware/verifyTelegram');

// Initialize a lightweight Telegraf instance just for sending messages
const bot = new Telegraf(process.env.BOT_TOKEN || 'placeholder');
const ADMIN_CHAT_ID = process.env.SELLER_TELEGRAM_ID;

// Notify seller on Telegram
async function notifySeller(order, user) {
  if (!ADMIN_CHAT_ID || !process.env.BOT_TOKEN || process.env.BOT_TOKEN === 'your_bot_token_here') {
    console.log('⚠️  Seller notification skipped (no BOT_TOKEN or SELLER_TELEGRAM_ID configured)');
    return;
  }

  const itemLines = order.items
    .map(item => `  • ${item.productName} x${item.quantity} — ${item.price * item.quantity} Br`)
    .join('\n');

  const message = `
🛒 New Order — ${order.totalPrice} Br

${itemLines}

Buyer: ${user.firstName}${user.username ? ` (@${user.username})` : ''}
Phone: ${order.phone}
${order.email ? `Email: ${order.email}` : ''}
Pickup Address: ${order.pickupAddress}
${order.note ? `Note: ${order.note}` : ''}

Reply directly or call to confirm.
  `.trim();

  try {
    await bot.telegram.sendMessage(ADMIN_CHAT_ID, message);
    console.log('✅ Seller notified');
  } catch (err) {
    console.error('❌ Failed to notify seller:', err.message);
  }
}

// POST /api/orders
// Creates order, notifies seller
router.post('/', verifyTelegram, async (req, res) => {
  try {
    const tgUser = req.telegramUser;
    const { items, phone, email, pickupAddress, note } = req.body;

    // Validate required fields
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one item is required' });
    }
    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }
    if (!pickupAddress || !pickupAddress.trim()) {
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
      phone,
      email: email || '',
      pickupAddress: pickupAddress.trim(),
      note: note || '',
      status: 'new',
    });

    // Notify seller asynchronously (don't block the response)
    notifySeller(order, user).catch(console.error);

    res.status(201).json({ order });
  } catch (err) {
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
