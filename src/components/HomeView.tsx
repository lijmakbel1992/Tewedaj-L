import { ArrowRight, ChevronRight, Clock, ShieldCheck, Ticket as TicketIcon, Trophy, Wallet } from 'lucide-react';
import type { AdminPost, AppTab, LotteryDraw, TelegramProfile, Ticket } from '../types/lottery';
import { formatCountdown, formatEtb, getTimeAgo } from '../lib/format';
import { MediaImage } from './MediaImage';

interface HomeViewProps {
  profile: TelegramProfile;
  walletBalanceEtb: number;
  draws: LotteryDraw[];
  tickets: Ticket[];
  posts: AdminPost[];
  nowMs: number;
  unreadNotifications: number;
  onOpenDrawPicker: (draw: LotteryDraw) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenNotifications: () => void;
  onOpenDeposit: () => void;
  onOpenPost: (post: AdminPost) => void;
}

export function HomeView({
  profile,
  walletBalanceEtb,
  draws,
  tickets,
  posts,
  nowMs,
  onOpenDrawPicker,
  onNavigate,
  onOpenDeposit,
  onOpenPost,
}: HomeViewProps) {
  const openDraws = draws.filter((d) => d.status === 'open');
  const heroDraw = openDraws.find((d) => d.category === 'grand') || openDraws[0];
  const secondaryDraws = openDraws.filter((d) => d.id !== heroDraw?.id);
  const latestCompleted = draws
    .filter((d) => d.status === 'completed' && d.winningNumbers?.length)
    .sort((a, b) => new Date(b.drawTime).getTime() - new Date(a.drawTime).getTime())[0];

  const activeTicketsCount = tickets.filter((t) => t.status === 'active').length;
  const totalWonEtb = tickets.reduce((sum, t) => sum + (t.prizeEtb || 0), 0);
  const orderedPosts = [...posts].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  const countdown = heroDraw ? formatCountdown(heroDraw.drawTime, nowMs) : null;

  return (
    <div className="space-y-5">
      {/* Compact Greeting & Wallet Balance */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#4B5D56] truncate">
            {profile.isTelegramEnvironment ? `Telegram · @${profile.username || profile.firstName}` : 'Telegram Mini App'}
          </p>
          <h1 className="text-[22px] font-bold tracking-tight text-[#0C1814] leading-tight truncate">
            Hello, {profile.firstName}
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenDeposit}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white border border-[#DDE4E0] text-xs font-bold text-[#0C1814] active:scale-[0.98] transition-all tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Wallet className="w-3.5 h-3.5 text-[#047857]" />
          <span>{formatEtb(walletBalanceEtb)}</span>
        </button>
      </div>

      {/* Hero Featured Jackpot sized for phone fold */}
      {heroDraw && (
        <section className="relative rounded-3xl overflow-hidden bg-[#071611] text-white min-h-[214px] flex flex-col justify-between">
          <MediaImage
            src={heroDraw.imageUrl}
            alt={heroDraw.title}
            fallbackTitle={heroDraw.title}
            className="absolute inset-0 w-full h-full object-cover object-right opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#04120D]/95 via-[#061C14]/84 to-[#061C14]/35" />
          <div className="relative z-10 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-emerald-200/90">
                <span>Grand Jackpot</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{heroDraw.code}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatEtb(heroDraw.ticketPriceEtb)}</span>
              </div>
              <h2 className="text-[32px] font-bold tracking-tight leading-[1.08] text-white tabular-nums">
                {formatEtb(heroDraw.jackpotEtb)}
              </h2>
              <p className="text-xs text-white/80 leading-relaxed max-w-[260px]">
                Pick {heroDraw.pickCount} numbers from 1–{heroDraw.maxNumber}
                {heroDraw.bonusMax ? ` + 1 bonus ball.` : '.'}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenDrawPicker(heroDraw)}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-emerald-500 active:bg-emerald-400 active:scale-[0.98] text-[#052016] text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Pick Numbers</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {countdown && (
                <div className="flex items-center gap-1.5 text-xs text-white/90 shrink-0">
                  <Clock className="w-3.5 h-3.5 text-amber-300" />
                  <span className="font-mono font-semibold tabular-nums">
                    {countdown.expired ? 'Ready' : countdown.label}
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 2x2 Key Metrics Grid */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('tickets')}
          className="text-left rounded-2xl bg-white border border-[#DDE4E0] p-3.5 active:scale-[0.99] transition-transform cursor-pointer"
        >
          <p className="text-[11px] text-[#4B5D56]">Active Tickets</p>
          <p className="text-xl font-bold font-display text-[#0C1814] tabular-nums mt-0.5">
            {activeTicketsCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('tickets')}
          className="text-left rounded-2xl bg-white border border-[#DDE4E0] p-3.5 active:scale-[0.99] transition-transform cursor-pointer"
        >
          <p className="text-[11px] text-[#4B5D56]">Total Winnings</p>
          <p className="text-xl font-bold font-display text-[#047857] tabular-nums mt-0.5">
            {formatEtb(totalWonEtb)}
          </p>
        </button>
      </div>

      {/* Latest Result */}
      {latestCompleted && (
        <section className="rounded-2xl bg-white border border-[#DDE4E0] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-[#4B5D56]">
              <Trophy className="w-3.5 h-3.5 text-[#B45309]" />
              <span className="font-semibold text-[#0C1814]">Latest Result</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{latestCompleted.code}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('draws')}
              className="text-xs font-semibold text-[#047857] inline-flex items-center gap-0.5 min-h-[32px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Studio</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            {latestCompleted.winningNumbers?.map((num) => (
              <span
                key={num}
                className="w-10 h-10 rounded-full bg-[#064E3B] text-white font-mono text-xs font-bold flex items-center justify-center tabular-nums shrink-0"
              >
                {String(num).padStart(2, '0')}
              </span>
            ))}
            {latestCompleted.winningBonus !== undefined && (
              <span className="w-10 h-10 rounded-full bg-[#B45309] text-white font-mono text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                {String(latestCompleted.winningBonus).padStart(2, '0')}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#4B5D56] tabular-nums">
            {latestCompleted.winnerCount ?? 0} winners · {getTimeAgo(latestCompleted.drawTime)}
          </p>
        </section>
      )}

      {/* Upcoming Draws List */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0C1814]">Upcoming Draws</h2>
          <button
            type="button"
            onClick={() => onNavigate('draws')}
            className="inline-flex items-center gap-0.5 min-h-[36px] text-xs font-semibold text-[#047857] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>See all</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="space-y-3">
          {secondaryDraws.map((draw) => {
            const cd = formatCountdown(draw.drawTime, nowMs);
            return (
              <div
                key={draw.id}
                className="rounded-2xl bg-white border border-[#DDE4E0] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[11px] text-[#4B5D56] font-mono tabular-nums">
                    {draw.code} · {cd.expired ? 'Ready' : cd.label}
                  </p>
                  <h3 className="text-sm font-bold text-[#0C1814] truncate">{draw.title}</h3>
                  <p className="text-lg font-bold font-display text-[#047857] tabular-nums leading-tight">
                    {formatEtb(draw.jackpotEtb)}
                  </p>
                  <p className="text-[11px] text-[#4B5D56] tabular-nums">
                    Pick {draw.pickCount} · {formatEtb(draw.ticketPriceEtb)}/ticket
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDrawPicker(draw)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#0C1814] active:bg-[#064E3B] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Buy
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Official Updates */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0C1814]">Official Updates</h2>
          <button
            type="button"
            onClick={() => onNavigate('posts')}
            className="inline-flex items-center gap-0.5 min-h-[36px] text-xs font-semibold text-[#047857] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>All posts</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="space-y-3">
          {orderedPosts.slice(0, 2).map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => onOpenPost(post)}
              className="w-full text-left rounded-2xl bg-white border border-[#DDE4E0] overflow-hidden active:scale-[0.99] transition-transform cursor-pointer"
            >
              {post.imageUrl && (
                <div className="h-32 w-full overflow-hidden bg-[#0C1814]">
                  <MediaImage
                    src={post.imageUrl}
                    alt={post.title}
                    fallbackTitle={post.category}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-3.5 space-y-1">
                <p className="text-[11px] text-[#4B5D56]">
                  {post.pinned ? 'Pinned · ' : ''}
                  {post.category} · {getTimeAgo(post.publishedAt)}
                </p>
                <h3 className="text-sm font-bold text-[#0C1814] leading-snug line-clamp-2">
                  {post.title}
                </h3>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Responsible Gaming Footer Note */}
      <div className="rounded-2xl bg-[#EDF1EF] p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
          <p className="text-[11px] text-[#31413B] leading-relaxed">
            Telebirr, CBE Birr & Wallet · 18+ only
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('wallet')}
          className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-white border border-[#DDE4E0] text-[11px] font-semibold text-[#0C1814] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <TicketIcon className="w-3 h-3 text-[#047857]" />
          <span>Limits</span>
        </button>
      </div>
    </div>
  );
}
