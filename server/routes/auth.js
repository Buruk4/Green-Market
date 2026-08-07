const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Order = require('../models/Order');
const { verifyTelegram, verifyTelegramData } = require('../middleware/verifyTelegram');

// POST /api/auth/consent
// Verifies initData, creates or fetches user, sets consentGivenAt
router.post('/consent', verifyTelegram, async (req, res) => {
  try {
    const tgUser = req.telegramUser;

    const user = await User.findOneAndUpdate(
      { telegramId: tgUser.id },
      {
        telegramId: tgUser.id,
        username: tgUser.username || '',
        firstName: tgUser.first_name || '',
        photoUrl: tgUser.photo_url || '',
        consentGivenAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ user });
  } catch (err) {
    console.error('Auth consent error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/check
// Checks if a Telegram user already exists (returning user). Uses POST to safely
// pass initData in the body instead of a query param.
router.post('/check', verifyTelegram, async (req, res) => {
  try {
    const tgUser = req.telegramUser;
    const user = await User.findOne({ telegramId: tgUser.id });

    if (user && user.consentGivenAt) {
      // Returning user — update their info silently
      user.username = tgUser.username || user.username;
      user.firstName = tgUser.first_name || user.firstName;
      user.photoUrl = tgUser.photo_url || user.photoUrl;
      await user.save();

      return res.json({ exists: true, user });
    }

    res.json({ exists: false });
  } catch (err) {
    console.error('Auth check error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/profile
// Update user profile fields (pickupAddress, pickupPhone, pushNotifications)
router.post('/profile', verifyTelegram, async (req, res) => {
  try {
    const tgUser = req.telegramUser;
    const { pickupAddress, pickupPhone, pushNotifications } = req.body;

    const updateData = {};
    if (pickupAddress !== undefined) updateData.pickupAddress = pickupAddress.trim();
    if (pickupPhone !== undefined) {
      // Validate phone if provided
      const phone = pickupPhone.trim();
      if (phone && !/^(\+251|0)9\d{8}$/.test(phone)) {
        return res.status(400).json({ error: 'Invalid phone number. Use format 09XXXXXXXX or +2519XXXXXXXX' });
      }
      updateData.pickupPhone = phone;
    }
    if (pushNotifications !== undefined) updateData.pushNotifications = !!pushNotifications;

    const user = await User.findOneAndUpdate(
      { telegramId: tgUser.id },
      { $set: updateData },
      { new: true }
    ).populate('wishlist');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/profile/get
// Get full user profile with stats
router.post('/profile/get', verifyTelegram, async (req, res) => {
  try {
    const tgUser = req.telegramUser;

    const user = await User.findOne({ telegramId: tgUser.id }).populate('wishlist');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get order count
    const orderCount = await Order.countDocuments({ telegramId: tgUser.id });

    res.json({
      user,
      stats: {
        orderCount,
        wishlistCount: user.wishlist ? user.wishlist.length : 0,
        points: user.points || 0,
      },
    });
  } catch (err) {
    console.error('Profile get error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
