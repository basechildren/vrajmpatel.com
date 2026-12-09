/**
 * Portrait (phone) layouts for each architecture topology. The wide diagrams are
 * hand-drawn in SystemPath.astro; these rows and edges let one renderer draw a
 * vertical version of each, with the same node links and animation hooks.
 * Node ids are step numbers (1-based) as strings.
 */
export interface PortraitEdge {
  from: string;
  to: string;
  /** Feedback edges play after the main flow, in this order. */
  loop?: number;
  label?: string;
}

export interface PortraitLayout {
  rows: string[][];
  edges: PortraitEdge[];
}

export type Topology = "ticket-ops" | "parliamentary" | "seemyrace" | "leadpulse" | "linear";

export function portraitLayout(topology: Topology, stepCount: number): PortraitLayout {
  switch (topology) {
    case "ticket-ops":
      return {
        rows: [["1"], ["2"], ["3", "6"], ["4"], ["5"]],
        edges: [
          { from: "1", to: "2" },
          { from: "2", to: "3" },
          { from: "3", to: "4", label: "suggestions" },
          { from: "4", to: "5", label: "approved" },
          { from: "2", to: "6", loop: 1, label: "snapshot" },
          { from: "6", to: "3", loop: 2 },
        ],
      };
    case "parliamentary":
      return {
        rows: [["1", "3"], ["2", "4"], ["5"]],
        edges: [
          { from: "1", to: "2" },
          { from: "3", to: "4" },
          { from: "2", to: "5" },
          { from: "4", to: "5" },
        ],
      };
    case "seemyrace":
      return {
        rows: [["1"], ["2"], ["3", "4"], ["5"]],
        edges: [
          { from: "1", to: "2" },
          { from: "2", to: "3" },
          { from: "2", to: "4" },
          { from: "3", to: "5" },
          { from: "4", to: "5" },
        ],
      };
    case "leadpulse":
      return {
        rows: [["1"], ["2", "5"], ["3"], ["4"]],
        edges: [
          { from: "1", to: "2", label: "Pub/Sub push" },
          { from: "2", to: "3" },
          { from: "3", to: "4" },
          { from: "5", to: "2", loop: 1, label: "republish" },
        ],
      };
    default:
      return {
        rows: Array.from({ length: stepCount }, (_, i) => [String(i + 1)]),
        edges: Array.from({ length: Math.max(0, stepCount - 1) }, (_, i) => ({
          from: String(i + 1),
          to: String(i + 2),
        })),
      };
  }
}

/** Greedy word wrap for SVG text, by character budget. */
export function wrap(text: string, max: number, lines = 2): string[] {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > max && line) {
      out.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) out.push(line);
  if (out.length > lines) {
    const kept = out.slice(0, lines);
    kept[lines - 1] = `${kept[lines - 1].replace(/[,;:]$/, "")}…`;
    return kept;
  }
  return out;
}

export interface PortraitNode {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PortraitGeometry {
  width: number;
  height: number;
  nodes: Map<string, PortraitNode>;
  edges: (PortraitEdge & { d: string; lx: number; ly: number; anchor: "start" | "end" })[];
}

const W = 320;
const GAP_X = 12;
const GAP_Y = 34;

/** Node height for a number of title lines. */
export const nodeHeight = (lines: number) => 26 + 15 * Math.max(1, lines);

export function portraitGeometry(
  layout: PortraitLayout,
  linesOf: (id: string, width: number) => number,
): PortraitGeometry {
  const nodes = new Map<string, PortraitNode>();
  let y = 0;
  layout.rows.forEach((row) => {
    const w = row.length === 1 ? W : (W - GAP_X * (row.length - 1)) / row.length;
    const h = Math.max(...row.map((id) => nodeHeight(linesOf(id, w))));
    row.forEach((id, c) => {
      nodes.set(id, { id, x: c * (w + GAP_X), y, w, h });
    });
    y += h + GAP_Y;
  });
  const height = y - GAP_Y;

  const edges = layout.edges.map((edge) => {
    const a = nodes.get(edge.from)!;
    const b = nodes.get(edge.to)!;
    let d: string;
    let lx: number;
    let ly: number;
    let anchor: "start" | "end" = "start";
    if (Math.abs(a.y - b.y) < 1) {
      // Same row: horizontal link between facing sides.
      const leftToRight = a.x < b.x;
      const x1 = leftToRight ? a.x + a.w : a.x;
      const x2 = leftToRight ? b.x : b.x + b.w;
      const y = a.y + a.h / 2;
      d = `M ${x1} ${y} H ${x2}`;
      lx = (x1 + x2) / 2;
      ly = y - 6;
      return { ...edge, label: undefined, d, lx, ly, anchor };
    } else if (a.y < b.y) {
      const x1 = a.x + a.w / 2;
      const x2 = b.x + b.w / 2;
      const y1 = a.y + a.h;
      const y2 = b.y;
      const my = (y1 + y2) / 2;
      d = Math.abs(x1 - x2) < 1 ? `M ${x1} ${y1} V ${y2}` : `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
      lx = Math.max(x1, x2) + 8;
      ly = my + 4;
    } else {
      // Upward feedback: leave the source's top, enter the target's bottom.
      const x1 = a.x + a.w * 0.5;
      const x2 = b.x + b.w * 0.5;
      const y1 = a.y;
      const y2 = b.y + b.h;
      const my = (y1 + y2) / 2;
      d = `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
      lx = x1 + 8;
      ly = my + 4;
    }
    if (lx > W - 70) {
      lx -= 16;
      anchor = "end";
    }
    return { ...edge, d, lx, ly, anchor };
  });

  return { width: W, height, nodes, edges };
}
