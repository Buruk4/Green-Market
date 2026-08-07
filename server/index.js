require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const wishlistRoutes = require('./routes/wishlist');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.MINI_APP_URL || '*',
  methods: ['GET', 'POST'],
  credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wishlist', wishlistRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Click Addis API' });
});

// Connect to MongoDB, configure bot, then start Express
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');

    // --- Configure Telegram Bot ---
    if (process.env.BOT_TOKEN && process.env.BOT_TOKEN !== 'your_bot_token_here') {
      try {
        const { bot } = require('../bot/index');

        // Render provides RENDER_EXTERNAL_URL (e.g. https://green-market-api.onrender.com)
        const WEBHOOK_DOMAIN = process.env.RENDER_EXTERNAL_URL;

        if (WEBHOOK_DOMAIN) {
          // Production: Use Webhooks
          const webhookPath = `/telegraf/${bot.secretPathComponent()}`;
          app.use(bot.webhookCallback(webhookPath));
          
          bot.telegram.setWebhook(`${WEBHOOK_DOMAIN}${webhookPath}`)
            .then(() => console.log('🤖 Telegram webhook set successfully'))
            .catch((err) => console.error('❌ Failed to set webhook:', err.message));
        } else {
          // Local dev: Use Polling
          bot.launch()
            .then(() => console.log('🤖 Click Addis bot is running (Long Polling)'))
            .catch((err) => console.error('❌ Bot launch failed:', err.message));
        }

        // Graceful stop
        process.once('SIGINT', () => bot.stop('SIGINT'));
        process.once('SIGTERM', () => bot.stop('SIGTERM'));
      } catch (botErr) {
        console.error('⚠️ Bot setup error:', botErr.message);
      }
    } else {
      console.log('⚠️  Bot not started (no BOT_TOKEN configured)');
    }

    // Start Express server AFTER webhook route is attached
    app.listen(PORT, () => {
      console.log(`🚀 Click Addis API running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
