import React, { useState, useEffect, useRef } from 'react';
import { Star, MessageSquarePlus, X, Check, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

export interface ReviewItem {
  id: string;
  name: string;
  role?: string;
  rating: number;
  comment: string;
  created_at?: string;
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

  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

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

  // Sideways carousel auto-scroll (advances smoothly every 3.5s, pauses on hover / touch)
  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      const el = scrollRef.current;
      if (!el) return;

      const maxScroll = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= maxScroll - 12) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: 340, behavior: 'smooth' });
      }
    }, 3500);

    return () => clearInterval(timer);
  }, [isPaused, reviews.length]);

  const handleScroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = direction === 'left' ? -340 : 340;
    el.scrollBy({ left: amount, behavior: 'smooth' });
  };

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

      // Optimistic update
      const newReview: ReviewItem = {
        id: `rev-${Date.now()}`,
        name: trimmedName,
        role: role.trim() || 'Developer',
        rating,
        comment: trimmedComment
      };
      setReviews((prev) => [newReview, ...prev]);
      setSubmitted(true);

      // Scroll to start to show new review
      if (scrollRef.current) {
        scrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
      }

      setTimeout(() => {
        setIsModalOpen(false);
        setSubmitted(false);
        setName('');
        setRole('');
        setComment('');
        setRating(0);
        setHoverRating(0);
      }, 1500);
    } catch (err: any) {
      setError(err?.message || 'Failed to save review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      {/* Action Bar Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[11px] font-mono font-medium text-[var(--accent)] mb-2 select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
            COMMUNITY VOICES
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text)] font-sans">
            Built for builders, proven in practice
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 max-w-xl leading-relaxed">
            What frontend, mobile, and AI developers are saying about testing free APIs on Fetchly.
          </p>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          {/* Sideways Navigation Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleScroll('left')}
              className="w-8 h-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--accent)] transition-colors flex items-center justify-center cursor-pointer shadow-sm active:scale-95"
              aria-label="Previous review"
              title="Previous"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              className="w-8 h-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--accent)] transition-colors flex items-center justify-center cursor-pointer shadow-sm active:scale-95"
              aria-label="Next review"
              title="Next"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-all duration-150 text-xs font-semibold select-none cursor-pointer shadow-sm active:scale-95"
          >
            <MessageSquarePlus size={15} />
            <span>Leave a Review</span>
          </button>
        </div>
      </div>

      {/* Horizontal Carousel Track */}
      <div
        className="relative -mx-4 px-4 sm:mx-0 sm:px-0"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory py-2 pb-4 focus-visible:outline-none"
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none'
          }}
        >
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="group flex flex-col justify-between p-4 sm:p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/40 transition-all duration-200 shadow-sm w-[280px] sm:w-[320px] md:w-[340px] shrink-0 snap-start h-[190px]"
            >
              <div>
                {/* Star Rating */}
                <div className="flex items-center gap-1 mb-2.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={13}
                      className={
                        i < rev.rating
                          ? 'fill-[#FC4628] text-[#FC4628]'
                          : 'fill-transparent text-[var(--border)]'
                      }
                    />
                  ))}
                </div>

                {/* Review Text */}
                <p className="text-xs text-[var(--text)] leading-relaxed font-sans line-clamp-3">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>

              {/* Author Meta */}
              <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-[var(--text)] tracking-tight">
                    {rev.name}
                  </h4>
                  <p className="text-[11px] text-[var(--text-muted)] font-sans">
                    {rev.role || 'Developer'}
                  </p>
                </div>
                <div className="w-6 h-6 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center text-[10px] font-bold text-[var(--text-muted)] uppercase">
                  {rev.name.charAt(0)}
                </div>
              </div>
            </div>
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
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-3">
                  <Check size={24} />
                </div>
                <h3 className="text-base font-semibold text-[var(--text)]">Thank you!</h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">Your review is now live in the community notes.</p>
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
                  <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs">
                    {error}
                  </div>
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
