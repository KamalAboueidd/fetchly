import type { PathSegment } from './jsonPathUtils';

export interface NodeRow {
  key: string;
  value: string;
  fullValue: string;
  kind: 'string' | 'number' | 'boolean' | 'null' | 'meta';
}

export interface DiagramNode {
  id: string;
  title: string;
  fullTitle: string;
  badge?: string;
  path: PathSegment[];
  rows: NodeRow[];
  allRows: NodeRow[];
  children: DiagramNode[];
  x: number;
  y: number;
  width: number;
  height: number;
  subtreeHeight: number;
}

export interface DiagramEdge {
  id: string;
  fromId: string;
  toId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface DiagramLayout {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  width: number;
  height: number;
  truncated: boolean;
}

export const NODE_WIDTH = 244;
export const HEADER_HEIGHT = 32;
export const ROW_HEIGHT = 20;
const PAD_BOTTOM = 10;
const H_GAP = 72;
const V_GAP = 20;
const MAX_NODES = 48;
const MAX_ROWS_PER_NODE = 6;
const MAX_ARRAY_CHILDREN = 5;

export function truncateText(str: string, max = 22): string {
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

function formatPrimitiveRow(key: string, val: unknown): NodeRow {
  if (val === null) return { key, value: 'null', fullValue: 'null', kind: 'null' };
  if (typeof val === 'boolean') {
    const s = String(val);
    return { key, value: s, fullValue: s, kind: 'boolean' };
  }
  if (typeof val === 'number') {
    const s = String(val);
    return { key, value: s, fullValue: s, kind: 'number' };
  }
  if (typeof val === 'string') {
    return { key, value: `"${truncateText(val, 22)}"`, fullValue: val, kind: 'string' };
  }
  const s = String(val);
  return { key, value: truncateText(s, 22), fullValue: s, kind: 'meta' };
}

export function buildDiagramLayout(rootData: unknown, rootLabel = 'response'): DiagramLayout {
  let nodeCounter = 0;
  let truncated = false;

  function buildNode(title: string, val: unknown, path: PathSegment[], depth: number): DiagramNode {
    const id = `n-${nodeCounter++}`;
    const rows: NodeRow[] = [];
    const allRows: NodeRow[] = [];
    const children: DiagramNode[] = [];
    let badge: string | undefined;

    if (Array.isArray(val)) {
      badge = `[${val.length}]`;
      const objItems = val.filter((v) => v !== null && typeof v === 'object');

      if (objItems.length === 0) {
        val.forEach((item, idx) => {
          const r = formatPrimitiveRow(`[${idx}]`, item);
          allRows.push(r);
          if (idx < MAX_ROWS_PER_NODE) rows.push(r);
        });
        if (val.length > MAX_ROWS_PER_NODE) {
          rows.push({
            key: '…',
            value: `+${val.length - MAX_ROWS_PER_NODE} more`,
            fullValue: `${val.length - MAX_ROWS_PER_NODE} more items`,
            kind: 'meta',
          });
        }
      } else {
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
            const r = formatPrimitiveRow(`[${i}]`, item);
            allRows.push(r);
            if (rows.length < MAX_ROWS_PER_NODE) rows.push(r);
          }
        }
        if (val.length > limit) {
          const r: NodeRow = {
            key: 'items',
            value: `+${val.length - limit} more`,
            fullValue: `${val.length} total items`,
            kind: 'meta',
          };
          rows.push(r);
          allRows.push(r);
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
            const r: NodeRow = { key: k, value: summary, fullValue: summary, kind: 'meta' };
            allRows.push(r);
            if (rows.length < MAX_ROWS_PER_NODE) rows.push(r);
            else hiddenPrimitives++;
          }
        } else {
          const r = formatPrimitiveRow(k, v);
          allRows.push(r);
          if (rows.length < MAX_ROWS_PER_NODE) rows.push(r);
          else hiddenPrimitives++;
        }
      }

      if (hiddenPrimitives > 0) {
        rows.push({
          key: '…',
          value: `+${hiddenPrimitives} fields`,
          fullValue: `${hiddenPrimitives} more fields`,
          kind: 'meta',
        });
      }
    } else {
      const r = formatPrimitiveRow('value', val);
      rows.push(r);
      allRows.push(r);
    }

    const height =
      HEADER_HEIGHT +
      (rows.length > 0 ? rows.length * ROW_HEIGHT + PAD_BOTTOM : 10);

    return {
      id,
      title: truncateText(title, 22),
      fullTitle: title,
      badge,
      path,
      rows,
      allRows,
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
    node.x = 28 + depth * (NODE_WIDTH + H_GAP);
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
          fromId: node.id,
          toId: child.id,
          fromX: node.x + node.width,
          fromY: node.y + HEADER_HEIGHT / 2,
          toX: child.x,
          toY: child.y + HEADER_HEIGHT / 2,
        });
        cursorY += child.subtreeHeight + V_GAP;
      }
    }
  }

  const root = buildNode(rootLabel, rootData, [], 0);
  computeSubtreeHeight(root);
  assignCoords(root, 0, 28);

  const maxX = Math.max(...allNodes.map((n) => n.x + n.width)) + 36;
  const maxY = Math.max(...allNodes.map((n) => n.y + n.height)) + 36;

  return { nodes: allNodes, edges: allEdges, width: maxX, height: maxY, truncated };
}

export function computeFitTransform(
  contentWidth: number,
  contentHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  padding = 28
): { zoom: number; x: number; y: number } {
  if (contentWidth <= 0 || contentHeight <= 0 || viewportWidth <= 0 || viewportHeight <= 0) {
    return { zoom: 1, x: 0, y: 0 };
  }
  const availW = Math.max(120, viewportWidth - padding * 2);
  const availH = Math.max(120, viewportHeight - padding * 2);
  const rawZoom = Math.min(availW / contentWidth, availH / contentHeight);
  const zoom = Math.max(0.35, Math.min(1.15, Number(rawZoom.toFixed(2))));

  const scaledW = contentWidth * zoom;
  const scaledH = contentHeight * zoom;
  const x = Math.round((viewportWidth - scaledW) / 2);
  const y = Math.round((viewportHeight - scaledH) / 2);

  return { zoom, x, y };
}

export function nodeMatchesDiagramSearch(node: DiagramNode, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (node.fullTitle.toLowerCase().includes(q)) return true;
  return node.allRows.some(
    (r) => r.key.toLowerCase().includes(q) || r.fullValue.toLowerCase().includes(q)
  );
}
