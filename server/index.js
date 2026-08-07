require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { Telegraf } = require('telegraf');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');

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
      const bot = new Telegraf(process.env.BOT_TOKEN);
      const MINI_APP_URL = process.env.MINI_APP_URL;

      bot.command('start', async (ctx) => {
        await ctx.reply("Let's get started ;)");
        await ctx.reply(
          "Welcome to Click Addis - ክሊክ አዲሰ! 🛒\n\nBrowse our latest electronics and place an order — no payment needed here, our team will contact you to confirm.\n\nOne Click For All Your Electronics",
          {
            reply_markup: {
              inline_keyboard: [[
                { text: '🛒 View Store', web_app: { url: MINI_APP_URL } }
              ]]
            }
          }
        );
      });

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
          .then(() => console.log('🤖 Green Market bot is running (Long Polling)'))
          .catch((err) => console.error('❌ Bot launch failed:', err.message));
      }

      // Graceful stop
      process.once('SIGINT', () => bot.stop('SIGINT'));
      process.once('SIGTERM', () => bot.stop('SIGTERM'));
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
