// Turns an SVG path into closed rings of evenly spaced points, so two icons can be morphed into each other.

const ARGS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/** `M…`, `l…` → [command, numbers][]; arc flags may be glued to the next number ("a8 8 0 0111 5"). */
function parse(d) {
  const out = [];
  let i = 0, cmd = '';
  const skip = () => { while (i < d.length && /[\s,]/.test(d[i])) i++; };
  const number = () => {
    skip();
    const m = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(d.slice(i));
    if (!m) throw new Error(`Bad path at ${i}: ${d.slice(i, i + 20)}`);
    i += m[0].length;
    return Number(m[0]);
  };
  const flag = () => { skip(); return Number(d[i++]); };
  for (skip(); i < d.length; skip()) {
    if (/[a-z]/i.test(d[i])) cmd = d[i++];
    else if (cmd === 'M') cmd = 'L';
    else if (cmd === 'm') cmd = 'l';
    const n = ARGS[cmd.toLowerCase()];
    if (n === undefined) throw new Error(`Unknown path command ${cmd}`);
    out.push([cmd, Array.from({ length: n }, (_, k) => (n === 7 && (k === 3 || k === 4) ? flag() : number()))]);
  }
  return out;
}

/** Point at `t` on an SVG arc (SVG spec, B.2.4: endpoint to center parameterization). */
function arc(x1, y1, rx, ry, deg, large, sweep, x2, y2) {
  if (!rx || !ry) return (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  const phi = (deg * Math.PI) / 180, cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const x = cos * dx + sin * dy, y = -sin * dx + cos * dy;
  rx = Math.abs(rx); ry = Math.abs(ry);
  const grow = Math.sqrt(Math.max(1, (x / rx) ** 2 + (y / ry) ** 2));
  rx *= grow; ry *= grow;
  const den = (rx * y) ** 2 + (ry * x) ** 2;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, ((rx * ry) ** 2 - den) / den));
  const cx = (k * rx * y) / ry, cy = (-k * ry * x) / rx;
  const a = Math.atan2((y - cy) / ry, (x - cx) / rx);
  let da = Math.atan2((-y - cy) / ry, (-x - cx) / rx) - a;
  if (sweep && da < 0) da += 2 * Math.PI;
  if (!sweep && da > 0) da -= 2 * Math.PI;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return (t) => {
    const px = cx + rx * Math.cos(a + da * t), py = cy + ry * Math.sin(a + da * t);
    return [cos * px - sin * py + mx, sin * px + cos * py + my];
  };
}

/** Rings of `d`, each as dense [x, y] points. */
function flatten(d) {
  const rings = [];
  let ring = [], x = 0, y = 0, sx = 0, sy = 0, last = '', cx = 0, cy = 0;
  const curve = (f, steps = 40) => { for (let k = 1; k <= steps; k++) ring.push(f(k / steps)); };
  for (const [cmd, a] of parse(d)) {
    const low = cmd.toLowerCase(), rel = cmd === low, X = rel ? x : 0, Y = rel ? y : 0;
    const from = [x, y];
    const bez = (x1, y1, x2, y2, x3, y3) => {
      curve((t) => {
        const u = 1 - t, w = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
        return [w[0] * from[0] + w[1] * x1 + w[2] * x2 + w[3] * x3, w[0] * from[1] + w[1] * y1 + w[2] * y2 + w[3] * y3];
      });
      [x, y] = [x3, y3];
    };
    const quad = (qx, qy, x3, y3) => {
      [cx, cy] = [qx, qy];
      bez(from[0] + (2 / 3) * (qx - from[0]), from[1] + (2 / 3) * (qy - from[1]), x3 + (2 / 3) * (qx - x3), y3 + (2 / 3) * (qy - y3), x3, y3);
    };
    const line = (nx, ny) => { [x, y] = [nx, ny]; curve((t) => [from[0] + (nx - from[0]) * t, from[1] + (ny - from[1]) * t]); };
    if (low === 'm') {
      if (ring.length > 1) rings.push(ring);
      [x, y] = [X + a[0], Y + a[1]]; [sx, sy] = [x, y]; ring = [[x, y]];
    } else if (low === 'z') {
      line(sx, sy); rings.push(ring); ring = [[sx, sy]];
    } else if (low === 'l') line(X + a[0], Y + a[1]);
    else if (low === 'h') line(X + a[0], y);
    else if (low === 'v') line(x, Y + a[0]);
    else if (low === 'c') { [cx, cy] = [X + a[2], Y + a[3]]; bez(X + a[0], Y + a[1], cx, cy, X + a[4], Y + a[5]); }
    else if (low === 's') {
      const [x1, y1] = 'cs'.includes(last) && last ? [2 * x - cx, 2 * y - cy] : [x, y];
      [cx, cy] = [X + a[0], Y + a[1]]; bez(x1, y1, cx, cy, X + a[2], Y + a[3]);
    } else if (low === 'q') quad(X + a[0], Y + a[1], X + a[2], Y + a[3]);
    else if (low === 't') {
      const [qx, qy] = 'qt'.includes(last) && last ? [2 * x - cx, 2 * y - cy] : [x, y];
      quad(qx, qy, X + a[0], Y + a[1]);
    } else {
      const [ex, ey] = [X + a[5], Y + a[6]];
      curve(arc(x, y, a[0], a[1], a[2], a[3], a[4], ex, ey)); [x, y] = [ex, ey];
    }
    last = low;
  }
  // An unclosed last ring is filled as if closed.
  if (ring.length > 1) rings.push([...ring, ring[0]]);
  return rings;
}

/** `n` points evenly spaced along each ring, as flat [x0, y0, x1, y1…] lists rounded to 0.1. */
export function rings(d, n) {
  return flatten(d).map((points) => {
    const at = [0];
    for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const total = at.at(-1), out = [];
    for (let k = 0, i = 1; k < n; k++) {
      const want = (total * k) / n;
      while (at[i] < want) i++;
      const t = (want - at[i - 1]) / (at[i] - at[i - 1] || 1);
      for (const c of [0, 1]) out.push(Math.round((points[i - 1][c] + (points[i][c] - points[i - 1][c]) * t) * 10) / 10);
    }
    return out;
  });
}

export const area = (r) => {
  let a = 0;
  for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; a += r[i] * r[j + 1] - r[j] * r[i + 1]; }
  return a / 2;
};

const inside = (r, x, y) => {
  let hit = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit;
  }
  return hit;
};

const reverse = (r) => { const out = []; for (let i = r.length - 2; i >= 0; i -= 2) out.push(r[i], r[i + 1]); return out; };

/** Rings of `d` split into filled parts (all clockwise) and holes (all counterclockwise), largest first. */
export function shape(d, n) {
  const all = rings(d, n);
  const out = { solids: [], holes: [] };
  for (const r of all) {
    // Inside an odd number of other rings: a hole.
    const hole = all.filter((o) => o !== r && inside(o, r[0], r[1])).length % 2 === 1;
    (hole ? out.holes : out.solids).push(area(r) > 0 === hole ? reverse(r) : r);
  }
  for (const k of ['solids', 'holes']) out[k].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  return out;
}
