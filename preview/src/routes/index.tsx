import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { GAMES, type GameId, type GameInfo } from "@/game/play";
import { GameShell } from "@/game/shell";
import { CloudJump, KoiTag, UmbrellaGlide, UmbrellaHide } from "@/game/move";
import { DrumRhythm, FeedingFrenzy, LanternCatch, PaperFold, PerfectTea, StoneStack } from "@/game/tap";
import { HungryGhost, InkDragon, PaperLion, ShadowQilin, StormTurtle } from "@/game/bosses";
import type { Play } from "@/game/play";

export const Route = createFileRoute("/")({
  component: Home,
});

const PLAY: Record<GameId, (api: Play) => ReactNode> = {
  catch: (api) => <LanternCatch api={api} />,
  glide: (api) => <UmbrellaGlide api={api} />,
  feed: (api) => <FeedingFrenzy api={api} />,
  stack: (api) => <StoneStack api={api} />,
  pour: (api) => <PerfectTea api={api} />,
  drum: (api) => <DrumRhythm api={api} />,
  fold: (api) => <PaperFold api={api} />,
  cloud: (api) => <CloudJump api={api} />,
  tag: (api) => <KoiTag api={api} />,
  hide: (api) => <UmbrellaHide api={api} />,
  ink: (api) => <InkDragon api={api} />,
  ghost: (api) => <HungryGhost api={api} />,
  turtle: (api) => <StormTurtle api={api} />,
  lion: (api) => <PaperLion api={api} />,
  qilin: (api) => <ShadowQilin api={api} />,
};

function Home() {
  const [id, setId] = useState<GameId | null>(null);
  const info = GAMES.find((game) => game.id === id);
  if (info) {
    return (
      <GameShell info={info} onExit={() => setId(null)}>
        {(api) => PLAY[info.id](api)}
      </GameShell>
    );
  }
  return <Hub onPick={setId} />;
}

function Hub({ onPick }: { onPick: (id: GameId) => void }) {
  const party = GAMES.filter((game) => game.group === "party");
  const bosses = GAMES.filter((game) => game.group === "boss");
  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-4 py-6">
      <p className="text-xs font-extrabold tracking-[0.22em] text-gold">ONE MINUTE</p>
      <h1 className="font-display text-5xl leading-none text-cream">Echo Isles</h1>
      <p className="mt-3 max-w-xl text-cream/75">
        Share the screen. You take the left, your friend takes the right. Each round lasts sixty seconds.
      </p>
      <Link
        to="/castle"
        className="mt-6 block rounded-card border border-gold/50 bg-ink-soft px-4 py-4"
      >
        <span className="text-xs font-extrabold tracking-[0.18em] text-gold">AFTER THE SHIFT</span>
        <span className="mt-1 block font-display text-3xl leading-none">Castle of Echoes</span>
        <span className="mt-2 block text-sm text-cream/75">
          A deck of doors above the clouds. It is not a shift, and it never touches the clock.
        </span>
      </Link>
      <section className="mt-8">
        <h2 className="font-display text-2xl">With a friend</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {party.map((game) => (
            <li key={game.id}>
              <Card game={game} onPick={onPick} />
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-8 pb-8">
        <h2 className="font-display text-2xl">Bosses</h2>
        <p className="mt-1 text-sm text-cream/60">One player. The fight ends when you win, you fall, or the minute does.</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {bosses.map((game) => (
            <li key={game.id}>
              <Card game={game} onPick={onPick} />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Card({ game, onPick }: { game: GameInfo; onPick: (id: GameId) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPick(game.id)}
      className="flex min-h-24 w-full flex-col items-start rounded-card border border-cream-deep/30 bg-ink-soft px-4 py-3 text-left"
    >
      <span className="text-xs font-bold tracking-wide text-gold">{game.where}</span>
      <span className="font-display text-xl leading-tight">{game.title}</span>
      <span className="mt-1 text-sm text-cream/70">{game.rule}</span>
    </button>
  );
}
