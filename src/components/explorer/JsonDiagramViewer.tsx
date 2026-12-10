import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Maximize2, GitBranch } from 'lucide-react';
import {
  HEADER_HEIGHT,
  ROW_HEIGHT,
  buildDiagramLayout,
  computeFitTransform,
  truncateText,
  type NodeRow,
} from './diagramLayout';
import { JsonDiagramModal } from './JsonDiagramModal';

interface JsonDiagramViewerProps {
  data: unknown;
  apiName?: string;
  autoOpenModal?: boolean;
}

export const JsonDiagramViewer: React.FC<JsonDiagramViewerProps> = ({
  data,
  apiName,
  autoOpenModal = true,
}) => {
  const layout = useMemo(() => buildDiagramLayout(data, 'response'), [data]);
  const previewRef = useRef<HTMLDivElement>(null);

  const [modalOpen, setModalOpen] = useState(autoOpenModal);
  const [fit, setFit] = useState({ zoom: 0.75, x: 16, y: 16 });

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setFit(computeFitTransform(layout.width, layout.height, rect.width, rect.height, 16));
  }, [layout.width, layout.height]);

  const valueColor = (kind: NodeRow['kind']) => {
    if (kind === 'string') return 'var(--ok, #10b981)';
    if (kind === 'number' || kind === 'boolean') return 'var(--exp-accent, #FC4628)';
    return 'var(--exp-muted, #8c8c85)';
  };

  return (
    <div className="space-y-3 select-none">
      {/* Compact Header Bar with Prominent Launch Studio Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--exp-border)] text-[11px] font-mono">
        <div className="flex items-center gap-2 text-[var(--exp-muted)]">
          <GitBranch size={13} className="text-[var(--exp-accent)]" />
          <span>
            <strong className="text-[var(--exp-text)]">{layout.nodes.length}</strong> nodes mapped
          </span>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 h-7 px-3 rounded-lg bg-[var(--exp-accent)] text-white text-[11px] font-semibold hover:opacity-95 transition-opacity cursor-pointer"
        >
          <Maximize2 size={11} />
          <span>Open Diagram Studio</span>
        </button>
      </div>

      {/* Crisp Auto-Fitted Clickable Mini Preview */}
      <div
        ref={previewRef}
        onClick={() => setModalOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setModalOpen(true);
          }
        }}
        title="Click to open fullscreen Diagram Studio"
        className="group relative w-full h-[240px] overflow-hidden rounded-lg border border-[var(--exp-border)] bg-[var(--exp-surface)]/40 cursor-pointer hover:border-[var(--exp-accent)]/60 transition-colors"
        style={{
          backgroundImage: 'radial-gradient(var(--exp-border) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <svg width="100%" height="100%" className="block pointer-events-none" aria-label="Diagram preview">
          <g transform={`translate(${fit.x}, ${fit.y}) scale(${fit.zoom})`}>
            {layout.edges.map((e) => {
              const dx = Math.max(24, (e.toX - e.fromX) * 0.55);
              const d = `M ${e.fromX} ${e.fromY} C ${e.fromX + dx} ${e.fromY}, ${e.toX - dx} ${e.toY}, ${e.toX} ${e.toY}`;
              return (
                <path key={e.id} d={d} fill="none" stroke="var(--exp-border)" strokeWidth={1.5} />
              );
            })}

            {layout.nodes.map((node) => (
              <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                <rect
                  width={node.width}
                  height={node.height}
                  rx={8}
                  fill="var(--exp-bg)"
                  stroke={node.path.length === 0 ? 'var(--exp-accent)' : 'var(--exp-border)'}
                  strokeWidth={node.path.length === 0 ? 1.5 : 1}
                />
                <line
                  x1={0}
                  y1={HEADER_HEIGHT}
                  x2={node.width}
                  y2={HEADER_HEIGHT}
                  stroke="var(--exp-border)"
                  strokeWidth={1}
                />
                <text
                  x={10}
                  y={20}
                  fontSize={11}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                  fill={node.path.length === 0 ? 'var(--exp-accent)' : 'var(--exp-text)'}
                >
                  {node.title}
                </text>
                {node.rows.map((row, rIdx) => {
                  const y = HEADER_HEIGHT + 16 + rIdx * ROW_HEIGHT;
                  return (
                    <g key={`${node.id}-p-${rIdx}`}>
                      <text x={10} y={y} fontSize={10} fontFamily="monospace" fill="var(--exp-muted)">
                        {truncateText(row.key, 13)}:
                      </text>
                      <text
                        x={node.width - 10}
                        y={y}
                        textAnchor="end"
                        fontSize={10}
                        fontFamily="monospace"
                        fill={valueColor(row.kind)}
                      >
                        {row.value}
                      </text>
                    </g>
                  );
                })}
              </g>
            ))}
          </g>
        </svg>

        <div className="absolute inset-0 flex items-end justify-center pb-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <span className="px-3 py-1 rounded-full bg-[var(--exp-bg)]/95 border border-[var(--exp-border)] text-[11px] font-mono text-[var(--exp-text)] shadow-sm">
            Click anywhere to open fullscreen Diagram Studio
          </span>
        </div>
      </div>

      {/* Centered Full-Viewport Diagram Studio Modal */}
      <JsonDiagramModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        layout={layout}
        apiName={apiName}
      />
    </div>
  );
};

export default JsonDiagramViewer;
