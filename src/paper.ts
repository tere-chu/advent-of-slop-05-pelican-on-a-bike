// The paper kit. Everything in the picture is a piece of coloured paper, cut by hand, laid on the pieces behind
// it with a little gap, so each one throws a soft shadow. Pieces are drawn once into a picture (a sprite), in
// units: a unit is a thousandth of the height of a landscape screen. A sprite also knows its lights, so at night
// the same picture can be shown darker with its windows and bulbs glowing.

export const TAU = Math.PI * 2;
export type RNG = () => number;
export type Pt = [number, number];

export function mulberry(seed: number): RNG {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const pick = <T>(R: RNG, list: readonly T[]): T => list[Math.floor(R() * list.length) % list.length] as T;

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mixHex(a: string, b: string, t: number): string {
  const A = hexRgb(a), B = hexRgb(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i] as number, clamp(t))).toString(16).padStart(2, '0')).join('');
}
export const rgba = (h: string, a: number) => {
  const [r, g, b] = hexRgb(h);
  return `rgba(${r},${g},${b},${a})`;
};
/** lighter (t > 0) or darker (t < 0) */
export const shade = (h: string, t: number) => (t >= 0 ? mixHex(h, '#ffffff', t) : mixHex(h, '#170d08', -t));

export function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
export function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const x = c.getContext('2d');
  if (!x) throw new Error('No 2D canvas');
  return x;
}

// ------------------------------------------------------------------ shapes
export const rectPts = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function ellipsePts(cx: number, cy: number, rx: number, ry: number, n = 24, a0 = 0, a1 = TAU): Pt[] {
  const full = Math.abs(a1 - a0 - TAU) < 1e-6;
  const out: Pt[] = [];
  const m = full ? n : n + 1;
  for (let i = 0; i < m; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}
export function trace(g: CanvasRenderingContext2D, pts: Pt[], close = true) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
}
/** cut by hand: the edges get more points and each one wanders a little off the line */
export function rough(pts: Pt[], R: RNG, amt = 0.7, step = 12, close = true): Pt[] {
  if (amt <= 0) return pts;
  const out: Pt[] = [];
  const n = pts.length;
  const last = close ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = pts[i] as Pt, b = pts[(i + 1) % n] as Pt;
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const segs = Math.max(1, Math.round(len / step));
    const nx = -dy / (len || 1), ny = dx / (len || 1);
    for (let s = 0; s < segs; s++) {
      const t = s / segs, j = (R() - 0.5) * 2 * amt;
      out.push([a[0] + dx * t + nx * j, a[1] + dy * t + ny * j]);
    }
  }
  if (!close) out.push(pts[n - 1] as Pt);
  return out;
}
/** a quadratic curve as points */
export function quad(a: Pt, c: Pt, b: Pt, n = 16): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}
/** a thick line as a closed outline, so it can be cut like any other piece */
export function ribbon(path: Pt[], w0: number, w1 = w0): Pt[] {
  const L: Pt[] = [], Rr: Pt[] = [];
  const n = path.length;
  for (let i = 0; i < n; i++) {
    const p = path[i] as Pt, a = path[Math.max(0, i - 1)] as Pt, b = path[Math.min(n - 1, i + 1)] as Pt;
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const w = lerp(w0, w1, i / Math.max(1, n - 1)) / 2;
    L.push([p[0] - (dy / len) * w, p[1] + (dx / len) * w]);
    Rr.push([p[0] + (dy / len) * w, p[1] - (dx / len) * w]);
  }
  return [...L, ...Rr.reverse()];
}
/** points spaced along a polyline */
export function along(path: Pt[], spacing: number, offset = 0): Pt[] {
  const out: Pt[] = [];
  let carry = offset;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i] as Pt, b = path[i + 1] as Pt;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let d = carry;
    while (d <= len) {
      const t = d / len;
      out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
      d += spacing;
    }
    carry = d - len;
  }
  return out;
}
/** a hanging string between two points */
export const sag = (a: Pt, b: Pt, depth: number, n = 18): Pt[] => quad(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + depth * 2], b, n);

// ------------------------------------------------------------------ paper grain (one tile, used as a pattern)
let grainCv: HTMLCanvasElement | null = null;
export function grainTile(): HTMLCanvasElement {
  if (grainCv) return grainCv;
  const s = 256, c = canvas(s, s), g = ctx2d(c), R = mulberry(9);
  const img = g.createImageData(s, s);
  for (let i = 0; i < s * s; i++) {
    const v = R(), k = i * 4, light = v > 0.5;
    img.data[k] = light ? 255 : 70;
    img.data[k + 1] = light ? 252 : 50;
    img.data[k + 2] = light ? 244 : 30;
    img.data[k + 3] = Math.abs(v - 0.5) * 2 * 16;
  }
  g.putImageData(img, 0, 0);
  // everything below is drawn nine times, shifted by a tile, so the pattern has no seams
  const wrap = (f: (ox: number, oy: number) => void) => {
    for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) f(ox, oy);
  };
  for (let i = 0; i < 50; i++) {
    const x = R() * s, y = R() * s, r = 12 + R() * 46, dark = R() < 0.5;
    wrap((ox, oy) => {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, dark ? 'rgba(80,50,20,0.06)' : 'rgba(255,255,255,0.07)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
    });
  }
  g.lineCap = 'round';
  for (let i = 0; i < 300; i++) {
    const x = R() * s, y = R() * s, a = R() * TAU, l = 3 + R() * 12;
    const col = R() < 0.5 ? 'rgba(90,60,30,0.10)' : 'rgba(255,255,255,0.30)', lw = 0.5 + R() * 0.8;
    const jx = (R() - 0.5) * 3, jy = (R() - 0.5) * 3;
    wrap((ox, oy) => {
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + jx, y + oy + Math.sin(a) * l * 0.5 + jy, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
      g.stroke();
    });
  }
  grainCv = c;
  return c;
}

// ------------------------------------------------------------------ lights
export const WARM = '#ffd98a';
export const BULBS = ['#ff5b5b', '#ffd34a', '#62d36f', '#5cb4ff', '#ff8ad8', '#ffffff'] as const;
export type Light = { pts: Pt[]; col: string } | { text: string; x: number; y: number; size: number; col: string; rot: number };
export interface Bulb { x: number; y: number; col: string; r: number; ph: number }

const glowCache = new Map<string, HTMLCanvasElement>();
/** a soft round glow, 64 px, for one colour */
export function glow(col: string): HTMLCanvasElement {
  let c = glowCache.get(col);
  if (c) return c;
  c = canvas(64, 64);
  const g = ctx2d(c), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.12, rgba(col, 0.95));
  gr.addColorStop(0.35, rgba(col, 0.35));
  gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  glowCache.set(col, c);
  return c;
}

// ------------------------------------------------------------------ the pen a sprite is cut with
export class Pen {
  lights: Light[] = [];
  bulbs: Bulb[] = [];
  constructor(
    public g: CanvasRenderingContext2D,
    public R: RNG,
    public k: number,
    public haze = 0,
    public hazeCol = '#dfe6ef',
  ) {}
  /** the colour as seen through the air in front of this layer */
  c(col: string) {
    return this.haze > 0 ? mixHex(col, this.hazeCol, this.haze) : col;
  }
  private sh(lift: number) {
    const g = this.g, k = this.k;
    if (lift <= 0) {
      g.shadowColor = 'rgba(0,0,0,0)';
      g.shadowBlur = 0;
      g.shadowOffsetX = g.shadowOffsetY = 0;
      return;
    }
    g.shadowColor = `rgba(35,18,8,${0.34 * (1 - this.haze * 0.7)})`;
    g.shadowBlur = 2.4 * lift * k;
    g.shadowOffsetX = 0.45 * lift * k;
    g.shadowOffsetY = 1.0 * lift * k;
  }
  /** one cut piece of paper */
  fill(pts: Pt[], col: string, lift = 1, rg = 0.6) {
    const g = this.g;
    g.save();
    this.sh(lift);
    g.fillStyle = this.c(col);
    trace(g, rg > 0 ? rough(pts, this.R, rg) : pts);
    g.fill();
    g.restore();
  }
  rect(x: number, y: number, w: number, h: number, col: string, lift = 1, rg = 0.5) {
    this.fill(rectPts(x, y, w, h), col, lift, rg);
  }
  circle(cx: number, cy: number, r: number, col: string, lift = 1, rg = 0.4) {
    this.fill(ellipsePts(cx, cy, r, r, Math.max(12, Math.round(r * 1.4))), col, lift, rg);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, col: string, lift = 1, rg = 0.4) {
    this.fill(ellipsePts(cx, cy, rx, ry, Math.max(14, Math.round((rx + ry) * 0.8))), col, lift, rg);
  }
  /** a strip of paper along a path */
  strip(path: Pt[], w: number, col: string, lift = 0.7, w1 = w) {
    this.fill(ribbon(path, w, w1), col, lift, 0.25);
  }
  /** a thin drawn line (wires, strings) */
  line(path: Pt[], w: number, col: string, alpha = 1) {
    const g = this.g;
    g.save();
    g.globalAlpha = alpha;
    g.strokeStyle = this.c(col);
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    trace(g, path, false);
    g.stroke();
    g.restore();
  }
  /** a window: glass by day, at night lit (or not) */
  win(x: number, y: number, w: number, h: number, lit = true, col: string = WARM, glass = '#4a5872') {
    const pts = rough(rectPts(x, y, w, h), this.R, 0.25, 8);
    this.fill(pts, glass, 0.2, 0);
    if (lit) this.lights.push({ pts, col });
  }
  /** any shape that glows at night */
  glowShape(pts: Pt[], col: string, dayCol: string, lift = 0.3) {
    const p = rough(pts, this.R, 0.3, 8);
    this.fill(p, dayCol, lift, 0);
    this.lights.push({ pts: p, col });
  }
  /** a light bulb: a coloured dot by day, a twinkling glow at night */
  bulb(x: number, y: number, col: string, r = 2.4) {
    this.bulbs.push({ x, y, col, r, ph: this.R() * TAU });
    const g = this.g;
    g.save();
    g.fillStyle = mixHex(col, '#2a1a10', 0.18);
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath();
    g.arc(x - r * 0.3, y - r * 0.3, r * 0.38, 0, TAU);
    g.fill();
    g.restore();
  }
  /** a string of bulbs along a path */
  lights_(path: Pt[], spacing = 14, cols: readonly string[] = BULBS, r = 2.3) {
    this.line(path, 0.9, '#2b2420', 0.8);
    along(path, spacing, spacing * 0.5).forEach(([x, y], i) => this.bulb(x, y + 1.5, cols[i % cols.length] as string, r));
  }
  text(s: string, x: number, y: number, size: number, col: string, o: { weight?: number; align?: CanvasTextAlign; rot?: number; font?: string } = {}) {
    const g = this.g;
    g.save();
    g.translate(x, y);
    if (o.rot) g.rotate(o.rot);
    g.font = `${o.weight ?? 700} ${size}px ${o.font ?? 'Kalam, Nunito, sans-serif'}`;
    g.textAlign = o.align ?? 'center';
    g.textBaseline = 'middle';
    g.fillStyle = this.c(col);
    g.fillText(s, 0, 0);
    g.restore();
  }
  /** neon letters: tinted by day, glowing at night */
  neon(s: string, x: number, y: number, size: number, col: string, rot = 0) {
    this.text(s, x, y, size, mixHex(col, '#6a5a50', 0.35), { rot });
    this.lights.push({ text: s, x, y, size, col, rot });
  }
  /** snow lying on a top edge (points from left to right) */
  snow(edge: Pt[], thick = 6, drips = true) {
    const top: Pt[] = [], bot: Pt[] = [];
    const n = edge.length;
    const path = n < 6 ? along(edge, 6).concat([edge[n - 1] as Pt]) : edge;
    path.forEach(([x, y], i) => {
      const bump = Math.sin(i * 1.7 + this.R() * 0.6) * 0.8 + this.R() * 1.2;
      top.push([x, y - thick * 0.75 - bump]);
      let d = thick * 0.35;
      if (drips && this.R() < 0.12 && i > 0 && i < path.length - 1) d += 3 + this.R() * 5;
      bot.push([x, y + d]);
    });
    const a = path[0] as Pt, b = path[path.length - 1] as Pt;
    this.fill([[a[0] - 2, a[1]], ...top, [b[0] + 2, b[1]], ...bot.reverse()], '#f8f6f0', 0.6, 0.3);
  }
}

// ------------------------------------------------------------------ sprites
export interface Sprite {
  day: HTMLCanvasElement;
  night: HTMLCanvasElement | null;
  /** size in units, and where the anchor (bottom middle) sits in the picture */
  w: number;
  h: number;
  ox: number;
  oy: number;
  /** picture size in units */
  pw: number;
  ph: number;
  bulbs: Bulb[];
}
export interface SpriteOpts {
  haze?: number;
  hazeCol?: string;
  /** height of the drop shadow under the whole piece */
  lift?: number;
  /** night colour multiplied over the picture; '' for no night version */
  tint?: string;
  /** a tile laid edge to edge: no margin on the sides */
  tile?: boolean;
  /** units below the anchor that belong to the picture */
  below?: number;
  pad?: number;
}

export function makeSprite(w: number, h: number, k: number, seed: number, draw: (p: Pen) => void, o: SpriteOpts = {}): Sprite {
  const below = o.below ?? 0, lift = o.lift ?? 5;
  const pad = o.pad ?? Math.max(18, lift * 3.5);
  // tiles get a small margin too: they are clipped to whole pixels when laid, so neighbours never leave a gap
  const padX = o.tile ? 4 : pad;
  const W = Math.ceil((w + 2 * padX) * k), H = Math.ceil((h + below + 2 * pad) * k);
  const ox = (padX + w / 2) * k, oy = (pad + h) * k;
  const art = canvas(W, H), g = ctx2d(art);
  g.setTransform(k, 0, 0, k, ox, oy);
  const pen = new Pen(g, mulberry(seed), k, o.haze ?? 0, o.hazeCol ?? '#dfe6ef');
  draw(pen);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  const pat = g.createPattern(grainTile(), 'repeat');
  if (pat) {
    g.fillStyle = pat;
    g.fillRect(0, 0, W, H);
  }
  g.globalCompositeOperation = 'source-over';

  const day = canvas(W, H), d = ctx2d(day);
  if (lift > 0) {
    d.shadowColor = `rgba(25,12,6,${0.38 * (1 - (o.haze ?? 0) * 0.6)})`;
    d.shadowBlur = lift * k * 1.4;
    d.shadowOffsetX = lift * k * 0.3;
    d.shadowOffsetY = lift * k * 0.65;
  }
  d.drawImage(art, 0, 0);

  let night: HTMLCanvasElement | null = null;
  if (o.tint !== '') {
    night = canvas(W, H);
    const n = ctx2d(night);
    n.drawImage(day, 0, 0);
    n.globalCompositeOperation = 'multiply';
    n.fillStyle = o.tint ?? '#3b4470';
    n.fillRect(0, 0, W, H);
    n.globalCompositeOperation = 'destination-in';
    n.drawImage(day, 0, 0);
    n.globalCompositeOperation = 'source-over';
    n.setTransform(k, 0, 0, k, ox, oy);
    for (const L of pen.lights) drawLight(n, L, k);
    // the bulbs stay coloured dots in the dark; their glow is drawn live, so they can twinkle
    for (const b of pen.bulbs) {
      n.fillStyle = mixHex(b.col, '#ffffff', 0.3);
      n.beginPath();
      n.arc(b.x, b.y, b.r * 0.9, 0, TAU);
      n.fill();
    }
  }
  return { day, night, w, h, ox: ox / k, oy: oy / k, pw: W / k, ph: H / k, bulbs: pen.bulbs };
}

function drawLight(n: CanvasRenderingContext2D, L: Light, k: number) {
  n.save();
  n.shadowColor = L.col;
  n.shadowBlur = 9 * k;
  n.fillStyle = L.col;
  if ('pts' in L) {
    trace(n, L.pts);
    n.fill();
    n.shadowBlur = 0;
    n.globalAlpha = 0.55;
    n.fillStyle = mixHex(L.col, '#ffffff', 0.55);
    trace(n, L.pts);
    n.fill();
  } else {
    n.translate(L.x, L.y);
    if (L.rot) n.rotate(L.rot);
    n.font = `700 ${L.size}px Kalam, Nunito, sans-serif`;
    n.textAlign = 'center';
    n.textBaseline = 'middle';
    n.fillText(L.text, 0, 0);
    n.shadowBlur = 3 * k;
    n.fillStyle = mixHex(L.col, '#ffffff', 0.6);
    n.fillText(L.text, 0, 0);
  }
  n.restore();
}

/** lays a sprite down with its anchor at x, y (units, in the current transform); n: how much it is night */
export function putSprite(g: CanvasRenderingContext2D, s: Sprite, x: number, y: number, n: number, scale = 1, flip = false) {
  const draw = (cv: HTMLCanvasElement) => {
    if (scale === 1 && !flip) {
      g.drawImage(cv, x - s.ox, y - s.oy, s.pw, s.ph);
      return;
    }
    g.save();
    g.translate(x, y);
    g.scale(flip ? -scale : scale, scale);
    g.drawImage(cv, -s.ox, -s.oy, s.pw, s.ph);
    g.restore();
  };
  if (n < 0.999 || !s.night) draw(s.day);
  if (n > 0.001 && s.night) {
    const a = g.globalAlpha;
    g.globalAlpha = a * clamp(n);
    draw(s.night);
    g.globalAlpha = a;
  }
}
