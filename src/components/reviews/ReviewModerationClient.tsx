import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Check,
  X,
  Trash2,
  Lock,
  RefreshCw,
  Star,
  LogOut,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';

const LIVE_WORKER_URL = 'https://fetchly-assistant.kamalaboueid.workers.dev';
const SESSION_KEY = 'fetchly_review_admin_pw';

interface AdminReviewItem {
  id: string;
  name: string;
  role: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected' | string;
  created_at?: string;
}

export const ReviewModerationClient: React.FC = () => {
  const [password, setPassword] = useState('');
  const [authPassword, setAuthPassword] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(false);

  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchAdminReviews = useCallback(async (pw: string) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(`${LIVE_WORKER_URL}/reviews/admin`, {
        headers: {
          'X-Admin-Password': pw,
        },
      });
      if (res.status === 401) {
        if (typeof window !== 'undefined') sessionStorage.removeItem(SESSION_KEY);
        setAuthPassword(null);
        setAuthError('Incorrect password. Please try again.');
        return false;
      }
      if (!res.ok) {
        throw new Error('Failed to load reviews');
      }
      const data = await res.json();
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setAuthPassword(pw);
      if (typeof window !== 'undefined') sessionStorage.setItem(SESSION_KEY, pw);
      return true;
    } catch {
      setAuthError('Could not connect to moderation server.');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        fetchAdminReviews(saved);
      }
    }
  }, [fetchAdminReviews]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setIsCheckingAuth(true);
    await fetchAdminReviews(password.trim());
    setIsCheckingAuth(false);
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') sessionStorage.removeItem(SESSION_KEY);
    setAuthPassword(null);
    setPassword('');
    setReviews([]);
  };

  const handleModerate = async (id: string, action: 'approve' | 'reject' | 'delete') => {
    if (!authPassword || actionLoadingId) return;
    setActionLoadingId(id);
    setFeedback(null);

    try {
      const res = await fetch(`${LIVE_WORKER_URL}/reviews/admin/moderate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Password': authPassword,
        },
        body: JSON.stringify({ id, action }),
      });

      if (!res.ok) {
        throw new Error('Action failed');
      }

      if (action === 'delete') {
        setReviews((prev) => prev.filter((r) => r.id !== id));
        setFeedback('Review deleted.');
      } else {
        const nextStatus = action === 'approve' ? 'approved' : 'rejected';
        setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)));
        setFeedback(action === 'approve' ? 'Review accepted & published.' : 'Review rejected.');
      }
    } catch {
      setFeedback('Could not update review. Please try again.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const counts = useMemo(() => {
    return {
      pending: reviews.filter((r) => r.status === 'pending').length,
      approved: reviews.filter((r) => r.status === 'approved').length,
      rejected: reviews.filter((r) => r.status === 'rejected').length,
      all: reviews.length,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (filter === 'all') return reviews;
    return reviews.filter((r) => r.status === filter);
  }, [reviews, filter]);

  if (!authPassword) {
    return (
      <div className="max-w-md mx-auto my-12 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-sm">
        <div className="w-11 h-11 rounded-xl bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center mb-4">
          <Lock size={20} />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--text)]">Review Moderation</h1>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
          Enter your moderation password to inspect, accept, or reject community reviews.
        </p>

        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          {authError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-xs">
              {authError}
            </div>
          )}

          <div>
            <label htmlFor="admin-pw" className="block text-[11px] font-mono uppercase text-[var(--text-muted)] mb-1.5">
              Password
            </label>
            <input
              id="admin-pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter moderation password"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isCheckingAuth || !password.trim()}
            className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent)] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer border-0 flex items-center justify-center gap-2"
          >
            {isCheckingAuth ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>Unlock Moderation</span>
            )}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent)] font-semibold">
            Private Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text)] mt-0.5">
            Community Reviews Moderation
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
            Approve or reject submitted reviews before they appear on the landing page.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => fetchAdminReviews(authPassword)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] hover:border-[var(--text-muted)] transition-colors cursor-pointer"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text-muted)] hover:text-red-500 transition-colors cursor-pointer"
          >
            <LogOut size={14} />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {(
            [
              { id: 'pending', label: 'Pending', icon: Clock },
              { id: 'approved', label: 'Approved', icon: CheckCircle2 },
              { id: 'rejected', label: 'Rejected', icon: XCircle },
              { id: 'all', label: 'All', icon: null },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border-0 ${
                  active
                    ? 'bg-[var(--text)] text-[var(--bg)]'
                    : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {Icon && <Icon size={13} />}
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    active ? 'bg-white/20 text-white' : 'bg-[var(--surface-2)] text-[var(--text-muted)]'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {feedback && (
          <span className="text-xs font-medium text-[var(--accent)]">{feedback}</span>
        )}
      </div>

      {/* Review List */}
      {isLoading && reviews.length === 0 ? (
        <div className="py-16 text-center text-sm text-[var(--text-muted)]">
          Loading reviews...
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 py-14 px-6 text-center">
          <p className="text-sm font-medium text-[var(--text)]">No {filter === 'all' ? '' : filter} reviews</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {filter === 'pending'
              ? 'All submitted reviews have been moderated.'
              : 'Nothing in this status yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredReviews.map((rev) => {
            const busy = actionLoadingId === rev.id;
            return (
              <div
                key={rev.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  {/* Top row: Stars & Status badge */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          className={
                            i < rev.rating ? 'fill-[#FC4628] text-[#FC4628]' : 'text-[var(--border)]'
                          }
                        />
                      ))}
                    </div>

                    <span
                      className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                        rev.status === 'approved'
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                          : rev.status === 'rejected'
                          ? 'bg-red-500/10 text-red-600 border-red-500/20'
                          : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                      }`}
                    >
                      {rev.status || 'pending'}
                    </span>
                  </div>

                  {/* Comment */}
                  <p className="text-sm text-[var(--text)] leading-relaxed">
                    "{rev.comment}"
                  </p>
                </div>

                {/* Author + Action Buttons */}
                <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text)] truncate">{rev.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {rev.role || 'Developer'}
                      {rev.created_at ? ` · ${new Date(rev.created_at).toLocaleDateString()}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {rev.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleModerate(rev.id, 'approve')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer border-0"
                      >
                        <Check size={13} />
                        <span>Accept</span>
                      </button>
                    )}

                    {rev.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleModerate(rev.id, 'reject')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 text-xs font-medium hover:bg-amber-500/20 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <X size={13} />
                        <span>Reject</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleModerate(rev.id, 'delete')}
                      title="Delete permanently"
                      aria-label="Delete review"
                      className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-red-500 hover:border-red-500/30 disabled:opacity-50 transition-colors cursor-pointer bg-transparent"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReviewModerationClient;
