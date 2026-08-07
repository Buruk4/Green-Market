require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const path = require('path');

const bot = new Telegraf(process.env.BOT_TOKEN);
const MINI_APP_URL = process.env.MINI_APP_URL;
const ADMIN_CHAT_ID = String(process.env.SELLER_TELEGRAM_ID || '');

// Safely load Product model from server models
let Product;
try {
  Product = require(path.join(__dirname, '../server/models/Product'));
} catch (err) {
  try {
    const mongoose = require('mongoose');
    const productSchema = new mongoose.Schema({
      name: { type: String, required: true },
      price: { type: Number, required: true },
      currency: { type: String, default: 'Br' },
      category: { type: String, required: true, index: true },
      images: { type: [String], default: [] },
      description: String,
      inStock: { type: Boolean, default: true },
      createdAt: { type: Date, default: Date.now },
    });
    Product = mongoose.models.Product || mongoose.model('Product', productSchema);
  } catch (e) {
    console.warn('⚠️ Product model could not be loaded in bot:', e.message);
  }
}

// Admin wizard sessions map
const adminSessions = new Map();

function isAdmin(ctx) {
  const userId = String(ctx.from?.id || '');
  return userId === ADMIN_CHAT_ID;
}

// Connect to MongoDB if running standalone
if (process.env.MONGODB_URI && require.main === module) {
  try {
    const mongoose = require(path.join(__dirname, '../server/node_modules/mongoose'));
    if (mongoose.connection.readyState === 0) {
      mongoose.connect(process.env.MONGODB_URI)
        .then(() => console.log('✅ Bot connected to MongoDB'))
        .catch((err) => console.error('❌ Bot MongoDB connection error:', err.message));
    }
  } catch (e) {
    // Ignore if running standalone without separate install
  }
}

// Set up bot commands
bot.telegram.setMyCommands([
  { command: 'start', description: 'Open Click Addis Store' },
  { command: 'addproduct', description: 'Admin: Add a new product' },
  { command: 'cancel', description: 'Cancel current action' },
]).catch(() => {});

// /start command
bot.command('start', async (ctx) => {
  await ctx.reply("Let's get started ;)");
  
  const keyboard = [[{ text: '🛒 View Store', web_app: { url: MINI_APP_URL } }]];
  
  const isUserAdmin = isAdmin(ctx);

  await ctx.reply(
    "Welcome to Click Addis - ክሊክ አዲሰ! 🛒\n\nBrowse our latest electronics and place an order — no payment needed here, our team will contact you to confirm.\n\nOne Click For All Your Electronics",
    {
      reply_markup: {
        inline_keyboard: keyboard,
      }
    }
  );

  if (isUserAdmin) {
    await ctx.reply(
      "👑 Admin Mode Activated\nUse the button below or type /addproduct to list new products in the store:",
      Markup.keyboard([
        ['➕ Add Product', '🛒 Open Store'],
      ]).resize()
    );
  }
});

// Abort /cancel
bot.command('cancel', async (ctx) => {
  if (adminSessions.has(ctx.chat.id)) {
    adminSessions.delete(ctx.chat.id);
    await ctx.reply('❌ Product creation cancelled.');
  } else {
    await ctx.reply('Nothing to cancel.');
  }
});

// Start Add Product Wizard
async function startAddProductWizard(ctx) {
  if (!isAdmin(ctx)) {
    return ctx.reply('⚠️ Access denied. Only the store admin can add products.');
  }

  adminSessions.set(ctx.chat.id, { step: 'NAME', data: {} });

  await ctx.reply(
    "📦 *Add New Product (Step 1/5)*\n\nPlease enter the *Product Name*:\n(or type /cancel to abort)",
    { parse_mode: 'Markdown' }
  );
}

bot.command('addproduct', startAddProductWizard);
bot.hears('➕ Add Product', startAddProductWizard);
bot.hears('🛒 Open Store', (ctx) => {
  ctx.reply('Click below to open Click Addis Store:', {
    reply_markup: {
      inline_keyboard: [[{ text: '🛒 View Store', web_app: { url: MINI_APP_URL } }]]
    }
  });
});

// Category callback buttons
bot.action(/^cat_(.+)$/, async (ctx) => {
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'CATEGORY') return;

  const category = ctx.match[1];
  session.data.category = category;
  session.step = 'DESCRIPTION';

  await ctx.answerCbQuery(`Selected: ${category}`);
  await ctx.reply(
    `✅ Category set to *${category}*\n\n*Step 4/5*: Enter *Description*:\n(or send 'skip' to leave empty)`,
    { parse_mode: 'Markdown' }
  );
});

// Photo handler for Step 5
bot.on('photo', async (ctx) => {
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'IMAGE') return;

  try {
    // Get highest quality photo
    const photo = ctx.message.photo[ctx.message.photo.length - 1];
    const fileLink = await ctx.telegram.getFileLink(photo.file_id);
    const imageUrl = fileLink.href;

    session.data.images = [imageUrl];
    await saveProductFromSession(ctx, session);
  } catch (err) {
    console.error('Error handling photo:', err);
    await ctx.reply('❌ Failed to process image. Please send an image URL as text or try another photo.');
  }
});

// Text message handler for wizard steps
bot.on('text', async (ctx, next) => {
  const text = ctx.message.text.trim();

  // Skip commands
  if (text.startsWith('/')) return next();

  const session = adminSessions.get(ctx.chat.id);
  if (!session) return next();

  switch (session.step) {
    case 'NAME': {
      if (!text) return ctx.reply('Please enter a valid product name.');
      session.data.name = text;
      session.step = 'PRICE';
      await ctx.reply(
        `✅ Name: *${text}*\n\n*Step 2/5*: Enter *Price in Br* (numbers only, e.g. 8500):`,
        { parse_mode: 'Markdown' }
      );
      break;
    }

    case 'PRICE': {
      const price = parseFloat(text.replace(/[^0-9.]/g, ''));
      if (isNaN(price) || price <= 0) {
        return ctx.reply('⚠️ Invalid price. Please enter a positive number (e.g. 12000):');
      }
      session.data.price = price;
      session.step = 'CATEGORY';

      await ctx.reply(
        `✅ Price: *Br ${price.toLocaleString()}*\n\n*Step 3/5*: Choose or type a *Category*:`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [Markup.button.callback('📱 Phones', 'cat_Phones'), Markup.button.callback('🎧 Accessories', 'cat_Accessories')],
            [Markup.button.callback('💻 Electronics', 'cat_Electronics'), Markup.button.callback('📦 Other', 'cat_Other')],
          ])
        }
      );
      break;
    }

    case 'CATEGORY': {
      if (!text) return ctx.reply('Please select or type a category.');
      session.data.category = text;
      session.step = 'DESCRIPTION';
      await ctx.reply(
        `✅ Category: *${text}*\n\n*Step 4/5*: Enter *Description*:\n(or type 'skip' to leave empty)`,
        { parse_mode: 'Markdown' }
      );
      break;
    }

    case 'DESCRIPTION': {
      session.data.description = text.toLowerCase() === 'skip' ? '' : text;
      session.step = 'IMAGE';
      await ctx.reply(
        `✅ Description saved.\n\n*Step 5/5*: Send a *Photo* of the product OR paste an *Image URL*:`,
        { parse_mode: 'Markdown' }
      );
      break;
    }

    case 'IMAGE': {
      if (text.startsWith('http://') || text.startsWith('https://')) {
        session.data.images = [text];
        await saveProductFromSession(ctx, session);
      } else if (text.toLowerCase() === 'skip') {
        session.data.images = ['https://via.placeholder.com/600x600?text=No+Image'];
        await saveProductFromSession(ctx, session);
      } else {
        await ctx.reply('Please send a photo or a valid image URL starting with http:// or https://');
      }
      break;
    }

    default:
      return next();
  }
});

// Helper to save product to MongoDB
async function saveProductFromSession(ctx, session) {
  if (!Product) {
    await ctx.reply('❌ Database model not ready. Please try again later.');
    adminSessions.delete(ctx.chat.id);
    return;
  }

  try {
    const productData = {
      name: session.data.name,
      price: session.data.price,
      currency: 'Br',
      category: session.data.category || 'General',
      images: session.data.images || ['https://via.placeholder.com/600x600?text=No+Image'],
      description: session.data.description || '',
      inStock: true,
    };

    const newProduct = await Product.create(productData);
    adminSessions.delete(ctx.chat.id);

    await ctx.reply(
      `🎉 *Product Published Successfully!* 🎉\n\n` +
      `📦 *Name*: ${newProduct.name}\n` +
      `💰 *Price*: Br ${newProduct.price.toLocaleString()}\n` +
      `🏷️ *Category*: ${newProduct.category}\n` +
      `📝 *Description*: ${newProduct.description || 'None'}\n\n` +
      `It is now live in the Click Addis store! 🛒`,
      { parse_mode: 'Markdown' }
    );
  } catch (err) {
    console.error('Failed to create product via bot:', err);
    await ctx.reply(`❌ Error saving product: ${err.message}`);
    adminSessions.delete(ctx.chat.id);
  }
}

// Seller notification handler
async function notifySeller(order, user) {
  const message = `
🛒 *New Order Received — ${order.totalPrice} Br*

Buyer: ${user.firstName}${user.username ? ` (@${user.username})` : ''}
Phone: ${order.phone}
${order.email ? `Email: ${order.email}` : ''}
${order.pickupAddress ? `Pickup Address: ${order.pickupAddress}` : ''}
${order.note ? `Note: ${order.note}` : ''}

Reply directly or call to confirm.
  `.trim();

  try {
    await bot.telegram.sendMessage(ADMIN_CHAT_ID, message, { parse_mode: 'Markdown' });
    console.log('✅ Seller notified via bot');
  } catch (err) {
    console.error('❌ Failed to notify seller:', err.message);
  }
}

module.exports = { bot, notifySeller };

// Launch bot if run directly
if (require.main === module) {
  bot.launch()
    .then(() => console.log('🤖 Click Addis admin bot is running!'))
    .catch((err) => console.error('Bot launch failed:', err));

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}
