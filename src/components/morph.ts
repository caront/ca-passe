/** A filled shape: exact SVG path, then its filled parts and holes as rings with the same number of points. */
export interface Shape { d: string; solids: number[][]; holes: number[][] }

/** Two shapes with matching rings: point `i` of `a[r]` travels to point `i` of `b[r]`. */
export interface MorphPlan { from: string; to: string; a: number[][]; b: number[][] }

/** The ring shrunk to its center: a part that only one of the two shapes has grows from, or shrinks to, a dot. */
function dot(ring: number[]): number[] {
  const n = ring.length / 2;
  let x = 0, y = 0;
  for (let i = 0; i < ring.length; i += 2) { x += ring[i] / n; y += ring[i + 1] / n; }
  return ring.map((_, i) => (i % 2 === 0 ? x : y));
}

/** `b` starting from the point that makes the whole ring travel the least from `a`, so it doesn't twist. */
function align(a: number[], b: number[]): number[] {
  let best = 0, least = Infinity;
  for (let shift = 0; shift < b.length; shift += 2) {
    let sum = 0;
    for (let i = 0; i < a.length && sum < least; i++) sum += (a[i] - b[(i + shift) % b.length]) ** 2;
    if (sum < least) { least = sum; best = shift; }
  }
  return [...b.slice(best), ...b.slice(0, best)];
}

/** Pairs filled parts with filled parts and holes with holes, largest first. */
export function morphPlan(from: Shape, to: Shape): MorphPlan {
  const plan: MorphPlan = { from: from.d, to: to.d, a: [], b: [] };
  for (const part of ['solids', 'holes'] as const) {
    for (let i = 0; i < Math.max(from[part].length, to[part].length); i++) {
      const a = from[part][i] ?? dot(to[part][i]);
      plan.a.push(a);
      plan.b.push(align(a, to[part][i] ?? dot(a)));
    }
  }
  return plan;
}

/** SVG path at `t` (0 to 1). Both ends are the exact icons. */
export function morphPath({ from, to, a, b }: MorphPlan, t: number): string {
  'worklet';
  if (t <= 0) return from;
  if (t >= 1) return to;
  let d = '';
  for (let r = 0; r < a.length; r++) {
    d += 'M';
    for (let i = 0; i < a[r].length; i++) d += `${Math.round((a[r][i] + (b[r][i] - a[r][i]) * t) * 10) / 10} `;
    d += 'Z';
  }
  return d;
}
