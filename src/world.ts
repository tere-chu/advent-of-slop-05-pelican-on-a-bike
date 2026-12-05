// The world: seven paper layers sliding past at different speeds, what lies on the road, and Karel's jumps.
// All sizes in units; the ground line is y = 0, up is negative.

import { KINDS, type LayerId } from './scenery';
import { mulberry, type RNG } from './paper';

export const UNITS_PER_METRE = 25;
export const GOAL_M = 2412;

export interface LayerDef {
  id: LayerId;
  /** parallax: 1 moves with the road, 0 stands still */
  p: number;
  base: number;
  haze: number;
  tint: string;
  back?: string;
  ground?: string;
  /** the kinds that come first, in this order, then the rest at random */
  first: string[];
  deck: string[];
  gap: [number, number];
}

export const LAYERS: LayerDef[] = [
  { id: 'far', p: 0.07, base: -250, haze: 0.5, tint: '#5f6b96', back: 'hillsBack', ground: 'hillsFront', first: ['ema'], deck: ['ema'], gap: [1300, 2200] },
  { id: 'city', p: 0.16, base: -190, haze: 0.36, tint: '#505c89', ground: 'cityGround', first: ['radnice', 'panelFarA', 'katedrala', 'kominFar', 'panelFarB', 'kostelik'], deck: ['radnice', 'katedrala', 'panelFarA', 'panelFarB', 'kominFar', 'kostelik', 'panelFarA'], gap: [20, 130] },
  { id: 'works', p: 0.3, base: -105, haze: 0.16, tint: '#434d7b', ground: 'worksGround', first: ['pec', 'potrubi', 'gong', 'kominRez', 'hlubina', 'trojhali'], deck: ['pec', 'gong', 'hlubina', 'kominRez', 'potrubi', 'trojhali'], gap: [30, 150] },
  { id: 'street', p: 0.55, base: -48, haze: 0.05, tint: '#39426f', ground: 'streetGround', first: ['stankyA', 'panelakA', 'strom', 'stodolni', 'kolonie', 'vanoceBrana', 'panelakB', 'stankyB', 'panelakC'], deck: ['panelakA', 'panelakB', 'panelakC', 'kolonie', 'stankyA', 'stankyB', 'strom', 'stodolni', 'vanoceBrana', 'kolonie'], gap: [24, 100] },
  { id: 'walk', p: 0.78, base: -16, haze: 0, tint: '#353d69', ground: 'walkGround', first: ['sandaly', 'jezisek', 'lavicka', 'pani'], deck: ['sandaly', 'jezisek', 'lavicka', 'pani', 'smrcek', 'lavicka', 'smrcek'], gap: [0, 0] },
  { id: 'road', p: 1, base: 0, haze: 0, tint: '#333b66', ground: 'road', first: [], deck: [], gap: [0, 0] },
  { id: 'front', p: 1.3, base: 95, haze: 0, tint: '#2f3762', ground: 'front', first: [], deck: [], gap: [0, 0] },
];
export const layerOf = (id: LayerId) => LAYERS.find((l) => l.id === id) as LayerDef;

export interface Item {
  kind: string;
  x: number;
  y: number;
  joked?: boolean;
}
export const LAMP_GAP = 560;
export const LAMP_HOOK = -196;

export class Layer {
  items: Item[] = [];
  next = 0;
  dealt = 0;
  bag: string[] = [];
  lamps: number[] = [];
  lampNext = 0;
  /** stretches where nothing may be placed (the bathtub at the start) */
  reserved: [number, number][] = [];
  constructor(public def: LayerDef, public R: RNG) {}
  reset(start: number) {
    this.items = [];
    this.next = start;
    this.dealt = 0;
    this.bag = [];
    this.lamps = [];
  }
  private deal(): string {
    const d = this.def;
    if (this.dealt < d.first.length) return d.first[this.dealt++] as string;
    if (!this.bag.length) {
      this.bag = d.deck.slice();
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.R() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j] as string, this.bag[i] as string];
      }
      // never the same one twice in a row
      const last = this.items[this.items.length - 1]?.kind;
      if (this.bag[this.bag.length - 1] === last && this.bag.length > 1) this.bag.unshift(this.bag.pop() as string);
    }
    return this.bag.pop() as string;
  }
  /** keeps the layer filled from left to right of the view (layer coordinates) */
  fill(left: number, right: number) {
    const d = this.def;
    if (d.id === 'walk') return this.fillWalk(left, right);
    if (!d.deck.length) return;
    while (this.next < right + 600) {
      const kind = this.deal(), k = KINDS[kind];
      if (!k) break;
      const x = this.next + k.w / 2;
      this.items.push({ kind, x, y: 0 });
      this.next = x + k.w / 2 + d.gap[0] + this.R() * (d.gap[1] - d.gap[0]);
    }
    this.items = this.items.filter((it) => it.x + (KINDS[it.kind]?.w ?? 0) / 2 + 200 > left);
  }
  /** lamps stand at a fixed spacing, and one thing (or nothing) stands in the middle between two lamps */
  private fillWalk(left: number, right: number) {
    if (!this.lamps.length) this.lamps.push(this.lampNext);
    let last = this.lamps[this.lamps.length - 1] as number;
    while (last < right + 700) {
      const nx = last + LAMP_GAP;
      this.lamps.push(nx);
      const mid = last + LAMP_GAP / 2;
      const free = !this.reserved.some(([a, b]) => mid + 160 > a && mid - 160 < b);
      if (free && this.R() < 0.72) this.items.push({ kind: this.deal(), x: last + LAMP_GAP / 2 + (this.R() - 0.5) * 60, y: 0 });
      last = nx;
    }
    this.lamps = this.lamps.filter((x) => x + LAMP_GAP > left - 200);
    this.items = this.items.filter((it) => it.x + (KINDS[it.kind]?.w ?? 0) / 2 + 200 > left);
  }
}

// ------------------------------------------------------------------ things on the road
export type ObsKind = 'kad' | 'snehulak' | 'stromSit' | 'darky' | 'santaLezi' | 'sanky' | 'bota';
export type ItemKind = 'rohlicek' | 'linecke' | 'pernicek' | 'vosi' | 'orisek' | 'prasatko';
// hit boxes: half width, height (from the ground up), and how far the box is shifted from the sprite middle
export const HIT: Record<ObsKind, { hw: number; h: number; dx: number }> = {
  kad: { hw: 64, h: 62, dx: 0 },
  snehulak: { hw: 24, h: 118, dx: 0 },
  stromSit: { hw: 80, h: 42, dx: -2 },
  darky: { hw: 46, h: 88, dx: 0 },
  santaLezi: { hw: 78, h: 46, dx: 0 },
  sanky: { hw: 54, h: 80, dx: -6 },
  bota: { hw: 22, h: 30, dx: 0 },
};
export interface Obstacle {
  kind: ObsKind;
  x: number;
  y: number;
  /** extra speed towards Karel */
  vx: number;
  ph: number;
  hit?: boolean;
  joked?: boolean;
}
export interface Pickup {
  kind: ItemKind;
  x: number;
  y: number;
  taken?: number;
  ph: number;
}

export interface Carp {
  x: number;
  y: number;
  vy: number;
  ground: boolean;
  jumps: number;
  hurt: number;
  golden: number;
  wheel: number;
  hearts: number;
  cookies: number;
  nuts: number;
  tilt: number;
  land: number;
}
export const GRAV = 2300, JUMP = 1000, JUMP2 = 860;

export class Road {
  obs: Obstacle[] = [];
  items: Pickup[] = [];
  nextObs = 0;
  nextNut = 0;
  nextPiglet = 0;
  R: RNG = mulberry(5);
  riverX = Infinity;

  reset(seed: number, startX: number, goal: number) {
    this.R = mulberry(seed);
    this.obs = [];
    this.items = [];
    this.nextObs = startX;
    this.nextNut = startX + 180 * UNITS_PER_METRE;
    this.nextPiglet = startX + 520 * UNITS_PER_METRE;
    this.riverX = Number.isFinite(goal) ? startX + goal * UNITS_PER_METRE : Infinity;
  }

  /** lays out obstacles and things to collect up to `right` */
  fill(right: number, speed: number, metres: number, active: boolean) {
    const R = this.R;
    while (active && this.nextObs < right + 400 && this.nextObs < this.riverX - 900) {
      const late = metres > 500, later = metres > 1100;
      const pool: [ObsKind, number][] = [['kad', 3], ['snehulak', 2], ['stromSit', 2.2], ['darky', 2], ['santaLezi', later ? 1.6 : 0.8], ['sanky', late ? 1.4 : 0], ['bota', late ? 1.6 : 0.5]];
      let sum = pool.reduce((s, [, w]) => s + w, 0), r = R() * sum, kind: ObsKind = 'kad';
      for (const [k, w] of pool) {
        if ((r -= w) <= 0) {
          kind = k;
          break;
        }
      }
      const hb = HIT[kind];
      const moving = kind === 'sanky' ? 150 : kind === 'bota' ? 120 : 0;
      const x = this.nextObs + hb.hw + moving * 1.4;
      this.obs.push({ kind, x, y: 0, vx: moving, ph: R() * 6 });
      // a gap long enough to land and jump again, and a bit of luck on top
      const air = (2 * JUMP) / GRAV;
      const gap = speed * air * 1.05 + 140 + R() * speed * 1.3 + moving * 1.6;
      // things to collect in the gap and over the obstacle
      const g0 = x + hb.hw + 60, g1 = x + hb.hw + gap - 60;
      const roll = R();
      if (roll < 0.42) {
        const top = hb.h + 150;
        for (let i = -2; i <= 2; i++) {
          const dx = i * 62;
          this.add(this.cookie(), x + dx + hb.dx, -(top * (1 - (dx / 230) ** 2)) - 60);
        }
      } else if (roll < 0.8 && g1 - g0 > 340) {
        const n = Math.min(6, Math.floor((g1 - g0 - 120) / 58));
        for (let i = 0; i < n; i++) this.add(this.cookie(), g0 + 80 + i * 58, -64);
      } else if (roll < 0.92 && g1 - g0 > 300) {
        for (let i = 0; i < 3; i++) this.add(this.cookie(), g0 + 100 + i * 60, -520 + Math.abs(i - 1) * 18);
      }
      if (this.nextNut < g1 && g1 - g0 > 260) {
        this.add('orisek', (g0 + g1) / 2, -330);
        this.nextNut += (220 + R() * 160) * UNITS_PER_METRE;
      }
      if (this.nextPiglet < g1 && g1 - g0 > 300) {
        this.add('prasatko', (g0 + g1) / 2, -400);
        this.nextPiglet += (600 + R() * 300) * UNITS_PER_METRE;
      }
      this.nextObs = x + hb.hw + gap;
    }
  }
  private cookie(): ItemKind {
    const r = this.R();
    return r < 0.3 ? 'rohlicek' : r < 0.55 ? 'linecke' : r < 0.8 ? 'pernicek' : 'vosi';
  }
  private add(kind: ItemKind, x: number, y: number) {
    // nothing to collect may sit inside an obstacle
    for (const o of this.obs) {
      const hb = HIT[o.kind];
      if (Math.abs(x - (o.x + hb.dx)) < hb.hw + 30 && y > -hb.h - 34) return;
    }
    this.items.push({ kind, x, y, ph: this.R() * 6 });
  }
  prune(left: number) {
    this.obs = this.obs.filter((o) => o.x + 300 > left);
    this.items = this.items.filter((i) => i.x + 200 > left && (i.taken === undefined || i.taken < 0.6));
  }
}

/** Karel's boxes, relative to the point under the middle of his bike */
export const CARP_BOXES = [
  { x0: -50, x1: 56, y0: -74, y1: -4 },
  { x0: -20, x1: 50, y0: -206, y1: -74 },
];
export const COLLECT_BOX = { x0: -60, x1: 96, y0: -232, y1: 6 };
