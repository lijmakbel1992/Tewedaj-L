import type { LotteryDraw, PaymentMethod, Ticket } from '../types/lottery';

export function formatEtb(amount: number, compact = false): string {
  if (compact) {
    if (amount >= 1_000_000) {
      return `${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1)}M ETB`;
    }
    if (amount >= 1_000) {
      return `${(amount / 1_000).toFixed(amount % 1_000 === 0 ? 0 : 1)}K ETB`;
    }
  }
  return `${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))} ETB`;
}

export function formatPaymentMethod(method: PaymentMethod | 'system'): string {
  switch (method) {
    case 'wallet':
      return 'Tewedaj Wallet';
    case 'telebirr':
      return 'Telebirr';
    case 'cbe_birr':
      return 'CBE Birr';
    case 'bank_card':
      return 'Bank Card';
    case 'system':
      return 'Prize Payout';
  }
}

export function formatCountdown(isoDate: string, nowMs: number): {
  hours: string;
  minutes: string;
  seconds: string;
  days: number;
  label: string;
  expired: boolean;
} {
  const diff = Math.max(0, new Date(isoDate).getTime() - nowMs);
  if (diff <= 0) {
    return { hours: '00', minutes: '00', seconds: '00', days: 0, label: 'Draw Ready', expired: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  return {
    days,
    hours: hh,
    minutes: mm,
    seconds: ss,
    label: days > 0 ? `${days}d ${hh}h ${mm}m` : `${hh}:${mm}:${ss}`,
    expired: false,
  };
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getTimeAgo(isoDate: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function generateQuickPick(pickCount: number, maxNumber: number, bonusMax?: number): {
  numbers: number[];
  bonus?: number;
} {
  const pool = new Set<number>();
  while (pool.size < pickCount) {
    pool.add(Math.floor(Math.random() * maxNumber) + 1);
  }
  const numbers = Array.from(pool).sort((a, b) => a - b);
  const bonus = bonusMax ? Math.floor(Math.random() * bonusMax) + 1 : undefined;
  return { numbers, bonus };
}

export function generateRef(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

export function calculateTicketPrize(
  ticket: Ticket,
  draw: LotteryDraw,
  winningNumbers: number[],
  winningBonus?: number
): { matchedCount: number; bonusMatched: boolean; prizeEtb: number } {
  const winSet = new Set(winningNumbers);
  const matchedCount = ticket.numbers.filter((n) => winSet.has(n)).length;
  const bonusMatched = Boolean(
    winningBonus !== undefined && ticket.bonusNumber !== undefined && ticket.bonusNumber === winningBonus
  );

  let prizeEtb = 0;
  if (draw.pickCount === 6) {
    if (matchedCount === 6 && bonusMatched) prizeEtb = draw.jackpotEtb;
    else if (matchedCount === 6) prizeEtb = Math.round(draw.jackpotEtb * 0.2);
    else if (matchedCount === 5) prizeEtb = bonusMatched ? 75000 : 18000;
    else if (matchedCount === 4) prizeEtb = bonusMatched ? 4500 : 1500;
    else if (matchedCount === 3) prizeEtb = bonusMatched ? 500 : 200;
    else if (matchedCount === 2 && bonusMatched) prizeEtb = 100;
  } else {
    if (matchedCount === draw.pickCount) prizeEtb = draw.jackpotEtb;
    else if (matchedCount === draw.pickCount - 1) prizeEtb = Math.round(draw.jackpotEtb * 0.08);
    else if (matchedCount === draw.pickCount - 2) prizeEtb = 350;
    else if (matchedCount >= 2) prizeEtb = 100;
  }

  return { matchedCount, bonusMatched, prizeEtb };
}
