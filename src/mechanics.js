// Modular, reusable game mechanics for astronaut investigation,
// clues, damaged equipment, switches, and resource limits (O2 & Repair Kits).

export class ResourceManager {
  constructor({ maxOxygen = 100, oxygenDrainPerSec = 2.4, repairKits = 2 } = {}) {
    this.maxOxygen = maxOxygen;
    this.oxygen = maxOxygen;
    this.oxygenDrainPerSec = oxygenDrainPerSec;
    this.repairKits = repairKits;
  }

  reset(repairKits = 2, oxygenDrainPerSec = 2.4) {
    this.oxygen = this.maxOxygen;
    this.repairKits = repairKits;
    this.oxygenDrainPerSec = oxygenDrainPerSec;
  }

  update(dt) {
    this.oxygen = Math.max(0, this.oxygen - this.oxygenDrainPerSec * dt);
    return this.oxygen <= 0;
  }

  refillOxygen(amount = 45) {
    const before = this.oxygen;
    this.oxygen = Math.min(this.maxOxygen, this.oxygen + amount);
    return this.oxygen > before;
  }

  consumeRepairKit() {
    if (this.repairKits <= 0) return false;
    this.repairKits -= 1;
    return true;
  }
}

export class InteractionSystem {
  constructor({ interactRadius = 46 } = {}) {
    this.interactRadius = interactRadius;
  }

  dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  /**
   * Finds the closest interactive target to a point (e.g. mouse click or player).
   */
  findTargetAt(x, y, entities, hitRadius = 20) {
    for (const c of entities.clues) {
      if (!c.collected && this.dist(x, y, c.x, c.y) <= hitRadius) return { type: "clue", obj: c };
    }
    for (const k of entities.keycards) {
      if (!k.collected && this.dist(x, y, k.x, k.y) <= hitRadius) return { type: "keycard", obj: k };
    }
    for (const s of entities.switches) {
      if (!s.active && this.dist(x, y, s.x, s.y) <= hitRadius) return { type: "switch", obj: s };
    }
    for (const eq of entities.equipment) {
      if (!eq.repaired && this.dist(x, y, eq.x, eq.y) <= hitRadius) return { type: "equipment", obj: eq };
    }
    for (const o2 of entities.oxygenStations) {
      if (!o2.used && this.dist(x, y, o2.x, o2.y) <= hitRadius) return { type: "oxygen", obj: o2 };
    }
    return null;
  }

  /**
   * Returns a context-sensitive prompt for the nearest interactive object.
   */
  getNearbyPrompt(player, entities, resources) {
    const r = this.interactRadius;
    for (const c of entities.clues) {
      if (!c.collected && this.dist(player.x, player.y, c.x, c.y) <= r) {
        return `[E / Click] Investigate ${c.tag}`;
      }
    }
    for (const k of entities.keycards) {
      if (!k.collected && this.dist(player.x, player.y, k.x, k.y) <= r) {
        return `[E / Click] Pick up ${k.label}`;
      }
    }
    for (const s of entities.switches) {
      if (!s.active && this.dist(player.x, player.y, s.x, s.y) <= r) {
        return `[E / Click] Activate ${s.label}`;
      }
    }
    for (const eq of entities.equipment) {
      if (!eq.repaired && this.dist(player.x, player.y, eq.x, eq.y) <= r) {
        return resources.repairKits > 0
          ? `[E / Click] Repair ${eq.label} (Uses 1 Kit)`
          : `${eq.label} Damaged — Need Repair Kit!`;
      }
    }
    for (const o2 of entities.oxygenStations) {
      if (!o2.used && this.dist(player.x, player.y, o2.x, o2.y) <= r) {
        return `[E / Click] Refill O2 (+45%)`;
      }
    }
    return "";
  }
}
