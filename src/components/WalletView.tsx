import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Bell, ShieldCheck, Wallet as WalletIcon, X } from 'lucide-react';
import type {
  NotificationPrefs,
  PaymentMethod,
  ResponsibleLimits,
  WalletTransaction,
} from '../types/lottery';
import { formatDateTime, formatEtb, formatPaymentMethod } from '../lib/format';
import { hapticNotification } from '../lib/telegram';

interface WalletViewProps {
  balanceEtb: number;
  transactions: WalletTransaction[];
  limits: ResponsibleLimits;
  notificationPrefs: NotificationPrefs;
  initialSheet?: 'deposit' | 'withdraw' | null;
  onClearInitialSheet?: () => void;
  onDeposit: (amountEtb: number, method: PaymentMethod, accountHint: string) => {
    ok: boolean;
    error?: string;
  };
  onWithdraw: (amountEtb: number, method: PaymentMethod, accountHint: string) => {
    ok: boolean;
    error?: string;
  };
  onUpdateLimits: (limits: ResponsibleLimits) => void;
  onUpdateNotificationPrefs: (prefs: NotificationPrefs) => void;
}

export function WalletView({
  balanceEtb,
  transactions,
  limits,
  notificationPrefs,
  initialSheet = null,
  onClearInitialSheet,
  onDeposit,
  onWithdraw,
  onUpdateLimits,
  onUpdateNotificationPrefs,
}: WalletViewProps) {
  const [sheetMode, setSheetMode] = useState<'deposit' | 'withdraw' | null>(initialSheet);
  const [amountInput, setAmountInput] = useState('500');
  const [method, setMethod] = useState<PaymentMethod>('telebirr');
  const [accountHint, setAccountHint] = useState('+251 911 000 000');
  const [sheetError, setSheetError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [draftLimits, setDraftLimits] = useState<ResponsibleLimits>(limits);
  const [pushStatus, setPushStatus] = useState('');

  const closeSheet = () => {
    setSheetMode(null);
    setSheetError('');
    onClearInitialSheet?.();
  };

  const todayDeposits = transactions
    .filter((t) => {
      if (t.type !== 'deposit') return false;
      const ageMs = Date.now() - new Date(t.createdAt).getTime();
      return ageMs <= 24 * 3600 * 1000;
    })
    .reduce((sum, t) => sum + t.amountEtb, 0);

  const handleSubmitSheet = () => {
    const amount = Number(amountInput);
    if (!Number.isFinite(amount) || amount < 20) {
      setSheetError('Minimum amount is 20 ETB.');
      return;
    }
    const res =
      sheetMode === 'deposit'
        ? onDeposit(amount, method, accountHint.trim())
        : onWithdraw(amount, method, accountHint.trim());

    if (!res.ok) {
      setSheetError(res.error || 'Transaction could not be completed.');
      hapticNotification('error');
      return;
    }
    hapticNotification('success');
    closeSheet();
  };

  const handleSaveLimits = () => {
    onUpdateLimits({
      ...draftLimits,
      dailyDepositLimitEtb: Math.max(100, Number(draftLimits.dailyDepositLimitEtb) || 100),
      weeklyDepositLimitEtb: Math.max(500, Number(draftLimits.weeklyDepositLimitEtb) || 500),
      monthlyDepositLimitEtb: Math.max(1000, Number(draftLimits.monthlyDepositLimitEtb) || 1000),
      maxSingleTicketOrderEtb: Math.max(50, Number(draftLimits.maxSingleTicketOrderEtb) || 50),
    });
    hapticNotification('success');
    setSavedNotice('Limits saved.');
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleSelfExclude = (days: number) => {
    const until = new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
    const updated = { ...draftLimits, selfExcludedUntil: until };
    setDraftLimits(updated);
    onUpdateLimits(updated);
    setSavedNotice(`Paused for ${days}d.`);
    setTimeout(() => setSavedNotice(''), 3500);
  };

  const handleClearSelfExclude = () => {
    const updated = { ...draftLimits, selfExcludedUntil: null };
    setDraftLimits(updated);
    onUpdateLimits(updated);
    setSavedNotice('Pause removed.');
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const requestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushStatus('Telegram bot alerts remain active on this device.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setPushStatus(
        perm === 'granted'
          ? 'Push alerts enabled.'
          : 'In-app and Telegram alerts remain active.'
      );
    } catch {
      setPushStatus('Could not enable push permission.');
    }
  };

  const activePause =
    limits.selfExcludedUntil && new Date(limits.selfExcludedUntil).getTime() > Date.now();

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[11px] font-medium text-[#4B5D56]">Funds, Safety & Alerts</p>
        <h1 className="text-[22px] font-bold text-[#0C1814] leading-tight">Wallet & Limits</h1>
      </div>

      {/* Wallet Hero Card */}
      <div className="rounded-3xl bg-[#071611] text-white p-5 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-emerald-200/90">
            <WalletIcon className="w-3.5 h-3.5" />
            <span>Available Balance</span>
          </div>
          <p className="text-3xl font-bold font-display tabular-nums tracking-tight">
            {formatEtb(balanceEtb)}
          </p>
          <p className="text-[11px] text-white/70 tabular-nums">
            Today: {formatEtb(todayDeposits)} / {formatEtb(limits.dailyDepositLimitEtb)} daily cap
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setSheetMode('deposit');
              setAmountInput('500');
              setSheetError('');
            }}
            className="min-h-[46px] rounded-xl bg-emerald-500 active:bg-emerald-400 text-[#052016] text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>Deposit</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSheetMode('withdraw');
              setAmountInput('300');
              setSheetError('');
            }}
            className="min-h-[46px] rounded-xl bg-white/12 active:bg-white/20 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Withdraw</span>
          </button>
        </div>
      </div>

      {/* Push Notifications Panel */}
      <div className="rounded-2xl bg-white border border-[#DDE4E0] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-[#047857]" />
            <h2 className="text-sm font-bold text-[#0C1814]">Jackpot & Winner Alerts</h2>
          </div>
          <button
            type="button"
            onClick={requestBrowserNotifications}
            className="min-h-[36px] px-3 rounded-lg bg-[#EDF1EF] text-[11px] font-semibold text-[#0C1814] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Enable Push
          </button>
        </div>
        {pushStatus && <p className="text-xs text-[#047857]">{pushStatus}</p>}
        <div className="space-y-2">
          {[
            { key: 'jackpotAlerts' as const, label: 'Upcoming jackpot alerts' },
            { key: 'winnerAlerts' as const, label: 'Instant winner notifications' },
            { key: 'drawResults' as const, label: 'Live draw result alerts' },
            { key: 'telegramPush' as const, label: 'Telegram bot direct messages' },
          ].map((item) => {
            const checked = notificationPrefs[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  onUpdateNotificationPrefs({
                    ...notificationPrefs,
                    [item.key]: !checked,
                  })
                }
                className="w-full min-h-[44px] flex items-center justify-between gap-3 px-3 rounded-xl border border-[#DDE4E0] text-left cursor-pointer"
              >
                <span className="text-xs font-medium text-[#0C1814]">{item.label}</span>
                <span
                  className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                    checked ? 'bg-[#047857] justify-end' : 'bg-[#CBD5D0] justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsible Gaming Limits */}
      <section className="rounded-2xl bg-white border border-[#DDE4E0] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#047857]" />
            <h2 className="text-sm font-bold text-[#0C1814]">Responsible Gaming Limits</h2>
          </div>
          {savedNotice && <span className="text-[11px] font-semibold text-[#047857]">{savedNotice}</span>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span className="text-[11px] font-medium text-[#4B5D56]">Daily Cap (ETB)</span>
            <input
              type="number"
              min={100}
              value={draftLimits.dailyDepositLimitEtb}
              onChange={(e) =>
                setDraftLimits({ ...draftLimits, dailyDepositLimitEtb: Number(e.target.value) })
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DDE4E0] font-mono text-sm tabular-nums focus:outline-none focus:border-[#047857]"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-[11px] font-medium text-[#4B5D56]">Weekly Cap (ETB)</span>
            <input
              type="number"
              min={500}
              value={draftLimits.weeklyDepositLimitEtb}
              onChange={(e) =>
                setDraftLimits({ ...draftLimits, weeklyDepositLimitEtb: Number(e.target.value) })
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DDE4E0] font-mono text-sm tabular-nums focus:outline-none focus:border-[#047857]"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-[11px] font-medium text-[#4B5D56]">Monthly Cap (ETB)</span>
            <input
              type="number"
              min={1000}
              value={draftLimits.monthlyDepositLimitEtb}
              onChange={(e) =>
                setDraftLimits({ ...draftLimits, monthlyDepositLimitEtb: Number(e.target.value) })
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DDE4E0] font-mono text-sm tabular-nums focus:outline-none focus:border-[#047857]"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-[11px] font-medium text-[#4B5D56]">Max Order (ETB)</span>
            <input
              type="number"
              min={50}
              value={draftLimits.maxSingleTicketOrderEtb}
              onChange={(e) =>
                setDraftLimits({ ...draftLimits, maxSingleTicketOrderEtb: Number(e.target.value) })
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DDE4E0] font-mono text-sm tabular-nums focus:outline-none focus:border-[#047857]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {activePause ? (
            <>
              <span className="text-[11px] font-medium text-amber-800">
                Paused until {formatDateTime(limits.selfExcludedUntil!)}
              </span>
              <button
                type="button"
                onClick={handleClearSelfExclude}
                className="min-h-[36px] px-3 rounded-lg border border-[#DDE4E0] text-[11px] font-semibold text-[#0C1814] cursor-pointer"
              >
                End Pause
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleSelfExclude(1)}
                className="min-h-[36px] px-3 rounded-lg border border-[#DDE4E0] text-[11px] font-medium text-[#0C1814] cursor-pointer"
              >
                Pause 24h
              </button>
              <button
                type="button"
                onClick={() => handleSelfExclude(7)}
                className="min-h-[36px] px-3 rounded-lg border border-[#DDE4E0] text-[11px] font-medium text-[#0C1814] cursor-pointer"
              >
                Pause 7d
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleSaveLimits}
          className="w-full min-h-[44px] rounded-xl bg-[#0C1814] active:bg-[#064E3B] text-white text-xs font-bold cursor-pointer"
        >
          Save Limits
        </button>
      </section>

      {/* Transaction History */}
      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#0C1814]">Transaction Ledger</h2>
        <div className="rounded-2xl bg-white border border-[#DDE4E0] divide-y divide-[#EDF1EF] overflow-hidden">
          {[...transactions]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .map((txn) => {
              const incoming = txn.type === 'deposit' || txn.type === 'prize';
              return (
                <div key={txn.id} className="p-3.5 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0C1814] truncate">{txn.note}</p>
                    <p className="text-[11px] text-[#4B5D56] mt-0.5 truncate">
                      {formatPaymentMethod(txn.method)} · {txn.status} · {formatDateTime(txn.createdAt)}
                    </p>
                  </div>
                  <p
                    className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                      incoming ? 'text-[#047857]' : 'text-[#0C1814]'
                    }`}
                  >
                    {incoming ? '+' : '−'}
                    {formatEtb(txn.amountEtb)}
                  </p>
                </div>
              );
            })}
        </div>
      </section>

      {/* Deposit / Withdraw Bottom Sheet */}
      {sheetMode && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs">
          <div className="w-full max-w-[430px] bg-white rounded-t-3xl overflow-hidden animate-sheet shadow-2xl">
            <div className="w-10 h-1.5 rounded-full bg-[#CBD5D0] mx-auto mt-3" />
            <div className="px-4 py-3.5 border-b border-[#EDF1EF] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0C1814]">
                {sheetMode === 'deposit' ? 'Deposit Funds' : 'Withdraw Funds'}
              </h2>
              <button
                type="button"
                onClick={closeSheet}
                aria-label="Close"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center text-[#4B5D56] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-3.5">
              {sheetError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                  {sheetError}
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#4B5D56] block">Amount (ETB)</label>
                <input
                  type="number"
                  min={20}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#DDE4E0] font-mono text-lg font-semibold tabular-nums focus:outline-none focus:border-[#047857]"
                />
                <div className="grid grid-cols-4 gap-2 pt-0.5">
                  {['100', '250', '500', '1000'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountInput(preset)}
                      className="min-h-[38px] rounded-lg bg-[#F4F6F5] font-mono text-xs font-semibold text-[#0C1814] cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#4B5D56] block">Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['telebirr', 'cbe_birr', 'bank_card'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`min-h-[40px] rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                        method === m
                          ? 'bg-emerald-50 border-[#047857] text-[#064E3B]'
                          : 'border-[#DDE4E0] text-[#4B5D56]'
                      }`}
                    >
                      {formatPaymentMethod(m)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#4B5D56] block">
                  {method === 'bank_card' ? 'Card last 4 digits' : 'Phone / Account'}
                </label>
                <input
                  type="text"
                  value={accountHint}
                  onChange={(e) => setAccountHint(e.target.value)}
                  className="w-full min-h-[44px] px-4 rounded-xl border border-[#DDE4E0] text-sm font-mono focus:outline-none focus:border-[#047857]"
                />
              </div>
            </div>
            <div className="p-4 border-t border-[#EDF1EF] pb-safe">
              <button
                type="button"
                onClick={handleSubmitSheet}
                className="w-full min-h-[48px] rounded-xl bg-[#047857] active:bg-[#065F46] text-white text-sm font-bold cursor-pointer"
              >
                {sheetMode === 'deposit' ? 'Complete Deposit' : 'Submit Withdrawal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
