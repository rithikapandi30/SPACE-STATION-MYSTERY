import { CANVAS_WIDTH, CANVAS_HEIGHT, HUD_HEIGHT, COLORS, GAME_STATE } from "./constants.js";

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  render(game) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (game.state === GAME_STATE.TITLE) {
      this.drawTitleScreen(game);
      return;
    }

    const level = game.currentLevel;
    this.drawFloor(level);
    this.drawProps(level);
    this.drawExit(level, game.isExitUnlocked());
    this.drawLasers(game.lasers, game.time);
    this.drawSwitches(game.switches, game.time);
    this.drawKeycards(game.keycards, game.time);
    this.drawClues(game.clues, game.time);
    this.drawWalls(level);
    this.drawDrones(game.drones, game.time);
    this.drawPlayer(game.player, game.hitFlash);
    this.drawPrompt(game.nearbyPrompt);
    this.drawLighting(game.player, level);
    this.drawParticles(game.particles);
    this.drawHud(game);

    if (game.state === GAME_STATE.LEVEL_CLEAR) {
      this.drawOverlay(
        `SECTOR 0${level.id} CLEARED`,
        `Leaving ${level.name}...`,
        "PRESS [E / ENTER] TO ADVANCE"
      );
    } else if (game.state === GAME_STATE.VICTORY) {
      this.drawOverlay(
        "SIGNAL SEVERED — STATION SECURED",
        `Mystery Solved • ${game.collectedLogs.length}/${game.totalClues} Logs Recovered`,
        "PRESS [E / ENTER] TO PLAY AGAIN"
      );
    }
  }

  drawTitleScreen(game) {
    const ctx = this.ctx;
    const grad = ctx.createRadialGradient(400, 220, 40, 400, 250, 460);
    grad.addColorStop(0, "#102542");
    grad.addColorStop(1, "#040812");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Animated starfield
    ctx.fillStyle = "rgba(226, 232, 240, 0.7)";
    for (let i = 0; i < 65; i++) {
      const sx = (i * 131 + game.time * (8 + (i % 5) * 4)) % CANVAS_WIDTH;
      const sy = (i * 89) % CANVAS_HEIGHT;
      const r = (i % 3 === 0) ? 1.8 : 1;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 13px 'Segoe UI', sans-serif";
    ctx.fillText("ORBITAL STATION • SECTOR 01–05", 400, 148);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 54px 'Segoe UI', sans-serif";
    ctx.fillText("EREBUS-9", 400, 214);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 16px 'Segoe UI', sans-serif";
    ctx.fillText("The crew vanished. The drones are still active.", 400, 256);
    ctx.fillText("Investigate 5 sectors, recover data logs, and shut down the signal.", 400, 282);

    const pulse = 0.7 + Math.sin(game.time * 4) * 0.3;
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.font = "700 15px 'Segoe UI', sans-serif";
    ctx.fillText("PRESS [ENTER] OR [SPACE] TO BOARD STATION", 400, 360);
    ctx.textAlign = "left";
  }

  drawFloor(level) {
    const ctx = this.ctx;
    ctx.fillStyle = level.floorColor;
    ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);

    ctx.strokeStyle = level.gridColor;
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = 0; x <= CANVAS_WIDTH; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, HUD_HEIGHT);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = HUD_HEIGHT; y <= CANVAS_HEIGHT; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
  }

  drawWalls(level) {
    const ctx = this.ctx;
    for (const w of level.walls) {
      ctx.fillStyle = COLORS.wall;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = COLORS.wallTop;
      ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 6));
      ctx.strokeStyle = COLORS.wallBorder;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }
  }

  drawProps(level) {
    const ctx = this.ctx;
    for (const p of level.props) {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      if (p.label) {
        ctx.fillStyle = "rgba(226, 232, 240, 0.55)";
        ctx.font = "600 10px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(p.label, p.x + p.w / 2, p.y + p.h / 2 + 4);
        ctx.textAlign = "left";
      }
    }
  }

  drawExit(level, unlocked) {
    const ctx = this.ctx;
    const e = level.exit;
    const color = unlocked ? COLORS.exitOpen : COLORS.exitLocked;

    ctx.fillStyle = unlocked ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.16)";
    ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(e.x, e.y, e.w, e.h);

    ctx.fillStyle = color;
    ctx.font = "700 9px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(unlocked ? "AIRLOCK" : "LOCKED", e.x + e.w / 2, e.y + e.h / 2 + 3);
    ctx.textAlign = "left";
  }

  drawClues(clues, time) {
    const ctx = this.ctx;
    const pulse = Math.sin(time * 4) * 3;
    for (const c of clues) {
      if (c.collected) continue;
      ctx.save();
      ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
      ctx.beginPath();
      ctx.arc(c.x, c.y, 13 + pulse * 0.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.clue;
      ctx.fillRect(c.x - 6, c.y - 8, 12, 16);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(c.x - 3, c.y - 4, 6, 2);
      ctx.fillRect(c.x - 3, c.y, 6, 2);
      ctx.restore();
    }
  }

  drawKeycards(keycards, time) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 5) * 2.5;
    for (const k of keycards) {
      if (k.collected) continue;
      ctx.fillStyle = "rgba(34, 211, 238, 0.22)";
      ctx.beginPath();
      ctx.arc(k.x, k.y + bob, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.keycard;
      ctx.fillRect(k.x - 9, k.y - 6 + bob, 18, 12);
      ctx.fillStyle = "#083344";
      ctx.fillRect(k.x - 9, k.y - 2 + bob, 18, 3);
    }
  }

  drawSwitches(switches) {
    const ctx = this.ctx;
    for (const s of switches) {
      const color = s.active ? COLORS.switchOn : COLORS.switchOff;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(s.x - 11, s.y - 11, 22, 22);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x - 11, s.y - 11, 22, 22);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawLasers(lasers, time) {
    const ctx = this.ctx;
    for (const l of lasers) {
      const cycle = ((time + l.offset) % l.period) / l.period;
      const active = cycle < l.onRatio;

      // Emitters
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.arc(l.x1, l.y1, 5, 0, Math.PI * 2);
      ctx.arc(l.x2, l.y2, 5, 0, Math.PI * 2);
      ctx.fill();

      if (active) {
        ctx.save();
        ctx.strokeStyle = "rgba(251, 113, 133, 0.35)";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();

        ctx.strokeStyle = COLORS.laser;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  drawDrones(drones, time) {
    const ctx = this.ctx;
    for (const d of drones) {
      // Sensor halo
      ctx.fillStyle = "rgba(244, 63, 94, 0.14)";
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius + 9 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
      ctx.fill();

      // Body
      ctx.fillStyle = "#1f2937";
      ctx.strokeStyle = COLORS.drone;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eye
      ctx.fillStyle = COLORS.drone;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlayer(player, hitFlash) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Suit shoulders
    ctx.fillStyle = hitFlash > 0 ? "#f43f5e" : COLORS.player;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    // Helmet visor pointing forward (+x)
    ctx.fillStyle = COLORS.playerVisor;
    ctx.beginPath();
    ctx.arc(5, 0, 5, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    ctx.restore();
  }

  drawLighting(player, level) {
    const ctx = this.ctx;
    const grad = ctx.createRadialGradient(player.x, player.y, 30, player.x, player.y, 260);
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, `rgba(2, 6, 15, ${level.ambientLight})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);
  }

  drawPrompt(text) {
    if (!text) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.font = "600 12px 'Segoe UI', sans-serif";
    const w = ctx.measureText(text).width + 24;
    const x = (CANVAS_WIDTH - w) / 2;
    const y = CANVAS_HEIGHT - 36;
    ctx.fillStyle = "rgba(11, 18, 32, 0.9)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, w, 24);
    ctx.strokeRect(x, y, w, 24);
    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "center";
    ctx.fillText(text, CANVAS_WIDTH / 2, y + 16);
    ctx.restore();
  }

  drawParticles(particles) {
    const ctx = this.ctx;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(game) {
    const ctx = this.ctx;
    const level = game.currentLevel;

    ctx.fillStyle = "#08101f";
    ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);
    ctx.strokeStyle = "#1e2f4a";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, HUD_HEIGHT);
    ctx.lineTo(CANVAS_WIDTH, HUD_HEIGHT);
    ctx.stroke();

    ctx.font = "700 12px ui-monospace, monospace";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`${level.sector} // ${level.name.toUpperCase()}`, 16, 26);

    // Objectives readout
    const parts = [];
    if (level.exit.requiresKey) {
      parts.push(game.hasKey ? "KEYCARD: OK" : "KEYCARD: NEED");
    }
    if (level.exit.requiresSwitches > 0) {
      const done = game.switches.filter((s) => s.active).length;
      parts.push(`SWITCHES: ${done}/${level.exit.requiresSwitches}`);
    }
    const cluesFound = game.clues.filter((c) => c.collected).length;
    parts.push(`LOGS: ${cluesFound}/${game.clues.length}`);

    ctx.textAlign = "right";
    ctx.fillStyle = game.isExitUnlocked() ? "#10b981" : "#cbd5e1";
    ctx.fillText(parts.join("   |   "), CANVAS_WIDTH - 16, 26);
    ctx.textAlign = "left";
  }

  drawOverlay(title, subtitle, action) {
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(3, 7, 15, 0.78)";
    ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);

    ctx.textAlign = "center";
    ctx.fillStyle = "#10b981";
    ctx.font = "800 32px 'Segoe UI', sans-serif";
    ctx.fillText(title, 400, 225);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 16px 'Segoe UI', sans-serif";
    ctx.fillText(subtitle, 400, 262);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 14px ui-monospace, monospace";
    ctx.fillText(action, 400, 316);
    ctx.textAlign = "left";
  }
}
