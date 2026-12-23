// Castle of Echoes, the small indoor plan. Metres: +x east, +z south, +y up.
// No clock and no Math.random: the same walls in the browser and in the tests.
// A door is a gap in one wall. Fights are not started by walking through it.

export const TH = 0.24, WH = 4.8, DOOR = 3.2, FLOOR = 0.15;
export const START = { x: 0, y: FLOOR, z: 10, yaw: Math.PI };
export const JETTY = { x: 0, y: FLOOR, z: 20, yaw: 0 };

// Rooms you can walk. The hall joins the entrance, both side rooms and the boss.
export const ROOMS = {
  gate: { x0: -6, x1: 6, z0: 8, z1: 18, name: ['Poort', '门厅'] },
  hall: { x0: -6, x1: 6, z0: -6, z1: 8, name: ['Gang', '回廊'] },
  west: { x0: -16, x1: -6, z0: -6, z1: 6, name: ['Inktkamer', '墨室'] },
  east: { x0: 6, x1: 16, z0: -6, z1: 6, name: ['Vonkelkamer', '火花室'] },
  throne: { x0: -6, x1: 6, z0: -18, z1: -6, name: ['Holle zaal', '空响厅'] },
};

// axis x: the wall stands on a line of constant x. at: that x or z. The gap is w metres.
export const DOORS = [
  { id: 'out', axis: 'z', at: 18, x: 0, w: DOOR },
  { id: 'gate', axis: 'z', at: 8, x: 0, w: DOOR },
  { id: 'west', axis: 'x', at: -6, z: 0, w: DOOR },
  { id: 'east', axis: 'x', at: 6, z: 0, w: DOOR },
  { id: 'throne', axis: 'z', at: -6, x: 0, w: DOOR },
];

// capturable stays false: this run is a fight, not a catch. max is only for this small castle.
export const FOES = [
  { id: 'ink', species: 'inkra', x: -11, y: FLOOR, z: 0, yaw: 0, level: 2, max: 72, gold: 8, room: 'west', name: ['Inktslang', '墨蛇'] },
  { id: 'spark', species: 'vonkel', x: 11, y: FLOOR, z: 0, yaw: Math.PI, level: 2, max: 64, gold: 8, room: 'east', name: ['Vonkel', '火花'] },
  { id: 'hollow', species: 'inkra', boss: 'holle', x: 0, y: FLOOR, z: -13, yaw: 0, level: 6, max: 240, gold: 24, room: 'throne', name: ['Holle gebieder', '空响君主'] },
];

const WALLS = [
  ['x', -6, 8, 18], ['x', 6, 8, 18], ['z', 18, -6, 6], ['z', 8, -6, 6],
  ['x', -6, -6, 8], ['x', 6, -6, 8], ['z', -6, -6, 6],
  ['x', -16, -6, 6], ['z', -6, -16, -6], ['z', 6, -16, -6],
  ['x', 16, -6, 6], ['z', -6, 6, 16], ['z', 6, 6, 16],
  ['x', -6, -18, -6], ['x', 6, -18, -6], ['z', -18, -6, 6],
];

function push(blocks, x0, x1, z0, z1, y, h, wall) {
  if (x1 - x0 < 0.05 || z1 - z0 < 0.05) return;
  blocks.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, y, h, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, wall });
}

function gaps(axis, at) {
  const out = [];
  for (const d of DOORS) if (d.axis === axis && Math.abs(d.at - at) < 0.2) {
    const c = axis === 'x' ? d.z : d.x;
    out.push([c - d.w / 2, c + d.w / 2]);
  }
  out.sort((a, b) => a[0] - b[0]);
  return out;
}

export function blocks() {
  const blocks = [];
  push(blocks, -16.3, 16.3, -18.3, 22.2, FLOOR, 0.65, false);
  for (const [axis, at, a, b] of WALLS) {
    const holes = gaps(axis, at);
    let u = Math.min(a, b), end = Math.max(a, b);
    const span = (u0, u1) => {
      if (axis === 'x') push(blocks, at - TH, at + TH, u0, u1, WH, WH, true);
      else push(blocks, u0, u1, at - TH, at + TH, WH, WH, true);
    };
    for (const [g0, g1] of holes) { span(u, g0); u = g1; }
    span(u, end);
  }
  return blocks;
}

export function foeById(id) { return FOES.find(f => f.id === id) || null; }
