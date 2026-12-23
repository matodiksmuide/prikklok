import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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

type Flyer = { y: number; vy: number; cam: number; stun: number; hold: boolean; next: number; bits: { x: number; y: number; kind: "ring" | "rock"; done: boolean }[] };

function flyer(h: number): Flyer {
  return { y: h * 0.45, vy: 0, cam: 0, stun: 0, hold: false, next: 180, bits: [] };
}

function stepGlide(rows: [Flyer, Flyer], w: number, h: number, dt: number, play: Play) {
  const span = w / 2;
  rows.forEach((row, index) => {
    const side = index as 0 | 1;
    if (!play.running()) return;
    row.cam += 160 * dt;
    if (row.stun > 0) row.stun -= dt;
    else if (row.hold) row.vy -= 980 * dt;
    else row.vy += 520 * dt;
    row.vy = Math.max(-280, Math.min(340, row.vy));
    row.y += row.vy * dt;
    row.y = Math.max(36, Math.min(h - 36, row.y));
    const px = row.cam + span * 0.22;
    while (row.next < row.cam + span + 80) {
      const kind = row.next % 460 < 200 ? "ring" : "rock";
      row.bits.push({ x: row.next, y: 50 + Math.random() * (h - 100), kind, done: false });
      row.next += 150;
    }
    for (const bit of row.bits) {
      if (bit.done || bit.x > px) continue;
      if (bit.kind === "ring") {
        bit.done = true;
        if (Math.abs(bit.y - row.y) < 30) {
          play.add(side, 1);
          sfx.catch();
        }
      } else if (Math.abs(bit.y - row.y) < 28 && bit.x > px - 36) {
        bit.done = true;
        row.stun = 0.55;
        play.add(side, -1);
        play.poke(0.35);
        sfx.bad();
      } else if (bit.x < px - 40) bit.done = true;
    }
    if (row.bits.length > 40) row.bits = row.bits.filter((bit) => bit.x > row.cam - 80);
  });
}

function paintGlide(ctx: CanvasRenderingContext2D, rows: [Flyer, Flyer], w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, C.sky);
  sky.addColorStop(1, C.night);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const span = w / 2;
  ctx.fillStyle = C.ink;
  ctx.fillRect(span - 1, 0, 2, h);
  rows.forEach((row, index) => {
    const ox = index * span;
    const px = ox + span * 0.22;
    for (const bit of row.bits) {
      const x = ox + (bit.x - row.cam);
      if (x < ox - 20 || x > ox + span + 20) continue;
      if (bit.kind === "ring") {
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, bit.y, 18, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.arc(x, bit.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = C.cinnabar;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, row.y - 16, 22, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = C.cream;
    ctx.beginPath();
    ctx.arc(px, row.y, 10, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function UmbrellaGlide({ api }: { api: Play }) {
  const play = usePlay(api);
  const rows = useRef<[Flyer, Flyer] | null>(null);
  const ref = useStage(true, (ctx, w, h, dt) => {
    if (!rows.current) rows.current = [flyer(h), flyer(h)];
    if (play.current.running()) stepGlide(rows.current, w, h, dt, play.current);
    paintGlide(ctx, rows.current, w, h);
  });
  function hold(event: ReactPointerEvent<HTMLCanvasElement>, down: boolean) {
    if (!rows.current) return;
    const p = pointerPos(event, event.currentTarget);
    const side: 0 | 1 = p.x < event.currentTarget.clientWidth / 2 ? 0 : 1;
    rows.current[side].hold = down;
  }
  return (
    <canvas
      ref={ref}
      className={face}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        hold(event, true);
      }}
      onPointerUp={(event) => hold(event, false)}
      onPointerCancel={(event) => hold(event, false)}
    />
  );
}

type Jumper = { x: number; y: number; vy: number; hold: -1 | 0 | 1; best: number; bucket: number };
type Cloud = { x: number; y: number; w: number };

function stepCloud(rows: [Jumper, Jumper], clouds: [Cloud[], Cloud[]], w: number, h: number, dt: number, play: Play) {
  const span = w / 2;
  rows.forEach((row, index) => {
    const side = index as 0 | 1;
    if (!play.running()) return;
    const list = clouds[side];
    const prev = row.y;
    if (row.hold < 0) row.x -= 190 * dt;
    if (row.hold > 0) row.x += 190 * dt;
    if (row.x < 16) row.x = span - 16;
    if (row.x > span - 16) row.x = 16;
    row.vy -= 900 * dt;
    row.y += row.vy * dt;
    if (row.vy < 0) {
      for (const cloud of list) {
        if (prev >= cloud.y && row.y <= cloud.y && Math.abs(row.x - cloud.x) < cloud.w / 2 + 8) {
          row.vy = 540;
          row.y = cloud.y;
          sfx.catch();
          break;
        }
      }
    }
    if (row.y > row.best) row.best = row.y;
    const bucket = Math.floor(row.best / 80);
    if (bucket > row.bucket) {
      play.add(side, bucket - row.bucket);
      row.bucket = bucket;
    }
    if (row.y < row.best - h * 0.85) {
      row.y = row.best - 30;
      row.vy = 420;
      sfx.bad();
      play.poke(0.3);
    }
    const top = list.length ? list[list.length - 1].y : 0;
    if (top < row.best + h) {
      list.push({
        x: 30 + Math.random() * (span - 60),
        y: top + 78 + Math.random() * 24,
        w: 64 + Math.random() * 30,
      });
    }
  });
}

function paintCloud(ctx: CanvasRenderingContext2D, rows: [Jumper, Jumper], clouds: [Cloud[], Cloud[]], w: number, h: number) {
  ctx.fillStyle = C.sky;
  ctx.fillRect(0, 0, w, h);
  const span = w / 2;
  ctx.fillStyle = C.night;
  ctx.fillRect(span - 1, 0, 2, h);
  rows.forEach((row, index) => {
    const ox = index * span;
    const focus = row.y;
    for (const cloud of clouds[index]) {
      const sy = h * 0.62 - (cloud.y - focus);
      if (sy < -30 || sy > h + 30) continue;
      ctx.fillStyle = C.cream;
      ctx.beginPath();
      ctx.ellipse(ox + cloud.x, sy, cloud.w / 2, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.arc(ox + row.x, h * 0.62, 12, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function CloudJump({ api }: { api: Play }) {
  const play = usePlay(api);
  const ready = useRef(false);
  const rows = useRef<[Jumper, Jumper]>([
    { x: 80, y: 40, vy: 200, hold: 0, best: 40, bucket: 0 },
    { x: 80, y: 40, vy: 200, hold: 0, best: 40, bucket: 0 },
  ]);
  const clouds = useRef<[Cloud[], Cloud[]]>([[], []]);
  const ref = useStage(true, (ctx, w, h, dt) => {
    if (!ready.current) {
      const span = w / 2;
      clouds.current = [[], []];
      for (const side of [0, 1] as const) {
        rows.current[side].x = span / 2;
        for (let i = 0; i < 8; i += 1) {
          clouds.current[side].push({ x: 28 + Math.random() * (span - 56), y: i * 90, w: 78 });
        }
      }
      ready.current = true;
    }
    if (play.current.running()) stepCloud(rows.current, clouds.current, w, h, dt, play.current);
    paintCloud(ctx, rows.current, clouds.current, w, h);
  });
  return (
    <canvas
      ref={ref}
      className={face}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        steer(event, rows.current, true);
      }}
      onPointerMove={(event) => {
        if (event.buttons === 0) return;
        steer(event, rows.current, true);
      }}
      onPointerUp={(event) => steer(event, rows.current, false)}
      onPointerCancel={(event) => steer(event, rows.current, false)}
    />
  );
}

function steer(event: ReactPointerEvent<HTMLCanvasElement>, rows: [Jumper, Jumper], down: boolean) {
  const p = pointerPos(event, event.currentTarget);
  const span = event.currentTarget.clientWidth / 2;
  const side: 0 | 1 = p.x < span ? 0 : 1;
  const local = p.x - side * span;
  rows[side].hold = !down ? 0 : local < span * 0.45 ? -1 : local > span * 0.55 ? 1 : 0;
}

type Fish = { x: number; y: number; vx: number; vy: number };
type Pad = { id: number; side: 0 | 1; dx: number; dy: number } | null;

export function KoiTag({ api }: { api: Play }) {
  const play = usePlay(api);
  const fish = useRef<[Fish, Fish]>([
    { x: 0, y: 0, vx: 0, vy: 0 },
    { x: 0, y: 0, vx: 0, vy: 0 },
  ]);
  const it = useRef<0 | 1>(0);
  const cool = useRef(0);
  const ready = useRef(false);
  const pads = useRef<[Pad, Pad]>([null, null]);
  const ref = useStage(true, (ctx, w, h, dt) => {
    if (!ready.current) {
      fish.current[0] = { x: w * 0.3, y: h * 0.35, vx: 0, vy: 0 };
      fish.current[1] = { x: w * 0.7, y: h * 0.35, vx: 0, vy: 0 };
      ready.current = true;
    }
    if (play.current.running()) {
      cool.current = Math.max(0, cool.current - dt);
      for (const side of [0, 1] as const) {
        const pad = pads.current[side];
        const body = fish.current[side];
        if (pad) {
          const len = Math.hypot(pad.dx, pad.dy) || 1;
          const scale = Math.min(1, len / 46);
          body.vx = (pad.dx / len) * 220 * scale;
          body.vy = (pad.dy / len) * 220 * scale;
        } else {
          body.vx *= 0.9;
          body.vy *= 0.9;
        }
        body.x = Math.max(28, Math.min(w - 28, body.x + body.vx * dt));
        body.y = Math.max(28, Math.min(h - 150, body.y + body.vy * dt));
      }
      const a = fish.current[0];
      const b = fish.current[1];
      if (cool.current <= 0 && Math.hypot(a.x - b.x, a.y - b.y) < 36) {
        it.current = it.current === 0 ? 1 : 0;
        cool.current = 0.7;
        sfx.perfect();
        play.current.poke(0.25);
      }
      const safe: 0 | 1 = it.current === 0 ? 1 : 0;
      play.current.add(safe, dt);
    }
    ctx.fillStyle = C.night;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.inkSoft;
    ctx.beginPath();
    ctx.ellipse(w / 2, (h - 120) / 2, w * 0.42, (h - 150) * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.moss;
    ctx.beginPath();
    ctx.ellipse(w * 0.32, h * 0.28, 28, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.62, h * 0.4, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    fish.current.forEach((body, index) => {
      ctx.fillStyle = index === 0 ? C.gold : C.cream;
      ctx.beginPath();
      ctx.ellipse(body.x, body.y, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      if (it.current === index) {
        ctx.strokeStyle = C.cinnabar;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });
    drawPad(ctx, 78, h - 78, pads.current[0]);
    drawPad(ctx, w - 78, h - 78, pads.current[1]);
    ctx.fillStyle = C.cream;
    ctx.font = "700 14px Nunito, sans-serif";
    ctx.fillText("Ribbon is it. Less time with it wins.", 16, 28);
  });

  function setPad(event: ReactPointerEvent<HTMLCanvasElement>, down: boolean) {
    const p = pointerPos(event, event.currentTarget);
    const h = event.currentTarget.clientHeight;
    const w = event.currentTarget.clientWidth;
    const centers = [
      { side: 0 as const, x: 78, y: h - 78 },
      { side: 1 as const, x: w - 78, y: h - 78 },
    ];
    if (!down) {
      pads.current = [null, null];
      for (const pad of pads.current) void pad;
      const existing = pads.current;
      void existing;
      clearPad(event.pointerId);
      return;
    }
    for (const center of centers) {
      if (Math.hypot(p.x - center.x, p.y - center.y) < 70) {
        remember(event.pointerId, center.side, p.x - center.x, p.y - center.y);
      }
    }
  }

  function remember(id: number, side: 0 | 1, dx: number, dy: number) {
    pads.current[side] = { id, side, dx, dy };
  }
  function clearPad(id: number) {
    for (const side of [0, 1] as const) {
      if (pads.current[side]?.id === id) pads.current[side] = null;
    }
  }

  return (
    <canvas
      ref={ref}
      className={face}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setPad(event, true);
      }}
      onPointerMove={(event) => {
        const p = pointerPos(event, event.currentTarget);
        for (const side of [0, 1] as const) {
          const pad = pads.current[side];
          if (!pad || pad.id !== event.pointerId) continue;
          const h = event.currentTarget.clientHeight;
          const w = event.currentTarget.clientWidth;
          const cx = side === 0 ? 78 : w - 78;
          pad.dx = p.x - cx;
          pad.dy = p.y - (h - 78);
        }
      }}
      onPointerUp={(event) => clearPad(event.pointerId)}
      onPointerCancel={(event) => clearPad(event.pointerId)}
    />
  );
}

function drawPad(ctx: CanvasRenderingContext2D, x: number, y: number, pad: Pad) {
  ctx.fillStyle = C.creamDeep;
  ctx.beginPath();
  ctx.arc(x, y, 54, 0, Math.PI * 2);
  ctx.fill();
  const dx = pad ? Math.max(-40, Math.min(40, pad.dx)) : 0;
  const dy = pad ? Math.max(-40, Math.min(40, pad.dy)) : 0;
  ctx.fillStyle = C.gold;
  ctx.beginPath();
  ctx.arc(x + dx, y + dy, 22, 0, Math.PI * 2);
  ctx.fill();
}

const SPOTS = ["Lantern", "Bush", "Rock", "Pavilion", "Well", "Cart"];

export function UmbrellaHide({ api }: { api: Play }) {
  const play = usePlay(api);
  const [hider, setHider] = useState<0 | 1>(0);
  const [phase, setPhase] = useState<"hide" | "seek">("hide");
  const [choice, setChoice] = useState(0);
  const [left, setLeft] = useState(4.5);
  const [gone, setGone] = useState<number[]>([]);
  const lock = useRef(false);
  const clock = useRef({ hider: 0 as 0 | 1, phase: "hide" as "hide" | "seek", choice: 0, left: 4.5 });

  useEffect(() => {
    clock.current = { hider, phase, choice, left };
  }, [hider, phase, choice, left]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!play.current.running() || lock.current) return;
      const row = clock.current;
      const next = row.left - 0.2;
      if (row.phase === "hide" && next <= 0) {
        setPhase("seek");
        setLeft(12);
        setGone([]);
        return;
      }
      if (row.phase === "seek" && next <= 0) {
        lock.current = true;
        play.current.add(row.hider, 4);
        sfx.perfect();
        const swap: 0 | 1 = row.hider === 0 ? 1 : 0;
        setHider(swap);
        setPhase("hide");
        setChoice(0);
        setLeft(4.5);
        setGone([]);
        lock.current = false;
        return;
      }
      setLeft(next);
    }, 200);
    return () => window.clearInterval(id);
  }, [play]);

  function pickHide(index: number) {
    if (phase !== "hide") return;
    setChoice(index);
  }

  function seek(index: number) {
    if (phase !== "seek" || gone.includes(index) || lock.current) return;
    if (index === choice) {
      const seeker: 0 | 1 = hider === 0 ? 1 : 0;
      play.current.add(seeker, 5);
      sfx.perfect();
      const swap: 0 | 1 = hider === 0 ? 1 : 0;
      setHider(swap);
      setPhase("hide");
      setChoice(0);
      setLeft(4.5);
      setGone([]);
      return;
    }
    sfx.bad();
    play.current.poke(0.2);
    setGone((prev) => [...prev, index]);
  }

  const seeker: 0 | 1 = hider === 0 ? 1 : 0;
  const names = ["You", "Friend"];
  return (
    <div className="flex h-full flex-col gap-3 bg-night p-4">
      <p className="font-display text-2xl">
        {phase === "hide" ? `${names[hider]} hides` : `${names[seeker]} seeks`}
      </p>
      <p className="text-sm text-cream/70">{phase === "hide" ? "Pick a spot. The other player looks away." : "Tap the hiding place."} {Math.ceil(left)}s</p>
      <div className="grid flex-1 grid-cols-2 gap-2">
        {SPOTS.map((spot, index) => (
          <button
            key={spot}
            type="button"
            disabled={phase === "seek" && gone.includes(index)}
            onClick={() => (phase === "hide" ? pickHide(index) : seek(index))}
            className={`min-h-14 rounded-2xl text-base font-extrabold ${
              phase === "hide" && choice === index ? "bg-gold text-ink" : "bg-cream text-ink"
            } disabled:opacity-40`}
          >
            {spot}
          </button>
        ))}
      </div>
    </div>
  );
}
