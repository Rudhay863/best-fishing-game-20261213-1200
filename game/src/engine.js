// Dawn Ledger engine: one harbour day, cast to ledger.
// Phases: aim -> flying -> waiting -> nibble -> bite -> fight -> caught.
// The catch must be read, not mashed: nibbles are information, the bite is
// a short window, and the fight punishes reeling through a surge.

import { SPECIES, SPOTS, GEAR, WEATHERS, speciesById, spotById, rarityRank } from "./species.js";
import { VIEW, depthToY, xForCast } from "./art.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY_START = 6.15;
const DAY_END = 19.0;
const DAY_SECONDS = 380; // a full harbour day in about six and a half minutes
export const LEDGER_GOAL = 450;

export class Game {
  constructor(seed = 20261213) {
    this.rand = mulberry32(seed);
    this.events = [];
    this.day = 1;
    this.coins = 40;
    this.gear = { rod: 0, line: 0, reel: 0, bait: 0, lantern: 0, creel: 0 };
    this.lureId = "feather";
    this.spotId = "kelp";
    this.speciesLog = {}; // id -> {count, best}
    this.bestDay = 0;
    this.resetDay();
  }

  resetDay() {
    this.hour = DAY_START;
    this.phase = "aim";
    this.power = 0;
    this.aimFrac = 0.46;
    this.castFrac = 0.46;
    this.lureDepth = 1.4;
    this.lureX = xForCast(this.castFrac);
    this.flyT = 0;
    this.waitT = 0;
    this.suitor = null;
    this.hooked = null;
    this.lastCatch = null;
    this.ledger = [];
    this.caughtToday = 0;
    this.earnedToday = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.weather = WEATHERS[1];
    this.weatherT = 48;
    // The harbour notice: one species the fishmonger pays double for today.
    const noticePool = SPECIES.filter((s) => s.rarity === "uncommon" || s.rarity === "rare");
    this.notice = noticePool[Math.floor(this.rand() * noticePool.length)];
    this.noticeDone = false;
    this.message = null;
    this.particles = [];
    this.ripples = [];
    this.ambient = [];
    for (let i = 0; i < 10; i++) this.ambient.push(this.makeAmbient(true));
  }

  get spot() { return spotById(this.spotId); }
  get phaseName() {
    if (this.hour < 8) return "first light";
    if (this.hour < 11) return "morning tide";
    if (this.hour < 15) return "midday slack";
    if (this.hour < 17.2) return "afternoon breeze";
    if (this.hour < 18.4) return "golden hour";
    return "dusk — lantern time";
  }
  get tideName() {
    const t = Math.sin((this.hour - 6) / 13 * Math.PI * 2);
    return t > 0.35 ? "tide rising" : t < -0.35 ? "tide falling" : "slack water";
  }
  get clockText() {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  drainEvents() { const e = this.events; this.events = []; return e; }

  // ---- ambient harbour life --------------------------------------------
  poolForNow() {
    return SPECIES.filter((s) =>
      s.spots.includes(this.spotId) &&
      this.hour >= s.hours[0] - 0.4 && this.hour <= s.hours[1] + 0.2);
  }
  pickSpecies() {
    const pool = this.poolForNow();
    const weighted = pool.map((s) => {
      let w = [10, 5.2, 2.1, 0.55][rarityRank(s.rarity)];
      if (s.lure === this.lureId) w *= 2.6;
      const midDepth = (s.depth[0] + s.depth[1]) / 2;
      w *= Math.max(0.12, 1.25 - Math.abs(midDepth - this.lureDepth) * 0.34);
      if (s.rarity === "legendary") {
        w *= this.hour > 17 ? 1 : 0.12;
        w *= 1 + this.gear.lantern * 1.5;
      }
      if (this.weather.id === "chop" && s.id === "bass") w *= 2.4;
      if (this.weather.id === "squall" && s.depth[0] > 2.4) w *= 1.7;
      return { s, w };
    });
    const total = weighted.reduce((sum, x) => sum + x.w, 0);
    let roll = this.rand() * total;
    for (const { s, w } of weighted) {
      roll -= w;
      if (roll <= 0) return s;
    }
    return weighted[weighted.length - 1].s;
  }
  makeAmbient(anywhere = false) {
    const pool = this.poolForNow();
    const sp = pool[Math.floor(this.rand() * pool.length)] || SPECIES[0];
    const depth = sp.depth[0] + this.rand() * (sp.depth[1] - sp.depth[0]);
    const dir = this.rand() < 0.5 ? 1 : -1;
    return {
      species: sp,
      x: anywhere ? 400 + this.rand() * 830 : (dir > 0 ? 380 : 1260),
      y: depthToY(Math.min(depth, this.spot.maxDepth), this.spot.maxDepth),
      depth,
      len: 44 + this.rand() * 62,
      dir,
      speed: 14 + this.rand() * 26,
      far: this.rand() < 0.45,
      wobble: this.rand() * Math.PI * 2,
    };
  }
  updateAmbient(dt, t) {
    for (let i = 0; i < this.ambient.length; i++) {
      const f = this.ambient[i];
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(t * 1.3 + f.wobble) * 4 * dt;
      if (f.x < 350 || f.x > 1290) this.ambient[i] = this.makeAmbient();
    }
  }

  // ---- player choices ---------------------------------------------------
  setSpot(id) {
    if (this.phase !== "aim" || id === this.spotId) return false;
    this.spotId = id;
    this.aimFrac = Math.min(Math.max(this.aimFrac, this.spot.cast[0]), this.spot.cast[1]);
    this.lureDepth = Math.min(this.lureDepth, this.spot.maxDepth - 0.4);
    this.ambient = this.ambient.map(() => this.makeAmbient(true));
    this.emit("spot", { spot: this.spot });
    return true;
  }
  setLure(id) {
    if (this.phase !== "aim") return false;
    this.lureId = id;
    this.emit("lure", { id });
    return true;
  }
  buy(gearId) {
    const gear = GEAR.find((g) => g.id === gearId);
    const level = this.gear[gearId];
    if (!gear || level >= gear.max) return { ok: false, why: "Already the best on the pier." };
    const price = gear.prices[level + 1];
    if (this.coins < price) return { ok: false, why: `Needs ${price} coins — the ledger says ${this.coins}.` };
    this.coins -= price;
    this.gear[gearId] = level + 1;
    this.emit("buy", { gearId, level: level + 1, price });
    return { ok: true, price, name: gear.levels[level + 1] };
  }

  // ---- casting ----------------------------------------------------------
  beginCharge() {
    if (this.phase !== "aim") return;
    this.phase = "charging";
    this.power = 0;
    this.chargeDir = 1;
  }
  releaseCast() {
    if (this.phase !== "charging") return;
    const spot = this.spot;
    const reach = 0.55 + this.gear.rod * 0.15;
    const wanted = spot.cast[0] + this.power * (spot.cast[1] - spot.cast[0]);
    this.castFrac = Math.min(1, Math.max(spot.cast[0] - 0.06,
      this.aimFrac + (wanted - this.aimFrac) * reach + (this.power > 0.93 ? 0.05 : 0)));
    this.phase = "flying";
    this.flyT = 0;
    this.fromX = 452;
    this.fromY = VIEW.deck - 150;
    this.lureX = xForCast(this.castFrac);
    this.emit("cast", { power: this.power });
  }
  castDistanceM() {
    return 6 + this.castFrac * 34;
  }

  // ---- waiting, nibble, bite -------------------------------------------
  startWaiting() {
    this.phase = "waiting";
    this.waitT = 0;
    const lureMatch = 1; // refined when the suitor is chosen
    const base = 3.3 - this.gear.bait * 0.6;
    this.suitorIn = Math.max(1.2, (base + this.rand() * 2.6) / (this.weather.bite * lureMatch));
    this.suitor = null;
    this.ripple(this.lureX);
    this.emit("plop");
  }
  spawnSuitor() {
    const sp = this.pickSpecies();
    const dir = this.rand() < 0.72 ? -1 : 1;
    const startX = this.lureX + (dir < 0 ? 1 : -1) * (190 + this.rand() * 130);
    this.suitor = {
      species: sp,
      x: Math.max(400, Math.min(1240, startX)),
      y: depthToY(Math.min(this.lureDepth + (this.rand() - 0.5) * 0.7, this.spot.maxDepth), this.spot.maxDepth),
      len: 74 + rarityRank(sp.rarity) * 22 + this.rand() * 30,
      dir,
      state: "approach",
      nibblesLeft: 1 + Math.floor(this.rand() * 3),
      nibbleT: 0,
      mouth: 0,
      wary: 0,
    };
    this.phase = "nibble";
    this.emit("suitor", { species: sp });
  }
  hookAttempt() {
    if (this.phase === "bite" && this.suitor) {
      const elapsed = this.biteWindow - this.biteT;
      const quality = elapsed < this.biteWindow * 0.42 ? "perfect" : "clean";
      this.startFight(quality);
      return true;
    }
    if (this.phase === "nibble" && this.suitor && this.suitor.state === "nibbling") {
      // Striking at a nibble usually spooks it — reading the fish matters.
      if (this.rand() < 0.3) {
        this.startFight("snatched");
      } else {
        this.emit("spooked", { species: this.suitor.species });
        this.suitor.state = "leaving";
        this.phase = "waiting";
        this.waitT = 0;
        this.suitorIn = 3 + this.rand() * 4;
      }
      return true;
    }
    if (this.phase === "waiting") {
      this.jiggle();
      return true;
    }
    return false;
  }
  jiggle() {
    this.ripple(this.lureX);
    this.emit("jiggle");
    if (this.phase === "waiting") this.suitorIn = Math.max(0.4, this.suitorIn - 0.55);
  }
  reelInEmpty() {
    if (!["waiting", "nibble"].includes(this.phase)) return;
    this.suitor = null;
    this.phase = "aim";
    this.power = 0;
    this.emit("reelEmpty");
  }

  // ---- the fight ---------------------------------------------------------
  startFight(quality) {
    const sp = this.suitor.species;
    const weight = this.rollWeight(sp);
    this.hooked = {
      species: sp,
      weight,
      quality,
      x: this.suitor.x,
      y: this.suitor.y,
      len: 84 + Math.min(120, weight * 26) + rarityRank(sp.rarity) * 14,
      dir: -1,
      distance: this.castDistanceM(),
      stamina: sp.stamina * (0.75 + weight / Math.max(1, sp.weight[1]) * 0.7),
      maxStamina: 1,
      tension: quality === "perfect" ? 0.34 : 0.48,
      strain: 0,
      mood: "run",
      moodT: 1.1 + this.rand() * 0.8,
      leapT: 0,
      flop: 0,
      depth: this.lureDepth,
    };
    this.hooked.maxStamina = this.hooked.stamina;
    this.suitor = null;
    this.phase = "fight";
    this.splash(this.hooked.x, 16);
    this.emit("hook", { species: sp, quality });
  }
  rollWeight(sp) {
    const [lo, hi] = sp.weight;
    const skew = Math.pow(this.rand(), 1.7);
    return lo + skew * (hi - lo);
  }
  updateFight(dt, input) {
    const hk = this.hooked;
    const sp = hk.species;
    hk.moodT -= dt;
    if (hk.moodT <= 0) {
      const tired = hk.stamina / hk.maxStamina;
      const roll = this.rand();
      if (roll < 0.34 + sp.fight * 0.22 * tired) hk.mood = "surge";
      else if (roll < 0.72) hk.mood = "run";
      else hk.mood = "rest";
      hk.moodT = hk.mood === "surge" ? 0.85 + this.rand() * 0.7
        : hk.mood === "run" ? 1.3 + this.rand() * 1.2 : 1.1 + this.rand() * 0.9;
      if (hk.mood === "surge") this.emit("surge", { species: sp });
    }
    const snapAt = 0.86 + this.gear.line * 0.045;
    const reeling = input.reelHeld;
    if (reeling) {
      const gain = (3.1 + this.gear.rod * 0.55 + this.gear.reel * 0.7)
        * (hk.mood === "rest" ? 1.35 : hk.mood === "surge" ? 0.32 : 0.85);
      hk.distance -= gain * dt;
      const load = (hk.mood === "surge" ? 0.62 : hk.mood === "run" ? 0.3 : 0.13)
        * (0.65 + sp.fight * 0.5) * (hk.stamina / hk.maxStamina * 0.7 + 0.3);
      hk.tension += (load - this.gear.reel * 0.045) * dt;
      hk.stamina -= dt * (hk.mood === "surge" ? 0.16 : 0.1);
      if (this.rand() < dt * 9) this.emit("reelClick");
    } else {
      hk.tension -= 0.5 * dt;
      if (hk.mood === "surge") hk.distance += (2.6 + sp.fight * 1.8) * dt;
      else if (hk.mood === "run") hk.distance += 0.75 * dt;
      hk.stamina -= dt * 0.028;
    }
    hk.tension = Math.max(0.04, Math.min(1.08, hk.tension));
    hk.distance = Math.max(0, Math.min(46, hk.distance));
    if (hk.tension > snapAt) {
      hk.strain += dt * (hk.tension - snapAt) * 5.2;
      if (hk.strain > 0.55) return this.loseFish("snapped");
    } else {
      hk.strain = Math.max(0, hk.strain - dt * 0.5);
    }
    if (hk.distance >= 45.5) return this.loseFish("spooled");
    // Position: distance maps across the water, depth shoals as it tires.
    const frac = hk.distance / 40;
    hk.x = 408 + frac * 812;
    const tired = 1 - hk.stamina / hk.maxStamina;
    hk.depth = Math.max(0.25, hk.depth + ((this.lureDepth * (1 - tired * 0.75)) - hk.depth) * dt * 0.8);
    hk.y = depthToY(Math.min(hk.depth, this.spot.maxDepth), this.spot.maxDepth)
      + Math.sin(this.time * (hk.mood === "surge" ? 11 : 6)) * (hk.mood === "surge" ? 9 : 4);
    hk.dir = hk.mood === "surge" ? 1 : -1;
    hk.flop = Math.sin(this.time * 9) * 0.1 * (hk.mood === "surge" ? 2 : 1);
    if (hk.y < VIEW.surface + 46 && hk.mood === "surge" && this.rand() < dt * 0.9) {
      hk.leapT = 0.62;
      this.splash(hk.x, 20);
      this.emit("leap", { species: sp });
    }
    if (hk.leapT > 0) {
      hk.leapT -= dt;
      const f = 1 - hk.leapT / 0.62;
      hk.y = VIEW.surface + 18 - Math.sin(f * Math.PI) * 96;
      hk.flop = (f - 0.5) * 1.5;
    }
    if (hk.distance <= 2.1) this.landFish();
  }
  loseFish(how) {
    const sp = this.hooked.species;
    this.splash(this.hooked.x, 18);
    this.hooked = null;
    this.streak = 0;
    this.phase = "aim";
    this.power = 0;
    this.emit(how, { species: sp });
  }
  landFish() {
    const hk = this.hooked;
    const sp = hk.species;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const streakBonus = Math.min(0.64, (this.streak - 1) * 0.08) * (1 + this.gear.creel * 0.5);
    const qualityBonus = hk.quality === "perfect" ? 0.15 : hk.quality === "snatched" ? -0.1 : 0;
    const base = Math.round(hk.weight * sp.valuePerKg);
    const noticeBonus = sp.id === this.notice?.id && !this.noticeDone ? 1 : 0;
    if (noticeBonus) this.noticeDone = true;
    const value = Math.max(2, Math.round(base * (1 + streakBonus + qualityBonus + noticeBonus)));
    const lengthCm = Math.round(16 + Math.cbrt(hk.weight) * 34 + rarityRank(sp.rarity) * 3);
    const known = this.speciesLog[sp.id];
    const isNew = !known;
    const isBest = !known || hk.weight > known.best;
    this.speciesLog[sp.id] = {
      count: (known?.count || 0) + 1,
      best: Math.max(known?.best || 0, hk.weight),
    };
    this.coins += value;
    this.caughtToday += 1;
    this.earnedToday += value;
    const entry = {
      species: sp, weight: hk.weight, lengthCm, value, base,
      streak: this.streak, quality: hk.quality, hour: this.hour, isNew, isBest,
      notice: noticeBonus > 0,
    };
    this.ledger.unshift(entry);
    this.lastCatch = entry;
    this.netFish = { species: sp, x: 402, y: VIEW.surface + 26, len: hk.len * 0.92, dir: 1, flop: -0.24 };
    this.hooked = null;
    this.phase = "caught";
    this.splash(402, 22);
    this.emit("caught", entry);
  }
  dismissCatch() {
    if (this.phase !== "caught") return;
    this.netFish = null;
    this.phase = this.hour >= DAY_END ? "dayend" : "aim";
    this.power = 0;
  }

  // ---- effects ------------------------------------------------------------
  ripple(x) { this.ripples.push({ x, age: 0 }); }
  splash(x, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (this.rand() - 0.5) * 44,
        y: VIEW.surface + 2,
        vx: (this.rand() - 0.5) * 130,
        vy: -(60 + this.rand() * 170),
        r: 1.6 + this.rand() * 2.8,
        age: 0,
      });
    }
    this.ripple(x);
  }
  updateEffects(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < 0.85 && p.y < VIEW.surface + 26);
    for (const r of this.ripples) r.age += dt;
    this.ripples = this.ripples.filter((r) => r.age < 1.5);
  }

  // ---- main tick ------------------------------------------------------------
  update(dt, input = {}) {
    this.time = (this.time || 0) + dt;
    if (this.phase !== "dayend") {
      this.hour = Math.min(DAY_END, this.hour + dt * (DAY_END - DAY_START) / DAY_SECONDS);
    }
    this.weatherT -= dt;
    if (this.weatherT <= 0) {
      this.weatherT = 42 + this.rand() * 36;
      const options = WEATHERS.filter((w) => w.id !== this.weather.id);
      this.weather = options[Math.floor(this.rand() * options.length)];
      if (this.hour > 16.4 && this.rand() < 0.55) this.weather = WEATHERS[2];
      this.emit("weather", { weather: this.weather });
    }
    this.updateAmbient(dt, this.time);
    this.updateEffects(dt);

    switch (this.phase) {
      case "charging": {
        this.power += this.chargeDir * dt * 0.85;
        if (this.power >= 1) { this.power = 1; this.chargeDir = -1; }
        if (this.power <= 0.04 && this.chargeDir < 0) { this.power = 0.04; this.chargeDir = 1; }
        break;
      }
      case "flying": {
        this.flyT += dt * 1.55;
        if (this.flyT >= 1) {
          this.lureDepth = Math.min(this.lureDepth, this.spot.maxDepth - 0.3);
          this.startWaiting();
        }
        break;
      }
      case "waiting": {
        if (input.depthDir) {
          this.lureDepth = Math.max(0.3, Math.min(this.spot.maxDepth - 0.2,
            this.lureDepth + input.depthDir * dt * 1.7));
        }
        if (this.suitor && this.suitor.state === "leaving") {
          this.suitor.x += this.suitor.dir * -1 * 150 * dt;
          if (this.suitor.x < 380 || this.suitor.x > 1270) this.suitor = null;
        }
        this.waitT += dt;
        if (this.waitT >= this.suitorIn && !this.suitor) this.spawnSuitor();
        break;
      }
      case "nibble": {
        const s = this.suitor;
        if (input.depthDir) {
          this.lureDepth = Math.max(0.3, Math.min(this.spot.maxDepth - 0.2,
            this.lureDepth + input.depthDir * dt * 1.2));
        }
        const lureY = depthToY(this.lureDepth, this.spot.maxDepth);
        const targetX = this.lureX - s.dir * (s.len * 0.52);
        if (s.state === "approach") {
          const dx = targetX - s.x;
          s.x += Math.sign(dx) * Math.min(Math.abs(dx), 138 * dt);
          s.y += (lureY - s.y) * Math.min(1, dt * 1.6);
          s.mouth = Math.max(0, s.mouth - dt * 3);
          if (Math.abs(dx) < 9) {
            s.state = "nibbling";
            s.nibbleT = 0.5 + this.rand() * 0.55;
          }
        } else if (s.state === "nibbling") {
          s.y += (lureY - s.y) * Math.min(1, dt * 3);
          s.x += Math.sin(this.time * 2.2) * 7 * dt;
          s.nibbleT -= dt;
          s.mouth = Math.max(0, Math.sin(this.time * 7) * 0.5);
          if (s.nibbleT <= 0) {
            s.nibblesLeft -= 1;
            s.mouth = 1;
            this.ripple(this.lureX);
            if (s.nibblesLeft <= 0) {
              this.phase = "bite";
              this.biteWindow = Math.max(0.52, 0.92 - rarityRank(s.species.rarity) * 0.11);
              this.biteT = this.biteWindow;
              this.splash(this.lureX, 7);
              this.emit("bite", { species: s.species });
            } else {
              s.nibbleT = 0.62 + this.rand() * 0.7;
              this.emit("nibble", { species: s.species, left: s.nibblesLeft });
            }
          }
        }
        break;
      }
      case "bite": {
        this.biteT -= dt;
        if (this.suitor) this.suitor.mouth = 1;
        if (this.biteT <= 0) {
          const sp = this.suitor?.species;
          if (this.suitor) this.suitor.state = "leaving";
          this.phase = "waiting";
          this.waitT = 0;
          this.suitorIn = 3.5 + this.rand() * 4;
          this.emit("missed", { species: sp });
        }
        break;
      }
      case "fight":
        this.updateFight(dt, input);
        break;
      default:
        break;
    }
    if (this.hour >= DAY_END && ["aim", "waiting", "nibble"].includes(this.phase)) {
      this.phase = "dayend";
      this.bestDay = Math.max(this.bestDay, this.earnedToday);
      this.emit("dayend", { earned: this.earnedToday, caught: this.caughtToday });
    }
  }

  nextDay() {
    const keep = {
      coins: this.coins, gear: this.gear, speciesLog: this.speciesLog,
      bestDay: Math.max(this.bestDay, this.earnedToday), day: this.day + 1,
      lureId: this.lureId, spotId: this.spotId,
    };
    this.resetDay();
    Object.assign(this, keep);
    this.ambient = this.ambient.map(() => this.makeAmbient(true));
    this.emit("newday", { day: this.day });
  }

  dayGrade() {
    const e = this.earnedToday;
    if (e >= LEDGER_GOAL * 1.5) return "S — harbour legend";
    if (e >= LEDGER_GOAL) return "A — ledger balanced";
    if (e >= LEDGER_GOAL * 0.62) return "B — a fair day's fishing";
    if (e >= LEDGER_GOAL * 0.34) return "C — supper, at least";
    return "D — the fish kept the harbour";
  }

  // ---- deterministic screenshot states --------------------------------------
  // Real game states, arranged: the same update and draw paths as play.
  setupShot(name) {
    this.time = 42;
    this.notice = speciesById({ cast: "bream", fight: "bass", catch: "gurnard", shop: "sole" }[name] || "bream");
    this.noticeDone = name === "catch";
    if (name === "cast") {
      this.hour = 6.7;
      this.spotId = "kelp";
      this.weather = WEATHERS[1];
      this.coins = 128; this.caughtToday = 3; this.earnedToday = 96; this.streak = 2;
      this.phase = "nibble";
      this.castFrac = 0.52; this.lureX = xForCast(0.52); this.lureDepth = 1.7;
      const sp = speciesById("perch");
      this.suitor = {
        species: sp, x: this.lureX - 128, y: depthToY(1.7, this.spot.maxDepth),
        len: 118, dir: 1, state: "approach", nibblesLeft: 2, nibbleT: 1, mouth: 0.7, wary: 0,
      };
      this.ambient = this.ambient.map(() => this.makeAmbient(true));
      this.ripple(this.lureX);
    } else if (name === "fight") {
      this.hour = 17.55;
      this.spotId = "buoy";
      this.weather = WEATHERS[2];
      this.coins = 264; this.caughtToday = 7; this.earnedToday = 231; this.streak = 4;
      this.gear = { rod: 1, line: 1, reel: 1, bait: 1, lantern: 1, creel: 0 };
      this.phase = "fight";
      this.castFrac = 0.78; this.lureX = xForCast(0.78); this.lureDepth = 1.1;
      const sp = speciesById("bass");
      this.hooked = {
        species: sp, weight: 3.4, quality: "perfect",
        x: 892, y: VIEW.surface - 52, len: 196, dir: -1,
        distance: 17.5, stamina: 1.5, maxStamina: 2.4, tension: 0.8,
        strain: 0, mood: "surge", moodT: 0.8, leapT: 0.34, flop: -0.42, depth: 0.4,
      };
      this.splash(892, 26);
      this.ripples.push({ x: 892, age: 0.25 }, { x: 850, age: 0.6 });
      this.ambient = this.ambient.map(() => this.makeAmbient(true));
    } else if (name === "catch") {
      this.hour = 13.4;
      this.spotId = "channel";
      this.weather = WEATHERS[0];
      this.coins = 342; this.caughtToday = 9; this.earnedToday = 318; this.streak = 5;
      this.gear = { rod: 1, line: 1, reel: 1, bait: 2, lantern: 0, creel: 1 };
      this.phase = "caught";
      this.castFrac = 0.7; this.lureX = xForCast(0.7); this.lureDepth = 3.4;
      const sp = speciesById("gurnard");
      this.lastCatch = {
        species: sp, weight: 1.72, lengthCm: 44, value: 187, base: 144,
        streak: 5, quality: "perfect", hour: 13.4, isNew: true, isBest: true, notice: true,
      };
      this.netFish = { species: sp, x: 468, y: VIEW.surface + 30, len: 168, dir: 1, flop: -0.2 };
      this.ledger = [this.lastCatch,
        { species: speciesById("codling"), weight: 2.3, lengthCm: 52, value: 94, streak: 4, quality: "clean", hour: 12.6 },
        { species: speciesById("bream"), weight: 1.9, lengthCm: 41, value: 80, streak: 3, quality: "clean", hour: 9.2 }];
      this.speciesLog = { gurnard: { count: 1, best: 1.72 }, codling: { count: 3, best: 2.3 } };
      this.ambient = this.ambient.map(() => this.makeAmbient(true));
    } else if (name === "shop") {
      this.hour = 18.35;
      this.spotId = "piles";
      this.weather = WEATHERS[1];
      this.coins = 386; this.caughtToday = 11; this.earnedToday = 402; this.streak = 3;
      this.gear = { rod: 2, line: 1, reel: 1, bait: 2, lantern: 1, creel: 1 };
      this.phase = "waiting";
      this.castFrac = 0.5; this.lureX = xForCast(0.5); this.lureDepth = 2.6;
      this.waitT = 1; this.suitorIn = 99;
      const rows = [
        ["brassback", 0, 0], ["bass", 3.4, 238], ["gurnard", 1.72, 187],
        ["sole", 1.5, 118], ["mackerel", 1.2, 64], ["bream", 1.9, 80],
        ["codling", 2.3, 94], ["perch", 1.1, 36],
      ];
      this.ledger = rows.slice(1).map(([id, weight, value], i) => ({
        species: speciesById(id), weight, lengthCm: 34 + i * 4, value,
        streak: 3, quality: "clean", hour: 17.8 - i * 1.4,
      }));
      this.speciesLog = Object.fromEntries(rows.slice(1).map(([id, w]) => [id, { count: 2, best: w }]));
      const sp = speciesById("eel");
      this.suitor = null;
      this.ambient = this.ambient.map(() => this.makeAmbient(true));
      this.ambient[0] = { species: sp, x: 520, y: depthToY(3.4, this.spot.maxDepth), len: 132, dir: 1, speed: 0, far: false, wobble: 1 };
      this.ripple(this.lureX);
    }
  }
}

export { SPOTS, GEAR, WEATHERS, SPECIES };
