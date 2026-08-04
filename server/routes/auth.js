const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { verifyTelegram } = require('../middleware/verifyTelegram');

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

module.exports = router;
