// The sky follows the clock of whoever opens the page: a December day, so the sun is up late and down early.
// Morning in Lima is dawn here, afternoon in Ostrava is already dusk.

import { clamp, lerp, mixHex, smooth } from './paper';

export interface SkyState {
  hour: number;
  /** how much it is night, for the paper (0 day, 1 night) */
  n: number;
  /** the warm glow of dawn and dusk */
  warm: number;
  top: string;
  mid: string;
  low: string;
  /** sun: 0..1 across its arc, visible if up */
  sun: number;
  sunUp: number;
  moonUp: number;
  stars: number;
  /** tint of the paper in this light (multiplied, faintly) */
  grade: string;
  gradeA: number;
}

// [hour, top, mid, low]
const KEYS: [number, string, string, string][] = [
  [0, '#08112b', '#142249', '#2c3766'],
  [6.3, '#0a1431', '#18275a', '#3a3f72'],
  [7.2, '#25336a', '#7a5a8e', '#f09a7c'],
  [8.0, '#4f7bb8', '#b9a6c0', '#ffc796'],
  [9.2, '#5d90cc', '#a9c8e6', '#f2e6d6'],
  [12.0, '#5a92d0', '#a5cdef', '#eef4f8'],
  [14.3, '#6893c8', '#bccbe0', '#fbe1bd'],
  [15.4, '#41558f', '#c7848a', '#ffb062'],
  [16.2, '#22306a', '#6a4f88', '#e0766a'],
  [17.1, '#0e1838', '#1d2b5a', '#3b3f72'],
  [24, '#08112b', '#142249', '#2c3766'],
];
// [hour, night]
const NIGHT: [number, number][] = [[0, 1], [6.6, 1], [8.1, 0], [15.0, 0], [16.9, 1], [24, 1]];
const WARMK: [number, number][] = [[0, 0], [6.6, 0], [7.5, 1], [8.6, 0.25], [9.5, 0], [14.2, 0], [15.6, 1], [16.6, 0.4], [17.3, 0], [24, 0]];

function track(keys: [number, number][], h: number): number {
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i] as [number, number], b = keys[i + 1] as [number, number];
    if (h >= a[0] && h <= b[0]) return lerp(a[1], b[1], smooth((h - a[0]) / (b[0] - a[0])));
  }
  return 0;
}

export const SUNRISE = 7.6, SUNSET = 15.9;

export function skyAt(hour: number): SkyState {
  const h = ((hour % 24) + 24) % 24;
  let top = '#000000', mid = top, low = top;
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i] as [number, string, string, string], b = KEYS[i + 1] as [number, string, string, string];
    if (h >= a[0] && h <= b[0]) {
      const t = smooth((h - a[0]) / (b[0] - a[0]));
      top = mixHex(a[1], b[1], t);
      mid = mixHex(a[2], b[2], t);
      low = mixHex(a[3], b[3], t);
      break;
    }
  }
  const n = track(NIGHT, h), warm = track(WARMK, h);
  const sun = (h - SUNRISE) / (SUNSET - SUNRISE);
  const sunUp = clamp(Math.min(sun, 1 - sun) * 12 + 0.3);
  const moonUp = clamp((n - 0.35) * 2);
  return {
    hour: h, n, warm, top, mid, low, sun, sunUp: sun > -0.05 && sun < 1.05 ? sunUp : 0, moonUp,
    stars: clamp((n - 0.55) * 2.2),
    grade: warm > 0.05 ? '#ff9a52' : '#2b3b7a',
    gradeA: warm > 0.05 ? warm * 0.16 : n * 0.08,
  };
}

/** the hour (with minutes as a fraction) on the visitor's own clock, or one asked for with ?t=21.5 */
export function localHour(now = new Date()): number {
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
}

export function pragueTime(now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('cs-CZ', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Prague' }).format(now);
  } catch {
    return '';
  }
}

export type DayPart = 'morning' | 'day' | 'afternoon' | 'evening' | 'night';
export function dayPart(h: number): DayPart {
  if (h >= 4.5 && h < 10) return 'morning';
  if (h >= 10 && h < 12.5) return 'day';
  if (h >= 12.5 && h < 17) return 'afternoon';
  if (h >= 17 && h < 22) return 'evening';
  return 'night';
}
