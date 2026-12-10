import React, { useEffect, useState } from 'react';
import { ArrowUp, ExternalLink, ShieldCheck, Key, Globe, Loader2 } from 'lucide-react';
import { ASSISTANT_URL } from '../../config';
import { safeExternalHref } from '../../lib/external-link';

interface CommunitySubmission {
  id: string;
  name: string;
  category: string;
  description: string;
  test_url: string;
  docs_url?: string | null;
  auth: 'none' | 'key';
  cors_ready: number;
  votes: number;
  voted: number;
  created_at: string;
}

export const CommunityVoteBoard: React.FC = () => {
  const [items, setItems] = useState<CommunitySubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [votingId, setVotingId] = useState<string | null>(null);

  const loadSubmissions = async () => {
    try {
      const res = await fetch(`${ASSISTANT_URL}/submissions`);
      if (!res.ok) return;
      const data = await res.json();
      setItems(Array.isArray(data.submissions) ? data.submissions : []);
    } catch {
      // ignore network error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
    const onRefresh = () => loadSubmissions();
    window.addEventListener('fetchly:submission-added', onRefresh);
    return () => window.removeEventListener('fetchly:submission-added', onRefresh);
  }, []);

  const handleVote = async (item: CommunitySubmission) => {
    if (votingId === item.id) return;
    setVotingId(item.id);

    // Optimistic UI update
    const nextVoted = item.voted ? 0 : 1;
    const nextVotes = Math.max(0, item.votes + (nextVoted ? 1 : -1));
    setItems((prev) =>
      prev
        .map((s) => (s.id === item.id ? { ...s, voted: nextVoted, votes: nextVotes } : s))
        .sort((a, b) => b.votes - a.votes)
    );

    try {
      const res = await fetch(`${ASSISTANT_URL}/submissions/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) =>
          prev
            .map((s) =>
              s.id === item.id ? { ...s, voted: data.voted ? 1 : 0, votes: data.votes } : s
            )
            .sort((a, b) => b.votes - a.votes)
        );
      }
    } catch {
      // revert on failure
      loadSubmissions();
    } finally {
      setVotingId(null);
    }
  };

  return (
    <section className="mt-16 pt-12 border-t border-[var(--border)]/70 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-[var(--accent)]">
            Community Voting
          </span>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text)]">
            Proposed APIs Queue
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Upvote the public APIs you want added to Fetchly next — no sign-up required.
          </p>
        </div>
        <span className="text-xs font-mono text-[var(--text-muted)]">
          {items.length} {items.length === 1 ? 'proposal' : 'proposals'}
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 animate-pulse space-y-3"
            >
              <div className="h-4 w-40 rounded bg-[var(--border)]/70" />
              <div className="h-3 w-full rounded bg-[var(--border)]/50" />
              <div className="h-3 w-2/3 rounded bg-[var(--border)]/40" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text)]">No community proposals yet.</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Be the first to suggest a free public API using the live validator above!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => {
            const docsHref = safeExternalHref(item.docs_url || item.test_url);
            const isVoted = Boolean(item.voted);
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0 space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-[15px] font-bold text-[var(--text)] truncate">
                      {item.name}
                    </h3>
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                      · {item.category}
                    </span>
                  </div>

                  <p className="text-xs sm:text-[13px] text-[var(--text-muted)] leading-relaxed line-clamp-2">
                    {item.description}
                  </p>

                  <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px] font-mono">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        item.auth === 'none' ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {item.auth === 'none' ? <ShieldCheck size={12} /> : <Key size={12} />}
                      {item.auth === 'none' ? 'No Key' : 'API Key'}
                    </span>

                    {item.cors_ready === 1 && (
                      <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                        <Globe size={11} />
                        CORS
                      </span>
                    )}

                    {docsHref && (
                      <a
                        href={docsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                      >
                        <span>Docs</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>

                {/* Upvote Button */}
                <button
                  type="button"
                  disabled={votingId === item.id}
                  onClick={() => handleVote(item)}
                  aria-pressed={isVoted}
                  title={isVoted ? 'Remove upvote' : 'Upvote this API'}
                  className={`flex flex-col items-center justify-center min-w-[54px] py-2 px-2.5 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                    isVoted
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--text)]/35'
                  }`}
                >
                  {votingId === item.id ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <ArrowUp size={14} strokeWidth={2.5} />
                  )}
                  <span className="mt-0.5 text-xs font-mono font-bold leading-none">
                    {item.votes}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default CommunityVoteBoard;
