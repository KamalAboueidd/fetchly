import React, { useMemo, useState } from 'react';
import { Maximize2, GitBranch } from 'lucide-react';
import {
  HEADER_HEIGHT,
  ROW_HEIGHT,
  buildDiagramLayout,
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
  const [modalOpen, setModalOpen] = useState(autoOpenModal);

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

      {/* Borderless Auto-Scaled Responsive Preview (native SVG viewBox — crisp on every screen size) */}
      <div
        onClick={() => setModalOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setModalOpen(true);
          }
        }}
        className="relative w-full h-[220px] sm:h-[250px] overflow-hidden rounded-lg bg-[var(--exp-surface)]/30 cursor-pointer"
        style={{
          backgroundImage: 'radial-gradient(var(--exp-border) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          preserveAspectRatio="xMidYMid meet"
          className="block pointer-events-none p-2"
          aria-label="Diagram preview"
        >
          {layout.edges.map((e) => {
            const dx = Math.max(24, (e.toX - e.fromX) * 0.55);
            const d = `M ${e.fromX} ${e.fromY} C ${e.fromX + dx} ${e.fromY}, ${e.toX - dx} ${e.toY}, ${e.toX} ${e.toY}`;
            return (
              <path key={e.id} d={d} fill="none" stroke="var(--exp-border)" strokeWidth={1.75} />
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
                strokeWidth={node.path.length === 0 ? 1.75 : 1.25}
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
        </svg>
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
