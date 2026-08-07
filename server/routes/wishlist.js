const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Product = require('../models/Product');
const { verifyTelegram } = require('../middleware/verifyTelegram');

// POST /api/wishlist/toggle
// Add or remove a product from the user's wishlist
router.post('/toggle', verifyTelegram, async (req, res) => {
  try {
    const tgUser = req.telegramUser;
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const user = await User.findOne({ telegramId: tgUser.id });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const index = user.wishlist.indexOf(productId);
    let added = false;

    if (index > -1) {
      user.wishlist.splice(index, 1);
    } else {
      user.wishlist.push(productId);
      added = true;
    }

    await user.save();
    await user.populate('wishlist');

    res.json({
      added,
      wishlist: user.wishlist,
    });
  } catch (err) {
    console.error('Wishlist toggle error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/wishlist
// Get user's wishlist items
router.post('/', verifyTelegram, async (req, res) => {
  try {
    const tgUser = req.telegramUser;

    const user = await User.findOne({ telegramId: tgUser.id }).populate('wishlist');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ wishlist: user.wishlist || [] });
  } catch (err) {
    console.error('Wishlist fetch error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
