// Sounds made on the spot with Web Audio: a music box playing Jingle Bells (James Lord Pierpont, 1857, public
// domain), sleigh bells, and little noises for jumps, cookies and bumps. Nothing is downloaded.

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let on = true;
let musicTimer = 0;
let nextNote = 0;
let step = 0;

try {
  on = localStorage.getItem('kapr-sound') !== 'off';
} catch {
  /* private mode */
}

export const soundOn = () => on;

function ctx(): AudioContext | null {
  if (!ac) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = on ? 0.55 : 0;
    master.connect(ac.destination);
    musicGain = ac.createGain();
    musicGain.gain.value = 0.32;
    musicGain.connect(master);
  }
  if (ac.state === 'suspended') void ac.resume();
  return ac;
}

export function setSound(v: boolean) {
  on = v;
  try {
    localStorage.setItem('kapr-sound', v ? 'on' : 'off');
  } catch {
    /* private mode */
  }
  const a = ctx();
  if (a && master) master.gain.setTargetAtTime(v ? 0.55 : 0, a.currentTime, 0.05);
}

/** call from a click or key press: browsers only let sound start after one */
export function wake() {
  ctx();
}

function tone(f: number, t0: number, dur: number, vol: number, type: OscillatorType = 'sine', dest?: AudioNode, f1?: number) {
  const a = ac, m = dest ?? master;
  if (!a || !m) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(m);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
function noise(t0: number, dur: number, vol: number, hp = 4000, dest?: AudioNode) {
  const a = ac, m = dest ?? master;
  if (!a || !m) return;
  const len = Math.ceil(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf;
  f.type = hp > 0 ? 'highpass' : 'lowpass';
  f.frequency.value = Math.abs(hp);
  g.gain.value = vol;
  s.connect(f).connect(g).connect(m);
  s.start(t0);
}
const bell = (f: number, t0: number, vol = 0.18, dest?: AudioNode) => {
  tone(f, t0, 0.9, vol, 'sine', dest);
  tone(f * 2.76, t0, 0.35, vol * 0.35, 'sine', dest);
  tone(f * 5.4, t0, 0.12, vol * 0.12, 'sine', dest);
};

export function sfx(kind: 'jump' | 'jump2' | 'cookie' | 'hit' | 'piglet' | 'nut' | 'win' | 'splash' | 'start') {
  const a = ctx();
  if (!a || !on) return;
  const t = a.currentTime + 0.01;
  switch (kind) {
    case 'jump':
      tone(330, t, 0.16, 0.16, 'triangle', undefined, 620);
      break;
    case 'jump2':
      tone(520, t, 0.16, 0.14, 'triangle', undefined, 980);
      break;
    case 'cookie':
      bell(1318.5, t, 0.12);
      bell(1975.5, t + 0.05, 0.07);
      break;
    case 'nut':
      bell(1046.5, t, 0.12);
      break;
    case 'hit':
      tone(140, t, 0.3, 0.32, 'sine', undefined, 60);
      noise(t, 0.18, 0.2, -900);
      break;
    case 'piglet':
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(f, t + i * 0.07, 0.12));
      break;
    case 'win':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, t + i * 0.12, 0.16));
      [523.25, 659.25, 783.99].forEach((f) => bell(f, t + 0.6, 0.1));
      break;
    case 'splash':
      noise(t, 0.6, 0.35, -2200);
      noise(t + 0.05, 0.4, 0.12, 3000);
      break;
    case 'start':
      for (let i = 0; i < 6; i++) noise(t + i * 0.06, 0.08, 0.07, 6000);
      break;
  }
}

// ------------------------------------------------------------------ the music box
const N: Record<string, number> = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99, g: 392.0 };
// chorus of Jingle Bells: [note, beats]
const SONG: [string, number][] = [
  ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['G', 1], ['C', 1.5], ['D', 0.5], ['E', 4],
  ['F', 1], ['F', 1], ['F', 1.5], ['F', 0.5], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5], ['E', 1], ['D', 1], ['D', 1], ['E', 1], ['D', 2], ['G', 2],
  ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['G', 1], ['C', 1.5], ['D', 0.5], ['E', 4],
  ['F', 1], ['F', 1], ['F', 1], ['F', 1], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5], ['G', 1], ['G', 1], ['F', 1], ['D', 1], ['C', 4],
];
const BASS = [130.81, 130.81, 130.81, 130.81, 174.61, 130.81, 196.0, 196.0, 130.81, 130.81, 130.81, 130.81, 174.61, 130.81, 196.0, 130.81];
const BEAT = 0.34;
let songBeat = 0;

export function music(play: boolean) {
  const a = ctx();
  if (!a) return;
  window.clearInterval(musicTimer);
  if (!play) return;
  step = 0;
  songBeat = 0;
  nextNote = a.currentTime + 0.1;
  musicTimer = window.setInterval(() => {
    if (!ac || !musicGain) return;
    while (nextNote < ac.currentTime + 0.4) {
      const [n, b] = SONG[step % SONG.length] as [string, number];
      const f = N[n] ?? 523.25;
      if (on) {
        bell(f, nextNote, 0.16, musicGain);
        const beatInSong = songBeat % 64;
        if (Number.isInteger(beatInSong)) {
          if (beatInSong % 4 === 0) tone(BASS[Math.floor(beatInSong / 4)] ?? 130.81, nextNote, 0.6, 0.12, 'triangle', musicGain);
          noise(nextNote, 0.06, 0.035, 7000, musicGain);
        }
      }
      nextNote += b * BEAT;
      songBeat += b;
      step++;
    }
  }, 100);
}
