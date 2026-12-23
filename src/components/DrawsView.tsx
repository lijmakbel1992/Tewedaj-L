import { useState } from 'react';
import { Clock, Play, Trophy } from 'lucide-react';
import type { LotteryDraw, Ticket } from '../types/lottery';
import { formatCountdown, formatDateTime, formatEtb } from '../lib/format';
import { MediaImage } from './MediaImage';

interface DrawsViewProps {
  draws: LotteryDraw[];
  tickets: Ticket[];
  nowMs: number;
  drawingDrawId: string | null;
  revealedNumbers: number[];
  revealedBonus: number | null;
  onOpenDrawPicker: (draw: LotteryDraw) => void;
  onRunLiveDraw: (draw: LotteryDraw) => void;
}

export function DrawsView({
  draws,
  tickets,
  nowMs,
  drawingDrawId,
  revealedNumbers,
  revealedBonus,
  onOpenDrawPicker,
  onRunLiveDraw,
}: DrawsViewProps) {
  const [filter, setFilter] = useState<'all' | 'open' | 'completed'>('all');

  const openDraws = draws.filter((d) => d.status === 'open');
  const completedDraws = draws
    .filter((d) => d.status === 'completed')
    .sort((a, b) => new Date(b.drawTime).getTime() - new Date(a.drawTime).getTime());

  const activeStudioDraw =
    draws.find((d) => d.id === drawingDrawId) || openDraws[0] || completedDraws[0];

  const userTicketCountForDraw = (drawId: string) =>
    tickets.filter((t) => t.drawId === drawId).length;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[11px] font-medium text-[#4B5D56]">Verified Random Draws</p>
        <h1 className="text-[22px] font-bold text-[#0C1814] leading-tight">Live Draws & Results</h1>
      </div>

      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#E7ECE9]">
        {(['all', 'open', 'completed'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filter === tab
                ? 'bg-white text-[#0C1814] shadow-sm'
                : 'text-[#4B5D56]'
            }`}
          >
            {tab === 'all' ? 'All' : tab === 'open' ? 'Open' : 'Results'}
          </button>
        ))}
      </div>

      {/* Live Draw Studio Panel */}
      {activeStudioDraw && (
        <section className="rounded-3xl bg-[#071611] text-white p-5 space-y-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-300">
              <span>
                {drawingDrawId === activeStudioDraw.id
                  ? 'Drawing now'
                  : activeStudioDraw.status === 'open'
                    ? `Next Draw · ${activeStudioDraw.code}`
                    : `Completed · ${activeStudioDraw.code}`}
              </span>
              {activeStudioDraw.status === 'open' && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-mono tabular-nums">
                  <Clock className="w-3 h-3" />
                  {formatCountdown(activeStudioDraw.drawTime, nowMs).label}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold tracking-tight">{activeStudioDraw.title}</h2>
            <p className="text-xs text-white/75 tabular-nums">
              Pool {formatEtb(activeStudioDraw.jackpotEtb)} · {userTicketCountForDraw(activeStudioDraw.id)} your entries
            </p>
          </div>

          {/* Balls fit on one neat row on 360px phones */}
          <div className="flex items-center justify-between gap-1.5 py-1">
            {drawingDrawId === activeStudioDraw.id ? (
              <>
                {Array.from({ length: activeStudioDraw.pickCount }).map((_, idx) => {
                  const num = revealedNumbers[idx];
                  return (
                    <div
                      key={idx}
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-mono text-sm font-bold tabular-nums shrink-0 ${
                        num !== undefined
                          ? 'bg-emerald-400 text-[#052016] animate-ball'
                          : 'bg-white/10 text-white/40 border border-white/15'
                      }`}
                    >
                      {num !== undefined ? String(num).padStart(2, '0') : '—'}
                    </div>
                  );
                })}
                {activeStudioDraw.bonusMax && (
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-mono text-sm font-bold tabular-nums shrink-0 ${
                      revealedBonus !== null
                        ? 'bg-amber-400 text-[#2E1A04] animate-ball'
                        : 'bg-white/10 text-amber-200/50 border border-amber-300/30'
                    }`}
                  >
                    {revealedBonus !== null ? String(revealedBonus).padStart(2, '0') : '★'}
                  </div>
                )}
              </>
            ) : activeStudioDraw.winningNumbers ? (
              <>
                {activeStudioDraw.winningNumbers.map((num) => (
                  <span
                    key={num}
                    className="w-10 h-10 rounded-full bg-emerald-500 text-[#052016] font-mono text-sm font-bold flex items-center justify-center tabular-nums shrink-0"
                  >
                    {String(num).padStart(2, '0')}
                  </span>
                ))}
                {activeStudioDraw.winningBonus !== undefined && (
                  <span className="w-10 h-10 rounded-full bg-amber-400 text-[#2E1A04] font-mono text-sm font-bold flex items-center justify-center tabular-nums shrink-0">
                    {String(activeStudioDraw.winningBonus).padStart(2, '0')}
                  </span>
                )}
              </>
            ) : (
              Array.from({ length: activeStudioDraw.pickCount }).map((_, idx) => (
                <span
                  key={idx}
                  className="w-10 h-10 rounded-full bg-white/10 border border-white/15 text-white/60 font-mono text-xs flex items-center justify-center shrink-0"
                >
                  ?
                </span>
              ))
            )}
          </div>

          {activeStudioDraw.status === 'open' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={Boolean(drawingDrawId)}
                onClick={() => onOpenDrawPicker(activeStudioDraw)}
                className="min-h-[46px] rounded-xl bg-emerald-500 active:bg-emerald-400 disabled:opacity-50 text-[#052016] text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                Buy · {formatEtb(activeStudioDraw.ticketPriceEtb)}
              </button>
              <button
                type="button"
                disabled={Boolean(drawingDrawId)}
                onClick={() => onRunLiveDraw(activeStudioDraw)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[46px] rounded-xl bg-white/12 active:bg-white/20 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{drawingDrawId ? 'Drawing…' : 'Live Draw'}</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Open Draws */}
      {(filter === 'all' || filter === 'open') && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[#0C1814]">Open for Entries</h2>
          {openDraws.map((draw) => {
            const cd = formatCountdown(draw.drawTime, nowMs);
            const myCount = userTicketCountForDraw(draw.id);
            return (
              <div
                key={draw.id}
                className="rounded-2xl bg-white border border-[#DDE4E0] overflow-hidden"
              >
                {draw.imageUrl && (
                  <div className="h-28 w-full bg-[#0C1814] overflow-hidden">
                    <MediaImage
                      src={draw.imageUrl}
                      alt={draw.title}
                      fallbackTitle={draw.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-4 space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#4B5D56] font-mono tabular-nums">
                      <span>{draw.code}</span>
                      <span>{cd.expired ? 'Ready' : cd.label}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#0C1814]">{draw.title}</h3>
                    <p className="text-2xl font-bold font-display text-[#047857] tabular-nums">
                      {formatEtb(draw.jackpotEtb)}
                    </p>
                    <p className="text-[11px] text-[#4B5D56] tabular-nums">
                      Pick {draw.pickCount} (1–{draw.maxNumber})
                      {draw.bonusMax ? ` + Bonus` : ''} · {myCount} bought
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDrawPicker(draw)}
                      className="flex-1 min-h-[46px] rounded-xl bg-[#047857] active:bg-[#065F46] text-white text-sm font-bold cursor-pointer"
                    >
                      Pick · {formatEtb(draw.ticketPriceEtb)}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(drawingDrawId)}
                      onClick={() => onRunLiveDraw(draw)}
                      aria-label={`Simulate live draw for ${draw.title}`}
                      className="min-h-[46px] min-w-[46px] rounded-xl border border-[#DDE4E0] text-[#0C1814] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Completed Results */}
      {(filter === 'all' || filter === 'completed') && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[#0C1814]">Completed Results</h2>
          {completedDraws.map((draw) => (
            <div
              key={draw.id}
              className="rounded-2xl bg-white border border-[#DDE4E0] p-4 space-y-3"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] text-[#4B5D56]">
                  <Trophy className="w-3.5 h-3.5 text-[#B45309]" />
                  <span className="font-mono">{draw.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDateTime(draw.drawTime)}</span>
                </div>
                <h3 className="text-sm font-bold text-[#0C1814]">{draw.title}</h3>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {draw.winningNumbers?.map((num) => (
                  <span
                    key={num}
                    className="w-9 h-9 rounded-full bg-[#064E3B] text-white font-mono text-xs font-semibold flex items-center justify-center tabular-nums"
                  >
                    {String(num).padStart(2, '0')}
                  </span>
                ))}
                {draw.winningBonus !== undefined && (
                  <span className="w-9 h-9 rounded-full bg-[#B45309] text-white font-mono text-xs font-semibold flex items-center justify-center tabular-nums">
                    {String(draw.winningBonus).padStart(2, '0')}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#4B5D56] tabular-nums">
                Jackpot {formatEtb(draw.jackpotEtb)} · {draw.winnerCount ?? 0} winners
              </p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
