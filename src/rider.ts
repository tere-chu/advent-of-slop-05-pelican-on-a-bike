// Karel, a Christmas carp, on a candy-cane bike. He sits on his tail like a person sits on a bottom, holds the
// handlebar with his pectoral fins and pedals with his pelvic fins (in striped stockings, it is Christmas).
// His head is in a fishbowl full of water, sealed at the neck with a scarf, and on the bowl sits a Santa hat.
// Drawn fresh every frame onto its own small canvas; the paper "boils" a little, like stop motion.

import { Pen, TAU, canvas, ctx2d, ellipsePts, mixHex, mulberry, quad, ribbon, rough, type Pt } from './paper';

export interface Pose {
  t: number;
  /** wheel turn in radians */
  wheel: number;
  /** whole bike tilt (radians, nose up negative) */
  tilt: number;
  golden: number;
  /** 0..1 how much it is night */
  night: number;
  /** 0 idle, 1 full speed: how hard the scarf flies */
  wind: number;
  mood: 'ok' | 'glad' | 'ouch';
  /** the carp has left the bike (the finale): offset of the carp from the bike, and its spin */
  free?: { dx: number; dy: number; rot: number };
  /** draw only the bike (the carp is drawn elsewhere) or only the carp */
  part?: 'all' | 'bike' | 'carp';
}

// geometry of the bike, units, origin on the ground under the middle of the bike
export const BIKE = {
  R: [-55, -36] as Pt, F: [58, -36] as Pt, r: 36, C: [0, -34] as Pt, crank: 15,
  S: [-14, -94] as Pt, Ht: [44, -98] as Pt, Hb: [48, -80] as Pt, stem: [50, -120] as Pt, grip: [40, -122] as Pt,
};
// the carp's body: centre, angle (leaning forward like a cyclist), half length
const BODY = { c: [11, -147] as Pt, a: (-55 * Math.PI) / 180, L: 52 };
const local = (x: number, y: number): Pt => {
  const ca = Math.cos(BODY.a), sa = Math.sin(BODY.a);
  return [BODY.c[0] + x * ca - y * sa, BODY.c[1] + x * sa + y * ca];
};
/** where the pelvic fin (the leg) grows out of the belly: well inside the body, not on its edge */
const HIP = () => local(-24, 13);
/** the broad root of the pelvic fin, glued flat on the belly so the leg does not hang on a thin joint */
function finRoot(p: Pen, col: string, lift: number) {
  const pts: Pt[] = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    pts.push(local(-22 + Math.cos(a) * 15, 16 + Math.sin(a) * 9));
  }
  p.fill(pts, col, lift * 0.5, 0.4);
}

/** the box the rider is drawn in (units) */
export const RIDER_BOX = { x0: -130, x1: 140, y0: -275, y1: 20 };

const CARP_BACK = '#7f6a2c', CARP = '#b8913c', BELLY = '#ecd38f', FIN = '#c8562c', FIN2 = '#a8441f';
const FRAME = '#c8232f', FRAME2 = '#f6f0e6', INK = '#2a211c';

const cvs: (HTMLCanvasElement | null)[] = [null, null];
const cvK = [0, 0];

function riderCanvas(k: number, slot: number): HTMLCanvasElement {
  const w = (RIDER_BOX.x1 - RIDER_BOX.x0) * k, h = (RIDER_BOX.y1 - RIDER_BOX.y0) * k;
  let c = cvs[slot];
  if (!c || cvK[slot] !== k) {
    c = canvas(w, h);
    cvs[slot] = c;
    cvK[slot] = k;
  }
  return c;
}

/** slot: two canvases, so the bike and the flying carp can be drawn apart in the finale */
export function drawRider(k: number, pose: Pose, lowFx: boolean, slot = 0): HTMLCanvasElement {
  const c = riderCanvas(k, slot), g = ctx2d(c);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  g.setTransform(k, 0, 0, k, -RIDER_BOX.x0 * k, -RIDER_BOX.y0 * k);
  // the paper boils: three cuts of every piece, swapped about eight times a second
  const p = new Pen(g, mulberry(1000 + (Math.floor(pose.t * 8) % 3) * 17), k);
  const lift = lowFx ? 0 : 0.6;
  g.save();
  const piv: Pt = [0, -60];
  g.translate(piv[0], piv[1]);
  g.rotate(pose.tilt);
  g.translate(-piv[0], -piv[1]);
  const part = pose.part ?? 'all';
  const crank = pose.wheel * 0.62;
  const pedal = (side: number): Pt => [BIKE.C[0] + Math.cos(crank + side * Math.PI) * BIKE.crank, BIKE.C[1] + Math.sin(crank + side * Math.PI) * BIKE.crank];

  if (part !== 'carp') {
    if (!pose.free) leg(p, pedal(1), true, lift);
    wheel(p, BIKE.R, pose.wheel, lift);
    wheel(p, BIKE.F, pose.wheel, lift);
    // far crank
    p.line([BIKE.C, pedal(1)], 3, '#55504a');
    frame(p, lift);
    // saddle
    p.fill([[-36, -104], [-4, -103], [0, -99], [-30, -97]], '#3a2a22', lift, 0.3);
    p.line([[-16, -98], [BIKE.S[0], BIKE.S[1]]], 3, '#888');
    basket(p, lift);
    // handlebar
    p.strip([BIKE.Ht, BIKE.stem], 4, '#9aa0a6', lift);
    p.strip([BIKE.stem, [BIKE.grip[0] + 2, BIKE.grip[1] - 1]], 4, '#9aa0a6', lift);
    p.fill(ribbon([[BIKE.grip[0] + 6, BIKE.grip[1] - 1], [BIKE.grip[0] - 4, BIKE.grip[1] - 1]], 6), '#2a2a2a', lift, 0.2);
    p.circle(47, -127, 4, '#e2ab2f', lift * 0.6, 0.2);
    // tinsel streaming from the grip
    for (let i = 0; i < 3; i++) {
      const path: Pt[] = [];
      for (let s = 0; s <= 6; s++) path.push([BIKE.grip[0] - 4 - s * 5, BIKE.grip[1] + s * 1.2 + Math.sin(pose.t * 14 + s + i * 2) * (1.5 + s * 0.4) * (0.4 + pose.wind)]);
      p.line(path, 1.2, ['#e2ab2f', '#d8434a', '#5cc06a'][i] as string);
    }
  }
  if (part !== 'bike') {
    g.save();
    if (pose.free) {
      const cc = BODY.c;
      g.translate(pose.free.dx + cc[0], pose.free.dy + cc[1]);
      g.rotate(pose.free.rot);
      g.translate(-cc[0], -cc[1]);
    }
    carp(p, pose, lift);
    if (!pose.free) {
      leg(p, pedal(0), false, lift);
      // near crank and pedal under the foot
    }
    g.restore();
    if (!pose.free) p.line([BIKE.C, pedal(0)], 3.2, '#77706a');
    if (!pose.free) foot(p, pedal(0), false, lift);
  }
  g.restore();

  // night and gold
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (pose.night > 0.01) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(24,32,78,${0.42 * pose.night})`;
    g.fillRect(0, 0, c.width, c.height);
  }
  if (pose.golden > 0.01) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(255,200,60,${0.5 * pose.golden})`;
    g.fillRect(0, 0, c.width, c.height);
  }
  g.globalCompositeOperation = 'source-over';
  return c;
}

function wheel(p: Pen, c: Pt, a: number, lift: number) {
  const g = p.g;
  const ring = ellipsePts(c[0], c[1], BIKE.r, BIKE.r, 40);
  p.strip([...ring, ring[0] as Pt, ring[1] as Pt], 6, '#2a2624', lift);
  const rim = ellipsePts(c[0], c[1], BIKE.r - 4, BIKE.r - 4, 36);
  p.line([...rim, rim[0] as Pt], 1.6, '#b9bec4');
  g.save();
  g.strokeStyle = '#c9ced4';
  g.lineWidth = 0.8;
  for (let i = 0; i < 12; i++) {
    const s = a + (i * TAU) / 12;
    g.beginPath();
    g.moveTo(c[0] + Math.cos(s) * 3, c[1] + Math.sin(s) * 3);
    g.lineTo(c[0] + Math.cos(s + 0.25) * (BIKE.r - 4), c[1] + Math.sin(s + 0.25) * (BIKE.r - 4));
    g.stroke();
  }
  g.restore();
  // a red bead on the spokes, so the turning can be seen
  p.circle(c[0] + Math.cos(a) * 20, c[1] + Math.sin(a) * 20, 2.6, '#e2ab2f', 0, 0);
  p.circle(c[0], c[1], 4, '#8a8f95', 0, 0);
}

/** one frame tube, red and white like a candy cane */
function tube(p: Pen, a: Pt, b: Pt, w: number, lift: number) {
  const g = p.g;
  const pts = ribbon([a, b], w);
  p.fill(pts, FRAME, lift, 0);
  g.save();
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.clip();
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  g.strokeStyle = FRAME2;
  g.lineWidth = 2.4;
  for (let s = 0; s < len; s += 8) {
    const x = a[0] + ux * s, y = a[1] + uy * s;
    g.beginPath();
    g.moveTo(x - uy * w + ux * 3, y + ux * w + uy * 3);
    g.lineTo(x + uy * w - ux * 3, y - ux * w - uy * 3);
    g.stroke();
  }
  g.restore();
}

function frame(p: Pen, lift: number) {
  const { R, C, S, Ht, Hb, F } = BIKE;
  tube(p, C, R, 4.5, lift);
  tube(p, S, R, 4, lift);
  tube(p, C, [S[0], S[1] + 2], 5.5, lift);
  tube(p, C, Hb, 6, lift);
  tube(p, [S[0] + 1, S[1] + 4], [Ht[0] - 1, Ht[1] + 4], 5, lift);
  tube(p, Ht, Hb, 7, lift);
  tube(p, Hb, F, 4.5, lift);
  p.circle(C[0], C[1], 9, '#8a8f95', lift * 0.6, 0.2);
  p.circle(C[0], C[1], 4, '#5a5f65', 0, 0);
}

function basket(p: Pen, lift: number) {
  // a gift poking out, a tiny tree, a bow
  p.rect(60, -126, 18, 22, '#3d7fd0', lift);
  p.rect(67, -126, 4, 22, '#f6ecd6', 0, 0);
  p.fill([[69, -126], [61, -133], [63, -124]], '#f6ecd6', 0, 0.2);
  p.fill([[69, -126], [77, -133], [75, -124]], '#f6ecd6', 0, 0.2);
  p.fill([[80, -104], [94, -104], [87, -134]], '#2f7a4c', lift, 0.4);
  p.circle(87, -136, 2.6, '#e2ab2f', 0, 0);
  p.circle(84, -116, 1.8, '#d8434a', 0, 0);
  p.circle(90, -110, 1.8, '#e2ab2f', 0, 0);
  // wicker basket
  p.fill([[55, -108], [98, -108], [94, -84], [59, -84]], '#b98a4e', lift, 0.3);
  const g = p.g;
  g.save();
  g.strokeStyle = '#8e6430';
  g.lineWidth = 1;
  for (let y = -104; y < -84; y += 5) {
    g.beginPath();
    g.moveTo(56, y);
    g.lineTo(97, y);
    g.stroke();
  }
  g.restore();
  p.strip([[54, -109], [99, -109]], 3, '#8e6430', 0.2);
  p.line([[48, -92], [57, -96]], 2.4, '#8a8f95');
  p.line([[74, -84], [BIKE.F[0] + 1, BIKE.F[1]]], 1.6, '#8a8f95');
  // headlamp
  p.circle(100, -97, 4.5, '#f2f0e6', lift * 0.5, 0.2);
}

function leg(p: Pen, ped: Pt, far: boolean, lift: number) {
  const hip = HIP();
  const a = 52, b = 52;
  let dx = ped[0] - hip[0], dy = ped[1] - hip[1];
  let d = Math.hypot(dx, dy);
  if (d > a + b - 0.5) {
    const s = (a + b - 0.5) / d;
    dx *= s;
    dy *= s;
    d = a + b - 0.5;
  }
  const base = Math.atan2(dy, dx), beta = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const k1: Pt = [hip[0] + Math.cos(base - beta) * a, hip[1] + Math.sin(base - beta) * a];
  const k2: Pt = [hip[0] + Math.cos(base + beta) * a, hip[1] + Math.sin(base + beta) * a];
  const knee = k1[0] > k2[0] ? k1 : k2;
  const foot: Pt = [hip[0] + dx, hip[1] + dy];
  const col = far ? mixHex(FIN, '#1a0e08', 0.3) : FIN, stripe = far ? '#cfc6b8' : '#f8f2e8';
  stocking(p, hip, knee, 15, 9, col, stripe, lift);
  stocking(p, knee, foot, 8.5, 7, col, stripe, lift);
  p.circle(knee[0], knee[1], 4.6, col, 0, 0);
  if (far) foot_(p, foot, true, lift);
  else finRoot(p, FIN, lift);
}
function foot(p: Pen, ped: Pt, far: boolean, lift: number) {
  const hip = HIP();
  const a = 52, b = 52;
  let dx = ped[0] - hip[0], dy = ped[1] - hip[1];
  const d = Math.hypot(dx, dy);
  if (d > a + b - 0.5) {
    dx *= (a + b - 0.5) / d;
    dy *= (a + b - 0.5) / d;
  }
  foot_(p, [hip[0] + dx, hip[1] + dy], far, lift);
}
function foot_(p: Pen, f: Pt, far: boolean, lift: number) {
  p.rect(f[0] - 7, f[1] - 1.5, 14, 4, '#55504a', 0, 0);
  const col = far ? mixHex(FIN2, '#1a0e08', 0.3) : FIN2;
  p.fill([[f[0] - 6, f[1] - 4], [f[0] + 14, f[1] - 9], [f[0] + 17, f[1] - 2], [f[0] + 13, f[1] + 1], [f[0] - 4, f[1] + 1]], col, lift * 0.6, 0.3);
}
function stocking(p: Pen, a: Pt, b: Pt, w0: number, w1: number, col: string, stripe: string, lift: number) {
  p.fill(ribbon([a, b], w0, w1), col, lift, 0.2);
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  for (let s = 8; s < len - 4; s += 11) {
    const t = s / len, w = (w0 + (w1 - w0) * t) / 2 - 0.4;
    const x = a[0] + dx * t, y = a[1] + dy * t;
    p.fill(ribbon([[x - nx * w, y - ny * w], [x + nx * w, y + ny * w]], 3.6), stripe, 0, 0);
  }
}

function carp(p: Pen, pose: Pose, lift: number) {
  const g = p.g, t = pose.t;
  // tail: from the tail base on the saddle, back over the rear wheel, and the fin waving
  const tb = local(-50, 0);
  const tailEnd: Pt = [tb[0] - 30, tb[1] - 6];
  const wag = Math.sin(t * (6 + pose.wind * 6)) * (0.18 + pose.wind * 0.1);
  p.fill(ribbon([[tb[0] + 6, tb[1] - 4], [tb[0] - 12, tb[1] - 4], tailEnd], 22, 12), CARP, lift, 0.3);
  g.save();
  g.translate(tailEnd[0], tailEnd[1]);
  g.rotate(wag);
  p.fill([[2, -4], [-24, -24], [-30, -20], [-18, -2], [-30, 14], [-24, 18], [2, 4]], FIN, lift, 0.4);
  for (let i = -2; i <= 2; i++) p.line([[0, 0], [-24, i * 8]], 0.8, FIN2);
  g.restore();

  // scarf tails, behind the body
  const nb = local(6, -26);
  for (let i = 0; i < 2; i++) {
    const path: Pt[] = [];
    for (let s = 0; s <= 8; s++) {
      const fl = Math.sin(t * (9 + i) + s * 0.9 + i) * (1 + s * 0.9) * (0.35 + pose.wind);
      path.push([nb[0] - s * (6 + pose.wind * 3), nb[1] + 4 + i * 7 + s * (1.4 - pose.wind) + fl]);
    }
    scarfStrip(p, path, 9 - i, lift);
  }

  g.save();
  g.translate(BODY.c[0], BODY.c[1]);
  g.rotate(BODY.a);
  // dorsal fin
  p.fill([[-28, -22], [-18, -44], [6, -40], [18, -27]], FIN, lift, 0.4);
  for (let x = -20; x < 14; x += 7) p.line([[x, -25], [x + 4, -40]], 0.8, FIN2);
  // body
  const L = BODY.L;
  const outline: Pt[] = [...quad([-L, -9], [-8, -40], [L, -5], 18), ...quad([L, 6], [0, 40], [-L, 9], 18)];
  p.fill(outline, CARP, lift, 0.4);
  g.save();
  g.beginPath();
  outline.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.clip();
  p.fill([...quad([-L - 4, -30], [-6, -50], [L + 4, -30], 10), [L + 4, -12], ...quad([L, -10], [-4, -26], [-L - 4, -6], 10)], CARP_BACK, 0, 0);
  p.fill([...quad([-L - 4, 8], [0, 18], [L + 4, 4], 10), [L + 4, 40], [-L - 4, 40]], BELLY, 0, 0);
  // scales
  g.strokeStyle = 'rgba(70,45,15,0.22)';
  g.lineWidth = 1;
  for (let row = -3; row <= 3; row++)
    for (let x = -44 + (row % 2) * 4.5; x < 24; x += 9) {
      g.beginPath();
      g.arc(x, row * 7.5, 5, Math.PI * 0.5, Math.PI * 1.5);
      g.stroke();
    }
  g.restore();
  p.line([[-46, 1], [30, -1]], 1, 'rgba(60,40,10,0.45)');
  g.restore();

  // pectoral fin: the arm, reaching for the grip
  const sh = local(20, 22);
  const grip: Pt = [BIKE.grip[0] - 1, BIKE.grip[1] - 2];
  if (!pose.free) {
    p.fill([[sh[0] - 6, sh[1] - 5], [sh[0] + 6, sh[1] + 4], [grip[0] + 6, grip[1] + 3], [grip[0] + 3, grip[1] - 5]], FIN, lift, 0.3);
    p.fill([[grip[0] - 2, grip[1] - 6], [grip[0] + 9, grip[1] - 6], [grip[0] + 8, grip[1] + 5], [grip[0] - 1, grip[1] + 4]], FIN2, lift * 0.5, 0.3);
  } else {
    const flap = Math.sin(t * 20) * 0.5;
    p.fill([[sh[0] - 6, sh[1] - 5], [sh[0] + 6, sh[1] + 4], [sh[0] + 14, sh[1] + 20 + flap * 8], [sh[0] + 2, sh[1] + 18]], FIN, lift, 0.3);
  }

  // head: eye, mouth, barbels (inside the bowl)
  const eye = local(34, -9), mouth = local(51, 2);
  p.circle(eye[0], eye[1], 8, '#fbf8f0', 0.3, 0.2);
  const look = pose.mood === 'ouch' ? 0 : 1.6;
  if (pose.mood === 'ouch') {
    p.line([[eye[0] - 4, eye[1] - 4], [eye[0] + 4, eye[1] + 4]], 2, INK);
    p.line([[eye[0] + 4, eye[1] - 4], [eye[0] - 4, eye[1] + 4]], 2, INK);
  } else {
    p.circle(eye[0] + look, eye[1] - 0.5, 4, INK, 0, 0);
    p.circle(eye[0] + look + 1.4, eye[1] - 2, 1.4, '#ffffff', 0, 0);
    if (pose.mood === 'glad') p.line(quad([eye[0] - 7, eye[1] - 10], [eye[0], eye[1] - 14], [eye[0] + 7, eye[1] - 10], 6), 1.6, INK);
    else p.line([[eye[0] - 7, eye[1] - 11], [eye[0] + 6, eye[1] - 9]], 1.8, INK);
  }
  p.circle(mouth[0], mouth[1], 4.5, '#a8441f', 0.2, 0.2);
  p.circle(mouth[0] + 0.5, mouth[1] - 0.2, 2.2, '#5a1e0e', 0, 0);
  p.line(quad([mouth[0] - 2, mouth[1] + 4], [mouth[0] - 4, mouth[1] + 12], [mouth[0] - 9, mouth[1] + 14], 6), 1.2, '#7a5a22');
  p.line(quad([mouth[0] + 2, mouth[1] + 4], [mouth[0] + 3, mouth[1] + 11], [mouth[0] + 7, mouth[1] + 14], 6), 1.2, '#7a5a22');

  // the fishbowl, full of water
  const bc = local(32, 0), br = 31;
  g.save();
  g.fillStyle = 'rgba(150,210,235,0.32)';
  g.beginPath();
  g.arc(bc[0], bc[1], br, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(bc[0], bc[1], br, 0, TAU);
  g.clip();
  // bubbles
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.6 + i / 5) % 1;
    const bx = bc[0] + Math.sin(i * 2.3 + t * 2) * 10 + (i - 2) * 6, by = bc[1] + br - ph * br * 2;
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(bx, by, 1.5 + (i % 3), 0, TAU);
    g.stroke();
  }
  g.restore();
  g.save();
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = 2.6;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(bc[0], bc[1], br - 6, Math.PI * 1.15, Math.PI * 1.45);
  g.stroke();
  g.strokeStyle = 'rgba(80,140,170,0.6)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(bc[0], bc[1], br, 0, TAU);
  g.stroke();
  g.restore();

  // the scarf seals the bowl at the neck
  const n0 = local(4, -30), n1 = local(4, 30), n2 = local(12, 30), n3 = local(12, -30);
  p.fill([n0, n3, n2, n1], '#2f7a4c', lift, 0.3);
  const s0 = local(7, -30), s1 = local(7, 30);
  p.line([s0, s1], 2, '#f6ecd6');

  // Santa hat sitting on top of the bowl, leaning back in the wind; a thick fur band so it sits firmly
  const top: Pt = [bc[0], bc[1] - br + 5];
  g.save();
  g.translate(top[0], top[1]);
  g.rotate(-0.22 - pose.wind * 0.22);
  g.scale(1.12, 1.12);
  const flop = Math.sin(t * 7) * 3 * (0.3 + pose.wind);
  const w = pose.wind;
  p.fill([[-20, -2], [20, -2], [15, -16], [5, -28], [-8, -36 + flop * 0.4], [-22 - w * 6, -38 + flop], [-31 - w * 8, -30 + flop], [-21 - w * 3, -24 + flop * 0.5], [-16, -12]], '#c8232f', lift, 0.4);
  p.circle(-32 - w * 8, -29 + flop, 6.5, '#f8f6f0', lift * 0.6, 0.3);
  p.fill(rough([[-22, -8], [22, -8], [23, 6], [-23, 6]], p.R, 0.5, 4), '#f8f6f0', lift, 0);
  g.restore();
}

function scarfStrip(p: Pen, path: Pt[], w: number, lift: number) {
  p.fill(ribbon(path, w, w * 0.8), '#2f7a4c', lift, 0.3);
  const end = path[path.length - 1] as Pt, prev = path[path.length - 2] as Pt;
  const dx = end[0] - prev[0], dy = end[1] - prev[1], l = Math.hypot(dx, dy) || 1;
  for (let i = -1; i <= 1; i++) {
    const ox = (-dy / l) * i * 2.6, oy = (dx / l) * i * 2.6;
    p.line([[end[0] + ox, end[1] + oy], [end[0] + ox + (dx / l) * 6, end[1] + oy + (dy / l) * 6]], 1.4, '#f6ecd6');
  }
  // a white stripe across the scarf
  const mid = path[3] as Pt, mn = path[4] as Pt;
  const mdx = mn[0] - mid[0], mdy = mn[1] - mid[1], ml = Math.hypot(mdx, mdy) || 1;
  p.line([[mid[0] - (mdy / ml) * w * 0.45, mid[1] + (mdx / ml) * w * 0.45], [mid[0] + (mdy / ml) * w * 0.45, mid[1] - (mdx / ml) * w * 0.45]], 2.2, '#f6ecd6');
}

/** where the headlamp is, in bike units */
export const LAMP: Pt = [100, -97];
