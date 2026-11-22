import React, { useState, useEffect } from 'react';
import { Star, MessageSquarePlus, X, Check, Loader2 } from 'lucide-react';
import { ASSISTANT_URL } from '../../config';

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

export const ReviewsIsland: React.FC = () => {
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apiUrl = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
    ? 'https://fetchly-assistant.kamalaboueid.workers.dev'
    : (ASSISTANT_URL || 'http://localhost:8787');

  useEffect(() => {
    let isMounted = true;
    async function fetchReviews() {
      try {
        const res = await fetch(`${apiUrl}/reviews`);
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
  }, [apiUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedComment = comment.trim();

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
      const res = await fetch(`${apiUrl}/reviews`, {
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
        throw new Error(errJson.error || 'Failed to submit review');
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
      setTimeout(() => {
        setIsModalOpen(false);
        setSubmitted(false);
        setName('');
        setRole('');
        setComment('');
        setRating(5);
      }, 1500);
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      {/* Action Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-mono font-medium uppercase tracking-wider text-[var(--accent)]">
            Community Notes
          </span>
          <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.02em] text-[var(--text)] mt-1">
            Loved by builders worldwide
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1 font-normal max-w-xl">
            Real feedback from frontend developers, mobile engineers, and students who ship with Fetchly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--text-muted)] hover:bg-[var(--surface-2)] transition-all cursor-pointer shadow-sm self-start sm:self-auto select-none"
        >
          <MessageSquarePlus size={16} className="text-[var(--accent)]" />
          <span>Write a review</span>
        </button>
      </div>

      {/* Minimal Reviews Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {reviews.slice(0, 8).map((rev) => (
          <div
            key={rev.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between shadow-sm hover:border-[var(--text-muted)] transition-colors duration-150"
          >
            <div>
              {/* Stars */}
              <div className="flex items-center gap-1 mb-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={13}
                    className={star <= rev.rating ? 'fill-[#FC4628] text-[#FC4628]' : 'text-[var(--border)]'}
                  />
                ))}
              </div>

              {/* Comment text */}
              <p className="text-[13px] text-[var(--text)] leading-relaxed font-sans font-normal">
                "{rev.comment}"
              </p>
            </div>

            {/* Author info */}
            <div className="flex items-center gap-2.5 pt-4 mt-4 border-t border-[var(--border)]">
              <div className="w-7 h-7 rounded-full bg-[var(--surface-2)] text-[var(--text)] font-mono text-[11px] font-semibold flex items-center justify-center select-none uppercase">
                {rev.name.charAt(0)}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-[var(--text)] truncate">
                  {rev.name}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] font-mono truncate">
                  {rev.role || 'Developer'}
                </span>
              </div>
            </div>
          </div>
        ))}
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

                {/* Star rating selector */}
                <div>
                  <label className="block text-[11px] font-mono text-[var(--text-muted)] uppercase mb-1.5">
                    Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 rounded hover:scale-110 transition-transform cursor-pointer bg-transparent border-0"
                        aria-label={`${star} stars`}
                      >
                        <Star
                          size={20}
                          className={star <= rating ? 'fill-[#FC4628] text-[#FC4628]' : 'text-[var(--border)]'}
                        />
                      </button>
                    ))}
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
                    placeholder="e.g. Alex Chen"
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
                    placeholder="e.g. Flutter Dev, CS Student"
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
                    placeholder="What do you think of Fetchly? How did it help your project?"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-xs font-sans outline-none focus:border-[var(--accent)] transition-colors resize-none leading-relaxed"
                  />
                </div>

                {/* Actions */}
                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer bg-transparent border-0"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent)] text-white hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer border-0 shadow-sm"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Publish Review</span>
                    )}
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
