require('dotenv').config();
const { Telegraf } = require('telegraf');

const bot = new Telegraf(process.env.BOT_TOKEN);
const MINI_APP_URL = process.env.MINI_APP_URL;
const ADMIN_CHAT_ID = process.env.SELLER_TELEGRAM_ID;

// /start command — welcome message + inline "View Store" button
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

// Seller notification — called by the backend via HTTP or can be imported
async function notifySeller(order, user) {
  const message = `
🛒 New Order — ${order.productName} (${order.price} Br)

Buyer: ${user.firstName}${user.username ? ` (@${user.username})` : ''}
Phone: ${order.phone}
${order.email ? `Email: ${order.email}` : ''}
${order.pickupAddress ? `Pickup Address: ${order.pickupAddress}` : ''}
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

// Export for use by the backend server
module.exports = { bot, notifySeller };

// Launch bot
bot.launch()
  .then(() => console.log('🤖 Click Addis bot is running'))
  .catch((err) => console.error('Bot launch failed:', err));

// Graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
