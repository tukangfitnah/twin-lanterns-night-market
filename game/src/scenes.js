// The five painted scenes of Twin Lanterns. Every picture is drawn from code
// primitives on a 600x560 panel; the right-hand twin is the same painting
// with twelve small changes switched on. A difference is named once in the
// level's list (where it sits, how generous its click ring is) and the
// painter asks pick(id, leftValue, rightValue) at the exact spot it changes,
// so the art and the answer key can never drift apart.

export const PANEL_W = 600;
export const PANEL_H = 560;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circ(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ell(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, width = 3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}
function star(ctx, x, y, r, fill, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
// Deterministic scatter so both twins share every speck of texture.
function scatter(seed, count, x0, y0, x1, y1) {
  let s = seed >>> 0;
  const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const out = [];
  for (let i = 0; i < count; i++) out.push([x0 + next() * (x1 - x0), y0 + next() * (y1 - y0), next()]);
  return out;
}
function sparkleField(ctx, seed, count, y1, color) {
  for (const [x, y, t] of scatter(seed, count, 8, 8, PANEL_W - 8, y1)) {
    ctx.globalAlpha = 0.35 + t * 0.6;
    circ(ctx, x, y, 1 + t * 1.8, color);
  }
  ctx.globalAlpha = 1;
}
function lantern(ctx, x, y, r, body, rib = 'rgba(90,30,20,0.35)') {
  ell(ctx, x, y, r * 0.82, r, body);
  ctx.strokeStyle = rib;
  ctx.lineWidth = 1.6;
  for (const f of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(f) * r * 0.82 + 1, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  rr(ctx, x - r * 0.34, y - r - 4, r * 0.68, 6, 2); ctx.fillStyle = '#5b3a24'; ctx.fill();
  rr(ctx, x - r * 0.34, y + r - 2, r * 0.68, 6, 2); ctx.fill();
  line(ctx, x, y + r + 4, x, y + r + 14, '#e8b64c', 2.5);
  circ(ctx, x, y + r + 17, 3, '#e8b64c');
  const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,205,110,0.35)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  circ(ctx, x, y, r * 2.6);
  ctx.fill();
}
function person(ctx, x, y, s, coat, skin = '#f2c49b', hat = null) {
  // y is the ground line; s is overall height in pixels.
  ell(ctx, x, y - 2, s * 0.24, 5, 'rgba(0,0,0,0.18)');
  poly(ctx, [[x - s * 0.17, y], [x - s * 0.11, y - s * 0.58], [x + s * 0.11, y - s * 0.58], [x + s * 0.17, y]], coat);
  circ(ctx, x, y - s * 0.72, s * 0.14, skin);
  ctx.beginPath();
  ctx.arc(x, y - s * 0.74, s * 0.145, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fillStyle = '#3a2a20';
  ctx.fill();
  if (hat) {
    ell(ctx, x, y - s * 0.83, s * 0.22, s * 0.05, hat);
    rr(ctx, x - s * 0.12, y - s * 0.97, s * 0.24, s * 0.15, 4);
    ctx.fillStyle = hat;
    ctx.fill();
  }
  line(ctx, x - s * 0.12, y - s * 0.52, x - s * 0.24, y - s * 0.26, coat, s * 0.09);
  line(ctx, x + s * 0.12, y - s * 0.52, x + s * 0.24, y - s * 0.26, coat, s * 0.09);
}
function cat(ctx, x, y, s, fur, patch = null) {
  ell(ctx, x, y - 2, s * 0.5, 5, 'rgba(0,0,0,0.18)');
  ell(ctx, x, y - s * 0.34, s * 0.42, s * 0.36, fur);
  circ(ctx, x + s * 0.3, y - s * 0.72, s * 0.3, fur);
  poly(ctx, [[x + s * 0.08, y - s * 0.92], [x + s * 0.16, y - s * 1.18], [x + s * 0.34, y - s * 0.95]], fur);
  poly(ctx, [[x + s * 0.36, y - s * 0.95], [x + s * 0.52, y - s * 1.16], [x + s * 0.56, y - s * 0.88]], fur);
  if (patch) ell(ctx, x - s * 0.12, y - s * 0.42, s * 0.2, s * 0.16, patch, 0.5);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.4, y - s * 0.3);
  ctx.quadraticCurveTo(x - s * 0.85, y - s * 0.55, x - s * 0.72, y - s * 1.0);
  ctx.strokeStyle = fur;
  ctx.lineWidth = s * 0.14;
  ctx.lineCap = 'round';
  ctx.stroke();
  circ(ctx, x + s * 0.4, y - s * 0.74, s * 0.045, '#26202a');
  circ(ctx, x + s * 0.58, y - s * 0.72, s * 0.04, '#e58aa5');
}
function bird(ctx, x, y, s, color) {
  ell(ctx, x, y, s * 0.55, s * 0.36, color, -0.25);
  circ(ctx, x + s * 0.5, y - s * 0.3, s * 0.28, color);
  poly(ctx, [[x + s * 0.74, y - s * 0.32], [x + s * 1.05, y - s * 0.2], [x + s * 0.72, y - s * 0.12]], '#e8a13c');
  poly(ctx, [[x - s * 0.45, y - s * 0.05], [x - s * 1.0, y - s * 0.42], [x - s * 0.85, y + s * 0.18]], color);
  circ(ctx, x + s * 0.56, y - s * 0.36, s * 0.06, '#1d1a24');
  line(ctx, x, y + s * 0.34, x, y + s * 0.62, '#8a6a3a', 2);
  line(ctx, x + s * 0.2, y + s * 0.34, x + s * 0.2, y + s * 0.62, '#8a6a3a', 2);
}
function pine(ctx, x, y, h, green, snow = null) {
  rr(ctx, x - 5, y - h * 0.16, 10, h * 0.16, 3);
  ctx.fillStyle = '#5b3a24';
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const w = h * (0.52 - i * 0.12);
    const base = y - h * (0.12 + i * 0.27);
    poly(ctx, [[x - w / 2, base], [x + w / 2, base], [x, base - h * 0.42]], green);
    if (snow) {
      poly(ctx, [[x - w * 0.22, base - h * 0.24], [x + w * 0.22, base - h * 0.24], [x, base - h * 0.42]], snow);
    }
  }
}
function cloud(ctx, x, y, s, fill) {
  ell(ctx, x, y, s, s * 0.34, fill);
  ell(ctx, x - s * 0.55, y + s * 0.08, s * 0.62, s * 0.27, fill);
  ell(ctx, x + s * 0.55, y + s * 0.06, s * 0.66, s * 0.29, fill);
  ell(ctx, x + s * 0.05, y - s * 0.22, s * 0.58, s * 0.32, fill);
}
function vignette(ctx, color = 'rgba(10,6,24,0.20)') {
  const g = ctx.createRadialGradient(300, 270, 240, 300, 280, 470);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

// ---------------------------------------------------------------- level one
function paintMarket(ctx, pick) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, PANEL_H, [[0, '#1b1740'], [0.45, '#37245e'], [0.75, '#6b3560'], [1, '#2a1c38']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  sparkleField(ctx, 1101, 90, 230, '#ffe9b8');
  // Moon: a crescent on the left, whole on the right.
  circ(ctx, 508, 66, 30, '#f7e3ae');
  if (!pick('moon', false, true)) circ(ctx, 522, 56, 26, '#221a47');
  circ(ctx, 498, 58, 5, 'rgba(190,160,90,0.35)');
  circ(ctx, 516, 78, 4, 'rgba(190,160,90,0.3)');
  // Rooftops behind the stalls.
  const roofs = [[-10, 196, 150, '#241a3e'], [128, 172, 170, '#2c1f49'], [286, 202, 160, '#241a3e'], [432, 164, 180, '#2c1f49']];
  for (const [x, y, w, c] of roofs) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, 240);
    poly(ctx, [[x - 8, y + 4], [x + w / 2, y - 34], [x + w + 8, y + 4]], '#191230');
  }
  // One lit window goes dark in the twin.
  const windows = [[38, 226], [86, 262], [176, 214], [228, 252], [330, 238], [382, 272], [478, 208], [536, 248]];
  windows.forEach(([x, y], i) => {
    const lit = i === 0 ? pick('window', true, false) : i % 3 !== 2;
    rr(ctx, x, y, 22, 30, 3);
    ctx.fillStyle = lit ? '#ffca6a' : '#17112c';
    ctx.fill();
    line(ctx, x + 11, y, x + 11, y + 30, 'rgba(60,35,20,0.55)', 2);
  });
  // Rooftop flag changes colour.
  line(ctx, 520, 132, 520, 96, '#0f0b22', 4);
  poly(ctx, [[520, 96], [556, 106], [520, 118]], pick('flag', '#e4572e', '#2ec4b6'));
  // Two strings of lanterns sagging across the lane.
  const strings = [
    { y: 96, sag: 44, colors: ['#e4572e', '#f2b134', '#e4572e', '#f2784b', '#f2b134', '#e4572e', '#f2784b'] },
    { y: 150, sag: 38, colors: ['#f2b134', '#e4572e', '#f2784b', '#e4572e', '#f2b134', '#f2784b', '#e4572e'] },
  ];
  strings.forEach((str, si) => {
    ctx.beginPath();
    ctx.moveTo(-6, str.y);
    ctx.quadraticCurveTo(300, str.y + str.sag * 2, 606, str.y - 6);
    ctx.strokeStyle = 'rgba(12,8,28,0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    str.colors.forEach((color, i) => {
      const t = (i + 0.5) / str.colors.length;
      const x = -6 + t * 612;
      const y = (1 - t) * (1 - t) * str.y + 2 * (1 - t) * t * (str.y + str.sag * 2) + t * t * (str.y - 6);
      line(ctx, x, y, x, y + 12, 'rgba(12,8,28,0.8)', 2);
      const body = si === 0 && i === 3 ? pick('lantern', color, '#2ec4b6') : color;
      lantern(ctx, x, y + 30, 17, body);
    });
  });
  // A bird perched on the upper wire, gone in the twin.
  if (pick('bird', true, false)) bird(ctx, 428, 128, 17, '#4a3a6e');
  // Ground: cobbled lane with warm pools of light.
  ctx.fillStyle = grad(ctx, 0, 420, 0, PANEL_H, [[0, '#3d2a4a'], [1, '#241832']]);
  ctx.fillRect(0, 420, PANEL_W, 140);
  for (const [x, y, t] of scatter(2202, 70, 6, 428, 594, 552)) {
    ell(ctx, x, y, 12 + t * 16, 4 + t * 4, 'rgba(255,190,120,0.07)');
  }
  ell(ctx, 300, 486, 290, 44, 'rgba(255,176,92,0.10)');
  // Three stalls.
  stall(ctx, 26, 300, 168, '#c94f38', '#f6e3c5', pick, 'left');
  stall(ctx, 216, 288, 176, '#2e7d74', '#f6e3c5', pick, 'mid');
  stall(ctx, 412, 302, 164, '#7a4a9e', '#f6e3c5', pick, 'right');
  // Shoppers in the lane.
  person(ctx, 196, 512, 96, '#31556e', '#e8b48c', '#e4572e');
  // A child's balloon changes colour.
  line(ctx, 238, 452, 222, 398, 'rgba(240,230,210,0.8)', 1.6);
  ell(ctx, 220, 374, 19, 24, pick('balloon', '#e4572e', '#f2b134'));
  poly(ctx, [[216, 396], [224, 396], [220, 404]], pick('balloon', '#c7431f', '#d99a1f'));
  person(ctx, 244, 514, 66, '#c94f7c', '#f2c49b');
  person(ctx, 404, 518, 100, '#4a6741', '#c98d64', '#f2b134');
  // An umbrella over the right-hand shopper changes colour.
  ctx.beginPath();
  ctx.arc(540, 438, 46, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = pick('umbrella', '#31556e', '#c94f7c');
  ctx.fill();
  for (const dx of [-30, -10, 10, 30]) line(ctx, 540, 392, 540 + dx, 438, 'rgba(255,255,255,0.25)', 2);
  line(ctx, 540, 392, 540, 496, '#2a2036', 4);
  person(ctx, 540, 520, 92, '#8a5a2b', '#f2c49b');
  // Cat on a crate, wearing a tiny hat only in one picture.
  rr(ctx, 438, 478, 64, 44, 4); ctx.fillStyle = '#7a5230'; ctx.fill();
  line(ctx, 438, 492, 502, 492, 'rgba(50,30,16,0.6)', 3);
  line(ctx, 438, 508, 502, 508, 'rgba(50,30,16,0.6)', 3);
  cat(ctx, 468, 480, 40, '#e8913a', '#f6e3c5');
  if (pick('catHat', true, false)) {
    ell(ctx, 482, 442, 15, 4, '#2e7d74');
    rr(ctx, 473, 428, 18, 15, 3); ctx.fillStyle = '#2e7d74'; ctx.fill();
    rr(ctx, 473, 438, 18, 5, 2); ctx.fillStyle = '#f2b134'; ctx.fill();
  }
  // A steaming bowl on a foreground table changes colour.
  rr(ctx, 96, 512, 108, 10, 4); ctx.fillStyle = '#5b3a24'; ctx.fill();
  line(ctx, 108, 522, 104, 552, '#4a2e1c', 6);
  line(ctx, 192, 522, 196, 552, '#4a2e1c', 6);
  ctx.beginPath();
  ctx.arc(150, 492, 34, 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.closePath();
  ctx.fillStyle = pick('bowl', '#2e7d74', '#c94f38');
  ctx.fill();
  ell(ctx, 150, 492, 34, 8, '#f6e3c5');
  ell(ctx, 150, 492, 27, 6, '#e8a13c');
  for (const dx of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.moveTo(150 + dx, 478);
    ctx.quadraticCurveTo(144 + dx, 464, 152 + dx, 452);
    ctx.strokeStyle = 'rgba(246,227,197,0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  vignette(ctx);
}
function stall(ctx, x, y, w, awning, cream, pick, which) {
  // Counter and posts.
  rr(ctx, x + 8, y + 108, w - 16, 66, 5); ctx.fillStyle = '#6e4525'; ctx.fill();
  rr(ctx, x + 8, y + 108, w - 16, 12, 5); ctx.fillStyle = '#8a5a2b'; ctx.fill();
  line(ctx, x + 14, y + 34, x + 14, y + 174, '#4a2e1c', 7);
  line(ctx, x + w - 14, y + 34, x + w - 14, y + 174, '#4a2e1c', 7);
  // Striped awning; the left stall loses a stripe in the twin.
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    const sx = x + (w / stripes) * i;
    const lost = which === 'left' && i === 2 && pick('awning', false, true);
    ctx.fillStyle = lost ? cream : i % 2 === 0 ? awning : cream;
    poly(ctx, [[sx, y + 36], [sx + w / stripes, y + 36], [sx + w / stripes - 6, y], [sx + 6, y]], ctx.fillStyle);
    circ(ctx, sx + w / stripes / 2, y + 37, w / stripes / 2 - 1, ctx.fillStyle);
  }
  // Hanging sign; the left stall's star vanishes in the twin.
  if (which === 'left') {
    rr(ctx, x + 52, y - 44, 64, 40, 6); ctx.fillStyle = '#33224d'; ctx.fill();
    ctx.strokeStyle = '#f2b134'; ctx.lineWidth = 2.5; ctx.stroke();
    if (pick('signStar', true, false)) star(ctx, x + 84, y - 24, 13, '#f2b134');
    else circ(ctx, x + 84, y - 24, 7, '#f2b134');
  }
  // Goods on the counter.
  if (which === 'mid') {
    // A row of spice jars; one jar is missing in the twin.
    const jarColors = ['#e4572e', '#f2b134', '#7a4a9e', '#2e7d74', '#c94f7c'];
    jarColors.forEach((c, i) => {
      if (i === 2 && pick('jar', false, true)) return;
      const jx = x + 26 + i * 27;
      rr(ctx, jx, y + 72, 20, 36, 5); ctx.fillStyle = c; ctx.fill();
      rr(ctx, jx + 2, y + 64, 16, 9, 3); ctx.fillStyle = '#5b3a24'; ctx.fill();
      rr(ctx, jx + 4, y + 80, 5, 20, 2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
    });
  } else if (which === 'left') {
    for (let i = 0; i < 5; i++) {
      const fx = x + 28 + i * 27;
      circ(ctx, fx, y + 92, 12, ['#e4572e', '#f2b134', '#a8c256', '#e4572e', '#f2784b'][i]);
      circ(ctx, fx - 4, y + 87, 3.5, 'rgba(255,255,255,0.45)');
    }
    rr(ctx, x + 16, y + 100, w - 32, 10, 4); ctx.fillStyle = '#8a5a2b'; ctx.fill();
  } else {
    for (let i = 0; i < 4; i++) {
      lantern(ctx, x + 34 + i * 36, y + 84, 14, ['#f2b134', '#e4572e', '#f2784b', '#e4572e'][i]);
    }
  }
  // Warm light spilling from under the awning.
  const glow = ctx.createRadialGradient(x + w / 2, y + 80, 8, x + w / 2, y + 80, w * 0.72);
  glow.addColorStop(0, 'rgba(255,196,100,0.20)');
  glow.addColorStop(1, 'rgba(255,196,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 20, y - 10, w + 40, 210);
}

// ---------------------------------------------------------------- level two
function paintHarbor(ctx, pick) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, PANEL_H, [[0, '#7fb2d9'], [0.38, '#f6c98b'], [0.55, '#f9e3b8'], [0.58, '#3e7ea6'], [1, '#1f4e6e']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // Sun low over the water; its rays appear only in the twin.
  const sunGlow = ctx.createRadialGradient(300, 300, 10, 300, 300, 190);
  sunGlow.addColorStop(0, 'rgba(255,214,130,0.75)');
  sunGlow.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(80, 90, 440, 300);
  if (pick('sunRays', false, true)) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(ctx, 300 + Math.cos(a) * 52, 300 + Math.sin(a) * 52, 300 + Math.cos(a) * 72, 300 + Math.sin(a) * 72, '#f2a541', 5);
    }
  }
  circ(ctx, 300, 300, 44, '#ffd98a');
  circ(ctx, 300, 300, 36, '#ffe9b0');
  cloud(ctx, 118, 84, 52, 'rgba(255,244,224,0.92)');
  // The right-hand cloud grows a second puff in the twin.
  cloud(ctx, 462, 70, 44, 'rgba(255,244,224,0.9)');
  if (pick('cloud', false, true)) cloud(ctx, 520, 104, 30, 'rgba(255,244,224,0.85)');
  cloud(ctx, 300, 130, 36, 'rgba(255,238,214,0.75)');
  // Gulls; one is missing in the twin.
  const gulls = [[150, 150], [206, 122], [398, 142], [452, 168]];
  gulls.forEach(([x, y], i) => {
    if (i === 2 && pick('gull', false, true)) return;
    ctx.beginPath();
    ctx.moveTo(x - 15, y);
    ctx.quadraticCurveTo(x - 5, y - 9, x, y);
    ctx.quadraticCurveTo(x + 5, y - 9, x + 15, y);
    ctx.strokeStyle = '#33566e';
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  // Distant headland and lighthouse; its middle stripe changes colour.
  poly(ctx, [[0, 330], [90, 288], [196, 322], [210, 344], [0, 344]], '#5d7d8c');
  const lx = 104;
  poly(ctx, [[lx - 20, 300], [lx + 20, 300], [lx + 13, 196], [lx - 13, 196]], '#f6efe2');
  poly(ctx, [[lx - 17, 268], [lx + 17, 268], [lx + 15, 240], [lx - 15, 240]], pick('lighthouse', '#c94f38', '#2e7d74'));
  poly(ctx, [[lx - 14, 218], [lx + 14, 218], [lx + 13, 196], [lx - 13, 196]], '#c94f38');
  rr(ctx, lx - 16, 182, 32, 16, 3); ctx.fillStyle = '#33566e'; ctx.fill();
  circ(ctx, lx, 190, 7, '#ffd98a');
  poly(ctx, [[lx - 20, 182], [lx + 20, 182], [lx, 162]], '#c94f38');
  rr(ctx, lx - 6, 278, 12, 22, 5); ctx.fillStyle = '#33566e'; ctx.fill();
  // Water sparkle and the sun path.
  for (const [x, y, t] of scatter(3303, 110, 6, 348, 594, 540)) {
    ctx.globalAlpha = 0.18 + t * 0.4;
    line(ctx, x, y, x + 12 + t * 22, y, '#cfe8f2', 2.4);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 16; i++) {
    const y = 352 + i * 12;
    const w = 26 + i * 7 + ((i * 37) % 23);
    ell(ctx, 300 + ((i * 53) % 31) - 15, y, w, 3.2, 'rgba(255,205,120,0.5)');
  }
  // Boats. The near sail gains a patch in the twin.
  boat(ctx, 238, 392, 1.0, '#c94f38', '#f6efe2', pick, true);
  boat(ctx, 452, 368, 0.72, '#2e7d74', '#f2d492', pick, false);
  boat(ctx, 120, 430, 0.6, '#31556e', '#f6efe2', pick, false);
  // Buoy changes colour.
  ell(ctx, 528, 452, 26, 7, 'rgba(20,50,70,0.35)');
  poly(ctx, [[512, 452], [544, 452], [536, 420], [520, 420]], pick('buoy', '#e4572e', '#f2b134'));
  rr(ctx, 518, 434, 20, 7, 3); ctx.fillStyle = '#f6efe2'; ctx.fill();
  circ(ctx, 528, 414, 6, '#ffd98a');
  line(ctx, 528, 420, 528, 414, '#33566e', 3);
  // Wooden dock in the foreground.
  poly(ctx, [[0, 560], [0, 486], [330, 462], [420, 560]], '#7a5230');
  for (let i = 0; i < 7; i++) {
    line(ctx, 6 + i * 6, 492 + i * 11, 330 - i * 2, 468 + i * 13, 'rgba(50,30,16,0.45)', 3);
  }
  for (const px of [40, 150, 268]) {
    rr(ctx, px, 470, 14, 90, 4); ctx.fillStyle = '#5b3a24'; ctx.fill();
  }
  // Fisherman; his hat changes colour.
  person(ctx, 196, 500, 104, '#e8a13c', '#c98d64', pick('hat', '#c94f38', '#31556e'));
  line(ctx, 216, 452, 292, 398, '#4a2e1c', 3.5);
  line(ctx, 292, 398, 292, 452, 'rgba(240,248,250,0.85)', 1.6);
  circ(ctx, 292, 456, 4, '#e4572e');
  // Crates; a fish tail pokes out of one only in the left picture.
  crate(ctx, 56, 470, 74);
  crate(ctx, 70, 420, 62);
  if (pick('fish', true, false)) {
    poly(ctx, [[96, 424], [116, 404], [122, 428]], '#7fb2d9');
    poly(ctx, [[104, 414], [128, 410], [116, 428]], '#5d92b8');
  }
  // Coiled rope changes colour.
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(316, 516 - i * 5, 30 - i * 6, 9 - i * 1.6, 0, 0, Math.PI * 2);
    ctx.strokeStyle = pick('rope', '#c9a86a', '#2e7d74');
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // Hanging sign on a post; its anchor turns into a fish in the twin.
  line(ctx, 486, 560, 486, 452, '#4a2e1c', 8);
  rr(ctx, 440, 452, 92, 54, 7); ctx.fillStyle = '#f6efe2'; ctx.fill();
  ctx.strokeStyle = '#33566e'; ctx.lineWidth = 3; ctx.stroke();
  if (!pick('sign', false, true)) {
    circ(ctx, 486, 466, 6, '#33566e');
    line(ctx, 486, 472, 486, 496, '#33566e', 4);
    line(ctx, 470, 480, 502, 480, '#33566e', 4);
    ctx.beginPath();
    ctx.arc(486, 484, 15, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#33566e'; ctx.lineWidth = 4; ctx.stroke();
  } else {
    ell(ctx, 484, 479, 24, 12, '#3e7ea6');
    poly(ctx, [[506, 479], [522, 466], [522, 492]], '#3e7ea6');
    circ(ctx, 470, 475, 3, '#f6efe2');
  }
  // A cat watching from the dock edge; its patch vanishes in the twin.
  cat(ctx, 392, 548, 38, '#4a4a58', pick('catPatch', '#f6efe2', null));
  vignette(ctx, 'rgba(16,40,60,0.18)');
}
function boat(ctx, x, y, s, hull, sail, pick, hero) {
  ell(ctx, x, y + 26 * s, 66 * s, 8 * s, 'rgba(20,50,70,0.35)');
  line(ctx, x, y - 96 * s, x, y + 8 * s, '#4a2e1c', 5 * s);
  poly(ctx, [[x + 5 * s, y - 92 * s], [x + 5 * s, y - 6 * s], [x + 58 * s, y - 6 * s]], sail);
  poly(ctx, [[x - 5 * s, y - 84 * s], [x - 5 * s, y - 6 * s], [x - 44 * s, y - 6 * s]], sail);
  if (hero && pick('sailPatch', false, true)) {
    rr(ctx, x + 24 * s, y - 52 * s, 20 * s, 20 * s, 3);
    ctx.fillStyle = '#e4572e';
    ctx.fill();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(90,40,20,0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Pennant on the hero mast changes colour; others keep theirs.
  poly(ctx, [[x, y - 96 * s], [x + 30 * s, y - 88 * s], [x, y - 79 * s]],
    hero ? pick('pennant', '#f2b134', '#c94f7c') : '#f2b134');
  poly(ctx, [[x - 62 * s, y], [x + 62 * s, y], [x + 44 * s, y + 26 * s], [x - 44 * s, y + 26 * s]], hull);
  rr(ctx, x - 62 * s, y - 6 * s, 124 * s, 9 * s, 4); ctx.fillStyle = '#f6efe2'; ctx.fill();
}
function crate(ctx, x, y, w) {
  rr(ctx, x, y, w, w * 0.66, 4); ctx.fillStyle = '#a9763f'; ctx.fill();
  ctx.strokeStyle = 'rgba(74,46,28,0.75)'; ctx.lineWidth = 3; ctx.stroke();
  line(ctx, x, y + w * 0.33, x + w, y + w * 0.33, 'rgba(74,46,28,0.6)', 3);
  line(ctx, x + 4, y + 4, x + w - 4, y + w * 0.66 - 4, 'rgba(74,46,28,0.4)', 3);
  line(ctx, x + w - 4, y + 4, x + 4, y + w * 0.66 - 4, 'rgba(74,46,28,0.4)', 3);
}

// ---------------------------------------------------------------- level three
function paintAlpine(ctx, pick) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, PANEL_H, [[0, '#a8cbe8'], [0.4, '#d9ecf7'], [0.62, '#f4f9fc'], [1, '#e3eef7']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  circ(ctx, 84, 74, 30, '#fff3cf');
  circ(ctx, 84, 74, 23, '#ffe9a8');
  cloud(ctx, 250, 70, 40, 'rgba(255,255,255,0.9)');
  cloud(ctx, 470, 96, 48, 'rgba(255,255,255,0.85)');
  // Peaks with snow caps.
  const peaks = [[-30, 330, 190, 150], [130, 344, 250, 210], [340, 336, 230, 180], [500, 344, 170, 140]];
  for (const [x, base, w, h] of peaks) {
    poly(ctx, [[x, base], [x + w / 2, base - h], [x + w, base]], '#7d9db8');
    poly(ctx, [[x + w / 2 - w * 0.17, base - h * 0.72], [x + w / 2, base - h], [x + w / 2 + w * 0.17, base - h * 0.72],
      [x + w / 2 + w * 0.07, base - h * 0.8], [x + w / 2, base - h * 0.7], [x + w / 2 - w * 0.07, base - h * 0.8]], '#ffffff');
  }
  // Snowfield.
  ctx.fillStyle = grad(ctx, 0, 330, 0, PANEL_H, [[0, '#ffffff'], [1, '#cfdff0']]);
  ctx.beginPath();
  ctx.moveTo(0, 352);
  ctx.quadraticCurveTo(160, 326, 320, 350);
  ctx.quadraticCurveTo(470, 372, 600, 348);
  ctx.lineTo(600, 560);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();
  for (const [x, y, t] of scatter(4404, 60, 8, 380, 592, 550)) {
    ctx.globalAlpha = 0.25 + t * 0.5;
    circ(ctx, x, y, 1.4 + t * 1.6, '#ffffff');
  }
  ctx.globalAlpha = 1;
  // Cabin with a smoking chimney; the smoke loses a puff in the twin.
  const cx = 210, cy = 300;
  const puffs = pick('smoke', 4, 3);
  for (let i = 0; i < puffs; i++) {
    ell(ctx, cx + 118 + i * 16, cy - 96 - i * 26, 13 + i * 5, 10 + i * 4, 'rgba(255,255,255,0.85)');
  }
  rr(ctx, cx + 104, cy - 92, 26, 52, 3); ctx.fillStyle = '#8a5a4a'; ctx.fill();
  rr(ctx, cx, cy, 190, 118, 6); ctx.fillStyle = '#8a5a34'; ctx.fill();
  for (let i = 1; i < 5; i++) line(ctx, cx + 4, cy + i * 24, cx + 186, cy + i * 24, 'rgba(74,46,28,0.5)', 3);
  poly(ctx, [[cx - 22, cy + 8], [cx + 95, cy - 72], [cx + 212, cy + 8]], '#6e4525');
  poly(ctx, [[cx - 22, cy + 8], [cx + 95, cy - 72], [cx + 212, cy + 8], [cx + 196, cy + 8], [cx + 95, cy - 54], [cx - 6, cy + 8]], '#ffffff');
  // Icicles; one is longer in the twin.
  for (let i = 0; i < 7; i++) {
    const ix = cx - 8 + i * 32;
    const len = i === 4 ? pick('icicle', 20, 40) : 16 + (i % 3) * 6;
    poly(ctx, [[ix, cy + 8], [ix + 9, cy + 8], [ix + 4.5, cy + 8 + len]], 'rgba(190,224,245,0.9)');
  }
  // Door, wreath and windows; one window goes dark in the twin.
  rr(ctx, cx + 76, cy + 44, 42, 74, 8); ctx.fillStyle = '#5b3a24'; ctx.fill();
  circ(ctx, cx + 108, cy + 84, 4, '#f2b134');
  ctx.beginPath();
  ctx.arc(cx + 97, cy + 62, 13, 0, Math.PI * 2);
  ctx.strokeStyle = '#2e6e4e'; ctx.lineWidth = 7; ctx.stroke();
  // The wreath bow changes colour in the twin.
  poly(ctx, [[cx + 97, cy + 46], [cx + 82, cy + 36], [cx + 84, cy + 54]], pick('wreathBow', '#c94f38', '#f2b134'));
  poly(ctx, [[cx + 97, cy + 46], [cx + 112, cy + 36], [cx + 110, cy + 54]], pick('wreathBow', '#c94f38', '#f2b134'));
  circ(ctx, cx + 97, cy + 49, 4, '#c94f38');
  circ(ctx, cx + 86, cy + 70, 4, '#c94f38');
  circ(ctx, cx + 108, cy + 70, 4, '#c94f38');
  [[cx + 22, cy + 40, 'winL'], [cx + 138, cy + 40, 'winR']].forEach(([x, y, id]) => {
    const lit = id === 'winL' ? pick('window', true, false) : true;
    rr(ctx, x, y, 34, 38, 4); ctx.fillStyle = lit ? '#ffca6a' : '#33566e'; ctx.fill();
    ctx.strokeStyle = '#5b3a24'; ctx.lineWidth = 4; ctx.stroke();
    line(ctx, x + 17, y, x + 17, y + 38, '#5b3a24', 3);
    line(ctx, x, y + 19, x + 34, y + 19, '#5b3a24', 3);
  });
  // Woodpile; the top log is missing in the twin.
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4 - (row === 2 ? 1 : 0); i++) {
      if (row === 2 && i === 1 && pick('log', false, true)) continue;
      const lx2 = 428 + i * 30 + row * 12;
      const ly2 = 404 - row * 26;
      circ(ctx, lx2, ly2, 14, '#c9a86a');
      ctx.beginPath(); ctx.arc(lx2, ly2, 14, 0, Math.PI * 2);
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3; ctx.stroke();
      circ(ctx, lx2, ly2, 6, '#a9763f');
    }
  }
  // Pines; the tall one wears a star only in the twin.
  pine(ctx, 70, 430, 190, '#2e6e4e', '#ffffff');
  pine(ctx, 140, 452, 140, '#35805a', '#ffffff');
  pine(ctx, 516, 440, 210, '#2e6e4e', '#ffffff');
  pine(ctx, 566, 462, 150, '#35805a', '#ffffff');
  if (pick('treeStar', false, true)) star(ctx, 516, 222, 15, '#f2b134');
  [[500, 330], [534, 362], [510, 396], [542, 318]].forEach(([x, y], i) => {
    circ(ctx, x, y, i === 1 ? 7.5 : 5, i === 1 ? pick('ornament', '#c94f38', '#f2b134') : '#c94f38');
  });
  // Snowman; his scarf changes colour.
  ell(ctx, 128, 522, 44, 8, 'rgba(120,160,200,0.35)');
  circ(ctx, 128, 492, 34, '#ffffff');
  circ(ctx, 128, 444, 25, '#ffffff');
  circ(ctx, 128, 408, 18, '#ffffff');
  circ(ctx, 122, 404, 2.6, '#26202a');
  circ(ctx, 134, 404, 2.6, '#26202a');
  poly(ctx, [[128, 408], [152, 414], [128, 416]], '#e87a2e');
  rr(ctx, 104, 386, 48, 7, 3); ctx.fillStyle = '#33566e'; ctx.fill();
  rr(ctx, 112, 362, 32, 26, 4); ctx.fillStyle = '#33566e'; ctx.fill();
  const scarf = pick('scarf', '#c94f38', '#2e7d74');
  rr(ctx, 108, 420, 40, 11, 5); ctx.fillStyle = scarf; ctx.fill();
  rr(ctx, 136, 428, 13, 34, 5); ctx.fillStyle = scarf; ctx.fill();
  circ(ctx, 128, 452, 3.4, '#33566e');
  circ(ctx, 128, 472, 3.4, '#33566e');
  line(ctx, 106, 442, 76, 420, '#7a5230', 4);
  line(ctx, 150, 442, 182, 424, '#7a5230', 4);
  // A deer at the treeline; it loses an antler point in the twin.
  deer(ctx, 330, 512, pick);
  // Sled changes colour.
  ell(ctx, 470, 534, 62, 7, 'rgba(120,160,200,0.35)');
  const sled = pick('sled', '#c94f38', '#31556e');
  rr(ctx, 420, 506, 96, 10, 5); ctx.fillStyle = sled; ctx.fill();
  for (const dx of [430, 458, 486]) line(ctx, dx, 516, dx - 4, 530, sled, 6);
  ctx.beginPath();
  ctx.moveTo(414, 532);
  ctx.lineTo(516, 532);
  ctx.quadraticCurveTo(534, 532, 532, 518);
  ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 5; ctx.stroke();
  rr(ctx, 448, 486, 44, 22, 6); ctx.fillStyle = '#f2b134'; ctx.fill();
  // Footprints to the door; a pair is missing in the twin.
  const prints = [[286, 452], [300, 472], [288, 492], [304, 512], [292, 532]];
  prints.forEach(([x, y], i) => {
    if (i === 3 && pick('prints', false, true)) return;
    ell(ctx, x, y, 7, 11, 'rgba(140,175,210,0.55)', i % 2 ? 0.25 : -0.25);
  });
  // Birdhouse on a pole; its roof changes colour.
  line(ctx, 44, 560, 44, 470, '#7a5230', 7);
  rr(ctx, 24, 428, 42, 44, 5); ctx.fillStyle = '#c98d64'; ctx.fill();
  poly(ctx, [[18, 432], [72, 432], [45, 406]], pick('birdhouse', '#c94f38', '#2e7d74'));
  circ(ctx, 45, 448, 9, '#4a2e1c');
  line(ctx, 34, 466, 56, 466, '#7a5230', 4);
  bird(ctx, 45, 452, 11, '#5d92b8');
  vignette(ctx, 'rgba(70,110,150,0.16)');
}
function deer(ctx, x, y, pick) {
  ell(ctx, x, y - 2, 52, 7, 'rgba(120,160,200,0.35)');
  for (const [dx, dy] of [[-30, 0], [-16, 4], [24, 4], [36, 0]]) {
    line(ctx, x + dx, y - 52, x + dx + (dy ? 4 : -3), y, '#8a5a3a', 7);
  }
  ell(ctx, x, y - 66, 48, 27, '#a9763f');
  ell(ctx, x - 6, y - 58, 34, 17, '#c9a86a');
  for (const [dx, dy] of [[-24, -76], [-4, -84], [16, -74], [28, -86]]) circ(ctx, x + dx, y + dy, 4.5, '#f6efe2');
  poly(ctx, [[x + 34, y - 78], [x + 56, y - 116], [x + 70, y - 108], [x + 48, y - 66]], '#a9763f');
  ell(ctx, x + 66, y - 114, 17, 12, '#b9834c', 0.4);
  circ(ctx, x + 80, y - 108, 4.5, '#3a2a20');
  circ(ctx, x + 64, y - 118, 3, '#26202a');
  ell(ctx, x + 52, y - 124, 11, 5, '#8a5a3a', -0.6);
  // Antlers; the far one loses its top point in the twin.
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 58, y - 124);
  ctx.quadraticCurveTo(x + 50, y - 152, x + 38, y - 162);
  ctx.moveTo(x + 52, y - 142);
  ctx.lineTo(x + 38, y - 146);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 70, y - 126);
  ctx.quadraticCurveTo(x + 72, y - 156, x + 84, y - 168);
  ctx.moveTo(x + 72, y - 146);
  ctx.lineTo(x + 88, y - 152);
  ctx.stroke();
  if (pick('antler', true, false)) {
    ctx.beginPath();
    ctx.moveTo(x + 76, y - 158);
    ctx.lineTo(x + 98, y - 176);
    ctx.lineWidth = 5.5;
    ctx.stroke();
  }
  poly(ctx, [[x - 46, y - 78], [x - 62, y - 62], [x - 44, y - 56]], '#f6efe2');
}

// ---------------------------------------------------------------- level four
function paintDesert(ctx, pick) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, PANEL_H, [[0, '#2b2350'], [0.42, '#7a3d63'], [0.62, '#e07a4a'], [0.72, '#f2b134'], [1, '#c97b3f']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  sparkleField(ctx, 5505, 80, 210, '#ffe9b8');
  // Ringed planet; the ring vanishes in the twin.
  circ(ctx, 96, 92, 26, '#e8a0b4');
  circ(ctx, 88, 84, 7, 'rgba(190,110,140,0.6)');
  circ(ctx, 106, 100, 5, 'rgba(190,110,140,0.5)');
  if (pick('planetRing', true, false)) {
    ctx.beginPath();
    ctx.ellipse(96, 92, 46, 13, -0.32, 0, Math.PI * 2);
    ctx.strokeStyle = '#f2d492';
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  // A constellation gains a star in the twin.
  const cons = [[392, 66], [428, 92], [462, 74], [496, 104], [528, 82]];
  ctx.beginPath();
  cons.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.strokeStyle = 'rgba(255,233,184,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  for (const [x, y] of cons) star(ctx, x, y, 6, '#ffe9b8');
  if (pick('constellation', false, true)) star(ctx, 462, 118, 10, '#ffe9b8');
  circ(ctx, 300, 392, 40, '#ffd98a');
  // Dunes.
  const dune = (y, amp, color) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(150, y - amp, 310, y);
    ctx.quadraticCurveTo(460, y + amp * 0.7, 600, y - amp * 0.4);
    ctx.lineTo(600, 560);
    ctx.lineTo(0, 560);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  dune(404, 36, '#d98e4a');
  dune(452, 30, '#c97b3f');
  dune(504, 24, '#b06a34');
  for (const [x, y, t] of scatter(6606, 50, 8, 430, 592, 552)) {
    ell(ctx, x, y, 10 + t * 18, 3 + t * 3, 'rgba(255,220,160,0.14)');
  }
  // Observatory on the left dune; the telescope tilts in the twin.
  const ox = 128, oy = 398;
  ell(ctx, ox, oy + 8, 78, 13, 'rgba(120,66,30,0.35)');
  rr(ctx, ox - 64, oy - 8, 128, 18, 7); ctx.fillStyle = '#b98a5e'; ctx.fill();
  rr(ctx, ox - 58, oy - 78, 116, 80, 8); ctx.fillStyle = '#e8ddcb'; ctx.fill();
  rr(ctx, ox - 58, oy - 78, 116, 14, 7); ctx.fillStyle = '#c9b896'; ctx.fill();
  ctx.beginPath();
  ctx.arc(ox, oy - 78, 58, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = '#8a93a8';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ox, oy - 78, 58, Math.PI, 0);
  ctx.strokeStyle = 'rgba(60,66,88,0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();
  const tilt = pick('telescope', -0.62, -0.30);
  ctx.save();
  ctx.translate(ox + 16, oy - 104);
  ctx.rotate(tilt);
  rr(ctx, 0, -11, 96, 22, 9); ctx.fillStyle = '#33566e'; ctx.fill();
  rr(ctx, 78, -13, 20, 26, 6); ctx.fillStyle = '#f2b134'; ctx.fill();
  rr(ctx, -16, -7, 18, 14, 5); ctx.fillStyle = '#22384a'; ctx.fill();
  ctx.restore();
  rr(ctx, ox - 14, oy - 46, 28, 48, 10); ctx.fillStyle = '#5b3a24'; ctx.fill();
  circ(ctx, ox + 8, oy - 22, 3.5, '#f2b134');
  // The observatory window goes dark in the twin.
  rr(ctx, ox - 46, oy - 52, 24, 28, 4); ctx.fillStyle = pick('domeWindow', '#ffca6a', '#33566e'); ctx.fill();
  ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 3; ctx.stroke();
  // Flag on the dome changes colour.
  line(ctx, ox - 40, oy - 128, ox - 40, oy - 162, '#4a2e1c', 3.5);
  poly(ctx, [[ox - 40, oy - 162], [ox - 8, oy - 154], [ox - 40, oy - 144]], pick('flag', '#c94f38', '#2ec4b6'));
  // Tent with a striped band; one stripe changes colour.
  const tx = 408, ty = 478;
  ell(ctx, tx + 70, ty + 4, 96, 10, 'rgba(90,50,20,0.3)');
  poly(ctx, [[tx, ty], [tx + 70, ty - 104], [tx + 140, ty]], '#e8ddcb');
  poly(ctx, [[tx + 70, ty - 104], [tx + 140, ty], [tx + 70, ty]], '#d9c9a8');
  for (let i = 0; i < 4; i++) {
    const sx = tx + 18 + i * 28;
    const stripe = i === 2 ? pick('tentStripe', '#c94f38', '#2e7d74') : i % 2 ? '#f2b134' : '#c94f38';
    poly(ctx, [[sx, ty], [sx + 14, ty], [tx + 70 + (sx + 14 - tx - 70) * 0.35, ty - 66], [tx + 70 + (sx - tx - 70) * 0.35, ty - 66]], stripe);
  }
  poly(ctx, [[tx + 52, ty], [tx + 70, ty - 58], [tx + 88, ty]], '#4a2e1c');
  line(ctx, tx + 70, ty - 104, tx + 70, ty - 128, '#4a2e1c', 3.5);
  lantern(ctx, tx + 70, ty - 112, 11, '#f2784b');
  // Campfire with a kettle; the flame shrinks in the twin.
  ell(ctx, 300, 524, 58, 10, 'rgba(90,50,20,0.35)');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ell(ctx, 300 + Math.cos(a) * 40, 518 + Math.sin(a) * 9, 11, 7, '#8a7a68');
  }
  line(ctx, 272, 520, 328, 508, '#5b3a24', 8);
  line(ctx, 328, 520, 272, 508, '#6e4525', 8);
  const flame = pick('flame', 1, 0.55);
  ctx.save();
  ctx.translate(300, 514);
  ctx.scale(1, flame);
  poly(ctx, [[-17, 0], [-6, -34], [0, -52], [8, -30], [17, 0]], '#e4572e');
  poly(ctx, [[-10, 0], [-3, -24], [2, -36], [7, -18], [10, 0]], '#f2b134');
  poly(ctx, [[-5, 0], [0, -16], [5, 0]], '#ffe9a8');
  ctx.restore();
  line(ctx, 262, 520, 262, 462, '#4a2e1c', 4);
  line(ctx, 338, 520, 338, 462, '#4a2e1c', 4);
  line(ctx, 262, 462, 338, 462, '#4a2e1c', 4);
  ell(ctx, 300, 476, 17, 14, '#33566e');
  poly(ctx, [[314, 470], [330, 460], [328, 476]], '#33566e');
  // Cacti; the tall one flowers only in the twin.
  cactus(ctx, 52, 520, 96);
  cactus(ctx, 566, 500, 74);
  if (pick('cactusFlower', false, true)) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ell(ctx, 52 + Math.cos(a) * 9, 418 + Math.sin(a) * 7, 8, 5, '#e58aa5', a);
    }
    circ(ctx, 52, 418, 5, '#f2b134');
  }
  // A fox; its tail tip changes colour.
  fox(ctx, 176, 532, pick);
  // Rug by the fire; its diamond changes colour.
  poly(ctx, [[352, 540], [430, 524], [470, 544], [392, 556]], '#7a3d63');
  poly(ctx, [[392, 540], [412, 532], [432, 540], [412, 549]], pick('rug', '#f2b134', '#2ec4b6'));
  // Standing lantern by the tent changes colour.
  line(ctx, 560, 560, 560, 492, '#4a2e1c', 5);
  lantern(ctx, 560, 478, 15, pick('lantern', '#f2b134', '#e58aa5'));
  // Rocks; one gains a smaller companion in the twin.
  poly(ctx, [[232, 470], [258, 442], [288, 470]], '#9a7a5e');
  poly(ctx, [[258, 442], [288, 470], [262, 470]], '#7d5f45');
  if (pick('rock', false, true)) poly(ctx, [[354, 488], [372, 468], [390, 488]], '#9a7a5e');
  vignette(ctx, 'rgba(40,16,40,0.22)');
}
function cactus(ctx, x, y, h) {
  ell(ctx, x, y - 2, h * 0.3, 6, 'rgba(90,50,20,0.3)');
  rr(ctx, x - h * 0.11, y - h, h * 0.22, h, h * 0.11); ctx.fillStyle = '#2e7d5a'; ctx.fill();
  rr(ctx, x - h * 0.34, y - h * 0.72, h * 0.16, h * 0.4, h * 0.08); ctx.fill();
  rr(ctx, x - h * 0.34, y - h * 0.42, h * 0.26, h * 0.15, h * 0.07); ctx.fill();
  rr(ctx, x + h * 0.18, y - h * 0.58, h * 0.16, h * 0.34, h * 0.08); ctx.fill();
  rr(ctx, x + h * 0.06, y - h * 0.32, h * 0.26, h * 0.15, h * 0.07); ctx.fill();
  line(ctx, x, y - h + 8, x, y - 8, 'rgba(20,70,45,0.5)', 3);
}
function fox(ctx, x, y, pick) {
  ell(ctx, x, y - 2, 46, 6, 'rgba(90,50,20,0.3)');
  for (const dx of [-26, -12, 20, 32]) line(ctx, x + dx, y - 34, x + dx, y, '#c96a2e', 7);
  ell(ctx, x, y - 44, 42, 22, '#e07a35');
  ell(ctx, x + 4, y - 36, 28, 13, '#f6e3c5');
  circ(ctx, x + 44, y - 62, 17, '#e07a35');
  poly(ctx, [[x + 30, y - 74], [x + 34, y - 94], [x + 46, y - 78]], '#e07a35');
  poly(ctx, [[x + 48, y - 78], [x + 58, y - 94], [x + 60, y - 72]], '#e07a35');
  poly(ctx, [[x + 54, y - 56], [x + 76, y - 48], [x + 54, y - 42]], '#f6e3c5');
  circ(ctx, x + 74, y - 48, 4, '#26202a');
  circ(ctx, x + 48, y - 64, 3, '#26202a');
  // Big tail; the tip is cream in one picture, dark in the other.
  ctx.beginPath();
  ctx.moveTo(x - 38, y - 52);
  ctx.quadraticCurveTo(x - 86, y - 58, x - 92, y - 22);
  ctx.quadraticCurveTo(x - 70, y - 8, x - 36, y - 30);
  ctx.closePath();
  ctx.fillStyle = '#e07a35';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 92, y - 22);
  ctx.quadraticCurveTo(x - 84, y - 40, x - 70, y - 46);
  ctx.quadraticCurveTo(x - 72, y - 24, x - 62, y - 14);
  ctx.quadraticCurveTo(x - 80, y - 8, x - 92, y - 22);
  ctx.closePath();
  ctx.fillStyle = pick('foxTail', '#f6e3c5', '#4a2e1c');
  ctx.fill();
}

// ---------------------------------------------------------------- level five
function paintGarden(ctx, pick) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, PANEL_H, [[0, '#bfe3f2'], [0.45, '#e8f6e9'], [0.7, '#a8d89a'], [1, '#6fae5e']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  circ(ctx, 536, 66, 30, '#fff3cf');
  circ(ctx, 536, 66, 23, '#ffe9a8');
  cloud(ctx, 120, 66, 44, 'rgba(255,255,255,0.92)');
  cloud(ctx, 330, 52, 36, 'rgba(255,255,255,0.85)');
  // Glasshouse behind the beds.
  const gx = 150, gy = 150;
  ctx.fillStyle = 'rgba(210,238,245,0.75)';
  ctx.beginPath();
  ctx.moveTo(gx, gy + 210);
  ctx.lineTo(gx, gy + 70);
  ctx.quadraticCurveTo(gx + 150, gy - 70, gx + 300, gy + 70);
  ctx.lineTo(gx + 300, gy + 210);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a7a5e';
  ctx.lineWidth = 5;
  ctx.stroke();
  for (let i = 1; i < 6; i++) {
    const x = gx + i * 50;
    line(ctx, x, gy + 210, x, gy + 44 - Math.abs(i - 3) * -14, 'rgba(74,122,94,0.55)', 3);
  }
  for (const dy of [70, 130, 180]) line(ctx, gx + 4, gy + dy, gx + 296, gy + dy, 'rgba(74,122,94,0.45)', 3);
  // Plants silhouetted inside; a cat sits in the glass only in one picture.
  for (const [x, h] of [[196, 90], [250, 130], [356, 110], [408, 80]]) {
    line(ctx, x, gy + 208, x, gy + 208 - h, '#3e7d4e', 6);
    for (let i = 0; i < 5; i++) {
      ell(ctx, x + (i % 2 ? 20 : -20), gy + 190 - i * (h / 5), 22, 9, '#57a05e', i % 2 ? -0.6 : 0.6);
    }
  }
  if (pick('glassCat', true, false)) cat(ctx, 392, gy + 196, 34, '#4a4a58', '#f6efe2');
  rr(ctx, gx + 128, gy + 118, 44, 92, 16);
  ctx.fillStyle = 'rgba(120,180,190,0.65)';
  ctx.fill();
  ctx.strokeStyle = '#4a7a5e'; ctx.lineWidth = 4; ctx.stroke();
  // Rose arch on the left; a rose is missing in the twin.
  ctx.beginPath();
  ctx.arc(84, 392, 62, Math.PI, 0);
  ctx.strokeStyle = '#3e7d4e';
  ctx.lineWidth = 10;
  ctx.stroke();
  line(ctx, 22, 392, 22, 500, '#3e7d4e', 10);
  line(ctx, 146, 392, 146, 500, '#3e7d4e', 10);
  const roses = [[30, 356], [52, 330], [84, 322], [116, 330], [138, 356], [24, 410], [144, 410]];
  roses.forEach(([x, y], i) => {
    if (i === 2 && pick('rose', false, true)) return;
    circ(ctx, x, y, 11, '#d94f70');
    circ(ctx, x, y, 6, '#e87a95');
    circ(ctx, x, y, 2.6, '#b83a58');
  });
  // Lantern hanging from the arch changes colour.
  line(ctx, 84, 330, 84, 352, '#4a2e1c', 3);
  lantern(ctx, 84, 368, 14, pick('archLantern', '#f2b134', '#e58aa5'));
  // Sunflower; its face turns in the twin (petals shift, centre moves).
  line(ctx, 516, 500, 516, 386, '#3e7d4e', 8);
  ell(ctx, 492, 452, 26, 11, '#57a05e', -0.6);
  ell(ctx, 540, 428, 26, 11, '#57a05e', 0.6);
  const faceShift = pick('sunflower', 0, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + faceShift * 0.02;
    ell(ctx, 516 + Math.cos(a) * 34, 356 + Math.sin(a) * 34, 17, 8, '#f2b134', a);
  }
  circ(ctx, 516, 356, 26, '#7a5230');
  circ(ctx, 516 + faceShift * 0.4, 356, 19, '#8a5f38');
  for (const [x, y, t] of scatter(7707, 26, 494, 334, 538, 378)) {
    if ((x - 516) ** 2 + (y - 356) ** 2 < 420) circ(ctx, x, y, 2 + t * 1.6, '#5b3a24');
  }
  // Flower beds.
  bed(ctx, 176, 452, 250, ['#d94f70', '#f2b134', '#e87a95', '#f6efe2']);
  bed(ctx, 36, 516, 200, ['#f2b134', '#d94f70', '#a8c256']);
  bed(ctx, 396, 512, 178, ['#e87a95', '#f6efe2', '#d94f70']);
  // Fountain; a goldfish appears in the basin only in the twin.
  ell(ctx, 300, 416, 74, 20, '#8ab8c9');
  ell(ctx, 300, 410, 74, 20, '#bfe3f2');
  rr(ctx, 290, 348, 20, 62, 7); ctx.fillStyle = '#9ab8c4'; ctx.fill();
  ell(ctx, 300, 352, 40, 12, '#bfe3f2');
  circ(ctx, 300, 330, 10, '#9ab8c4');
  for (const dx of [-30, -15, 0, 15, 30]) {
    ctx.beginPath();
    ctx.moveTo(300, 332);
    ctx.quadraticCurveTo(300 + dx * 1.4, 352, 300 + dx * 1.9, 404);
    ctx.strokeStyle = 'rgba(150,205,230,0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (pick('goldfish', false, true)) {
    ell(ctx, 268, 412, 15, 7, '#e87a2e');
    poly(ctx, [[282, 412], [294, 404], [294, 420]], '#e87a2e');
    circ(ctx, 258, 410, 2.2, '#26202a');
  }
  // Gardener with a watering can that changes colour.
  // The gardener's hat changes colour in the twin.
  person(ctx, 462, 496, 104, '#4a7a5e', '#c98d64', pick('gardenerHat', '#f2d492', '#d94f70'));
  line(ctx, 486, 448, 512, 466, '#4a7a5e', 9);
  const can = pick('wateringCan', '#2e7d74', '#c94f38');
  rr(ctx, 500, 458, 40, 30, 7); ctx.fillStyle = can; ctx.fill();
  poly(ctx, [[538, 466], [564, 452], [566, 462], [540, 478]], can);
  ctx.beginPath();
  ctx.arc(520, 458, 15, Math.PI, 0);
  ctx.strokeStyle = can; ctx.lineWidth = 5; ctx.stroke();
  for (let i = 0; i < 5; i++) {
    line(ctx, 564, 458 + i * 2, 578 + i * 3, 486 + i * 5, 'rgba(120,190,225,0.75)', 2.4);
  }
  // Pots in the foreground; one's stripe changes colour.
  pot(ctx, 92, 548, 1, '#c96a4a', pick('potStripe', '#f6efe2', '#2e7d74'));
  pot(ctx, 168, 552, 0.8, '#b85a3c', '#f6efe2');
  pot(ctx, 540, 550, 0.9, '#c96a4a', '#f6efe2');
  // Mushrooms; the big cap loses its spots in the twin.
  mushroom(ctx, 238, 548, 1, pick('mushroom', true, false));
  mushroom(ctx, 282, 554, 0.65, true);
  // Butterflies; one changes colour, a bee is missing in the twin.
  butterfly(ctx, 150, 210, pick('butterfly', '#7a4a9e', '#e87a2e'));
  butterfly(ctx, 452, 176, '#d94f70');
  if (pick('bee', true, false)) {
    ell(ctx, 372, 252, 13, 9, '#f2b134');
    line(ctx, 368, 244, 368, 260, '#3a2a20', 4);
    line(ctx, 378, 244, 378, 260, '#3a2a20', 4);
    ell(ctx, 368, 238, 11, 6, 'rgba(255,255,255,0.75)', -0.5);
    ell(ctx, 380, 238, 11, 6, 'rgba(255,255,255,0.75)', 0.5);
  }
  // Signpost; its arrow flips in the twin.
  line(ctx, 330, 560, 330, 478, '#7a5230', 8);
  const dir = pick('signArrow', 1, -1);
  poly(ctx, [[330 - 40 * dir, 484], [330 + 30 * dir, 484], [330 + 54 * dir, 497], [330 + 30 * dir, 510], [330 - 40 * dir, 510]], '#a9763f');
  circ(ctx, 330, 497, 4, '#5b3a24');
  vignette(ctx, 'rgba(30,70,40,0.16)');
}
function bed(ctx, x, y, w, colors) {
  ell(ctx, x + w / 2, y + 26, w / 2, 30, '#5d8a4a');
  ell(ctx, x + w / 2, y + 18, w / 2 - 8, 24, '#6fae5e');
  for (const [fx, fy, t] of scatter(x * 7 + y, 34, x + 12, y - 6, x + w - 12, y + 34)) {
    const c = colors[Math.floor(t * colors.length) % colors.length];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      circ(ctx, fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 4.4, c);
    }
    circ(ctx, fx, fy, 3, '#f2b134');
  }
}
function pot(ctx, x, y, s, body, stripe) {
  ell(ctx, x, y - 2, 34 * s, 6, 'rgba(40,80,40,0.3)');
  poly(ctx, [[x - 30 * s, y - 44 * s], [x + 30 * s, y - 44 * s], [x + 22 * s, y], [x - 22 * s, y]], body);
  rr(ctx, x - 34 * s, y - 54 * s, 68 * s, 13 * s, 5); ctx.fillStyle = body; ctx.fill();
  rr(ctx, x - 27 * s, y - 32 * s, 54 * s, 9 * s, 4); ctx.fillStyle = stripe; ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.42;
    ell(ctx, x + Math.cos(a) * 26 * s, y - 62 * s + Math.sin(a) * 18 * s, 15 * s, 6 * s, '#57a05e', a);
  }
  circ(ctx, x, y - 78 * s, 9 * s, '#d94f70');
  circ(ctx, x, y - 78 * s, 4.5 * s, '#f2b134');
}
function mushroom(ctx, x, y, s, spots) {
  ell(ctx, x, y - 2, 26 * s, 5, 'rgba(40,80,40,0.3)');
  rr(ctx, x - 9 * s, y - 30 * s, 18 * s, 30 * s, 7); ctx.fillStyle = '#f6efe2'; ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 28 * s, 30 * s, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = '#c94f38';
  ctx.fill();
  if (spots) {
    circ(ctx, x - 14 * s, y - 42 * s, 5 * s, '#f6efe2');
    circ(ctx, x + 8 * s, y - 50 * s, 6 * s, '#f6efe2');
    circ(ctx, x + 18 * s, y - 36 * s, 4 * s, '#f6efe2');
  }
}
function butterfly(ctx, x, y, color) {
  ell(ctx, x - 14, y - 8, 15, 10, color, -0.6);
  ell(ctx, x + 14, y - 8, 15, 10, color, 0.6);
  ell(ctx, x - 11, y + 8, 11, 8, color, 0.5);
  ell(ctx, x + 11, y + 8, 11, 8, color, -0.5);
  circ(ctx, x - 15, y - 9, 4, 'rgba(255,255,255,0.7)');
  circ(ctx, x + 15, y - 9, 4, 'rgba(255,255,255,0.7)');
  ell(ctx, x, y, 4, 14, '#3a2a20');
  ctx.beginPath();
  ctx.moveTo(x, y - 12);
  ctx.quadraticCurveTo(x - 10, y - 24, x - 16, y - 22);
  ctx.moveTo(x, y - 12);
  ctx.quadraticCurveTo(x + 10, y - 24, x + 16, y - 22);
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// The answer key. Coordinates are panel pixels; r is the click ring radius.
// Labels are read aloud (and shown in the found toast) once a difference is
// found, so they describe the change without giving away the ones still hid.
export const LEVELS = [
  {
    name: 'The Night Market',
    place: 'Lantern Lane, first bell',
    par: 150,
    paint: paintMarket,
    diffs: [
      { id: 'moon', x: 508, y: 66, r: 40, label: 'The moon is whole in one sky' },
      { id: 'lantern', x: 300, y: 180, r: 34, label: 'One lantern burns teal' },
      { id: 'flag', x: 538, y: 107, r: 30, label: 'The rooftop flag changed colour' },
      { id: 'window', x: 49, y: 241, r: 30, label: 'A window went dark' },
      { id: 'bird', x: 428, y: 128, r: 32, label: 'The wire bird flew off' },
      { id: 'signStar', x: 110, y: 276, r: 32, label: 'The stall sign lost its star' },
      { id: 'awning', x: 86, y: 320, r: 32, label: 'An awning stripe faded away' },
      { id: 'jar', x: 306, y: 378, r: 32, label: 'A spice jar is missing' },
      { id: 'balloon', x: 220, y: 374, r: 34, label: 'The balloon changed colour' },
      { id: 'umbrella', x: 540, y: 414, r: 42, label: 'The umbrella changed colour' },
      { id: 'catHat', x: 482, y: 438, r: 34, label: 'The cat lost its tiny hat' },
      { id: 'bowl', x: 150, y: 492, r: 40, label: 'The noodle bowl changed colour' },
    ],
  },
  {
    name: 'Harbor at Dawn',
    place: 'Saltwick quay, first light',
    par: 165,
    paint: paintHarbor,
    diffs: [
      { id: 'sunRays', x: 300, y: 300, r: 58, label: 'The sun grew rays' },
      { id: 'cloud', x: 520, y: 104, r: 40, label: 'A cloud grew a second puff' },
      { id: 'gull', x: 398, y: 142, r: 34, label: 'A gull is missing' },
      { id: 'lighthouse', x: 104, y: 254, r: 36, label: 'The lighthouse stripe changed colour' },
      { id: 'pennant', x: 253, y: 304, r: 32, label: 'The pennant changed colour' },
      { id: 'sailPatch', x: 272, y: 350, r: 34, label: 'The sail gained a patch' },
      { id: 'buoy', x: 528, y: 436, r: 36, label: 'The buoy changed colour' },
      { id: 'hat', x: 196, y: 408, r: 34, label: "The fisherman's hat changed colour" },
      { id: 'fish', x: 104, y: 414, r: 36, label: 'The crate fish slipped away' },
      { id: 'rope', x: 316, y: 510, r: 38, label: 'The rope coil changed colour' },
      { id: 'sign', x: 486, y: 479, r: 40, label: 'The sign traded its anchor for a fish' },
      { id: 'catPatch', x: 392, y: 530, r: 36, label: 'The dock cat lost its patch' },
    ],
  },
  {
    name: 'The Alpine Cabin',
    place: 'Pine Hollow, fresh snow',
    par: 180,
    paint: paintAlpine,
    diffs: [
      { id: 'smoke', x: 362, y: 142, r: 46, label: 'The chimney smoke lost a puff' },
      { id: 'treeStar', x: 516, y: 222, r: 36, label: 'The tall pine wears a star' },
      { id: 'icicle', x: 335, y: 322, r: 32, label: 'One icicle grew longer' },
      { id: 'window', x: 249, y: 359, r: 36, label: 'A cabin window went dark' },
      { id: 'wreathBow', x: 307, y: 346, r: 30, label: 'The wreath bow changed colour' },
      { id: 'log', x: 482, y: 352, r: 36, label: 'A firewood log is missing' },
      { id: 'antler', x: 416, y: 350, r: 38, label: 'The deer lost an antler point' },
      { id: 'ornament', x: 534, y: 362, r: 30, label: 'A pine ornament changed colour' },
      { id: 'scarf', x: 128, y: 438, r: 38, label: "The snowman's scarf changed colour" },
      { id: 'birdhouse', x: 45, y: 420, r: 38, label: 'The birdhouse roof changed colour' },
      { id: 'prints', x: 300, y: 512, r: 34, label: 'A footprint is missing from the trail' },
      { id: 'sled', x: 468, y: 506, r: 44, label: 'The sled changed colour' },
    ],
  },
  {
    name: 'The Desert Observatory',
    place: 'Ember Dunes, last light',
    par: 195,
    paint: paintDesert,
    diffs: [
      { id: 'planetRing', x: 96, y: 92, r: 48, label: 'The planet lost its ring' },
      { id: 'constellation', x: 462, y: 118, r: 34, label: 'The constellation gained a star' },
      { id: 'telescope', x: 186, y: 262, r: 46, label: 'The telescope tilted' },
      { id: 'flag', x: 104, y: 245, r: 32, label: 'The dome flag changed colour' },
      { id: 'domeWindow', x: 94, y: 360, r: 34, label: 'The observatory window went dark' },
      { id: 'tentStripe', x: 489, y: 445, r: 38, label: 'A tent stripe changed colour' },
      { id: 'flame', x: 300, y: 482, r: 42, label: 'The campfire flame shrank' },
      { id: 'cactusFlower', x: 52, y: 418, r: 36, label: 'The cactus bloomed' },
      { id: 'foxTail', x: 96, y: 502, r: 40, label: "The fox's tail tip changed colour" },
      { id: 'rug', x: 412, y: 540, r: 38, label: 'The rug diamond changed colour' },
      { id: 'lantern', x: 560, y: 478, r: 36, label: 'The standing lantern changed colour' },
      { id: 'rock', x: 372, y: 478, r: 34, label: 'A small rock appeared' },
    ],
  },
  {
    name: 'The Garden Greenhouse',
    place: 'Fernwick glasshouse, noon',
    par: 210,
    paint: paintGarden,
    diffs: [
      { id: 'butterfly', x: 150, y: 210, r: 38, label: 'A butterfly changed colour' },
      { id: 'bee', x: 372, y: 252, r: 34, label: 'The bee wandered off' },
      { id: 'rose', x: 84, y: 322, r: 34, label: 'A rose is missing from the arch' },
      { id: 'archLantern', x: 84, y: 368, r: 34, label: 'The arch lantern changed colour' },
      { id: 'glassCat', x: 402, y: 322, r: 40, label: 'The glasshouse cat slipped away' },
      { id: 'sunflower', x: 516, y: 356, r: 48, label: 'The sunflower turned its face' },
      { id: 'gardenerHat', x: 462, y: 404, r: 34, label: "The gardener's hat changed colour" },
      { id: 'goldfish', x: 268, y: 412, r: 38, label: 'A goldfish appeared in the fountain' },
      { id: 'wateringCan', x: 520, y: 472, r: 40, label: 'The watering can changed colour' },
      { id: 'signArrow', x: 330, y: 497, r: 40, label: 'The signpost arrow flipped' },
      { id: 'potStripe', x: 92, y: 516, r: 40, label: "A flowerpot stripe changed colour" },
      { id: 'mushroom', x: 238, y: 516, r: 40, label: 'The mushroom lost its spots' },
    ],
  },
];
