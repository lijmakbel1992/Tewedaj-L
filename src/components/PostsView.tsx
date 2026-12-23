import { useState } from 'react';
import { Heart, X } from 'lucide-react';
import type { AdminPost } from '../types/lottery';
import { formatDateTime, getTimeAgo } from '../lib/format';
import { MediaImage } from './MediaImage';

interface PostsViewProps {
  posts: AdminPost[];
  likedPostIds: string[];
  onToggleLike: (postId: string) => void;
  selectedPost: AdminPost | null;
  onSelectPost: (post: AdminPost | null) => void;
}

export function PostsView({
  posts,
  likedPostIds,
  onToggleLike,
  selectedPost,
  onSelectPost,
}: PostsViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const categories = ['All', 'Jackpot Alert', 'Winner Story', 'Announcement', 'Guide'];

  const filtered = [...posts]
    .filter((p) => (categoryFilter === 'All' ? true : p.category === categoryFilter))
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#4B5D56]">Tewedaj Lottery Feed</p>
        <h1 className="text-2xl font-bold text-[#0C1814] mt-0.5">Official Updates</h1>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#0C1814] text-white'
                : 'bg-white border border-[#DDE4E0] text-[#4B5D56] hover:text-[#0C1814]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Posts Feed */}
      <div className="space-y-3.5">
        {filtered.map((post) => {
          const liked = likedPostIds.includes(post.id);
          return (
            <article
              key={post.id}
              className="rounded-2xl bg-white border border-[#DDE4E0] overflow-hidden flex flex-col justify-between"
            >
              <button
                type="button"
                onClick={() => onSelectPost(post)}
                className="text-left flex-1 flex flex-col cursor-pointer"
              >
                {post.imageUrl && (
                  <div className="h-40 w-full bg-[#0C1814] overflow-hidden">
                    <MediaImage
                      src={post.imageUrl}
                      alt={post.title}
                      fallbackTitle={post.category}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-4 space-y-1.5 flex-1">
                  <p className="text-[11px] text-[#4B5D56]">
                    {post.pinned ? 'Pinned · ' : ''}
                    {post.category} · {getTimeAgo(post.publishedAt)}
                  </p>
                  <h2 className="text-base font-bold text-[#0C1814] leading-snug">{post.title}</h2>
                  <p className="text-xs text-[#4B5D56] leading-relaxed line-clamp-2">{post.body}</p>
                </div>
              </button>

              <div className="px-4 py-2.5 border-t border-[#EDF1EF] flex items-center justify-between text-[11px] text-[#4B5D56]">
                <span>{post.author}</span>
                <button
                  type="button"
                  onClick={() => onToggleLike(post.id)}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    liked ? 'text-[#047857] bg-emerald-50' : 'text-[#4B5D56] hover:bg-[#F4F6F5]'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-[#047857]' : ''}`} />
                  <span className="tabular-nums">{post.likes}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Post Reader Bottom Sheet */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs">
          <div className="w-full max-w-[430px] max-h-[88dvh] bg-white rounded-t-3xl overflow-hidden flex flex-col animate-sheet shadow-2xl">
            <div className="w-10 h-1.5 rounded-full bg-[#CBD5D0] mx-auto mt-3 shrink-0" />
            <div className="px-4 py-3 border-b border-[#EDF1EF] flex items-center justify-between gap-3 shrink-0">
              <p className="text-xs font-medium text-[#4B5D56] truncate">
                {selectedPost.category} · {formatDateTime(selectedPost.publishedAt)}
              </p>
              <button
                type="button"
                onClick={() => onSelectPost(null)}
                aria-label="Close article"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#4B5D56] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 pb-safe">
              {selectedPost.imageUrl && (
                <div className="h-44 w-full bg-[#0C1814]">
                  <MediaImage
                    src={selectedPost.imageUrl}
                    alt={selectedPost.title}
                    fallbackTitle={selectedPost.category}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-5 space-y-3">
                <h2 className="text-xl font-bold text-[#0C1814] leading-tight">
                  {selectedPost.title}
                </h2>
                <p className="text-xs text-[#4B5D56]">
                  By {selectedPost.author}
                  {selectedPost.sentToTelegram ? ' · Sent to Telegram' : ''}
                </p>
                <p className="text-sm text-[#283631] leading-relaxed whitespace-pre-line">
                  {selectedPost.body}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
