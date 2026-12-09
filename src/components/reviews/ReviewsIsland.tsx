import React, { useState, useEffect } from 'react';
import { Star, MessageSquarePlus, X, Check, Loader2 } from 'lucide-react';

export interface ReviewItem {
  id: string;
  name: string;
  role?: string;
  rating: number;
  comment: string;
  created_at?: string;
}

// Deterministic colorful gradient avatars matching Fetchly's visual polish
const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #FC4628 0%, #FB923C 100%)',
  'linear-gradient(135deg, #84CC16 0%, #14B8A6 100%)',
  'linear-gradient(135deg, #3B82F6 0%, #D946EF 100%)',
  'linear-gradient(135deg, #9333EA 0%, #F97316 100%)',
  'linear-gradient(135deg, #10B981 0%, #0EA5E9 100%)',
  'linear-gradient(135deg, #F43F5E 0%, #F59E0B 100%)',
  'linear-gradient(135deg, #22C55E 0%, #2563EB 100%)',
  'linear-gradient(135deg, #EC4899 0%, #6366F1 100%)',
];

function getAvatarGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

function formatHandle(rev: ReviewItem): string {
  if (rev.role && rev.role.trim()) return rev.role.trim();
  const slug = rev.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 16);
  return `@${slug || 'developer'}`;
}

const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    name: 'Omar Khaled',
    role: 'Flutter Engineer',
    rating: 5,
    comment: 'Found the exact weather and geo APIs I needed for my Flutter capstone project in under two minutes without annoying signups.'
  },
  {
    id: 'rev-2',
    name: 'Sarah Jenkins',
    role: 'Frontend Developer',
    rating: 5,
    comment: 'The zero-CORS guarantee and in-browser Try It panel saved me hours of mock backend configuration. Truly developer-first.'
  },
  {
    id: 'rev-3',
    name: 'Youssef Nabil',
    role: 'Full-Stack Student',
    rating: 5,
    comment: 'Cleanest API directory on the web. Copying ready Dart and React snippets directly from the explorer is a game changer.'
  },
  {
    id: 'rev-4',
    name: 'Alex Chen',
    role: 'Open Source Builder',
    rating: 5,
    comment: 'The archetypes collection (booking, e-commerce, ai-chatbots) makes assembling demo projects for hackathons effortless.'
  },
  {
    id: 'rev-5',
    name: 'Nadia Hassan',
    role: 'React Developer',
    rating: 5,
    comment: 'Knowing which endpoints need no API key before writing a single fetch call has saved our team so much trial and error.'
  },
  {
    id: 'rev-6',
    name: 'Daniel Park',
    role: 'Indie Maker',
    rating: 5,
    comment: 'Testing live JSON responses and opening snippets right inside the Fetchly Compiler feels effortless. Zero friction.'
  }
];

// Always use live Cloudflare Worker where Cloudflare D1 database (fetchly-reviews) is mounted
const LIVE_WORKER_URL = 'https://fetchly-assistant.kamalaboueid.workers.dev';

export const ReviewsIsland: React.FC = () => {
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchReviews() {
      try {
        const res = await fetch(`${LIVE_WORKER_URL}/reviews`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.reviews && data.reviews.length > 0) {
            setReviews(data.reviews);
          }
        }
      } catch {
        // Keeps INITIAL_REVIEWS on network fail
      }
    }
    fetchReviews();
    return () => { isMounted = false; };
  }, []);

  // Build two balanced rows for the dual-row marquee
  const sourceList = reviews.length >= 4 ? reviews : [...reviews, ...INITIAL_REVIEWS.slice(0, Math.max(0, 6 - reviews.length))];
  const mid = Math.ceil(sourceList.length / 2);
  const rowOneBase = sourceList.slice(0, mid);
  const rowTwoBase = sourceList.slice(mid).length > 0 ? sourceList.slice(mid) : sourceList;

  const ensureFilled = (items: ReviewItem[]) => {
    const out: ReviewItem[] = [];
    while (out.length < 6) {
      out.push(...items);
    }
    return out;
  };

  const rowOne = ensureFilled(rowOneBase);
  const rowTwo = ensureFilled(rowTwoBase);

  const handleOpenModal = () => {
    setRating(0);
    setHoverRating(0);
    setError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedComment = comment.trim();

    if (!rating || rating < 1) {
      setError('Please select a star rating (1 to 5).');
      return;
    }
    if (!trimmedName || trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!trimmedComment || trimmedComment.length < 5) {
      setError('Please write a short review (at least 5 characters).');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${LIVE_WORKER_URL}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          role: role.trim() || 'Developer',
          rating,
          comment: trimmedComment
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to save review');
      }

      setSubmitted(true);

      setTimeout(() => {
        setIsModalOpen(false);
        setSubmitted(false);
        setName('');
        setRole('');
        setComment('');
        setRating(0);
        setHoverRating(0);
      }, 2200);
    } catch (err: any) {
      setError(err?.message || 'Failed to save review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <style>{`
        @keyframes fetchlyMarqueeLeft {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes fetchlyMarqueeRight {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
        .fetchly-marquee-track-left {
          display: flex;
          width: max-content;
          animation: fetchlyMarqueeLeft 42s linear infinite;
        }
        .fetchly-marquee-track-right {
          display: flex;
          width: max-content;
          animation: fetchlyMarqueeRight 46s linear infinite;
        }
        .fetchly-marquee-wrap:hover .fetchly-marquee-track-left,
        .fetchly-marquee-wrap:hover .fetchly-marquee-track-right {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .fetchly-marquee-track-left,
          .fetchly-marquee-track-right {
            animation: none;
          }
        }
      `}</style>

      {/* Action Bar Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text)] font-sans">
            Built for builders, proven in practice
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 max-w-xl leading-relaxed">
            What frontend, mobile, and AI developers are saying about testing free APIs on Fetchly.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-all duration-150 text-xs font-semibold select-none cursor-pointer shadow-sm active:scale-95 self-end sm:self-auto"
        >
          <MessageSquarePlus size={15} />
          <span>Leave a Review</span>
        </button>
      </div>

      {/* Dual-Row Marquee Wall with Soft Edge Fade */}
      <div className="fetchly-marquee-wrap relative overflow-hidden space-y-4 py-1">
        {/* Left & Right edge fades matching Fetchly's background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 z-10 bg-gradient-to-r from-[var(--bg)] via-[var(--bg)]/80 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 z-10 bg-gradient-to-l from-[var(--bg)] via-[var(--bg)]/80 to-transparent"
        />

        {/* Row 1 (scrolls left) */}
        <div className="fetchly-marquee-track-left gap-4">
          {[...rowOne, ...rowOne].map((rev, idx) => (
            <article
              key={`r1-${rev.id}-${idx}`}
              className="flex flex-col gap-3.5 p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/35 transition-colors duration-200 w-[290px] sm:w-[330px] shrink-0 shadow-[0_2px_10px_rgba(0,0,0,0.02)]"
            >
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full shrink-0 shadow-inner"
                  style={{ background: getAvatarGradient(`${rev.id}-${rev.name}`) }}
                />
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-[var(--text)] leading-tight truncate">
                    {rev.name}
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] leading-tight mt-0.5 truncate">
                    {formatHandle(rev)}
                  </p>
                </div>
              </div>
              <p className="text-[13px] sm:text-[13.5px] text-[var(--text)]/90 leading-relaxed font-medium line-clamp-4">
                {rev.comment}
              </p>
            </article>
          ))}
        </div>

        {/* Row 2 (scrolls right) */}
        <div className="fetchly-marquee-track-right gap-4">
          {[...rowTwo, ...rowTwo].map((rev, idx) => (
            <article
              key={`r2-${rev.id}-${idx}`}
              className="flex flex-col gap-3.5 p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/35 transition-colors duration-200 w-[290px] sm:w-[330px] shrink-0 shadow-[0_2px_10px_rgba(0,0,0,0.02)]"
            >
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full shrink-0 shadow-inner"
                  style={{ background: getAvatarGradient(`${rev.name}-${rev.id}-alt`) }}
                />
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-[var(--text)] leading-tight truncate">
                    {rev.name}
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] leading-tight mt-0.5 truncate">
                    {formatHandle(rev)}
                  </p>
                </div>
              </div>
              <p className="text-[13px] sm:text-[13.5px] text-[var(--text)]/90 leading-relaxed font-medium line-clamp-4">
                {rev.comment}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Minimal Add Review Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] p-6 shadow-2xl relative select-none">
            {/* Close button */}
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer bg-transparent border-0"
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            {submitted ? (
              <div className="py-8 flex flex-col items-center justify-center text-center">
                <div className="text-emerald-500 flex items-center justify-center mb-3">
                  <Check size={28} />
                </div>
                <h3 className="text-base font-semibold text-[var(--text)]">Thank you!</h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Your review has been submitted and will appear after moderation.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text)]">
                    Share your experience
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    No account required. Honest thoughts help other developers.
                  </p>
                </div>

                {error && (
                  <p className="text-red-500 text-xs">
                    {error}
                  </p>
                )}

                {/* Star rating selector (White initially, colors upon hover/select) */}
                <div>
                  <label className="block text-[11px] font-mono text-[var(--text-muted)] uppercase mb-1.5">
                    Rating {rating > 0 && <span className="text-[var(--accent)]">({rating}/5)</span>}
                  </label>
                  <div
                    className="flex items-center gap-1.5"
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    {[1, 2, 3, 4, 5].map((star) => {
                      const isSelected = star <= (hoverRating || rating);
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          className="p-1 rounded hover:scale-115 transition-transform cursor-pointer bg-transparent border-0 outline-none"
                          aria-label={`${star} star${star > 1 ? 's' : ''}`}
                        >
                          <Star
                            size={22}
                            className={
                              isSelected
                                ? 'fill-[#FC4628] text-[#FC4628] transition-colors duration-150'
                                : 'fill-white dark:fill-white/10 text-gray-300 dark:text-zinc-600 stroke-[1.5] hover:text-[#FC4628] hover:fill-[#FC4628]/30 transition-colors duration-150'
                            }
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label htmlFor="rev-name" className="block text-[11px] font-mono text-[var(--text-muted)] uppercase mb-1">
                    Your Name *
                  </label>
                  <input
                    id="rev-name"
                    type="text"
                    required
                    maxLength={40}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Osman Khaled"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-xs font-sans outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>

                {/* Role */}
                <div>
                  <label htmlFor="rev-role" className="block text-[11px] font-mono text-[var(--text-muted)] uppercase mb-1">
                    Role / Stack (Optional)
                  </label>
                  <input
                    id="rev-role"
                    type="text"
                    maxLength={40}
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Software Engineer"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-xs font-sans outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>

                {/* Comment */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="rev-comment" className="text-[11px] font-mono text-[var(--text-muted)] uppercase">
                      Review *
                    </label>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      {comment.length}/280
                    </span>
                  </div>
                  <textarea
                    id="rev-comment"
                    required
                    rows={3}
                    maxLength={280}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="What did you like about Fetchly? How did it help your project?"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-xs font-sans outline-none focus:border-[var(--accent)] transition-colors resize-none"
                  />
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer bg-transparent"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-95 active:scale-95 transition-all shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isSubmitting && <Loader2 size={13} className="animate-spin" />}
                    <span>{isSubmitting ? 'Saving...' : 'Publish Review'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewsIsland;
