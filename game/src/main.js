// Twin Lanterns — The Night Market. Two paintings hang side by side; twelve
// small things differ between them. Click a difference on either painting,
// or steer the lantern reticle with the arrow keys and press Enter. Hints
// pulse a ring around one hidden change, the magnifier doubles a circle of
// the painting, and every find lights a ring on both twins at once.
import { LEVELS, PANEL_W, PANEL_H } from './scenes.js';
import {
  ensureAudio, setMuted, isMuted,
  playFound, playWrong, playHint, playClick, playWin,
} from './audio.js';

const W = 1280;
const H = 720;
const LEFT = { x: 24, y: 92 };
const RIGHT = { x: 656, y: 92 };
const GOLD = '#f2b134';
const CREAM = '#f6e3c5';
const INK = '#241a38';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = {
  screen: 'title', // title | play | win | pause
  levelIndex: 0,
  found: new Set(),
  score: 0,
  campaignScore: 0,
  campaignCounted: new Set(),
  streak: 0,
  bestStreak: 0,
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  elapsed: 0,
  penalty: 0,
  cursor: { x: 300, y: 280, panel: 0 },
  mouse: { x: -999, y: -999, panel: -1 },
  magnifier: false,
  particles: [],
  ripples: [],
  hint: null, // { id, until }
  toast: null, // { text, until }
  shake: 0,
  unlocked: 1,
  stars: {},
  shot: null,
  lastTick: performance.now(),
};

try {
  const saved = JSON.parse(localStorage.getItem('twin-lanterns') || '{}');
  if (Number.isInteger(saved.unlocked)) state.unlocked = Math.min(LEVELS.length, Math.max(1, saved.unlocked));
  if (saved.stars && typeof saved.stars === 'object') state.stars = saved.stars;
} catch { /* private mode: play without saving */ }

function save() {
  try {
    localStorage.setItem('twin-lanterns', JSON.stringify({ unlocked: state.unlocked, stars: state.stars }));
  } catch { /* ignore */ }
}

const level = () => LEVELS[state.levelIndex];
const remaining = () => level().diffs.length - state.found.size;
const totalTime = () => state.elapsed + state.penalty;

// Each painting is rendered once to an offscreen canvas; frames then only
// composite the twins, the rings and the light, so the game stays at 60fps
// even though a scene is hundreds of painted shapes.
const paintingCache = new Map();
function painting(levelIndex, twin) {
  const key = `${levelIndex}:${twin}`;
  if (!paintingCache.has(key)) {
    const off = document.createElement('canvas');
    off.width = PANEL_W;
    off.height = PANEL_H;
    const octx = off.getContext('2d');
    const pick = (id, left, right) => (twin === 1 ? right : left);
    LEVELS[levelIndex].paint(octx, pick);
    paintingCache.set(key, off);
  }
  return paintingCache.get(key);
}

function announce(text) {
  statusEl.textContent = text;
}

function startLevel(index, keepCampaign = true) {
  state.levelIndex = index;
  state.found = new Set();
  state.score = 0;
  if (!keepCampaign) { state.campaignScore = 0; state.campaignCounted = new Set(); }
  state.streak = 0;
  state.bestStreak = 0;
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.hintsUsed = 0;
  state.elapsed = 0;
  state.penalty = 0;
  state.particles = [];
  state.ripples = [];
  state.hint = null;
  state.toast = null;
  state.cursor = { x: 300, y: 280, panel: 0 };
  state.magnifier = false;
  state.mouse = { x: -999, y: -999, panel: -1 };
  state.screen = 'play';
  announce(`${level().name}. ${level().diffs.length} differences to find.`);
}

function burst(panelX, x, y, color) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
    const speed = 40 + Math.random() * 110;
    state.particles.push({
      x: panelX + x, y: LEFT.y + y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 30,
      life: 0, ttl: 0.7 + Math.random() * 0.5, color,
    });
  }
}

function guess(x, y, panel) {
  if (state.screen !== 'play') return;
  ensureAudio();
  const diffs = level().diffs;
  // Prefer the nearest still-hidden difference inside its ring, so a click
  // in the overlap of two rings never gets swallowed by one already found.
  let nearest = null;
  let nearestDist = Infinity;
  for (const d of diffs) {
    if (state.found.has(d.id)) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r && dist < nearestDist) { nearestDist = dist; nearest = d; }
  }
  if (!nearest) {
    for (const d of diffs) {
      const dist = Math.hypot(d.x - x, d.y - y);
      if (dist < nearestDist) { nearestDist = dist; nearest = d; }
    }
  }
  const panelX = panel === 0 ? LEFT.x : RIGHT.x;
  if (nearest && nearestDist <= nearest.r && !state.found.has(nearest.id)) {
    state.found.add(nearest.id);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gained = 100 + (state.streak - 1) * 15;
    state.score += gained;
    if (state.hint && state.hint.id === nearest.id) state.hint = null;
    burst(LEFT.x, nearest.x, nearest.y, GOLD);
    burst(RIGHT.x, nearest.x, nearest.y, '#2ec4b6');
    state.toast = { text: `${nearest.label}  ·  +${gained}`, until: performance.now() + 2600 };
    playFound(state.streak);
    announce(`Found. ${nearest.label}. ${remaining()} remaining.`);
    if (remaining() === 0) finishLevel();
  } else if (nearest && nearestDist <= nearest.r && state.found.has(nearest.id)) {
    state.ripples.push({ x: panelX + x, y: LEFT.y + y, life: 0, color: 'rgba(246,227,197,0.8)' });
    playClick();
  } else {
    state.mistakes += 1;
    state.streak = 0;
    state.penalty += 3;
    state.score = Math.max(0, state.score - 25);
    state.shake = 1;
    state.ripples.push({ x: panelX + x, y: LEFT.y + y, life: 0, color: 'rgba(228,87,46,0.9)' });
    playWrong();
    announce(`Not a difference. ${remaining()} remaining, three seconds added.`);
  }
}

function useHint() {
  if (state.screen !== 'play' || state.hintsLeft <= 0 || remaining() === 0) return;
  ensureAudio();
  const hidden = level().diffs.filter((d) => !state.found.has(d.id));
  const chosen = hidden[Math.floor(Math.random() * hidden.length)];
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - 50);
  state.hint = { id: chosen.id, until: performance.now() + 2400 };
  playHint();
  announce(`Hint: watch for a pulsing ring. ${state.hintsLeft} hints left.`);
}

function starsFor() {
  const t = totalTime();
  let stars = 1;
  if (t <= level().par * 1.4 && state.mistakes <= 5) stars = 2;
  if (t <= level().par && state.mistakes <= 2 && state.hintsUsed === 0) stars = 3;
  return stars;
}

function finishLevel() {
  const timeBonus = Math.max(0, Math.round((level().par * 1.6 - totalTime()) * 2));
  state.score += timeBonus;
  // A replayed scene still shows its own score, but the campaign total
  // counts each scene once so farming the first painting cannot inflate it.
  if (!state.campaignCounted.has(state.levelIndex)) {
    state.campaignCounted.add(state.levelIndex);
    state.campaignScore += state.score;
  }
  const stars = starsFor();
  state.stars[state.levelIndex] = Math.max(state.stars[state.levelIndex] || 0, stars);
  state.unlocked = Math.max(state.unlocked, Math.min(LEVELS.length, state.levelIndex + 2));
  save();
  state.screen = 'win';
  state.winStars = stars;
  state.winBonus = timeBonus;
  playWin();
  announce(`${level().name} complete. ${stars} of 3 stars. Score ${state.score}.`);
}

// ------------------------------------------------------------------ drawing
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(str, x, y, { size = 16, color = CREAM, weight = 600, align = 'left', font = 'Georgia, serif' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function fmtTime(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const BUTTONS = [
  { id: 'hint', label: () => `Hint · ${state.hintsLeft}`, x: 884, w: 96 },
  { id: 'zoom', label: () => (state.magnifier ? 'Zoom on' : 'Zoom'), x: 988, w: 88 },
  { id: 'sound', label: () => (isMuted() ? 'Muted' : 'Sound'), x: 1084, w: 80 },
  { id: 'restart', label: () => 'Restart', x: 1172, w: 88 },
];

function drawBackground(now) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d1533');
  g.addColorStop(0.6, '#2a1c44');
  g.addColorStop(1, '#191026');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Drifting paper-lantern glow behind the frames.
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 185;
    const y = 40 + Math.sin(now / 1600 + i * 1.7) * 7;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 54);
    glow.addColorStop(0, i % 2 ? 'rgba(242,120,75,0.20)' : 'rgba(242,177,52,0.20)');
    glow.addColorStop(1, 'rgba(242,177,52,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 54, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud() {
  text('TWIN LANTERNS', 26, 30, { size: 21, color: GOLD, weight: 700 });
  text(`${state.levelIndex + 1} · ${level().name} — ${level().place}`, 26, 60, { size: 15, color: 'rgba(246,227,197,0.78)', weight: 400 });
  // The counter the whole game hangs on: big, centred, impossible to miss.
  const left = remaining();
  rr(500, 14, 196, 56, 28);
  ctx.fillStyle = left === 0 ? '#2e7d5a' : '#3a2560';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(left === 0 ? 'ALL FOUND' : `${left} LEFT`, 598, 43, { size: 30, color: '#fff3d6', weight: 800, align: 'center', font: 'Verdana, sans-serif' });
  text(`Score ${state.score}`, 724, 30, { size: 17, weight: 700 });
  text(`Time ${fmtTime(totalTime())} · par ${fmtTime(level().par)}`, 724, 58, { size: 14, color: 'rgba(246,227,197,0.78)', weight: 400 });
  if (state.streak >= 2) text(`Streak ×${state.streak}`, 724, 76, { size: 13, color: '#2ec4b6', weight: 700 });
  for (const b of BUTTONS) {
    const active = (b.id === 'zoom' && state.magnifier) || (b.id === 'hint' && state.hintsLeft === 0);
    rr(b.x, 22, b.w, 40, 20);
    ctx.fillStyle = active ? 'rgba(242,177,52,0.28)' : 'rgba(246,227,197,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,177,52,0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    text(b.label(), b.x + b.w / 2, 43, { size: 15, align: 'center', weight: 700, font: 'Verdana, sans-serif' });
  }
}

function drawPanel(panel, now) {
  const origin = panel === 0 ? LEFT : RIGHT;
  const shakeX = state.shake > 0 ? Math.sin(now / 18) * 4 * state.shake : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  // Frame with a soft drop shadow and a gold inner lip.
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  rr(origin.x - 6, origin.y - 6, PANEL_W + 12, PANEL_H + 12, 18);
  ctx.fillStyle = '#120c22';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  rr(origin.x, origin.y, PANEL_W, PANEL_H, 12);
  ctx.clip();
  ctx.drawImage(painting(state.levelIndex, panel), origin.x, origin.y);
  // Found rings burn on both twins.
  for (const d of level().diffs) {
    if (!state.found.has(d.id)) continue;
    const pulse = 1 + Math.sin(now / 420 + d.x) * 0.03;
    ctx.beginPath();
    ctx.arc(origin.x + d.x, origin.y + d.y, d.r * 0.78 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(origin.x + d.x, origin.y + d.y, d.r * 0.78 * pulse + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,243,214,0.85)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    const bx = origin.x + d.x + d.r * 0.55;
    const by = origin.y + d.y - d.r * 0.55;
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#2e7d5a';
    ctx.fill();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 5, by);
    ctx.lineTo(bx - 1.5, by + 4);
    ctx.lineTo(bx + 5.5, by - 4.5);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // Hint pulse: two expanding rings around one hidden change.
  if (state.hint && now < state.hint.until) {
    const d = level().diffs.find((item) => item.id === state.hint.id);
    if (d && !state.found.has(d.id)) {
      const phase = (now % 800) / 800;
      for (const off of [0, 0.5]) {
        const p = (phase + off) % 1;
        ctx.beginPath();
        ctx.arc(origin.x + d.x, origin.y + d.y, 14 + p * 52, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(46,196,182,${0.9 * (1 - p)})`;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  rr(origin.x, origin.y, PANEL_W, PANEL_H, 12);
  ctx.strokeStyle = 'rgba(242,177,52,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(panel === 0 ? 'FIRST PAINTING' : 'SECOND PAINTING', origin.x + PANEL_W / 2, origin.y + PANEL_H + 22,
    { size: 13, color: 'rgba(246,227,197,0.66)', align: 'center', weight: 700, font: 'Verdana, sans-serif' });
  ctx.restore();
}

function drawMagnifier() {
  if (!state.magnifier || state.mouse.panel < 0 || state.screen !== 'play') return;
  const origin = state.mouse.panel === 0 ? LEFT : RIGHT;
  const mx = state.mouse.x;
  const my = state.mouse.y;
  const px = mx - origin.x;
  const py = my - origin.y;
  const R = 112;
  const zoom = 2.1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, R, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#120c22';
  ctx.fillRect(mx - R, my - R, R * 2, R * 2);
  ctx.drawImage(
    painting(state.levelIndex, state.mouse.panel),
    px - R / zoom, py - R / zoom, (R * 2) / zoom, (R * 2) / zoom,
    mx - R, my - R, R * 2, R * 2,
  );
  // Found rings stay visible through the glass.
  for (const d of level().diffs) {
    if (!state.found.has(d.id)) continue;
    ctx.beginPath();
    ctx.arc(mx + (d.x - px) * zoom, my + (d.y - py) * zoom, d.r * 0.78 * zoom, 0, Math.PI * 2);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(mx, my, R, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx, my, R + 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(90,58,36,0.9)';
  ctx.lineWidth = 3;
  ctx.stroke();
  line2(mx + R * 0.72, my + R * 0.72, mx + R * 1.12, my + R * 1.12, '#5b3a24', 13);
}
function line2(x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawCursor(now) {
  if (state.screen !== 'play') return;
  const origin = state.cursor.panel === 0 ? LEFT : RIGHT;
  const x = origin.x + state.cursor.x;
  const y = origin.y + state.cursor.y;
  const r = 20 + Math.sin(now / 300) * 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,243,214,0.95)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r + 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(242,177,52,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    line2(x + dx * (r - 7), y + dy * (r - 7), x + dx * (r + 7), y + dy * (r + 7), 'rgba(255,243,214,0.95)', 2.6);
  }
  ctx.beginPath();
  ctx.arc(x, y, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
}

function drawFooter() {
  text('Click · Arrows+Enter · H hint · M zoom · R restart',
    26, 694, { size: 13.5, color: 'rgba(246,227,197,0.75)', weight: 400, font: 'Verdana, sans-serif' });
  // Twelve progress dots, lit as differences are found.
  const total = level().diffs.length;
  const startX = 640 - (total - 1) * 15;
  level().diffs.forEach((d, i) => {
    ctx.beginPath();
    ctx.arc(startX + i * 30, 694, 8, 0, Math.PI * 2);
    ctx.fillStyle = state.found.has(d.id) ? GOLD : 'rgba(246,227,197,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,177,52,0.6)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });
  // Level pips.
  LEVELS.forEach((lv, i) => {
    const x = 1052 + i * 42;
    const locked = i + 1 > state.unlocked;
    rr(x, 676, 34, 34, 10);
    ctx.fillStyle = i === state.levelIndex ? 'rgba(242,177,52,0.35)' : 'rgba(246,227,197,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,177,52,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(locked ? '·' : String(i + 1), x + 17, 694, { size: 16, align: 'center', weight: 700, font: 'Verdana, sans-serif', color: locked ? 'rgba(246,227,197,0.4)' : CREAM });
    const stars = state.stars[i] || 0;
    if (stars) text('★'.repeat(stars), x + 17, 664, { size: 10, align: 'center', color: GOLD, weight: 400 });
  });
}

function drawToast(now) {
  if (!state.toast || now > state.toast.until) return;
  const fade = Math.min(1, (state.toast.until - now) / 500);
  ctx.globalAlpha = fade;
  ctx.font = '600 17px Georgia, serif';
  const w = ctx.measureText(state.toast.text).width + 44;
  rr(640 - w / 2, 618, w, 38, 19);
  ctx.fillStyle = 'rgba(24,16,44,0.88)';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(state.toast.text, 640, 638, { size: 17, align: 'center', color: '#fff3d6' });
  ctx.globalAlpha = 1;
}

function overlayPanel(w, h) {
  ctx.fillStyle = 'rgba(14,9,28,0.72)';
  ctx.fillRect(0, 0, W, H);
  rr(640 - w / 2, 360 - h / 2, w, h, 24);
  const g = ctx.createLinearGradient(0, 360 - h / 2, 0, 360 + h / 2);
  g.addColorStop(0, '#33224d');
  g.addColorStop(1, '#241a38');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}
function bigButton(label, x, y, w, primary = true) {
  rr(x, y, w, 52, 26);
  ctx.fillStyle = primary ? GOLD : 'rgba(246,227,197,0.12)';
  ctx.fill();
  text(label, x + w / 2, y + 27, { size: 19, align: 'center', weight: 800, font: 'Verdana, sans-serif', color: primary ? INK : CREAM });
  return { x, y, w, h: 52 };
}

let titleButtons = [];
let winButtons = [];

function drawTitle() {
  overlayPanel(640, 452);
  text('TWIN LANTERNS', 640, 196, { size: 52, color: GOLD, weight: 800, align: 'center' });
  text('The Night Market', 640, 240, { size: 26, align: 'center', color: CREAM });
  const lines = [
    'Two paintings hang side by side, lit by the same lanterns —',
    'but twelve small things differ between them.',
    'Click each difference on either painting. Wrong guesses',
    'cost points and seconds; hints and the magnifier are yours.',
    'Five scenes, from the market lane to the glasshouse.',
  ];
  lines.forEach((line, i) => text(line, 640, 292 + i * 27, { size: 17.5, align: 'center', weight: 400 }));
  titleButtons = [bigButton('Light the lanterns', 640 - 150, 452, 300)];
  text('Mouse or arrows + Enter · H hint · M magnifier', 640, 540,
    { size: 14, align: 'center', color: 'rgba(246,227,197,0.7)', weight: 400, font: 'Verdana, sans-serif' });
}

function drawWin() {
  overlayPanel(560, 430);
  const last = state.levelIndex === LEVELS.length - 1;
  text(last ? 'Every lantern lit' : 'Scene complete', 640, 226, { size: 40, color: GOLD, weight: 800, align: 'center' });
  text(level().name, 640, 266, { size: 21, align: 'center' });
  for (let i = 0; i < 3; i++) {
    text(i < (state.winStars || 1) ? '★' : '☆', 588 + i * 52, 318,
      { size: 44, align: 'center', color: i < (state.winStars || 1) ? GOLD : 'rgba(246,227,197,0.35)', weight: 400 });
  }
  const rows = [
    `Time ${fmtTime(totalTime())} (par ${fmtTime(level().par)})`,
    `Mistakes ${state.mistakes} · Hints ${state.hintsUsed} · Best streak ×${state.bestStreak}`,
    `Time bonus +${state.winBonus || 0}`,
    `Scene score ${state.score} · Campaign ${state.campaignScore}`,
  ];
  rows.forEach((row, i) => text(row, 640, 368 + i * 30, { size: 17.5, align: 'center', weight: 400 }));
  winButtons = [];
  if (!last) winButtons.push({ id: 'next', ...bigButton('Next scene', 640 - 230, 500, 210) });
  winButtons.push({ id: 'replay', ...bigButton(last ? 'Play it again' : 'Replay', last ? 640 - 230 : 640 + 20, 500, 210, last) });
  if (last) winButtons.push({ id: 'title', ...bigButton('Title', 640 + 20, 500, 210, false) });
}

function drawPause() {
  overlayPanel(420, 240);
  text('Paused', 640, 320, { size: 38, color: GOLD, weight: 800, align: 'center' });
  text('The lanterns wait. Press P or click to go on.', 640, 368, { size: 16.5, align: 'center', weight: 400 });
  text(`${remaining()} differences still hidden`, 640, 402, { size: 16.5, align: 'center', weight: 400, color: 'rgba(246,227,197,0.75)' });
}

function draw(now) {
  drawBackground(now);
  drawPanel(0, now);
  drawPanel(1, now);
  drawHud();
  drawFooter();
  // Particles and ripples ride above the paintings.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.ttl);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of state.ripples) {
    ctx.beginPath();
    ctx.arc(r.x, r.y, 8 + r.life * 64, 0, Math.PI * 2);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    // A small cross marks the wrong spot.
    if (r.life < 0.45) {
      line2(r.x - 8, r.y - 8, r.x + 8, r.y + 8, r.color, 3.4);
      line2(r.x + 8, r.y - 8, r.x - 8, r.y + 8, r.color, 3.4);
    }
  }
  drawMagnifier();
  drawCursor(now);
  drawToast(now);
  if (state.screen === 'title') drawTitle();
  if (state.screen === 'win') drawWin();
  if (state.screen === 'pause') drawPause();
}

function frame(now) {
  const dt = Math.min(0.05, (now - state.lastTick) / 1000);
  state.lastTick = now;
  if (state.screen === 'play' && !state.shot) state.elapsed += dt;
  state.shake = Math.max(0, state.shake - dt * 3.2);
  state.particles = state.particles.filter((p) => (p.life += dt) < p.ttl);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 130 * dt;
  }
  state.ripples = state.ripples.filter((r) => (r.life += dt) < 0.6);
  draw(state.shot ? 100000 : now);
  requestAnimationFrame(frame);
}

// -------------------------------------------------------------------- input
function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}
function panelAt(x, y) {
  for (const [panel, origin] of [[0, LEFT], [1, RIGHT]]) {
    if (x >= origin.x && x <= origin.x + PANEL_W && y >= origin.y && y <= origin.y + PANEL_H) {
      return { panel, px: x - origin.x, py: y - origin.y };
    }
  }
  return null;
}
function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + (rect.h || 40);
}

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toGame(event);
  const found = panelAt(x, y);
  state.mouse = { x, y, panel: found ? found.panel : -1 };
  if (found) state.cursor = { x: found.px, y: found.py, panel: found.panel };
});

canvas.addEventListener('pointerdown', (event) => {
  canvas.focus();
  ensureAudio();
  const { x, y } = toGame(event);
  if (state.screen === 'title') {
    if (titleButtons.some((b) => hit(b, x, y))) { playClick(); startLevel(0, false); }
    return;
  }
  if (state.screen === 'pause') { state.screen = 'play'; return; }
  if (state.screen === 'win') {
    const button = winButtons.find((b) => hit(b, x, y));
    if (!button) return;
    playClick();
    if (button.id === 'next') startLevel(state.levelIndex + 1);
    else if (button.id === 'replay') startLevel(state.levelIndex);
    else state.screen = 'title';
    return;
  }
  for (const b of BUTTONS) {
    if (hit({ x: b.x, y: 22, w: b.w, h: 40 }, x, y)) {
      if (b.id === 'hint') useHint();
      else if (b.id === 'zoom') { state.magnifier = !state.magnifier; playClick(); }
      else if (b.id === 'sound') { setMuted(!isMuted()); if (!isMuted()) playClick(); }
      else if (b.id === 'restart') { playClick(); startLevel(state.levelIndex); }
      return;
    }
  }
  // Level pips in the footer.
  for (let i = 0; i < LEVELS.length; i++) {
    if (hit({ x: 1052 + i * 42, y: 676, w: 34, h: 34 }, x, y) && i + 1 <= state.unlocked) {
      playClick();
      startLevel(i);
      return;
    }
  }
  const found = panelAt(x, y);
  if (found) {
    state.cursor = { x: found.px, y: found.py, panel: found.panel };
    guess(found.px, found.py, found.panel);
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) event.preventDefault();
  ensureAudio();
  if (state.screen === 'title') {
    if (key === 'Enter' || key === ' ') startLevel(0, false);
    return;
  }
  if (state.screen === 'win') {
    if (key === 'Enter' || key === ' ') {
      if (state.levelIndex < LEVELS.length - 1) startLevel(state.levelIndex + 1);
      else state.screen = 'title';
    }
    return;
  }
  if (key === 'p' || key === 'P' || key === 'Escape') {
    state.screen = state.screen === 'pause' ? 'play' : 'pause';
    return;
  }
  if (state.screen !== 'play') return;
  const step = event.shiftKey ? 4 : 16;
  if (key === 'ArrowLeft') state.cursor.x = Math.max(0, state.cursor.x - step);
  else if (key === 'ArrowRight') state.cursor.x = Math.min(PANEL_W, state.cursor.x + step);
  else if (key === 'ArrowUp') state.cursor.y = Math.max(0, state.cursor.y - step);
  else if (key === 'ArrowDown') state.cursor.y = Math.min(PANEL_H, state.cursor.y + step);
  else if (key === 'Tab') {
    event.preventDefault();
    state.cursor.panel = state.cursor.panel === 0 ? 1 : 0;
  } else if (key === 'Enter' || key === ' ') guess(state.cursor.x, state.cursor.y, state.cursor.panel);
  else if (key === 'h' || key === 'H') useHint();
  else if (key === 'm' || key === 'M') state.magnifier = !state.magnifier;
  else if (key === 'r' || key === 'R') startLevel(state.levelIndex);
  else if (key === 's' || key === 'S') setMuted(!isMuted());
  else if (/^[1-5]$/.test(key)) {
    const index = Number(key) - 1;
    if (index + 1 <= state.unlocked) startLevel(index);
  }
});

// ------------------------------------------------------- screenshot staging
// ?shot=1..4 plays the real game forward to a fixed moment — real guesses
// through the same guess() path a player uses — so screenshots are honest
// renders of play, with the clock held still for a repeatable frame.
function stageShot(name) {
  const plans = {
    1: { level: 0, find: ['moon', 'lantern', 'signStar', 'balloon', 'catHat'], time: 74, cursor: [428, 128, 1], toast: 'The cat lost its tiny hat  ·  +160' },
    2: { level: 1, find: ['lighthouse', 'sailPatch', 'buoy'], time: 58, cursor: [398, 142, 0], hint: 'gull', toast: 'The sail gained a patch  ·  +130' },
    3: { level: 2, find: ['smoke', 'treeStar', 'scarf', 'sled', 'birdhouse', 'window'], time: 96, cursor: [416, 350, 1], toast: 'The sled changed colour  ·  +175' },
    4: { level: 4, find: ['butterfly', 'rose', 'sunflower', 'goldfish'], time: 83, cursor: [372, 252, 0], magnifier: [372, 252, 0], toast: 'A goldfish appeared in the fountain  ·  +145' },
  };
  const plan = plans[name];
  if (!plan) return;
  state.shot = name;
  state.unlocked = LEVELS.length;
  startLevel(plan.level, false);
  state.screen = 'play';
  for (const id of plan.find) {
    const d = level().diffs.find((item) => item.id === id);
    if (d) guess(d.x, d.y, 0);
  }
  state.particles = [];
  state.ripples = [];
  state.elapsed = plan.time;
  state.penalty = 0;
  state.cursor = { x: plan.cursor[0], y: plan.cursor[1], panel: plan.cursor[2] };
  state.toast = { text: plan.toast, until: Number.MAX_SAFE_INTEGER };
  if (plan.hint) {
    state.hintsLeft = 2;
    state.hint = { id: plan.hint, until: Number.MAX_SAFE_INTEGER };
  }
  if (plan.magnifier) {
    state.magnifier = true;
    const origin = plan.magnifier[2] === 0 ? LEFT : RIGHT;
    state.mouse = { x: origin.x + plan.magnifier[0], y: origin.y + plan.magnifier[1], panel: plan.magnifier[2] };
  }
}

const params = new URLSearchParams(location.search);
if (params.has('shot')) stageShot(params.get('shot'));
else if (params.has('level')) {
  const index = Math.min(LEVELS.length - 1, Math.max(0, Number(params.get('level')) - 1 || 0));
  state.unlocked = LEVELS.length;
  startLevel(index, false);
}

// A small handle for play-testing: the same state the player sees.
window.__twin = {
  state,
  guess,
  startLevel,
  remaining,
  levels: LEVELS.map((lv) => ({ name: lv.name, diffs: lv.diffs.map((d) => d.id) })),
};

canvas.focus();
requestAnimationFrame(frame);
