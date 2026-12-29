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
    this.drawFloor(level, game.time);
    this.drawRooms(level);
    this.drawVentZones(level.ventZones, game.time);
    this.drawDoors(level, game.time);
    this.drawProps(level, game.time);
    this.drawExit(level, game.isExitUnlocked());
    this.drawLasers(game.lasers, game.time);
    this.drawSwitches(game.switches, game.time);
    this.drawEquipment(game.equipment, game.time);
    this.drawOxygenStations(game.oxygenStations, game.time);
    this.drawKeycards(game.keycards, game.time);
    this.drawClues(game.clues, game.time);
    this.drawWalls(level);
    this.drawDrones(game.drones, game.time);
    this.drawPlayer(game.player, game.hitFlash);
    this.drawMoveTarget(game.moveTarget, game.time);
    this.drawHoverRing(game.hoveredObject, game.time);
    this.drawGuidedBanner(game.getGuidedInstruction());
    this.drawPrompt(game.nearbyPrompt);
    this.drawLighting(game.player, level);
    this.drawParticles(game.particles);
    this.drawStatusToast(game);
    this.drawHud(game);

    if (game.state === GAME_STATE.LEVEL_CLEAR) {
      this.drawOverlay(
        `SECTOR 0${level.id} CLEARED`,
        `Sector 0${level.id + 1} Unlocked! • Score: ${game.score}`,
        "PRESS [E / ENTER] TO ADVANCE"
      );
    } else if (game.state === GAME_STATE.GAME_OVER) {
      this.drawOverlay(
        "MISSION FAILED",
        `${game.failReason} • Final Score: ${game.score}`,
        "PRESS [E / ENTER] TO RETRY",
        "#f43f5e"
      );
    } else if (game.state === GAME_STATE.VICTORY) {
      this.drawOverlay(
        "SIGNAL SEVERED — STATION SECURED",
        `Score: ${game.score} • ${game.collectedLogs.length}/${game.totalClues} Logs Recovered`,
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

  drawFloor(level, time) {
    const ctx = this.ctx;
    // Distinct background gradient per level theme
    const bgGrad = ctx.createLinearGradient(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (level.theme === "hydroponics") {
      bgGrad.addColorStop(0, "#081c1e");
      bgGrad.addColorStop(1, "#0b2421");
    } else if (level.theme === "medbay") {
      bgGrad.addColorStop(0, "#0c182c");
      bgGrad.addColorStop(1, "#0f1e36");
    } else if (level.theme === "quarters") {
      bgGrad.addColorStop(0, "#141129");
      bgGrad.addColorStop(1, "#1a1430");
    } else if (level.theme === "reactor") {
      bgGrad.addColorStop(0, "#190c22");
      bgGrad.addColorStop(1, "#260f28");
    } else {
      bgGrad.addColorStop(0, "#091224");
      bgGrad.addColorStop(1, "#0e1a30");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);

    // Subtle deck paneling grid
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

    // Theme-specific background accents
    if (level.theme === "reactor") {
      const pulse = 0.14 + Math.sin(time * 3) * 0.06;
      const rGrad = ctx.createRadialGradient(400, 270, 20, 400, 270, 220);
      rGrad.addColorStop(0, `rgba(192, 132, 252, ${pulse})`);
      rGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = rGrad;
      ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);
    } else if (level.theme === "hydroponics") {
      ctx.strokeStyle = "rgba(45, 212, 191, 0.08)";
      ctx.lineWidth = 4;
      for (let x = 120; x < CANVAS_WIDTH; x += 180) {
        ctx.beginPath();
        ctx.moveTo(x, HUD_HEIGHT);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
      }
    } else if (level.theme === "medbay") {
      ctx.fillStyle = "rgba(56, 189, 248, 0.04)";
      ctx.fillRect(20, 64, 760, 416);
      ctx.strokeStyle = "rgba(125, 211, 252, 0.12)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, 270);
      ctx.lineTo(780, 270);
      ctx.stroke();
    } else if (level.theme === "docking") {
      // Caution landing stripes on docking bay floor
      ctx.fillStyle = "rgba(245, 158, 11, 0.08)";
      for (let y = 100; y < 440; y += 36) {
        ctx.fillRect(36, y, 128, 10);
      }
    }
  }

  drawRooms(level) {
    if (!level.rooms) return;
    const ctx = this.ctx;
    for (const r of level.rooms) {
      let tint = "rgba(56, 189, 248, 0.03)";
      let labelColor = "rgba(148, 163, 184, 0.28)";
      if (r.type === "lab") {
        tint = "rgba(20, 184, 166, 0.07)";
        labelColor = "rgba(45, 212, 191, 0.36)";
      } else if (r.type === "control") {
        tint = "rgba(56, 189, 248, 0.07)";
        labelColor = "rgba(56, 189, 248, 0.38)";
      } else if (r.type === "core") {
        tint = "rgba(168, 85, 247, 0.08)";
        labelColor = "rgba(192, 132, 252, 0.42)";
      }
      ctx.fillStyle = tint;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      ctx.strokeStyle = labelColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);

      if (r.label) {
        ctx.fillStyle = labelColor;
        ctx.font = "700 10px ui-monospace, monospace";
        ctx.fillText(r.label, r.x + 10, r.y + 18);
      }
    }
  }

  drawVentZones(ventZones, time) {
    if (!ventZones) return;
    const ctx = this.ctx;
    for (const vz of ventZones) {
      ctx.save();
      ctx.fillStyle = "rgba(56, 189, 248, 0.06)";
      ctx.fillRect(vz.x, vz.y, vz.w, vz.h);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1;
      ctx.strokeRect(vz.x, vz.y, vz.w, vz.h);
      ctx.setLineDash([]);

      // Animated drift lines
      const angle = Math.atan2(vz.vy, vz.vx);
      const speed = Math.hypot(vz.vx, vz.vy);
      const offset = (time * speed * 0.6) % 36;
      ctx.strokeStyle = "rgba(125, 211, 252, 0.28)";
      ctx.lineWidth = 1.5;
      for (let gx = vz.x + 24; gx < vz.x + vz.w - 16; gx += 44) {
        for (let gy = vz.y + 24; gy < vz.y + vz.h - 16; gy += 36) {
          const px = gx + Math.cos(angle) * offset * 0.4;
          const py = gy + Math.sin(angle) * offset * 0.4;
          ctx.beginPath();
          ctx.moveTo(px - Math.cos(angle) * 6, py - Math.sin(angle) * 6);
          ctx.lineTo(px + Math.cos(angle) * 6, py + Math.sin(angle) * 6);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  drawDoors(level, time) {
    if (!level.doors) return;
    const ctx = this.ctx;
    for (const d of level.doors) {
      // Door frame tracks
      ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
      ctx.fillRect(d.x, d.y, d.w, d.h);
      ctx.strokeStyle = "#38bdf8";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(d.x + 1, d.y + 1, d.w - 2, d.h - 2);
      ctx.setLineDash([]);

      // Retracted sliding door panels + status light
      ctx.fillStyle = "#334155";
      ctx.fillRect(d.x + 2, d.y + 2, d.w - 4, 8);
      ctx.fillRect(d.x + 2, d.y + d.h - 10, d.w - 4, 8);

      const led = Math.sin(time * 3) > 0 ? "#10b981" : "#38bdf8";
      ctx.fillStyle = led;
      ctx.fillRect(d.x + d.w / 2 - 2, d.y + 4, 4, 4);
      ctx.fillRect(d.x + d.w / 2 - 2, d.y + d.h - 8, 4, 4);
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

  drawProps(level, time) {
    const ctx = this.ctx;
    for (const p of level.props) {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x, p.y, p.w, p.h);

      if (p.kind === "console") {
        // Glowing control screens
        const blink = Math.sin(time * 4 + p.x) > 0 ? "#38bdf8" : "#22d3ee";
        ctx.fillStyle = blink;
        ctx.fillRect(p.x + 6, p.y + 4, Math.max(8, p.w / 3 - 4), 5);
        ctx.fillStyle = "#10b981";
        ctx.fillRect(p.x + p.w / 3 + 6, p.y + 4, Math.max(8, p.w / 3 - 8), 5);
      } else if (p.kind === "core") {
        ctx.fillStyle = `rgba(192, 132, 252, ${0.45 + Math.sin(time * 4) * 0.2})`;
        ctx.beginPath();
        ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 22, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "lab") {
        ctx.strokeStyle = "rgba(45, 212, 191, 0.45)";
        ctx.strokeRect(p.x + 4, p.y + 4, p.w - 8, p.h - 8);
      }

      if (p.label) {
        ctx.fillStyle = "rgba(226, 232, 240, 0.65)";
        ctx.font = "600 9px ui-monospace, monospace";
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

  drawEquipment(equipment, time) {
    if (!equipment) return;
    const ctx = this.ctx;
    for (const eq of equipment) {
      const color = eq.repaired ? "#10b981" : (Math.sin(time * 8) > 0 ? "#f59e0b" : "#ef4444");
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(eq.x - 13, eq.y - 10, 26, 20);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(eq.x - 13, eq.y - 10, 26, 20);

      ctx.fillStyle = color;
      ctx.font = "700 9px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(eq.repaired ? "OK" : "ERR", eq.x, eq.y + 3);
      ctx.textAlign = "left";
    }
  }

  drawOxygenStations(stations, time) {
    if (!stations) return;
    const ctx = this.ctx;
    for (const o of stations) {
      const color = o.used ? "#334155" : "#38bdf8";
      ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
      if (!o.used) {
        ctx.beginPath();
        ctx.arc(o.x, o.y, 13 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#082f49";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o.x, o.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = "700 8px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText("O2", o.x, o.y + 3);
      ctx.textAlign = "left";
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

  drawMoveTarget(target, time) {
    if (!target) return;
    const ctx = this.ctx;
    const r = 6 + Math.sin(time * 8) * 2;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawHoverRing(hovered, time) {
    if (!hovered) return;
    const ctx = this.ctx;
    const r = 19 + Math.sin(time * 7) * 2;
    ctx.save();
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(hovered.obj.x, hovered.obj.y, r, 0, Math.PI * 2);
    ctx.stroke();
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

  drawGuidedBanner(text) {
    if (!text) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.font = "600 11px 'Segoe UI', sans-serif";
    const w = Math.min(CANVAS_WIDTH - 40, ctx.measureText(text).width + 28);
    const x = (CANVAS_WIDTH - w) / 2;
    const y = CANVAS_HEIGHT - 64;
    ctx.fillStyle = "rgba(12, 22, 40, 0.88)";
    ctx.strokeStyle = "rgba(245, 158, 11, 0.7)";
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, w, 22);
    ctx.strokeRect(x, y, w, 22);
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(text, CANVAS_WIDTH / 2, y + 15);
    ctx.restore();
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

  drawStatusToast(game) {
    if (!game.statusMessage || game.statusTimer <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.statusTimer * 2);
    ctx.font = "700 11px ui-monospace, monospace";
    const w = ctx.measureText(game.statusMessage).width + 24;
    const x = (CANVAS_WIDTH - w) / 2;
    const y = HUD_HEIGHT + 10;
    ctx.fillStyle = "rgba(8, 16, 31, 0.92)";
    ctx.strokeStyle = game.statusColor;
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, w, 24);
    ctx.strokeRect(x, y, w, 24);
    ctx.fillStyle = game.statusColor;
    ctx.textAlign = "center";
    ctx.fillText(game.statusMessage, CANVAS_WIDTH / 2, y + 16);
    ctx.restore();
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

    ctx.font = "700 11px ui-monospace, monospace";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`S0${level.id}: ${level.name.toUpperCase()}`, 12, 18);

    // Mission timer (MM:SS)
    const totalSec = Math.floor(game.elapsedTime || 0);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(`TIME ${mins}:${secs}  •  PTS ${game.score}  •  ♥${game.lives}`, 12, 34);

    // O2 & Repair Kit resource bar + Low O2 warning
    const o2Pct = Math.round(game.resources.oxygen);
    const lowO2 = o2Pct <= 25;
    const o2Color = lowO2 ? "#ef4444" : "#38bdf8";
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(290, 10, 96, 12);
    ctx.fillStyle = o2Color;
    ctx.fillRect(290, 10, (96 * o2Pct) / 100, 12);
    ctx.strokeStyle = "#334155";
    ctx.strokeRect(290, 10, 96, 12);

    ctx.fillStyle = lowO2 && Math.sin(game.time * 10) > 0 ? "#ef4444" : "#e2e8f0";
    ctx.font = "700 10px ui-monospace, monospace";
    ctx.fillText(lowO2 ? `LOW O2! ${o2Pct}%  •  KITS:${game.resources.repairKits}` : `O2 ${o2Pct}%  •  KITS:${game.resources.repairKits}`, 290, 35);

    // Objectives progress readout
    const parts = [];
    if (level.exit.requiresKey) {
      parts.push(game.hasKey ? "KEY:OK" : "KEY:NEED");
    }
    if (level.exit.requiresSwitches > 0) {
      const done = game.switches.filter((s) => s.active).length;
      parts.push(`SW:${done}/${level.exit.requiresSwitches}`);
    }
    if (level.exit.requiresRepairs > 0) {
      const rep = game.equipment.filter((e) => e.repaired).length;
      parts.push(`FIX:${rep}/${level.exit.requiresRepairs}`);
    }
    const cluesFound = game.clues.filter((c) => c.collected).length;
    parts.push(`LOG:${cluesFound}/${game.clues.length}`);

    ctx.textAlign = "right";
    ctx.fillStyle = game.isExitUnlocked() ? "#10b981" : "#cbd5e1";
    ctx.fillText(parts.join(" | "), CANVAS_WIDTH - 12, 26);
    ctx.textAlign = "left";
  }

  drawOverlay(title, subtitle, action, titleColor = "#10b981") {
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(3, 7, 15, 0.78)";
    ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);

    ctx.textAlign = "center";
    ctx.fillStyle = titleColor;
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
