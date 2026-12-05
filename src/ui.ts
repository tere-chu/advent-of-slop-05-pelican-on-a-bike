// Everything with words on it is HTML on top of the canvas: crisp at any size, readable by screen readers.

import { getLang, joke, setLang, t, type JokeId } from './i18n';
import { soundOn } from './audio';

const HEART = `<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M20 34 C4 22 1 14 3 9 C5 3 13 1 20 8 C27 1 35 3 37 9 C39 14 36 22 20 34Z" fill="#a8622f"/><path d="M20 30 C7 20 5 14 6.5 10 C8 6 14 5 20 11 C26 5 32 6 33.5 10 C35 14 33 20 20 30Z" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 2.2"/></svg>`;
const ROHLIK = `<svg viewBox="0 0 40 30" aria-hidden="true"><path d="M3 18 C6 6 34 6 37 18 C33 13 28 11 20 11 C12 11 7 13 3 18Z" fill="#efd498" stroke="#c9a65e" stroke-width="1"/><circle cx="14" cy="11" r="1" fill="#fff"/><circle cx="22" cy="9.5" r="1" fill="#fff"/><circle cx="28" cy="11.5" r="1" fill="#fff"/></svg>`;
const NUT = `<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M15 2 C8 3 4 12 4 20 C4 28 9 32 15 32 C21 32 26 28 26 20 C26 12 22 3 15 2Z" fill="#9a5f2e"/><path d="M4 20 L26 20 L23 15 L7 15Z" fill="#d9b07a"/></svg>`;

export type CardKind = 'title' | 'over' | 'win' | 'pause';
export interface Hud {
  hearts: number;
  cookies: number;
  nuts: number;
  metres: number;
  goal: number;
  best: number;
}
export interface UiHandlers {
  ride: () => void;
  again: () => void;
  endless: () => void;
  time: () => void;
  sound: () => void;
  lang: () => void;
}

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;
let handlers: UiHandlers;
let lastCard: CardKind | null = null;
let lastStats: { cookies: number; metres: number; best: number } = { cookies: 0, metres: 0, best: 0 };

export function buildUi(h: UiHandlers) {
  handlers = h;
  const app = $('#app');
  app.insertAdjacentHTML(
    'beforeend',
    `<div id="loading" class="paper-note"><span class="scissors">✂</span> <span data-t="loading"></span></div>
     <div id="hud" hidden>
       <div class="hearts" aria-label="hearts"></div>
       <div class="count"><span class="ico">${ROHLIK}</span><b id="cookies">0</b></div>
       <div class="count nuts"><span class="ico">${NUT}</span><b id="nuts">0/3</b></div>
       <div class="trip"><div class="bar"><span class="fill"></span><span class="fish">🐟</span></div><small id="trip"></small></div>
     </div>
     <div id="toast" role="status" aria-live="polite"></div>
     <div id="card" hidden></div>
     <div id="corner">
       <button id="timeBtn" class="chip" type="button"></button>
       <span class="sp"></span>
       <button id="soundBtn" class="chip" type="button"></button>
       <button id="langBtn" class="chip" type="button"></button>
     </div>`,
  );
  for (const [id, f] of [['#timeBtn', () => handlers.time()], ['#soundBtn', () => handlers.sound()], ['#langBtn', () => handlers.lang()]] as const) {
    const b = $(id);
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      f();
      b.blur();
    });
  }
  $('#card').addEventListener('pointerdown', (e) => e.stopPropagation());
  relabel();
}

export function relabel() {
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => {
    el.textContent = t(el.dataset.t as Parameters<typeof t>[0]);
  });
  $('#soundBtn').textContent = (soundOn() ? '🔔 ' : '🔕 ') + t('sound');
  $('#soundBtn').setAttribute('aria-pressed', String(soundOn()));
  $('#langBtn').textContent = getLang() === 'cs' ? 'EN' : 'CZ';
  $('#langBtn').setAttribute('aria-label', getLang() === 'cs' ? 'English' : 'Čeština');
  if (lastCard) showCard(lastCard, lastStats);
}
export function toggleLang() {
  setLang(getLang() === 'cs' ? 'en' : 'cs');
  relabel();
}

export function loading(on: boolean) {
  $('#loading').hidden = !on;
}

export function hud(on: boolean) {
  $('#hud').hidden = !on;
}

export function updateHud(s: Hud) {
  const hearts = $('.hearts');
  if (hearts.childElementCount !== Math.max(0, s.hearts)) hearts.innerHTML = Array.from({ length: Math.max(0, s.hearts) }, () => `<span class="heart">${HEART}</span>`).join('');
  $('#cookies').textContent = String(s.cookies);
  $('#nuts').textContent = `${s.nuts}/3`;
  const fill = $('.fill'), fish = $('.fish');
  if (Number.isFinite(s.goal)) {
    const f = Math.min(1, s.metres / s.goal);
    fill.style.width = `${f * 100}%`;
    fish.style.left = `${f * 100}%`;
    $('#trip').textContent = `${Math.max(0, Math.ceil(s.goal - s.metres))} ${t('metres')} ${t('toOdra')}`;
  } else {
    fill.style.width = '100%';
    fish.style.left = '100%';
    $('#trip').textContent = `${Math.floor(s.metres)} ${t('metres')} · ${t('best')} ${s.best}`;
  }
}

let toastQ: string[] = [];
let toastUntil = 0;
export function toast(text: string, now: number, urgent = false) {
  if (urgent) toastQ.unshift(text);
  else if (toastQ.length < 3) toastQ.push(text);
  pumpToast(now);
}
export const toastJoke = (id: JokeId, now: number, urgent = false) => toast(joke(id), now, urgent);
export function pumpToast(now: number) {
  const el = $('#toast');
  if (now < toastUntil) return;
  const next = toastQ.shift();
  if (!next) {
    el.classList.remove('on');
    return;
  }
  el.textContent = next;
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on');
  toastUntil = now + Math.max(3.2, next.length * 0.055);
}
export function clearToasts() {
  toastQ = [];
  toastUntil = 0;
  $('#toast').classList.remove('on');
}

export function setTimeChip(text: string) {
  $('#timeBtn').textContent = text;
}

export function showCard(kind: CardKind, stats = lastStats) {
  lastCard = kind;
  lastStats = stats;
  const card = $('#card');
  const credit = `<p class="credit">${t('credit')} · <a href="https://x.com/terechee" target="_blank" rel="noopener">@terechee</a></p>`;
  const score = `<p class="score"><b>${stats.cookies}</b> ${t('cookies')} · <b>${Math.floor(stats.metres)}</b> ${t('metres')} · ${t('best')} <b>${stats.best}</b></p>`;
  if (kind === 'title') {
    card.innerHTML = `<p class="kicker">${t('kicker')}</p><h1>${t('title')}</h1><p>${t('story')}</p><p class="how">${t('how')}</p><button class="big" id="go" type="button">${t('ride')}</button>${credit}`;
  } else if (kind === 'over') {
    card.innerHTML = `<h2>${t('overHead')}</h2><p>${t('overText')}</p>${score}<button class="big" id="go" type="button">${t('again')}</button>${credit}`;
  } else if (kind === 'win') {
    card.innerHTML = `<h2>${t('winHead')}</h2><p>${t('winText')}</p>${score}<div class="row"><button class="big" id="go" type="button">${t('again')}</button><button class="alt" id="endless" type="button">${t('endless')}</button></div>${credit}`;
  } else {
    card.innerHTML = `<h2>${t('paused')}</h2><button class="big" id="go" type="button">▶</button>`;
  }
  card.className = `card card-${kind}`;
  card.hidden = false;
  const go = card.querySelector<HTMLButtonElement>('#go');
  go?.addEventListener('click', () => (kind === 'title' || kind === 'pause' ? handlers.ride() : handlers.again()));
  card.querySelector<HTMLButtonElement>('#endless')?.addEventListener('click', () => handlers.endless());
  go?.focus({ preventScroll: true });
}
export function hideCard() {
  lastCard = null;
  $('#card').hidden = true;
}
export const cardOpen = () => !$('#card').hidden;
