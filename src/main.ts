// Carp on a Bike. Karel the Christmas carp rides through a cut-paper Ostrava to the river Odra,
// in the light of whatever time it is for the person watching.

import './style.css';
import { KINDS } from './scenery';
import { TAU, canvas, clamp, ctx2d, glow, lerp, makeSprite, mulberry, putSprite, rgba, type Sprite } from './paper';
import { CARP_BOXES, COLLECT_BOX, GOAL_M, GRAV, HIT, JUMP, JUMP2, LAMP_GAP, LAMP_HOOK, LAYERS, Layer, Road, UNITS_PER_METRE, layerOf, type Carp, type Obstacle } from './world';
import { LAMP, RIDER_BOX, drawRider, type Pose } from './rider';
import { dayPart, localHour, pragueTime, skyAt, type SkyState } from './sky';
import { boat, cloud, flake, moon, sun } from './extras';
import * as ui from './ui';
import { isJoke, joke, t, type JokeId } from './i18n';
import { music, setSound, sfx, soundOn, wake } from './audio';

const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug'), GOD = params.has('god'), AUTO = params.has('auto');
const HIDE = new Set((params.get('hide') ?? '').split(','));

// ------------------------------------------------------------------ canvas and units
const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Missing #app');
const cv = document.createElement('canvas');
cv.id = 'scene';
cv.setAttribute('aria-label', 'Karel the carp riding a bike through a paper Ostrava');
app.prepend(cv);
const g = cv.getContext('2d', { alpha: false }) ?? ctx2d(cv);

let dpr = 1, k = 1, K = 1, viewW = 1000, viewH = 1000, groundY = 850, spriteK = 0;
function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = window.innerWidth, ch = window.innerHeight;
  if (cw * ch * dpr * dpr > 4.6e6) dpr = Math.sqrt(4.6e6 / (cw * ch));
  cv.width = Math.round(cw * dpr);
  cv.height = Math.round(ch * dpr);
  k = Math.min(ch / 940, cw / (ch > cw ? 560 : 670));
  K = k * dpr;
  viewW = cw / k;
  viewH = ch / k;
  groundY = viewH - Math.min(140 + 0.4 * Math.max(0, viewH - 940), 420);
}
const carpOff = () => clamp(viewW * 0.2, 150, 380);

// ------------------------------------------------------------------ sprites
const sprites = new Map<string, Sprite>();
const PICKUPS = new Set(['rohlicek', 'linecke', 'pernicek', 'vosi', 'orisek', 'prasatko']);
const EXTRA: Record<string, { w: number; h: number; draw: (p: import('./paper').Pen) => void; tint: string; lift: number }> = {
  sun: { w: 130, h: 130, draw: sun, tint: '', lift: 3 },
  moon: { w: 90, h: 100, draw: moon, tint: '', lift: 3 },
  cloud0: { w: 240, h: 80, draw: cloud(0), tint: '#5e6894', lift: 3 },
  cloud1: { w: 240, h: 80, draw: cloud(1), tint: '#5e6894', lift: 3 },
  cloud2: { w: 240, h: 80, draw: cloud(2), tint: '#5e6894', lift: 3 },
  flake0: { w: 30, h: 30, draw: flake(0), tint: '#aab2dc', lift: 1.5 },
  flake1: { w: 30, h: 30, draw: flake(1), tint: '#aab2dc', lift: 1.5 },
  flake2: { w: 30, h: 30, draw: flake(2), tint: '#aab2dc', lift: 1.5 },
  boat: { w: 50, h: 50, draw: boat, tint: '#59628f', lift: 2 },
};
const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

function build(name: string) {
  const kd = KINDS[name];
  if (kd) {
    const L = layerOf(kd.layer);
    sprites.set(name, makeSprite(kd.w, kd.h, spriteK, seedOf(name), kd.draw, {
      haze: L.haze, tint: PICKUPS.has(name) ? '#b0b4dc' : L.tint, tile: kd.tile, below: kd.below, lift: kd.lift ?? (L.id === 'far' ? 3 : 5),
    }));
    return;
  }
  const e = EXTRA[name];
  if (e) sprites.set(name, makeSprite(e.w, e.h, spriteK, seedOf(name), e.draw, { tint: e.tint, lift: e.lift }));
}
const spr = (name: string): Sprite => {
  let s = sprites.get(name);
  if (!s) {
    build(name);
    s = sprites.get(name) as Sprite;
  }
  return s;
};
let building = false;
async function buildAll() {
  building = true;
  ui.loading(true);
  sprites.clear();
  spriteK = Math.min(K, 1.7);
  const names = [...Object.keys(KINDS), ...Object.keys(EXTRA)];
  let t0 = performance.now();
  for (const n of names) {
    build(n);
    if (performance.now() - t0 > 40) {
      await new Promise((r) => setTimeout(r, 0));
      t0 = performance.now();
    }
  }
  building = false;
  ui.loading(false);
}

// ------------------------------------------------------------------ state
type Mode = 'loading' | 'title' | 'play' | 'pause' | 'over' | 'finale' | 'win';
let mode: Mode = 'loading';
let time = 0, camX = 0, speed = 0, startX = 0, endless = false, modeT = 0;
const layers = LAYERS.map((d, i) => new Layer(d, mulberry(101 + i * 13)));
const road = new Road();
let runSeed = (Date.now() % 100000) + 1;
const carp: Carp = { x: 0, y: 0, vy: 0, ground: true, jumps: 0, hurt: 0, golden: 0, wheel: 0, hearts: 3, cookies: 0, nuts: 0, tilt: 0, land: 0 };
let free: { dx: number; dy: number; vx: number; vy: number; rot: number; splash: number } | null = null;
let bikeStop = 0;
const jokesSeen = new Set<string>();
let best = 0;
try {
  best = parseInt(localStorage.getItem('kapr-best') ?? '0', 10) || 0;
} catch {
  /* private mode */
}
let hourOverride: number | null = params.has('t') ? parseFloat(params.get('t') as string) : null;
const PREVIEW_HOURS = [null, 8.2, 12.5, 15.75, 21.5];
let previewIdx = 0;
let lowFx = false;
let mood: Pose['mood'] = 'ok';
let moodT = 0;
let milestones = new Set<string>();

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: 'puff' | 'spark' | 'drop' | 'confetti' | 'burst'; col: string; size: number; rot: number; vr: number }
let parts: Particle[] = [];
interface Flake { x: number; y: number; s: number; v: number; sway: number; ph: number; rot: number; vr: number; kind: number }
const flakes: { far: Flake[]; mid: Flake[]; near: Flake[] } = { far: [], mid: [], near: [] };
const stars: { x: number; y: number; r: number; ph: number }[] = [];
const clouds: { x: number; y: number; kind: number; s: number }[] = [];

function seedSky() {
  const R = mulberry(77);
  stars.length = 0;
  for (let i = 0; i < 160; i++) stars.push({ x: R(), y: R() * 0.8, r: 0.6 + R() * 1.4, ph: R() * TAU });
  clouds.length = 0;
  for (let i = 0; i < 6; i++) clouds.push({ x: R() * 2400, y: 0.12 + R() * 0.33, kind: i % 3, s: 0.6 + R() * 0.7 });
  const mk = (n: number, s0: number, s1: number, v0: number, v1: number): Flake[] => Array.from({ length: n }, () => ({ x: R() * viewW, y: R() * viewH, s: s0 + R() * (s1 - s0), v: v0 + R() * (v1 - v0), sway: 6 + R() * 16, ph: R() * TAU, rot: R() * TAU, vr: (R() - 0.5) * 2, kind: Math.floor(R() * 3) }));
  const area = (viewW * viewH) / (1600 * 1000);
  flakes.far = mk(Math.round(110 * area), 1, 2.2, 22, 45);
  flakes.mid = mk(Math.round((lowFx ? 18 : 40) * area), 0.45, 0.7, 40, 70);
  flakes.near = mk(Math.round((lowFx ? 8 : 16) * area), 0.9, 1.4, 70, 120);
}

const metres = () => Math.max(0, (carp.x - startX) / UNITS_PER_METRE);
const goal = () => (endless ? Infinity : GOAL_M);
const hourNow = () => hourOverride ?? localHour();

// ------------------------------------------------------------------ the world at the start
function initWorld() {
  camX = 0;
  carp.x = camX + carpOff();
  startX = carp.x;
  layers.forEach((L) => L.reset(L.def.id === "walk" ? -viewW : -40));
  const walk = layers.find((L) => L.def.id === 'walk') as Layer;
  const vanaX = Math.max(115, carp.x - 250);
  walk.items.push({ kind: 'vana', x: vanaX, y: 0 });
  walk.reserved = [[vanaX - 100, vanaX + 100]];
  walk.lampNext = vanaX + 160 - LAMP_GAP * 2;
  road.reset(runSeed, carp.x + viewW, Infinity);
}

function newRun(isEndless: boolean) {
  endless = isEndless;
  runSeed = (runSeed * 7 + 13) % 99991;
  carp.x = camX + carpOff();
  const head = params.has('dist') ? parseFloat(params.get('dist') as string) * UNITS_PER_METRE : 0;
  startX = carp.x - head;
  Object.assign(carp, { y: 0, vy: 0, ground: true, jumps: 0, hurt: 0, golden: 0, hearts: 3, cookies: 0, nuts: 0, tilt: 0 });
  road.reset(runSeed, carp.x + viewW + 520, goal());
  road.riverX = Number.isFinite(goal()) ? startX + GOAL_M * UNITS_PER_METRE : Infinity;
  free = null;
  milestones = new Set();
  parts = [];
  mood = 'ok';
}

function start(isEndless = false) {
  wake();
  newRun(isEndless);
  mode = 'play';
  modeT = 0;
  speed = Math.max(speed, 160);
  ui.hideCard();
  ui.hud(true);
  sfx('start');
  music(true);
  if (!jokesSeen.has('vana') && carp.x - startX < 50) {
    jokesSeen.add('vana');
    ui.toastJoke('vana', time);
  }
}

function gameOver() {
  mode = 'over';
  modeT = 0;
  mood = 'ouch';
  music(false);
  sfx('hit');
  saveBest();
}
function saveBest() {
  if (carp.cookies > best) {
    best = carp.cookies;
    try {
      localStorage.setItem('kapr-best', String(best));
    } catch {
      /* private mode */
    }
  }
}
const stats = () => ({ cookies: carp.cookies, metres: metres(), best });

function startFinale() {
  mode = 'finale';
  modeT = 0;
  free = { dx: 0, dy: 0, vx: 330, vy: -980, rot: 0, splash: -1 };
  bikeStop = road.riverX - 70;
  mood = 'glad';
  sfx('jump2');
  music(false);
}

// ------------------------------------------------------------------ input
let held = false;
function press() {
  wake();
  if (mode === 'title') return start();
  if (mode !== 'play') return;
  if (carp.ground) {
    carp.vy = -JUMP;
    carp.ground = false;
    carp.jumps = 1;
    sfx('jump');
    puff(carp.x - 10, 0, 6);
  } else if (carp.jumps < 2) {
    carp.vy = -JUMP2;
    carp.jumps = 2;
    sfx('jump2');
    for (let i = 0; i < 8; i++) parts.push({ x: carp.x - 40, y: carp.y - 110, vx: -80 - Math.random() * 120, vy: (Math.random() - 0.5) * 160, life: 0, max: 0.5, kind: 'spark', col: '#ffe08a', size: 3, rot: 0, vr: 0 });
  }
}
function togglePause() {
  if (mode === 'play') {
    mode = 'pause';
    music(false);
    ui.showCard('pause');
  } else if (mode === 'pause') {
    mode = 'play';
    ui.hideCard();
    music(true);
  }
}
app.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  held = true;
  press();
});
window.addEventListener('pointerup', () => (held = false));
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const tgt = e.target as HTMLElement | null;
  if (tgt && tgt.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || (e.key === 'Enter' && mode === 'title')) {
    e.preventDefault();
    if (mode === 'pause') return togglePause();
    press();
  } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') togglePause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') togglePause();
});

ui.buildUi({
  ride: () => (mode === 'pause' ? togglePause() : start()),
  again: () => start(false),
  endless: () => start(true),
  time: () => {
    previewIdx = (previewIdx + 1) % PREVIEW_HOURS.length;
    hourOverride = PREVIEW_HOURS[previewIdx] ?? null;
    updateTimeChip();
  },
  sound: () => {
    setSound(!soundOn());
    if (soundOn() && mode === 'play') music(true);
    ui.relabel();
  },
  lang: () => {
    ui.toggleLang();
    updateTimeChip();
  },
});

function updateTimeChip() {
  const h = hourNow();
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  const clock = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const icon = h >= 7.6 && h < 15.9 ? '☀️' : h >= 6.8 && h < 16.8 ? '🌅' : '🌙';
  if (hourOverride === null) {
    const prague = pragueTime();
    const there = prague && prague !== clock ? ` · ${t('inOstrava')} ${prague}` : '';
    ui.setTimeChip(`${icon} ${clock} ${t(dayPart(h))}${there}`);
  } else {
    const names = ['', t('tMorning'), t('tNoon'), t('tDusk'), t('tNight')];
    ui.setTimeChip(`${icon} ${names[previewIdx] || clock} · ${t('timeNow')} ↻`);
  }
}

// ------------------------------------------------------------------ particles
function puff(x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) parts.push({ x: x + (Math.random() - 0.5) * 40, y: y - 4, vx: -60 - Math.random() * 120, vy: -40 - Math.random() * 80, life: 0, max: 0.5 + Math.random() * 0.3, kind: 'puff', col: '#ffffff', size: 5 + Math.random() * 6, rot: 0, vr: 0 });
}
function confetti(x: number, y: number, n: number, cols = ['#c0262f', '#e2ab2f', '#2f7a4c', '#f6ecd6', '#5cb4ff']) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = 120 + Math.random() * 260;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0, max: 0.8 + Math.random() * 0.6, kind: 'confetti', col: cols[i % cols.length] as string, size: 4 + Math.random() * 4, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14 });
  }
}

// ------------------------------------------------------------------ the step
function boxHit(o: Obstacle): boolean {
  const hb = HIT[o.kind];
  let ox0 = o.x + hb.dx - hb.hw, ox1 = o.x + hb.dx + hb.hw, oy0 = -hb.h, oy1 = 0;
  if (o.kind === 'bota') {
    const b = shoeY(o);
    oy0 = b - 34;
    oy1 = b - 4;
  }
  return CARP_BOXES.some((bx) => carp.x + bx.x1 - 6 > ox0 && carp.x + bx.x0 + 6 < ox1 && carp.y + bx.y1 - 4 > oy0 && carp.y + bx.y0 + 6 < oy1);
}
const shoeY = (o: Obstacle) => -Math.abs(Math.sin(time * 4.2 + o.ph)) * 70;

function sayJoke(id: string, urgent = false) {
  if (jokesSeen.has(id) || !isJoke(id)) return;
  jokesSeen.add(id);
  ui.toastJoke(id as JokeId, time, urgent);
}

function step(dt: number) {
  time += dt;
  modeT += dt;
  const m = metres();

  if (mode === 'play') {
    const target = Math.min(680, 430 + m * 0.11) * clamp(viewW / 1500, 0.74, 1);
    speed = lerp(speed, target, 1 - Math.exp(-dt * 1.4));
  } else if (mode === 'over') speed = lerp(speed, 0, 1 - Math.exp(-dt * 3));
  else if (mode === 'title' || mode === 'pause' || mode === 'loading') speed = mode === 'title' ? 0 : speed;
  if (mode === 'pause' || mode === 'loading') return;

  if (mode === 'finale' || mode === 'win') {
    // the bike rolls to a stop at the bank; the camera turns to the river
    speed = Math.max(0, speed - 1100 * dt);
    const room = bikeStop - carp.x;
    if (room <= 0) speed = 0;
    else speed = Math.min(speed, room * 4);
    carp.x += speed * dt;
    const target = road.riverX - viewW * 0.42;
    camX = lerp(camX, Math.max(camX, target), 1 - Math.exp(-dt * 1.3));
    if (free) {
      if (free.splash < 0) {
        free.vy += 1600 * dt;
        free.dx += free.vx * dt;
        free.dy += free.vy * dt;
        free.rot += 2.1 * dt;
        if (free.dy - 147 > 26 && free.vy > 0) {
          free.splash = 0;
          sfx('splash');
          const sx = carp.x + 11 + free.dx;
          for (let i = 0; i < 26; i++) parts.push({ x: sx + (Math.random() - 0.5) * 50, y: 16, vx: (Math.random() - 0.5) * 340, vy: -220 - Math.random() * 380, life: 0, max: 0.9, kind: 'drop', col: '#cfe8f6', size: 3 + Math.random() * 4, rot: 0, vr: 0 });
        }
      } else {
        free.splash += dt;
        free.dy = lerp(free.dy, 147 + 4 + Math.sin(time * 2.2) * 4, 1 - Math.exp(-dt * 4));
        free.rot = lerp(free.rot, 0.96 + Math.sin(time * 1.6) * 0.08, 1 - Math.exp(-dt * 3));
        free.dx += 22 * dt;
        if (free.splash > 1.4 && mode === 'finale') {
          mode = 'win';
          modeT = 0;
          sfx('win');
          saveBest();
          ui.showCard('win', stats());
        }
      }
    }
    if (mode === 'win' && Math.random() < dt * 1.6) burst(camX + viewW * (0.2 + Math.random() * 0.6), -(groundY * (0.55 + Math.random() * 0.3)));
  } else {
    camX += speed * dt;
    carp.x = camX + carpOff();
  }
  carp.wheel += (speed * dt) / 36;

  // Karel's jump
  if (!carp.ground) {
    carp.vy += GRAV * dt;
    carp.y += carp.vy * dt;
    if (carp.y >= 0) {
      carp.y = 0;
      if (carp.vy > 500) puff(carp.x, 0, 5);
      carp.vy = 0;
      carp.ground = true;
      carp.jumps = 0;
    }
  }
  carp.tilt = lerp(carp.tilt, clamp(carp.vy / 3200, -0.24, 0.2), 1 - Math.exp(-dt * 10));
  carp.hurt = Math.max(0, carp.hurt - dt);
  carp.golden = Math.max(0, carp.golden - dt);
  moodT -= dt;
  if (moodT <= 0 && mode === 'play') mood = carp.golden > 0 ? 'glad' : 'ok';

  // the road ahead
  road.fill(camX + viewW, speed, m, mode === 'play');
  for (const o of road.obs) {
    o.x -= o.vx * dt;
    if (o.hit && (o as Obstacle & { fly?: number }).fly !== undefined) (o as Obstacle & { fly: number }).fly += dt;
  }
  if (mode === 'play') {
    for (const o of road.obs) {
      if (!o.joked && o.x - camX < viewW * 0.9 && o.x > camX) {
        o.joked = true;
        sayJoke(o.kind);
      }
      if (o.hit || !boxHit(o)) continue;
      if (DEBUG) console.log('hit', o.kind, { rel: Math.round(o.x - carp.x), y: Math.round(carp.y), vy: Math.round(carp.vy), speed: Math.round(speed), dt: Math.round(dt * 1000) });
      o.hit = true;
      if (carp.golden > 0) {
        (o as Obstacle & { fly: number }).fly = 0;
        confetti(o.x, -40, 14);
        sfx('cookie');
      } else if (carp.hurt <= 0 && !GOD) {
        carp.hearts--;
        carp.hurt = 1.5;
        mood = 'ouch';
        moodT = 0.8;
        if (carp.ground) {
          carp.vy = -460;
          carp.ground = false;
          carp.jumps = 1;
        }
        speed *= 0.82;
        sfx('hit');
        if (carp.hearts <= 0) gameOver();
        else if (jokesSeen.has('ouch')) ui.toast('−1 ♥', time, true);
        else sayJoke('ouch', true);
      }
    }
    for (const it of road.items) {
      if (it.taken !== undefined) continue;
      const y = it.y + Math.sin(time * 3 + it.ph) * 4;
      if (it.x > carp.x + COLLECT_BOX.x0 && it.x < carp.x + COLLECT_BOX.x1 && y > carp.y + COLLECT_BOX.y0 && y < carp.y + COLLECT_BOX.y1) {
        it.taken = 0;
        if (it.kind === 'orisek') {
          carp.nuts++;
          sfx('nut');
          if (carp.nuts >= 3) {
            carp.nuts = 0;
            carp.hearts = Math.min(5, carp.hearts + 1);
            ui.toast(joke('nuts'), time, true);
            confetti(it.x, it.y, 16, ['#9a5f2e', '#d9b07a', '#c0262f']);
          }
        } else if (it.kind === 'prasatko') {
          carp.golden = 6;
          mood = 'glad';
          sfx('piglet');
          sayJoke('piglet', true);
          confetti(it.x, it.y, 22, ['#f2c33c', '#fff2b0', '#e2ab2f']);
        } else {
          carp.cookies++;
          sfx('cookie');
          sayJoke('cookie');
          parts.push({ x: it.x, y, vx: 0, vy: -60, life: 0, max: 0.5, kind: 'spark', col: '#fff4c8', size: 5, rot: 0, vr: 0 });
        }
      }
    }
    if (!milestones.has('half') && Number.isFinite(goal()) && m > GOAL_M / 2) {
      milestones.add('half');
      ui.toast(joke('half'), time);
    }
    if (!milestones.has('near') && Number.isFinite(goal()) && m > GOAL_M - 160) {
      milestones.add('near');
      ui.toast(joke('near'), time, true);
    }
    if (carp.x >= road.riverX - 150) startFinale();
  }
  for (const it of road.items) if (it.taken !== undefined) it.taken += dt;
  road.prune(camX - 300);

  // the jokes of the city: the first time a landmark rides past the middle of the view
  if (mode === 'play') {
    for (const L of layers) {
      for (const it of L.items) {
        const jk = KINDS[it.kind]?.joke;
        if (!jk || it.joked) continue;
        const sx = it.x - camX * L.def.p;
        if (sx > viewW * 0.18 && sx < viewW * 0.78) {
          it.joked = true;
          sayJoke(jk);
        }
      }
    }
  }
  for (const L of layers) L.fill(camX * L.def.p - 100, camX * L.def.p + viewW + 100);

  // particles
  for (const p of parts) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    if (p.kind === 'drop' || p.kind === 'confetti') p.vy += 900 * dt;
    if (p.kind === 'puff') p.vx *= 1 - dt * 2;
  }
  parts = parts.filter((p) => p.life < p.max);

  // snow, moving with the layer it belongs to
  const sv = mode === 'finale' || mode === 'win' ? 0 : speed;
  moveFlakes(flakes.far, dt, sv * 0.2);
  moveFlakes(flakes.mid, dt, sv * 0.6);
  moveFlakes(flakes.near, dt, sv * 1.25);

  // autopilot (for checking and for the preview picture)
  if (AUTO && mode === 'play') {
    const next = road.obs.find((o) => !o.hit && o.x + HIT[o.kind].hw > carp.x - 40);
    if (next) {
      // jump so that the time in the air is centred on the obstacle
      const hb = HIT[next.kind], rel = speed + next.vx;
      const lead = next.x + hb.dx - hb.hw - (carp.x + CARP_BOXES[0]!.x1);
      const over = CARP_BOXES[0]!.x1 - CARP_BOXES[0]!.x0 + hb.hw * 2;
      const want = Math.max(4, ((2 * JUMP) / GRAV) * rel * 0.5 - over * 0.5) * 0.9;
      if (carp.ground && lead < want && lead > -20) press();
    }
  }
  ui.pumpToast(time);
}
function burst(x: number, y: number) {
  const cols = [['#ffd34a', '#fff2b0'], ['#ff5b5b', '#ffd0d0'], ['#62d36f', '#dfffe0'], ['#5cb4ff', '#e0f2ff']][Math.floor(Math.random() * 4)] as string[];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU, v = 160 + Math.random() * 60;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 1.1, kind: 'burst', col: cols[i % 2] as string, size: 3.5, rot: a, vr: 0 });
  }
}

function moveFlakes(list: Flake[], dt: number, scroll: number) {
  for (const f of list) {
    f.x -= (scroll + 16) * dt;
    f.y += f.v * dt;
    f.rot += f.vr * dt;
    if (f.y > viewH + 20) {
      f.y = -20;
      f.x = Math.random() * (viewW + 60);
    }
    if (f.x < -30) f.x += viewW + 60;
  }
}

// ------------------------------------------------------------------ drawing
function tiles(name: string, camL: number, n: number) {
  const s = spr(name), w = KINDS[name]?.w ?? 1000;
  const i0 = Math.floor((camL - w / 2) / w), i1 = Math.ceil((camL + viewW + w / 2) / w);
  // each tile is clipped to whole device pixels, so neighbours meet without a seam
  for (let i = i0; i <= i1; i++) {
    const x0 = Math.round((i * w - w / 2 - camL) * K) / K + camL, x1 = Math.round((i * w + w / 2 - camL) * K) / K + camL;
    g.save();
    g.beginPath();
    g.rect(x0, -3000, x1 - x0, 6000);
    g.clip();
    putSprite(g, s, i * w, 0, n);
    g.restore();
  }
}

function bulbsOf(s: Sprite, x: number, y: number, n: number, a = 1) {
  if (n < 0.03 || !s.bulbs.length) return;
  g.globalCompositeOperation = 'lighter';
  for (const b of s.bulbs) {
    const tw = 0.6 + 0.4 * Math.sin(time * 2.6 + b.ph * 3);
    g.globalAlpha = n * tw * 0.75 * a;
    const r = b.r * 6;
    g.drawImage(glow(b.col), x + b.x - r, y + b.y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

function drawLayer(L: Layer, sky: SkyState) {
  const d = L.def, camL = camX * d.p, n = sky.n;
  if (HIDE.has(d.id)) return;
  g.setTransform(K, 0, 0, K, -camL * K, (groundY + d.base) * K);
  if (d.back) tiles(d.back, camL, n);
  if (d.id === 'walk') drawGarlands(L, n);
  for (const it of L.items) {
    const s = spr(it.kind);
    if (it.x + s.pw / 2 < camL || it.x - s.pw / 2 > camL + viewW) continue;
    putSprite(g, s, it.x, it.y, n);
    bulbsOf(s, it.x, it.y, n);
  }
  if (d.id === 'walk') drawLamps(L, n);
  if (d.ground) tiles(d.ground, camL, n);
}

const visLamps = (L: Layer) => {
  const camL = camX * L.def.p;
  return L.lamps.filter((x) => x + LAMP_GAP > camL - 50 && x - LAMP_GAP < camL + viewW + 50);
};
const SAG = 34;
/** garlands hang behind everything on the pavement, lamps stand in front */
function drawGarlands(L: Layer, n: number) {
  const vis = visLamps(L);
  for (let i = 0; i < vis.length - 1; i++) {
    const a = vis[i] as number, b = vis[i + 1] as number;
    if (b - a > LAMP_GAP + 1) continue;
    const pts: [number, number][] = [];
    for (let s = 0; s <= 24; s++) {
      const tt = s / 24;
      pts.push([lerp(a, b, tt), LAMP_HOOK + Math.sin(tt * Math.PI) * SAG]);
    }
    g.strokeStyle = n > 0.5 ? '#151520' : '#2b2420';
    g.lineWidth = 1.1;
    g.beginPath();
    pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    const cols = ['#ff5b5b', '#ffd34a', '#62d36f', '#5cb4ff', '#ff8ad8'];
    for (let s = 1; s < 24; s++) {
      const [x, y] = pts[s] as [number, number];
      const col = cols[(s + Math.round(a / LAMP_GAP)) % cols.length] as string;
      g.fillStyle = n > 0.5 ? col : col;
      g.beginPath();
      g.arc(x, y + 3, 2.6, 0, TAU);
      g.fill();
      if (n > 0.03) {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = n * (0.55 + 0.45 * Math.sin(time * 3 + s * 1.7 + a));
        g.drawImage(glow(col), x - 16, y + 3 - 16, 32, 32);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
      }
    }
  }
}
function drawLamps(L: Layer, n: number) {
  const lamp = spr('lampa');
  for (const x of visLamps(L)) {
    putSprite(g, lamp, x, 0, n);
    if (n > 0.03) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = n * 0.9;
      g.drawImage(glow('#ffd98a'), x - 60, -227 - 60, 120, 120);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
  }
}
function drawSky(sky: SkyState) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const hy = (groundY - 160) * K;
  const gr = g.createLinearGradient(0, 0, 0, hy);
  gr.addColorStop(0, sky.top);
  gr.addColorStop(0.58, sky.mid);
  gr.addColorStop(1, sky.low);
  g.fillStyle = gr;
  g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(K, 0, 0, K, 0, 0);
  const horizon = groundY - 250;
  if (sky.stars > 0.01) {
    for (const s of stars) {
      const a = sky.stars * (0.5 + 0.5 * Math.sin(time * 1.3 + s.ph));
      g.fillStyle = `rgba(255,250,230,${a})`;
      const x = s.x * viewW, y = s.y * horizon;
      g.fillRect(x - s.r / 2, y - s.r / 2, s.r, s.r);
      if (s.r > 1.6) {
        g.fillRect(x - s.r * 1.6, y - 0.3, s.r * 3.2, 0.6);
        g.fillRect(x - 0.3, y - s.r * 1.6, 0.6, s.r * 3.2);
      }
    }
  }
  if (sky.sunUp > 0.01) {
    const f = clamp(sky.sun, -0.05, 1.05);
    const x = viewW * (0.1 + 0.8 * f), y = horizon + 30 - Math.sin(clamp(f) * Math.PI) * horizon * 0.62;
    g.globalAlpha = sky.sunUp;
    putSprite(g, spr('sun'), x, y + 60, 0);
    g.globalAlpha = 1;
  }
  if (sky.moonUp > 0.01) {
    const f = (((sky.hour - 16.5 + 24) % 24) / 15);
    const x = viewW * (0.85 - 0.7 * f), y = horizon + 30 - Math.sin(clamp(f) * Math.PI) * horizon * 0.7;
    g.globalAlpha = sky.moonUp;
    g.globalCompositeOperation = 'lighter';
    g.drawImage(glow('#fff2c8'), x - 80, y - 80, 160, 160);
    g.globalCompositeOperation = 'source-over';
    putSprite(g, spr('moon'), x, y + 50, 0);
    g.globalAlpha = 1;
  }
  for (const c of clouds) {
    const span = viewW + 600;
    let x = (c.x - camX * 0.03 - time * 5) % span;
    if (x < -300) x += span;
    putSprite(g, spr(`cloud${c.kind}`), x, c.y * horizon + 40, sky.n, c.s);
  }
}

function drawFlakes(list: Flake[], sky: SkyState, sprite: boolean) {
  if (HIDE.has('flakes')) return;
  g.setTransform(K, 0, 0, K, 0, 0);
  if (!sprite) {
    g.fillStyle = sky.n > 0.5 ? 'rgba(210,220,245,.75)' : 'rgba(255,255,255,.85)';
    for (const f of list) {
      const x = f.x + Math.sin(time * 0.8 + f.ph) * f.sway;
      g.beginPath();
      g.arc(x, f.y, f.s, 0, TAU);
      g.fill();
    }
    return;
  }
  for (const f of list) {
    const x = f.x + Math.sin(time * 0.8 + f.ph) * f.sway;
    g.save();
    g.translate(x, f.y);
    g.rotate(f.rot);
    putSprite(g, spr(`flake${f.kind}`), 0, 14 * f.s, sky.n, f.s);
    g.restore();
  }
}

function drawRoad(sky: SkyState) {
  const n = sky.n;
  g.setTransform(K, 0, 0, K, -camX * K, groundY * K);
  if (!HIDE.has('road')) tiles('road', camX, n);
  if (Number.isFinite(road.riverX) && road.riverX - camX < viewW + 1700) {
    const rs = spr('reka');
    putSprite(g, rs, road.riverX + 760, 0, n);
    // walnut-shell boats with candles
    const bs = spr('boat');
    for (let i = 0; i < 4; i++) {
      const bx = road.riverX + 160 + i * 230 + ((time * 9 + i * 40) % 230), by = 22 + Math.sin(time * 1.4 + i) * 2;
      g.save();
      g.translate(bx, by);
      g.rotate(Math.sin(time * 1.2 + i * 2) * 0.08);
      putSprite(g, bs, 0, 0, n);
      g.restore();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.35 + n * 0.55;
      g.drawImage(glow('#ffcf5a'), bx - 22, by - 58, 44, 44);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
  }
  // things to collect
  for (const it of road.items) {
    if (it.x < camX - 60 || it.x > camX + viewW + 60) continue;
    const s = spr(it.kind);
    let y = it.y + Math.sin(time * 3 + it.ph) * 4, sc = 1, a = 1;
    if (it.taken !== undefined) {
      const tt = it.taken / 0.5;
      y -= tt * 50;
      sc = 1 + tt * 0.6;
      a = 1 - tt;
    }
    if (it.kind === 'prasatko' || n > 0.05) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = (it.kind === 'prasatko' ? 0.7 + 0.3 * Math.sin(time * 5) : n * 0.45) * a;
      const r = it.kind === 'prasatko' ? 70 : 34;
      g.drawImage(glow(it.kind === 'prasatko' ? '#ffd34a' : '#ffe8b0'), it.x - r, y - s.h / 2 - r, r * 2, r * 2);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }
    g.save();
    g.globalAlpha = a;
    g.translate(it.x, y);
    g.rotate(Math.sin(time * 2 + it.ph) * 0.12);
    putSprite(g, s, 0, s.h / 2, n, sc);
    g.restore();
  }
  // obstacles
  for (const o of road.obs) {
    if (o.x < camX - 300 || o.x > camX + viewW + 300) continue;
    const s = spr(o.kind), fly = (o as Obstacle & { fly?: number }).fly;
    if (fly !== undefined) {
      g.save();
      g.translate(o.x + fly * 420, -s.h / 2 - fly * 600 + fly * fly * 900);
      g.rotate(fly * 8);
      putSprite(g, s, 0, s.h / 2, n);
      g.restore();
      continue;
    }
    if (o.kind === 'bota') {
      const y = shoeY(o);
      g.save();
      g.translate(o.x, y - 18);
      g.rotate(-time * 7 - o.ph);
      putSprite(g, s, 0, 18, n);
      g.restore();
      g.fillStyle = 'rgba(40,50,80,0.12)';
      g.beginPath();
      g.ellipse(o.x, 2, 24 + y * 0.1, 4, 0, 0, TAU);
      g.fill();
      continue;
    }
    const wob = o.hit ? Math.sin(time * 30) * 0.03 * Math.max(0, 1 - carp.hurt * 0.2) : 0;
    if (o.kind === 'sanky') {
      putSprite(g, s, o.x, Math.sin(time * 18 + o.ph) * 1.2, n);
    } else if (wob) {
      g.save();
      g.translate(o.x, 0);
      g.rotate(wob);
      putSprite(g, s, 0, 0, n);
      g.restore();
    } else putSprite(g, s, o.x, 0, n);
  }
  drawCarp(sky);
  drawParts(n);
  if (DEBUG) {
    g.strokeStyle = 'red';
    g.lineWidth = 1;
    for (const o of road.obs) {
      const hb = HIT[o.kind];
      const y0 = o.kind === 'bota' ? shoeY(o) - 34 : -hb.h, y1 = o.kind === 'bota' ? shoeY(o) - 4 : 0;
      g.strokeRect(o.x + hb.dx - hb.hw, y0, hb.hw * 2, y1 - y0);
    }
    for (const b of CARP_BOXES) g.strokeRect(carp.x + b.x0, carp.y + b.y0, b.x1 - b.x0, b.y1 - b.y0);
    g.strokeStyle = 'lime';
    g.strokeRect(carp.x + COLLECT_BOX.x0, carp.y + COLLECT_BOX.y0, COLLECT_BOX.x1 - COLLECT_BOX.x0, COLLECT_BOX.y1 - COLLECT_BOX.y0);
  }
}

function drawCarp(sky: SkyState) {
  if (HIDE.has('carp')) return;
  const n = sky.n;
  const wind = clamp(speed / 600);
  const base: Pose = { t: time, wheel: carp.wheel, tilt: carp.tilt, golden: carp.golden > 0 ? 0.55 + 0.45 * Math.sin(time * 10) : 0, night: n, wind, mood };
  // shadow on the snow
  const lift = clamp(-carp.y / 400);
  g.fillStyle = `rgba(40,50,80,${0.16 * (1 - lift)})`;
  g.beginPath();
  g.ellipse(carp.x, 3, 80 * (1 - lift * 0.5), 6, 0, 0, TAU);
  g.fill();
  // the headlamp beam at night
  if (n > 0.05) {
    const lx = carp.x + LAMP[0], ly = carp.y + LAMP[1];
    g.globalCompositeOperation = 'lighter';
    const gr = g.createLinearGradient(lx, 0, lx + 420, 0);
    gr.addColorStop(0, rgba('#ffe7a8', 0.36 * n));
    gr.addColorStop(1, rgba('#ffe7a8', 0));
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(lx, ly - 3);
    g.lineTo(lx + 420, ly - 80);
    g.lineTo(lx + 420, Math.max(ly + 110, 6));
    g.lineTo(lx, ly + 3);
    g.closePath();
    g.fill();
    g.globalAlpha = n;
    g.drawImage(glow('#fff0c0'), lx - 22, ly - 22, 44, 44);
    g.drawImage(glow('#ff3b3b'), carp.x - 62, carp.y - 66, 20, 20);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  const bw = RIDER_BOX.x1 - RIDER_BOX.x0, bh = RIDER_BOX.y1 - RIDER_BOX.y0;
  const blink = carp.hurt > 0 && Math.floor(carp.hurt * 12) % 2 === 0;
  if (carp.golden > 0) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.5 + 0.2 * Math.sin(time * 8);
    g.drawImage(glow('#ffd34a'), carp.x - 160, carp.y - 260, 320, 320);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    if (Math.random() < 0.5) parts.push({ x: carp.x - 40 + Math.random() * 100, y: carp.y - 40 - Math.random() * 180, vx: -120, vy: -20, life: 0, max: 0.6, kind: 'spark', col: '#fff2b0', size: 3, rot: 0, vr: 0 });
  }
  const shade = () => {
    g.shadowColor = 'rgba(25,12,6,.38)';
    g.shadowBlur = 4 * K;
    g.shadowOffsetX = 1.5 * K;
    g.shadowOffsetY = 3 * K;
  };
  const noShade = () => {
    g.shadowColor = 'rgba(0,0,0,0)';
    g.shadowBlur = 0;
    g.shadowOffsetX = g.shadowOffsetY = 0;
  };
  if (!free) {
    const c = drawRider(spriteK, base, lowFx, 0);
    g.globalAlpha = blink ? 0.35 : 1;
    shade();
    g.drawImage(c, carp.x + RIDER_BOX.x0, carp.y + RIDER_BOX.y0, bw, bh);
    noShade();
    g.globalAlpha = 1;
    return;
  }
  const cb = drawRider(spriteK, { ...base, part: 'bike', wind: 0 }, lowFx, 0);
  shade();
  g.drawImage(cb, carp.x + RIDER_BOX.x0, carp.y + RIDER_BOX.y0, bw, bh);
  const cc = drawRider(spriteK, { ...base, part: 'carp', free: { dx: 0, dy: 0, rot: free.rot }, wind: free.splash < 0 ? 1 : 0.2 }, lowFx, 1);
  const x = carp.x + free.dx, y = free.dy;
  if (free.splash >= 0) {
    g.save();
    g.beginPath();
    g.rect(x - 400, -2000, 800, 2000 + 18 + Math.sin(time * 3) * 1.5);
    g.clip();
    g.drawImage(cc, x + RIDER_BOX.x0, y + RIDER_BOX.y0, bw, bh);
    g.restore();
    noShade();
    g.strokeStyle = 'rgba(220,240,250,.8)';
    g.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const r = ((time * 30 + i * 22) % 66) + 10;
      g.globalAlpha = 1 - r / 76;
      g.beginPath();
      g.ellipse(x + 30, 19, r, r * 0.18, 0, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
  } else {
    g.drawImage(cc, x + RIDER_BOX.x0, y + RIDER_BOX.y0, bw, bh);
    noShade();
  }
}

function drawParts(n: number) {
  for (const p of parts) {
    const a = 1 - p.life / p.max;
    g.globalAlpha = a;
    if (p.kind === 'puff') {
      g.fillStyle = n > 0.5 ? '#c9d0e8' : '#ffffff';
      g.beginPath();
      g.arc(p.x, p.y, p.size * (1 + p.life * 2), 0, TAU);
      g.fill();
    } else if (p.kind === 'spark' || p.kind === 'burst') {
      g.globalCompositeOperation = 'lighter';
      g.drawImage(glow(p.col), p.x - p.size * 4, p.y - p.size * 4, p.size * 8, p.size * 8);
      g.globalCompositeOperation = 'source-over';
    } else if (p.kind === 'drop') {
      g.fillStyle = p.col;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, TAU);
      g.fill();
    } else {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.col;
      g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      g.restore();
    }
  }
  g.globalAlpha = 1;
}

function render() {
  const sky = skyAt(hourNow());
  drawSky(sky);
  const [far, city, works, street, walk, , front] = layers as [Layer, Layer, Layer, Layer, Layer, Layer, Layer];
  drawLayer(far, sky);
  drawLayer(city, sky);
  drawFlakes(flakes.far, sky, false);
  drawLayer(works, sky);
  drawLayer(street, sky);
  drawFlakes(flakes.mid, sky, true);
  drawLayer(walk, sky);
  drawRoad(sky);
  g.setTransform(K, 0, 0, K, -camX * 1.3 * K, (groundY + 95) * K);
  const frontA = mode === 'finale' || mode === 'win' ? clamp(1 - modeT * (mode === 'win' ? 1 : 0.8)) * (mode === 'win' ? 0 : 1) : 1;
  if (frontA > 0.01 && !HIDE.has('front')) {
    g.globalAlpha = frontA;
    tiles('front', camX * 1.3, sky.n);
    g.globalAlpha = 1;
  }
  drawFlakes(flakes.near, sky, true);
  // the colour of the light: warm at dawn and dusk, a little blue at night
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (sky.gradeA > 0.004) {
    g.globalCompositeOperation = 'soft-light';
    g.fillStyle = rgba(sky.grade, clamp(sky.gradeA * 2.4));
    g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'source-over';
  }
  const vg = g.createRadialGradient(cv.width / 2, cv.height * 0.55, Math.min(cv.width, cv.height) * 0.35, cv.width / 2, cv.height * 0.55, Math.max(cv.width, cv.height) * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(20,10,5,${0.22 + sky.n * 0.12})`);
  g.fillStyle = vg;
  g.fillRect(0, 0, cv.width, cv.height);
}

// ------------------------------------------------------------------ the loop
let last = performance.now(), hudT = 0, chipT = 0, slow = 0;
function frame(now: number) {
  const dt = Math.min(1 / 30, (now - last) / 1000);
  last = now;
  if (!building) {
    step(dt);
    render();
    hudT -= dt;
    if (hudT <= 0 && (mode === 'play' || mode === 'over' || mode === 'finale' || mode === 'win')) {
      hudT = 0.1;
      ui.updateHud({ hearts: carp.hearts, cookies: carp.cookies, nuts: carp.nuts, metres: metres(), goal: goal(), best });
    }
    if (mode === 'over' && modeT > 0.9 && !ui.cardOpen()) ui.showCard('over', stats());
    chipT -= dt;
    if (chipT <= 0) {
      chipT = 5;
      updateTimeChip();
    }
    // a slow machine gets fewer paper shadows and fewer flakes
    slow = dt > 0.026 ? slow + dt : Math.max(0, slow - dt * 0.5);
    if (!lowFx && slow > 2.5) {
      lowFx = true;
      seedSky();
    }
  }
  requestAnimationFrame(frame);
}

let resizeTimer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(async () => {
    const before = spriteK;
    layout();
    seedSky();
    if (mode !== 'play' && mode !== 'finale') carp.x = camX + carpOff();
    const nk = Math.min(K, 1.7);
    if (nk / before > 1.18 || nk / before < 0.82) await buildAll();
  }, 200);
});

async function boot() {
  layout();
  try {
    await Promise.all([document.fonts.load('700 20px Kalam', 'ěščřžýáíéůúŇ'), document.fonts.load('400 20px Kalam', 'ěščř'), document.fonts.load('800 20px Nunito', 'ěščřžýáíéůú')]);
  } catch {
    /* draw with what there is */
  }
  await buildAll();
  seedSky();
  initWorld();
  updateTimeChip();
  mode = 'title';
  if (params.has('play') || AUTO) start(params.get('endless') === '1');
  else if (!params.has('nocard')) ui.showCard('title', stats());
  requestAnimationFrame(frame);
}
void boot();

// for checking from the browser console
(window as unknown as { kapr: object }).kapr = {
  get state() {
    return { mode, camX, speed, carp: { ...carp }, metres: metres(), obs: road.obs.length, items: road.items.length, lowFx, spriteK, K };
  },
  hour: (h: number | null) => {
    hourOverride = h;
    updateTimeChip();
  },
  jump: press,
  start: (e = false) => start(e),
  finale: () => {
    road.riverX = carp.x + 900;
    road.obs = [];
  },
  hurt: () => {
    carp.hearts = 1;
  },
};
