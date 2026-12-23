import type { TelegramProfile } from '../types/lottery';

interface TelegramWebAppInstance {
  initData?: string;
  initDataUnsafe?: {
    user?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
    };
  };
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  enableClosingConfirmation?: () => void;
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

export function getTelegramWebApp(): TelegramWebAppInstance | null {
  if (typeof window === 'undefined') return null;
  return window.Telegram?.WebApp ?? null;
}

export function initTelegramApp(): TelegramProfile {
  const tg = getTelegramWebApp();
  if (tg && tg.initDataUnsafe?.user) {
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.('#065F46');
      tg.setBackgroundColor?.('#F4F6F5');
    } catch {
      // Ignore unsupported Telegram client methods
    }
    const u = tg.initDataUnsafe.user;
    return {
      id: String(u.id),
      firstName: u.first_name,
      lastName: u.last_name,
      username: u.username,
      isTelegramEnvironment: true,
      verified: Boolean(tg.initData),
    };
  }

  return {
    id: 'tg-preview-1024',
    firstName: 'Dawit',
    lastName: 'Bekele',
    username: 'dawit_b',
    isTelegramEnvironment: false,
    verified: false,
  };
}

export function hapticImpact(style: 'light' | 'medium' | 'heavy' = 'light'): void {
  try {
    getTelegramWebApp()?.HapticFeedback?.impactOccurred(style);
  } catch {
    // No-op outside Telegram
  }
}

export function hapticNotification(type: 'error' | 'success' | 'warning'): void {
  try {
    getTelegramWebApp()?.HapticFeedback?.notificationOccurred(type);
  } catch {
    // No-op outside Telegram
  }
}

export function hapticSelection(): void {
  try {
    getTelegramWebApp()?.HapticFeedback?.selectionChanged();
  } catch {
    // No-op outside Telegram
  }
}

export async function verifyTelegramSession(): Promise<boolean> {
  const tg = getTelegramWebApp();
  if (!tg?.initData) return false;
  try {
    const res = await fetch('/api/telegram/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: tg.initData }),
    });
    const data = (await res.json()) as { verified?: boolean };
    return Boolean(data.verified);
  } catch {
    return false;
  }
}

export async function sendAdminTelegramBroadcast(payload: {
  title: string;
  body: string;
  category: string;
}): Promise<{ sent: boolean; mode: string; message: string }> {
  try {
    const res = await fetch('/api/telegram/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { sent?: boolean; mode?: string; message?: string };
    return {
      sent: Boolean(data.sent),
      mode: data.mode || 'local',
      message: data.message || 'Broadcast processed.',
    };
  } catch {
    return {
      sent: false,
      mode: 'local',
      message: 'Saved locally inside Tewedaj Lottery.',
    };
  }
}
