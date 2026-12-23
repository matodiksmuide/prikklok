// Castle of Echoes: the rooms are solid, both doors reach the boss, and a fight is Astra's createCombat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/echoes.js';
import { FOES } from '../../web/sky/echo/dungeon/rooms.js';
import { createRun } from '../../web/sky/echo/dungeon/run.js';
import { combatGround } from '../../web/sky/combat/profile_ground.js';
import { heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';

const C = makeCourse();
const ground = combatGround(C);

function runner() {
  const p = newRunner('me');
  const W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C });
  W.online = true;
  return { p, W };
}
function put(p, x, z) { p.x = x; p.z = z; p.y = floorAt(C, x, z, 2); p.vx = p.vy = p.vz = 0; p.ground = null; }
function walk(p, W, x, z, limit = 6) {
  const n = Math.ceil(limit / DT);
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    best = Math.min(best, d);
    if (d < 0.85) return d;
    W.step({ me: { x: dx / d, z: dz / d } });
    W.ev.length = 0;
    if (p.dead > 0) break;
  }
  return best;
}

test('the floor holds inside every room, and a wall stops you', () => {
  for (const [x, z] of [[0, 10], [0, 4], [-11, 0], [11, 0], [0, -13]]) {
    const y = floorAt(C, x, z, 2);
    assert.ok(Math.abs(y) < 0.2, `floor ${x},${z} is ${y}`);
  }
  const { p, W } = runner();
  put(p, 0, 12);
  for (let i = 0; i < 3 / DT; i++) { W.step({ me: { x: 1, z: 0 } }); W.ev.length = 0; }
  assert.ok(p.x < 6.3, `walked through the gate wall to ${p.x}`);
});

test('both fight rooms reach the boss, and a lost fight does not close a door', () => {
  const via = (spots) => {
    const { p, W } = runner();
    put(p, 0, 10);
    let worst = 0;
    for (const [x, z] of spots) worst = Math.max(worst, walk(p, W, x, z));
    return worst;
  };
  assert.ok(via([[0, 4], [-4, 0], [-11, 0], [0, 0], [0, -13]]) < 1.2, 'west door');
  assert.ok(via([[0, 4], [4, 0], [11, 0], [0, -2], [0, -13]]) < 1.2, 'east door');
  const p = { x: -11, y: 0, z: 1.4, yaw: Math.PI, vx: 0, vy: 0, vz: 0, ground: true };
  const run = createRun({ player: p, ground, stats: statsOf(heroOf(null)), seed: 4 });
  const F = run.begin('ink');
  assert.equal(typeof F.floor, 'function');
  assert.equal(typeof F.visible, 'function');
  assert.equal(F.primary.species, 'inkra');
  assert.equal(F.primary.capturable, false);
  assert.ok(Number.isFinite(F.floor(F.primary.x, F.primary.z, 1)));
  for (let i = 0; i < 12; i++) run.step({ attack: i % 8 === 0, move: Math.PI });
  run.step({ escape: true });
  assert.equal(run.fighting, false);
  assert.equal(run.gold, 0);
  assert.equal(run.down.ink, undefined);
  assert.equal(p.dungeon.gold, 0);
  assert.ok(run.begin('spark'), 'the other room still opens');
  run.step({ escape: true });
  assert.equal(run.near(0, -13, 0)?.id, 'hollow');
});

test('the boss is a real createCombat opponent and a win keeps gold only on the run', () => {
  const p = { x: 0, y: 0, z: -11.2, yaw: Math.PI, vx: 0, vy: 0, vz: 0, ground: true };
  const run = createRun({ player: p, ground, stats: { ...statsOf(heroOf(null)), attack: 8 }, seed: 9 });
  const F = run.begin('hollow');
  assert.equal(F.primary.boss, 'holle');
  assert.equal(F.enemies.length, 1);
  let ended = null;
  for (let i = 0; i < 800 && run.fighting; i++) {
    const out = run.step({ attack: true, move: Math.PI });
    if (out?.result) ended = out.result;
  }
  assert.equal(ended?.how, 'won');
  assert.equal(run.gold, FOES.find(f => f.id === 'hollow').gold);
  assert.equal(p.dungeon.gold, run.gold);
  assert.equal(run.down.hollow, true);
  assert.equal(run.begin('hollow'), null);
  assert.equal(run.near(0, -13, 0), null);
});
