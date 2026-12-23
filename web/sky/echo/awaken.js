// Castle of Echoes · Awakening adapter for Astra's field combat.
// Do not replace web/sky/combat. After createCombat(), call attach(combat, build).
//
// Astra already steps at 60 Hz and pushes events through emit():
//   { type, x, y, z, element, skill, from, to }
// This file only changes F.stats (numbers createCombat already reads) and
// records procs. Exotic reactions stay inside one run. They never touch payroll.
//
// Suggested call, once, after the fight exists:
//   import { attach } from './awaken.js';
//   const F = createCombat(...);
//   attach(F, build);
//
// build = { cards: string[], relics: string[], gold: number }
// Temporary. Wipe it when the run ends. Permanent discoveries live elsewhere.

export const EVENTS = [
  "onAttack",
  "onHit",
  "onCriticalHit",
  "onSkillCast",
  "onSkillCooldown",
  "onDodge",
  "onPerfectDodge",
  "onEnemyDefeated",
  "onDamageReceived",
  "onElementApplied",
  "onCompanionAttack",
  "onRoomCompleted",
  "onBossDefeated",
];

const has = (build, id) => build.cards.includes(id) || build.relics.includes(id);

export function modsOf(build) {
  const mods = {
    chain: has(build, "chain") ? 5 : 0,
    attack: 1,
    attackSpeed: 1,
    cdr: 0,
    speed: 1,
    leech: has(build, "emperor") ? 0.08 : 0,
    elemental: has(build, "crown") ? 0.35 : 0,
    hp: has(build, "fan") ? 80 : 100,
  };
  if (has(build, "chain") && has(build, "storm-bell")) mods.chain = 8;
  if (has(build, "fan")) mods.attackSpeed += 0.35;
  if (has(build, "storm-bell")) mods.cdr += 0.15;
  if (has(build, "walker")) mods.speed += 0.08;
  if (has(build, "last-coin") && build.gold <= 0) mods.attack += 0.5;
  if (has(build, "dragon-heart")) mods.dragonHeart = true;
  return mods;
}

export function attach(F, build) {
  const mods = modsOf(build);
  F.stats = {
    ...F.stats,
    attack: (F.stats.attack ?? 1) * mods.attack,
    attackSpeed: (F.stats.attackSpeed ?? 1) * mods.attackSpeed,
    cdr: Math.min(0.6, (F.stats.cdr ?? 0) + mods.cdr),
    speed: (F.stats.speed ?? 1) * mods.speed,
    leech: (F.stats.leech ?? 0) + mods.leech,
    elemental: (F.stats.elemental ?? 0) + mods.elemental,
  };
  if (mods.hp < F.hero.max) {
    F.hero.max = mods.hp;
    F.hero.hp = Math.min(F.hero.hp, mods.hp);
  }
  F.awaken = { build, mods, hits: 0 };
  const step = F.step.bind(F);
  F.step = (input) => {
    const result = step(input);
    const procs = [];
    for (const event of F.events) {
      if (event.type === "hit" || event.element) {
        F.awaken.hits += 1;
        if (mods.dragonHeart && F.awaken.hits % 10 === 0) procs.push({ type: "onHit", dragonHeart: true, event });
        if (mods.chain && event.element === "lightning") procs.push({ type: "onElementApplied", chain: mods.chain, event });
      }
    }
    F.awaken.procs = procs.slice(-12);
    return result;
  };
  return F;
}
