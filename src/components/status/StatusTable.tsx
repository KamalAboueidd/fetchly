import React, { useState } from 'react';

export interface ApiStatItem {
  id: string;
  name: string;
  category: string;
  latest: {
    s: number | null;
    l: number | null;
    p: number;
    c: string | null;
  } | null;
  runs: Array<{
    date: string;
    result: { p: number; s: number | null } | null;
  }>;
  verified: boolean;
  isPassing: boolean;
}

interface StatusTableProps {
  items: ApiStatItem[];
  pageSize?: number;
}

export const StatusTable: React.FC<StatusTableProps> = ({ items, pageSize = 20 }) => {
  const [currentPage, setCurrentPage] = useState(1);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const startIndex = (currentPage - 1) * pageSize;
  const currentItems = items.slice(startIndex, startIndex + pageSize);

  const handlePrev = () => {
    if (currentPage > 1) {
      setCurrentPage((p) => p - 1);
      const el = document.getElementById('status-table-container');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage((p) => p + 1);
      const el = document.getElementById('status-table-container');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <div id="status-table-container" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-2)]/50 text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider">
            <tr>
              <th className="py-3 px-4 font-semibold">API Name</th>
              <th className="py-3 px-3 font-semibold">Category</th>
              <th className="py-3 px-3 font-semibold">Last Status</th>
              <th className="py-3 px-3 font-semibold">Latency</th>
              <th className="py-3 px-3 font-semibold">7-Day History</th>
              <th className="py-3 px-4 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] font-sans">
            {currentItems.map((item) => (
              <tr key={item.id} className="hover:bg-[var(--surface-2)]/30 transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[var(--text)]">{item.name}</span>
                    {item.verified && (
                      <span
                        className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono uppercase tracking-wider bg-emerald-500/10 text-emerald-600 font-semibold border border-emerald-500/20"
                        title="Passed verified consecutive runs"
                      >
                        Verified
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--text-muted)]">{item.id}</div>
                </td>
                <td className="py-3 px-3 text-[var(--text-muted)]">
                  {item.category}
                </td>
                <td className="py-3 px-3">
                  {item.isPassing ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      {item.latest?.s || 200} OK
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-rose-500 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                      {item.latest?.s || 'Down'}
                    </span>
                  )}
                </td>
                <td className="py-3 px-3 font-mono text-[var(--text-muted)]">
                  {item.latest?.l ? `${item.latest.l} ms` : '—'}
                </td>
                <td className="py-3 px-3">
                  <div className="flex items-center gap-1" title="Recent runs">
                    {item.runs.length > 0 ? (
                      item.runs.map((r, i) => (
                        <span
                          key={i}
                          className={`inline-block w-2 h-2 rounded-full ${
                            r.result === null
                              ? 'bg-[var(--border)]'
                              : r.result.p === 1
                                ? 'bg-emerald-500'
                                : 'bg-rose-500'
                          }`}
                          title={`${r.date}: ${r.result ? (r.result.p === 1 ? 'Pass' : 'Fail') : 'No run'}`}
                        />
                      ))
                    ) : (
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">No runs</span>
                    )}
                  </div>
                </td>
                <td className="py-3 px-4 text-right">
                  <a
                    href={`/explorer/${item.id}`}
                    className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                  >
                    Inspect &rarr;
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer: Next and Prev only */}
      <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--surface-2)]/30 flex items-center justify-between text-xs select-none">
        <div className="text-[var(--text-muted)] font-mono text-[11.5px]">
          Showing <span className="font-semibold text-[var(--text)]">{startIndex + 1}</span>–
          <span className="font-semibold text-[var(--text)]">{Math.min(startIndex + pageSize, totalItems)}</span> of{' '}
          <span className="font-semibold text-[var(--text)]">{totalItems}</span> APIs
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentPage === 1}
            aria-label="Previous page"
            className={`px-3 py-1.5 rounded border border-[var(--border)] text-xs font-mono font-medium transition-colors ${
              currentPage === 1
                ? 'opacity-40 cursor-not-allowed bg-transparent text-[var(--text-muted)]'
                : 'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] hover:border-[var(--text-muted)]'
            }`}
          >
            &larr; Prev
          </button>

          <span className="px-2 text-xs font-mono text-[var(--text-muted)]">
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            onClick={handleNext}
            disabled={currentPage === totalPages}
            aria-label="Next page"
            className={`px-3 py-1.5 rounded border border-[var(--border)] text-xs font-mono font-medium transition-colors ${
              currentPage === totalPages
                ? 'opacity-40 cursor-not-allowed bg-transparent text-[var(--text-muted)]'
                : 'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] hover:border-[var(--text-muted)]'
            }`}
          >
            Next &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};

export default StatusTable;

