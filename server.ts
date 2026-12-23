import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || 'TewedajLotteryBot';
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID || '';
const WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET || '';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';
const ADMIN_ACCESS_PIN = process.env.ADMIN_ACCESS_PIN || '';

interface BroadcastPayload {
  title?: string;
  body?: string;
  category?: string;
  chatId?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function verifyTelegramInitData(initData: string, botToken: string): {
  valid: boolean;
  user: Record<string, unknown> | null;
} {
  if (!initData || !botToken) {
    return { valid: false, user: null };
  }

  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) {
      return { valid: false, user: null };
    }
    params.delete('hash');

    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');

    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    const providedBuf = Buffer.from(hash, 'hex');
    const calculatedBuf = Buffer.from(calculatedHash, 'hex');
    if (providedBuf.length !== calculatedBuf.length) {
      return { valid: false, user: null };
    }
    const valid = crypto.timingSafeEqual(providedBuf, calculatedBuf);
    const userRaw = params.get('user');
    const user = userRaw ? (JSON.parse(userRaw) as Record<string, unknown>) : null;
    return { valid, user };
  } catch {
    return { valid: false, user: null };
  }
}

async function sendTelegramMessage(
  chatId: string | number,
  htmlText: string,
  withMiniAppButton = false
): Promise<{ ok: boolean; error?: string }> {
  if (!BOT_TOKEN) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN is not configured.' };
  }
  const body: Record<string, unknown> = {
    chat_id: chatId,
    text: htmlText,
    parse_mode: 'HTML',
    disable_web_page_preview: false,
  };
  if (withMiniAppButton && APP_URL.startsWith('https://')) {
    body.reply_markup = {
      inline_keyboard: [
        [
          {
            text: 'Open Tewedaj Lottery',
            web_app: { url: APP_URL },
          },
        ],
      ],
    };
  }
  try {
    const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as { ok?: boolean; description?: string };
    if (!data.ok) {
      return { ok: false, error: data.description || 'Telegram API error.' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error.' };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Lightweight status endpoint (does not expose secrets)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'Tewedaj Lottery',
      botConfigured: Boolean(BOT_TOKEN),
      botUsername: BOT_USERNAME,
      pinRequired: Boolean(ADMIN_ACCESS_PIN),
    });
  });

  // Verify Telegram WebApp initData HMAC-SHA256
  app.post('/api/telegram/verify', (req, res) => {
    const { initData } = (req.body || {}) as { initData?: string };
    if (!initData || typeof initData !== 'string') {
      res.status(400).json({ verified: false, reason: 'missing_init_data' });
      return;
    }
    if (!BOT_TOKEN) {
      res.json({ verified: false, reason: 'bot_not_configured' });
      return;
    }
    const result = verifyTelegramInitData(initData, BOT_TOKEN);
    res.json({ verified: result.valid, user: result.valid ? result.user : null });
  });

  // Telegram Bot webhook endpoint for /start, /jackpot, /results, /help
  app.post('/api/telegram/webhook', async (req, res) => {
    if (WEBHOOK_SECRET) {
      const providedSecret = req.headers['x-telegram-bot-api-secret-token'];
      if (providedSecret !== WEBHOOK_SECRET) {
        res.status(403).json({ ok: false });
        return;
      }
    }

    const update = (req.body || {}) as {
      message?: {
        chat?: { id?: number };
        from?: { first_name?: string };
        text?: string;
      };
    };

    const chatId = update.message?.chat?.id;
    const text = (update.message?.text || '').trim();
    const firstName = escapeHtml(update.message?.from?.first_name || 'Player');

    if (chatId) {
      if (text.startsWith('/start')) {
        await sendTelegramMessage(
          chatId,
          `<b>Welcome to Tewedaj Lottery, ${firstName}!</b>\n\n` +
            `Purchase tickets securely, follow live draws, manage your ETB wallet, and receive instant winner alerts right inside Telegram.\n\n` +
            `Tap below to launch the app on your phone. Play responsibly (18+).`,
          true
        );
      } else if (text.startsWith('/jackpot')) {
        await sendTelegramMessage(
          chatId,
          `<b>Tewedaj Lottery Jackpots</b>\n\n` +
            `Open the Mini App to view live prize pools, countdown timers, and pick your lucky numbers.`,
          true
        );
      } else if (text.startsWith('/results')) {
        await sendTelegramMessage(
          chatId,
          `<b>Live Draw Results</b>\n\n` +
            `Check the latest winning numbers and match your purchased tickets inside the Mini App.`,
          true
        );
      } else if (text.startsWith('/help')) {
        await sendTelegramMessage(
          chatId,
          `<b>Tewedaj Lottery Commands</b>\n` +
            `/start — Launch Mini App\n` +
            `/jackpot — View active jackpots\n` +
            `/results — Latest draw results\n` +
            `/help — Show this menu`,
          true
        );
      }
    }

    res.json({ ok: true });
  });

  // Admin broadcast endpoint for posts, winner alerts, and jackpot push notifications
  app.post('/api/telegram/broadcast', async (req, res) => {
    const payload = (req.body || {}) as BroadcastPayload;
    const title = typeof payload.title === 'string' ? payload.title.trim().slice(0, 140) : '';
    const body = typeof payload.body === 'string' ? payload.body.trim().slice(0, 1200) : '';
    const category = typeof payload.category === 'string' ? payload.category.trim().slice(0, 40) : 'Announcement';
    const targetChatId = (typeof payload.chatId === 'string' && payload.chatId.trim()) || ADMIN_CHAT_ID;

    if (!title || !body) {
      res.status(400).json({ sent: false, error: 'Title and message body are required.' });
      return;
    }

    if (!BOT_TOKEN || !targetChatId) {
      res.json({
        sent: false,
        mode: 'local',
        message: 'Published to Tewedaj Lottery feed. Configure TELEGRAM_BOT_TOKEN and TELEGRAM_ADMIN_CHAT_ID to push to Telegram.',
      });
      return;
    }

    const message =
      `<b>${escapeHtml(category)} · Tewedaj Lottery</b>\n` +
      `<b>${escapeHtml(title)}</b>\n\n` +
      `${escapeHtml(body)}`;

    const result = await sendTelegramMessage(targetChatId, message, true);
    res.json({
      sent: result.ok,
      mode: result.ok ? 'telegram' : 'error',
      message: result.ok ? 'Broadcast delivered to Telegram.' : result.error,
    });
  });

  // Optional admin PIN check against server env
  app.post('/api/admin/verify-pin', (req, res) => {
    const { pin } = (req.body || {}) as { pin?: string };
    if (!ADMIN_ACCESS_PIN) {
      res.json({ ok: true, pinRequired: false });
      return;
    }
    const provided = typeof pin === 'string' ? pin.trim() : '';
    if (!provided) {
      res.status(401).json({ ok: false, pinRequired: true, error: 'PIN is required.' });
      return;
    }
    const a = Buffer.from(provided);
    const b = Buffer.from(ADMIN_ACCESS_PIN);
    const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    res.status(ok ? 200 : 401).json({ ok, pinRequired: true, error: ok ? undefined : 'Incorrect PIN.' });
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProduction = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProduction) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tewedaj Lottery server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Tewedaj Lottery server:', err);
  process.exit(1);
});
