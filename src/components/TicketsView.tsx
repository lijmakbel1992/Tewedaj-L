import { useState } from 'react';
import { Ticket as TicketIcon, Trophy } from 'lucide-react';
import type { LotteryDraw, Ticket } from '../types/lottery';
import { formatDateTime, formatEtb, formatPaymentMethod } from '../lib/format';

interface TicketsViewProps {
  tickets: Ticket[];
  draws: LotteryDraw[];
  onBrowseDraws: () => void;
}

export function TicketsView({ tickets, draws, onBrowseDraws }: TicketsViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'won' | 'settled'>('all');

  const drawMap = new Map(draws.map((d) => [d.id, d]));

  const totalSpent = tickets.reduce((sum, t) => sum + t.priceEtb, 0);
  const totalWon = tickets.reduce((sum, t) => sum + (t.prizeEtb || 0), 0);
  const activeCount = tickets.filter((t) => t.status === 'active').length;
  const wonCount = tickets.filter((t) => t.status === 'won').length;

  const filtered = [...tickets]
    .filter((t) => (filter === 'all' ? true : t.status === filter))
    .sort((a, b) => new Date(b.purchasedAt).getTime() - new Date(a.purchasedAt).getTime());

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-[#4B5D56]">History & Wins</p>
          <h1 className="text-[22px] font-bold text-[#0C1814] leading-tight">My Tickets</h1>
        </div>
        <button
          type="button"
          onClick={onBrowseDraws}
          className="min-h-[40px] px-3.5 rounded-xl bg-[#047857] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
        >
          Buy Ticket
        </button>
      </div>

      {/* Compact 2x2 Summary */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5">
          <p className="text-[11px] text-[#4B5D56]">Total Spent</p>
          <p className="text-lg font-bold font-display text-[#0C1814] tabular-nums mt-0.5">
            {formatEtb(totalSpent)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5">
          <p className="text-[11px] text-[#4B5D56]">Total Won</p>
          <p className="text-lg font-bold font-display text-[#047857] tabular-nums mt-0.5">
            {formatEtb(totalWon)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5">
          <p className="text-[11px] text-[#4B5D56]">Active Entries</p>
          <p className="text-lg font-bold font-display text-[#0C1814] tabular-nums mt-0.5">
            {activeCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5">
          <p className="text-[11px] text-[#4B5D56]">Winning Tickets</p>
          <p className="text-lg font-bold font-display text-[#B45309] tabular-nums mt-0.5">
            {wonCount}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#E7ECE9]">
        {(['all', 'active', 'won', 'settled'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`min-h-[38px] rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
              filter === tab
                ? 'bg-white text-[#0C1814] shadow-sm'
                : 'text-[#4B5D56]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tickets List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#DDE4E0] p-8 text-center space-y-2.5">
          <TicketIcon className="w-7 h-7 text-[#93A39C] mx-auto" />
          <p className="text-sm font-semibold text-[#0C1814]">No tickets here</p>
          <p className="text-xs text-[#4B5D56]">Pick numbers in an open draw to track entries.</p>
          <button
            type="button"
            onClick={onBrowseDraws}
            className="min-h-[42px] px-5 rounded-xl bg-[#0C1814] text-white text-xs font-semibold cursor-pointer"
          >
            Explore Draws
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ticket) => {
            const draw = drawMap.get(ticket.drawId);
            const winSet = new Set(draw?.winningNumbers || []);
            const winBonus = draw?.winningBonus;

            return (
              <article
                key={ticket.id}
                className="rounded-2xl bg-white border border-[#DDE4E0] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#4B5D56] font-mono">
                      {ticket.ticketCode} · {ticket.drawCode}
                    </p>
                    <h3 className="text-sm font-bold text-[#0C1814] truncate mt-0.5">
                      {ticket.drawTitle}
                    </h3>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-[11px] font-semibold ${
                        ticket.status === 'won'
                          ? 'text-[#047857]'
                          : ticket.status === 'active'
                            ? 'text-[#B45309]'
                            : 'text-[#4B5D56]'
                      }`}
                    >
                      {ticket.status === 'won'
                        ? 'Winner'
                        : ticket.status === 'active'
                          ? 'Pending'
                          : 'Settled'}
                    </p>
                    {ticket.status === 'won' && ticket.prizeEtb ? (
                      <p className="text-xs font-bold font-mono text-[#047857] tabular-nums inline-flex items-center gap-1">
                        <Trophy className="w-3 h-3" />+{formatEtb(ticket.prizeEtb)}
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#4B5D56] font-mono tabular-nums">
                        {formatEtb(ticket.priceEtb)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Single-row phone-sized balls */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {ticket.numbers.map((num) => {
                    const matched = draw?.status === 'completed' && winSet.has(num);
                    return (
                      <span
                        key={num}
                        className={`w-9 h-9 rounded-full font-mono text-xs font-semibold flex items-center justify-center tabular-nums ${
                          matched
                            ? 'bg-[#047857] text-white'
                            : 'bg-[#F4F6F5] text-[#0C1814]'
                        }`}
                      >
                        {String(num).padStart(2, '0')}
                      </span>
                    );
                  })}
                  {ticket.bonusNumber !== undefined && (
                    <span
                      className={`w-9 h-9 rounded-full font-mono text-xs font-semibold flex items-center justify-center tabular-nums ${
                        draw?.status === 'completed' && winBonus === ticket.bonusNumber
                          ? 'bg-[#B45309] text-white'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {String(ticket.bonusNumber).padStart(2, '0')}
                    </span>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[#EDF1EF] flex items-center justify-between gap-2 text-[11px] text-[#4B5D56]">
                  <span className="truncate">{formatPaymentMethod(ticket.paymentMethod)} · {ticket.paymentRef}</span>
                  <span className="shrink-0">{formatDateTime(ticket.purchasedAt)}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
