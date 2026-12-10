import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  Check,
  Copy,
  Download,
  GitBranch,
} from 'lucide-react';
import {
  HEADER_HEIGHT,
  ROW_HEIGHT,
  computeFitTransform,
  nodeMatchesDiagramSearch,
  truncateText,
  type DiagramLayout,
  type DiagramNode,
  type NodeRow,
} from './diagramLayout';
import { formatJsonPath, type PathSyntax } from './jsonPathUtils';

interface JsonDiagramModalProps {
  open: boolean;
  onClose: () => void;
  layout: DiagramLayout;
  apiName?: string;
}

export const JsonDiagramModal: React.FC<JsonDiagramModalProps> = ({
  open,
  onClose,
  layout,
  apiName,
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [zoom, setZoom] = useState(0.95);
  const [pan, setPan] = useState({ x: 24, y: 24 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const [search, setSearch] = useState('');
  const [selectedNode, setSelectedNode] = useState<DiagramNode | null>(null);
  const [pathSyntax, setPathSyntax] = useState<PathSyntax>('js');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const fitToViewport = useCallback(() => {
    const el = canvasRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const fit = computeFitTransform(layout.width, layout.height, rect.width, rect.height, 36);
    setZoom(fit.zoom);
    setPan({ x: fit.x, y: fit.y });
  }, [layout.width, layout.height]);

  // Lock page scroll completely (html + body), handle Escape, and auto-fit when opening
  useEffect(() => {
    if (!open) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const frame = requestAnimationFrame(() => {
      fitToViewport();
    });

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, fitToViewport]);

  // Non-passive native wheel listener on the diagram canvas so wheel zooms diagram without ever scrolling page
  useEffect(() => {
    if (!open) return;
    const el = canvasRef.current;
    if (!el) return;

    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((z) => Math.max(0.25, Math.min(2.2, Number((z + delta).toFixed(2)))));
    };

    el.addEventListener('wheel', onWheelNative, { passive: false });
    return () => el.removeEventListener('wheel', onWheelNative);
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const explorerTheme =
    document.querySelector('.explorer-workspace')?.getAttribute('data-theme') ||
    (document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  const isDark = explorerTheme === 'dark';

  const palette = isDark
    ? {
        bg: '#0D1117',
        surface: '#161B22',
        canvas: '#0A0D12',
        border: '#2B313C',
        text: '#F0F6FC',
        muted: '#8B949E',
        accent: '#FC4628',
        ok: '#34D399',
      }
    : {
        bg: '#FFFFFF',
        surface: '#F7F7F4',
        canvas: '#FAFAF8',
        border: '#E5E5E0',
        text: '#141413',
        muted: '#6B6B66',
        accent: '#FC4628',
        ok: '#059669',
      };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-diagram-node="true"]')) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setTimeout(() => setCopiedText((c) => (c === text ? null : c)), 2000);
    } catch {
      // ignore
    }
  };

  const handleExportSvg = () => {
    const isDark = document.documentElement.classList.contains('dark');
    const bg = isDark ? '#0f1115' : '#fafaf8';
    const cardBg = isDark ? '#161920' : '#ffffff';
    const border = isDark ? '#2a2f3a' : '#e5e5e0';
    const text = isDark ? '#f3f4f6' : '#141413';
    const muted = isDark ? '#9ca3af' : '#6b6b66';
    const accent = '#FC4628';
    const ok = '#10b981';

    const esc = (s: string) =>
      String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const edgesSvg = layout.edges
      .map((e) => {
        const dx = Math.max(24, (e.toX - e.fromX) * 0.55);
        const d = `M ${e.fromX} ${e.fromY} C ${e.fromX + dx} ${e.fromY}, ${e.toX - dx} ${e.toY}, ${e.toX} ${e.toY}`;
        return `<path d="${d}" fill="none" stroke="${border}" stroke-width="1.5" /><circle cx="${e.fromX}" cy="${e.fromY}" r="2.5" fill="${accent}" /><circle cx="${e.toX}" cy="${e.toY}" r="2.5" fill="${muted}" />`;
      })
      .join('');

    const nodesSvg = layout.nodes
      .map((node) => {
        const rowsSvg = node.rows
          .map((row, idx) => {
            const y = HEADER_HEIGHT + 16 + idx * ROW_HEIGHT;
            const col = row.kind === 'string' ? ok : row.kind === 'number' || row.kind === 'boolean' ? accent : muted;
            return `<text x="10" y="${y}" font-size="10.5" font-family="monospace" fill="${muted}">${esc(truncateText(row.key, 14))}:</text><text x="${node.width - 10}" y="${y}" text-anchor="end" font-size="10.5" font-family="monospace" fill="${col}">${esc(row.value)}</text>`;
          })
          .join('');

        return `<g transform="translate(${node.x},${node.y})">
          <rect width="${node.width}" height="${node.height}" rx="8" fill="${cardBg}" stroke="${node.path.length === 0 ? accent : border}" stroke-width="${node.path.length === 0 ? 1.5 : 1}" />
          <line x1="0" y1="${HEADER_HEIGHT}" x2="${node.width}" y2="${HEADER_HEIGHT}" stroke="${border}" stroke-width="1" />
          <text x="10" y="20" font-size="11" font-weight="700" font-family="monospace" fill="${node.path.length === 0 ? accent : text}">${esc(node.title)}</text>
          ${node.badge ? `<text x="${node.width - 10}" y="20" text-anchor="end" font-size="10" font-family="monospace" fill="${muted}">${esc(node.badge)}</text>` : ''}
          ${rowsSvg}
        </g>`;
      })
      .join('');

    const svgDoc = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}">
  <rect width="100%" height="100%" fill="${bg}" />
  ${edgesSvg}
  ${nodesSvg}
</svg>`;

    const blob = new Blob([svgDoc], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(apiName || 'fetchly-response').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-diagram.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const valueColor = (kind: NodeRow['kind']) => {
    if (kind === 'string') return palette.ok;
    if (kind === 'number' || kind === 'boolean') return palette.accent;
    return palette.muted;
  };

  const hasSearch = search.trim().length > 0;
  const matchedCount = hasSearch
    ? layout.nodes.filter((n) => nodeMatchesDiagramSearch(n, search)).length
    : 0;

  return createPortal(
    <div
      className="explorer-workspace fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-5 bg-black/45 backdrop-blur-md overscroll-contain"
      data-theme={explorerTheme}
      style={
        {
          WebkitBackdropFilter: 'blur(10px)',
          backdropFilter: 'blur(10px)',
          '--exp-bg': palette.bg,
          '--exp-surface': palette.surface,
          '--exp-border': palette.border,
          '--exp-text': palette.text,
          '--exp-muted': palette.muted,
          '--exp-accent': palette.accent,
          '--ok': palette.ok,
        } as React.CSSProperties
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="JSON Response Diagram Studio"
    >
      <div
        className="w-[98vw] sm:w-[94vw] max-w-[1440px] h-[92vh] sm:h-[88vh] rounded-2xl border shadow-[0_24px_80px_rgba(0,0,0,0.35)] overflow-hidden flex flex-col select-none"
        style={{ backgroundColor: palette.bg, borderColor: palette.border, color: palette.text }}
      >
        {/* Top Studio Bar */}
        <div
          className="px-4 sm:px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: palette.bg, borderColor: palette.border }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <GitBranch size={16} className="text-[var(--exp-accent)] flex-shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--exp-text)] truncate">
                {apiName ? `${apiName} — Response Diagram` : 'JSON Response Diagram'}
              </h2>
              <p className="text-[11px] font-mono text-[var(--exp-muted)]">
                {layout.nodes.length} nodes · Scroll to zoom · Drag to pan · Click any node to inspect
              </p>
            </div>
          </div>

          {/* Search + Controls + Close */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Search Nodes */}
            <div className="relative w-44 sm:w-56">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--exp-muted)] pointer-events-none"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Highlight key or value..."
                className="w-full h-8 pl-8 pr-7 rounded-lg bg-[var(--exp-surface)] border border-[var(--exp-border)] text-xs font-mono text-[var(--exp-text)] placeholder:text-[var(--exp-muted)]/70 focus:outline-none focus:border-[var(--exp-text)]/40"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--exp-muted)] hover:text-[var(--exp-text)] cursor-pointer"
                  aria-label="Clear highlight"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {hasSearch && (
              <span className="text-[11px] font-mono text-[var(--exp-accent)] font-semibold">
                {matchedCount} {matchedCount === 1 ? 'node' : 'nodes'}
              </span>
            )}

            {/* Zoom & Fit */}
            <div className="flex items-center gap-1 border-l border-[var(--exp-border)] pl-2.5 text-xs font-mono text-[var(--exp-muted)]">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.15).toFixed(2))))}
                className="p-1.5 hover:text-[var(--exp-text)] transition-colors cursor-pointer"
                title="Zoom out"
                aria-label="Zoom out"
              >
                <ZoomOut size={14} />
              </button>
              <span className="w-10 text-center text-[var(--exp-text)]">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                className="p-1.5 hover:text-[var(--exp-text)] transition-colors cursor-pointer"
                title="Zoom in"
                aria-label="Zoom in"
              >
                <ZoomIn size={14} />
              </button>
              <button
                type="button"
                onClick={fitToViewport}
                className="px-2 py-1 text-[11px] hover:text-[var(--exp-text)] transition-colors cursor-pointer inline-flex items-center gap-1"
                title="Fit entire diagram to screen"
              >
                <RotateCcw size={12} />
                <span className="hidden sm:inline">Fit</span>
              </button>
            </div>

            {/* Export SVG */}
            <button
              type="button"
              onClick={handleExportSvg}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[var(--exp-border)] bg-[var(--exp-surface)] text-[11.5px] font-mono text-[var(--exp-text)] hover:border-[var(--exp-text)]/40 transition-colors cursor-pointer"
              title="Download diagram as SVG"
            >
              <Download size={12} />
              <span className="hidden sm:inline">SVG</span>
            </button>

            {/* Close Modal */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:bg-[var(--exp-surface)] transition-colors cursor-pointer"
              aria-label="Close diagram studio"
              title="Close (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Main Workspace: Full Canvas + Optional Right Inspector */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Interactive Pan & Zoom SVG Canvas */}
          <div
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative flex-1 min-h-0 overflow-hidden touch-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{
              backgroundColor: palette.canvas,
              backgroundImage: `radial-gradient(${palette.border} 1px, transparent 1px)`,
              backgroundSize: '20px 20px',
            }}
          >
            <svg
              ref={svgRef}
              width="100%"
              height="100%"
              className="block"
              aria-label="Fullscreen JSON response diagram"
            >
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Edges */}
                {layout.edges.map((e) => {
                  const dx = Math.max(24, (e.toX - e.fromX) * 0.55);
                  const d = `M ${e.fromX} ${e.fromY} C ${e.fromX + dx} ${e.fromY}, ${e.toX - dx} ${e.toY}, ${e.toX} ${e.toY}`;
                  const isSelectedEdge =
                    selectedNode && (e.fromId === selectedNode.id || e.toId === selectedNode.id);
                  return (
                    <g key={e.id}>
                      <path
                        d={d}
                        fill="none"
                        stroke={isSelectedEdge ? palette.accent : palette.border}
                        strokeWidth={isSelectedEdge ? 2 : 1.5}
                      />
                      <circle cx={e.fromX} cy={e.fromY} r={2.8} fill={palette.accent} />
                      <circle cx={e.toX} cy={e.toY} r={2.8} fill={palette.muted} />
                    </g>
                  );
                })}

                {/* Nodes */}
                {layout.nodes.map((node) => {
                  const isMatch = nodeMatchesDiagramSearch(node, search);
                  const isSelected = selectedNode?.id === node.id;
                  const dimmed = hasSearch && !isMatch;

                  return (
                    <g
                      key={node.id}
                      data-diagram-node="true"
                      transform={`translate(${node.x}, ${node.y})`}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSelectedNode(node);
                      }}
                      style={{ opacity: dimmed ? 0.25 : 1, transition: 'opacity 150ms ease' }}
                      className="cursor-pointer"
                    >
                      <rect
                        width={node.width}
                        height={node.height}
                        rx={10}
                        fill={palette.bg}
                        stroke={
                          isSelected || (hasSearch && isMatch) || node.path.length === 0
                            ? palette.accent
                            : palette.border
                        }
                        strokeWidth={isSelected || (hasSearch && isMatch) ? 2 : node.path.length === 0 ? 1.5 : 1}
                      />
                      <line
                        x1={0}
                        y1={HEADER_HEIGHT}
                        x2={node.width}
                        y2={HEADER_HEIGHT}
                        stroke={palette.border}
                        strokeWidth={1}
                      />
                      <text
                        x={11}
                        y={20}
                        fontSize={11.5}
                        fontWeight={700}
                        fontFamily="JetBrains Mono, ui-monospace, monospace"
                        fill={
                          isSelected || node.path.length === 0
                            ? palette.accent
                            : palette.text
                        }
                      >
                        {node.title}
                      </text>
                      {node.badge && (
                        <text
                          x={node.width - 11}
                          y={20}
                          textAnchor="end"
                          fontSize={10}
                          fontFamily="JetBrains Mono, ui-monospace, monospace"
                          fill={palette.muted}
                        >
                          {node.badge}
                        </text>
                      )}

                      {node.rows.map((row, rIdx) => {
                        const y = HEADER_HEIGHT + 16 + rIdx * ROW_HEIGHT;
                        return (
                          <g key={`${node.id}-r-${rIdx}`}>
                            <text
                              x={11}
                              y={y}
                              fontSize={10.5}
                              fontFamily="JetBrains Mono, ui-monospace, monospace"
                              fill={palette.muted}
                            >
                              {truncateText(row.key, 14)}:
                            </text>
                            <text
                              x={node.width - 11}
                              y={y}
                              textAnchor="end"
                              fontSize={10.5}
                              fontFamily="JetBrains Mono, ui-monospace, monospace"
                              fill={valueColor(row.kind)}
                            >
                              {row.value}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Floating Copied Feedback */}
            {copiedText && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-[var(--exp-bg)] border border-[var(--exp-border)] shadow-lg text-xs font-mono text-[var(--ok,#10b981)] flex items-center gap-1.5">
                <Check size={13} />
                <span className="truncate max-w-[70vw]">
                  Copied: <strong className="text-[var(--exp-text)]">{copiedText}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Node Inspector Side Drawer (when a node is clicked) */}
          {selectedNode && (
            <aside className="w-full lg:w-[340px] max-h-[40vh] lg:max-h-none border-t lg:border-t-0 lg:border-l border-[var(--exp-border)] bg-[var(--exp-bg)] flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--exp-border)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-mono font-bold text-[var(--exp-text)] truncate">
                    {selectedNode.fullTitle}{' '}
                    {selectedNode.badge && (
                      <span className="text-[var(--exp-muted)] font-normal">{selectedNode.badge}</span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNode(null)}
                  className="text-[var(--exp-muted)] hover:text-[var(--exp-text)] cursor-pointer"
                  aria-label="Close inspector"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Path + Syntax Switcher */}
              <div className="px-4 py-2.5 border-b border-[var(--exp-border)] bg-[var(--exp-surface)]/40 space-y-2">
                <div className="flex items-center justify-between text-[10.5px] font-mono">
                  <span className="text-[var(--exp-muted)] uppercase">Accessor Path</span>
                  <div className="flex items-center gap-2">
                    {(['js', 'dart', 'python'] as PathSyntax[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setPathSyntax(s)}
                        className={`uppercase cursor-pointer ${
                          pathSyntax === s
                            ? 'text-[var(--exp-accent)] font-bold'
                            : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(formatJsonPath(selectedNode.path, pathSyntax))}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--exp-bg)] border border-[var(--exp-border)] text-[11px] font-mono text-[var(--exp-text)] hover:border-[var(--exp-accent)] transition-colors cursor-pointer"
                >
                  <span className="truncate">{formatJsonPath(selectedNode.path, pathSyntax)}</span>
                  <Copy size={11} className="text-[var(--exp-muted)] flex-shrink-0" />
                </button>
              </div>

              {/* All Fields of Selected Node */}
              <div className="flex-1 overflow-y-auto dark-scroll divide-y divide-[var(--exp-border)]/70 px-4">
                {selectedNode.allRows.length > 0 ? (
                  selectedNode.allRows.map((row, i) => {
                    const fieldPath = formatJsonPath(
                      [...selectedNode.path, row.key.startsWith('[') ? Number(row.key.slice(1, -1)) : row.key],
                      pathSyntax
                    );
                    return (
                      <button
                        key={`${row.key}-${i}`}
                        type="button"
                        onClick={() => handleCopy(fieldPath)}
                        title={`Copy ${fieldPath}`}
                        className="w-full py-2.5 text-left flex items-start justify-between gap-3 hover:opacity-85 transition-opacity cursor-pointer"
                      >
                        <span className="text-[11px] font-mono text-[var(--exp-muted)] flex-shrink-0">
                          {row.key}
                        </span>
                        <span
                          className="text-[11px] font-mono text-right break-all"
                          style={{ color: valueColor(row.kind) }}
                        >
                          {row.fullValue}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <p className="py-6 text-xs font-mono text-[var(--exp-muted)] text-center">
                    Container node with {selectedNode.children.length} child nodes. Click a child node to inspect its fields.
                  </p>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default JsonDiagramModal;
