const { Telegraf, Markup } = require('telegraf');
const Product = require('./models/Product');

const bot = new Telegraf(process.env.BOT_TOKEN || 'placeholder');
const MINI_APP_URL = process.env.MINI_APP_URL || '';
const ADMIN_CHAT_ID = String(process.env.SELLER_TELEGRAM_ID || '');

// Admin wizard sessions map
const adminSessions = new Map();

function isAdmin(ctx) {
  const userId = String(ctx.from?.id || '');
  return userId === ADMIN_CHAT_ID;
}

// Configure commands scoping:
bot.telegram.setMyCommands([
  { command: 'start', description: 'Open Click Addis Store' },
]).catch(() => {});

if (ADMIN_CHAT_ID && !isNaN(Number(ADMIN_CHAT_ID))) {
  bot.telegram.setMyCommands([
    { command: 'start', description: 'Open Click Addis Store' },
    { command: 'addproduct', description: 'Admin: Add a new product' },
    { command: 'cancel', description: 'Cancel current action' },
  ], { scope: { type: 'chat', chat_id: Number(ADMIN_CHAT_ID) } }).catch(() => {});
}

// Helper to handle /start command logic
async function handleStart(ctx) {
  adminSessions.delete(ctx.chat.id);
  const isUserAdmin = isAdmin(ctx);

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

  if (isUserAdmin) {
    await ctx.reply(
      "👑 Admin Mode Activated\nUse the button below or type /addproduct to list new products in the store:",
      Markup.keyboard([
        ['➕ Add Product', '🛒 Open Store'],
      ]).resize()
    );
  }
}

bot.command('start', handleStart);
bot.hears(/^\/start/i, handleStart);

bot.command('cancel', async (ctx) => {
  if (!isAdmin(ctx)) return;
  if (adminSessions.has(ctx.chat.id)) {
    adminSessions.delete(ctx.chat.id);
    await ctx.reply('❌ Product creation cancelled.');
  } else {
    await ctx.reply('Nothing to cancel.');
  }
});

// Start Add Product Wizard — Admin only
async function startAddProductWizard(ctx) {
  if (!isAdmin(ctx)) return;

  adminSessions.set(ctx.chat.id, { step: 'NAME', data: { images: [] } });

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
  if (!isAdmin(ctx)) return;
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'CATEGORY') return;

  const category = ctx.match[1];
  session.data.category = category;
  session.step = 'DESCRIPTION';

  await ctx.answerCbQuery(`Selected: ${category}`);
  await ctx.reply(
    `✅ Category set to *${category}*\n\n*Step 4/5*: Enter *Description*:\n(or type 'skip' to leave empty)`,
    { parse_mode: 'Markdown' }
  );
});

// Done photos callback button
bot.action('done_photos', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'IMAGE') return;

  await ctx.answerCbQuery();
  await saveProductFromSession(ctx, session);
});

// Clear photos callback button
bot.action('clear_photos', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'IMAGE') return;

  session.data.images = [];
  await ctx.answerCbQuery('Photos cleared');
  await ctx.reply('🗑️ All uploaded photos cleared. Send new photos or paste image URLs:');
});

// Photo handler for Step 5 — supports MULTIPLE photos
bot.on('photo', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'IMAGE') return;

  try {
    const photo = ctx.message.photo[ctx.message.photo.length - 1];
    const fileLink = await ctx.telegram.getFileLink(photo.file_id);
    const imageUrl = fileLink.href;

    if (!Array.isArray(session.data.images)) {
      session.data.images = [];
    }
    session.data.images.push(imageUrl);

    const count = session.data.images.length;

    await ctx.reply(
      `📸 *Photo #${count} added!*\n\nYou can send *more photos* or click *Done Uploading* when finished:`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback(`✅ Done Uploading (${count} photo${count === 1 ? '' : 's'})`, 'done_photos')],
          [Markup.button.callback('🗑️ Clear Photos', 'clear_photos')],
        ])
      }
    );
  } catch (err) {
    console.error('Error handling photo:', err);
    await ctx.reply('❌ Failed to process image. Please try again.');
  }
});

// Text message handler for wizard steps
bot.on('text', async (ctx, next) => {
  const text = ctx.message.text.trim();

  // Skip commands
  if (text.startsWith('/')) return next();
  if (!isAdmin(ctx)) return next();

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
      session.data.images = [];

      await ctx.reply(
        `✅ Description saved.\n\n*Step 5/5*: Send one or *multiple Photos* for the product!\n\n(Or paste image URLs. When finished, send 'done' or tap the button)`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [Markup.button.callback('Skip / Default Image', 'done_photos')],
          ])
        }
      );
      break;
    }

    case 'IMAGE': {
      if (text.toLowerCase() === 'done') {
        await saveProductFromSession(ctx, session);
      } else if (text.startsWith('http://') || text.startsWith('https://')) {
        if (!Array.isArray(session.data.images)) session.data.images = [];
        session.data.images.push(text);
        const count = session.data.images.length;
        await ctx.reply(
          `🔗 *Image URL #${count} added!*\nSend more photos/URLs or tap *Done Uploading*:`,
          {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([
              [Markup.button.callback(`✅ Done Uploading (${count} image${count === 1 ? '' : 's'})`, 'done_photos')],
            ])
          }
        );
      } else if (text.toLowerCase() === 'skip' && (!session.data.images || session.data.images.length === 0)) {
        session.data.images = ['https://via.placeholder.com/600x600?text=No+Image'];
        await saveProductFromSession(ctx, session);
      } else {
        await ctx.reply("Send a photo, an image URL, or send 'done' to complete.");
      }
      break;
    }

    default:
      return next();
  }
});

// Helper to save product to MongoDB
async function saveProductFromSession(ctx, session) {
  try {
    const images = (session.data.images && session.data.images.length > 0)
      ? session.data.images
      : ['https://via.placeholder.com/600x600?text=No+Image'];

    const productData = {
      name: session.data.name,
      price: session.data.price,
      currency: 'Br',
      category: session.data.category || 'General',
      images,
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
      `🖼️ *Photos*: ${newProduct.images.length} uploaded\n` +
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
  if (!ADMIN_CHAT_ID || !process.env.BOT_TOKEN || process.env.BOT_TOKEN === 'your_bot_token_here') {
    console.log('⚠️ Seller notification skipped');
    return;
  }

  const itemLines = (order.items || [])
    .map(item => `  • ${item.productName} x${item.quantity} — ${item.price * item.quantity} Br`)
    .join('\n');

  const message = `
🛒 *New Order Received — ${order.totalPrice} Br*

${itemLines}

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
