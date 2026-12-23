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

function useOnce() {
  const done = useRef(false);
  const run = useRef<(fn: () => void) => void>(() => {});
  run.current = (fn) => {
    if (done.current) return;
    done.current = true;
    fn();
  };
  const stable = useRef((fn: () => void) => run.current(fn));
  return stable.current;
}

type Orb = { x: number; y: number; vx: number; kind: "ink" | "lantern" };

export function InkDragon({ api }: { api: Play }) {
  const play = usePlay(api);
  const once = useOnce();
  const sim = useRef({
    y: 200,
    orbs: [] as Orb[],
    inkIn: 0.4,
    lampIn: 2.2,
    hits: 0,
    seals: 0,
    aim: 200,
  });
  const ref = useStage(true, (ctx, w, h, dt) => {
    const s = sim.current;
    if (play.current.running()) {
      s.y += (s.aim - s.y) * Math.min(1, dt * 10);
      s.inkIn -= dt;
      s.lampIn -= dt;
      if (s.inkIn <= 0) {
        s.inkIn = 0.7;
        s.orbs.push({ x: w + 10, y: 40 + Math.random() * (h - 80), vx: 180 + Math.random() * 100, kind: "ink" });
      }
      if (s.lampIn <= 0) {
        s.lampIn = 4.5;
        s.orbs.push({ x: w + 10, y: 50 + Math.random() * (h - 100), vx: 120, kind: "lantern" });
      }
      const px = w * 0.18;
      s.orbs = s.orbs.filter((orb) => {
        orb.x -= orb.vx * dt;
        const hit = Math.abs(orb.y - s.y) < 48 && orb.x < px + 28 && orb.x > px - 10;
        if (hit && orb.kind === "ink") {
          sfx.catch();
          play.current.add(0, 1);
          return false;
        }
        if (hit && orb.kind === "lantern") {
          s.seals += 1;
          sfx.perfect();
          play.current.add(0, 3);
          if (s.seals >= 3) once(() => play.current.win("Three seals close the dragon."));
          return false;
        }
        if (orb.x < -20) {
          if (orb.kind === "ink") {
            s.hits += 1;
            sfx.bad();
            play.current.poke(0.4);
            if (s.hits >= 5) once(() => play.current.fail("The ink flood takes the path."));
          }
          return false;
        }
        return true;
      });
    }
    ctx.fillStyle = C.night;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.inkSoft;
    ctx.beginPath();
    ctx.ellipse(w - 70, h / 2, 80, 120, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.cinnabar;
    ctx.beginPath();
    ctx.arc(w - 96, h / 2 - 20, 8, 0, Math.PI * 2);
    ctx.fill();
    for (const orb of s.orbs) {
      ctx.fillStyle = orb.kind === "ink" ? "#140e18" : C.gold;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.kind === "ink" ? 14 : 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.18, s.y - 8, 36, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = C.gold;
    for (let i = 0; i < 3; i += 1) {
      ctx.globalAlpha = i < s.seals ? 1 : 0.25;
      ctx.beginPath();
      ctx.arc(24 + i * 28, 28, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.cream;
    ctx.font = "700 14px Nunito, sans-serif";
    ctx.fillText(`Hits ${s.hits}/5`, 24, 56);
  });
  return (
    <canvas
      ref={ref}
      className={face}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        sim.current.aim = pointerPos(event, event.currentTarget).y;
      }}
      onPointerMove={(event) => {
        if (event.buttons === 0) return;
        sim.current.aim = pointerPos(event, event.currentTarget).y;
      }}
    />
  );
}

const FOODS = ["Fish", "Bun", "Tea", "Peach"];

export function HungryGhost({ api }: { api: Play }) {
  const play = usePlay(api);
  const once = useOnce();
  const [round, setRound] = useState(0);
  const [seq, setSeq] = useState<number[]>(() => [0, 1, 2]);
  const [phase, setPhase] = useState<"show" | "play">("show");
  const [shown, setShown] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [blocked, setBlocked] = useState(0);
  const seqRef = useRef(seq);
  const cursorRef = useRef(0);
  seqRef.current = seq;
  cursorRef.current = cursor;

  useEffect(() => {
    if (phase !== "show") return;
    const id = window.setInterval(() => {
      setShown((n) => {
        if (n + 1 >= seqRef.current.length) {
          window.clearInterval(id);
          setPhase("play");
          setCursor(0);
          cursorRef.current = 0;
          return n;
        }
        return n + 1;
      });
    }, 550);
    return () => window.clearInterval(id);
  }, [phase, round]);

  useEffect(() => {
    if (phase !== "play") return;
    const id = window.setInterval(() => setBlocked((n) => (n + 1) % 4), 550);
    return () => window.clearInterval(id);
  }, [phase, round]);

  function press(index: number) {
    if (phase !== "play" || !play.current.running()) return;
    if (index === blocked || index !== seqRef.current[cursorRef.current]) {
      sfx.bad();
      play.current.poke();
      cursorRef.current = 0;
      setCursor(0);
      return;
    }
    const next = cursorRef.current + 1;
    sfx.catch();
    if (next < seqRef.current.length) {
      cursorRef.current = next;
      setCursor(next);
      return;
    }
    play.current.add(0, seqRef.current.length);
    sfx.perfect();
    if (round >= 2) {
      once(() => play.current.win("The ghost is full, and a little embarrassed."));
      return;
    }
    const length = 3 + round + 1;
    const fresh = Array.from({ length }, () => Math.floor(Math.random() * 4));
    setRound((n) => n + 1);
    setSeq(fresh);
    seqRef.current = fresh;
    setShown(0);
    setCursor(0);
    cursorRef.current = 0;
    setPhase("show");
  }

  return (
    <div className="flex h-full flex-col gap-4 bg-night p-4">
      <p className="font-display text-3xl">Hungry Ghost</p>
      <p className="text-cream/75">{phase === "show" ? "Watch the offering." : "Tap it back, but not under a hand."}</p>
      <div className="flex min-h-12 gap-2">
        {phase === "show"
          ? seq.slice(0, shown + 1).map((item, index) => (
              <span key={`${round}-${index}`} className="rounded-full bg-gold px-4 py-2 font-extrabold text-ink">
                {FOODS[item]}
              </span>
            ))
          : <span className="text-cream/70">Hands are hunting. Step {cursor + 1}.</span>}
      </div>
      <div className="mt-auto grid grid-cols-2 gap-3">
        {FOODS.map((food, index) => (
          <button
            key={food}
            type="button"
            onClick={() => press(index)}
            className={`min-h-16 rounded-2xl text-lg font-extrabold ${index === blocked && phase === "play" ? "bg-cinnabar text-cream" : "bg-cream text-ink"}`}
          >
            {food}
          </button>
        ))}
      </div>
    </div>
  );
}

export function StormTurtle({ api }: { api: Play }) {
  const play = usePlay(api);
  const once = useOnce();
  const [stand, setStand] = useState(1);
  const [mark, setMark] = useState(0);
  const [orbs, setOrbs] = useState(0);
  const soothe = useRef(0);
  const bar = useRef<HTMLDivElement>(null);
  const standRef = useRef(1);
  const markRef = useRef(0);
  standRef.current = stand;
  markRef.current = mark;

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = [0, 1, 2].filter((n) => n !== standRef.current)[Math.floor(Math.random() * 2)] ?? 0;
      markRef.current = next;
      setMark(next);
      if (next === standRef.current) soothe.current = 0;
    }, 1300);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (play.current.running() && standRef.current !== markRef.current) {
        soothe.current = Math.min(1, soothe.current + dt / 1.6);
        if (soothe.current >= 1) {
          soothe.current = 0;
          sfx.perfect();
          play.current.add(0, 3);
          setOrbs((n) => {
            const next = n + 1;
            if (next >= 3) once(() => play.current.win("The storm sleeps. The turtle hums."));
            return next;
          });
        }
      } else soothe.current = 0;
      if (bar.current) bar.current.style.width = `${soothe.current * 100}%`;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [once, play]);

  function step(index: number) {
    if (index === mark) {
      sfx.bad();
      play.current.poke();
      soothe.current = 0;
      return;
    }
    sfx.catch();
    setStand(index);
    standRef.current = index;
  }

  const names = ["Left", "Mid", "Right"];
  return (
    <div className="flex h-full flex-col gap-4 bg-night p-4">
      <p className="font-display text-3xl">Storm Turtle</p>
      <p className="text-cream/75">Orbs soothed {orbs}/3. Step off a plate when it flashes.</p>
      <div className="h-3 overflow-hidden rounded-full bg-ink-soft">
        <div ref={bar} className="h-full w-0 bg-gold" />
      </div>
      <div className="grid flex-1 grid-cols-3 gap-2">
        {names.map((name, index) => (
          <button
            key={name}
            type="button"
            onClick={() => step(index)}
            className={`min-h-24 rounded-card text-lg font-extrabold ${
              index === mark ? "bg-cinnabar text-cream" : index === stand ? "bg-gold text-ink" : "bg-cream text-ink"
            }`}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PaperLion({ api }: { api: Play }) {
  const play = usePlay(api);
  const once = useOnce();
  const [mode, setMode] = useState<"show" | "play" | "pour">("show");
  const [step, setStep] = useState(0);
  const [phrase, setPhrase] = useState(0);
  const [fire, setFire] = useState(1);
  const fireRef = useRef(1);
  const fireBar = useRef<HTMLDivElement>(null);
  const flareLabel = useRef<HTMLParagraphElement>(null);
  const pattern = useRef<number[]>([0, 1, 2, 1]);
  const modeRef = useRef(mode);
  const stepRef = useRef(0);
  const pour = useRef(false);
  const flare = useRef(false);
  const flareIn = useRef(2.2);
  modeRef.current = mode;
  stepRef.current = step;

  useEffect(() => {
    if (mode === "pour") return;
    const id = window.setInterval(() => {
      setStep((n) => {
        const next = n + 1;
        if (next < 4) return next;
        if (modeRef.current === "show") {
          modeRef.current = "play";
          setMode("play");
          return 0;
        }
        return n;
      });
    }, 480);
    return () => window.clearInterval(id);
  }, [mode, phrase]);

  useEffect(() => {
    if (mode !== "pour") return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (play.current.running()) {
        flareIn.current -= dt;
        if (flareIn.current <= 0) {
          flare.current = !flare.current;
          flareIn.current = flare.current ? 0.55 : 2.2;
        }
        if (pour.current) {
          if (flare.current) {
            fireRef.current = Math.min(1, fireRef.current + dt);
            play.current.poke(0.04);
          } else {
            fireRef.current = Math.max(0, fireRef.current - 0.22 * dt);
            if (fireRef.current <= 0) once(() => play.current.win("The lion folds back into paper."));
          }
        }
        if (fireBar.current) fireBar.current.style.width = `${fireRef.current * 100}%`;
        if (flareLabel.current) flareLabel.current.textContent = flare.current ? "Flare — let go" : "Safe to pour";
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [mode, once, play]);

  function hit(index: number) {
    if (mode !== "play" || !play.current.running()) return;
    if (index !== pattern.current[stepRef.current]) {
      sfx.bad();
      play.current.poke();
      setMode("show");
      modeRef.current = "show";
      setStep(0);
      return;
    }
    sfx.catch();
    if (stepRef.current < 3) return;
    const nextPhrase = phrase + 1;
    sfx.perfect();
    play.current.add(0, 2);
    if (nextPhrase >= 3) {
      setMode("pour");
      modeRef.current = "pour";
      return;
    }
    pattern.current = [0, 1, 2, 3].map(() => Math.floor(Math.random() * 4));
    setPhrase(nextPhrase);
    setMode("show");
    modeRef.current = "show";
    setStep(0);
  }

  if (mode === "pour") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-night p-6 text-center">
        <p className="font-display text-3xl">Douse the lion</p>
        <p className="text-cream/75">Hold pour. Let go when the mane flares.</p>
        <div className="h-4 w-full max-w-xs overflow-hidden rounded-full bg-ink-soft">
          <div ref={fireBar} className="h-full bg-cinnabar" style={{ width: `${fire * 100}%` }} />
        </div>
        <p ref={flareLabel} className="font-extrabold text-gold">Safe to pour</p>
        <button
          type="button"
          onPointerDown={() => { pour.current = true; }}
          onPointerUp={() => { pour.current = false; }}
          onPointerLeave={() => { pour.current = false; }}
          className="min-h-16 w-full max-w-xs rounded-full bg-gold text-xl font-extrabold text-ink"
        >
          Pour
        </button>
      </div>
    );
  }

  const pads = ["North", "East", "South", "West"];
  return (
    <div className="flex h-full flex-col gap-3 bg-night p-4">
      <p className="font-display text-3xl">Paper Fire Lion</p>
      <p className="text-cream/75">{mode === "show" ? "Watch the drums." : "Tap the lit drum."} Phrase {phrase + 1}/3</p>
      <div className="grid flex-1 grid-cols-2 gap-2">
        {pads.map((pad, index) => (
          <button
            key={pad}
            type="button"
            onPointerDown={() => hit(index)}
            className={`min-h-16 rounded-card text-lg font-extrabold ${
              pattern.current[step] === index ? "bg-gold text-ink" : "bg-cream text-ink"
            }`}
          >
            {pad}
          </button>
        ))}
      </div>
    </div>
  );
}

const MOVES = ["Hoof", "Ink", "Dark"] as const;
const ANSWERS = ["Umbrella", "Tea", "Lantern"] as const;

export function ShadowQilin({ api }: { api: Play }) {
  const play = usePlay(api);
  const once = useOnce();
  const [spark, setSpark] = useState(0);
  const [lit, setLit] = useState<boolean[]>(() => Array(6).fill(false));
  const [phase, setPhase] = useState<"path" | "show" | "now">("path");
  const [move, setMove] = useState(0);
  const [wins, setWins] = useState(0);
  const [losses, setLosses] = useState(0);
  const litRef = useRef(lit);
  litRef.current = lit;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    if (phase !== "path") return;
    const id = window.setInterval(() => setSpark((n) => (n + 1) % 6), 700);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "show") return;
    const id = window.setTimeout(() => setPhase("now"), 700);
    return () => window.clearTimeout(id);
  }, [phase, move, wins, losses]);

  function light(index: number) {
    if (phase !== "path") return;
    if (index !== spark || lit[index]) {
      sfx.bad();
      play.current.poke();
      return;
    }
    const next = lit.map((on, i) => on || i === index);
    setLit(next);
    sfx.catch();
    if (next.every(Boolean)) {
      setPhase("show");
      setMove(Math.floor(Math.random() * 3));
    }
  }

  function answer(index: number) {
    if (phase !== "now") return;
    const good = index === move;
    if (good) {
      sfx.perfect();
      play.current.add(0, 2);
      const next = wins + 1;
      setWins(next);
      if (next >= 3) {
        once(() => play.current.win("The qilin steps into the lantern light."));
        return;
      }
    } else {
      sfx.bad();
      play.current.poke();
      const next = losses + 1;
      setLosses(next);
      if (next >= 3) {
        once(() => play.current.fail("The shadow keeps the peak."));
        return;
      }
    }
    setMove(Math.floor(Math.random() * 3));
    setPhase("show");
  }

  if (phase === "path") {
    return (
      <div className="flex h-full flex-col gap-3 bg-night p-4">
        <p className="font-display text-3xl">Shadow Qilin</p>
        <p className="text-cream/75">Light a lantern only while the spark sits on it.</p>
        <div className="grid flex-1 grid-cols-3 gap-2">
          {lit.map((on, index) => (
            <button
              key={index}
              type="button"
              onClick={() => light(index)}
              className={`min-h-16 rounded-card text-lg font-extrabold ${
                on ? "bg-gold text-ink" : spark === index ? "bg-cream text-ink" : "bg-ink-soft text-cream"
              }`}
            >
              {on ? "Lit" : spark === index ? "Spark" : "Dark"}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 bg-night p-4">
      <p className="font-display text-3xl">{phase === "show" ? MOVES[move] : "Now"}</p>
      <p className="text-cream/75">Lantern beats Dark. Umbrella beats Hoof. Tea beats Ink. {wins} to {losses}</p>
      <div className="mt-auto grid gap-2">
        {ANSWERS.map((label, index) => (
          <button
            key={label}
            type="button"
            onClick={() => answer(index)}
            className="min-h-14 rounded-2xl bg-cream text-lg font-extrabold text-ink"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
