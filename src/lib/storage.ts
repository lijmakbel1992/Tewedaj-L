import type { LotteryAppState } from '../types/lottery';

export const STORAGE_KEY = 'tewedaj_lottery_state_v1';

export const HERO_JACKPOT_IMG = '/src/assets/images/tewedaj_hero_jackpot_1798034130456.jpg';
export const DAILY_DRAW_IMG = '/src/assets/images/tewedaj_daily_draw_1798034130333.jpg';
export const POST_WINNER_IMG = '/src/assets/images/tewedaj_post_winner_1798034130739.jpg';
export const BRAND_EMBLEM_IMG = '/src/assets/images/tewedaj_brand_emblem_1798034130786.jpg';

export function createInitialState(): LotteryAppState {
  const now = Date.now();
  const hoursFromNow = (h: number) => new Date(now + h * 3600 * 1000).toISOString();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  const daysAgo = (d: number) => new Date(now - d * 24 * 3600 * 1000).toISOString();

  return {
    walletBalanceEtb: 2450,
    draws: [
      {
        id: 'draw-grand-104',
        code: 'TWJ-104',
        title: 'Tewedaj Grand Jackpot',
        category: 'grand',
        jackpotEtb: 12500000,
        ticketPriceEtb: 50,
        pickCount: 6,
        maxNumber: 42,
        bonusMax: 10,
        drawTime: hoursFromNow(5.5),
        status: 'open',
        ticketsSold: 18420,
        imageUrl: HERO_JACKPOT_IMG,
      },
      {
        id: 'draw-daily-48',
        code: 'DLY-048',
        title: 'Daily Lucky 5',
        category: 'daily',
        jackpotEtb: 350000,
        ticketPriceEtb: 25,
        pickCount: 5,
        maxNumber: 32,
        drawTime: hoursFromNow(1.8),
        status: 'open',
        ticketsSold: 6290,
        imageUrl: DAILY_DRAW_IMG,
      },
      {
        id: 'draw-express-219',
        code: 'EXP-219',
        title: 'Evening Express 4',
        category: 'express',
        jackpotEtb: 85000,
        ticketPriceEtb: 15,
        pickCount: 4,
        maxNumber: 24,
        drawTime: hoursFromNow(0.65),
        status: 'open',
        ticketsSold: 3810,
      },
      {
        id: 'draw-grand-103',
        code: 'TWJ-103',
        title: 'Tewedaj Grand Jackpot',
        category: 'grand',
        jackpotEtb: 10000000,
        ticketPriceEtb: 50,
        pickCount: 6,
        maxNumber: 42,
        bonusMax: 10,
        drawTime: daysAgo(2),
        status: 'completed',
        winningNumbers: [4, 11, 19, 27, 35, 41],
        winningBonus: 7,
        ticketsSold: 21340,
        winnerCount: 146,
        imageUrl: HERO_JACKPOT_IMG,
      },
      {
        id: 'draw-daily-47',
        code: 'DLY-047',
        title: 'Daily Lucky 5',
        category: 'daily',
        jackpotEtb: 300000,
        ticketPriceEtb: 25,
        pickCount: 5,
        maxNumber: 32,
        drawTime: daysAgo(1),
        status: 'completed',
        winningNumbers: [3, 9, 14, 22, 30],
        ticketsSold: 7420,
        winnerCount: 84,
        imageUrl: DAILY_DRAW_IMG,
      },
    ],
    tickets: [
      {
        id: 'tkt-seed-1',
        ticketCode: 'TWJ-882K9A',
        drawId: 'draw-grand-104',
        drawTitle: 'Tewedaj Grand Jackpot',
        drawCode: 'TWJ-104',
        numbers: [5, 12, 18, 24, 33, 40],
        bonusNumber: 4,
        priceEtb: 50,
        paymentMethod: 'wallet',
        paymentRef: 'PAY-94K2L8',
        purchasedAt: hoursAgo(4),
        drawTime: hoursFromNow(5.5),
        status: 'active',
        buyerName: 'Dawit Bekele',
      },
      {
        id: 'tkt-seed-2',
        ticketCode: 'DLY-319M2P',
        drawId: 'draw-daily-47',
        drawTitle: 'Daily Lucky 5',
        drawCode: 'DLY-047',
        numbers: [3, 9, 14, 21, 29],
        priceEtb: 25,
        paymentMethod: 'telebirr',
        paymentRef: 'TLB-57H1Q3',
        purchasedAt: daysAgo(1.2),
        drawTime: daysAgo(1),
        status: 'won',
        matchedCount: 3,
        prizeEtb: 350,
        buyerName: 'Dawit Bekele',
      },
      {
        id: 'tkt-seed-3',
        ticketCode: 'TWJ-401V7X',
        drawId: 'draw-grand-103',
        drawTitle: 'Tewedaj Grand Jackpot',
        drawCode: 'TWJ-103',
        numbers: [2, 11, 17, 27, 36, 41],
        bonusNumber: 7,
        priceEtb: 50,
        paymentMethod: 'cbe_birr',
        paymentRef: 'CBE-77P9M2',
        purchasedAt: daysAgo(2.3),
        drawTime: daysAgo(2),
        status: 'won',
        matchedCount: 3,
        bonusMatched: true,
        prizeEtb: 500,
        buyerName: 'Dawit Bekele',
      },
      {
        id: 'tkt-seed-4',
        ticketCode: 'TWJ-204C5N',
        drawId: 'draw-grand-103',
        drawTitle: 'Tewedaj Grand Jackpot',
        drawCode: 'TWJ-103',
        numbers: [6, 13, 20, 28, 34, 42],
        bonusNumber: 2,
        priceEtb: 50,
        paymentMethod: 'wallet',
        paymentRef: 'PAY-18D4Z6',
        purchasedAt: daysAgo(2.5),
        drawTime: daysAgo(2),
        status: 'settled',
        matchedCount: 0,
        prizeEtb: 0,
        buyerName: 'Dawit Bekele',
      },
    ],
    transactions: [
      {
        id: 'txn-1',
        type: 'deposit',
        amountEtb: 2000,
        method: 'telebirr',
        reference: 'TLB-820914',
        note: 'Wallet top-up via Telebirr',
        status: 'completed',
        createdAt: daysAgo(3),
        accountHint: '+251 91 •••• 482',
        userName: 'Dawit Bekele',
      },
      {
        id: 'txn-2',
        type: 'prize',
        amountEtb: 500,
        method: 'system',
        reference: 'WIN-TWJ103',
        note: 'Prize credited — TWJ-103 (3 + Bonus)',
        status: 'completed',
        createdAt: daysAgo(2),
        userName: 'Dawit Bekele',
      },
      {
        id: 'txn-3',
        type: 'prize',
        amountEtb: 350,
        method: 'system',
        reference: 'WIN-DLY047',
        note: 'Prize credited — DLY-047 (3 matches)',
        status: 'completed',
        createdAt: daysAgo(1),
        userName: 'Dawit Bekele',
      },
      {
        id: 'txn-4',
        type: 'purchase',
        amountEtb: 50,
        method: 'wallet',
        reference: 'PAY-94K2L8',
        note: '1 ticket — Tewedaj Grand Jackpot (TWJ-104)',
        status: 'completed',
        createdAt: hoursAgo(4),
        userName: 'Dawit Bekele',
      },
      {
        id: 'txn-5',
        type: 'withdrawal',
        amountEtb: 400,
        method: 'cbe_birr',
        reference: 'WDR-490221',
        note: 'Withdrawal request to CBE Birr',
        status: 'pending',
        createdAt: hoursAgo(1.5),
        accountHint: 'CBE •••• 9180',
        userName: 'Selam Tadesse',
      },
    ],
    posts: [
      {
        id: 'post-1',
        title: 'Grand Jackpot hits 12.5 Million ETB for tonight’s draw',
        category: 'Jackpot Alert',
        body: 'Following a record rollover from draw TWJ-103, tonight’s Tewedaj Grand Jackpot stands at 12,500,000 ETB. Ticket sales close 10 minutes before the live number reveal. Purchase securely using your wallet, Telebirr, or CBE Birr directly inside our Telegram Mini App.',
        imageUrl: POST_WINNER_IMG,
        pinned: true,
        sentToTelegram: true,
        author: 'Tewedaj Official',
        publishedAt: hoursAgo(3),
        likes: 128,
      },
      {
        id: 'post-2',
        title: '146 winners celebrated in Draw TWJ-103',
        category: 'Winner Story',
        body: 'Congratulations to all 146 winning players across Ethiopia who matched numbers in our last Grand Jackpot draw. Every prize under 50,000 ETB has already been credited automatically to player wallets for instant withdrawal.',
        imageUrl: HERO_JACKPOT_IMG,
        pinned: false,
        sentToTelegram: true,
        author: 'Tewedaj Official',
        publishedAt: daysAgo(1.8),
        likes: 94,
      },
      {
        id: 'post-3',
        title: 'Set your deposit limits before you play',
        category: 'Guide',
        body: 'Tewedaj Lottery is designed for fun and fair play. Visit your Wallet tab anytime to set daily, weekly, or monthly deposit limits, adjust your maximum single order, or enable a temporary cooling-off break.',
        pinned: false,
        sentToTelegram: false,
        author: 'Player Safety Team',
        publishedAt: daysAgo(4),
        likes: 57,
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        type: 'win',
        title: 'Instant Winner Alert · +350 ETB',
        message: 'Ticket DLY-319M2P matched 3 numbers in Daily Lucky 5 (DLY-047). Funds are in your wallet.',
        createdAt: daysAgo(1),
        read: false,
        amountEtb: 350,
      },
      {
        id: 'notif-2',
        type: 'jackpot',
        title: 'Grand Jackpot at 12.5M ETB',
        message: 'TWJ-104 closes in a few hours. Turn on Telegram alerts to catch the live draw reveal.',
        createdAt: hoursAgo(2.5),
        read: false,
      },
      {
        id: 'notif-3',
        type: 'post',
        title: 'New Official Post Published',
        message: '146 winners celebrated in Draw TWJ-103 — read the full recap in Updates.',
        createdAt: daysAgo(1.8),
        read: true,
      },
    ],
    limits: {
      dailyDepositLimitEtb: 5000,
      weeklyDepositLimitEtb: 15000,
      monthlyDepositLimitEtb: 40000,
      maxSingleTicketOrderEtb: 1000,
      sessionReminderMinutes: 45,
      sessionReminderEnabled: true,
      selfExcludedUntil: null,
    },
    notificationPrefs: {
      jackpotAlerts: true,
      drawResults: true,
      winnerAlerts: true,
      adminPosts: true,
      telegramPush: true,
    },
    adminSubscribers: 4820,
    adminUnlocked: false,
    likedPostIds: [],
    lastDrawResultBanner: null,
  };
}

export function loadAppState(): LotteryAppState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<LotteryAppState>;
    const initial = createInitialState();
    return {
      ...initial,
      ...parsed,
      limits: { ...initial.limits, ...(parsed.limits || {}) },
      notificationPrefs: { ...initial.notificationPrefs, ...(parsed.notificationPrefs || {}) },
    };
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: LotteryAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
