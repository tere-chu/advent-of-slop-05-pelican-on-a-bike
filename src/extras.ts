// The sky's paper: sun, moon, clouds, snowflakes, and the walnut-shell boats on the Odra.

import { Pen, TAU, ellipsePts, quad, ribbon, type Pt } from './paper';
import { starPts } from './scenery';

export function sun(p: Pen) {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, a2 = a + 0.13, a3 = a - 0.13;
    p.fill([[Math.cos(a2) * 40, -60 + Math.sin(a2) * 40], [Math.cos(a) * 62, -60 + Math.sin(a) * 62], [Math.cos(a3) * 40, -60 + Math.sin(a3) * 40]], i % 2 ? '#ffd56a' : '#ffbf4a', 0.6, 0.3);
  }
  p.circle(0, -60, 42, '#ffcf55', 1, 0.5);
  p.circle(0, -60, 34, '#ffe08a', 0.4, 0.5);
}
export function moon(p: Pen) {
  const outer = ellipsePts(0, -50, 38, 38, 30, -Math.PI * 0.62, Math.PI * 0.62);
  const inner = ellipsePts(16, -50, 30, 33, 24, Math.PI * 0.5, -Math.PI * 0.5);
  p.fill([...outer, ...inner], '#f6efd6', 1, 0.4);
  p.circle(22, -64, 3.5, '#e2d8bb', 0, 0);
  p.circle(28, -38, 2.5, '#e2d8bb', 0, 0);
}
export const cloud = (seed: number) => (p: Pen) => {
  const n = 4 + (seed % 3);
  const blobs: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    blobs.push([-90 + t * 180, -26 - Math.sin(t * Math.PI) * 26 - p.R() * 10, 22 + Math.sin(t * Math.PI) * 18 + p.R() * 8]);
  }
  for (const [x, y, r] of blobs) p.circle(x, y, r, '#f4f6fa', 0.8, 0.8);
  p.fill([[-110, -18], [110, -18], [104, 0], [-104, 0]], '#e6ebf2', 0.6, 0.8);
};
export const flake = (v: number) => (p: Pen) => {
  const cy = -14;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + v * 0.2, ca = Math.cos(a), sa = Math.sin(a);
    p.fill(ribbon([[0, cy], [ca * 12, cy + sa * 12]], 2.4, 1.4), '#ffffff', 0.5, 0);
    if (v !== 1) {
      const b: Pt = [ca * 7, cy + sa * 7];
      for (const s of [-1, 1]) {
        const a2 = a + s * 0.8;
        p.fill(ribbon([b, [b[0] + Math.cos(a2) * 4.5, b[1] + Math.sin(a2) * 4.5]], 1.6, 1), '#ffffff', 0, 0);
      }
    }
  }
  if (v === 2) p.fill(starPts(0, cy, 4.5, 2, 6), '#ffffff', 0, 0);
  else p.circle(0, cy, 2.6, '#ffffff', 0, 0);
};
export function boat(p: Pen) {
  // half a walnut shell with a candle
  p.fill([...quad([-22, -10], [-20, 8], [0, 9], 8), ...quad([0, 9], [20, 8], [22, -10], 8)], '#8a5a2e', 1, 0.6);
  p.line(quad([-18, -4], [0, 4], [18, -4], 8), 1, '#5e3a1c', 0.7);
  p.rect(-3, -30, 6, 20, '#f4ecd8', 0.5, 0.2);
  p.glowShape([[0, -41], [3.5, -33], [0, -29], [-3.5, -33]], '#ffcf5a', '#f2a93a', 0);
}
