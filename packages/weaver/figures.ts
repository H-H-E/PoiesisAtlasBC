// Figure descriptions compiled from a question's params. Pure data: the
// paper (SVG), the PDF (vectors) and the HTML export all draw from this.

export interface TriangleVisual {
  kind: "triangle";
  /** Vertex positions inside a W×H box, y pointing down. */
  pts: [[number, number], [number, number], [number, number]];
  /** Vertex names, e.g. ["A","B","C"]. */
  names: [string, string, string];
  /** Label of the side opposite each vertex ("" = unlabelled). */
  sides: [string, string, string];
  /** Label at each vertex's angle ("" = unlabelled). */
  angles: [string, string, string];
  /** Mark a right angle at this vertex index. */
  right?: number;
}

export const FIG_W = 180;
export const FIG_H = 118;

/**
 * Lay out a triangle from its three side lengths (a opposite A, …).
 * Returns null when the sides cannot form a triangle.
 */
export function triangleFromSides(
  a: number,
  b: number,
  c: number,
  labels: Omit<TriangleVisual, "kind" | "pts">,
): TriangleVisual | null {
  if (!(a > 0 && b > 0 && c > 0) || a + b <= c || a + c <= b || b + c <= a) return null;
  // A at origin, B along +x (AB = c), C from the angle at A (AC = b).
  const cosA = (b * b + c * c - a * a) / (2 * b * c);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const raw: [number, number][] = [
    [0, 0],
    [c, 0],
    [b * cosA, b * sinA],
  ];
  const xs = raw.map((p) => p[0]);
  const ys = raw.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const pad = 22;
  const s = Math.min(
    (FIG_W - 2 * pad) / (Math.max(...xs) - minX || 1),
    (FIG_H - 2 * pad) / (Math.max(...ys) - minY || 1),
  );
  const pts = raw.map(([x, y]) => [
    +(pad + (x - minX) * s).toFixed(2),
    +(FIG_H - pad - (y - minY) * s).toFixed(2),
  ]) as TriangleVisual["pts"];
  return { kind: "triangle", pts, ...labels };
}

/** Placement helpers shared by every renderer. */
export function triangleLabelSpots(v: TriangleVisual) {
  const cx = (v.pts[0][0] + v.pts[1][0] + v.pts[2][0]) / 3;
  const cy = (v.pts[0][1] + v.pts[1][1] + v.pts[2][1]) / 3;
  const away = (x: number, y: number, d: number): [number, number] => {
    const dx = x - cx;
    const dy = y - cy;
    const L = Math.hypot(dx, dy) || 1;
    return [x + (dx / L) * d, y + (dy / L) * d];
  };
  const toward = (x: number, y: number, d: number) => away(x, y, -d);
  return v.pts.map((p, i) => {
    const q = v.pts[(i + 1) % 3];
    const r = v.pts[(i + 2) % 3];
    return {
      name: away(p[0], p[1], 11),
      angle: toward(p[0], p[1], 17),
      // Side opposite vertex i runs between the other two.
      side: away((q[0] + r[0]) / 2, (q[1] + r[1]) / 2, 10),
    };
  });
}

/** Standalone SVG markup (used by the HTML export). */
export function triangleSvg(v: TriangleVisual): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const spots = triangleLabelSpots(v);
  const poly = v.pts.map((p) => p.join(",")).join(" ");
  const t = (x: number, y: number, s: string, cls: string) =>
    s ? `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}" text-anchor="middle" dominant-baseline="middle">${esc(s)}</text>` : "";
  const parts = spots.map(
    (sp, i) =>
      t(sp.name[0], sp.name[1], v.names[i], "fig-name") +
      t(sp.side[0], sp.side[1], v.sides[i], "fig-side") +
      t(sp.angle[0], sp.angle[1], v.angles[i], "fig-angle"),
  );
  const label = `Triangle ${v.names.join("")}`;
  return `<svg viewBox="0 0 ${FIG_W} ${FIG_H}" width="${FIG_W}" height="${FIG_H}" role="img" aria-label="${label}"><polygon points="${poly}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>${parts.join("")}</svg>`;
}
