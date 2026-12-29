import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  HUD_HEIGHT,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  INTERACT_RADIUS,
  GAME_STATE,
} from "./constants.js";
import { LEVELS } from "./levels.js";
import { Renderer } from "./renderer.js";
import { SoundEngine } from "./audio.js";
import { ResourceManager, InteractionSystem } from "./mechanics.js";

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist(px, py, x1, y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return dist(px, py, x1 + t * dx, y1 + t * dy);
}

function circleRectCollide(cx, cy, r, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return dist(cx, cy, closestX, closestY) < r;
}

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.renderer = new Renderer(this.ctx);
    this.audio = new SoundEngine();
    this.resources = new ResourceManager();
    this.interactions = new InteractionSystem({ interactRadius: INTERACT_RADIUS });
    this.ui = ui;

    this.state = GAME_STATE.TITLE;
    this.levelIndex = 0;
    this.saveKey = "erebus9_save_v1";
    const saved = this.loadProgress();
    this.unlockedLevel = saved.unlockedLevel;
    this.bestScores = saved.bestScores;
    this.score = 0;
    this.lives = 3;
    this.elapsedTime = 0;
    this.time = 0;
    this.lastFrame = 0;
    this.keys = new Set();
    this.hitFlash = 0;
    this.invulnTimer = 0;
    this.failReason = "Suit Integrity Lost";
    this.particles = [];
    this.collectedLogs = [];
    this.totalClues = LEVELS.reduce((sum, lvl) => sum + lvl.clues.length, 0);
    this.nearbyPrompt = "";
    this.statusMessage = "";
    this.statusTimer = 0;
    this.statusColor = "#38bdf8";
    this.mouse = { x: 400, y: 250, active: false };
    this.moveTarget = null;
    this.hoveredObject = null;

    this.loadLevel(0);
    this.bindInputs();
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(this.saveKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
          bestScores: parsed.bestScores && typeof parsed.bestScores === "object" ? parsed.bestScores : {},
        };
      }
    } catch {}
    return { unlockedLevel: 1, bestScores: {} };
  }

  saveProgress() {
    try {
      localStorage.setItem(
        this.saveKey,
        JSON.stringify({ unlockedLevel: this.unlockedLevel, bestScores: this.bestScores })
      );
    } catch {}
  }

  clearProgress() {
    this.unlockedLevel = 1;
    this.bestScores = {};
    this.saveProgress();
  }

  startLevel(index) {
    this.score = 0;
    this.lives = 3;
    this.elapsedTime = 0;
    this.collectedLogs = [];
    this.loadLevel(index);
    this.state = GAME_STATE.PLAYING;
    this.audio.ensureContext();
    this.audio.startMusic();
    this.audio.playUnlock();
  }

  get currentLevel() {
    return LEVELS[this.levelIndex];
  }

  loadLevel(index) {
    this.levelIndex = index;
    const lvl = this.currentLevel;

    this.player = { x: lvl.spawn.x, y: lvl.spawn.y, angle: 0 };
    this.hasKey = false;
    this.clues = lvl.clues.map((c) => ({
      ...c,
      collected: this.collectedLogs.some((log) => log.id === c.id),
    }));
    this.keycards = lvl.keycards.map((k) => ({ ...k, collected: false }));
    this.switches = lvl.switches.map((s) => ({ ...s, active: false }));
    this.equipment = (lvl.equipment || []).map((eq) => ({ ...eq, repaired: false }));
    this.oxygenStations = (lvl.oxygenStations || []).map((o) => ({ ...o, used: false }));
    this.drones = lvl.drones.map((d) => ({ ...d, dir: 1 }));
    this.lasers = lvl.lasers.map((l) => ({ ...l }));
    this.resources.reset(lvl.repairKits ?? 1, lvl.oxygenDrainPerSec ?? 2.4);
    this.particles = [];
    this.hitFlash = 0;
    this.nearbyPrompt = "";
    this.ui.updateLogCount(this.collectedLogs.length, this.totalClues);
  }

  isExitUnlocked() {
    const req = this.currentLevel.exit;
    const keyOk = !req.requiresKey || this.hasKey;
    const switchesDone = this.switches.filter((s) => s.active).length;
    const repairsDone = this.equipment.filter((e) => e.repaired).length;
    const cluesDone = this.clues.filter((c) => c.collected).length;
    return (
      keyOk &&
      switchesDone >= req.requiresSwitches &&
      repairsDone >= (req.requiresRepairs || 0) &&
      cluesDone >= (req.requiresClues || 0)
    );
  }

  start() {
    this.lastFrame = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this.update(dt);
      this.renderer.render(this);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  bindInputs() {
    window.addEventListener("keydown", (e) => {
      const key = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        e.preventDefault();
      }
      this.keys.add(key);

      if (key === "m") {
        this.ui.setMuted(this.audio.toggleMute());
        return;
      }

      if (key === "l" && this.state !== GAME_STATE.TITLE) {
        if (this.state === GAME_STATE.LOG) {
          this.closeLogModal();
        } else if (this.state === GAME_STATE.PLAYING) {
          this.openLogModal();
        }
        return;
      }

      if (key === "escape" && this.state === GAME_STATE.LOG) {
        this.closeLogModal();
        return;
      }

      if (key === "r" && this.state === GAME_STATE.PLAYING) {
        this.loadLevel(this.levelIndex);
        return;
      }

      if (this.state === GAME_STATE.TITLE && (key === "enter" || key === " ")) {
        this.audio.ensureContext();
        this.state = GAME_STATE.PLAYING;
        this.audio.playUnlock();
        return;
      }

      if (this.state === GAME_STATE.CLUE && (key === "e" || key === "enter" || key === " ")) {
        this.closeClueModal();
        return;
      }

      if (this.state === GAME_STATE.LEVEL_CLEAR && (key === "e" || key === "enter" || key === " ")) {
        this.loadLevel(this.levelIndex + 1);
        this.state = GAME_STATE.PLAYING;
        return;
      }

      if ((this.state === GAME_STATE.VICTORY || this.state === GAME_STATE.GAME_OVER) && (key === "e" || key === "enter" || key === " ")) {
        this.collectedLogs = [];
        this.score = 0;
        this.lives = 3;
        this.elapsedTime = 0;
        this.loadLevel(0);
        this.state = GAME_STATE.PLAYING;
        return;
      }

      if (this.state === GAME_STATE.PLAYING && (key === "e" || key === " ")) {
        this.interact();
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    const toCanvasCoords = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
        y: ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
      };
    };

    this.canvas.addEventListener("mousemove", (e) => {
      const pos = toCanvasCoords(e);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      this.mouse.active = true;
      this.updateHover();
    });

    this.canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      const pos = toCanvasCoords(e);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      this.mouse.active = true;

      if (this.state === GAME_STATE.TITLE) {
        this.audio.ensureContext();
        this.state = GAME_STATE.PLAYING;
        this.audio.playUnlock();
        return;
      }

      if (this.state === GAME_STATE.LEVEL_CLEAR) {
        this.loadLevel(this.levelIndex + 1);
        this.state = GAME_STATE.PLAYING;
        return;
      }

      if (this.state === GAME_STATE.VICTORY || this.state === GAME_STATE.GAME_OVER) {
        this.collectedLogs = [];
        this.score = 0;
        this.lives = 3;
        this.elapsedTime = 0;
        this.loadLevel(0);
        this.state = GAME_STATE.PLAYING;
        return;
      }

      if (this.state !== GAME_STATE.PLAYING) return;

      // Clicking directly on an interactive object interacts if close, or walks toward it
      const hit = this.findObjectAt(pos.x, pos.y);
      if (hit) {
        if (dist(this.player.x, this.player.y, hit.obj.x, hit.obj.y) <= INTERACT_RADIUS + 8) {
          this.interactWith(hit.type, hit.obj);
          this.moveTarget = null;
        } else {
          this.moveTarget = { x: hit.obj.x, y: hit.obj.y, autoInteract: hit };
        }
      } else if (pos.y > HUD_HEIGHT) {
        this.moveTarget = { x: pos.x, y: pos.y, autoInteract: null };
      }
    });
  }

  getGuidedInstruction() {
    if (this.currentLevel.id === 1) {
      const cluesRead = this.clues.filter((c) => c.collected).length;
      const eqRepaired = this.equipment.every((e) => e.repaired);

      if (cluesRead === 0) {
        return "GUIDE: Move with WASD / Arrows (or Click) to the glowing Data Log and press [E].";
      }
      if (!eqRepaired) {
        return "GUIDE: Identify & repair the sparking Power Malfunction [E / Click] using a Repair Kit.";
      }
      if (!this.hasKey) {
        return "GUIDE: Collect the cyan Keycard [E / Click] to unlock the North-East Airlock.";
      }
      return "GUIDE: Airlock unlocked! Avoid the slow patrol drone and enter the green Airlock.";
    }

    if (this.currentLevel.id === 2) {
      const switchesDone = this.switches.filter((s) => s.active).length;
      const eqRepaired = this.equipment.every((e) => e.repaired);
      if (switchesDone < 2) {
        return `GUIDE: Activate both Fault Trace Switches (${switchesDone}/2) while watching your O2!`;
      }
      if (!eqRepaired) {
        return "GUIDE: Fault traced! Repair the REACTOR FAULT [E / Click] using your limited Repair Kit.";
      }
      return "GUIDE: Reactor stabilized! Head to the East Airlock to advance.";
    }

    if (this.currentLevel.id === 3) {
      const leaksFixed = this.equipment.filter((e) => e.repaired).length;
      const circOn = this.switches.every((s) => s.active);
      if (leaksFixed < 2) {
        return `GUIDE: Seal both O2 Leaks (${leaksFixed}/2) and use O2 stations before supplies run low!`;
      }
      if (!circOn) {
        return "GUIDE: Activate the CIRCULATION switch in Life Support Control.";
      }
      if (!this.hasKey) {
        return "GUIDE: Grab the LAB KEYCARD and reach the South-East Airlock.";
      }
      return "GUIDE: Circulation restored! Enter the green Airlock to advance.";
    }

    if (this.currentLevel.id === 4) {
      const switchesDone = this.switches.filter((s) => s.active).length;
      const eqRepaired = this.equipment.every((e) => e.repaired);
      if (switchesDone < 2) {
        return `GUIDE: Activate both Security Locks (${switchesDone}/2) while dodging drones & Mag Drift.`;
      }
      if (!eqRepaired) {
        return "GUIDE: Repair the COMMS ARRAY [E / Click] in the Terminal Hub.";
      }
      if (!this.hasKey) {
        return "GUIDE: Grab the CORE KEYCARD in the center corridor and reach the North Airlock.";
      }
      return "GUIDE: Security cleared! Enter the North Airlock to reach the Reactor Core.";
    }

    if (this.currentLevel.id === 5) {
      const switchesDone = this.switches.filter((s) => s.active).length;
      const eqRepaired = this.equipment.every((e) => e.repaired);
      if (switchesDone < 3) {
        return `GUIDE: Disable all 3 Containment Nodes (${switchesDone}/3) while countering Core Surge!`;
      }
      if (!eqRepaired) {
        return "GUIDE: Repair the COOLANT VALVE [E / Click] to stabilize the Main Reactor Core.";
      }
      return "GUIDE: Signal severed! Enter the East Airlock to complete the mission.";
    }

    return "";
  }

  get entities() {
    return {
      clues: this.clues,
      keycards: this.keycards,
      switches: this.switches,
      equipment: this.equipment,
      oxygenStations: this.oxygenStations,
    };
  }

  findObjectAt(x, y) {
    return this.interactions.findTargetAt(x, y, this.entities, 20);
  }

  updateHover() {
    if (this.state !== GAME_STATE.PLAYING) {
      this.hoveredObject = null;
      this.canvas.style.cursor = "pointer";
      return;
    }
    this.hoveredObject = this.findObjectAt(this.mouse.x, this.mouse.y);
    this.canvas.style.cursor = this.hoveredObject ? "pointer" : "crosshair";
  }

  update(dt) {
    this.time += dt;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.statusTimer > 0) this.statusTimer = Math.max(0, this.statusTimer - dt);

    if (this.state !== GAME_STATE.PLAYING) return;

    this.elapsedTime += dt;

    if (this.resources.update(dt)) {
      this.onPlayerHit("Oxygen Depleted");
      this.resources.refillOxygen(100);
      return;
    }

    this.updatePlayer(dt);
    this.updateDrones(dt);
    this.checkHazards();
    this.updateParticles(dt);
    this.updateNearbyPrompt();
  }

  updatePlayer(dt) {
    let dx = 0;
    let dy = 0;
    if (this.keys.has("w") || this.keys.has("arrowup")) dy -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) dy += 1;
    if (this.keys.has("a") || this.keys.has("arrowleft")) dx -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) dx += 1;

    if (dx !== 0 || dy !== 0) {
      // Keyboard input takes immediate priority over click-to-move
      this.moveTarget = null;
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      if (!this.mouse.active) {
        this.player.angle = Math.atan2(dy, dx);
      }

      const nx = Math.max(PLAYER_RADIUS, Math.min(CANVAS_WIDTH - PLAYER_RADIUS, this.player.x + dx * PLAYER_SPEED * dt));
      if (!this.collidesWithWalls(nx, this.player.y)) this.player.x = nx;

      const ny = Math.max(HUD_HEIGHT + PLAYER_RADIUS, Math.min(CANVAS_HEIGHT - PLAYER_RADIUS, this.player.y + dy * PLAYER_SPEED * dt));
      if (!this.collidesWithWalls(this.player.x, ny)) this.player.y = ny;

      if (Math.random() < 0.35) {
        this.particles.push({
          x: this.player.x - dx * 8 + (Math.random() - 0.5) * 4,
          y: this.player.y - dy * 8 + (Math.random() - 0.5) * 4,
          vx: -dx * 18,
          vy: -dy * 18,
          color: "rgba(56, 189, 248, 0.55)",
          life: 0.25,
          maxLife: 0.25,
        });
      }
    } else if (this.moveTarget) {
      const tx = this.moveTarget.x - this.player.x;
      const ty = this.moveTarget.y - this.player.y;
      const d = Math.hypot(tx, ty);
      if (this.moveTarget.autoInteract && d <= INTERACT_RADIUS) {
        const target = this.moveTarget.autoInteract;
        this.moveTarget = null;
        this.interactWith(target.type, target.obj);
      } else if (d < 6) {
        this.moveTarget = null;
      } else {
        const mx = tx / d;
        const my = ty / d;
        const nx = Math.max(PLAYER_RADIUS, Math.min(CANVAS_WIDTH - PLAYER_RADIUS, this.player.x + mx * PLAYER_SPEED * dt));
        if (!this.collidesWithWalls(nx, this.player.y)) this.player.x = nx;
        const ny = Math.max(HUD_HEIGHT + PLAYER_RADIUS, Math.min(CANVAS_HEIGHT - PLAYER_RADIUS, this.player.y + my * PLAYER_SPEED * dt));
        if (!this.collidesWithWalls(this.player.x, ny)) this.player.y = ny;
      }
    }

    if (this.mouse.active) {
      this.player.angle = Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x);
    }

    // Apply smooth directional drift from active vent/magnetic zones with reliable wall sliding
    for (const vz of this.currentLevel.ventZones || []) {
      if (
        this.player.x >= vz.x &&
        this.player.x <= vz.x + vz.w &&
        this.player.y >= vz.y &&
        this.player.y <= vz.y + vz.h
      ) {
        const vx = Math.max(PLAYER_RADIUS, Math.min(CANVAS_WIDTH - PLAYER_RADIUS, this.player.x + vz.vx * dt));
        if (!this.collidesWithWalls(vx, this.player.y)) this.player.x = vx;

        const vy = Math.max(HUD_HEIGHT + PLAYER_RADIUS, Math.min(CANVAS_HEIGHT - PLAYER_RADIUS, this.player.y + vz.vy * dt));
        if (!this.collidesWithWalls(this.player.x, vy)) this.player.y = vy;
      }
    }

    // Auto-check exit
    const e = this.currentLevel.exit;
    if (this.isExitUnlocked() && circleRectCollide(this.player.x, this.player.y, PLAYER_RADIUS, e)) {
      this.audio.playLevelClear();
      this.score += 300;
      const lvlId = String(this.currentLevel.id);
      this.bestScores[lvlId] = Math.max(this.bestScores[lvlId] || 0, this.score);
      if (this.levelIndex < LEVELS.length - 1) {
        this.unlockedLevel = Math.max(this.unlockedLevel, this.levelIndex + 2);
        this.saveProgress();
        this.state = GAME_STATE.LEVEL_CLEAR;
      } else {
        // Final victory bonus: remaining lives, O2, and full log recovery
        const lifeBonus = this.lives * 200;
        const o2Bonus = Math.round(this.resources.oxygen) * 5;
        const logBonus = this.collectedLogs.length >= this.totalClues ? 500 : 0;
        this.score += lifeBonus + o2Bonus + logBonus;
        this.bestScores[lvlId] = Math.max(this.bestScores[lvlId] || 0, this.score);
        this.saveProgress();
        this.state = GAME_STATE.VICTORY;
      }
    }
  }

  collidesWithWalls(x, y) {
    for (const w of this.currentLevel.walls) {
      if (circleRectCollide(x, y, PLAYER_RADIUS, w)) return true;
    }
    for (const p of this.currentLevel.props) {
      if (circleRectCollide(x, y, PLAYER_RADIUS, p)) return true;
    }
    return false;
  }

  updateDrones(dt) {
    for (const d of this.drones) {
      const tx = d.dir > 0 ? d.bx : d.ax;
      const ty = d.dir > 0 ? d.by : d.ay;
      const dx = tx - d.x;
      const dy = ty - d.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 4) {
        d.dir *= -1;
      } else {
        d.x += (dx / distance) * d.speed * dt;
        d.y += (dy / distance) * d.speed * dt;
      }
    }
  }

  checkHazards() {
    for (const d of this.drones) {
      if (dist(this.player.x, this.player.y, d.x, d.y) < PLAYER_RADIUS + d.radius - 2) {
        this.onPlayerHit();
        return;
      }
    }
    for (const l of this.lasers) {
      const cycle = ((this.time + l.offset) % l.period) / l.period;
      if (cycle < l.onRatio) {
        const d = pointToSegmentDist(this.player.x, this.player.y, l.x1, l.y1, l.x2, l.y2);
        if (d < PLAYER_RADIUS + 1) {
          this.onPlayerHit();
          return;
        }
      }
    }
  }

  onPlayerHit(reason = "Suit Integrity Lost") {
    if (this.invulnTimer > 0) return;
    this.audio.playHit();
    this.spawnBurst(this.player.x, this.player.y, "#f43f5e", 14);
    this.lives -= 1;
    this.hitFlash = 0.35;
    this.invulnTimer = 1.2;
    this.failReason = reason;
    if (this.lives <= 0) {
      this.state = GAME_STATE.GAME_OVER;
      return;
    }
    this.player.x = this.currentLevel.spawn.x;
    this.player.y = this.currentLevel.spawn.y;
    this.setStatus(`${reason.toUpperCase()} — ${this.lives} LIVES LEFT`, "#f43f5e", 1.8);
  }

  setStatus(text, color = "#38bdf8", duration = 1.8) {
    this.statusMessage = text;
    this.statusColor = color;
    this.statusTimer = duration;
  }

  validateInteraction(type, obj) {
    if (!obj) return { ok: false, reason: "Nothing to interact with" };
    const d = dist(this.player.x, this.player.y, obj.x, obj.y);
    if (d > INTERACT_RADIUS + 8) {
      return { ok: false, reason: "Move closer to interact" };
    }
    if (type === "clue" && obj.collected) return { ok: false, reason: "Log already recovered" };
    if (type === "keycard" && obj.collected) return { ok: false, reason: "Keycard already collected" };
    if (type === "switch" && obj.active) return { ok: false, reason: "Switch already active" };
    if (type === "oxygen" && obj.used) return { ok: false, reason: "O2 station depleted" };
    if (type === "equipment") {
      if (obj.repaired) return { ok: false, reason: "Equipment already repaired" };
      if (this.currentLevel.id === 2 && this.switches.filter((s) => s.active).length < 2) {
        return { ok: false, reason: "Trace both switches first" };
      }
      if (this.currentLevel.id === 5 && this.switches.filter((s) => s.active).length < 3) {
        return { ok: false, reason: "Disable all 3 nodes first" };
      }
      if (this.resources.repairKits <= 0) return { ok: false, reason: "Need 1 Repair Kit" };
    }
    return { ok: true };
  }

  interactWith(type, obj) {
    const check = this.validateInteraction(type, obj);
    if (!check.ok) {
      this.audio.playHit();
      this.setStatus(check.reason.toUpperCase(), "#f43f5e", 1.5);
      return false;
    }

    if (type === "clue") {
      obj.collected = true;
      this.score += 100;
      this.collectedLogs.push({ id: obj.id, title: obj.title, tag: obj.tag, text: obj.text });
      this.ui.updateLogCount(this.collectedLogs.length, this.totalClues);
      this.audio.playClue();
      this.spawnBurst(obj.x, obj.y, "#f59e0b", 12);
      this.setStatus(`LOG RECOVERED (+100 PTS)`, "#f59e0b");
      this.state = GAME_STATE.CLUE;
      this.ui.showClue(obj);
      return true;
    }
    if (type === "keycard") {
      obj.collected = true;
      this.hasKey = true;
      this.score += 100;
      this.audio.playUnlock();
      this.spawnBurst(obj.x, obj.y, "#22d3ee", 14);
      this.setStatus(`KEYCARD ACQUIRED (+100 PTS)`, "#22d3ee");
      return true;
    }
    if (type === "switch") {
      obj.active = true;
      this.score += 100;
      this.audio.playSwitch();
      this.spawnBurst(obj.x, obj.y, "#10b981", 12);
      this.setStatus(
        this.isExitUnlocked() ? "AIRLOCK UNLOCKED! (+100 PTS)" : `ACTIVATED: ${obj.label} (+100 PTS)`,
        "#10b981"
      );
      if (this.isExitUnlocked()) this.audio.playUnlock();
      return true;
    }
    if (type === "equipment") {
      this.resources.consumeRepairKit();
      obj.repaired = true;
      this.score += 150;
      this.audio.playUnlock();
      this.spawnBurst(obj.x, obj.y, "#10b981", 14);
      this.setStatus(`REPAIRED: ${obj.label} (+150 PTS)`, "#10b981");
      return true;
    }
    if (type === "oxygen") {
      obj.used = true;
      this.resources.refillOxygen(45);
      this.score += 50;
      this.audio.playClue();
      this.spawnBurst(obj.x, obj.y, "#38bdf8", 12);
      this.setStatus("O2 REFILLED (+50 PTS)", "#38bdf8");
      return true;
    }
    return false;
  }

  interact() {
    const target = this.interactions.findTargetAt(
      this.player.x,
      this.player.y,
      this.entities,
      INTERACT_RADIUS
    );
    if (target) {
      this.interactWith(target.type, target.obj);
    }
  }

  updateNearbyPrompt() {
    this.nearbyPrompt = this.interactions.getNearbyPrompt(
      this.player,
      this.entities,
      this.resources
    );
  }

  spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  closeClueModal() {
    this.ui.hideClue();
    if (this.state === GAME_STATE.CLUE) this.state = GAME_STATE.PLAYING;
  }

  openLogModal() {
    this.state = GAME_STATE.LOG;
    this.ui.showLogs(this.collectedLogs);
  }

  closeLogModal() {
    this.ui.hideLogs();
    if (this.state === GAME_STATE.LOG) this.state = GAME_STATE.PLAYING;
  }
}
