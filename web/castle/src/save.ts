import type { Lang } from "./data.ts";
import { RULES_VERSION, type Run } from "./engine.ts";

const RUN_KEY = "echo-isles-castle-run";
const META_KEY = "echo-isles-castle-meta";

export type CastleMeta = {
  wins: number;
  losses: number;
  bestHit: number;
  seen: string[];
  relics: string[];
  noted: string[];
  lang: Lang;
};

export const emptyMeta = (): CastleMeta => ({
  wins: 0,
  losses: 0,
  bestHit: 0,
  seen: [],
  relics: [],
  noted: [],
  lang: "en",
});

function store() {
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function loadRun(): Run | null {
  const raw = store()?.getItem(RUN_KEY);
  if (!raw) return null;
  try {
    const run = JSON.parse(raw) as Run;
    if (!run || run.version !== RULES_VERSION || !run.phase) return null;
    if (run.battle && !Array.isArray(run.battle.lastStrikes)) run.battle.lastStrikes = [];
    return run;
  } catch {
    return null;
  }
}

export function saveRun(run: Run | null) {
  const box = store();
  if (!box) return;
  if (!run) box.removeItem(RUN_KEY);
  else box.setItem(RUN_KEY, JSON.stringify(run));
}

export function loadMeta(): CastleMeta {
  const raw = store()?.getItem(META_KEY);
  if (!raw) return emptyMeta();
  try {
    const meta = JSON.parse(raw) as CastleMeta;
    return { ...emptyMeta(), ...meta, seen: meta.seen ?? [], relics: meta.relics ?? [], noted: meta.noted ?? [] };
  } catch {
    return emptyMeta();
  }
}

export function saveMeta(meta: CastleMeta) {
  store()?.setItem(META_KEY, JSON.stringify(meta));
}

export function remember(meta: CastleMeta, run: Run): CastleMeta {
  const key = `${run.seed}:${run.result ?? "open"}`;
  if (run.phase !== "summary" || meta.noted.includes(key)) return meta;
  const seen = new Set(meta.seen);
  for (const card of run.deck) seen.add(card.id);
  const relics = new Set(meta.relics);
  for (const relic of run.relics) relics.add(relic);
  const next: CastleMeta = {
    ...meta,
    wins: meta.wins + (run.result === "win" ? 1 : 0),
    losses: meta.losses + (run.result === "lose" ? 1 : 0),
    bestHit: Math.max(meta.bestHit, run.stats.biggest),
    seen: [...seen],
    relics: [...relics],
    noted: [...meta.noted, key],
    lang: run.lang,
  };
  saveMeta(next);
  return next;
}
