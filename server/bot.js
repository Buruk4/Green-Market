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
    { command: 'editproduct', description: 'Admin: Edit an existing product' },
    { command: 'deleteproduct', description: 'Admin: Delete a product' },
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
      "👑 Admin Mode Activated\nUse the buttons below to manage your store:",
      Markup.keyboard([
        ['➕ Add Product', '✏️ Edit Product'],
        ['🗑️ Delete Product', '🛒 Open Store'],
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
    await ctx.reply('❌ Action cancelled.');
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

// ─── Delete Product Wizard ───────────────────────────────────────
async function startDeleteProductWizard(ctx) {
  if (!isAdmin(ctx)) return;
  adminSessions.set(ctx.chat.id, { step: 'DELETE_SEARCH', data: {} });
  await ctx.reply(
    "🗑️ *Delete Product*\n\nType the product name (or part of it) to search:",
    { parse_mode: 'Markdown' }
  );
}

bot.command('deleteproduct', startDeleteProductWizard);
bot.hears('🗑️ Delete Product', startDeleteProductWizard);

// ─── Edit Product Wizard ─────────────────────────────────────────
async function startEditProductWizard(ctx) {
  if (!isAdmin(ctx)) return;
  adminSessions.set(ctx.chat.id, { step: 'EDIT_SEARCH', data: {} });
  await ctx.reply(
    "✏️ *Edit Product*\n\nType the product name (or part of it) to search:",
    { parse_mode: 'Markdown' }
  );
}

bot.command('editproduct', startEditProductWizard);
bot.hears('✏️ Edit Product', startEditProductWizard);

// ─── Delete: product selection callback ──────────────────────────
bot.action(/^del_select_(.+)$/, async (ctx) => {
  if (!isAdmin(ctx)) return;
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'DELETE_SEARCH') return;

  const productId = ctx.match[1];
  try {
    const product = await Product.findById(productId);
    if (!product) {
      await ctx.answerCbQuery('Product not found');
      return;
    }

    session.step = 'DELETE_CONFIRM';
    session.data.productId = productId;
    session.data.productName = product.name;

    await ctx.answerCbQuery();
    await ctx.reply(
      `⚠️ *Are you sure you want to delete this product?*\n\n` +
      `📦 *${product.name}*\n` +
      `💰 Br ${product.price.toLocaleString()}\n` +
      `🏷️ ${product.category}\n\n` +
      `_This action cannot be undone._`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('✅ Yes, Delete', `del_confirm_${productId}`)],
          [Markup.button.callback('❌ Cancel', 'del_cancel')],
        ])
      }
    );
  } catch (err) {
    console.error('Delete select error:', err);
    await ctx.answerCbQuery('Error loading product');
  }
});

// ─── Delete: confirm callback ────────────────────────────────────
bot.action(/^del_confirm_(.+)$/, async (ctx) => {
  if (!isAdmin(ctx)) return;
  const productId = ctx.match[1];

  try {
    const product = await Product.findByIdAndDelete(productId);
    adminSessions.delete(ctx.chat.id);
    await ctx.answerCbQuery('Deleted!');

    if (product) {
      await ctx.reply(
        `🗑️ *Product Deleted Successfully*\n\n` +
        `📦 ${product.name} has been removed from the store.`,
        { parse_mode: 'Markdown' }
      );
    } else {
      await ctx.reply('Product was already deleted.');
    }
  } catch (err) {
    console.error('Delete confirm error:', err);
    await ctx.reply(`❌ Error deleting product: ${err.message}`);
    adminSessions.delete(ctx.chat.id);
  }
});

bot.action('del_cancel', async (ctx) => {
  if (!isAdmin(ctx)) return;
  adminSessions.delete(ctx.chat.id);
  await ctx.answerCbQuery('Cancelled');
  await ctx.reply('❌ Deletion cancelled.');
});

// ─── Edit: product selection callback ────────────────────────────
bot.action(/^edit_select_(.+)$/, async (ctx) => {
  if (!isAdmin(ctx)) return;
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'EDIT_SEARCH') return;

  const productId = ctx.match[1];
  try {
    const product = await Product.findById(productId);
    if (!product) {
      await ctx.answerCbQuery('Product not found');
      return;
    }

    session.step = 'EDIT_FIELD';
    session.data.productId = productId;
    session.data.productName = product.name;

    await ctx.answerCbQuery();
    await ctx.reply(
      `✏️ *Editing: ${product.name}*\n\n` +
      `📦 *Name*: ${product.name}\n` +
      `💰 *Price*: Br ${product.price.toLocaleString()}\n` +
      `🏷️ *Category*: ${product.category}\n` +
      `📝 *Description*: ${product.description || 'None'}\n` +
      `🖼️ *Images*: ${product.images.length} photo(s)\n` +
      `📦 *In Stock*: ${product.inStock ? 'Yes ✅' : 'No ❌'}\n\n` +
      `Which field would you like to edit?`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('📦 Name', `edit_field_name_${productId}`), Markup.button.callback('💰 Price', `edit_field_price_${productId}`)],
          [Markup.button.callback('🏷️ Category', `edit_field_category_${productId}`), Markup.button.callback('📝 Description', `edit_field_description_${productId}`)],
          [Markup.button.callback('🖼️ Images', `edit_field_images_${productId}`), Markup.button.callback('📦 Stock Status', `edit_field_inStock_${productId}`)],
          [Markup.button.callback('❌ Cancel', 'edit_cancel')],
        ])
      }
    );
  } catch (err) {
    console.error('Edit select error:', err);
    await ctx.answerCbQuery('Error loading product');
  }
});

// ─── Edit: field selection callback ──────────────────────────────
bot.action(/^edit_field_(\w+)_(.+)$/, async (ctx) => {
  if (!isAdmin(ctx)) return;
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'EDIT_FIELD') return;

  const field = ctx.match[1];
  const productId = ctx.match[2];

  session.data.productId = productId;
  session.data.editField = field;

  await ctx.answerCbQuery();

  // For stock status, toggle immediately
  if (field === 'inStock') {
    try {
      const product = await Product.findById(productId);
      if (!product) {
        await ctx.reply('Product not found.');
        adminSessions.delete(ctx.chat.id);
        return;
      }
      product.inStock = !product.inStock;
      await product.save();
      adminSessions.delete(ctx.chat.id);
      await ctx.reply(
        `✅ *Stock status updated!*\n\n` +
        `📦 ${product.name} is now *${product.inStock ? 'In Stock ✅' : 'Out of Stock ❌'}*`,
        { parse_mode: 'Markdown' }
      );
    } catch (err) {
      console.error('Toggle stock error:', err);
      await ctx.reply(`❌ Error: ${err.message}`);
      adminSessions.delete(ctx.chat.id);
    }
    return;
  }

  // For images, start a mini image upload session
  if (field === 'images') {
    session.step = 'EDIT_IMAGES';
    session.data.newImages = [];
    await ctx.reply(
      `🖼️ *Send new images* for this product.\n\n` +
      `Send photos or paste image URLs. When done, tap *Done Uploading*.\n` +
      `This will *replace* all existing images.`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('✅ Done Uploading', 'edit_images_done')],
          [Markup.button.callback('❌ Cancel', 'edit_cancel')],
        ])
      }
    );
    return;
  }

  // For category, show category buttons
  if (field === 'category') {
    session.step = 'EDIT_VALUE';
    await ctx.reply(
      `🏷️ Choose or type a new *Category*:`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('📱 Phones', 'edit_cat_Phones'), Markup.button.callback('🎧 Accessories', 'edit_cat_Accessories')],
          [Markup.button.callback('💻 Electronics', 'edit_cat_Electronics'), Markup.button.callback('📦 Other', 'edit_cat_Other')],
        ])
      }
    );
    return;
  }

  // For other fields, ask for text input
  const fieldLabels = { name: 'Name', price: 'Price (number only)', description: 'Description' };
  session.step = 'EDIT_VALUE';
  await ctx.reply(
    `Enter the new *${fieldLabels[field] || field}*:`,
    { parse_mode: 'Markdown' }
  );
});

// ─── Edit: category selection callback ───────────────────────────
bot.action(/^edit_cat_(.+)$/, async (ctx) => {
  if (!isAdmin(ctx)) return;
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'EDIT_VALUE' || session.data.editField !== 'category') return;

  const newCategory = ctx.match[1];
  try {
    const product = await Product.findByIdAndUpdate(
      session.data.productId,
      { category: newCategory },
      { new: true }
    );
    adminSessions.delete(ctx.chat.id);
    await ctx.answerCbQuery(`Category set to ${newCategory}`);
    await ctx.reply(
      `✅ *Category updated!*\n\n📦 ${product.name} → 🏷️ *${newCategory}*`,
      { parse_mode: 'Markdown' }
    );
  } catch (err) {
    console.error('Edit category error:', err);
    await ctx.reply(`❌ Error: ${err.message}`);
    adminSessions.delete(ctx.chat.id);
  }
});

// ─── Edit: done uploading images callback ────────────────────────
bot.action('edit_images_done', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'EDIT_IMAGES') return;

  const images = session.data.newImages && session.data.newImages.length > 0
    ? session.data.newImages
    : ['https://via.placeholder.com/600x600?text=No+Image'];

  try {
    const product = await Product.findByIdAndUpdate(
      session.data.productId,
      { images },
      { new: true }
    );
    adminSessions.delete(ctx.chat.id);
    await ctx.answerCbQuery();
    await ctx.reply(
      `✅ *Images updated!*\n\n📦 ${product.name} now has *${images.length}* image(s).`,
      { parse_mode: 'Markdown' }
    );
  } catch (err) {
    console.error('Edit images error:', err);
    await ctx.reply(`❌ Error: ${err.message}`);
    adminSessions.delete(ctx.chat.id);
  }
});

bot.action('edit_cancel', async (ctx) => {
  if (!isAdmin(ctx)) return;
  adminSessions.delete(ctx.chat.id);
  await ctx.answerCbQuery('Cancelled');
  await ctx.reply('❌ Edit cancelled.');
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
bot.on('photo', async (ctx, next) => {
  if (!isAdmin(ctx)) return next();
  const session = adminSessions.get(ctx.chat.id);
  if (!session || session.step !== 'IMAGE') return next();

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
    // ─── Add Product wizard steps ──────────────────────────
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

    // ─── Delete Product: search step ───────────────────────
    case 'DELETE_SEARCH': {
      try {
        const results = await Product.find(
          { name: { $regex: text, $options: 'i' } }
        ).limit(5).select('name price category');

        if (results.length === 0) {
          await ctx.reply('❌ No products found. Try a different search term:');
          return;
        }

        const buttons = results.map((p) => [
          Markup.button.callback(
            `${p.name} — Br ${p.price.toLocaleString()}`,
            `del_select_${p._id}`
          )
        ]);
        buttons.push([Markup.button.callback('❌ Cancel', 'del_cancel')]);

        await ctx.reply(
          `🔍 Found *${results.length}* product(s). Select one to delete:`,
          {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard(buttons)
          }
        );
      } catch (err) {
        console.error('Delete search error:', err);
        await ctx.reply(`❌ Search error: ${err.message}`);
      }
      break;
    }

    // ─── Edit Product: search step ────────────────────────
    case 'EDIT_SEARCH': {
      try {
        const results = await Product.find(
          { name: { $regex: text, $options: 'i' } }
        ).limit(5).select('name price category');

        if (results.length === 0) {
          await ctx.reply('❌ No products found. Try a different search term:');
          return;
        }

        const buttons = results.map((p) => [
          Markup.button.callback(
            `${p.name} — Br ${p.price.toLocaleString()}`,
            `edit_select_${p._id}`
          )
        ]);
        buttons.push([Markup.button.callback('❌ Cancel', 'edit_cancel')]);

        await ctx.reply(
          `🔍 Found *${results.length}* product(s). Select one to edit:`,
          {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard(buttons)
          }
        );
      } catch (err) {
        console.error('Edit search error:', err);
        await ctx.reply(`❌ Search error: ${err.message}`);
      }
      break;
    }

    // ─── Edit Product: value input step ───────────────────
    case 'EDIT_VALUE': {
      const field = session.data.editField;
      let updateData = {};

      if (field === 'name') {
        if (!text) return ctx.reply('Please enter a valid name.');
        updateData.name = text;
      } else if (field === 'price') {
        const price = parseFloat(text.replace(/[^0-9.]/g, ''));
        if (isNaN(price) || price <= 0) {
          return ctx.reply('⚠️ Invalid price. Please enter a positive number:');
        }
        updateData.price = price;
      } else if (field === 'category') {
        if (!text) return ctx.reply('Please enter a category.');
        updateData.category = text;
      } else if (field === 'description') {
        updateData.description = text.toLowerCase() === 'skip' ? '' : text;
      }

      try {
        const product = await Product.findByIdAndUpdate(
          session.data.productId,
          updateData,
          { new: true }
        );
        adminSessions.delete(ctx.chat.id);

        const fieldLabels = { name: 'Name', price: 'Price', category: 'Category', description: 'Description' };
        const displayValue = field === 'price'
          ? `Br ${product.price.toLocaleString()}`
          : updateData[field] || 'None';

        await ctx.reply(
          `✅ *${fieldLabels[field]} updated!*\n\n📦 ${product.name} → *${displayValue}*`,
          { parse_mode: 'Markdown' }
        );
      } catch (err) {
        console.error('Edit value error:', err);
        await ctx.reply(`❌ Error: ${err.message}`);
        adminSessions.delete(ctx.chat.id);
      }
      break;
    }

    // ─── Edit Product: image upload step ──────────────────
    case 'EDIT_IMAGES': {
      if (text.toLowerCase() === 'done') {
        // Trigger the done handler
        const images = session.data.newImages && session.data.newImages.length > 0
          ? session.data.newImages
          : ['https://via.placeholder.com/600x600?text=No+Image'];
        try {
          const product = await Product.findByIdAndUpdate(
            session.data.productId,
            { images },
            { new: true }
          );
          adminSessions.delete(ctx.chat.id);
          await ctx.reply(
            `✅ *Images updated!*\n\n📦 ${product.name} now has *${images.length}* image(s).`,
            { parse_mode: 'Markdown' }
          );
        } catch (err) {
          console.error('Edit images error:', err);
          await ctx.reply(`❌ Error: ${err.message}`);
          adminSessions.delete(ctx.chat.id);
        }
      } else if (text.startsWith('http://') || text.startsWith('https://')) {
        if (!Array.isArray(session.data.newImages)) session.data.newImages = [];
        session.data.newImages.push(text);
        const count = session.data.newImages.length;
        await ctx.reply(
          `🔗 *Image URL #${count} added!*\nSend more or tap *Done Uploading*:`,
          {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([
              [Markup.button.callback(`✅ Done Uploading (${count} image${count === 1 ? '' : 's'})`, 'edit_images_done')],
              [Markup.button.callback('❌ Cancel', 'edit_cancel')],
            ])
          }
        );
      } else {
        await ctx.reply("Send a photo, an image URL, or type 'done' to finish.");
      }
      break;
    }

    default:
      return next();
  }
});

// Photo handler for EDIT_IMAGES step
bot.on('photo', async (ctx, next) => {
  if (!isAdmin(ctx)) return next();
  const session = adminSessions.get(ctx.chat.id);
  if (!session) return next();

  if (session.step === 'EDIT_IMAGES') {
    try {
      const photo = ctx.message.photo[ctx.message.photo.length - 1];
      const fileLink = await ctx.telegram.getFileLink(photo.file_id);
      if (!Array.isArray(session.data.newImages)) session.data.newImages = [];
      session.data.newImages.push(fileLink.href);
      const count = session.data.newImages.length;
      await ctx.reply(
        `📸 *Photo #${count} added!*\nSend more or tap *Done Uploading*:`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [Markup.button.callback(`✅ Done Uploading (${count} photo${count === 1 ? '' : 's'})`, 'edit_images_done')],
            [Markup.button.callback('❌ Cancel', 'edit_cancel')],
          ])
        }
      );
    } catch (err) {
      console.error('Edit photo error:', err);
      await ctx.reply('❌ Failed to process image. Please try again.');
    }
    return; // Don't fall through to the add-product photo handler
  }

  return next();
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
