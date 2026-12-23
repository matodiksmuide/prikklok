// What you see and press in the echo castle. The runner stays in sim.js.
// A fight starts only when you choose Aanvallen, then createCombat steps with the race.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { heading } from '../../camera.js';
import { combatGround } from '../../combat/profile_ground.js';
import { heroOf, statsOf } from '../rules/hero.js';
import { BY_ID } from '../rules/species.js';
import { blocks, FOES } from './rooms.js';
import { createRun } from './run.js';

const word = (zh, nl, cn) => (zh ? cn : nl);

export function createEchoes(X) {
  const { C, w, p, cam, ui, store } = X;
  const look = X.look || w.look, zh = X.lang === 'zh';
  const root = ui.layer('echo-dungeon');
  const css = document.createElement('style');
  css.textContent = '.echo-fight{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:calc(env(safe-area-inset-bottom,0px) + 108px);display:none;flex-direction:column;gap:10px;pointer-events:auto}.echo-fight.is-on{display:flex}.echo-fight button{min-width:96px;min-height:64px;padding:8px 14px;border:0;border-radius:18px;background:#2a2142;color:#f6e7c8;font:600 16px/1.2 var(--serif,sans-serif)}.echo-fight button.is-go{background:#c4553a;color:#fff8ef}';
  document.head.append(css);
  const bar = document.createElement('div');
  bar.className = 'echo-fight';
  const attack = document.createElement('button');
  attack.type = 'button'; attack.className = 'is-go'; attack.textContent = word(zh, 'Slaan', '攻击');
  const dodge = document.createElement('button');
  dodge.type = 'button'; dodge.textContent = word(zh, 'Ontwijk', '闪避');
  bar.append(attack, dodge); root.append(bar);

  const ground = combatGround(C);
  const companions = () => (store.state?.team?.walk || []).slice(0, 3).map(id => {
    const c = store.state.creatures.find(q => q.id === id);
    return c && BY_ID[c.species] ? { id: c.id, species: c.species } : null;
  }).filter(Boolean);
  const run = createRun({
    player: p, ground, companions: companions(), seed: 11,
    stats: statsOf(heroOf(store.state)),
  });
  const hold = { attack: false }, edge = { dodge: false, escape: false };
  let next = null, said = false, gone = false, dressed = false;
  const bodies = new Map(), dir = { x: 0, z: 0 };
  const group = new THREE.Group(); group.name = 'echoes'; w.scene.add(group);
  const stone = look.toon({ color: '#6e5c78', kind: 'stone' });
  const floor = look.toon({ color: '#3c3550', kind: 'stone' });
  const lamp = look.toon({ color: '#e7b15a', kind: 'metal' });
  for (const b of blocks()) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.hx * 2, b.h, b.hz * 2), b.wall ? stone : floor);
    mesh.position.set(b.x, b.y - b.h / 2, b.z); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  }
  for (const [x, z] of [[-4.2, 16], [4.2, 16], [-14.2, 0], [14.2, 0], [0, -16.4]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 0.28), lamp);
    m.position.set(x, 0.75, z); group.add(m);
  }
  const marks = new Map();
  for (const foe of FOES) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), lamp);
    m.position.set(foe.x, 1.15, foe.z); group.add(m); marks.set(foe.id, m);
  }

  const onDown = (el, fn) => el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture?.(e.pointerId); fn(); });
  onDown(attack, () => { hold.attack = true; });
  attack.addEventListener('pointerup', () => { hold.attack = false; });
  attack.addEventListener('pointercancel', () => { hold.attack = false; });
  onDown(dodge, () => { edge.dodge = true; });
  const onKey = e => {
    if (!run.fighting || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyJ') { hold.attack = true; e.preventDefault(); }
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { edge.dodge = true; e.preventDefault(); }
    else if (e.code === 'Escape') { edge.escape = true; e.preventDefault(); }
  };
  const onUp = e => { if (e.code === 'KeyJ') hold.attack = false; };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onUp, true);

  function dress() {
    if (gone) return;
    const crowd = X.crowd?.(); if (!crowd || dressed) return; dressed = true;
    for (const foe of FOES) {
      try {
        const B = crowd.make(foe.species, foe.boss ? 1 : 0);
        w.scene.add(B.root); B.place(foe.x, foe.y, foe.z, foe.yaw); if (foe.boss) B.scale(1.4);
        bodies.set(foe.id, B); marks.get(foe.id).visible = false;
      } catch { /* the lamp stays, so the room is never empty */ }
    }
  }
  function tell(how, ended) {
    const got = FOES.find(f => f.id === ended.id)?.gold || 0;
    if (how === 'won') ui.say(word(zh, `${ended.name[0]} wijkt. +${got} echo's`, `${ended.name[1]}退去。回响 +${got}`), { icon: 'star', ms: 3200 });
    else if (how === 'lost') ui.say(word(zh, 'Je staat weer op. Niets is weg.', '你又站起来了。什么也没失去。'), { icon: 'heart', ms: 2800 });
    else ui.say(word(zh, 'Je laat het gevecht.', '你离开了这场战斗。'), { icon: 'check', ms: 2200 });
    if (how === 'won' && FOES.every(f => run.down[f.id])) ui.say(word(zh, 'Het kasteel is stil.', '城堡安静了。'), { icon: 'check', ms: 3200 });
  }

  return {
    get fighting() { return run.fighting; },
    get near() {
      const foe = run.near(p.x, p.z, p.y); if (!foe) return null;
      return {
        id: foe.id, d: Math.hypot(p.x - foe.x, p.z - foe.z), icon: 'duel', at: foe,
        label: word(zh, 'Aanvallen', '攻击'), name: foe.name[zh ? 1 : 0],
        use() {
          const F = run.begin(foe.id, { stats: statsOf(heroOf(store.state)), companions: companions() });
          if (!F) return;
          const B = bodies.get(foe.id); if (B) B.root.userData.first = true;
          bar.classList.add('is-on');
          if (!said) { said = true; ui.say(word(zh, 'Sla of ontwijk. Weglopen stopt het.', '攻击或闪避。走开就会停下。'), { icon: 'duel', ms: 2600 }); }
        },
      };
    },
    feed(r) {
      if (!run.fighting) return;
      heading(cam.now?.yaw ?? cam.yaw, r.x, r.z, dir);
      const m = Math.hypot(dir.x, dir.z);
      next = { attack: hold.attack, dodge: edge.dodge, escape: edge.escape, jump: !!r.jump, assist: 1, move: m > 0.15 ? Math.atan2(dir.x, dir.z) : undefined };
      edge.dodge = edge.escape = false;
    },
    stepFight() {
      if (!run.fighting) return;
      const input = next; next = null;
      const out = run.step(input || {});
      if (!out?.result) return;
      bar.classList.remove('is-on'); hold.attack = false;
      const B = bodies.get(out.result.id); if (B) delete B.root.userData.first;
      tell(out.result.how, out.result);
    },
    update(dt) {
      dress();
      const inside = p.x > -16.5 && p.x < 16.5 && p.z > -18.5 && p.z < 18.4 && p.y < 3;
      cam.indoors += ((inside ? 1 : 0) - cam.indoors) * Math.min(1, dt * 3);
      if (cam.indoors < 0.02) cam.indoors = 0;
      cam.walls = inside ? C.echoWalls : null;
      for (const foe of FOES) {
        const B = bodies.get(foe.id); if (!B) continue;
        if (run.down[foe.id]) { B.fade(0); continue; }
        const e = run.enemy;
        if (e && e.id === foe.id) B.place(e.x, Number.isFinite(e.y) ? e.y : foe.y, e.z, e.yaw);
        else { B.place(foe.x, foe.y, foe.z, foe.yaw); const d = Math.hypot(p.x - foe.x, p.z - foe.z); B.lookAt(d < 8 ? p.x : null, p.y + 1.2, p.z); }
      }
    },
    pose() {},
    hands() {},
    first: async () => {},
    where: () => C.start,
    stop() { edge.escape = true; },
    dispose() {
      gone = true; window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onUp, true);
      cam.indoors = 0; cam.walls = null; bar.remove(); css.remove(); root.remove(); group.removeFromParent();
      const crowd = X.crowd?.();
      for (const B of bodies.values()) { try { w.scene.remove(B.root); crowd?.free?.(B); } catch { /* already gone */ } }
      bodies.clear();
    },
  };
}
