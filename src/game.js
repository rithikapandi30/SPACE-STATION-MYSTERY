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
    this.ui = ui;

    this.state = GAME_STATE.TITLE;
    this.levelIndex = 0;
    this.time = 0;
    this.lastFrame = 0;
    this.keys = new Set();
    this.hitFlash = 0;
    this.particles = [];
    this.collectedLogs = [];
    this.totalClues = LEVELS.reduce((sum, lvl) => sum + lvl.clues.length, 0);
    this.nearbyPrompt = "";
    this.mouse = { x: 400, y: 250, active: false };
    this.moveTarget = null;
    this.hoveredObject = null;

    this.loadLevel(0);
    this.bindInputs();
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
    this.drones = lvl.drones.map((d) => ({ ...d, dir: 1 }));
    this.lasers = lvl.lasers.map((l) => ({ ...l }));
    this.particles = [];
    this.hitFlash = 0;
    this.nearbyPrompt = "";
    this.ui.updateLogCount(this.collectedLogs.length, this.totalClues);
  }

  isExitUnlocked() {
    const req = this.currentLevel.exit;
    const keyOk = !req.requiresKey || this.hasKey;
    const switchesDone = this.switches.filter((s) => s.active).length;
    return keyOk && switchesDone >= req.requiresSwitches;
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

      if (this.state === GAME_STATE.VICTORY && (key === "e" || key === "enter" || key === " ")) {
        this.collectedLogs = [];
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

      if (this.state === GAME_STATE.VICTORY) {
        this.collectedLogs = [];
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

  findObjectAt(x, y) {
    for (const c of this.clues) {
      if (!c.collected && dist(x, y, c.x, c.y) <= 20) return { type: "clue", obj: c };
    }
    for (const k of this.keycards) {
      if (!k.collected && dist(x, y, k.x, k.y) <= 20) return { type: "keycard", obj: k };
    }
    for (const s of this.switches) {
      if (!s.active && dist(x, y, s.x, s.y) <= 20) return { type: "switch", obj: s };
    }
    return null;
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

    if (this.state !== GAME_STATE.PLAYING) return;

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

    // Auto-check exit
    const e = this.currentLevel.exit;
    if (this.isExitUnlocked() && circleRectCollide(this.player.x, this.player.y, PLAYER_RADIUS, e)) {
      this.audio.playLevelClear();
      if (this.levelIndex < LEVELS.length - 1) {
        this.state = GAME_STATE.LEVEL_CLEAR;
      } else {
        this.state = GAME_STATE.VICTORY;
      }
    }
  }

  collidesWithWalls(x, y) {
    for (const w of this.currentLevel.walls) {
      if (circleRectCollide(x, y, PLAYER_RADIUS, w)) return true;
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

  onPlayerHit() {
    this.audio.playHit();
    this.spawnBurst(this.player.x, this.player.y, "#f43f5e", 14);
    this.player.x = this.currentLevel.spawn.x;
    this.player.y = this.currentLevel.spawn.y;
    this.hitFlash = 0.35;
  }

  interactWith(type, obj) {
    if (type === "clue" && !obj.collected) {
      obj.collected = true;
      this.collectedLogs.push({ id: obj.id, title: obj.title, tag: obj.tag, text: obj.text });
      this.ui.updateLogCount(this.collectedLogs.length, this.totalClues);
      this.audio.playClue();
      this.spawnBurst(obj.x, obj.y, "#f59e0b", 12);
      this.state = GAME_STATE.CLUE;
      this.ui.showClue(obj);
      return true;
    }
    if (type === "keycard" && !obj.collected) {
      obj.collected = true;
      this.hasKey = true;
      this.audio.playUnlock();
      this.spawnBurst(obj.x, obj.y, "#22d3ee", 14);
      return true;
    }
    if (type === "switch" && !obj.active) {
      obj.active = true;
      this.audio.playSwitch();
      this.spawnBurst(obj.x, obj.y, "#10b981", 12);
      if (this.isExitUnlocked()) this.audio.playUnlock();
      return true;
    }
    return false;
  }

  interact() {
    for (const c of this.clues) {
      if (!c.collected && dist(this.player.x, this.player.y, c.x, c.y) <= INTERACT_RADIUS) {
        this.interactWith("clue", c);
        return;
      }
    }
    for (const k of this.keycards) {
      if (!k.collected && dist(this.player.x, this.player.y, k.x, k.y) <= INTERACT_RADIUS) {
        this.interactWith("keycard", k);
        return;
      }
    }
    for (const s of this.switches) {
      if (!s.active && dist(this.player.x, this.player.y, s.x, s.y) <= INTERACT_RADIUS) {
        this.interactWith("switch", s);
        return;
      }
    }
  }

  updateNearbyPrompt() {
    for (const c of this.clues) {
      if (!c.collected && dist(this.player.x, this.player.y, c.x, c.y) <= INTERACT_RADIUS) {
        this.nearbyPrompt = `[E] Read ${c.tag}`;
        return;
      }
    }
    for (const k of this.keycards) {
      if (!k.collected && dist(this.player.x, this.player.y, k.x, k.y) <= INTERACT_RADIUS) {
        this.nearbyPrompt = `[E] Pick up ${k.label}`;
        return;
      }
    }
    for (const s of this.switches) {
      if (!s.active && dist(this.player.x, this.player.y, s.x, s.y) <= INTERACT_RADIUS) {
        this.nearbyPrompt = `[E] Activate ${s.label}`;
        return;
      }
    }
    this.nearbyPrompt = "";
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
