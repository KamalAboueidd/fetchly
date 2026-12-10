import React, { useMemo, useState, useRef } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2, Check } from 'lucide-react';
import { formatJsonPath, type PathSegment } from './jsonPathUtils';

interface JsonDiagramViewerProps {
  data: unknown;
}

interface NodeRow {
  key: string;
  value: string;
  kind: 'string' | 'number' | 'boolean' | 'null' | 'meta';
}

interface DiagramNode {
  id: string;
  title: string;
  badge?: string;
  path: PathSegment[];
  rows: NodeRow[];
  children: DiagramNode[];
  x: number;
  y: number;
  width: number;
  height: number;
  subtreeHeight: number;
}

interface DiagramEdge {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

const NODE_WIDTH = 228;
const HEADER_HEIGHT = 30;
const ROW_HEIGHT = 20;
const PAD_BOTTOM = 10;
const H_GAP = 64;
const V_GAP = 18;
const MAX_NODES = 42;
const MAX_ROWS_PER_NODE = 6;
const MAX_ARRAY_CHILDREN = 4;

function truncate(str: string, max = 22): string {
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

function formatPrimitiveRow(key: string, val: unknown): NodeRow {
  if (val === null) return { key, value: 'null', kind: 'null' };
  if (typeof val === 'boolean') return { key, value: String(val), kind: 'boolean' };
  if (typeof val === 'number') return { key, value: String(val), kind: 'number' };
  if (typeof val === 'string') return { key, value: `"${truncate(val, 20)}"`, kind: 'string' };
  return { key, value: truncate(String(val), 20), kind: 'meta' };
}

function buildDiagramLayout(rootData: unknown): {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  width: number;
  height: number;
  truncated: boolean;
} {
  let nodeCounter = 0;
  let truncated = false;

  function buildNode(title: string, val: unknown, path: PathSegment[], depth: number): DiagramNode {
    const id = `n-${nodeCounter++}`;
    const rows: NodeRow[] = [];
    const children: DiagramNode[] = [];
    let badge: string | undefined;

    if (Array.isArray(val)) {
      badge = `[${val.length}]`;
      const primItems = val.filter((v) => v === null || typeof v !== 'object');
      const objItems = val.filter((v) => v !== null && typeof v === 'object');

      if (objItems.length === 0) {
        // Pure primitive array
        val.slice(0, MAX_ROWS_PER_NODE).forEach((item, idx) => {
          rows.push(formatPrimitiveRow(`[${idx}]`, item));
        });
        if (val.length > MAX_ROWS_PER_NODE) {
          rows.push({ key: '…', value: `+${val.length - MAX_ROWS_PER_NODE} more`, kind: 'meta' });
        }
      } else {
        // Array of objects / nested arrays
        if (primItems.length > 0) {
          rows.push({ key: 'items', value: `${val.length} total`, kind: 'meta' });
        }
        const limit = Math.min(val.length, MAX_ARRAY_CHILDREN);
        for (let i = 0; i < limit; i++) {
          if (nodeCounter >= MAX_NODES || depth >= 4) {
            truncated = true;
            break;
          }
          const item = val[i];
          if (item !== null && typeof item === 'object') {
            children.push(buildNode(`${title}[${i}]`, item, [...path, i], depth + 1));
          } else {
            rows.push(formatPrimitiveRow(`[${i}]`, item));
          }
        }
        if (val.length > limit) {
          rows.push({ key: 'more', value: `+${val.length - limit} items`, kind: 'meta' });
        }
      }
    } else if (val !== null && typeof val === 'object') {
      const entries = Object.entries(val as Record<string, unknown>);
      badge = `{${entries.length}}`;
      let hiddenPrimitives = 0;

      for (const [k, v] of entries) {
        if (v !== null && typeof v === 'object') {
          if (nodeCounter < MAX_NODES && depth < 4) {
            children.push(buildNode(k, v, [...path, k], depth + 1));
          } else {
            truncated = true;
            const summary = Array.isArray(v)
              ? `[${v.length} items]`
              : `{${Object.keys(v as Record<string, unknown>).length} keys}`;
            if (rows.length < MAX_ROWS_PER_NODE) {
              rows.push({ key: k, value: summary, kind: 'meta' });
            } else {
              hiddenPrimitives++;
            }
          }
        } else {
          if (rows.length < MAX_ROWS_PER_NODE) {
            rows.push(formatPrimitiveRow(k, v));
          } else {
            hiddenPrimitives++;
          }
        }
      }

      if (hiddenPrimitives > 0) {
        rows.push({ key: '…', value: `+${hiddenPrimitives} fields`, kind: 'meta' });
      }
    } else {
      rows.push(formatPrimitiveRow('value', val));
    }

    const height =
      HEADER_HEIGHT +
      (rows.length > 0 ? rows.length * ROW_HEIGHT + PAD_BOTTOM : 8);

    return {
      id,
      title: truncate(title, 20),
      badge,
      path,
      rows,
      children,
      x: 0,
      y: 0,
      width: NODE_WIDTH,
      height,
      subtreeHeight: height,
    };
  }

  function computeSubtreeHeight(node: DiagramNode): number {
    if (node.children.length === 0) {
      node.subtreeHeight = node.height;
      return node.subtreeHeight;
    }
    const childrenTotal =
      node.children.reduce((acc, c) => acc + computeSubtreeHeight(c), 0) +
      V_GAP * (node.children.length - 1);
    node.subtreeHeight = Math.max(node.height, childrenTotal);
    return node.subtreeHeight;
  }

  const allNodes: DiagramNode[] = [];
  const allEdges: DiagramEdge[] = [];

  function assignCoords(node: DiagramNode, depth: number, topY: number) {
    node.x = 24 + depth * (NODE_WIDTH + H_GAP);
    node.y = topY + (node.subtreeHeight - node.height) / 2;
    allNodes.push(node);

    if (node.children.length > 0) {
      const childrenTotal =
        node.children.reduce((acc, c) => acc + c.subtreeHeight, 0) +
        V_GAP * (node.children.length - 1);
      let cursorY = topY + (node.subtreeHeight - childrenTotal) / 2;

      for (const child of node.children) {
        assignCoords(child, depth + 1, cursorY);
        allEdges.push({
          id: `${node.id}->${child.id}`,
          fromX: node.x + node.width,
          fromY: node.y + HEADER_HEIGHT / 2,
          toX: child.x,
          toY: child.y + HEADER_HEIGHT / 2,
        });
        cursorY += child.subtreeHeight + V_GAP;
      }
    }
  }

  const root = buildNode('response', rootData, [], 0);
  computeSubtreeHeight(root);
  assignCoords(root, 0, 24);

  const maxX = Math.max(...allNodes.map((n) => n.x + n.width)) + 32;
  const maxY = Math.max(...allNodes.map((n) => n.y + n.height)) + 32;

  return { nodes: allNodes, edges: allEdges, width: maxX, height: maxY, truncated };
}

export const JsonDiagramViewer: React.FC<JsonDiagramViewerProps> = ({ data }) => {
  const layout = useMemo(() => buildDiagramLayout(data), [data]);

  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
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

  const handleCopyNodePath = async (path: PathSegment[]) => {
    const formatted = formatJsonPath(path, 'js');
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedPath(formatted);
      setTimeout(() => setCopiedPath((c) => (c === formatted ? null : c)), 2000);
    } catch {
      // ignore
    }
  };

  const resetView = () => {
    setZoom(0.92);
    setPan({ x: 0, y: 0 });
  };

  const valueColor = (kind: NodeRow['kind']) => {
    if (kind === 'string') return 'var(--ok, #10b981)';
    if (kind === 'number' || kind === 'boolean') return 'var(--exp-accent, #FC4628)';
    return 'var(--exp-muted, #8c8c85)';
  };

  return (
    <div className="space-y-2.5 select-none">
      {/* Top Diagram Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--exp-border)] text-[11px] font-mono">
        <div className="flex items-center gap-2.5 text-[var(--exp-muted)]">
          <span>
            <strong className="text-[var(--exp-text)]">{layout.nodes.length}</strong> nodes
          </span>
          <span>·</span>
          <span>Drag to pan · Click node to copy path</span>
          {layout.truncated && (
            <>
              <span>·</span>
              <span className="text-[var(--exp-accent)]">Preview capped for speed</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 text-[var(--exp-muted)]">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.45, +(z - 0.15).toFixed(2)))}
            className="p-1 hover:text-[var(--exp-text)] transition-colors cursor-pointer"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut size={13} />
          </button>
          <span className="w-10 text-center text-[var(--exp-text)]">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
            className="p-1 hover:text-[var(--exp-text)] transition-colors cursor-pointer"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn size={13} />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="p-1 hover:text-[var(--exp-text)] transition-colors cursor-pointer"
            title="Reset zoom & position"
            aria-label="Reset view"
          >
            <RotateCcw size={12} />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="p-1 hover:text-[var(--exp-text)] transition-colors cursor-pointer"
            title={expanded ? 'Compact height' : 'Expand canvas'}
            aria-label={expanded ? 'Compact height' : 'Expand canvas'}
          >
            {expanded ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          </button>
        </div>
      </div>

      {/* Copied path toast */}
      {copiedPath && (
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--ok,#10b981)]">
          <Check size={12} />
          <span>
            Copied path: <strong className="text-[var(--exp-text)]">{copiedPath}</strong>
          </span>
        </div>
      )}

      {/* Interactive SVG Graph Canvas */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative w-full overflow-hidden rounded-lg border border-[var(--exp-border)] bg-[var(--exp-surface)]/40 touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${expanded ? 'h-[520px]' : 'h-[320px]'}`}
        style={{
          backgroundImage: 'radial-gradient(var(--exp-border) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <svg
          width="100%"
          height="100%"
          className="block"
          aria-label="Interactive JSON response diagram"
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Cubic Bezier Edges */}
            {layout.edges.map((e) => {
              const dx = Math.max(24, (e.toX - e.fromX) * 0.55);
              const d = `M ${e.fromX} ${e.fromY} C ${e.fromX + dx} ${e.fromY}, ${e.toX - dx} ${e.toY}, ${e.toX} ${e.toY}`;
              return (
                <g key={e.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke="var(--exp-border)"
                    strokeWidth={1.5}
                  />
                  <circle cx={e.fromX} cy={e.fromY} r={2.5} fill="var(--exp-accent)" />
                  <circle cx={e.toX} cy={e.toY} r={2.5} fill="var(--exp-muted)" />
                </g>
              );
            })}

            {/* Graph Nodes */}
            {layout.nodes.map((node) => (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => handleCopyNodePath(node.path)}
                className="cursor-pointer"
              >
                <rect
                  width={node.width}
                  height={node.height}
                  rx={8}
                  fill="var(--exp-bg)"
                  stroke={node.path.length === 0 ? 'var(--exp-accent)' : 'var(--exp-border)'}
                  strokeWidth={node.path.length === 0 ? 1.5 : 1}
                />
                {/* Header Divider */}
                <line
                  x1={0}
                  y1={HEADER_HEIGHT}
                  x2={node.width}
                  y2={HEADER_HEIGHT}
                  stroke="var(--exp-border)"
                  strokeWidth={1}
                />
                {/* Node Title */}
                <text
                  x={10}
                  y={19}
                  fontSize={11}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                  fill={node.path.length === 0 ? 'var(--exp-accent)' : 'var(--exp-text)'}
                >
                  {node.title}
                </text>
                {/* Node Count Badge */}
                {node.badge && (
                  <text
                    x={node.width - 10}
                    y={19}
                    textAnchor="end"
                    fontSize={10}
                    fontFamily="JetBrains Mono, ui-monospace, monospace"
                    fill="var(--exp-muted)"
                  >
                    {node.badge}
                  </text>
                )}

                {/* Primitive Key-Value Rows */}
                {node.rows.map((row, rIdx) => {
                  const y = HEADER_HEIGHT + 16 + rIdx * ROW_HEIGHT;
                  return (
                    <g key={`${node.id}-r-${rIdx}`}>
                      <text
                        x={10}
                        y={y}
                        fontSize={10.5}
                        fontFamily="JetBrains Mono, ui-monospace, monospace"
                        fill="var(--exp-muted)"
                      >
                        {truncate(row.key, 13)}:
                      </text>
                      <text
                        x={node.width - 10}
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
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
};

export default JsonDiagramViewer;
