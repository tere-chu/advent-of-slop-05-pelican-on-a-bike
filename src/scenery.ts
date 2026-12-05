// Ostrava in cut paper, with every Christmas decoration the city owns and a few it borrowed.
// Each kind is drawn once into a sprite (see paper.ts), in units, anchored at its bottom middle; y goes up negative.

import { BULBS, Pen, TAU, WARM, along, ellipsePts, mixHex, quad, rectPts, ribbon, rough, sag, type Pt } from './paper';

// ------------------------------------------------------------------ palette
const SNOW = '#f8f6f0', SNOW2 = '#e6ecf2', SNOW3 = '#d3dde8';
const RED = '#c0262f', RED2 = '#e0464a', DRED = '#8e1b24';
const GREEN = '#1f5a3c', GREEN2 = '#2f7a4c', GREEN3 = '#4f9a5e', DGREEN = '#123f2e';
const GOLD = '#e2ab2f', GOLD2 = '#f5d06a';
const RUST = '#8c4a2b', RUST2 = '#ad5f34', RUST3 = '#5e3322', IRON = '#3e3430', YEL = '#e0b532';
const BRICK = '#a24b34', BRICK2 = '#c06a45', WOOD = '#9a6a3e', WOOD2 = '#6e4528';
const CREAM = '#f6ecd6', INK = '#2a211c', SKIN = '#f0c9a6';

// ------------------------------------------------------------------ small helpers
export function starPts(cx: number, cy: number, R: number, r: number, n = 5, rot = -Math.PI / 2): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? r : R;
    out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return out;
}
const archPts = (x: number, y: number, w: number, h: number): Pt[] => {
  const r = w / 2;
  return [[x, y + h], [x, y + r], ...ellipsePts(x + r, y + r, r, r, 10, Math.PI, TAU), [x + w, y + h]];
};
const tri = (a: Pt, b: Pt, c: Pt): Pt[] => [a, b, c];
/** a periodic wavy edge, so a tile meets the next one without a seam */
const wave = (w: number, terms: [number, number, number][]) => (x: number) => terms.reduce((s, [amp, m, ph]) => s + amp * Math.sin((TAU * m * x) / w + ph), 0);

/** a Santa hat with its band at (x, y), s = width of the band */
function santaHat(p: Pen, x: number, y: number, s: number, lean = 1) {
  const h = s * 1.15;
  p.fill([[x - s * 0.45, y], [x - s * 0.1, y - h * 0.7], [x + s * 0.35 * lean, y - h * 0.95], [x + s * 0.62 * lean, y - h * 0.55], [x + s * 0.45, y]], RED, 0.8);
  p.circle(x + s * 0.64 * lean, y - h * 0.5, s * 0.14, SNOW, 0.7);
  p.fill(rough(rectPts(x - s * 0.55, y - s * 0.12, s * 1.1, s * 0.26), p.R, 0.9, 4), SNOW, 0.7, 0);
}
/** a lattice (truss) between two vertical posts */
function lattice(p: Pen, x0: number, x1: number, y0: number, y1: number, rows: number, col: string, w = 2.6) {
  p.strip([[x0, y0], [x0, y1]], w * 1.4, col, 0.5);
  p.strip([[x1, y0], [x1, y1]], w * 1.4, col, 0.5);
  for (let i = 0; i <= rows; i++) {
    const y = y0 + ((y1 - y0) * i) / rows;
    p.strip([[x0, y], [x1, y]], w, col, 0.4);
    if (i < rows) {
      const yn = y0 + ((y1 - y0) * (i + 1)) / rows;
      p.line([[x0, y], [x1, yn]], w * 0.6, col);
      p.line([[x1, y], [x0, yn]], w * 0.6, col);
    }
  }
}
function windowsGrid(p: Pen, x0: number, y0: number, cols: number, rows: number, ww: number, wh: number, gx: number, gy: number, lit = 0.5) {
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const col = p.R() < 0.15 ? '#a9d2ff' : p.R() < 0.2 ? '#ffb27a' : WARM;
      p.win(x0 + c * gx, y0 + r * gy, ww, wh, p.R() < lit, col);
    }
}
/** icicles hanging from an edge */
function icicles(p: Pen, x0: number, x1: number, y: number, step = 9, len = 9) {
  for (let x = x0 + step / 2; x < x1; x += step * (0.7 + p.R() * 0.6)) {
    const l = len * (0.4 + p.R());
    p.fill([[x - 2.2, y - 1], [x + 2.2, y - 1], [x + 0.3, y + l]], '#eef6fb', 0.3, 0);
  }
}
function person(p: Pen, o: { coat: string; legs: string; hat: string; x?: number; h?: number; skin?: string }) {
  const x = o.x ?? 0, H = o.h ?? 160, s = H / 160;
  p.rect(x - 11 * s, -44 * s, 9 * s, 44 * s, o.legs, 0.6);
  p.rect(x + 2 * s, -44 * s, 9 * s, 44 * s, o.legs, 0.6);
  p.fill([[x - 20 * s, -40 * s], [x + 20 * s, -40 * s], [x + 16 * s, -112 * s], [x - 16 * s, -112 * s]], o.coat, 0.9);
  p.circle(x, -128 * s, 15 * s, o.skin ?? SKIN, 0.8);
  p.fill(ellipsePts(x, -134 * s, 16 * s, 12 * s, 16, Math.PI, TAU), o.hat, 0.6);
  p.circle(x, -148 * s, 5 * s, SNOW, 0.5);
  p.circle(x - 5 * s, -128 * s, 1.6 * s, INK, 0, 0);
  p.circle(x + 5 * s, -128 * s, 1.6 * s, INK, 0, 0);
}

// ------------------------------------------------------------------ the kinds
export type LayerId = 'far' | 'city' | 'works' | 'street' | 'walk' | 'road' | 'front';
export interface Kind {
  w: number;
  h: number;
  layer: LayerId;
  draw: (p: Pen) => void;
  below?: number;
  tile?: boolean;
  lift?: number;
  /** the joke that pops up the first time this one rides past */
  joke?: string;
}

const tileGround = (w: number, base: number, amp: number, below: number, col: string, col2: string, extra?: (p: Pen, f: (x: number) => number) => void) => (p: Pen) => {
  const f = wave(w, [[amp, 2, 0.4], [amp * 0.5, 5, 1.7], [amp * 0.25, 11, 0.2]]);
  const top: Pt[] = [];
  for (let x = -w / 2 - 40; x <= w / 2 + 40; x += 8) top.push([x, base + f(x)]);
  p.fill([...top, [w / 2 + 40, below], [-w / 2 - 40, below]], col, 1, 0);
  const top2: Pt[] = top.map(([x, y]) => [x, y + 14 + amp * 0.6 + 4 * Math.sin((TAU * 3 * x) / w)]);
  p.fill([...top2, [w / 2 + 40, below], [-w / 2 - 40, below]], col2, 0.5, 0);
  extra?.(p, f);
};

export const KINDS: Record<string, Kind> = {
  // ================================================================ far: hills and the warm slag heap
  hillsBack: {
    w: 1400, h: 180, layer: 'far', tile: true, below: 40, lift: 3,
    draw: (p) => {
      const w = 1400, f = wave(w, [[36, 2, 0.5], [22, 5, 1.3], [8, 13, 2.2]]);
      const top: Pt[] = [];
      for (let x = -w / 2 - 40; x <= w / 2 + 40; x += 8) top.push([x, -112 + f(x)]);
      p.fill([...top, [w / 2 + 40, 40], [-w / 2 - 40, 40]], '#d3deea', 1, 0);
      for (let x = -w / 2 + 30; x < w / 2 - 30; x += 22 + p.R() * 40) {
        const y = -112 + f(x) + 3, hh = 10 + p.R() * 16;
        p.fill(tri([x - hh * 0.35, y], [x, y - hh], [x + hh * 0.35, y]), '#9fb2c6', 0.3, 0.2);
      }
    },
  },
  hillsFront: {
    w: 1300, h: 90, layer: 'far', tile: true, below: 90, lift: 3,
    draw: tileGround(1300, -42, 16, 90, '#eef2f7', '#e2e9f1'),
  },
  ema: {
    w: 560, h: 230, layer: 'far', below: 30, joke: 'ema',
    draw: (p) => {
      const slope = [...quad([-280, 20], [-170, -60], [-90, -175], 12), ...quad([-90, -175], [0, -205], [90, -180], 8), ...quad([90, -180], [170, -70], [280, 20], 12)];
      p.fill(slope, '#6e6670', 1, 0.8);
      // snow on the flanks only: the top is warm
      p.fill([...quad([-280, 20], [-200, -30], [-150, -80], 8), [-120, -60], [-60, -40], [10, -70], [70, -50], [150, -85], ...quad([180, -60], [230, -20], [280, 20], 6)], '#eef2f7', 0.6, 1.2);
      p.fill([[-200, -40], [-150, -95], [-120, -78], [-140, -48]], '#eef2f7', 0.4, 1);
      // steam
      for (let i = 0; i < 3; i++) {
        const x = -40 + i * 40;
        const path = quad([x, -190], [x - 30 + i * 10, -250], [x + 25, -300 - i * 15], 10);
        p.fill(ribbon(path, 16, 4), '#e9edf3', 0.4, 0.4);
      }
    },
  },

  // ================================================================ city: town hall, cathedral, blocks, chimneys
  cityGround: { w: 1200, h: 30, layer: 'city', tile: true, below: 130, lift: 3, draw: tileGround(1200, -6, 5, 130, '#e9eef5', '#dfe7f0') },
  radnice: {
    w: 320, h: 500, layer: 'city', below: 12, joke: 'radnice',
    draw: (p) => {
      p.rect(-150, -122, 300, 134, '#d9ccb2', 1.2);
      p.rect(-154, -128, 308, 9, '#b6a68c', 0.7);
      p.snow([[-154, -128], [154, -128]], 5);
      windowsGrid(p, -141, -110, 12, 3, 13, 20, 23.6, 32, 0.6);
      p.rect(-34, -44, 68, 56, '#c6b79c', 0.8);
      p.glowShape(archPts(-12, -38, 24, 38), WARM, '#5a4d40');
      p.rect(-27, -410, 54, 292, '#e4d9c2', 1.4);
      for (let c = 0; c < 3; c++) for (let s = 0; s < 7; s++) p.win(-19 + c * 15, -378 + s * 34, 7, 26, p.R() < 0.6);
      p.circle(0, -392, 13, '#f4eedf', 0.5);
      p.line([[0, -392], [0, -401]], 1.6, INK);
      p.line([[0, -392], [6, -389]], 1.6, INK);
      p.rect(-44, -424, 88, 14, '#b6a68c', 1);
      p.snow([[-44, -424], [44, -424]], 4);
      p.rect(-25, -452, 50, 28, '#cdc1a8', 1);
      for (let i = 0; i < 4; i++) p.win(-21 + i * 11.2, -448, 8, 20, true);
      p.rect(-31, -459, 62, 7, '#ab9b80', 0.8);
      p.snow([[-31, -459], [31, -459]], 3);
      p.line([[0, -459], [0, -478]], 1.8, INK);
      p.glowShape(starPts(0, -486, 13, 5.5), '#ffe08a', GOLD, 0.6);
      p.lights_([[-27, -410], [-27, -126]], 17);
      p.lights_([[27, -410], [27, -126]], 17);
    },
  },
  katedrala: {
    w: 290, h: 350, layer: 'city', below: 12,
    draw: (p) => {
      p.rect(-110, -150, 220, 162, '#b8694b', 1);
      p.fill([[-120, -148], [0, -214], [120, -148]], '#7a4436', 1);
      p.snow([[-120, -148], [0, -214]], 5, false);
      p.snow([[0, -214], [120, -148]], 5, false);
      for (const tx of [-140, 92]) {
        p.rect(tx, -268, 48, 280, '#c27552', 1.2);
        p.fill([[tx - 6, -266], [tx - 2, -286], [tx + 10, -300], [tx + 24, -307], [tx + 38, -300], [tx + 50, -286], [tx + 54, -266]], '#5f9a86', 1);
        p.rect(tx + 19, -322, 10, 16, '#5f9a86', 0.6);
        p.line([[tx + 24, -322], [tx + 24, -340]], 1.6, INK);
        p.line([[tx + 18, -334], [tx + 30, -334]], 1.6, INK);
        for (let i = 0; i < 3; i++) p.glowShape(archPts(tx + 17, -240 + i * 62, 14, 34), WARM, '#4d4a5c');
      }
      p.rect(-92, -182, 184, 194, '#c98060', 1.1);
      p.fill([[-96, -180], [0, -236], [96, -180]], '#c98060', 1.1);
      p.snow([[-96, -180], [0, -236]], 4, false);
      p.snow([[0, -236], [96, -180]], 4, false);
      p.circle(0, -150, 22, '#a85e44', 0.6);
      p.glowShape(ellipsePts(0, -150, 17, 17, 16), '#ffcf7a', '#4d4a5c');
      p.glowShape(archPts(-22, -82, 44, 94), WARM, '#4a3a33');
      p.lights_(quad([-110, -150], [0, -190], [110, -150], 10), 13);
    },
  },
  panelFarA: {
    w: 250, h: 270, layer: 'city', below: 12,
    draw: (p) => {
      p.rect(-120, -250, 125, 262, '#d8d3c8', 1.2);
      p.rect(10, -190, 112, 202, '#cfc6b4', 1.2);
      windowsGrid(p, -112, -238, 7, 13, 9, 9, 16.5, 18, 0.45);
      windowsGrid(p, 18, -178, 6, 10, 9, 9, 16.8, 18, 0.45);
      p.snow([[-120, -250], [5, -250]], 4);
      p.snow([[10, -190], [122, -190]], 4);
      p.lights_(quad([-120, -60], [-50, -40], [5, -64], 8), 11);
    },
  },
  panelFarB: {
    w: 250, h: 230, layer: 'city', below: 12,
    draw: (p) => {
      p.rect(-122, -150, 244, 162, '#d6cdbd', 1.2);
      p.rect(-50, -215, 100, 70, '#cec3b0', 1);
      windowsGrid(p, -114, -140, 13, 7, 9, 9, 18.3, 19, 0.45);
      windowsGrid(p, -42, -205, 5, 3, 9, 9, 18.5, 19, 0.5);
      p.snow([[-122, -150], [122, -150]], 4);
      p.snow([[-50, -215], [50, -215]], 4);
      p.line([[30, -215], [30, -235]], 1.3, INK);
      p.line([[22, -232], [38, -232]], 1.3, INK);
    },
  },
  kominFar: {
    w: 120, h: 420, layer: 'city', below: 12,
    draw: (p) => {
      p.fill([[-15, 12], [-9, -380], [9, -380], [15, 12]], '#a99a8e', 1.1, 0.4);
      for (let i = 0; i < 4; i++) {
        const y0 = -380 + i * 12;
        const xa = 9 + (i * 12 * 6) / 392, xb = 9 + ((i + 1) * 12 * 6) / 392;
        p.fill([[-xa, y0], [xa, y0], [xb, y0 + 12], [-xb, y0 + 12]], i % 2 ? '#f2eee6' : '#c8343a', 0.2, 0);
      }
      p.bulb(-9, -381, '#ff3b3b', 3);
      p.bulb(9, -381, '#ff3b3b', 3);
      for (let i = 0; i < 4; i++) p.circle(12 + i * 18, -394 - i * 6, 12 + i * 4, '#eceff4', 0.4, 0.8);
    },
  },
  kostelik: {
    w: 140, h: 250, layer: 'city', below: 12,
    draw: (p) => {
      p.rect(-55, -110, 110, 122, '#ddd2bd', 1.1);
      p.fill([[-62, -108], [0, -150], [62, -108]], '#8a4a3a', 1);
      p.snow([[-62, -108], [0, -150]], 4, false);
      p.snow([[0, -150], [62, -108]], 4, false);
      p.rect(-17, -190, 34, 84, '#e2d8c4', 1.1);
      p.fill([[-20, -188], [0, -240], [20, -188]], '#4f6a72', 1);
      p.line([[0, -240], [0, -256]], 1.6, INK);
      p.line([[-6, -250], [6, -250]], 1.6, INK);
      p.glowShape(archPts(-7, -176, 14, 22), WARM, '#4d4a5c');
      for (const x of [-42, -18, 10, 34]) p.glowShape(archPts(x, -90, 10, 26), WARM, '#4d4a5c');
    },
  },

  // ================================================================ works: Dolní Vítkovice
  worksGround: { w: 1300, h: 30, layer: 'works', tile: true, below: 90, lift: 4, draw: tileGround(1300, -6, 6, 90, '#eef2f6', '#e1e8f0') },
  pec: {
    w: 600, h: 680, layer: 'works', below: 12, lift: 6, joke: 'bolt',
    draw: (p) => {
      // the skip bridge, behind everything
      const a: Pt = [-285, 10], b: Pt = [-58, -322];
      p.strip([a, b], 6, IRON, 0.6);
      p.strip([[a[0] + 16, a[1]], [b[0] + 12, b[1] + 10]], 6, IRON, 0.6);
      along([a, b], 26).forEach(([x, y], i) => p.line([[x, y], [x + 16 - (i * 4) / 26, y + 2]], 1.6, IRON));
      // hot blast stoves
      [150, 205, 260].forEach((x, i) => {
        p.rect(x - 23, -330, 46, 342, i % 2 ? RUST : RUST2, 1.1);
        p.fill(ellipsePts(x, -330, 23, 16, 16, Math.PI, TAU), i % 2 ? RUST : RUST2, 1);
        for (let y = -300; y < 0; y += 40) p.line([[x - 23, y], [x + 23, y]], 1.4, RUST3, 0.7);
        p.line([[x - 8, -330], [x - 8, 10]], 1.2, RUST3, 0.5);
      });
      santaHat(p, 205, -342, 40, 1);
      // casting house
      p.rect(-210, -72, 330, 84, RUST3, 1.2);
      p.fill([[-216, -70], [-150, -98], [114, -98], [126, -70]], '#6b3b29', 1);
      p.snow([[-150, -98], [114, -98]], 5);
      windowsGrid(p, -196, -56, 9, 2, 16, 14, 32, 24, 0.55);
      // scaffold
      lattice(p, -96, -40, -330, -72, 6, IRON);
      lattice(p, 40, 96, -330, -72, 6, IRON);
      // the furnace
      p.fill([[-46, -72], [46, -72], [56, -150], [36, -305], [-36, -305], [-56, -150]], RUST2, 1.3, 0.8);
      for (const y of [-120, -170, -220, -265]) {
        const t = (y + 72) / (-305 + 72);
        const hw = t < 0.33 ? 46 + (56 - 46) * (t / 0.33) : 56 - (56 - 36) * ((t - 0.33) / 0.67);
        p.strip([[-hw, y], [hw, y]], 5, RUST, 0.4);
      }
      // the big pipe to the stoves, with lights and icicles
      const pipe = quad([30, -292], [110, -380], [150, -318], 20);
      p.strip(pipe, 22, RUST, 1);
      p.lights_(pipe.map(([x, y]) => [x, y - 12] as Pt), 12);
      const pipe2 = quad([150, -250], [178, -280], [205, -250], 8);
      p.strip(pipe2, 14, RUST, 0.8);
      const pipe3 = quad([205, -200], [232, -226], [260, -200], 8);
      p.strip(pipe3, 14, RUST, 0.8);
      // walkways
      for (const y of [-160, -245]) {
        p.rect(-112, y, 224, 7, YEL, 0.7);
        p.line([[-112, y - 9], [112, y - 9]], 1.3, YEL);
        for (let x = -108; x <= 108; x += 18) p.line([[x, y], [x, y - 9]], 1.2, YEL);
      }
      // top platform and Bolt Tower
      p.rect(-135, -340, 270, 11, YEL, 0.9);
      p.line([[-135, -351], [135, -351]], 1.4, YEL);
      for (let x = -131; x <= 131; x += 16) p.line([[x, -340], [x, -351]], 1.2, YEL);
      icicles(p, -132, 132, -329, 10, 9);
      p.rect(-20, -585, 40, 246, '#4a4644', 1.1);
      const rings = [[-385, 124], [-428, 114], [-470, 104], [-512, 96], [-552, 88]] as const;
      for (const [y, w] of rings) {
        p.rect(-w / 2 + 6, y, w - 12, 30, '#56606b', 0.6);
        for (let i = 0; i < 6; i++) p.win(-w / 2 + 10 + (i * (w - 20)) / 6, y + 6, (w - 20) / 6 - 4, 18, p.R() < 0.8, p.R() < 0.5 ? '#d8eeff' : WARM, '#5e7387');
        p.rect(-w / 2, y - 4, w, 8, '#c7d0d8', 0.8);
        p.snow([[-w / 2, y - 4], [w / 2, y - 4]], 3, false);
      }
      p.rect(-17, -615, 34, 32, '#c8d1d8', 0.9);
      p.snow([[-17, -615], [17, -615]], 3, false);
      // a Christmas tree made of lights, from the star to the platform
      const star: Pt = [0, -652];
      for (const x of [-135, -70, 70, 135]) p.lights_([star, [x, -340]], 13);
      p.line([[0, -615], [0, -640]], 2, INK);
      p.glowShape(starPts(0, -652, 22, 9), '#ffe08a', GOLD, 0.8);
    },
  },
  gong: {
    w: 360, h: 320, layer: 'works', below: 12, joke: 'gong',
    draw: (p) => {
      // the ring of the old gas holder
      for (let x = -150; x <= 150; x += 50) p.strip([[x, -222], [x, -298]], 4, '#6c6460', 0.5);
      for (const y of [-260, -298]) p.strip([[-152, y], [152, y]], 4, '#6c6460', 0.5);
      for (let x = -150; x < 150; x += 50) {
        p.line([[x, -222], [x + 50, -260]], 1.6, '#6c6460');
        p.line([[x, -260], [x + 50, -298]], 1.6, '#6c6460');
      }
      p.rect(-152, -224, 304, 236, '#38383f', 1.4);
      for (let x = -130; x < 150; x += 26) p.line([[x, -220], [x, 10]], 1.4, '#4c4c55');
      p.fill(ellipsePts(0, -224, 152, 10, 30, Math.PI, TAU), '#4a4a52', 0.5);
      p.snow([[-152, -228], [152, -228]], 5);
      // wrapped as a present
      p.rect(-18, -226, 36, 238, RED, 0.9);
      p.rect(-152, -122, 304, 32, RED, 0.9);
      p.line([[-152, -106], [152, -106]], 1.2, DRED, 0.6);
      // the bow
      p.fill([[0, -232], [-62, -270], [-74, -238], [-48, -214]], RED2, 1);
      p.fill([[0, -232], [62, -270], [74, -238], [48, -214]], RED2, 1);
      p.fill([[-4, -228], [-36, -190], [-22, -186], [-2, -222]], RED, 0.8);
      p.fill([[4, -228], [36, -190], [22, -186], [2, -222]], RED, 0.8);
      p.circle(0, -232, 13, DRED, 0.9);
      p.glowShape(archPts(-50, -36, 30, 46), WARM, '#4b4a55');
      p.glowShape(archPts(20, -36, 30, 46), WARM, '#4b4a55');
      p.lights_(quad([-152, -40], [0, -10], [152, -40], 12), 14);
    },
  },
  hlubina: {
    w: 340, h: 410, layer: 'works', below: 12, joke: 'hlubina',
    draw: (p) => {
      // inclined leg, behind the house
      p.strip([[-20, 10], [104, -320]], 7, IRON, 0.6);
      p.strip([[6, 10], [120, -306]], 7, IRON, 0.6);
      along([[-20, 10], [104, -320]], 28).forEach(([x, y]) => p.line([[x, y], [x + 24, y + 6]], 1.5, IRON));
      // machine house
      p.rect(-160, -142, 196, 154, BRICK, 1.2);
      p.fill([[-168, -140], [-62, -196], [44, -140]], '#6e352a', 1.1);
      p.snow([[-168, -140], [-62, -196]], 6, false);
      p.snow([[-62, -196], [44, -140]], 6, false);
      for (let i = 0; i < 4; i++) p.glowShape(archPts(-146 + i * 44, -118, 30, 70), WARM, '#45465a');
      p.glowShape(ellipsePts(-62, -162, 13, 13, 14), WARM, '#45465a');
      // headframe
      p.strip([[96, 12], [106, -330]], 6, IRON, 0.8);
      p.strip([[168, 12], [158, -330]], 6, IRON, 0.8);
      for (let i = 0; i <= 8; i++) {
        const y = 12 - (i * 342) / 8, t = i / 8;
        const xa = 96 + 10 * t, xb = 168 - 10 * t;
        p.strip([[xa, y], [xb, y]], 3, IRON, 0.4);
        if (i < 8) {
          const yn = 12 - ((i + 1) * 342) / 8, tn = (i + 1) / 8;
          p.line([[xa, y], [168 - 10 * tn, yn]], 1.6, IRON);
          p.line([[xb, y], [96 + 10 * tn, yn]], 1.6, IRON);
        }
      }
      p.lights_([[96, 12], [106, -330]], 15);
      p.lights_([[168, 12], [158, -330]], 15);
      p.rect(84, -346, 96, 16, '#4a3c36', 1);
      // the two wheels: advent wreaths, the first candle lit (it is the first week of Advent)
      [[110, -372], [154, -372]].forEach(([cx, cy], wi) => {
        const ring = ellipsePts(cx as number, cy as number, 22, 22, 26);
        p.strip([...ring, ring[0] as Pt], 9, GREEN2, 0.9);
        for (let a = 0; a < 6; a++) p.line([[cx as number, cy as number], [(cx as number) + Math.cos(a) * 18, (cy as number) + Math.sin(a) * 18]], 1.3, IRON);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU;
          p.circle((cx as number) + Math.cos(a) * 22, (cy as number) + Math.sin(a) * 22, 2.4, i % 2 ? RED : GOLD, 0.2, 0);
        }
        for (const dx of [-8, 8]) {
          const x = (cx as number) + dx, top = (cy as number) - 22 - 14;
          p.rect(x - 3, top, 6, 15, i2c(wi, dx), 0.4, 0.2);
          if (wi === 0 && dx === -8) p.glowShape([[x, top - 9], [x + 3, top - 2], [x, top + 1], [x - 3, top - 2]], '#ffcf5a', '#f2a93a', 0);
        }
      });
      p.line([[110, -350], [20, -120]], 1, INK, 0.6);
      p.line([[154, -350], [30, -110]], 1, INK, 0.6);
    },
  },
  kominRez: {
    w: 130, h: 640, layer: 'works', below: 12, joke: 'komin',
    draw: (p) => {
      p.fill([[-26, 12], [-17, -500], [17, -500], [26, 12]], '#8b4b33', 1.3, 0.5);
      for (let y = -460; y < 0; y += 60) {
        const hw = 17 + (9 * (y + 500)) / 512;
        p.strip([[-hw, y], [hw, y]], 3, '#6f3826', 0.3);
      }
      p.rect(-21, -512, 42, 14, '#6f3826', 0.8);
      santaHat(p, 0, -514, 58, 1);
    },
  },
  potrubi: {
    w: 460, h: 240, layer: 'works', below: 12,
    draw: (p) => {
      for (const x of [-170, 0, 170]) {
        p.strip([[x - 22, 12], [x - 6, -150]], 5, IRON, 0.6);
        p.strip([[x + 22, 12], [x + 6, -150]], 5, IRON, 0.6);
        for (let y = -20; y > -150; y -= 34) p.line([[x - 20 + (-y / 150) * 14, y], [x + 20 - (-y / 150) * 14, y - 30]], 1.4, IRON);
      }
      const big: Pt[] = [[-230, -166], [190, -166], ...quad([190, -166], [228, -166], [228, -126], 8), [228, 12]];
      p.strip(big, 26, RUST2, 1.1);
      p.strip([[-230, -196], [230, -196]], 15, RUST, 0.9);
      p.circle(-230, -166, 15, RUST3, 0.6);
      p.lights_([[-230, -207], [230, -207]], 13);
      icicles(p, -228, 190, -153, 11, 12);
      icicles(p, -228, 228, -188, 13, 8);
    },
  },
  trojhali: {
    w: 330, h: 200, layer: 'works', below: 12,
    draw: (p) => {
      for (let i = 0; i < 3; i++) {
        const x = -160 + i * 107;
        p.rect(x, -120, 106, 132, i === 1 ? BRICK2 : BRICK, 1.1);
        p.fill([[x - 4, -118], [x + 53, -170], [x + 110, -118]], i === 1 ? BRICK2 : BRICK, 1.1);
        p.snow([[x - 4, -118], [x + 53, -170]], 4, false);
        p.snow([[x + 53, -170], [x + 110, -118]], 4, false);
        for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) p.win(x + 14 + c * 28, -104 + r * 46, 20, 38, p.R() < 0.7);
        p.glowShape(ellipsePts(x + 53, -140, 11, 11, 12), WARM, '#45465a');
      }
      p.lights_(quad([-160, -124], [0, -104], [160, -124], 12), 13);
    },
  },

  // ================================================================ street: paneláky, colonies, market, tree
  streetGround: { w: 1200, h: 20, layer: 'street', tile: true, below: 60, lift: 4, draw: tileGround(1200, -2, 3, 60, '#f1f4f8', '#e5ebf2') },
  panelakA: { w: 270, h: 360, layer: 'street', below: 12, lift: 6, joke: 'panelak', draw: (p) => panelak(p, 0) },
  panelakB: { w: 270, h: 360, layer: 'street', below: 12, lift: 6, draw: (p) => panelak(p, 1) },
  panelakC: { w: 270, h: 360, layer: 'street', below: 12, lift: 6, draw: (p) => panelak(p, 2) },
  kolonie: {
    w: 200, h: 180, layer: 'street', below: 12,
    draw: (p) => {
      p.rect(42, -168, 16, 40, BRICK, 0.8);
      p.snow([[42, -168], [58, -168]], 3, false);
      p.rect(-85, -102, 170, 114, BRICK2, 1.2);
      for (let y = -90; y < 0; y += 22) p.line([[-85, y], [85, y]], 1.2, BRICK, 0.6);
      p.fill([[-96, -100], [0, -160], [96, -100]], '#5a3a32', 1.1);
      p.fill([[-98, -99], [-60, -124], [0, -162], [60, -124], [98, -99], [80, -104], [0, -150], [-80, -104]], SNOW, 0.6, 1);
      p.lights_([[-96, -98], [96, -98]], 12);
      for (const x of [-64, 32]) {
        p.win(x, -78, 32, 34, true, WARM);
        p.line([[x + 16, -78], [x + 16, -44]], 1.4, '#e8e0d0');
        p.line([[x, -61], [x + 32, -61]], 1.4, '#e8e0d0');
        p.glowShape(starPts(x + 16, -64, 8, 3.2, 8), '#fff4d0', '#f4ecd8', 0.2);
      }
      p.rect(-12, -50, 24, 62, '#5a3524', 0.8);
      p.strip([...ellipsePts(0, -34, 7, 7, 14), [7, -34]], 3.5, GREEN2, 0.4);
      p.circle(0, -27, 2, RED, 0, 0);
    },
  },
  stankyA: { w: 390, h: 180, layer: 'street', below: 12, joke: 'trdelnik', draw: (p) => stanky(p, ['MULLED WINE', 'TRDELNÍK', 'CARP']) },
  stankyB: { w: 390, h: 180, layer: 'street', below: 12, joke: 'svarak', draw: (p) => stanky(p, ['GINGERBREAD', 'PUNCH', 'MULLED WINE']) },
  strom: {
    w: 230, h: 430, layer: 'street', below: 12,
    draw: (p) => {
      p.rect(-10, -40, 20, 52, WOOD2, 0.8);
      const tiers = [[-36, 210, 90], [-100, 176, 88], [-160, 140, 84], [-214, 106, 78], [-262, 72, 74]] as const;
      tiers.forEach(([y, w, h], i) => {
        const pts: Pt[] = [[-w / 2, y]];
        for (let k = 0; k <= 8; k++) pts.push([-w / 2 + (w * k) / 8, y + (k % 2 ? 6 : 0)]);
        pts.push([w / 2, y], [6, y - h], [-6, y - h]);
        p.fill(pts, i % 2 ? GREEN : GREEN2, 1.2, 0.8);
        p.snow([[-w / 2 + 6, y - 2], [-w / 4, y - h * 0.5]], 3, false);
      });
      const zig: Pt[] = [[-96, -48], [92, -88], [-80, -112], [72, -150], [-60, -172], [52, -206], [-42, -228], [30, -262]];
      p.lights_(zig, 14);
      for (let i = 0; i < 26; i++) {
        const t = p.R(), y = -46 - t * 290, hw = (1 - t) * 92 + 8, x = (p.R() * 2 - 1) * hw * 0.85;
        p.circle(x, y, 5.5, [RED, GOLD, '#f2f2f2', '#3d7fd0'][i % 4] as string, 0.6, 0);
      }
      p.glowShape(starPts(0, -350, 24, 10), '#ffe08a', GOLD, 0.9);
      for (const [x, w, c] of [[-70, 34, RED], [-30, 28, GOLD], [34, 40, '#3d7fd0'], [76, 26, RED2]] as const) {
        p.rect(x - w / 2, -w * 0.8, w, w * 0.8 + 10, c, 0.8);
        p.rect(x - 3, -w * 0.8, 6, w * 0.8 + 10, CREAM, 0.2, 0.2);
      }
    },
  },
  stodolni: {
    w: 310, h: 240, layer: 'street', below: 12, joke: 'stodolni',
    draw: (p) => {
      p.rect(-150, -210, 145, 222, '#cfa27a', 1.2);
      p.rect(5, -180, 145, 192, '#97ad9f', 1.2);
      p.fill([[-154, -208], [-78, -238], [-1, -208]], '#7a4a3a', 1);
      p.snow([[-154, -208], [-78, -238]], 4, false);
      p.snow([[-78, -238], [-1, -208]], 4, false);
      p.rect(2, -186, 151, 8, '#6f8578', 0.6);
      p.snow([[2, -186], [153, -186]], 4);
      windowsGrid(p, -138, -190, 4, 2, 22, 28, 32, 44, 0.75);
      windowsGrid(p, 18, -165, 4, 2, 22, 28, 32, 44, 0.75);
      p.neon('BAR', -78, -76, 26, '#ff4fd8');
      p.neon('BEER', 78, -74, 24, '#ffd34a');
      p.rect(-118, -40, 32, 52, '#4a3024', 0.7);
      p.rect(46, -40, 32, 52, '#4a3024', 0.7);
      // the street sign
      p.rect(-56, -128, 92, 26, '#f3f3f3', 0.8, 0.2);
      p.rect(-53, -125, 86, 20, '#1f4a8a', 0, 0.2);
      p.text('STODOLNÍ', -10, -115, 13, '#ffffff', { font: 'Nunito, sans-serif', weight: 800 });
      p.lights_(quad([-150, -150], [0, -120], [150, -150], 10), 13);
    },
  },
  vanoceBrana: {
    w: 340, h: 240, layer: 'street', below: 12, joke: 'vanoce',
    draw: (p) => {
      for (const x of [-150, 150]) {
        p.strip([[x, 12], [x, -210]], 8, DGREEN, 0.8);
        p.circle(x, -214, 8, GOLD, 0.6);
      }
      const arc = quad([-150, -196], [0, -150], [150, -196], 20);
      p.fill([...arc.map(([x, y]) => [x, y - 20] as Pt), ...arc.slice().reverse().map(([x, y]) => [x, y + 20] as Pt)], CREAM, 1.1, 0.4);
      p.fill([...arc.map(([x, y]) => [x, y - 20] as Pt), ...arc.slice().reverse().map(([x, y]) => [x, y - 14] as Pt)], RED, 0.2, 0);
      p.fill([...arc.map(([x, y]) => [x, y + 14] as Pt), ...arc.slice().reverse().map(([x, y]) => [x, y + 20] as Pt)], RED, 0.2, 0);
      // Ostrava speaks with short vowels, so the banner does too
      const word = 'VESELE VANOCE';
      [...word].forEach((ch, i) => {
        const t = 0.08 + (0.84 * (i + 0.5)) / word.length, u = 1 - t;
        const x = u * u * -150 + 2 * u * t * 0 + t * t * 150, y = u * u * -196 + 2 * u * t * -150 + t * t * -196;
        p.text(ch, x, y + 1, 21, RED, { rot: Math.atan2(92 * (1 - 2 * t), 300) });
      });
      p.lights_(arc.map(([x, y]) => [x, y - 24] as Pt), 12);
    },
  },

  // ================================================================ walk: lamps, benches, people
  walkGround: { w: 1200, h: 20, layer: 'walk', tile: true, below: 40, lift: 3, draw: tileGround(1200, -2, 2, 40, '#f4f6f9', '#e9eef4') },
  lampa: {
    w: 60, h: 250, layer: 'walk', below: 8,
    draw: (p) => {
      p.rect(-9, -34, 18, 42, '#24463a', 0.9);
      p.strip([[0, -30], [0, -206]], 7, '#24463a', 0.9, 5);
      p.fill([[-16, -208], [16, -208], [11, -214], [-11, -214]], '#24463a', 0.8);
      p.glowShape([[-12, -214], [12, -214], [15, -240], [-15, -240]], '#ffe2a0', '#c9c2a8', 0.5);
      p.line([[0, -214], [0, -240]], 1.2, '#24463a');
      p.fill([[-19, -240], [19, -240], [0, -256]], '#24463a', 0.8);
      p.circle(0, -259, 3.5, GOLD, 0.4);
      p.snow([[-19, -241], [0, -256]], 3, false);
      p.snow([[0, -256], [19, -241]], 3, false);
      p.fill([[0, -150], [-14, -160], [-14, -140]], RED, 0.6);
      p.fill([[0, -150], [14, -160], [14, -140]], RED, 0.6);
      p.fill([[-1, -150], [-9, -124], [-3, -124], [1, -148]], RED2, 0.5);
      p.fill([[1, -150], [9, -124], [3, -124], [-1, -148]], RED2, 0.5);
      p.circle(0, -150, 4, DRED, 0.5);
    },
  },
  lavicka: {
    w: 130, h: 80, layer: 'walk', below: 6,
    draw: (p) => {
      for (const x of [-50, 46]) p.rect(x, -40, 6, 46, '#2f3a36', 0.6);
      p.rect(-60, -46, 120, 8, WOOD, 0.8);
      p.rect(-60, -78, 120, 7, WOOD, 0.8);
      p.rect(-60, -66, 120, 7, WOOD, 0.8);
      p.snow([[-60, -46], [60, -46]], 6);
      p.snow([[-60, -78], [60, -78]], 4);
    },
  },
  sandaly: {
    w: 80, h: 180, layer: 'walk', below: 6, joke: 'sandaly',
    draw: (p) => {
      p.rect(-14, -40, 10, 40, '#f1ebe0', 0.5);
      p.rect(4, -40, 10, 40, '#f1ebe0', 0.5);
      for (const x of [-18, 0]) {
        p.rect(x, -6, 20, 7, '#7a5233', 0.5);
        p.line([[x + 3, -6], [x + 16, -18]], 2.2, '#7a5233');
      }
      p.rect(-17, -74, 34, 36, '#8f8a5a', 0.8);
      p.fill([[-22, -70], [22, -70], [19, -138], [-19, -138]], '#3d6fa8', 1);
      p.strip([[-19, -130], [-28, -88]], 9, '#3d6fa8', 0.6);
      p.strip([[19, -130], [28, -88]], 9, '#3d6fa8', 0.6);
      p.circle(-28, -85, 5, SKIN, 0.3);
      p.circle(28, -85, 5, SKIN, 0.3);
      p.circle(0, -154, 16, SKIN, 0.8);
      p.fill(ellipsePts(0, -160, 17, 14, 16, Math.PI, TAU), RED, 0.6);
      p.circle(0, -176, 5, SNOW, 0.5);
      p.circle(-5, -156, 1.6, INK, 0, 0);
      p.circle(5, -156, 1.6, INK, 0, 0);
      p.fill([[-9, -147], [9, -147], [6, -143], [-6, -143]], '#6b4a30', 0.2, 0.2);
    },
  },
  pani: {
    w: 90, h: 170, layer: 'walk', below: 6,
    draw: (p) => {
      person(p, { coat: '#6b3b5a', legs: '#2c2a33', hat: '#d8c9a8' });
      p.rect(18, -70, 22, 26, '#e9e0cc', 0.6);
      p.line([[22, -70], [29, -82], [36, -70]], 1.4, '#a8987c');
      // a carp tail sticking out of the bag: Karel's cousin
      p.fill([[30, -70], [24, -86], [30, -80], [36, -88], [32, -70]], '#b58a3a', 0.4);
      p.rect(-42, -64, 22, 22, RED, 0.6);
      p.line([[-38, -64], [-31, -74], [-24, -64]], 1.4, DRED);
    },
  },
  jezisek: {
    w: 250, h: 180, layer: 'walk', below: 6, joke: 'jezisek',
    draw: (p) => {
      // the sign
      // the sign: wide enough that the words have air around them
      p.strip([[70, 6], [70, -100]], 5, '#555555', 0.6);
      p.rect(14, -186, 112, 88, '#fbfaf5', 1, 0.2);
      p.line([[19, -181], [121, -181], [121, -103], [19, -103], [19, -181]], 2.4, RED);
      p.text('PRESENTS BY', 70, -162, 10.5, INK, { font: 'Nunito, sans-serif', weight: 800 });
      p.text('JEŽÍŠEK', 70, -142, 15, RED, { font: 'Nunito, sans-serif', weight: 800 });
      p.text('ONLY', 70, -122, 10.5, INK, { font: 'Nunito, sans-serif', weight: 800 });
      // the sleigh that tried anyway, nose in the snow
      p.fill([[-118, -6], [-40, -2], [-28, -14], [-34, -16], [-46, -8], [-112, -12]], '#6b4a2a', 0.6);
      p.fill([[-110, -10], [-50, -10], [-40, -54], [-58, -64], [-100, -56], [-116, -40]], RED, 1.1);
      p.fill([[-104, -50], [-62, -58], [-58, -64], [-100, -60]], GOLD, 0.4);
      p.rect(-92, -84, 28, 26, '#3d7fd0', 0.8);
      p.rect(-80, -84, 4, 26, GOLD, 0.2, 0.2);
      p.rect(-20, -24, 26, 24, GREEN2, 0.8);
      p.rect(-10, -24, 5, 24, RED, 0.2, 0.2);
      p.snow([[-120, -4], [10, -2]], 7);
    },
  },
  vana: {
    w: 190, h: 120, layer: 'walk', below: 6, joke: 'vana',
    draw: (p) => {
      for (const x of [-60, 52]) p.fill([[x, 0], [x + 8, 0], [x + 10, -14], [x - 2, -14]], GOLD, 0.5);
      p.fill([[-82, -64], [82, -64], [74, -26], ...quad([74, -26], [70, -12], [50, -12], 4), [-50, -12], ...quad([-50, -12], [-70, -12], [-74, -26], 4)], '#f5f5f2', 1.2, 0.4);
      p.rect(-86, -70, 172, 9, '#ffffff', 0.8, 0.3);
      p.fill(ellipsePts(0, -66, 78, 4, 20), '#9bd0e8', 0, 0.2);
      // the duck in charge
      p.ellipse(52, -80, 14, 10, '#ffd23a', 0.6);
      p.circle(62, -92, 8, '#ffd23a', 0.6);
      p.fill([[68, -93], [76, -91], [68, -88]], '#ff8a2a', 0.3, 0);
      p.circle(64, -94, 1.5, INK, 0, 0);
      // the note, taped to the side of the tub
      p.rect(-66, -56, 74, 34, CREAM, 0.7, 0.3);
      p.text('KAREL,', -29, -46, 10.5, RED);
      p.text('COME BACK!', -29, -32, 10.5, RED);
      p.rect(-42, -61, 26, 9, '#efe3b8', 0.2, 0.3);
    },
  },
  smrcek: {
    w: 80, h: 140, layer: 'walk', below: 6,
    draw: (p) => {
      p.rect(-18, -26, 36, 32, '#8a5a3a', 0.7);
      for (const [y, w, h] of [[-26, 64, 44], [-54, 48, 40], [-80, 32, 36]] as const) p.fill([[-w / 2, y], [w / 2, y], [0, y - h]], GREEN2, 0.9, 0.6);
      p.lights_([[-28, -34], [24, -50], [-18, -64], [14, -84], [-6, -100]], 10);
      p.glowShape(starPts(0, -118, 9, 4), '#ffe08a', GOLD, 0.4);
      p.snow([[-20, -26], [20, -26]], 4);
    },
  },

  // ================================================================ road and the river
  road: {
    w: 1200, h: 22, layer: 'road', tile: true, below: 900, lift: 3,
    draw: (p) => {
      const w = 1200, f = wave(w, [[2, 3, 0.2], [1.2, 7, 1.1]]);
      const curb: Pt[] = [];
      for (let x = -w / 2 - 40; x <= w / 2 + 40; x += 10) curb.push([x, -16 + f(x)]);
      p.fill([...curb, [w / 2 + 40, 900], [-w / 2 - 40, 900]], '#cfd9e3', 1, 0);
      const road: Pt[] = curb.map(([x, y]) => [x, y + 10]);
      p.fill([...road, [w / 2 + 40, 900], [-w / 2 - 40, 900]], '#e8edf3', 1.2, 0);
      p.fill([[-w / 2 - 40, -1], [w / 2 + 40, -1], [w / 2 + 40, 8], [-w / 2 - 40, 8]], '#d4dce6', 0.3, 0);
      p.fill([[-w / 2 - 40, 26], [w / 2 + 40, 26], [w / 2 + 40, 36], [-w / 2 - 40, 36]], '#dbe2ea', 0.3, 0);
      const bank: Pt[] = [];
      for (let x = -w / 2 - 40; x <= w / 2 + 40; x += 10) bank.push([x, 64 + f(x) * 3]);
      p.fill([...bank, [w / 2 + 40, 900], [-w / 2 - 40, 900]], '#f3f6f9', 1.4, 0);
      for (let i = 0; i < 26; i++) {
        const x = -w / 2 + 40 + p.R() * (w - 80), y = 80 + p.R() * 120;
        p.circle(x, y, 1.4, '#ffffff', 0, 0);
      }
    },
  },
  front: {
    w: 1300, h: 70, layer: 'front', tile: true, below: 500, lift: 6,
    draw: (p) => {
      const w = 1300;
      for (let x = -w / 2 + 65; x < w / 2; x += 130) {
        p.rect(x - 5, -64, 10, 70, WOOD2, 0.8);
        p.snow([[x - 5, -64], [x + 5, -64]], 3, false);
        p.fill([[x, -44], [x - 9, -50], [x - 9, -38]], RED, 0.4);
        p.fill([[x, -44], [x + 9, -50], [x + 9, -38]], RED, 0.4);
      }
      p.fill([[-w / 2 - 40, -48], [w / 2 + 40, -48], [w / 2 + 40, -42], [-w / 2 - 40, -42]], WOOD, 0.6, 0);
      p.fill([[-w / 2 - 40, -26], [w / 2 + 40, -26], [w / 2 + 40, -20], [-w / 2 - 40, -20]], WOOD, 0.6, 0);
      const f = wave(w, [[9, 3, 0.7], [5, 7, 2.1], [3, 13, 0.4]]);
      const top: Pt[] = [];
      for (let x = -w / 2 - 40; x <= w / 2 + 40; x += 8) top.push([x, -12 + f(x)]);
      p.fill([...top, [w / 2 + 40, 500], [-w / 2 - 40, 500]], '#fbfcfd', 1.5, 0);
      p.fill([...top.map(([x, y]) => [x, y + 30 + 6 * Math.sin((TAU * 5 * x) / w)] as Pt), [w / 2 + 40, 500], [-w / 2 - 40, 500]], '#eef3f8', 0.6, 0);
    },
  },
  reka: {
    w: 1700, h: 60, layer: 'road', below: 900, lift: 4,
    draw: (p) => {
      // the bank where the road ends, then the Odra with walnut-shell boats
      p.fill([[-850, -16], [-790, -16], ...quad([-790, -16], [-760, 10], [-740, 70], 8), [-740, 900], [-850, 900]], '#e8edf3', 1.2, 0.5);
      p.fill([[-740, 18], [850, 18], [850, 900], [-740, 900]], '#3f6f9a', 1, 0);
      for (let i = 0; i < 9; i++) {
        const y = 40 + i * 26;
        p.fill(rough([[-740, y], [850, y], [850, y + 5], [-740, y + 5]], p.R, 1.2, 30), i % 2 ? '#5d8fba' : '#355f86', 0.2, 0);
      }
      p.fill([[-740, 14], [850, 14], [850, 22], [-740, 22]], '#8fbcdc', 0.3, 0.3);
      p.fill([[600, 18], ...quad([620, -30], [700, -50], [850, -46], 8), [850, 30]], '#e8edf3', 1, 0.6);
    },
  },

  // ================================================================ obstacles
  kad: {
    w: 200, h: 200, layer: 'road', below: 4, lift: 5, joke: 'kad',
    draw: (p) => {
      // the fishmonger behind the tub, net up
      person(p, { coat: '#2e5e44', legs: '#202a2e', hat: '#3a3a40', x: -44, h: 176 });
      p.line([[-24, -100], [10, -186]], 2.4, WOOD2);
      p.strip([...ellipsePts(16, -196, 16, 11, 16), [32, -196]], 2.4, '#6a6a6a', 0.3);
      for (let i = -2; i <= 2; i++) p.line([[16 + i * 6, -206], [14 + i * 3, -178]], 0.8, '#6a6a6a');
      p.strip([[-30, -112], [-20, -98]], 8, '#2e5e44', 0.5);
      p.circle(-20, -98, 4.5, SKIN, 0.3);
      p.strip([[-58, -112], [-66, -80]], 8, '#2e5e44', 0.5);
      // the tub
      p.fill([[-70, 0], [70, 0], [78, -64], [-78, -64]], '#3c7db5', 1.2, 0.4);
      p.rect(-82, -70, 164, 9, '#2e6696', 0.8, 0.3);
      p.fill(ellipsePts(0, -66, 74, 4, 20), '#7cc0de', 0, 0.2);
      for (const [x, s] of [[-40, 1], [6, -1], [44, 1]] as const) p.fill([[x, -66], [x + 6 * s, -82], [x + 12 * s, -78], [x + 9 * s, -66]], '#6a5a2a', 0.4, 0.2);
      p.rect(-46, -48, 92, 30, '#fbfaf5', 0.6, 0.2);
      p.text('CARP 159 CZK/kg', 0, -33, 11, RED);
    },
  },
  snehulak: {
    w: 110, h: 150, layer: 'road', below: 4, lift: 5, joke: 'snehulak',
    draw: (p) => {
      p.line([[-20, -90], [-52, -112]], 2.6, WOOD2);
      p.line([[-44, -106], [-50, -120]], 1.8, WOOD2);
      p.line([[20, -90], [50, -104]], 2.6, WOOD2);
      p.circle(0, -34, 34, SNOW, 1.2);
      p.circle(0, -90, 25, SNOW, 1.2);
      p.circle(0, -128, 18, SNOW, 1.2);
      p.fill([[-15, -140], [15, -140], [12, -162], [-12, -162]], '#55595e', 0.8);
      p.rect(-19, -144, 38, 6, '#55595e', 0.6);
      p.line([[-12, -158], [-20, -164]], 2, '#55595e');
      p.fill([[2, -128], [24, -124], [2, -122]], '#ff8a2a', 0.4, 0);
      p.circle(-6, -134, 2.2, INK, 0, 0);
      p.circle(7, -134, 2.2, INK, 0, 0);
      for (const y of [-98, -84, -46, -28]) p.circle(0, y, 2.6, INK, 0, 0);
      p.strip([[-22, -110], [22, -110]], 8, RED, 0.6);
      p.strip([[12, -110], [18, -82]], 7, RED, 0.5, 5);
    },
  },
  stromSit: {
    w: 200, h: 70, layer: 'road', below: 4, lift: 4, joke: 'stromSit',
    draw: (p) => {
      p.rect(80, -24, 22, 12, WOOD2, 0.6);
      const body: Pt[] = [[-92, -18], [-40, -46], [40, -54], [84, -40], [84, -6], [40, 0], [-40, 0]];
      p.fill(body, GREEN2, 1.1, 1.4);
      for (let x = -80; x < 84; x += 14) p.line([[x, -2], [x + 26, -50 + Math.abs(x) * 0.12]], 1, '#f4f4f0', 0.85);
      for (let x = -70; x < 96; x += 14) p.line([[x, -50 + Math.abs(x) * 0.1], [x - 26, -2]], 1, '#f4f4f0', 0.85);
      p.snow([[-60, -34], [40, -52]], 3, false);
    },
  },
  darky: {
    w: 120, h: 110, layer: 'road', below: 4, lift: 5,
    draw: (p) => {
      const box = (x: number, y: number, w: number, h: number, c: string, rib: string) => {
        p.rect(x - w / 2, y - h, w, h, c, 1);
        p.rect(x - 3, y - h, 6, h, rib, 0.2, 0.2);
        p.rect(x - w / 2, y - h / 2 - 3, w, 6, rib, 0.2, 0.2);
        p.fill([[x, y - h], [x - 14, y - h - 10], [x - 12, y - h + 2]], rib, 0.4);
        p.fill([[x, y - h], [x + 14, y - h - 10], [x + 12, y - h + 2]], rib, 0.4);
      };
      box(-28, 0, 50, 46, RED, GOLD);
      box(26, 0, 50, 54, '#3d7fd0', SNOW);
      box(-2, -48, 42, 40, GREEN2, RED2);
    },
  },
  santaLezi: {
    w: 190, h: 80, layer: 'road', below: 4, lift: 4, joke: 'santaLezi',
    draw: (p) => {
      p.ellipse(0, -28, 56, 28, RED, 1.2);
      p.rect(-56, -20, 112, 8, '#2a2a2a', 0.4);
      p.rect(-8, -22, 16, 12, GOLD, 0.3);
      p.strip([[50, -30], [80, -52]], 14, RED, 0.8);
      p.strip([[48, -16], [84, -26]], 14, RED, 0.8);
      p.rect(78, -64, 18, 16, '#2a2a2a', 0.6);
      p.rect(82, -36, 18, 16, '#2a2a2a', 0.6);
      p.circle(-66, -30, 18, SKIN, 0.9);
      p.fill([[-60, -18], [-86, -14], [-92, -30], [-78, -24], [-62, -24]], SNOW, 0.6, 1);
      p.fill([[-60, -44], [-90, -50], [-104, -36], [-96, -32], [-82, -42], [-62, -38]], RED, 0.7);
      p.circle(-103, -33, 6, SNOW, 0.5);
      p.circle(-68, -34, 1.8, INK, 0, 0);
      p.line([[-74, -40], [-64, -38]], 1.2, INK);
      p.line([[-22, -4], [10, -40]], 2.4, WOOD2);
      p.line([[-8, -4], [24, -40]], 2.4, WOOD2);
      for (let i = 1; i < 4; i++) p.line([[-22 + i * 8, -4 - i * 9], [-8 + i * 8, -4 - i * 9]], 1.8, WOOD2);
    },
  },
  sanky: {
    w: 130, h: 110, layer: 'road', below: 4, lift: 5, joke: 'sanky',
    draw: (p) => {
      p.strip([[-56, -4], [40, -4], ...quad([40, -4], [60, -4], [60, -22], 4)], 4, '#555a60', 0.6);
      p.rect(-44, -22, 6, 18, WOOD2, 0.3);
      p.rect(24, -22, 6, 18, WOOD2, 0.3);
      p.rect(-52, -30, 96, 10, WOOD, 0.9);
      p.strip([[-20, -30], [-8, -62], [6, -60]], 18, '#d23a44', 0.8);
      p.strip([[0, -40], [26, -36], [36, -30]], 12, '#2c3e66', 0.7);
      p.ellipse(-12, -64, 16, 22, '#d23a44', 1);
      p.circle(-10, -96, 13, SKIN, 0.8);
      p.fill(ellipsePts(-10, -101, 14, 11, 16, Math.PI, TAU), '#2f7a4c', 0.6);
      p.circle(-10, -114, 5, SNOW, 0.5);
      p.circle(-5, -97, 1.6, INK, 0, 0);
      p.strip([[-22, -84], [2, -84]], 6, GOLD, 0.4);
      p.strip([[-20, -84], [-44, -78], [-52, -86]], 5, GOLD, 0.4, 3);
      p.strip([[0, -72], [16, -56]], 7, '#d23a44', 0.5);
    },
  },
  bota: {
    w: 70, h: 50, layer: 'road', lift: 4, joke: 'bota', pad: 30,
    draw: (p) => {
      p.fill([[-28, 10], [24, 10], ...quad([24, 10], [34, 8], [30, -2], 4), [6, -8], [0, -26], [-24, -26], [-28, -4]], '#7a4a2c', 1.1, 0.5);
      p.rect(-26, 6, 56, 6, '#3a2418', 0.4);
      p.rect(-25, -28, 26, 7, '#e6dccb', 0.5, 0.6);
      for (let i = 0; i < 3; i++) p.line([[-2 + i * 6, -12 + i * 2], [6 + i * 6, -8 + i * 2]], 1.4, '#e6dccb');
    },
  } as Kind,

  // ================================================================ things to collect
  rohlicek: {
    w: 46, h: 40, layer: 'road', lift: 2.5,
    draw: (p) => {
      const outer = ellipsePts(0, -12, 21, 21, 18, Math.PI * 0.15, Math.PI * 0.85).map(([x, y]) => [x, y - 6] as Pt);
      const inner = ellipsePts(0, -18, 14, 12, 14, Math.PI * 0.8, Math.PI * 0.2 - 0.001).reverse();
      p.fill([...outer.reverse(), ...inner.reverse()], '#efd498', 1, 0.3);
      for (let i = 0; i < 9; i++) p.circle(-14 + p.R() * 28, -6 - p.R() * 10 + Math.abs(i - 4) * -0.5, 1.1, '#ffffff', 0, 0);
    },
  },
  linecke: {
    w: 44, h: 44, layer: 'road', lift: 2.5,
    draw: (p) => {
      const flower: Pt[] = [];
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * TAU, r = 19 + 2.2 * Math.cos(a * 8);
        flower.push([Math.cos(a) * r, -22 + Math.sin(a) * r]);
      }
      p.fill(flower, '#e9c27c', 1, 0.2);
      const heart: Pt[] = [];
      for (let i = 0; i < 30; i++) {
        const t = (i / 30) * TAU;
        heart.push([0.45 * 16 * Math.sin(t) ** 3, -22 - 0.45 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
      }
      p.fill(heart, '#c8283a', 0.3, 0);
      for (let i = 0; i < 10; i++) p.circle(-15 + p.R() * 30, -36 + p.R() * 28, 0.9, '#ffffff', 0, 0);
    },
  },
  pernicek: {
    w: 48, h: 48, layer: 'road', lift: 2.5,
    draw: (p) => {
      const s = starPts(0, -24, 22, 11);
      p.fill(s, '#a8622f', 1, 0.3);
      p.line([...starPts(0, -24, 17, 8.5), starPts(0, -24, 17, 8.5)[0] as Pt], 1.6, '#ffffff');
      p.circle(0, -24, 2.4, '#ffffff', 0, 0);
    },
  },
  vosi: {
    w: 40, h: 44, layer: 'road', lift: 2.5,
    draw: (p) => {
      p.fill([[-15, -4], [15, -4], ...quad([15, -4], [14, -34], [0, -40], 6), ...quad([0, -40], [-14, -34], [-15, -4], 6)], '#8d5a2b', 1, 0.3);
      for (const y of [-12, -20, -28]) p.line([[-14 + (y + 4) * -0.08, y], [14 - (y + 4) * -0.08, y]], 1.3, '#6a4220');
      p.ellipse(0, -4, 15, 4, '#f4ecd8', 0.3, 0.2);
    },
  },
  orisek: {
    w: 36, h: 40, layer: 'road', lift: 2.5,
    draw: (p) => {
      p.fill([...quad([-13, -14], [-14, 2], [0, 2], 6), ...quad([0, 2], [14, 2], [13, -14], 6), ...quad([13, -14], [8, -34], [0, -36], 6), ...quad([0, -36], [-8, -34], [-13, -14], 6)], '#9a5f2e', 1, 0.2);
      p.fill([[-14, -14], [14, -14], [11, -20], [-11, -20]], '#d9b07a', 0.3, 0.3);
      p.line([[-4, -30], [-6, -6]], 1, '#7a4620', 0.6);
    },
  },
  prasatko: {
    w: 84, h: 70, layer: 'road', lift: 3,
    draw: (p) => {
      const G = '#f2c33c', G2 = '#d99a1c';
      for (const x of [-20, -6, 10, 22]) p.rect(x - 4, -18, 8, 16, G2, 0.5);
      p.ellipse(0, -34, 32, 21, G, 1);
      p.line([...quad([-31, -36], [-44, -46], [-38, -54], 6), ...quad([-38, -54], [-32, -58], [-36, -46], 4)], 2.4, G2);
      p.circle(28, -40, 14, G, 0.9);
      p.fill([[18, -50], [22, -66], [30, -52]], G2, 0.5);
      p.ellipse(41, -38, 6, 7, '#f7d878', 0.5);
      p.circle(40, -40, 1.4, G2, 0, 0);
      p.circle(42, -36, 1.4, G2, 0, 0);
      p.circle(30, -44, 2, INK, 0, 0);
      p.fill([[-14, -48], [6, -50], [-4, -44]], '#fff2b0', 0, 0.2);
      for (const [x, y, r] of [[-34, -64, 6], [40, -62, 5], [0, -66, 4]] as const) p.fill(starPts(x, y, r, r * 0.4, 4), '#fff6c8', 0.2, 0);
    },
  },
};

function i2c(wi: number, dx: number) {
  return wi === 0 && dx === -8 ? '#f2ecdc' : ['#7a2a8a', '#7a2a8a', '#e88ab0'][(wi * 2 + (dx > 0 ? 1 : 0)) % 3] as string;
}

// ------------------------------------------------------------------ paneláky
function panelak(p: Pen, v: number) {
  const body = ['#e6dcc8', '#dcd6cc', '#e8d4b6'][v] as string;
  const acc = ['#e08a3c', '#6f9cc0', '#7fae6a'][v] as string;
  p.rect(-125, -340, 250, 352, body, 1.4);
  for (let i = 1; i < 10; i++) p.line([[-125, -340 + i * 32 + 4], [125, -340 + i * 32 + 4]], 1, mixHex(body, '#000000', 0.12), 0.6);
  p.rect(-129, -347, 258, 9, mixHex(body, '#000000', 0.25), 0.8);
  p.snow([[-129, -347], [129, -347]], 6);
  const cols = [-110, -74, -38, 2, 38, 74];
  for (let f = 0; f < 10; f++) {
    const y = -330 + f * 32;
    cols.forEach((x, c) => {
      const tv = p.R() < 0.12;
      p.win(x, y, 26, 18, p.R() < 0.55, tv ? '#9fc8ff' : p.R() < 0.15 ? '#ffb27a' : WARM);
      if (v === 1 && p.R() < 0.12 && c !== 1 && c !== 4) p.glowShape(starPts(x + 13, y + 9, 7, 3, 7), '#fff2c0', '#f4ecd8', 0.2);
    });
    if (f < 9) for (const bx of [cols[1] as number, cols[4] as number]) {
      p.rect(bx - 6, y + 20, 38, 11, acc, 0.9);
      p.snow([[bx - 6, y + 20], [bx + 32, y + 20]], 2.5, false);
    }
  }
  p.rect(-24, -36, 48, 48, mixHex(body, '#000000', 0.18), 0.8);
  p.glowShape(rectPts(-14, -30, 28, 42), WARM, '#4a4f5c');
  p.rect(-30, -42, 60, 7, '#6b6f78', 0.8);
  p.snow([[-30, -42], [30, -42]], 4);
  if (v === 0) {
    // the inflatable Santa, forever climbing to the sixth floor
    const lx = 86, top = -330 + 4 * 32 + 22;
    p.line([[lx - 8, 4], [lx - 8, top]], 1.6, '#e8e0cc');
    p.line([[lx + 8, 4], [lx + 8, top]], 1.6, '#e8e0cc');
    for (let y = -10; y > top; y -= 14) p.line([[lx - 8, y], [lx + 8, y]], 1.4, '#e8e0cc');
    const sy = -108;
    p.ellipse(lx + 2, sy, 15, 20, RED, 1);
    p.rect(lx - 14, sy - 2, 32, 5, '#2a2a2a', 0.3);
    p.fill([[lx - 16, sy - 14], [lx - 30, sy - 22], [lx - 26, sy + 6], [lx - 12, sy + 4]], '#7a5a3a', 0.8);
    p.strip([[lx - 6, sy - 12], [lx - 8, sy - 32]], 6, RED, 0.5);
    p.strip([[lx + 10, sy - 12], [lx + 8, sy - 30]], 6, RED, 0.5);
    p.circle(lx - 8, sy - 33, 3.5, SNOW, 0.3);
    p.circle(lx + 8, sy - 31, 3.5, SNOW, 0.3);
    p.strip([[lx - 4, sy + 16], [lx - 8, sy + 34]], 7, RED, 0.5);
    p.strip([[lx + 8, sy + 16], [lx + 8, sy + 32]], 7, RED, 0.5);
    p.rect(lx - 13, sy + 32, 10, 6, '#2a2a2a', 0.3);
    p.rect(lx + 3, sy + 30, 10, 6, '#2a2a2a', 0.3);
    p.circle(lx + 2, sy - 26, 9, SKIN, 0.7);
    p.fill([[lx - 7, sy - 22], [lx + 11, sy - 22], [lx + 2, sy - 8]], SNOW, 0.5, 0.6);
    santaHat(p, lx + 2, sy - 32, 18, -1);
  } else if (v === 1) {
    // a reindeer of lights on a balcony
    const bx = (cols[1] as number) + 13, by = -330 + 6 * 32 + 20;
    const deer: Pt[] = [[bx - 12, by], [bx - 10, by - 10], [bx + 6, by - 12], [bx + 10, by - 20], [bx + 14, by - 18], [bx + 12, by - 10], [bx + 10, by]];
    p.lights_(deer, 4.5, ['#dff3ff'], 1.5);
    p.lights_([[bx + 11, by - 20], [bx + 8, by - 28], [bx + 14, by - 30]], 4, ['#dff3ff'], 1.4);
  } else {
    // lights draped from balcony to balcony, and a satellite dish in a Santa hat
    const pts: Pt[] = [];
    for (let f = 0; f < 9; f++) pts.push([f % 2 ? (cols[4] as number) + 13 : (cols[1] as number) + 13, -330 + f * 32 + 26]);
    for (let i = 0; i < pts.length - 1; i++) p.lights_(sag(pts[i] as Pt, pts[i + 1] as Pt, 8, 10), 11);
    p.fill(ellipsePts(-84, -264, 11, 14, 16, -Math.PI / 2, Math.PI / 2), '#d8d8d4', 0.6);
    p.line([[-84, -264], [-72, -262]], 1.2, '#888');
    santaHat(p, -84, -278, 16, 1);
  }
}

// ------------------------------------------------------------------ market stalls
function stanky(p: Pen, names: string[]) {
  names.forEach((name, i) => {
    const x = -128 + i * 128, roof = i % 2 ? GREEN : RED;
    p.rect(x - 50, -124, 100, 70, '#5e3a22', 0.8);
    p.glowShape(rectPts(x - 44, -116, 88, 54), '#ffc870', '#6e4a2e', 0);
    p.rect(x - 54, -60, 108, 72, WOOD, 1.1);
    for (let k = -42; k < 54; k += 16) p.line([[x + k, -60], [x + k, 12]], 1.2, WOOD2, 0.6);
    p.fill([[x - 64, -120], [x, -162], [x + 64, -120]], roof, 1.2);
    p.snow([[x - 64, -120], [x, -162]], 5, false);
    p.snow([[x, -162], [x + 64, -120]], 5, false);
    p.lights_([[x - 64, -118], [x, -158], [x + 64, -118]], 11);
    p.rect(x - 40, -112, 80, 22, CREAM, 0.7, 0.3);
    p.neon(name, x, -100, name.length > 9 ? 11.5 : name.length > 6 ? 14 : 16, '#ff7a52');
    // things on the counter
    if (name === 'CARP') {
      p.fill([[x - 30, -60], [x + 30, -60], [x + 34, -82], [x - 34, -82]], '#3c7db5', 0.6);
      p.fill([[x - 10, -82], [x - 4, -94], [x + 2, -82]], '#6a5a2a', 0.3);
      p.fill([[x + 12, -82], [x + 18, -92], [x + 22, -82]], '#6a5a2a', 0.3);
    } else if (name === 'MULLED WINE' || name === 'PUNCH') {
      for (let k = -2; k <= 2; k++) {
        p.rect(x + k * 16 - 6, -76, 12, 16, '#f2f0ea', 0.5);
        p.line([[x + k * 16 + 6, -72], [x + k * 16 + 10, -70], [x + k * 16 + 6, -64]], 1.3, '#f2f0ea');
      }
    } else if (name === 'TRDELNÍK') {
      for (let k = -1; k <= 1; k++) {
        p.rect(x + k * 26 - 6, -90, 12, 30, '#d39a52', 0.6);
        for (let s = 0; s < 4; s++) p.line([[x + k * 26 - 6, -86 + s * 7], [x + k * 26 + 6, -82 + s * 7]], 1, '#a86a2a');
      }
    } else {
      for (let k = -2; k <= 2; k++) {
        const hx = x + k * 18, hy = -72;
        const heart: Pt[] = [];
        for (let s = 0; s < 20; s++) {
          const t = (s / 20) * TAU;
          heart.push([hx + 0.42 * 16 * Math.sin(t) ** 3 * 0.8, hy - 0.42 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.8]);
        }
        p.fill(heart, '#a5602e', 0.5, 0);
        p.line([...heart, heart[0] as Pt].map(([a, b]) => [hx + (a - hx) * 0.7, hy + (b - hy) * 0.7] as Pt), 1, '#ffffff');
      }
    }
  });
}

export { RED, GOLD, GREEN, SNOW, CREAM, INK, BULBS };
