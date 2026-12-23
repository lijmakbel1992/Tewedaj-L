export type DrawCategory = 'grand' | 'daily' | 'express';

export interface LotteryDraw {
  id: string;
  code: string;
  title: string;
  category: DrawCategory;
  jackpotEtb: number;
  ticketPriceEtb: number;
  pickCount: number;
  maxNumber: number;
  bonusMax?: number;
  drawTime: string; // ISO date string
  status: 'open' | 'drawing' | 'completed';
  winningNumbers?: number[];
  winningBonus?: number;
  ticketsSold: number;
  winnerCount?: number;
  imageUrl?: string;
}

export type PaymentMethod = 'wallet' | 'telebirr' | 'cbe_birr' | 'bank_card';

export interface Ticket {
  id: string;
  ticketCode: string;
  drawId: string;
  drawTitle: string;
  drawCode: string;
  numbers: number[];
  bonusNumber?: number;
  priceEtb: number;
  paymentMethod: PaymentMethod;
  paymentRef: string;
  purchasedAt: string;
  drawTime: string;
  status: 'active' | 'won' | 'settled';
  matchedCount?: number;
  bonusMatched?: boolean;
  prizeEtb?: number;
  buyerName: string;
  telegramUserId?: string;
}

export interface WalletTransaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'purchase' | 'prize';
  amountEtb: number;
  method: PaymentMethod | 'system';
  reference: string;
  note: string;
  status: 'completed' | 'pending' | 'declined';
  createdAt: string;
  accountHint?: string;
  userName?: string;
}

export interface AdminPost {
  id: string;
  title: string;
  category: 'Announcement' | 'Winner Story' | 'Jackpot Alert' | 'Guide';
  body: string;
  imageUrl?: string;
  pinned: boolean;
  sentToTelegram: boolean;
  author: string;
  publishedAt: string;
  likes: number;
}

export interface AppNotification {
  id: string;
  type: 'win' | 'jackpot' | 'result' | 'wallet' | 'post';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  amountEtb?: number;
}

export interface ResponsibleLimits {
  dailyDepositLimitEtb: number;
  weeklyDepositLimitEtb: number;
  monthlyDepositLimitEtb: number;
  maxSingleTicketOrderEtb: number;
  sessionReminderMinutes: number;
  sessionReminderEnabled: boolean;
  selfExcludedUntil: string | null;
}

export interface NotificationPrefs {
  jackpotAlerts: boolean;
  drawResults: boolean;
  winnerAlerts: boolean;
  adminPosts: boolean;
  telegramPush: boolean;
}

export interface TelegramProfile {
  id: string;
  firstName: string;
  lastName?: string;
  username?: string;
  isTelegramEnvironment: boolean;
  verified: boolean;
}

export type AppTab = 'home' | 'draws' | 'tickets' | 'wallet' | 'posts' | 'admin';

export interface LotteryAppState {
  walletBalanceEtb: number;
  draws: LotteryDraw[];
  tickets: Ticket[];
  transactions: WalletTransaction[];
  posts: AdminPost[];
  notifications: AppNotification[];
  limits: ResponsibleLimits;
  notificationPrefs: NotificationPrefs;
  adminSubscribers: number;
  adminUnlocked: boolean;
  likedPostIds: string[];
  lastDrawResultBanner?: {
    drawId: string;
    drawTitle: string;
    winningNumbers: number[];
    winningBonus?: number;
    wonAmountEtb: number;
  } | null;
}
