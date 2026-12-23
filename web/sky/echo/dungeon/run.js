// One castle run. Gold lives here, on the runner, and is gone when the page is.
// The blows themselves are Astra's createCombat. This file only starts and stops it.
import { createCombat } from '../../combat/rules.js';
import { FOES, foeById } from './rooms.js';

export function foeBody(foe) {
  return {
    id: foe.id, species: foe.species, boss: foe.boss, x: foe.x, y: foe.y, z: foe.z, yaw: foe.yaw,
    level: foe.level, max: foe.max, capturable: false,
  };
}

export function createRun({ player, ground, stats, companions = [], seed = 1 } = {}) {
  const down = {};
  let gold = 0, F = null, foe = null, n = 0;
  const note = () => { if (player) player.dungeon = { gold, down: { ...down } }; };
  note();
  return {
    get gold() { return gold; },
    get down() { return down; },
    get fighting() { return !!F; },
    get enemy() { return F?.primary || null; },
    get combat() { return F; },
    near(x, z, y = 0) {
      if (F) return null;
      let best = null, bd = 3.2;
      for (const q of FOES) {
        if (down[q.id] || Math.abs((y || 0) - q.y) > 2) continue;
        const d = Math.hypot(x - q.x, z - q.z);
        if (d < bd) { bd = d; best = q; }
      }
      return best;
    },
    begin(id, more = {}) {
      if (F || down[id]) return null;
      foe = foeById(id);
      if (!foe) return null;
      F = createCombat({
        player, enemies: [foeBody(foe)], companions: more.companions || companions, stats: more.stats || stats,
        seed: seed + n++, nonlethal: false, ...ground,
      });
      return F;
    },
    step(input) {
      if (!F) return null;
      const events = [];
      const result = F.step(input || {});
      events.push(...F.events);
      if (!result) return { result: null, events };
      const how = result === 'win' ? 'won' : result === 'lose' ? 'lost' : 'left';
      if (how === 'won') { down[foe.id] = true; gold += foe.gold; }
      const ended = { how, id: foe.id, gold, name: foe.name };
      F = null; foe = null; note();
      return { result: ended, events };
    },
  };
}
