// Castle of Echoes: one entrance, two fight rooms, one boss. You walk it yourself.
// The blows are Astra's createCombat, from echo/dungeon/walk.js. Not the sky castle.
// Open: python3 -m http.server 8080 -d web
// then http://127.0.0.1:8080/sky/play.html?place=echoes&fresh=1
import { createKit } from '../kit.js';
import { turtle, lawn } from './turtle.js';
import { blocks, START, JETTY } from '../echo/dungeon/rooms.js';

export const WORLD = 1;
const WORD = ['Echokasteel', '回响城堡'];

export function makeCourse({ level = 2 } = {}) {
  const K = createKit({ seed: 3, level }), { C } = K;
  Object.assign(C, {
    seed: WORLD, open: true, live: ['./echo/dungeon/walk.js', 'createEchoes'],
    texts: { 'area.echoes': WORD },
    homes: [], finds: [], stones: [], perches: [], spots: [], wonders: [], trails: [],
    guards: [], cats: [], treasures: [],
  });
  turtle(C, { size: 0.6, yaw: Math.PI });
  K.land({ x: 0, y: 0, z: 0, blobs: lawn(0.6), hills: [], h: 8, ragged: 0, look: 'grass' });
  for (const b of blocks()) K.box(b.x, b.y, b.z, b.hx, b.hz, { h: b.h, look: 'none', wall: b.wall });
  C.start = { ...START }; C.jetty = { ...JETTY };
  C.areas = [{ key: 'echoes', x: 0, y: 0, z: 0, r: 40, mood: 'dusk' }];
  C.areaAt = () => C.areas[0];
  K.checkpoint({ x: START.x, y: START.y, z: START.z, hx: 3, hz: 3 });
  K.lantern(-4.2, 0, 16, { yaw: Math.PI, lit: true });
  K.lantern(4.2, 0, 16, { yaw: Math.PI, lit: true });
  K.seal({ finish: { x: 0, y: 1e9, z: -80 }, sea: () => -40, wide: 48, zones: [{ key: 'echoes', z1: 40, z0: -40, mood: 'dusk' }] });
  C.echoWalls = C.solids.filter(s => s.wall);
  return C;
}
