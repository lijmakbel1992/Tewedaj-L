import { Bell, CheckCheck, Megaphone, Trophy, Wallet, X } from 'lucide-react';
import type { AppNotification } from '../types/lottery';
import { getTimeAgo } from '../lib/format';

interface NotificationsSheetProps {
  notifications: AppNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
}

export function NotificationsSheet({
  notifications,
  onClose,
  onMarkAllRead,
}: NotificationsSheetProps) {
  const ordered = [...notifications].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const iconFor = (type: AppNotification['type']) => {
    switch (type) {
      case 'win':
        return <Trophy className="w-4 h-4 text-[#047857]" />;
      case 'wallet':
        return <Wallet className="w-4 h-4 text-[#047857]" />;
      case 'post':
        return <Megaphone className="w-4 h-4 text-[#B45309]" />;
      default:
        return <Bell className="w-4 h-4 text-[#B45309]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs">
      <div className="w-full max-w-[430px] max-h-[82dvh] bg-white rounded-t-3xl flex flex-col overflow-hidden animate-sheet shadow-2xl pb-safe">
        <div className="w-10 h-1.5 rounded-full bg-[#CBD5D0] mx-auto mt-3 shrink-0" />
        <div className="px-4 py-3.5 border-b border-[#EDF1EF] flex items-center justify-between gap-2 shrink-0">
          <h2 className="text-base font-bold text-[#0C1814]">Notifications</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg text-xs font-semibold text-[#047857] hover:bg-emerald-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark read</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#4B5D56] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-[#EDF1EF] flex-1">
          {ordered.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#4B5D56]">No notifications yet.</p>
          ) : (
            ordered.map((n) => (
              <div
                key={n.id}
                className={`p-4 flex items-start gap-3 ${n.read ? 'bg-white' : 'bg-emerald-50/45'}`}
              >
                <div className="w-9 h-9 rounded-xl bg-[#EDF1EF] flex items-center justify-center shrink-0 mt-0.5">
                  {iconFor(n.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0C1814]">{n.title}</p>
                  <p className="text-xs text-[#4B5D56] mt-0.5 leading-relaxed">{n.message}</p>
                  <p className="text-[11px] text-[#6B7E76] mt-1">{getTimeAgo(n.createdAt)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
