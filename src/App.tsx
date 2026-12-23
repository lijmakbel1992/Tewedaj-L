/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CircleDot,
  Home,
  Megaphone,
  Shield,
  Ticket as TicketIcon,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AdminPost,
  AppTab,
  LotteryAppState,
  LotteryDraw,
  PaymentMethod,
  ResponsibleLimits,
  TelegramProfile,
  Ticket,
  WalletTransaction,
} from './types/lottery';
import { loadAppState, saveAppState } from './lib/storage';
import {
  calculateTicketPrize,
  formatEtb,
  formatPaymentMethod,
  generateQuickPick,
  generateRef,
} from './lib/format';
import {
  hapticImpact,
  hapticNotification,
  initTelegramApp,
  verifyTelegramSession,
} from './lib/telegram';
import { HomeView } from './components/HomeView';
import { DrawsView } from './components/DrawsView';
import { TicketsView } from './components/TicketsView';
import { WalletView } from './components/WalletView';
import { PostsView } from './components/PostsView';
import { AdminView } from './components/AdminView';
import { TicketPickerSheet, type TicketLine } from './components/TicketPickerSheet';
import { NotificationsSheet } from './components/NotificationsSheet';

export default function App() {
  const [state, setState] = useState<LotteryAppState>(() => loadAppState());
  const [profile, setProfile] = useState<TelegramProfile>(() => ({
    id: 'tg-preview-1024',
    firstName: 'Dawit',
    username: 'dawit_b',
    isTelegramEnvironment: false,
    verified: false,
  }));
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pickerDraw, setPickerDraw] = useState<LotteryDraw | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [walletInitialSheet, setWalletInitialSheet] = useState<'deposit' | 'withdraw' | null>(null);
  const [selectedPost, setSelectedPost] = useState<AdminPost | null>(null);
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);

  // Live draw reveal animation state
  const [drawingDrawId, setDrawingDrawId] = useState<string | null>(null);
  const [revealedNumbers, setRevealedNumbers] = useState<number[]>([]);
  const [revealedBonus, setRevealedBonus] = useState<number | null>(null);
  const drawTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist state to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Initialize Telegram Mini App SDK
  useEffect(() => {
    const tgProfile = initTelegramApp();
    setProfile(tgProfile);
    if (tgProfile.isTelegramEnvironment) {
      verifyTelegramSession().then((verified) => {
        if (verified) {
          setProfile((prev) => ({ ...prev, verified: true }));
        }
      });
    }
  }, []);

  // Countdown clock ticker
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (title: string, body: string) => {
    setToast({ title, body });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      state.notificationPrefs.winnerAlerts
    ) {
      try {
        new Notification(title, { body });
      } catch {
        // Ignore restricted notification contexts
      }
    }
  };

  const navigate = (tab: AppTab) => {
    hapticImpact('light');
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleCompletePurchase = ({
    draw,
    lines,
    paymentMethod,
    totalEtb,
  }: {
    draw: LotteryDraw;
    lines: TicketLine[];
    paymentMethod: PaymentMethod;
    totalEtb: number;
  }): { ok: boolean; error?: string; paymentRef?: string } => {
    if (
      state.limits.selfExcludedUntil &&
      new Date(state.limits.selfExcludedUntil).getTime() > Date.now()
    ) {
      return { ok: false, error: 'Your account is currently paused under responsible gaming limits.' };
    }
    if (totalEtb > state.limits.maxSingleTicketOrderEtb) {
      return {
        ok: false,
        error: `Exceeds your single-order limit of ${formatEtb(state.limits.maxSingleTicketOrderEtb)}.`,
      };
    }
    if (paymentMethod === 'wallet' && state.walletBalanceEtb < totalEtb) {
      return { ok: false, error: 'Insufficient wallet balance.' };
    }

    const paymentRef = generateRef(
      paymentMethod === 'telebirr'
        ? 'TLB'
        : paymentMethod === 'cbe_birr'
          ? 'CBE'
          : paymentMethod === 'bank_card'
            ? 'CRD'
            : 'PAY'
    );
    const nowIso = new Date().toISOString();

    const newTickets: Ticket[] = lines.map((line) => ({
      id: `tkt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ticketCode: generateRef(draw.code.split('-')[0] || 'TWJ'),
      drawId: draw.id,
      drawTitle: draw.title,
      drawCode: draw.code,
      numbers: line.numbers,
      bonusNumber: line.bonus,
      priceEtb: draw.ticketPriceEtb,
      paymentMethod,
      paymentRef,
      purchasedAt: nowIso,
      drawTime: draw.drawTime,
      status: 'active',
      buyerName: `${profile.firstName}${profile.lastName ? ` ${profile.lastName}` : ''}`,
      telegramUserId: profile.id,
    }));

    const purchaseTxn: WalletTransaction = {
      id: `txn-${Date.now()}`,
      type: 'purchase',
      amountEtb: totalEtb,
      method: paymentMethod,
      reference: paymentRef,
      note: `${lines.length} ticket${lines.length > 1 ? 's' : ''} — ${draw.title} (${draw.code})`,
      status: 'completed',
      createdAt: nowIso,
      userName: `${profile.firstName}${profile.lastName ? ` ${profile.lastName}` : ''}`,
    };

    setState((prev) => ({
      ...prev,
      walletBalanceEtb:
        paymentMethod === 'wallet' ? prev.walletBalanceEtb - totalEtb : prev.walletBalanceEtb,
      tickets: [...newTickets, ...prev.tickets],
      transactions: [purchaseTxn, ...prev.transactions],
      draws: prev.draws.map((d) =>
        d.id === draw.id ? { ...d, ticketsSold: d.ticketsSold + lines.length } : d
      ),
      notifications: [
        {
          id: `notif-${Date.now()}`,
          type: 'wallet',
          title: `Ticket Purchase Confirmed · ${formatEtb(totalEtb)}`,
          message: `${lines.length} ${draw.title} ticket${lines.length > 1 ? 's' : ''} issued (${paymentRef}).`,
          createdAt: nowIso,
          read: false,
        },
        ...prev.notifications,
      ],
    }));

    showToast('Tickets Confirmed', `${lines.length} ${draw.code} ticket(s) added to My Tickets.`);
    return { ok: true, paymentRef };
  };

  const handleDeposit = (
    amountEtb: number,
    method: PaymentMethod,
    accountHint: string
  ): { ok: boolean; error?: string } => {
    const now = Date.now();
    if (
      state.limits.selfExcludedUntil &&
      new Date(state.limits.selfExcludedUntil).getTime() > now
    ) {
      return { ok: false, error: 'Deposits are paused under your cooling-off period.' };
    }

    const depositsIn = (windowMs: number) =>
      state.transactions
        .filter(
          (t) => t.type === 'deposit' && now - new Date(t.createdAt).getTime() <= windowMs
        )
        .reduce((sum, t) => sum + t.amountEtb, 0);

    if (depositsIn(24 * 3600 * 1000) + amountEtb > state.limits.dailyDepositLimitEtb) {
      return {
        ok: false,
        error: `Exceeds your daily deposit limit of ${formatEtb(state.limits.dailyDepositLimitEtb)}.`,
      };
    }
    if (depositsIn(7 * 24 * 3600 * 1000) + amountEtb > state.limits.weeklyDepositLimitEtb) {
      return {
        ok: false,
        error: `Exceeds your weekly deposit limit of ${formatEtb(state.limits.weeklyDepositLimitEtb)}.`,
      };
    }
    if (depositsIn(30 * 24 * 3600 * 1000) + amountEtb > state.limits.monthlyDepositLimitEtb) {
      return {
        ok: false,
        error: `Exceeds your monthly deposit limit of ${formatEtb(state.limits.monthlyDepositLimitEtb)}.`,
      };
    }

    const ref = generateRef(method === 'telebirr' ? 'TLB' : method === 'cbe_birr' ? 'CBE' : 'CRD');
    const nowIso = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      walletBalanceEtb: prev.walletBalanceEtb + amountEtb,
      transactions: [
        {
          id: `txn-${Date.now()}`,
          type: 'deposit',
          amountEtb,
          method,
          reference: ref,
          note: `Wallet deposit via ${formatPaymentMethod(method)}`,
          status: 'completed',
          createdAt: nowIso,
          accountHint,
          userName: profile.firstName,
        },
        ...prev.transactions,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          type: 'wallet',
          title: `Deposit Received · +${formatEtb(amountEtb)}`,
          message: `Funds added via ${formatPaymentMethod(method)} (${ref}).`,
          createdAt: nowIso,
          read: false,
          amountEtb,
        },
        ...prev.notifications,
      ],
    }));

    showToast('Deposit Successful', `+${formatEtb(amountEtb)} added to your wallet.`);
    return { ok: true };
  };

  const handleWithdraw = (
    amountEtb: number,
    method: PaymentMethod,
    accountHint: string
  ): { ok: boolean; error?: string } => {
    if (amountEtb > state.walletBalanceEtb) {
      return { ok: false, error: 'Withdrawal amount exceeds available balance.' };
    }
    const ref = generateRef('WDR');
    const nowIso = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      walletBalanceEtb: prev.walletBalanceEtb - amountEtb,
      transactions: [
        {
          id: `txn-${Date.now()}`,
          type: 'withdrawal',
          amountEtb,
          method,
          reference: ref,
          note: `Withdrawal request to ${formatPaymentMethod(method)}`,
          status: 'pending',
          createdAt: nowIso,
          accountHint,
          userName: profile.firstName,
        },
        ...prev.transactions,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          type: 'wallet',
          title: `Withdrawal Requested · ${formatEtb(amountEtb)}`,
          message: `Your request (${ref}) is pending payout confirmation.`,
          createdAt: nowIso,
          read: false,
        },
        ...prev.notifications,
      ],
    }));

    showToast('Withdrawal Submitted', `Request ${ref} sent to admin review.`);
    return { ok: true };
  };

  const handleRunLiveDraw = (draw: LotteryDraw) => {
    if (drawingDrawId || draw.status === 'completed') return;
    setActiveTab('draws');
    setDrawingDrawId(draw.id);
    setRevealedNumbers([]);
    setRevealedBonus(null);

    const generated = generateQuickPick(draw.pickCount, draw.maxNumber, draw.bonusMax);
    const allSteps = generated.numbers.length + (generated.bonus !== undefined ? 1 : 0);

    const revealStep = (stepIndex: number) => {
      if (stepIndex < generated.numbers.length) {
        hapticImpact('medium');
        setRevealedNumbers((prev) => [...prev, generated.numbers[stepIndex]]);
        drawTimerRef.current = window.setTimeout(() => revealStep(stepIndex + 1), 480);
      } else if (generated.bonus !== undefined && stepIndex === generated.numbers.length) {
        hapticImpact('heavy');
        setRevealedBonus(generated.bonus);
        drawTimerRef.current = window.setTimeout(() => revealStep(stepIndex + 1), 650);
      } else {
        // Finalize draw & settle tickets
        const nowIso = new Date().toISOString();
        setState((prev) => {
          let totalWonNow = 0;
          let matchedWinningTickets = 0;
          const updatedTickets = prev.tickets.map((t) => {
            if (t.drawId !== draw.id || t.status !== 'active') return t;
            const res = calculateTicketPrize(t, draw, generated.numbers, generated.bonus);
            if (res.prizeEtb > 0) {
              totalWonNow += res.prizeEtb;
              matchedWinningTickets += 1;
              return {
                ...t,
                status: 'won' as const,
                matchedCount: res.matchedCount,
                bonusMatched: res.bonusMatched,
                prizeEtb: res.prizeEtb,
              };
            }
            return {
              ...t,
              status: 'settled' as const,
              matchedCount: res.matchedCount,
              bonusMatched: res.bonusMatched,
              prizeEtb: 0,
            };
          });

          const newTransactions = [...prev.transactions];
          const newNotifs = [...prev.notifications];

          if (totalWonNow > 0) {
            newTransactions.unshift({
              id: `txn-win-${Date.now()}`,
              type: 'prize',
              amountEtb: totalWonNow,
              method: 'system',
              reference: generateRef('WIN'),
              note: `Prize credited — ${draw.code} (${matchedWinningTickets} ticket${matchedWinningTickets > 1 ? 's' : ''})`,
              status: 'completed',
              createdAt: nowIso,
              userName: profile.firstName,
            });
            newNotifs.unshift({
              id: `notif-win-${Date.now()}`,
              type: 'win',
              title: `Winner Alert · +${formatEtb(totalWonNow)}`,
              message: `You won in ${draw.title} (${draw.code})! Prize credited directly to your wallet.`,
              createdAt: nowIso,
              read: false,
              amountEtb: totalWonNow,
            });
          } else {
            newNotifs.unshift({
              id: `notif-res-${Date.now()}`,
              type: 'result',
              title: `Draw Result · ${draw.code}`,
              message: `Winning numbers: ${generated.numbers.map((n) => String(n).padStart(2, '0')).join(' · ')}${generated.bonus !== undefined ? ` + ${String(generated.bonus).padStart(2, '0')}` : ''}`,
              createdAt: nowIso,
              read: false,
            });
          }

          return {
            ...prev,
            walletBalanceEtb: prev.walletBalanceEtb + totalWonNow,
            draws: prev.draws.map((d) =>
              d.id === draw.id
                ? {
                    ...d,
                    status: 'completed',
                    winningNumbers: generated.numbers,
                    winningBonus: generated.bonus,
                    winnerCount: Math.max(matchedWinningTickets, 18 + Math.floor(Math.random() * 60)),
                  }
                : d
            ),
            tickets: updatedTickets,
            transactions: newTransactions,
            notifications: newNotifs,
          };
        });

        setDrawingDrawId(null);
        hapticNotification('success');
        showToast(
          `Draw ${draw.code} Completed`,
          `Winning numbers: ${generated.numbers.join(', ')}${generated.bonus !== undefined ? ` + Bonus ${generated.bonus}` : ''}`
        );
      }
    };

    if (allSteps > 0) {
      drawTimerRef.current = window.setTimeout(() => revealStep(0), 300);
    }
  };

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const navItems: { id: AppTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'draws', label: 'Draws', icon: CircleDot },
    { id: 'tickets', label: 'Tickets', icon: TicketIcon },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    { id: 'posts', label: 'Updates', icon: Megaphone },
  ];

  return (
    <div className="min-h-[100dvh] w-full flex justify-center bg-[#E6EBE8]">
      <div className="w-full max-w-[430px] min-h-[100dvh] flex flex-col bg-[#F4F6F5] text-[#0C1814] relative sm:border-x sm:border-[#D5DDD8] sm:shadow-[0_12px_40px_rgba(12,24,20,0.08)]">
        {/* Compact Sticky Phone App Bar (52px) */}
        <header className="sticky top-0 z-30 h-[52px] pt-safe bg-white/95 backdrop-blur-md border-b border-[#DDE4E0] px-4 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-[17px] font-bold tracking-tight text-[#064E3B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tewedaj Lottery
          </button>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('admin')}
              className={`min-h-[38px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'admin'
                  ? 'bg-[#047857] text-white'
                  : 'text-[#0C1814] hover:bg-[#EDF1EF]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label="Notifications"
              className="relative min-h-[42px] min-w-[42px] rounded-lg flex items-center justify-center text-[#0C1814] hover:bg-[#EDF1EF] cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B45309] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Transient Toast Banner sized to phone */}
        {toast && (
          <div className="fixed top-[60px] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[406px] z-40 rounded-2xl bg-[#0C1814] text-white p-3.5 shadow-xl flex items-start justify-between gap-3 animate-toast">
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug">{toast.title}</p>
              <p className="text-xs text-white/80 mt-0.5 leading-relaxed">{toast.body}</p>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="text-white/60 hover:text-white shrink-0 min-h-[32px] min-w-[32px] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Scrollable Phone Content */}
        <main className="flex-1 w-full px-4 py-4 pb-[88px]">
          {activeTab === 'home' && (
            <HomeView
              profile={profile}
              walletBalanceEtb={state.walletBalanceEtb}
              draws={state.draws}
              tickets={state.tickets}
              posts={state.posts}
              nowMs={nowMs}
              unreadNotifications={unreadCount}
              onOpenDrawPicker={(draw) => setPickerDraw(draw)}
              onNavigate={navigate}
              onOpenNotifications={() => setNotificationsOpen(true)}
              onOpenDeposit={() => {
                setWalletInitialSheet('deposit');
                navigate('wallet');
              }}
              onOpenPost={(post) => {
                setSelectedPost(post);
                navigate('posts');
              }}
            />
          )}

          {activeTab === 'draws' && (
            <DrawsView
              draws={state.draws}
              tickets={state.tickets}
              nowMs={nowMs}
              drawingDrawId={drawingDrawId}
              revealedNumbers={revealedNumbers}
              revealedBonus={revealedBonus}
              onOpenDrawPicker={(draw) => setPickerDraw(draw)}
              onRunLiveDraw={handleRunLiveDraw}
            />
          )}

          {activeTab === 'tickets' && (
            <TicketsView
              tickets={state.tickets}
              draws={state.draws}
              onBrowseDraws={() => navigate('draws')}
            />
          )}

          {activeTab === 'wallet' && (
            <WalletView
              balanceEtb={state.walletBalanceEtb}
              transactions={state.transactions}
              limits={state.limits}
              notificationPrefs={state.notificationPrefs}
              initialSheet={walletInitialSheet}
              onClearInitialSheet={() => setWalletInitialSheet(null)}
              onDeposit={handleDeposit}
              onWithdraw={handleWithdraw}
              onUpdateLimits={(limits: ResponsibleLimits) =>
                setState((prev) => ({ ...prev, limits }))
              }
              onUpdateNotificationPrefs={(notificationPrefs) =>
                setState((prev) => ({ ...prev, notificationPrefs }))
              }
            />
          )}

          {activeTab === 'posts' && (
            <PostsView
              posts={state.posts}
              likedPostIds={state.likedPostIds}
              selectedPost={selectedPost}
              onSelectPost={setSelectedPost}
              onToggleLike={(postId) => {
                hapticImpact('light');
                setState((prev) => {
                  const already = prev.likedPostIds.includes(postId);
                  return {
                    ...prev,
                    likedPostIds: already
                      ? prev.likedPostIds.filter((id) => id !== postId)
                      : [...prev.likedPostIds, postId],
                    posts: prev.posts.map((p) =>
                      p.id === postId
                        ? { ...p, likes: Math.max(0, p.likes + (already ? -1 : 1)) }
                        : p
                    ),
                  };
                });
              }}
            />
          )}

          {activeTab === 'admin' && (
            <AdminView
              adminUnlocked={state.adminUnlocked}
              onUnlockAdmin={() => setState((prev) => ({ ...prev, adminUnlocked: true }))}
              posts={state.posts}
              draws={state.draws}
              tickets={state.tickets}
              transactions={state.transactions}
              adminSubscribers={state.adminSubscribers}
              drawingDrawId={drawingDrawId}
              onCreatePost={(post) => {
                const nowIso = new Date().toISOString();
                const newPost: AdminPost = {
                  ...post,
                  id: `post-${Date.now()}`,
                  publishedAt: nowIso,
                  likes: 0,
                };
                setState((prev) => ({
                  ...prev,
                  posts: [newPost, ...prev.posts],
                  notifications: [
                    {
                      id: `notif-post-${Date.now()}`,
                      type: 'post',
                      title: `New ${post.category}`,
                      message: post.title,
                      createdAt: nowIso,
                      read: false,
                    },
                    ...prev.notifications,
                  ],
                }));
                showToast('Post Published', post.title);
              }}
              onDeletePost={(postId) =>
                setState((prev) => ({
                  ...prev,
                  posts: prev.posts.filter((p) => p.id !== postId),
                }))
              }
              onTogglePinPost={(postId) =>
                setState((prev) => ({
                  ...prev,
                  posts: prev.posts.map((p) =>
                    p.id === postId ? { ...p, pinned: !p.pinned } : p
                  ),
                }))
              }
              onCreateDraw={(draw) => {
                const newDraw: LotteryDraw = {
                  ...draw,
                  id: `draw-${Date.now()}`,
                  status: 'open',
                  ticketsSold: 0,
                };
                setState((prev) => ({
                  ...prev,
                  draws: [newDraw, ...prev.draws],
                  notifications: [
                    {
                      id: `notif-draw-${Date.now()}`,
                      type: 'jackpot',
                      title: `New Jackpot Open · ${formatEtb(draw.jackpotEtb)}`,
                      message: `${draw.title} (${draw.code}) is now open for ticket purchases.`,
                      createdAt: new Date().toISOString(),
                      read: false,
                    },
                    ...prev.notifications,
                  ],
                }));
                showToast('Draw Launched', `${draw.title} is live.`);
              }}
              onRunLiveDraw={handleRunLiveDraw}
              onUpdateWithdrawalStatus={(txnId, status) => {
                setState((prev) => {
                  const target = prev.transactions.find((t) => t.id === txnId);
                  const refund =
                    status === 'declined' && target && target.userName === profile.firstName
                      ? target.amountEtb
                      : 0;
                  return {
                    ...prev,
                    walletBalanceEtb: prev.walletBalanceEtb + refund,
                    transactions: prev.transactions.map((t) =>
                      t.id === txnId ? { ...t, status } : t
                    ),
                  };
                });
              }}
              onSendAlert={(title, message) => {
                setState((prev) => ({
                  ...prev,
                  notifications: [
                    {
                      id: `notif-alert-${Date.now()}`,
                      type: 'jackpot',
                      title,
                      message,
                      createdAt: new Date().toISOString(),
                      read: false,
                    },
                    ...prev.notifications,
                  ],
                }));
                showToast(title, message);
              }}
            />
          )}
        </main>

        {/* Pinned Bottom Thumb-Zone Tab Bar (62px + safe-area) */}
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-white/95 backdrop-blur-md border-t border-[#DDE4E0] pb-safe sm:border-x sm:border-[#D5DDD8]"
        >
          <div className="grid grid-cols-5 h-[62px] items-center">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    active ? 'text-[#047857]' : 'text-[#5A6D65]'
                  }`}
                >
                  <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.8} />
                  <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Ticket Picker & Secure Checkout Sheet */}
        {pickerDraw && (
          <TicketPickerSheet
            draw={pickerDraw}
            walletBalanceEtb={state.walletBalanceEtb}
            limits={state.limits}
            onClose={() => setPickerDraw(null)}
            onCompletePurchase={handleCompletePurchase}
          />
        )}

        {/* Notifications Drawer */}
        {notificationsOpen && (
          <NotificationsSheet
            notifications={state.notifications}
            onClose={() => setNotificationsOpen(false)}
            onMarkAllRead={() =>
              setState((prev) => ({
                ...prev,
                notifications: prev.notifications.map((n) => ({ ...n, read: true })),
              }))
            }
          />
        )}
      </div>
    </div>
  );
}
