import { useEffect, useRef, useState } from "react";
import type { Play } from "@/game/play";
import { C } from "@/game/palette";
import { sfx } from "@/game/sound";
import { pointerPos, useStage } from "@/game/stage";

const face = "absolute inset-0 h-full w-full touch-none";

function usePlay(api: Play) {
  const ref = useRef(api);
  ref.current = api;
  return ref;
}

type Drop = {
  x: number;
  y: number;
  vy: number;
  kind: "lantern" | "bun" | "ink";
  side: 0 | 1;
  live: boolean;
};

type CatchSim = {
  drops: Drop[];
  next: [number, number];
  combo: [number, number];
  seen: [number, number];
  taps: { x: number; y: number }[];
  t: number;
};

function blankCatch(): CatchSim {
  return {
    drops: [],
    next: [0.25, 0.45],
    combo: [0, 0],
    seen: [-9, -9],
    taps: [],
    t: 0,
  };
}

function stepCatch(s: CatchSim, w: number, h: number, dt: number, play: Play) {
  s.t += dt;
  const half = w / 2;
  for (const side of [0, 1] as const) {
    s.next[side] -= dt;
    if (s.next[side] > 0) continue;
    s.next[side] = Math.max(0.28, 0.64 - s.t / 100);
    const roll = Math.random();
    const kind = roll < 0.16 ? "ink" : roll < 0.3 ? "bun" : "lantern";
    s.drops.push({
      x: side * half + 28 + Math.random() * Math.max(20, half - 56),
      y: -20,
      vy: 155 + s.t * 3,
      kind,
      side,
      live: true,
    });
  }
  for (const tap of s.taps) {
    const side: 0 | 1 = tap.x < half ? 0 : 1;
    let best: Drop | null = null;
    let bestD = 44;
    for (const drop of s.drops) {
      if (!drop.live || drop.side !== side) continue;
      const dist = Math.hypot(drop.x - tap.x, drop.y - tap.y);
      if (dist < bestD) {
        best = drop;
        bestD = dist;
      }
    }
    if (!best) continue;
    best.live = false;
    if (best.kind === "ink") {
      s.combo[side] = 0;
      play.add(side, -1);
      play.poke(0.28);
      sfx.bad();
      continue;
    }
    if (s.t - s.seen[side] < 0.9) s.combo[side] = Math.min(4, s.combo[side] + 1);
    else s.combo[side] = 0;
    s.seen[side] = s.t;
    play.add(side, (best.kind === "bun" ? 3 : 1) + s.combo[side]);
    if (s.combo[side] > 0) sfx.perfect();
    else sfx.catch();
  }
  s.taps = [];
  for (const drop of s.drops) {
    if (!drop.live) continue;
    drop.y += drop.vy * dt;
    if (drop.y > h + 24) drop.live = false;
  }
  if (s.drops.length > 70) s.drops = s.drops.filter((drop) => drop.live);
}

function paintCatch(ctx: CanvasRenderingContext2D, s: CatchSim, w: number, h: number) {
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.inkSoft;
  ctx.fillRect(w / 2 - 1, 0, 2, h);
  ctx.fillStyle = C.cream;
  ctx.font = "700 14px Nunito, sans-serif";
  ctx.fillText("You", 16, 28);
  ctx.fillText("Friend", w / 2 + 16, 28);
  for (const drop of s.drops) {
    if (!drop.live) continue;
    if (drop.kind === "ink") {
      ctx.fillStyle = "#241820";
      ctx.beginPath();
      ctx.ellipse(drop.x, drop.y, 16, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    if (drop.kind === "bun") {
      ctx.fillStyle = C.cream;
      ctx.beginPath();
      ctx.ellipse(drop.x, drop.y, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.goldDeep;
      ctx.fillRect(drop.x - 6, drop.y - 2, 12, 3);
      continue;
    }
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.paper;
    ctx.beginPath();
    ctx.arc(drop.x - 4, drop.y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.goldDeep;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(drop.x, drop.y + 14);
    ctx.lineTo(drop.x, drop.y + 26);
    ctx.stroke();
  }
}

export function LanternCatch({ api }: { api: Play }) {
  const play = usePlay(api);
  const sim = useRef(blankCatch());
  const ref = useStage(true, (ctx, w, h, dt) => {
    if (play.current.running()) stepCatch(sim.current, w, h, dt, play.current);
    paintCatch(ctx, sim.current, w, h);
  });
  return (
    <canvas
      ref={ref}
      className={face}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        sim.current.taps.push(pointerPos(event, event.currentTarget));
      }}
    />
  );
}

const DISHES = ["Fish", "Bun", "Leaf", "Tea"] as const;

export function FeedingFrenzy({ api }: { api: Play }) {
  const play = usePlay(api);
  const [want, setWant] = useState<[number, number]>([0, 2]);
  const [combo, setCombo] = useState<[number, number]>([0, 0]);
  const wantRef = useRef(want);
  const comboRef = useRef(combo);
  wantRef.current = want;
  comboRef.current = combo;
  const timers = useRef<[number, number]>([1.7, 1.7]);
  const bars = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([null, null]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (play.current.running()) {
        for (const side of [0, 1] as const) {
          timers.current[side] -= dt;
          const bar = bars.current[side];
          if (bar) bar.style.width = `${Math.max(0, (timers.current[side] / 1.7) * 100)}%`;
          if (timers.current[side] > 0) continue;
          timers.current[side] = 1.7;
          sfx.bad();
          play.current.poke(0.22);
          setCombo((prev) => {
            const next: [number, number] = [prev[0], prev[1]];
            next[side] = 0;
            return next;
          });
          setWant((prev) => {
            const next: [number, number] = [prev[0], prev[1]];
            next[side] = (prev[side] + 1 + Math.floor(Math.random() * 3)) % 4;
            return next;
          });
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [play]);

  function serve(side: 0 | 1, dish: number) {
    if (!play.current.running()) return;
    if (dish === wantRef.current[side]) {
      play.current.add(side, 1 + comboRef.current[side]);
      sfx.perfect();
      setCombo((prev) => {
        const next: [number, number] = [prev[0], prev[1]];
        next[side] = Math.min(4, prev[side] + 1);
        return next;
      });
    } else {
      sfx.bad();
      play.current.poke();
      setCombo((prev) => {
        const next: [number, number] = [prev[0], prev[1]];
        next[side] = 0;
        return next;
      });
    }
    timers.current[side] = 1.7;
    setWant((prev) => {
      const next: [number, number] = [prev[0], prev[1]];
      next[side] = (dish + 1 + Math.floor(Math.random() * 3)) % 4;
      return next;
    });
  }

  return (
    <div className="grid h-full grid-cols-2 gap-2 bg-night p-2">
      {([0, 1] as const).map((side) => (
        <section key={side} className="flex min-h-0 flex-col gap-2 rounded-card bg-ink-soft p-3">
          <p className="text-xs font-extrabold text-gold">{side === 0 ? "You" : "Friend"}</p>
          <p className="font-display text-2xl">{DISHES[want[side]]}</p>
          <div className="h-2 overflow-hidden rounded-full bg-night">
            <div ref={(node) => { bars.current[side] = node; }} className="h-full w-full bg-gold" />
          </div>
          <div className="mt-auto grid grid-cols-2 gap-2">
            {DISHES.map((dish, index) => (
              <button
                key={dish}
                type="button"
                onPointerDown={() => serve(side, index)}
                className="min-h-12 rounded-2xl bg-cream text-sm font-extrabold text-ink"
              >
                {dish}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

type Block = { x: number; y: number; w: number };
type Tower = {
  blocks: Block[];
  mover: { x: number; w: number; dir: number; y: number };
  speed: number;
  drop: boolean;
};

function freshTower(span: number): Tower {
  const width = Math.max(36, span * 0.62);
  return {
    blocks: [{ x: (span - width) / 2, y: 0, w: width }],
    mover: { x: 8, w: width, dir: 1, y: 28 },
    speed: 150,
    drop: false,
  };
}

function stepStack(towers: [Tower, Tower], w: number, h: number, dt: number, play: Play) {
  const span = w / 2;
  towers.forEach((tower, index) => {
    const side = index as 0 | 1;
    if (tower.drop && play.running()) {
      tower.drop = false;
      const prev = tower.blocks[tower.blocks.length - 1];
      const left = Math.max(tower.mover.x, prev.x);
      const right = Math.min(tower.mover.x + tower.mover.w, prev.x + prev.w);
      const overlap = right - left;
      if (overlap <= 2) {
        sfx.bad();
        play.poke();
        const reset = freshTower(span);
        tower.blocks = reset.blocks;
        tower.mover = reset.mover;
        tower.speed = reset.speed;
      } else {
        const perfect = Math.abs(tower.mover.x - prev.x) < 6;
        const width = perfect ? prev.w : overlap;
        const x = perfect ? prev.x : left;
        tower.blocks.push({ x, y: tower.mover.y, w: width });
        play.add(side, perfect ? 2 : 1);
        if (perfect) sfx.perfect();
        else sfx.catch();
        tower.speed = Math.min(460, tower.speed + 16);
        tower.mover = { x: 6, w: width, dir: side === 0 ? 1 : -1, y: tower.mover.y + 28 };
      }
    }
    tower.mover.x += tower.mover.dir * tower.speed * dt;
    if (tower.mover.x < 4) {
      tower.mover.x = 4;
      tower.mover.dir = 1;
    }
    if (tower.mover.x + tower.mover.w > span - 4) {
      tower.mover.x = Math.max(4, span - 4 - tower.mover.w);
      tower.mover.dir = -1;
    }
  });
  void h;
}

function paintStack(ctx: CanvasRenderingContext2D, towers: [Tower, Tower], w: number, h: number) {
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, w, h);
  const span = w / 2;
  ctx.fillStyle = C.inkSoft;
  ctx.fillRect(span - 1, 0, 2, h);
  towers.forEach((tower, index) => {
    const top = Math.max(tower.mover.y, tower.blocks[tower.blocks.length - 1]?.y ?? 0);
    const cam = Math.max(0, top - h * 0.62);
    const ox = index * span;
    const sy = (y: number) => h - 20 - (y - cam);
    tower.blocks.forEach((block, i) => {
      ctx.fillStyle = i % 2 === 0 ? C.goldDeep : C.cinnabar;
      ctx.fillRect(ox + block.x, sy(block.y) - 22, block.w, 22);
    });
    ctx.fillStyle = C.gold;
    ctx.fillRect(ox + tower.mover.x, sy(tower.mover.y) - 22, tower.mover.w, 22);
  });
  ctx.fillStyle = C.cream;
  ctx.font = "700 14px Nunito, sans-serif";
  ctx.fillText("You", 16, 28);
  ctx.fillText("Friend", span + 16, 28);
}

export function StoneStack({ api }: { api: Play }) {
  const play = usePlay(api);
  const towers = useRef<[Tower, Tower]>([freshTower(180), freshTower(180)]);
  const sized = useRef(false);
  const ref = useStage(true, (ctx, w, h, dt) => {
    if (!sized.current && w > 20) {
      const span = w / 2;
      towers.current = [freshTower(span), freshTower(span)];
      sized.current = true;
    }
    if (play.current.running()) stepStack(towers.current, w, h, dt, play.current);
    paintStack(ctx, towers.current, w, h);
  });
  return (
    <canvas
      ref={ref}
      className={face}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        const p = pointerPos(event, event.currentTarget);
        const side: 0 | 1 = p.x < event.currentTarget.clientWidth / 2 ? 0 : 1;
        towers.current[side].drop = true;
      }}
    />
  );
}

type Cup = { fill: number; target: number; hold: boolean; wait: number; locked: boolean };

function cup(): Cup {
  return { fill: 0, target: 0.5 + Math.random() * 0.26, hold: false, wait: 0, locked: false };
}

function stepPour(cups: [Cup, Cup], dt: number, play: Play) {
  cups.forEach((item, index) => {
    const side = index as 0 | 1;
    if (item.locked) {
      item.wait -= dt;
      if (item.wait <= 0) {
        cups[index] = cup();
      }
      return;
    }
    if (!item.hold || !play.running()) return;
    item.fill = Math.min(1.15, item.fill + 0.42 * dt);
    if (item.fill < 1.08) return;
    item.locked = true;
    item.hold = false;
    item.wait = 0.45;
    play.poke(0.2);
    sfx.bad();
  });
}

function releasePour(item: Cup, side: 0 | 1, play: Play) {
  if (item.locked || !item.hold) return;
  item.hold = false;
  item.locked = true;
  item.wait = 0.5;
  const dist = Math.abs(item.fill - item.target);
  const points = Math.max(0, Math.round((1 - dist / 0.22) * 5));
  play.add(side, points);
  if (dist < 0.035) sfx.perfect();
  else if (points > 0) sfx.catch();
  else sfx.bad();
}

function paintPour(ctx: CanvasRenderingContext2D, cups: [Cup, Cup], w: number, h: number) {
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, w, h);
  const span = w / 2;
  ctx.fillStyle = C.inkSoft;
  ctx.fillRect(span - 1, 0, 2, h);
  cups.forEach((item, index) => {
    const ox = index * span + span / 2;
    const top = h * 0.22;
    const cupH = h * 0.5;
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 4;
    ctx.strokeRect(ox - 46, top, 92, cupH);
    const band = top + cupH * (1 - item.target);
    ctx.fillStyle = C.gold;
    ctx.fillRect(ox - 46, band - 8, 92, 16);
    const liquid = Math.min(1, item.fill) * cupH;
    ctx.fillStyle = C.cinnabar;
    ctx.fillRect(ox - 42, top + cupH - liquid, 84, liquid);
  });
  ctx.fillStyle = C.cream;
  ctx.font = "700 14px Nunito, sans-serif";
  ctx.fillText("Hold to pour", 16, 28);
  ctx.fillText("Hold to pour", span + 16, 28);
}

export function PerfectTea({ api }: { api: Play }) {
  const play = usePlay(api);
  const cups = useRef<[Cup, Cup]>([cup(), cup()]);
  const ref = useStage(true, (ctx, w, h, dt) => {
    if (play.current.running()) stepPour(cups.current, dt, play.current);
    paintPour(ctx, cups.current, w, h);
  });
  return (
    <canvas
      ref={ref}
      className={face}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        const p = pointerPos(event, event.currentTarget);
        const side: 0 | 1 = p.x < event.currentTarget.clientWidth / 2 ? 0 : 1;
        const item = cups.current[side];
        if (!item.locked) item.hold = true;
      }}
      onPointerUp={(event) => {
        const p = pointerPos(event, event.currentTarget);
        const side: 0 | 1 = p.x < event.currentTarget.clientWidth / 2 ? 0 : 1;
        releasePour(cups.current[side], side, play.current);
      }}
      onPointerCancel={(event) => {
        const p = pointerPos(event, event.currentTarget);
        const side: 0 | 1 = p.x < event.currentTarget.clientWidth / 2 ? 0 : 1;
        releasePour(cups.current[side], side, play.current);
      }}
    />
  );
}

type Note = { t: number; hit: boolean; missed: boolean };

function makeNotes() {
  const beat = 60 / 108;
  const notes: Note[] = [];
  for (let i = 0; i < 52; i += 1) {
    if (i % 4 === 3) continue;
    notes.push({ t: 1.15 + i * beat, hit: false, missed: false });
  }
  return notes;
}

type DrumSim = { notes: [Note[], Note[]]; t: number; press: [boolean, boolean] };

function stepDrum(s: DrumSim, dt: number, play: Play) {
  if (!play.running()) return;
  s.t += dt;
  s.notes.forEach((notes, index) => {
    for (const note of notes) {
      if (note.hit || note.missed) continue;
      if (s.t <= note.t + 0.14) continue;
      note.missed = true;
      sfx.bad();
      play.poke(0.12);
      void index;
    }
  });
}

function tapDrum(s: DrumSim, side: 0 | 1, play: Play) {
  if (!play.running()) return;
  let best: Note | null = null;
  let bestGap = 0.14;
  for (const note of s.notes[side]) {
    if (note.hit || note.missed) continue;
    const gap = Math.abs(note.t - s.t);
    if (gap < bestGap) {
      best = note;
      bestGap = gap;
    }
  }
  if (!best) return;
  best.hit = true;
  if (bestGap < 0.07) {
    play.add(side, 2);
    sfx.perfect();
  } else {
    play.add(side, 1);
    sfx.catch();
  }
}

function paintDrum(ctx: CanvasRenderingContext2D, s: DrumSim, w: number, h: number) {
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, w, h);
  const span = w / 2;
  const line = h * 0.72;
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16, line);
  ctx.lineTo(w - 16, line);
  ctx.stroke();
  s.notes.forEach((notes, index) => {
    for (const note of notes) {
      if (note.hit || note.missed) continue;
      const y = line - (note.t - s.t) * (240 / 1.1);
      if (y < -20 || y > h + 20) continue;
      ctx.fillStyle = index === 0 ? C.gold : C.cinnabar;
      ctx.beginPath();
      ctx.arc(index * span + span / 2, y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = s.press[index] ? C.gold : C.creamDeep;
    ctx.beginPath();
    ctx.arc(index * span + span / 2, h - 54, s.press[index] ? 34 : 40, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = C.ink;
  ctx.font = "800 14px Nunito, sans-serif";
  ctx.fillText("You", span / 2 - 14, h - 48);
  ctx.fillText("Friend", span + span / 2 - 24, h - 48);
}

export function DrumRhythm({ api }: { api: Play }) {
  const play = usePlay(api);
  const sim = useRef<DrumSim>({ notes: [makeNotes(), makeNotes()], t: 0, press: [false, false] });
  const ref = useStage(true, (ctx, w, h, dt) => {
    stepDrum(sim.current, dt, play.current);
    paintDrum(ctx, sim.current, w, h);
  });
  return (
    <canvas
      ref={ref}
      className={face}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        const p = pointerPos(event, event.currentTarget);
        const side: 0 | 1 = p.x < event.currentTarget.clientWidth / 2 ? 0 : 1;
        sim.current.press[side] = true;
        tapDrum(sim.current, side, play.current);
      }}
      onPointerUp={(event) => {
        const p = pointerPos(event, event.currentTarget);
        const side: 0 | 1 = p.x < event.currentTarget.clientWidth / 2 ? 0 : 1;
        sim.current.press[side] = false;
      }}
    />
  );
}

const FOLDS = ["Up", "Right", "Down", "Left"] as const;

type FoldSide = { seq: number[]; phase: "show" | "input"; cursor: number; until: number };

function foldSide(): FoldSide {
  return { seq: [Math.floor(Math.random() * 4)], phase: "show", cursor: 0, until: performance.now() + 500 };
}

export function PaperFold({ api }: { api: Play }) {
  const play = usePlay(api);
  const sim = useRef<[FoldSide, FoldSide]>([foldSide(), foldSide()]);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    let frame = 0;
    const loop = () => {
      let dirty = false;
      if (play.current.running()) {
        const now = performance.now();
        for (const side of sim.current) {
          if (side.phase !== "show" || now < side.until) continue;
          if (side.cursor < side.seq.length - 1) {
            side.cursor += 1;
            side.until = now + 420;
          } else {
            side.phase = "input";
            side.cursor = 0;
          }
          dirty = true;
        }
      }
      if (dirty) setRev((n) => n + 1);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [play]);

  function press(side: 0 | 1, dir: number) {
    const row = sim.current[side];
    if (!play.current.running() || row.phase !== "input") return;
    if (dir === row.seq[row.cursor]) {
      row.cursor += 1;
      if (row.cursor >= row.seq.length) {
        play.current.add(side, row.seq.length);
        sfx.perfect();
        row.seq.push(Math.floor(Math.random() * 4));
        row.phase = "show";
        row.cursor = 0;
        row.until = performance.now() + 420;
      } else sfx.catch();
    } else {
      sfx.bad();
      play.current.poke();
      row.phase = "show";
      row.cursor = 0;
      row.until = performance.now() + 420;
    }
    setRev((n) => n + 1);
  }

  void rev;
  return (
    <div className="grid h-full grid-cols-2 gap-2 bg-night p-2">
      {([0, 1] as const).map((side) => {
        const row = sim.current[side];
        const showing = row.phase === "show" ? FOLDS[row.seq[row.cursor] ?? 0] : "Your turn";
        return (
          <section key={side} className="flex min-h-0 flex-col gap-2 rounded-card bg-ink-soft p-3">
            <p className="text-xs font-extrabold text-gold">{side === 0 ? "You" : "Friend"}</p>
            <p className="font-display text-3xl">{showing}</p>
            <p className="text-sm text-cream/70">{row.seq.length} folds</p>
            <div className="mt-auto grid grid-cols-2 gap-2">
              {FOLDS.map((label, dir) => (
                <button
                  key={label}
                  type="button"
                  onPointerDown={() => press(side, dir)}
                  className="min-h-12 rounded-2xl bg-cream text-sm font-extrabold text-ink"
                >
                  {label}
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
