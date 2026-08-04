const crypto = require('crypto');

/**
 * Verify Telegram Mini App initData hash.
 * See: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
function verifyTelegramData(initData, botToken) {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;

  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();

  const computedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  if (computedHash !== hash) return null;

  // Extract user from verified data
  const userParam = params.get('user');
  if (!userParam) return null;

  try {
    return JSON.parse(userParam);
  } catch {
    return null;
  }
}

/**
 * Express middleware: verifies initData from request body.
 * Attaches `req.telegramUser` on success.
 * 
 * In development mode (no BOT_TOKEN), allows requests through with
 * mock data for easier testing.
 */
function verifyTelegram(req, res, next) {
  const { initData } = req.body;

  // Development bypass — if no BOT_TOKEN is set, allow mock data
  if (!process.env.BOT_TOKEN || process.env.BOT_TOKEN === 'your_bot_token_here') {
    req.telegramUser = {
      id: 123456789,
      first_name: 'Dev',
      username: 'dev_user',
      photo_url: '',
    };
    return next();
  }

  if (!initData) {
    return res.status(401).json({ error: 'Missing initData' });
  }

  const user = verifyTelegramData(initData, process.env.BOT_TOKEN);
  if (!user) {
    return res.status(401).json({ error: 'Invalid initData' });
  }

  req.telegramUser = user;
  next();
}

module.exports = { verifyTelegram, verifyTelegramData };
