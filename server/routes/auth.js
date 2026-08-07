const express = require('express');
const router = express.Router();
const User = require('../models/User');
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

module.exports = router;
