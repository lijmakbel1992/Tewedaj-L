import { useEffect, useState } from 'react';
import {
  Check,
  Lock,
  Pin,
  Play,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { AdminPost, LotteryDraw, Ticket, WalletTransaction } from '../types/lottery';
import { formatDateTime, formatEtb, formatPaymentMethod, getTimeAgo } from '../lib/format';
import { DAILY_DRAW_IMG, HERO_JACKPOT_IMG, POST_WINNER_IMG } from '../lib/storage';
import { sendAdminTelegramBroadcast } from '../lib/telegram';

interface AdminViewProps {
  adminUnlocked: boolean;
  onUnlockAdmin: () => void;
  posts: AdminPost[];
  draws: LotteryDraw[];
  tickets: Ticket[];
  transactions: WalletTransaction[];
  adminSubscribers: number;
  drawingDrawId: string | null;
  onCreatePost: (post: Omit<AdminPost, 'id' | 'publishedAt' | 'likes'>) => void;
  onDeletePost: (postId: string) => void;
  onTogglePinPost: (postId: string) => void;
  onCreateDraw: (draw: Omit<LotteryDraw, 'id' | 'ticketsSold' | 'status'>) => void;
  onRunLiveDraw: (draw: LotteryDraw) => void;
  onUpdateWithdrawalStatus: (txnId: string, status: 'completed' | 'declined') => void;
  onSendAlert: (title: string, message: string) => void;
}

const IMAGE_PRESETS = [
  { label: 'Skyline Banner', url: POST_WINNER_IMG },
  { label: 'Emerald Spheres', url: HERO_JACKPOT_IMG },
  { label: 'Minimal Draw', url: DAILY_DRAW_IMG },
  { label: 'Text Only', url: '' },
];

export function AdminView({
  adminUnlocked,
  onUnlockAdmin,
  posts,
  draws,
  tickets,
  transactions,
  adminSubscribers,
  drawingDrawId,
  onCreatePost,
  onDeletePost,
  onTogglePinPost,
  onCreateDraw,
  onRunLiveDraw,
  onUpdateWithdrawalStatus,
  onSendAlert,
}: AdminViewProps) {
  const [subTab, setSubTab] = useState<'posts' | 'draws' | 'payouts' | 'broadcast'>('posts');
  const [pinRequired, setPinRequired] = useState(false);
  const [botConfigured, setBotConfigured] = useState(false);
  const [botUsername, setBotUsername] = useState('TewedajLotteryBot');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Post Composer state
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<AdminPost['category']>('Announcement');
  const [postBody, setPostBody] = useState('');
  const [postImage, setPostImage] = useState(POST_WINNER_IMG);
  const [postPinned, setPostPinned] = useState(false);
  const [sendToTg, setSendToTg] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);

  // Draw Composer state
  const [drawTitle, setDrawTitle] = useState('');
  const [drawCode, setDrawCode] = useState('');
  const [drawJackpot, setDrawJackpot] = useState('500000');
  const [drawPrice, setDrawPrice] = useState('25');
  const [drawPickCount, setDrawPickCount] = useState('5');
  const [drawMaxNum, setDrawMaxNum] = useState('32');
  const [drawHours, setDrawHours] = useState('6');

  // Broadcast state
  const [alertTitle, setAlertTitle] = useState('');
  const [alertBody, setAlertBody] = useState('');

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data: { pinRequired?: boolean; botConfigured?: boolean; botUsername?: string }) => {
        setPinRequired(Boolean(data.pinRequired));
        setBotConfigured(Boolean(data.botConfigured));
        if (data.botUsername) setBotUsername(data.botUsername);
        if (!data.pinRequired && !adminUnlocked) {
          onUnlockAdmin();
        }
      })
      .catch(() => {
        if (!adminUnlocked) onUnlockAdmin();
      });
  }, [adminUnlocked, onUnlockAdmin]);

  const showNotice = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 4000);
  };

  const handlePinSubmit = async () => {
    setPinError('');
    try {
      const res = await fetch('/api/admin/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        onUnlockAdmin();
      } else {
        setPinError(data.error || 'Incorrect PIN.');
      }
    } catch {
      setPinError('Could not verify PIN.');
    }
  };

  const handlePublishPost = async () => {
    if (!postTitle.trim() || !postBody.trim()) {
      showNotice('Enter both a post title and message.');
      return;
    }
    setIsPublishing(true);
    let deliveredToTg = false;
    let feedback = 'Post published to Tewedaj Lottery.';

    if (sendToTg) {
      const res = await sendAdminTelegramBroadcast({
        title: postTitle.trim(),
        body: postBody.trim(),
        category: postCategory,
      });
      deliveredToTg = res.sent;
      feedback = res.sent
        ? 'Post published and delivered to Telegram bot subscribers.'
        : 'Post published inside app. Connect TELEGRAM_BOT_TOKEN to push externally.';
    }

    onCreatePost({
      title: postTitle.trim(),
      category: postCategory,
      body: postBody.trim(),
      imageUrl: postImage || undefined,
      pinned: postPinned,
      sentToTelegram: deliveredToTg,
      author: 'Tewedaj Admin',
    });

    setPostTitle('');
    setPostBody('');
    setPostPinned(false);
    setIsPublishing(false);
    showNotice(feedback);
  };

  const handleCreateDraw = () => {
    if (!drawTitle.trim()) {
      showNotice('Enter a draw title.');
      return;
    }
    const jackpot = Math.max(1000, Number(drawJackpot) || 100000);
    const price = Math.max(5, Number(drawPrice) || 25);
    const picks = Math.min(6, Math.max(3, Number(drawPickCount) || 5));
    const maxNum = Math.min(49, Math.max(picks + 5, Number(drawMaxNum) || 32));
    const hrs = Math.max(0.25, Number(drawHours) || 4);

    onCreateDraw({
      title: drawTitle.trim(),
      code: drawCode.trim().toUpperCase() || `TWJ-${Math.floor(200 + Math.random() * 799)}`,
      category: jackpot >= 1_000_000 ? 'grand' : picks <= 4 ? 'express' : 'daily',
      jackpotEtb: jackpot,
      ticketPriceEtb: price,
      pickCount: picks,
      maxNumber: maxNum,
      bonusMax: picks === 6 ? 10 : undefined,
      drawTime: new Date(Date.now() + hrs * 3600 * 1000).toISOString(),
      imageUrl: jackpot >= 1_000_000 ? HERO_JACKPOT_IMG : DAILY_DRAW_IMG,
    });

    setDrawTitle('');
    setDrawCode('');
    showNotice('New lottery draw published and open for tickets.');
  };

  const handleBroadcast = async () => {
    if (!alertTitle.trim() || !alertBody.trim()) {
      showNotice('Enter an alert headline and message.');
      return;
    }
    onSendAlert(alertTitle.trim(), alertBody.trim());
    const res = await sendAdminTelegramBroadcast({
      title: alertTitle.trim(),
      body: alertBody.trim(),
      category: 'Jackpot Alert',
    });
    setAlertTitle('');
    setAlertBody('');
    showNotice(res.message);
  };

  const totalRevenue = tickets.reduce((sum, t) => sum + t.priceEtb, 0);
  const totalPayouts = tickets.reduce((sum, t) => sum + (t.prizeEtb || 0), 0);
  const pendingWithdrawals = transactions.filter(
    (t) => t.type === 'withdrawal' && t.status === 'pending'
  );

  if (pinRequired && !adminUnlocked) {
    return (
      <div className="max-w-sm mx-auto py-12 space-y-5">
        <div className="rounded-3xl bg-white border border-[#DDE4E0] p-6 space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#EDF1EF] text-[#047857] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[#0C1814]">Admin Panel Access</h1>
            <p className="text-xs text-[#4B5D56]">Enter your configured admin PIN to continue.</p>
          </div>
          {pinError && <p className="text-xs text-red-700">{pinError}</p>}
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Admin PIN"
            className="w-full min-h-[46px] px-4 rounded-xl border border-[#DDE4E0] text-center font-mono focus:outline-none focus:border-[#047857]"
          />
          <button
            type="button"
            onClick={handlePinSubmit}
            className="w-full min-h-[46px] rounded-xl bg-[#047857] text-white text-sm font-bold cursor-pointer"
          >
            Unlock Admin
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#4B5D56]">
            Tewedaj Lottery Management · @{botUsername}
          </p>
          <h1 className="text-2xl font-bold text-[#0C1814] mt-0.5">Admin Panel</h1>
        </div>
        {statusMessage && (
          <p className="text-xs font-semibold text-[#047857] bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl">
            {statusMessage}
          </p>
        )}
      </div>

      {/* Overview Stats (2x2 Phone Grid) */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5">
          <p className="text-[11px] text-[#4B5D56]">Published Posts</p>
          <p className="text-lg font-bold font-display text-[#0C1814] tabular-nums mt-0.5">
            {posts.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5">
          <p className="text-[11px] text-[#4B5D56]">Ticket Sales</p>
          <p className="text-lg font-bold font-display text-[#047857] tabular-nums mt-0.5">
            {formatEtb(totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5">
          <p className="text-[11px] text-[#4B5D56]">Prize Payouts</p>
          <p className="text-lg font-bold font-display text-[#0C1814] tabular-nums mt-0.5">
            {formatEtb(totalPayouts)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5">
          <p className="text-[11px] text-[#4B5D56]">Bot Subscribers</p>
          <p className="text-lg font-bold font-display text-[#0C1814] tabular-nums mt-0.5">
            {adminSubscribers.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Sub Navigation Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#E7ECE9]">
        {[
          { id: 'posts' as const, label: 'Posts' },
          { id: 'draws' as const, label: 'Draws' },
          { id: 'payouts' as const, label: `Pay (${pendingWithdrawals.length})` },
          { id: 'broadcast' as const, label: 'Alerts' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[38px] px-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === tab.id
                ? 'bg-white text-[#0C1814] shadow-sm'
                : 'text-[#4B5D56]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* POSTS TAB */}
      {subTab === 'posts' && (
        <div className="space-y-4">
          {/* Create Post Composer */}
          <div className="rounded-2xl bg-white border border-[#DDE4E0] p-4 space-y-3.5">
            <h2 className="text-base font-bold text-[#0C1814]">Publish New Post</h2>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#4B5D56]">Headline</span>
              <input
                type="text"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="e.g. Weekend Jackpot boosted to 15M ETB"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] text-sm focus:outline-none focus:border-[#047857]"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#4B5D56]">Category</span>
              <select
                value={postCategory}
                onChange={(e) => setPostCategory(e.target.value as AdminPost['category'])}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] text-sm bg-white focus:outline-none focus:border-[#047857]"
              >
                <option value="Announcement">Announcement</option>
                <option value="Jackpot Alert">Jackpot Alert</option>
                <option value="Winner Story">Winner Story</option>
                <option value="Guide">Guide</option>
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#4B5D56]">Post Body</span>
              <textarea
                rows={4}
                value={postBody}
                onChange={(e) => setPostBody(e.target.value)}
                placeholder="Write your update for Tewedaj Lottery players in English or Amharic..."
                className="w-full p-3.5 rounded-xl border border-[#DDE4E0] text-sm leading-relaxed focus:outline-none focus:border-[#047857]"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#4B5D56] block">Cover Image</span>
              <div className="grid grid-cols-2 gap-2">
                {IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setPostImage(preset.url)}
                    className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      postImage === preset.url
                        ? 'border-[#047857] bg-emerald-50 text-[#064E3B]'
                        : 'border-[#DDE4E0] text-[#4B5D56]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#31413B]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={postPinned}
                  onChange={(e) => setPostPinned(e.target.checked)}
                  className="accent-[#047857] w-4 h-4"
                />
                <span>Pin to top</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendToTg}
                  onChange={(e) => setSendToTg(e.target.checked)}
                  className="accent-[#047857] w-4 h-4"
                />
                <span>Notify Telegram bot</span>
              </label>
            </div>

            <button
              type="button"
              disabled={isPublishing}
              onClick={handlePublishPost}
              className="w-full min-h-[46px] rounded-xl bg-[#047857] active:bg-[#065F46] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isPublishing ? 'Publishing…' : 'Publish Post'}</span>
            </button>
          </div>

          {/* Existing Posts List */}
          <div className="space-y-2.5">
            <h2 className="text-base font-bold text-[#0C1814]">Published Posts ({posts.length})</h2>
            <div className="space-y-2.5">
              {[...posts]
                .sort((a, b) => {
                  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
                  return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
                })
                .map((post) => (
                  <div
                    key={post.id}
                    className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5 flex items-start justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] text-[#4B5D56]">
                        {post.pinned ? 'Pinned · ' : ''}
                        {post.category} · {getTimeAgo(post.publishedAt)}
                      </p>
                      <h3 className="text-sm font-bold text-[#0C1814] leading-snug">{post.title}</h3>
                      <p className="text-xs text-[#4B5D56] line-clamp-2 leading-relaxed">
                        {post.body}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTogglePinPost(post.id)}
                        aria-label={post.pinned ? 'Unpin post' : 'Pin post'}
                        className={`min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                          post.pinned
                            ? 'bg-emerald-50 text-[#047857]'
                            : 'text-[#4B5D56] hover:bg-[#F4F6F5]'
                        }`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        aria-label="Delete post"
                        className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-[#4B5D56] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* DRAWS TAB */}
      {subTab === 'draws' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#DDE4E0] p-4 space-y-3.5">
            <h2 className="text-base font-bold text-[#0C1814]">Create Upcoming Draw</h2>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#4B5D56]">Draw Name</span>
              <input
                type="text"
                value={drawTitle}
                onChange={(e) => setDrawTitle(e.target.value)}
                placeholder="e.g. Meskel Special Jackpot"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] text-sm focus:outline-none focus:border-[#047857]"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[#4B5D56]">Code</span>
                <input
                  type="text"
                  value={drawCode}
                  onChange={(e) => setDrawCode(e.target.value)}
                  placeholder="TWJ-105"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] font-mono text-sm focus:outline-none focus:border-[#047857]"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[#4B5D56]">Hours</span>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={drawHours}
                  onChange={(e) => setDrawHours(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] font-mono text-sm focus:outline-none focus:border-[#047857]"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[#4B5D56]">Jackpot (ETB)</span>
                <input
                  type="number"
                  value={drawJackpot}
                  onChange={(e) => setDrawJackpot(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] font-mono text-sm focus:outline-none focus:border-[#047857]"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[#4B5D56]">Price (ETB)</span>
                <input
                  type="number"
                  value={drawPrice}
                  onChange={(e) => setDrawPrice(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] font-mono text-sm focus:outline-none focus:border-[#047857]"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[#4B5D56]">Pick Count</span>
                <input
                  type="number"
                  min={3}
                  max={6}
                  value={drawPickCount}
                  onChange={(e) => setDrawPickCount(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] font-mono text-sm focus:outline-none focus:border-[#047857]"
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[#4B5D56]">Max Number</span>
                <input
                  type="number"
                  min={12}
                  max={49}
                  value={drawMaxNum}
                  onChange={(e) => setDrawMaxNum(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] font-mono text-sm focus:outline-none focus:border-[#047857]"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={handleCreateDraw}
              className="w-full min-h-[46px] rounded-xl bg-[#0C1814] active:bg-[#064E3B] text-white text-sm font-bold cursor-pointer"
            >
              Launch New Draw
            </button>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-base font-bold text-[#0C1814]">Active & Completed Draws</h2>
            {draws.map((draw) => (
              <div
                key={draw.id}
                className="rounded-2xl bg-white border border-[#DDE4E0] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[11px] text-[#4B5D56] font-mono">
                    {draw.code} · {draw.status === 'open' ? 'Open' : 'Done'}
                  </p>
                  <h3 className="text-sm font-bold text-[#0C1814] truncate">{draw.title}</h3>
                  <p className="text-[11px] text-[#4B5D56] tabular-nums">
                    {formatEtb(draw.jackpotEtb)} · {draw.ticketsSold.toLocaleString()} tickets
                  </p>
                </div>
                {draw.status === 'open' && (
                  <button
                    type="button"
                    disabled={Boolean(drawingDrawId)}
                    onClick={() => onRunLiveDraw(draw)}
                    className="inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-xl bg-[#047857] text-white text-xs font-semibold shrink-0 disabled:opacity-40 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Draw</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAYOUTS TAB */}
      {subTab === 'payouts' && (
        <div className="space-y-3">
          <h2 className="text-base font-bold text-[#0C1814]">Withdrawals & Ledger</h2>
          <div className="rounded-2xl bg-white border border-[#DDE4E0] divide-y divide-[#EDF1EF] overflow-hidden">
            {[...transactions]
              .sort((a, b) => {
                if (a.status === 'pending' && b.status !== 'pending') return -1;
                if (b.status === 'pending' && a.status !== 'pending') return 1;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
              })
              .map((txn) => (
                <div key={txn.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0C1814] truncate">
                        {txn.userName || 'Player'} · {txn.note}
                      </p>
                      <p className="text-[11px] text-[#4B5D56] mt-0.5">
                        {formatPaymentMethod(txn.method)} · {txn.status} · {formatDateTime(txn.createdAt)}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#0C1814] shrink-0">
                      {formatEtb(txn.amountEtb)}
                    </span>
                  </div>
                  {txn.type === 'withdrawal' && txn.status === 'pending' && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateWithdrawalStatus(txn.id, 'completed');
                          showNotice(`Approved ${txn.reference}.`);
                        }}
                        className="min-h-[38px] rounded-lg bg-[#047857] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateWithdrawalStatus(txn.id, 'declined');
                          showNotice(`Declined ${txn.reference}.`);
                        }}
                        className="min-h-[38px] rounded-lg border border-[#DDE4E0] text-red-700 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* BROADCAST TAB */}
      {subTab === 'broadcast' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#DDE4E0] p-4 space-y-3.5">
            <h2 className="text-base font-bold text-[#0C1814]">Send Jackpot Push Alert</h2>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#4B5D56]">Alert Title</span>
              <input
                type="text"
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                placeholder="e.g. 2 hours left for Tonight’s Draw"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DDE4E0] text-sm focus:outline-none focus:border-[#047857]"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#4B5D56]">Message</span>
              <textarea
                rows={4}
                value={alertBody}
                onChange={(e) => setAlertBody(e.target.value)}
                placeholder="Write a short notification sent to players and your Telegram bot channel..."
                className="w-full p-3.5 rounded-xl border border-[#DDE4E0] text-sm focus:outline-none focus:border-[#047857]"
              />
            </label>
            <button
              type="button"
              onClick={handleBroadcast}
              className="w-full min-h-[46px] rounded-xl bg-[#047857] active:bg-[#065F46] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send Push Notification</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#071611] text-white p-5 space-y-3">
            <h2 className="text-base font-bold">Telegram Bot Integration</h2>
            <p className="text-xs text-white/80 leading-relaxed">
              Connect your BotFather bot to run Tewedaj Lottery directly inside Telegram on any smartphone.
            </p>
            <div className="space-y-2 text-xs text-white/80 pt-2 border-t border-white/10">
              <p>
                Bot username: <span className="font-mono text-emerald-300">@{botUsername}</span>
              </p>
              <p>
                Server bot token:{' '}
                <span className="font-mono text-amber-300">
                  {botConfigured ? 'Connected' : 'Configure TELEGRAM_BOT_TOKEN in environment'}
                </span>
              </p>
              <p>
                Webhook endpoint: <span className="font-mono text-white">/api/telegram/webhook</span>
              </p>
              <p>
                Supported commands: <span className="font-mono text-white">/start · /jackpot · /results · /help</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
