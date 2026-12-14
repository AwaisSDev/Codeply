import React from 'react';
import {useCurrentFrame, useVideoConfig, Easing, interpolate} from 'remotion';

export type Pt = [number, number];

// Catmull-Rom spline through points, resampled by arc length.
const catmull = (pts: Pt[], seg = 24): Pt[] => {
  const out: Pt[] = [];
  const p = [pts[0], ...pts, pts[pts.length - 1]];
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

const cache = new Map<string, {pts: Pt[]; cum: number[]; len: number}>();
export const pathOf = (pts: Pt[]) => {
  const k = JSON.stringify(pts);
  let v = cache.get(k);
  if (!v) {
    const s = catmull(pts);
    const cum = [0];
    for (let i = 1; i < s.length; i++) cum.push(cum[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
    v = {pts: s, cum, len: cum[cum.length - 1]};
    cache.set(k, v);
  }
  return v;
};

export const pointAt = (path: ReturnType<typeof pathOf>, d: number): Pt => {
  const {pts, cum} = path;
  d = Math.max(0, Math.min(path.len, d));
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m; else hi = m; }
  const t = (d - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
  return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t];
};

const ease = Easing.bezier(0.45, 0.05, 0.25, 1);

/**
 * The Yune trail: a tapered, glowing blue stroke whose head travels along a path while the tail follows.
 * start/end in seconds. tail = visible length as a fraction of the path (0..1). "hold" keeps the full
 * stroke drawn (tail does not follow) and then fades out over fadeOut seconds.
 */
export const Trail: React.FC<{
  pts: Pt[]; start: number; end: number; tail?: number; width?: number; hold?: boolean; fadeOut?: number;
  holdUntil?: number; opacity?: number; wobble?: number;
}> = ({pts, start, end, tail = 0.35, width = 10, hold = false, fadeOut = 0.4, holdUntil, opacity = 1, wobble = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const stopAt = hold ? (holdUntil ?? end + 0.6) : end + tail * (end - start) + 0.05;
  if (t < start - 0.02 || t > stopAt + fadeOut) return null;
  const path = pathOf(pts);
  const p = ease(Math.max(0, Math.min(1, (t - start) / (end - start))));
  // tail follows with the same easing, delayed
  const span = end - start;
  const pt = hold ? 0 : ease(Math.max(0, Math.min(1, (t - start - tail * span) / span)));
  const head = p * path.len, tl = pt * path.len;
  if (head - tl < 2) return null;
  const fade = interpolate(t, [stopAt, stopAt + fadeOut], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const N = Math.max(12, Math.min(260, Math.round((head - tl) / 5)));
  const left: Pt[] = [], right: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const d = tl + (head - tl) * u;
    const a = pointAt(path, d), b = pointAt(path, d + 1.5), c = pointAt(path, d - 1.5);
    let nx = -(b[1] - c[1]), ny = b[0] - c[0];
    const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    // taper: thin at the tail, full near the head, round-ish at the very tip
    const taper = Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.04)), 0.55) * (0.35 + 0.65 * u);
    const w = width * taper * (hold ? 1 : 1) + 0.6;
    const wob = wobble ? Math.sin(d * 0.05 + t * 6) * wobble : 0;
    left.push([a[0] + nx * (w + wob), a[1] + ny * (w + wob)]);
    right.push([a[0] - nx * (w - wob), a[1] - ny * (w - wob)]);
  }
  const poly = (k: number) => {
    const L = left.map(([x, y], i) => {
      const [rx, ry] = right[i]; const cx = (x + rx) / 2, cy = (y + ry) / 2;
      return [cx + (x - cx) * k, cy + (y - cy) * k];
    });
    const R = right.map(([x, y], i) => {
      const [lx, ly] = left[i]; const cx = (x + lx) / 2, cy = (y + ly) / 2;
      return [cx + (x - cx) * k, cy + (y - cy) * k];
    });
    return 'M' + L.map(q => q.map(n => n.toFixed(1)).join(',')).join('L') + 'L' + R.reverse().map(q => q.map(n => n.toFixed(1)).join(',')).join('L') + 'Z';
  };
  const tip = pointAt(path, head);
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible', opacity: fade * opacity, mixBlendMode: 'screen'}}>
      <defs>
        <filter id="tg1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={width * 2.2} /></filter>
        <filter id="tg2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={width * 0.6} /></filter>
      </defs>
      <path d={poly(2.6)} fill="#0b7fe0" opacity={0.55} filter="url(#tg1)" />
      <path d={poly(1.25)} fill="#1aa3ff" opacity={0.95} filter="url(#tg2)" />
      <path d={poly(1)} fill="#4fbaff" />
      <path d={poly(0.45)} fill="#d9f1ff" />
      {!hold && p < 1 && <circle cx={tip[0]} cy={tip[1]} r={width * 1.1} fill="#e8f7ff" opacity={0.9} filter="url(#tg2)" />}
    </svg>
  );
};

// Ghost silhouette (from the Yune bot svg, viewBox 0..200), as points for the trail to trace.
export const ghostOutline = (cx: number, cy: number, size: number): Pt[] => {
  const s = size / 200, ox = cx - 100 * s, oy = cy - 100 * s;
  const P = (x: number, y: number): Pt => [ox + x * s, oy + y * s];
  const pts: Pt[] = [];
  pts.push(P(23, 178));
  for (let a = 180; a >= 0; a -= 15) {
    const r = (a * Math.PI) / 180;
    pts.push(P(100 + 77 * Math.cos(r), 89 - 77 * Math.sin(r)));
  }
  pts.push(P(177, 140), P(175, 184), P(152, 172), P(133, 186), P(115, 196), P(97, 184), P(79, 172), P(61, 186), P(43, 194), P(25, 182));
  return pts;
};
