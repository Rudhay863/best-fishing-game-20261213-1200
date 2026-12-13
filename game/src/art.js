// Painting Kelpwater: sky by the hour, layered water, the pier, the angler,
// and fish drawn from each species' own colours and silhouette. All canvas,
// no images. The scene is a side cutaway — sky above, harbour below — so the
// line, the lure depth and the fish are always readable in one frame.

export const VIEW = { w: 1280, h: 720, surface: 336, pierEnd: 368, deck: 306 };

const SKY_KEYS = [
  { h: 6,  top: "#7fa8b8", mid: "#e9c39a", low: "#f7d9a8", sea: "#3d7d7c", deep: "#17484c", sun: "#ffdf9e" },
  { h: 9,  top: "#79b5c9", mid: "#cfe3d8", low: "#f2e7c4", sea: "#3f8a84", deep: "#185058", sun: "#fff3c4" },
  { h: 13, top: "#6fb0c8", mid: "#c4e2dc", low: "#eef0d2", sea: "#3a8a8c", deep: "#154e56", sun: "#fff8d8" },
  { h: 17, top: "#7d9db4", mid: "#e8bd8e", low: "#f9cf92", sea: "#36747a", deep: "#143f4a", sun: "#ffd27a" },
  { h: 19, top: "#33566b", mid: "#c97e5a", low: "#eda86b", sea: "#275e66", deep: "#0e323e", sun: "#ffb35c" },
];

function hexRgb(color) {
  if (color.startsWith("rgb")) return color.match(/\d+/g).slice(0, 3).map(Number);
  return [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(",")})`;
}
export function paletteAt(hour) {
  const h = Math.max(6, Math.min(19, hour));
  let i = 0;
  while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1].h < h) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
  const t = (h - a.h) / (b.h - a.h);
  const out = {};
  for (const k of ["top", "mid", "low", "sea", "deep", "sun"]) out[k] = mix(a[k], b[k], t);
  return out;
}

// Small deterministic hash so clouds, planks and kelp sit still between frames.
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function depthToY(depth, maxDepth) {
  const top = VIEW.surface + 14, bottom = VIEW.h - 42;
  return top + (Math.min(depth, maxDepth) / maxDepth) * (bottom - top);
}
export function xForCast(frac) {
  return 430 + frac * 790;
}

function drawSky(ctx, pal, hour, t, weather) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.surface);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.62, pal.mid);
  g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.surface);

  // Sun travels the harbour arc; at dusk it sits on the water.
  const dayFrac = (hour - 6) / 13;
  const sunX = 180 + dayFrac * 940;
  const sunY = VIEW.surface - 26 - Math.sin(dayFrac * Math.PI) * 196;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, "rgba(255,214,140,0.55)");
  glow.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
  ctx.fillStyle = pal.sun;
  ctx.fill();

  // Clouds: flat-bottomed harbour puffs drifting slowly.
  ctx.fillStyle = hour > 17.4 ? "rgba(250,214,180,0.75)" : "rgba(255,252,244,0.82)";
  for (let i = 0; i < 7; i++) {
    const cx = ((hash(i + 3) * 1400 + t * (4 + i)) % 1450) - 90;
    const cy = 44 + hash(i + 20) * 120;
    const s = 0.7 + hash(i + 40) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 34 * s, cy + 5 * s, 40 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38 * s, cy + 4 * s, 44 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (weather === "squall") {
    ctx.fillStyle = "rgba(46,70,78,0.35)";
    ctx.fillRect(0, 0, VIEW.w, 150);
  }

  // Gulls: two-stroke wings on lazy circles.
  ctx.strokeStyle = "rgba(30,52,54,0.75)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const gx = 240 + i * 190 + Math.sin(t * 0.24 + i * 2.1) * 46;
    const gy = 92 + hash(i + 60) * 90 + Math.cos(t * 0.31 + i) * 9;
    const flap = Math.sin(t * 5.2 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
}

function drawHeadland(ctx, pal, hour, t) {
  // Far shore with the lantern tower, kept pale so the pier reads first.
  ctx.fillStyle = hour > 17.4 ? "rgba(38,66,74,0.85)" : "rgba(84,124,124,0.55)";
  ctx.beginPath();
  ctx.moveTo(760, VIEW.surface);
  ctx.quadraticCurveTo(920, 252, 1060, 282);
  ctx.quadraticCurveTo(1180, 302, 1280, 292);
  ctx.lineTo(1280, VIEW.surface);
  ctx.closePath();
  ctx.fill();
  // Lantern tower on the point.
  ctx.fillStyle = hour > 17.4 ? "#223c44" : "#5d7f7c";
  ctx.fillRect(1092, 218, 20, 66);
  ctx.fillStyle = "#f6ecd7";
  ctx.fillRect(1092, 236, 20, 9);
  ctx.fillRect(1092, 256, 20, 9);
  ctx.fillStyle = "#17302e";
  ctx.beginPath();
  ctx.moveTo(1088, 218); ctx.lineTo(1102, 202); ctx.lineTo(1116, 218); ctx.closePath(); ctx.fill();
  if (hour > 16.6) {
    const beam = ctx.createRadialGradient(1102, 226, 2, 1102, 226, 74);
    beam.addColorStop(0, "rgba(255,220,150,0.95)");
    beam.addColorStop(1, "rgba(255,220,150,0)");
    ctx.fillStyle = beam;
    ctx.fillRect(1024, 148, 156, 156);
  }
  // Two moored boats bobbing at anchor.
  for (const [bx, s, phase] of [[700, 1, 0], [1216, 0.8, 2.2]]) {
    const bob = Math.sin(t * 1.1 + phase) * 2.4;
    ctx.save();
    ctx.translate(bx, VIEW.surface - 4 + bob);
    ctx.scale(s, s);
    ctx.fillStyle = "#6e4a2e";
    ctx.beginPath();
    ctx.moveTo(-42, 0); ctx.lineTo(42, 0); ctx.lineTo(30, 13); ctx.lineTo(-30, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f6ecd7";
    ctx.fillRect(-2, -46, 3, 46);
    ctx.beginPath();
    ctx.moveTo(2, -44); ctx.lineTo(2, -6); ctx.lineTo(30, -6); ctx.closePath();
    ctx.fillStyle = "rgba(246,236,215,0.92)";
    ctx.fill();
    ctx.restore();
  }
  // The lantern buoy itself, marking the far spot.
  const buoyX = xForCast(0.93);
  const bob = Math.sin(t * 1.6) * 3;
  ctx.save();
  ctx.translate(buoyX, VIEW.surface + bob);
  ctx.fillStyle = "#b5502f";
  ctx.beginPath();
  ctx.moveTo(-13, 2); ctx.lineTo(13, 2); ctx.lineTo(8, 13); ctx.lineTo(-8, 13); ctx.closePath(); ctx.fill();
  ctx.fillRect(-2, -22, 4, 24);
  ctx.beginPath(); ctx.arc(0, -27, 6, 0, Math.PI * 2);
  ctx.fillStyle = hour > 16.4 ? "#ffd27a" : "#e8dcc0"; ctx.fill();
  ctx.restore();
}

function drawWater(ctx, pal, hour, t, weather, spot) {
  const g = ctx.createLinearGradient(0, VIEW.surface, 0, VIEW.h);
  g.addColorStop(0, pal.sea);
  g.addColorStop(0.35, mix(pal.sea, pal.deep, 0.55));
  g.addColorStop(1, pal.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.surface, VIEW.w, VIEW.h - VIEW.surface);

  // Sun path glitter on the surface band.
  const dayFrac = (hour - 6) / 13;
  const sunX = 180 + dayFrac * 940;
  ctx.fillStyle = "rgba(255,226,160,0.5)";
  for (let i = 0; i < 46; i++) {
    const yy = VIEW.surface + 3 + hash(i + 90) * 30;
    const spread = 26 + (yy - VIEW.surface) * 2.6;
    const xx = sunX + (hash(i + 130) - 0.5) * spread * 2 + Math.sin(t * 1.7 + i) * 5;
    ctx.fillRect(xx, yy, 9 + hash(i + 170) * 20, 2);
  }
  // Wavelets: short pale strokes, denser in a chop.
  const waveCount = weather === "calm" ? 34 : weather === "squall" ? 80 : 58;
  ctx.strokeStyle = "rgba(240,248,238,0.4)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < waveCount; i++) {
    const wx = hash(i + 210) * VIEW.w + Math.sin(t * 0.9 + i * 1.3) * 7;
    const wy = VIEW.surface + 4 + hash(i + 260) * 44;
    const len = 12 + hash(i + 300) * 26;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + len / 2, wy - 2.4, wx + len, wy);
    ctx.stroke();
  }
  // Light rays slanting into the cutaway.
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 5; i++) {
    const rx = 470 + i * 165 + Math.sin(t * 0.22 + i * 1.9) * 22;
    const ray = ctx.createLinearGradient(rx, VIEW.surface, rx + 90, VIEW.h);
    ray.addColorStop(0, hour > 17.4 ? "rgba(255,190,120,0.13)" : "rgba(220,245,230,0.14)");
    ray.addColorStop(1, "rgba(220,245,230,0)");
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, VIEW.surface);
    ctx.lineTo(rx + 54, VIEW.surface);
    ctx.lineTo(rx + 150, VIEW.h);
    ctx.lineTo(rx + 40, VIEW.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Seabed, rocks and kelp, denser at the kelp edge.
  ctx.fillStyle = mix(pal.deep, "#0a262c", 0.55);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.h);
  for (let x = 0; x <= VIEW.w; x += 64) {
    ctx.lineTo(x, VIEW.h - 26 - hash(x) * 22 - (x < 430 ? 16 : 0));
  }
  ctx.lineTo(VIEW.w, VIEW.h);
  ctx.closePath();
  ctx.fill();
  const kelpCount = spot === "kelp" ? 15 : spot === "piles" ? 7 : 4;
  ctx.strokeStyle = "rgba(46,111,94,0.85)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 0; i < kelpCount; i++) {
    const kx = 400 + hash(i + 340) * 250 + (spot === "kelp" ? 0 : i * 58);
    const kh = 90 + hash(i + 380) * 130;
    const sway = Math.sin(t * 0.8 + i * 1.4) * 12;
    ctx.beginPath();
    ctx.moveTo(kx, VIEW.h - 24);
    ctx.quadraticCurveTo(kx + sway, VIEW.h - 24 - kh * 0.6, kx + sway * 1.7, VIEW.h - 24 - kh);
    ctx.stroke();
    ctx.fillStyle = "rgba(94,154,110,0.8)";
    ctx.beginPath();
    ctx.ellipse(kx + sway * 1.7, VIEW.h - 24 - kh, 9, 15, sway * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
  // Seabed dressing: rocks, shells, starfish and rising bubbles.
  for (let i = 0; i < 16; i++) {
    const rx = 380 + hash(i + 520) * 860;
    const ry = VIEW.h - 18 - hash(i + 560) * 26;
    ctx.fillStyle = "rgba(16,48,52,0.85)";
    ctx.beginPath();
    ctx.ellipse(rx, ry, 16 + hash(i + 600) * 30, 8 + hash(i + 640) * 9, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(232,179,75,0.8)";
  for (let i = 0; i < 5; i++) {
    const sx = 460 + hash(i + 680) * 720;
    const sy = VIEW.h - 16 - hash(i + 720) * 14;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(hash(i + 760) * 3);
    ctx.beginPath();
    for (let arm = 0; arm < 5; arm++) {
      const a = arm / 5 * Math.PI * 2;
      ctx.ellipse(Math.cos(a) * 7, Math.sin(a) * 4, 8, 3.4, a, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = "rgba(240,250,246,0.5)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const bx = 420 + hash(i + 800) * 800;
    const by = VIEW.h - 40 - ((hash(i + 840) * 320 + t * (12 + hash(i + 880) * 18)) % 330);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(t * 2 + i) * 3, by, 1.6 + hash(i + 920) * 2.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (weather === "squall") {
    ctx.strokeStyle = "rgba(230,242,244,0.4)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 90; i++) {
      const rx = (hash(i + 420) * 1400 + t * 260) % 1340 - 30;
      const ry = (hash(i + 470) * 700 + t * 520) % 720;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 15);
      ctx.stroke();
    }
  }
}

function drawPier(ctx, hour, lanternLevel, t) {
  // Piles first, down into the water.
  for (const px of [46, 150, 254, 348]) {
    ctx.fillStyle = "#4c3826";
    ctx.fillRect(px, VIEW.deck, 17, VIEW.h - VIEW.deck - 30);
    ctx.fillStyle = "rgba(46,111,94,0.55)";
    ctx.fillRect(px, VIEW.surface + 26, 17, 90);
    ctx.strokeStyle = "rgba(240,248,238,0.35)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(px + 8, VIEW.surface + 3, 24 + Math.sin(t * 1.4 + px) * 3, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Deck planks with gaps and nail heads.
  ctx.fillStyle = "#7a5a38";
  ctx.fillRect(0, VIEW.deck, VIEW.pierEnd, 15);
  ctx.fillStyle = "#8a683f";
  for (let x = 0; x < VIEW.pierEnd; x += 46) ctx.fillRect(x + 2, VIEW.deck, 42, 15);
  ctx.fillStyle = "rgba(40,26,14,0.5)";
  for (let x = 20; x < VIEW.pierEnd; x += 46) {
    ctx.beginPath(); ctx.arc(x, VIEW.deck + 7, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#5d4429";
  ctx.fillRect(0, VIEW.deck + 15, VIEW.pierEnd, 8);
  // Crates, a coiled rope and the creel at the angler's feet.
  ctx.fillStyle = "#96703f";
  ctx.fillRect(58, VIEW.deck - 38, 52, 38);
  ctx.fillRect(74, VIEW.deck - 68, 42, 30);
  ctx.strokeStyle = "rgba(60,40,18,0.65)";
  ctx.lineWidth = 2;
  ctx.strokeRect(58, VIEW.deck - 38, 52, 38);
  ctx.strokeRect(74, VIEW.deck - 68, 42, 30);
  ctx.beginPath();
  ctx.moveTo(58, VIEW.deck - 38); ctx.lineTo(110, VIEW.deck);
  ctx.moveTo(110, VIEW.deck - 38); ctx.lineTo(58, VIEW.deck);
  ctx.stroke();
  ctx.strokeStyle = "#c9b083";
  ctx.lineWidth = 4;
  for (let r = 7; r <= 17; r += 5) {
    ctx.beginPath();
    ctx.ellipse(196, VIEW.deck - 3, r + 8, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lantern post at the pier end; lit after the upgrade, brighter at dusk.
  ctx.fillStyle = "#3d2c1c";
  ctx.fillRect(352, VIEW.deck - 104, 6, 104);
  ctx.fillRect(340, VIEW.deck - 110, 30, 7);
  const lit = lanternLevel > 0 && hour > 15.5;
  if (lit) {
    const glow = ctx.createRadialGradient(355, VIEW.deck - 88, 3, 355, VIEW.deck - 88, 96);
    glow.addColorStop(0, "rgba(255,214,140,0.85)");
    glow.addColorStop(1, "rgba(255,214,140,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(255, VIEW.deck - 190, 200, 200);
  }
  ctx.fillStyle = lit ? "#ffd27a" : "#d8cdb2";
  ctx.fillRect(347, VIEW.deck - 102, 16, 24);
  ctx.strokeStyle = "#3d2c1c";
  ctx.lineWidth = 2;
  ctx.strokeRect(347, VIEW.deck - 102, 16, 24);
}

// One fish, drawn from its catalogue entry: body plan, colours, markings.
export function drawFish(ctx, x, y, len, dir, sp, opts = {}) {
  const { alpha = 1, flop = 0, silhouette = false, mouthOpen = 0 } = opts;
  const depthRatio = { slim: 0.30, deep: 0.52, round: 0.44, long: 0.34, flat: 0.20, eel: 0.16 }[sp.shape] || 0.36;
  const hgt = len * depthRatio;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(flop);
  ctx.globalAlpha = alpha;
  const body = silhouette ? "rgba(14,44,48,0.55)" : sp.body;
  const belly = silhouette ? "rgba(14,44,48,0.4)" : sp.belly;
  const fin = silhouette ? "rgba(14,44,48,0.5)" : sp.fin;

  // Tail, forked or rounded by body plan.
  ctx.fillStyle = fin;
  ctx.beginPath();
  if (sp.shape === "eel") {
    ctx.moveTo(-len * 0.42, 0);
    ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.5, -len * 0.66, 0);
    ctx.quadraticCurveTo(-len * 0.62, hgt * 0.5, -len * 0.42, 0);
  } else {
    ctx.moveTo(-len * 0.34, 0);
    ctx.lineTo(-len * 0.56, -hgt * 0.72);
    ctx.quadraticCurveTo(-len * 0.46, 0, -len * 0.56, hgt * 0.72);
    ctx.closePath();
  }
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.2, -hgt * 0.4);
  ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.18, -hgt * 0.42);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.4, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.62, len * 0.28, -hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.5, -hgt * 0.12, len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.5, hgt * 0.16, len * 0.26, hgt * 0.38);
  ctx.quadraticCurveTo(-len * 0.12, hgt * 0.6, -len * 0.4, 0);
  ctx.fill();
  if (!silhouette) {
    // Flank stripes and scale sheen.
    ctx.save();
    ctx.clip();
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = alpha * 0.34;
    for (let i = 0; i < 4; i++) {
      const sx = -len * 0.24 + i * len * 0.15;
      ctx.beginPath();
      ctx.ellipse(sx, 0, len * 0.035, hgt * 0.52, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = alpha * 0.35;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(len * 0.08, -hgt * 0.3, len * 0.3, hgt * 0.14, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = alpha;
    // Pectoral fin, gill curve, eye and mouth.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.16, hgt * 0.12);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.55, -len * 0.1, hgt * 0.42);
    ctx.quadraticCurveTo(len * 0.04, hgt * 0.14, len * 0.16, hgt * 0.12);
    ctx.fill();
    ctx.strokeStyle = "rgba(20,40,40,0.45)";
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, hgt * 0.36, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = "#12262a";
    ctx.beginPath();
    ctx.arc(len * 0.36, -hgt * 0.12, Math.max(2, len * 0.035), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(len * 0.37, -hgt * 0.15, Math.max(0.8, len * 0.013), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(20,40,40,0.7)";
    ctx.lineWidth = Math.max(1.4, len * 0.018);
    ctx.beginPath();
    if (mouthOpen > 0.1) {
      ctx.fillStyle = "rgba(24,36,38,0.85)";
      ctx.beginPath();
      ctx.ellipse(len * 0.47, hgt * 0.05, len * 0.032, hgt * 0.13 * mouthOpen, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
    } else {
      ctx.moveTo(len * 0.42, hgt * 0.1);
      ctx.quadraticCurveTo(len * 0.48, hgt * 0.05, len * 0.5, 0);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawAngler(ctx, pose, rodLevel, t) {
  const baseX = 296, deckY = VIEW.deck;
  const lean = pose.lean || 0;
  ctx.save();
  ctx.translate(baseX, deckY);
  ctx.scale(1.14, 1.14);
  // Boots and oilskin trousers.
  ctx.fillStyle = "#2c3a34";
  ctx.fillRect(-13, -52, 11, 52);
  ctx.fillRect(3, -52, 11, 52);
  ctx.fillStyle = "#1c2622";
  ctx.fillRect(-16, -6, 16, 6);
  ctx.fillRect(2, -6, 17, 6);
  // Coat, leaning into the fight.
  ctx.save();
  ctx.rotate(lean);
  ctx.fillStyle = "#b5502f";
  ctx.beginPath();
  ctx.moveTo(-16, -52);
  ctx.quadraticCurveTo(-19, -104, -8, -118);
  ctx.lineTo(13, -118);
  ctx.quadraticCurveTo(20, -96, 16, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#9c4527";
  ctx.fillRect(-16, -66, 33, 7);
  ctx.fillStyle = "#e8b34b";
  ctx.fillRect(-3, -66, 7, 7);
  // Head, sou'wester hat, beard.
  ctx.fillStyle = "#e0aa7e";
  ctx.beginPath(); ctx.arc(3, -130, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6e5136";
  ctx.beginPath();
  ctx.ellipse(7, -120, 8, 9, 0.2, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#e8b34b";
  ctx.beginPath();
  ctx.ellipse(2, -140, 21, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1, -141, 12, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#12262a";
  ctx.beginPath(); ctx.arc(11, -131, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Arms to the rod grip; the rod itself bends with tension.
  const gripX = 30 + lean * 60, gripY = -96;
  ctx.strokeStyle = "#b5502f";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(8, -110);
  ctx.quadraticCurveTo(24, -104, gripX, gripY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4, -104);
  ctx.quadraticCurveTo(18, -88, gripX - 9, gripY + 9);
  ctx.stroke();
  ctx.fillStyle = "#e0aa7e";
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();

  const rodLen = 168 + rodLevel * 26;
  const angle = pose.rodAngle ?? -0.72;
  const bend = pose.bend || 0;
  const tipX = gripX + Math.cos(angle) * rodLen;
  const tipY = gripY + Math.sin(angle) * rodLen + bend * 74;
  const midX = gripX + Math.cos(angle) * rodLen * 0.55;
  const midY = gripY + Math.sin(angle) * rodLen * 0.55 + bend * 26;
  ctx.strokeStyle = ["#8a683f", "#6e5136", "#33514d", "#17302e"][rodLevel] || "#6e5136";
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(gripX - Math.cos(angle) * 20, gripY - Math.sin(angle) * 20);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(246,236,215,0.8)";
  for (let i = 1; i <= 4; i++) {
    const f = i / 4.6;
    const gx = (1 - f) * (1 - f) * gripX + 2 * (1 - f) * f * midX + f * f * tipX;
    const gy = (1 - f) * (1 - f) * gripY + 2 * (1 - f) * f * midY + f * f * tipY;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 3.2 - f * 1.2, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel under the grip, handle turning while reeling.
  ctx.fillStyle = "#c98a2d";
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a5f1e";
  ctx.lineWidth = 2.4;
  const spin = pose.reeling ? t * 14 : 0.7;
  ctx.beginPath();
  ctx.moveTo(gripX - 4, gripY + 13);
  ctx.lineTo(gripX - 4 + Math.cos(spin) * 11, gripY + 13 + Math.sin(spin) * 11);
  ctx.stroke();
  ctx.restore();
  return { tipX: baseX + tipX * 1.14, tipY: deckY + tipY * 1.14 };
}

function drawLine(ctx, from, to, sag, tension) {
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2 + sag;
  ctx.strokeStyle = tension > 0.82 ? "rgba(255,236,200,0.98)" : "rgba(246,246,238,0.88)";
  ctx.lineWidth = tension > 0.82 ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  if (tension > 0.82) {
    ctx.strokeStyle = "rgba(181,80,47,0.55)";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(midX, midY, to.x, to.y);
    ctx.stroke();
  }
}

export function drawScene(ctx, view) {
  const { hour, t, weather, spot } = view;
  const pal = paletteAt(hour);
  drawSky(ctx, pal, hour, t, weather);
  drawHeadland(ctx, pal, hour, t);
  drawWater(ctx, pal, hour, t, weather, spot);

  // Ambient fish: silhouettes cruising their depth bands.
  for (const f of view.ambient || []) {
    drawFish(ctx, f.x, f.y, f.len, f.dir, f.species, { alpha: 0.82, silhouette: f.far });
  }
  // The fish that is reading the lure, drawn in full colour.
  if (view.suitor) {
    const s = view.suitor;
    drawFish(ctx, s.x, s.y, s.len, s.dir, s.species, { mouthOpen: s.mouth || 0 });
  }

  drawPier(ctx, hour, view.lanternLevel || 0, t);
  const tip = drawAngler(ctx, view.pose || {}, view.rodLevel || 0, t);

  // Aim marker on the surface while choosing a cast.
  if (view.aim) {
    const ax = xForCast(view.aim.frac);
    ctx.strokeStyle = "rgba(246,236,215,0.95)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.ellipse(ax, VIEW.surface + 3, 34, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#f6ecd7";
    ctx.beginPath(); ctx.arc(ax, VIEW.surface + 3, 3.4, 0, Math.PI * 2); ctx.fill();
    // Dotted preview arc from rod tip to the marker.
    ctx.strokeStyle = "rgba(246,236,215,0.55)";
    ctx.setLineDash([3, 8]);
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + ax) / 2, Math.min(tip.tipY, VIEW.surface) - 92 - (view.aim.power || 0) * 60, ax, VIEW.surface);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // The line, lure and hooked fish.
  const target = view.hooked
    ? { x: view.hooked.x + view.hooked.dir * view.hooked.len * 0.5,
        y: view.hooked.y - Math.sin(view.hooked.flop || 0) * view.hooked.len * 0.34 }
    : view.lure;
  if (target && view.lineOut) {
    drawLine(ctx, { x: tip.tipX, y: tip.tipY }, target, view.sag ?? 26, view.tension || 0);
  }
  if (view.lure && view.lineOut && !view.hooked && !view.hideLureIcon) {
    const lure = view.lure;
    if (lure.y < VIEW.surface - 2) {
      ctx.fillStyle = "#e8b34b";
      ctx.beginPath(); ctx.ellipse(lure.x, lure.y, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Bobber at the surface, lure hanging at depth on a drop line.
      ctx.fillStyle = "#b5502f";
      ctx.beginPath(); ctx.arc(lure.x, VIEW.surface + 1, 6, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#f6ecd7";
      ctx.beginPath(); ctx.arc(lure.x, VIEW.surface + 1, 6, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = "rgba(246,246,238,0.6)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lure.x, VIEW.surface + 4);
      ctx.lineTo(lure.x, lure.y);
      ctx.stroke();
      ctx.fillStyle = "#e8b34b";
      ctx.beginPath(); ctx.ellipse(lure.x, lure.y, 8, 4.4, Math.sin(t * 3) * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#c98a2d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lure.x - 6, lure.y + 3);
      ctx.quadraticCurveTo(lure.x - 12, lure.y + 9, lure.x - 5, lure.y + 12);
      ctx.stroke();
    }
  }
  if (view.hooked) {
    const hk = view.hooked;
    drawFish(ctx, hk.x, hk.y, hk.len, hk.dir, hk.species, {
      flop: hk.flop || 0, mouthOpen: 0.8,
    });
  }
  if (view.netFish) {
    const nf = view.netFish;
    drawFish(ctx, nf.x, nf.y, nf.len, nf.dir, nf.species, { flop: nf.flop || 0 });
    ctx.strokeStyle = "rgba(246,236,215,0.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(nf.x, nf.y + 8, nf.len * 0.62, nf.len * 0.3, 0, 0, Math.PI);
    ctx.stroke();
  }

  // Ripples and splash particles.
  for (const r of view.ripples || []) {
    ctx.strokeStyle = `rgba(240,248,238,${Math.max(0, 0.65 - r.age * 0.5)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, VIEW.surface + 3, 8 + r.age * 46, 2.4 + r.age * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of view.particles || []) {
    ctx.fillStyle = `rgba(240,250,246,${Math.max(0, 0.9 - p.age * 1.1)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bite flash: a brass ring and mark over the bobber.
  if (view.biteFlash && view.lure) {
    const bx = view.lure.x, by = VIEW.surface - 34;
    ctx.fillStyle = "#b5502f";
    ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f6ecd7";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#f6ecd7";
    ctx.font = "700 24px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("!", bx, by + 8);
  }

  // Depth ruler on the right edge, in metres.
  if (view.maxDepth) {
    ctx.fillStyle = "rgba(246,236,215,0.85)";
    ctx.font = "12px Avenir Next, sans-serif";
    ctx.textAlign = "left";
    for (let d = 1; d <= Math.floor(view.maxDepth); d++) {
      const yy = depthToY(d, view.maxDepth);
      ctx.fillRect(VIEW.w - 34, yy, 12, 1.6);
      ctx.fillText(`${d} m`, VIEW.w - 62, yy + 4);
    }
    if (view.lure && view.lineOut && !view.hooked && !view.hideLureIcon) {
      const ly = view.lure.y;
      ctx.fillStyle = "#e8b34b";
      ctx.beginPath();
      ctx.moveTo(VIEW.w - 40, ly);
      ctx.lineTo(VIEW.w - 28, ly - 6);
      ctx.lineTo(VIEW.w - 28, ly + 6);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Gentle vignette to seat the frame.
  const vig = ctx.createRadialGradient(640, 350, 420, 640, 360, 860);
  vig.addColorStop(0, "rgba(8,28,28,0)");
  vig.addColorStop(1, "rgba(8,28,28,0.26)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  return tip;
}
