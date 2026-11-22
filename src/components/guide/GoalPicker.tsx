import React, { useState, useEffect } from 'react';
import { GUIDE_GOALS, type GoalStack } from '../../data/guideData';
import type { ApiEntry } from '../../types/api';
import type { StatusHistory } from '../../lib/status';
import { toneOf, TONE_BAR_COLORS, TONE_TEXT_COLORS } from '../health';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';

interface GoalPickerProps {
  apis: ApiEntry[];
  statusHistory: StatusHistory;
  goalIcons: Record<string, string>; // mapping from slug to icon URL
}

export const GoalPicker: React.FC<GoalPickerProps> = ({
  apis,
  statusHistory,
  goalIcons,
}) => {
  const [selectedGoal, setSelectedGoal] = useState<GoalStack>(() => {
    if (typeof window !== 'undefined') {
      const urlGoal = new URLSearchParams(window.location.search).get('goal');
      const savedGoal = localStorage.getItem('fetchly_guide_goal');
      const slug = urlGoal || savedGoal;
      const found = GUIDE_GOALS.find((g) => g.slug === slug);
      if (found) return found;
    }
    return GUIDE_GOALS[0];
  });

  // Sync with URL and localStorage
  const handleSelectGoal = (goal: GoalStack) => {
    setSelectedGoal(goal);
    if (typeof window !== 'undefined') {
      localStorage.setItem('fetchly_guide_goal', goal.slug);
      const url = new URL(window.location.href);
      url.searchParams.set('goal', goal.slug);
      window.history.replaceState({}, '', url.toString());

      // Custom event to notify SnippetBuilder
      window.dispatchEvent(
        new CustomEvent('fetchly_goal_changed', { detail: { goal } })
      );
    }
  };

  const apiMap = new Map<string, ApiEntry>();
  apis.forEach((a) => apiMap.set(a.id, a));

  const starterApiObjects = selectedGoal.starterApis
    .map((id) => apiMap.get(id))
    .filter(Boolean) as ApiEntry[];

  return (
    <section id="goals" className="py-14 sm:py-20 border-b border-[var(--border)]">
      <div className="max-w-[70ch]">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
          Tailored Workflows
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
          What are you building?
        </h2>
        <p className="mt-2 text-base sm:text-[17px] text-[var(--text-muted)] leading-relaxed">
          Selecting your target archetype personalizes the code snippets, suggested starters, and architectural best practices on this page.
        </p>
      </div>

      {/* 5 Archetype Cards */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {GUIDE_GOALS.map((goal) => {
          const isSelected = selectedGoal.slug === goal.slug;
          const iconUrl = goalIcons[goal.slug];

          return (
            <button
              key={goal.slug}
              type="button"
              onClick={() => handleSelectGoal(goal)}
              className={`text-left p-4 rounded-xl border transition-all duration-150 flex flex-col justify-between min-h-[140px] select-none ${
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--surface-2)] shadow-sm ring-1 ring-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)] hover:border-[var(--border)]'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-3">
                {iconUrl ? (
                  <img
                    src={iconUrl}
                    alt=""
                    width={40}
                    height={40}
                    className="w-10 h-10 object-contain select-none"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[var(--surface-2)] flex items-center justify-center">
                    <Layers className="w-5 h-5 text-[var(--accent)]" />
                  </div>
                )}

                {isSelected && (
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent)] flex-shrink-0" />
                )}
              </div>

              <div>
                <h3
                  className={`text-sm font-semibold tracking-tight ${
                    isSelected ? 'text-[var(--text)]' : 'text-[var(--text)]'
                  }`}
                >
                  {goal.name}
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2">
                  {goal.tagline}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Starter Stack Strip */}
      <div className="mt-6 p-5 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
                Starter Stack Blueprint
              </span>
              <span className="text-xs text-[var(--text-muted)]">• {selectedGoal.name}</span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
              {selectedGoal.description}
            </p>
          </div>

          <a
            href={`/collections?stack=${selectedGoal.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline flex-shrink-0"
          >
            <span>Explore full {selectedGoal.name} stack</span>
            <ArrowRight size={13} />
          </a>
        </div>

        {/* 3 Matching Starter APIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {starterApiObjects.map((api) => {
            const probe = statusHistory[api.id]?.latest;
            const latency = probe?.latency ?? null;
            const isOk = probe?.ok ?? true;
            const tone = toneOf(latency, isOk);

            return (
              <a
                key={api.id}
                href={`/explorer/${api.id}`}
                className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--accent)]/50 transition-colors flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider">
                      {api.category}
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px] font-mono">
                      <span className={`w-2 h-2 rounded-full ${TONE_BAR_COLORS[tone]}`} />
                      <span className={TONE_TEXT_COLORS[tone]}>
                        {latency !== null ? `${latency}ms` : 'Verified'}
                      </span>
                    </div>
                  </div>

                  <h4 className="text-sm font-semibold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                    {api.name}
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2">
                    {api.description}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                  <span>{api.auth === 'none' ? 'No key required' : 'Key required'}</span>
                  <span>{api.cors ? 'CORS OK' : 'Proxy needed'}</span>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
