// Dawn Ledger shell: input, HUD, panels and the frame loop.
// The engine decides what happens; this file shows it and listens.

import { Game, LEDGER_GOAL } from "./engine.js";
import { drawScene, VIEW, depthToY, xForCast } from "./art.js";
import { SPECIES, SPOTS, GEAR, LURES, speciesById } from "./species.js";
import { HarbourAudio } from "./audio.js";

const canvas = document.getElementById("sea");
const ctx = canvas.getContext("2d");
const els = Object.fromEntries(
  ["clock", "phase", "purse", "goal", "caught", "streak", "weather", "tide",
   "spots", "prompt-title", "prompt-body", "gauge", "gauge-label",
   "gauge-value", "gauge-fill", "gauge-zone", "gauge-note",
   "catch-card", "panel", "toast", "subtitle", "btn-shop", "btn-log", "btn-help", "btn-sound"]
    .map((id) => [id, document.getElementById(id)]));

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const seed = Number(params.get("seed") || 20261213);
const game = new Game(seed);
const audio = new HarbourAudio();
let panel = null; // "shop" | "log" | "help" | "pause" | "dayend"
let paused = false;
let toastT = 0;
const input = { reelHeld: false, depthDir: 0 };
const keys = new Set();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (shot) {
  game.setupShot(shot);
  if (shot === "shop") panel = "shop";
  if (shot === "catch") showCatchCard(game.lastCatch);
} else {
  restoreSave();
}

function restoreSave() {
  try {
    const raw = localStorage.getItem("dawn-ledger-save");
    if (!raw) return;
    const save = JSON.parse(raw);
    game.coins = save.coins ?? game.coins;
    game.gear = { ...game.gear, ...save.gear };
    game.speciesLog = save.speciesLog || {};
    game.bestDay = save.bestDay || 0;
    game.day = save.day || 1;
  } catch { /* a fresh ledger is fine */ }
}
function persist() {
  if (shot) return;
  try {
    localStorage.setItem("dawn-ledger-save", JSON.stringify({
      coins: game.coins, gear: game.gear, speciesLog: game.speciesLog,
      bestDay: game.bestDay, day: game.day,
    }));
  } catch { /* private mode: play on without saving */ }
}

// ---- spots ---------------------------------------------------------------
function renderSpots() {
  els.spots.innerHTML = SPOTS.map((s, i) => `
    <button type="button" role="tab" data-spot="${s.id}"
      aria-selected="${game.spotId === s.id}">
      <strong>${i + 1}. ${s.name}</strong><span>${s.depth} — ${s.blurb}</span>
    </button>`).join("");
  for (const btn of els.spots.querySelectorAll("button")) {
    btn.addEventListener("click", () => {
      audio.ensure();
      if (game.setSpot(btn.dataset.spot)) {
        toast(`${game.spot.name} — ${game.spot.blurb}`);
        renderSpots();
      } else if (game.phase !== "aim") {
        toast("Reel in before moving spots");
      }
    });
  }
}
renderSpots();

// ---- toasts and prompts ----------------------------------------------------
function toast(text, seconds = 2.6) {
  els.toast.textContent = text;
  els.toast.hidden = false;
  toastT = seconds;
}
function suitorHint(sp) {
  if (sp.rarity === "legendary") return "The water goes very quiet. Something old is reading the lure.";
  const where = sp.depth[1] < 2 ? "a shallow flash" : sp.depth[0] > 2.6 ? "a deep, slow shadow" : "a mid-water shadow";
  const lureFit = sp.lure === game.lureId ? "It likes this lure." : "It is not sure about this lure.";
  return `${where[0].toUpperCase()}${where.slice(1)} circles the lure. ${lureFit}`;
}
function promptFor() {
  const g = game;
  switch (g.phase) {
    case "aim": return ["Aim with the mouse",
      `Hold mouse or Space to charge, release to cast into ${g.spot.name}. ` +
      `Lure: ${LURES.find((l) => l.id === g.lureId).name} (Q to change). Keys 1–4 move spot, B shop, L ledger.`];
    case "charging": return ["Charging the cast…",
      "Release in the pale band for a clean throw. Full power overshoots into rough water."];
    case "flying": return ["Away it goes", "Watch the splash — then set the lure depth with W and S."];
    case "waiting": return ["Waiting on the water",
      `Lure at ${g.lureDepth.toFixed(1)} m. W/S change depth, A/D or click to jiggle, R to reel in and recast.`];
    case "nibble": return ["Something is reading the lure",
      `${suitorHint(g.suitor.species)} Do not strike at nibbles — wait for the bobber to go under.`];
    case "bite": return ["Now! Strike!",
      "Click or press Space before the fish spits the hook. The first instant is a perfect hook."];
    case "fight": {
      const hk = g.hooked;
      if (hk.mood === "surge") return [`${hk.species.name} surges — ease off!`,
        "Release to let it run. Holding through a surge is how lines snap."];
      if (hk.mood === "rest") return [`${hk.species.name} rests — reel now`,
        "Hold mouse or Space to gain line while it catches its breath."];
      return [`Fighting a ${hk.species.name}`,
        `${hk.distance.toFixed(0)} m of line out. Hold to reel, release when it surges. Watch the tension.`];
    }
    case "caught": return ["In the creel",
      "Enter or click the card to fish on. The ledger keeps every coin of it."];
    case "dayend": return ["The lantern is lit, the day is done",
      "Open the ledger for the tally, then start tomorrow with your gear and log intact."];
    default: return ["Dawn Ledger", ""];
  }
}

// ---- gauge -----------------------------------------------------------------
function updateGauge() {
  const g = game;
  let show = false, label = "", value = "", frac = 0, note = "", zone = null;
  if (g.phase === "charging") {
    show = true; label = "cast power"; frac = g.power;
    value = `${Math.round(g.power * 100)}%`;
    zone = [0.55, 0.8];
    note = "release in the pale band for a clean throw";
  } else if (g.phase === "fight") {
    const hk = g.hooked;
    show = true; label = hk.mood === "surge" ? "line tension — ease off" : "line tension";
    frac = Math.min(1, hk.tension);
    value = `${Math.round(hk.tension * 100)}%`;
    zone = [0, 0.55];
    note = hk.strain > 0.05
      ? "the line is singing — one more surge held and it snaps"
      : `${hk.distance.toFixed(0)} m out, fish ${Math.round(hk.stamina / hk.maxStamina * 100)}% fresh`;
  } else if (g.phase === "bite") {
    show = true; label = "strike window"; frac = g.biteT / g.biteWindow;
    value = "now";
    zone = [0.58, 1];
    note = "strike while the bar is in the pale band for a perfect hook";
  } else if (["waiting", "nibble"].includes(g.phase)) {
    show = true; label = "lure depth";
    frac = g.lureDepth / g.spot.maxDepth;
    value = `${g.lureDepth.toFixed(1)} m`;
    note = "W and S walk the lure down and up the water column";
  }
  els.gauge.hidden = !show;
  if (!show) return;
  els["gauge-label"].textContent = label;
  els["gauge-value"].textContent = value;
  els["gauge-fill"].style.transform = `scaleX(${frac})`;
  els["gauge-note"].textContent = note;
  if (zone) {
    els["gauge-zone"].style.left = `${zone[0] * 100}%`;
    els["gauge-zone"].style.width = `${(zone[1] - zone[0]) * 100}%`;
    els["gauge-zone"].hidden = false;
  } else {
    els["gauge-zone"].hidden = true;
  }
}

// ---- catch card --------------------------------------------------------------
function showCatchCard(entry) {
  const sp = entry.species;
  const tags = [
    entry.isNew ? "new species for the ledger" : null,
    entry.isBest && !entry.isNew ? "your heaviest yet" : null,
    entry.quality === "perfect" ? "perfect hook +15%" : null,
    entry.streak > 1 ? `streak ×${entry.streak}` : null,
    entry.notice ? "harbour notice — paid double" : null,
  ].filter(Boolean).join(" · ");
  els["catch-card"].innerHTML = `
    <span class="rarity">${sp.rarity}${tags ? ` — ${tags}` : ""}</span>
    <h2>${sp.name}</h2>
    <p class="latin">${sp.latin}. ${sp.note}</p>
    <div class="catch-grid">
      <div><span>weight</span><strong>${entry.weight.toFixed(2)} kg</strong></div>
      <div><span>length</span><strong>${entry.lengthCm} cm</strong></div>
      <div><span>catch no.</span><strong>${game.caughtToday} today</strong></div>
    </div>
    <p class="worth">Worth <b>${entry.value} coins</b> (base ${entry.base}) —
      purse now <b>${game.coins} coins</b>, ${game.earnedToday} earned today
      of the ${LEDGER_GOAL} ledger goal.</p>
    <button type="button" id="catch-continue">Fish on</button>`;
  els["catch-card"].hidden = false;
  document.getElementById("catch-continue").addEventListener("click", dismissCatch);
}
function hideCatchCard() { els["catch-card"].hidden = true; }
function dismissCatch() {
  hideCatchCard();
  game.dismissCatch();
  if (game.phase === "dayend") openPanel("dayend");
}

// ---- panels ------------------------------------------------------------------
function ledgerRows(limit = 8) {
  if (!game.ledger.length) {
    return `<tr><td colspan="4">Nothing in the creel yet. The first cast writes the first line.</td></tr>`;
  }
  return game.ledger.slice(0, limit).map((e) => `
    <tr><td>${e.species.name}${e.isNew ? " (new)" : ""}</td>
    <td class="num">${e.weight.toFixed(2)} kg</td>
    <td class="num">${e.lengthCm} cm</td>
    <td class="num">${e.value} coins</td></tr>`).join("");
}
function shopPanel() {
  const items = GEAR.map((gear) => {
    const level = game.gear[gear.id];
    const maxed = level >= gear.max;
    const price = maxed ? null : gear.prices[level + 1];
    const pips = "●".repeat(level) + "○".repeat(gear.max - level);
    return `<div class="shop-item">
      <span class="lvl">${gear.name} ${pips}</span>
      <strong>${gear.levels[level]}</strong>
      <p>${gear.blurb}${maxed ? "" : `<br>Next: ${gear.levels[level + 1]}.`}</p>
      <button type="button" class="buy" data-buy="${gear.id}"
        ${maxed || game.coins < price ? "disabled" : ""}>
        ${maxed ? "Best on the pier" : `Buy for ${price} coins`}</button>
    </div>`;
  }).join("");
  const lures = LURES.map((l) => `
    <button type="button" class="buy" data-lure="${l.id}"
      style="${game.lureId === l.id ? "" : "background:var(--paper);color:var(--ink)"}">
      ${l.name}</button>`).join(" ");
  return `<h2>Tackle shop &amp; day ledger</h2>
    <p class="sub">Day ${game.day} at Kelpwater. <b>${game.caughtToday} fish caught,
      ${game.earnedToday} coins earned today</b> of the ${LEDGER_GOAL} ledger goal —
      purse <b>${game.coins} coins</b>. Gear is kept overnight; the ledger starts fresh.</p>
    <table class="ledger"><thead><tr><th>latest catches</th><th class="num">weight</th>
      <th class="num">length</th><th class="num">worth</th></tr></thead>
      <tbody>${ledgerRows(3)}
      <tr class="total"><td>today so far</td><td class="num">${game.caughtToday} fish</td>
      <td></td><td class="num">${game.earnedToday} coins</td></tr></tbody></table>
    <h3>Tackle</h3><div class="shop-grid">${items}</div>
    <h3>Lure on the line</h3>
    <p class="sub">${LURES.find((l) => l.id === game.lureId).blurb}. Match the lure to the fish you are after.</p>
    <div>${lures}</div>
    <button type="button" class="close" data-close>Back to the water (B)</button>`;
}
function logPanel() {
  const cells = SPECIES.map((sp) => {
    const known = game.speciesLog[sp.id];
    return `<div class="species-cell ${known ? "" : "unknown"}">
      <strong>${known ? sp.name : "— not yet caught —"}</strong>
      ${known ? `${sp.rarity} · caught ${known.count} · best ${known.best.toFixed(2)} kg`
              : `${sp.rarity} · ${sp.depth[0]}–${sp.depth[1]} m · ${LURES.find((l) => l.id === sp.lure).name.toLowerCase()}`}
    </div>`;
  }).join("");
  const found = Object.keys(game.speciesLog).length;
  return `<h2>Day ledger</h2>
    <p class="sub">Day ${game.day}, ${game.clockText}. <b>${game.caughtToday} fish,
      ${game.earnedToday} coins earned</b> toward the ${LEDGER_GOAL} goal.
      Best streak today ×${game.bestStreak}. Purse ${game.coins} coins.
      ${found} of ${SPECIES.length} Kelpwater species in the book.</p>
    <table class="ledger"><thead><tr><th>catch</th><th class="num">weight</th>
      <th class="num">length</th><th class="num">worth</th></tr></thead>
      <tbody>${ledgerRows(10)}
      <tr class="total"><td>day's worth so far</td><td class="num">${game.caughtToday} fish</td>
      <td></td><td class="num">${game.earnedToday} coins</td></tr></tbody></table>
    <h3>Species book</h3><div class="species-grid">${cells}</div>
    <button type="button" class="close" data-close>Back to the water (L)</button>`;
}
function helpPanel() {
  return `<h2>How to fish Kelpwater</h2>
    <p class="sub">One day, dawn to dusk. Fill the ledger past ${LEDGER_GOAL} coins,
      spend the purse on tackle, and be on the Lantern Buoy at dusk if you
      want a word with Old Brassback.</p>
    <p class="keys">
      <b>Mouse</b> aim · <b>hold mouse / Space</b> charge, release to cast<br>
      <b>1–4</b> fishing spot · <b>Q</b> change lure · <b>W / S</b> lure depth<br>
      <b>A / D</b> or click jiggle the lure · <b>R</b> reel in and recast<br>
      <b>Click / Space</b> strike when the bobber goes under — not at nibbles<br>
      <b>Hold</b> to reel in the fight, <b>release</b> through a surge or the line snaps<br>
      <b>B</b> tackle shop · <b>L</b> day ledger · <b>H</b> this page · <b>M</b> sound · <b>P</b> pause
    </p>
    <p class="sub">Reading the water: species keep their own depths, hours and
      lures — the ledger's species book records what you have learned.
      Weather and tide move the bite; a chop brings the bass in, a squall
      sends everything deep. Consecutive catches build a streak bonus.</p>
    <button type="button" class="close" data-close>Back to the water (H)</button>`;
}
function dayendPanel() {
  return `<h2>The day is written up</h2>
    <p class="sub">Day ${game.day} at Kelpwater: <b>${game.caughtToday} fish,
      ${game.earnedToday} coins earned</b>, best streak ×${game.bestStreak}.
      Grade: <b>${game.dayGrade()}</b>. Purse ${game.coins} coins —
      spend it in the shop before tomorrow, gear carries over.</p>
    <table class="ledger"><thead><tr><th>catch</th><th class="num">weight</th>
      <th class="num">length</th><th class="num">worth</th></tr></thead>
      <tbody>${ledgerRows(10)}
      <tr class="total"><td>what the day was worth</td><td class="num">${game.caughtToday} fish</td>
      <td></td><td class="num">${game.earnedToday} coins</td></tr></tbody></table>
    <button type="button" class="wide" data-nextday>Start day ${game.day + 1} at dawn</button>
    <button type="button" class="close" data-shop>Tackle shop first</button>`;
}
function openPanel(name) {
  panel = name;
  const html = { shop: shopPanel, log: logPanel, help: helpPanel, dayend: dayendPanel }[name]();
  els.panel.innerHTML = html;
  els.panel.hidden = false;
  for (const btn of els.panel.querySelectorAll("[data-close]")) {
    btn.addEventListener("click", closePanel);
  }
  for (const btn of els.panel.querySelectorAll("[data-buy]")) {
    btn.addEventListener("click", () => {
      const result = game.buy(btn.dataset.buy);
      if (result.ok) {
        audio.coin();
        toast(`${result.name} — yours for ${result.price} coins`);
        persist();
        openPanel("shop");
      } else {
        toast(result.why);
      }
    });
  }
  for (const btn of els.panel.querySelectorAll("[data-lure]")) {
    btn.addEventListener("click", () => {
      if (game.setLure(btn.dataset.lure)) openPanel("shop");
      else toast("Reel in before changing the lure");
    });
  }
  const next = els.panel.querySelector("[data-nextday]");
  if (next) next.addEventListener("click", () => {
    game.nextDay();
    closePanel();
    renderSpots();
    persist();
    toast(`Day ${game.day} — first light on Kelpwater`);
  });
  const shopBtn = els.panel.querySelector("[data-shop]");
  if (shopBtn) shopBtn.addEventListener("click", () => openPanel("shop"));
}
function closePanel() {
  panel = null;
  els.panel.hidden = true;
}
function togglePanel(name) {
  if (panel === name) closePanel();
  else openPanel(name);
}
els["btn-shop"].addEventListener("click", () => { audio.ensure(); togglePanel("shop"); });
els["btn-log"].addEventListener("click", () => { audio.ensure(); togglePanel("log"); });
els["btn-help"].addEventListener("click", () => { audio.ensure(); togglePanel("help"); });
els["btn-sound"].addEventListener("click", () => {
  audio.ensure();
  const muted = audio.toggleMute();
  els["btn-sound"].innerHTML = `${muted ? "Sound off" : "Sound on"} <kbd>M</kbd>`;
});

// ---- events from the engine ---------------------------------------------------
function handleEvents() {
  for (const ev of game.drainEvents()) {
    switch (ev.type) {
      case "cast": audio.cast(); break;
      case "plop": audio.plop(); break;
      case "jiggle": audio.nibble(); break;
      case "nibble": audio.nibble(); toast("Nibble… wait for it", 1.1); break;
      case "bite": audio.bite(); break;
      case "hook":
        audio.hook();
        toast(ev.quality === "perfect" ? "Perfect hook!" : `Hooked — ${ev.species.name}`);
        break;
      case "surge": break;
      case "leap": audio.splash(1.15); break;
      case "reelClick": audio.reelClick(); break;
      case "caught":
        audio.catchChime({ common: 0, uncommon: 1, rare: 2, legendary: 3 }[ev.species.rarity]);
        showCatchCard(ev);
        persist();
        break;
      case "snapped":
        audio.snap();
        toast(`The line snapped — the ${ev.species.name} keeps the lure`);
        break;
      case "spooled":
        audio.escape();
        toast(`Spooled! The ${ev.species.name} took every metre`);
        break;
      case "spooked":
        audio.escape();
        toast("Struck at a nibble — it spooked. Read the fish, wait for the bite.");
        break;
      case "missed":
        audio.escape();
        toast("Too slow — it spat the hook");
        break;
      case "weather":
        audio.setWeather(ev.weather.id);
        toast(`${ev.weather.name} — ${ev.weather.note}`);
        break;
      case "dayend":
        audio.bell();
        persist();
        if (!panel) openPanel("dayend");
        break;
      case "buy": break;
      default: break;
    }
  }
}

// ---- input ----------------------------------------------------------------------
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW.w,
    y: (event.clientY - rect.top) / rect.height * VIEW.h,
  };
}
canvas.addEventListener("mousemove", (event) => {
  if (game.phase !== "aim" && game.phase !== "charging") return;
  const { x } = canvasPos(event);
  const frac = (x - 430) / 790;
  game.aimFrac = Math.max(game.spot.cast[0], Math.min(game.spot.cast[1], frac));
});
function press() {
  audio.ensure();
  if (panel) return;
  if (game.phase === "aim") game.beginCharge();
  else if (game.phase === "fight") input.reelHeld = true;
  else if (["waiting", "nibble", "bite"].includes(game.phase)) game.hookAttempt();
  else if (game.phase === "caught") dismissCatch();
}
function release() {
  if (game.phase === "charging") game.releaseCast();
  input.reelHeld = false;
}
canvas.addEventListener("mousedown", press);
window.addEventListener("mouseup", release);
window.addEventListener("keydown", (event) => {
  if (event.repeat) { keys.add(event.code); return; }
  keys.add(event.code);
  audio.ensure();
  const code = event.code;
  if (code === "Space") {
    event.preventDefault();
    press();
  } else if (code.startsWith("Digit")) {
    const spot = SPOTS[Number(code.slice(5)) - 1];
    if (spot && game.setSpot(spot.id)) { renderSpots(); toast(`${spot.name} — ${spot.blurb}`); }
  } else if (code === "KeyQ") {
    const i = LURES.findIndex((l) => l.id === game.lureId);
    const next = LURES[(i + 1) % LURES.length];
    if (game.setLure(next.id)) toast(`Lure: ${next.name} — ${next.blurb}`);
    else toast("Reel in before changing the lure");
  } else if (code === "KeyR") {
    game.reelInEmpty();
  } else if (code === "KeyB") togglePanel("shop");
  else if (code === "KeyL") togglePanel("log");
  else if (code === "KeyH") togglePanel("help");
  else if (code === "KeyM") els["btn-sound"].click();
  else if (code === "KeyP") {
    paused = !paused;
    toast(paused ? "Paused — P to fish on" : "Fishing on");
  } else if (code === "Escape") {
    if (panel) closePanel();
    else { paused = !paused; toast(paused ? "Paused — P to fish on" : "Fishing on"); }
  } else if (code === "Enter" && game.phase === "caught") dismissCatch();
  else if ((code === "KeyA" || code === "KeyD") && game.phase === "waiting") game.jiggle();
});
window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
  if (event.code === "Space") release();
});

// ---- frame ----------------------------------------------------------------------
function buildView(t) {
  const g = game;
  const pose = { rodAngle: -0.72, bend: 0.04, lean: 0, reeling: false };
  let lure = null;
  let lineOut = false;
  let sag = 30;
  if (g.phase === "charging") {
    pose.rodAngle = -0.72 - g.power * 0.5;
    pose.lean = -g.power * 0.06;
  } else if (g.phase === "flying") {
    pose.rodAngle = -0.35 + g.flyT * 0.3;
    const f = g.flyT;
    lure = {
      x: g.fromX + (g.lureX - g.fromX) * f,
      y: g.fromY + (VIEW.surface - g.fromY) * f - Math.sin(f * Math.PI) * 120,
    };
    lineOut = true;
    sag = 12;
  } else if (["waiting", "nibble", "bite"].includes(g.phase)) {
    pose.rodAngle = -0.58;
    pose.bend = g.phase === "bite" ? 0.3 : 0.08;
    lure = { x: g.lureX, y: depthToY(g.lureDepth, g.spot.maxDepth) };
    lineOut = true;
    sag = g.phase === "bite" ? 4 : 34;
  } else if (g.phase === "fight") {
    pose.rodAngle = -0.86;
    pose.bend = g.hooked.tension * 0.85;
    pose.lean = g.hooked.tension * 0.09;
    pose.reeling = input.reelHeld;
    lineOut = true;
    sag = Math.max(2, 30 * (1 - g.hooked.tension));
  } else if (g.phase === "caught") {
    pose.rodAngle = -0.5;
    pose.bend = 0.12;
    if (g.netFish) {
      lure = { x: g.netFish.x + g.netFish.len * 0.48, y: g.netFish.y };
      lineOut = true;
      sag = 18;
    }
  }
  return {
    hour: g.hour, t, weather: g.weather.id, spot: g.spotId,
    ambient: g.ambient,
    suitor: g.suitor && g.suitor.state !== "leaving" ? g.suitor : null,
    hooked: g.hooked,
    netFish: g.netFish || null,
    pose, rodLevel: g.gear.rod, lanternLevel: g.gear.lantern,
    lure, lineOut, sag,
    tension: g.hooked ? g.hooked.tension : 0,
    aim: ["aim", "charging"].includes(g.phase)
      ? { frac: g.aimFrac, power: g.power } : null,
    biteFlash: g.phase === "bite",
    ripples: g.ripples,
    particles: g.particles,
    maxDepth: g.spot.maxDepth,
    hideLureIcon: g.phase === "caught",
  };
}

function updateHud() {
  els.subtitle.textContent = game.noticeDone
    ? `notice filled: ${game.notice.name} paid double`
    : `harbour notice: ${game.notice.name} pays double today`;
  els.clock.textContent = game.clockText;
  els.phase.textContent = game.phaseName;
  els.purse.textContent = `${game.coins} coins`;
  els.goal.textContent = `${game.earnedToday} of ${LEDGER_GOAL} earned today`;
  els.caught.textContent = `${game.caughtToday} fish`;
  els.streak.textContent = game.streak > 1 ? `streak ×${game.streak}` : "no streak yet";
  els.weather.textContent = game.weather.name;
  els.tide.textContent = game.tideName;
  const [title, body] = promptFor();
  if (els["prompt-title"].textContent !== title) els["prompt-title"].textContent = title;
  if (els["prompt-body"].textContent !== body) els["prompt-body"].textContent = body;
  updateGauge();
}

let last = performance.now();
let gullT = 9;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    // Screenshot states: the real scene, held still at a chosen instant.
    drawScene(ctx, buildView(42));
    updateHud();
    if (panel && els.panel.hidden) openPanel(panel);
    requestAnimationFrame(frame);
    return;
  }
  input.depthDir = (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0)
    - (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0);
  if (keys.has("ArrowLeft")) game.aimFrac = Math.max(game.spot.cast[0], game.aimFrac - dt * 0.4);
  if (keys.has("ArrowRight")) game.aimFrac = Math.min(game.spot.cast[1], game.aimFrac + dt * 0.4);
  if (!paused && !panel) game.update(dt, input);
  handleEvents();
  if (toastT > 0) {
    toastT -= dt;
    if (toastT <= 0) els.toast.hidden = true;
  }
  gullT -= dt;
  if (gullT <= 0) { gullT = 11 + Math.random() * 14; audio.gull(); }
  const t = reducedMotion ? 42 : now / 1000;
  drawScene(ctx, buildView(t));
  updateHud();
  requestAnimationFrame(frame);
}
if (panel) openPanel(panel);
requestAnimationFrame(frame);
