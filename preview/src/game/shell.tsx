import { useEffect, useRef, useState, type ReactNode } from "react";
import type { GameInfo, Play } from "@/game/play";
import { sfx, unlockAudio } from "@/game/sound";

type Phase = "ready" | "play" | "done";

function bestKey(id: string) {
  return `echo-isles-best:${id}`;
}

function readBest(id: string) {
  try {
    return Number(localStorage.getItem(bestKey(id)) || "0");
  } catch {
    return 0;
  }
}

function writeBest(id: string, score: number) {
  try {
    const prev = readBest(id);
    if (score > prev) localStorage.setItem(bestKey(id), String(Math.floor(score)));
  } catch {
    /* private mode */
  }
}

export function GameShell({
  info,
  onExit,
  children,
}: {
  info: GameInfo;
  onExit: () => void;
  children: (api: Play) => ReactNode;
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState({ left: 60, a: 0, b: 0 });
  const [line, setLine] = useState("");
  const [kind, setKind] = useState<"time" | "win" | "fail">("time");
  const scores = useRef<[number, number]>([0, 0]);
  const left = useRef(60);
  const stopped = useRef(false);
  const trauma = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const finishRef = useRef<(k: "time" | "win" | "fail", msg?: string) => void>(() => {});

  const apiRef = useRef<Play | null>(null);
  if (!apiRef.current) {
    apiRef.current = {
      add(player, amount) {
        if (stopped.current) return;
        scores.current[player] += amount;
      },
      scores: () => [scores.current[0], scores.current[1]],
      left: () => left.current,
      poke(amount = 0.35) {
        trauma.current = Math.min(1, trauma.current + amount);
      },
      win(msg) {
        finishRef.current("win", msg);
      },
      fail(msg) {
        finishRef.current("fail", msg);
      },
      running: () => !stopped.current && left.current > 0,
    };
  }

  finishRef.current = (k, msg) => {
    if (stopped.current) return;
    stopped.current = true;
    setKind(k);
    setLine(msg || (k === "win" ? "The isle is quiet again." : "Time."));
    const total = info.solo ? scores.current[0] : Math.max(scores.current[0], scores.current[1]);
    writeBest(info.id, total);
    if (k === "win") sfx.win();
    else sfx.lose();
    setPhase("done");
  };

  useEffect(() => {
    if (phase !== "play") return;
    let frame = 0;
    let last = performance.now();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!stopped.current) {
        left.current -= dt;
        if (left.current <= 0) {
          left.current = 0;
          finishRef.current("time", info.solo ? "The minute ran out." : undefined);
        }
      }
      trauma.current = Math.max(0, trauma.current - dt * 1.7);
      const stage = stageRef.current;
      if (stage) {
        const shake = reduced ? 0 : trauma.current * trauma.current;
        const x = (Math.random() - 0.5) * 12 * shake;
        const y = (Math.random() - 0.5) * 8 * shake;
        stage.style.transform = `translate(${x}px, ${y}px)`;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    const clock = window.setInterval(() => {
      setHud({
        left: Math.max(0, left.current),
        a: scores.current[0],
        b: scores.current[1],
      });
    }, 100);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(clock);
    };
  }, [phase, info.solo]);

  function begin() {
    unlockAudio();
    scores.current = [0, 0];
    left.current = 60;
    stopped.current = false;
    trauma.current = 0;
    setHud({ left: 60, a: 0, b: 0 });
    setLine("");
    setRound((n) => n + 1);
    setPhase("play");
  }

  const you = Math.round(hud.a);
  const friend = Math.round(hud.b);
  const ahead = you === friend ? "Tied" : you > friend ? "You" : "Friend";

  return (
    <div className="flex h-dvh flex-col bg-night text-cream">
      <header className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={onExit}
          className="min-h-11 rounded-full border border-cream-deep/40 px-4 text-sm font-bold"
        >
          Back
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-tight">{info.title}</p>
          <p className="truncate text-xs text-cream/70">{info.where}</p>
        </div>
        <p className="font-display text-2xl tabular-nums text-gold">{Math.ceil(hud.left)}</p>
      </header>

      <div className="flex items-center justify-between px-4 pb-2 text-sm font-bold">
        <span>You {you}</span>
        {!info.solo && <span className="text-cream/70">{ahead}</span>}
        {!info.solo && <span>Friend {friend}</span>}
        {info.solo && <span className="text-cream/60">Best {readBest(info.id)}</span>}
      </div>

      <div ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
        {phase === "play" && apiRef.current ? (
          <div key={round} className="absolute inset-0">
            {children(apiRef.current)}
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="max-w-sm font-display text-3xl leading-tight">
              {phase === "done" ? (kind === "win" ? "Clear" : kind === "fail" ? "Not this time" : "Minute's up") : info.title}
            </p>
            <p className="max-w-sm text-cream/80">{phase === "done" ? line || summary(info, you, friend) : info.rule}</p>
            <p className="max-w-sm text-sm text-cream/55">{info.learned}</p>
            {phase === "done" && (
              <p className="text-gold">
                {info.solo ? `Score ${you}` : `You ${you} · Friend ${friend}`}
              </p>
            )}
            <button
              type="button"
              onClick={begin}
              className="min-h-12 rounded-full bg-gold px-8 text-base font-extrabold text-ink"
            >
              {phase === "done" ? "Play again" : "Start the minute"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function summary(info: GameInfo, you: number, friend: number) {
  if (info.solo) return you > 0 ? "You held the isle." : "The isle is still waiting.";
  if (you === friend) return "A shared pot of tea. Neither of you blinked.";
  return you > friend ? "You take the lantern home." : "Your friend takes the lantern home.";
}
