import {
  BOSS_PHASE,
  CARD_MAP,
  COMPANIONS,
  DISCIPLINES,
  ENEMY_MAP,
  RELICS,
  type CardDef,
  type CompanionId,
  type Discipline,
  type Effect,
  type Intent,
  type Lang,
  type Line,
  type RelicId,
} from "./data.ts";

export { CARD_MAP, COMPANIONS, DISCIPLINES, ENEMY_MAP, RELICS, RELIC_MAP } from "./data.ts";

export type CardInst = { uid: string; id: string; plus: number };
export type Echo = { id: string; plus: number };
export type Fighter = {
  id: string;
  name: Line;
  hp: number;
  maxHp: number;
  block: number;
  burn: number;
  pattern: Intent[];
  step: number;
  elite?: boolean;
  boss?: boolean;
  phase2?: boolean;
};

export type StrikeFlash = { index: number; amount: number; dragon: boolean };

export type Battle = {
  lang: Lang;
  discipline: Discipline;
  companion: CompanionId;
  companionPower: number;
  hp: number;
  maxHp: number;
  block: number;
  energy: number;
  strength: number;
  reflect: boolean;
  burn: number;
  echo: Echo | null;
  hand: CardInst[];
  draw: CardInst[];
  discard: CardInst[];
  exhaust: CardInst[];
  enemies: Fighter[];
  target: number;
  relics: RelicId[];
  attackCount: number;
  cardsPlayed: number;
  pouch: number;
  phoenix: boolean;
  hourglass: boolean;
  last: { id: string; plus: number } | null;
  turn: number;
  lostHp: number;
  phase: "player" | "won" | "lost";
  log: Line[];
  lastStrikes: StrikeFlash[];
  rng: number;
  seq: number;
  stats: { damage: number; biggest: number; taken: number; cards: Record<string, number>; relics: Record<string, number> };
};

export type NodeKind = "combat" | "elite" | "boss" | "rest" | "library" | "treasure" | "shop" | "smith" | "event";
export type MapNode = {
  id: string;
  kind: NodeKind;
  name: Line;
  next: string[];
  done: boolean;
  enemies?: string[];
  event?: string;
  shop?: { cards: string[]; relic: RelicId };
};

export type RunPhase = "class" | "friend" | "map" | "battle" | "reward" | "shop" | "smith" | "event" | "room" | "summary";

export type Run = {
  version: 2;
  seed: number;
  rng: number;
  daily: boolean;
  lang: Lang;
  discipline: Discipline | null;
  companion: CompanionId | null;
  hp: number;
  maxHp: number;
  gold: number;
  deck: CardInst[];
  relics: RelicId[];
  phoenixUsed: boolean;
  map: MapNode[];
  at: string;
  phase: RunPhase;
  battle: Battle | null;
  reward: string[] | null;
  rewardTag: "card" | "relic";
  relicChoices: RelicId[] | null;
  notice: Line | null;
  event: string | null;
  stats: { rooms: number; kills: number; damage: number; biggest: number; bestCard: string; relicHits: number };
  result: "win" | "lose" | null;
  cause: Line | null;
};

export const RULES_VERSION = 2 as const;

export const PRICES = { card: 25, relic: 50, remove: 25, heal: 15, upgrade: 40 } as const;

/** Same UTC day, same seed, on this device only. Not a ranked result. */
export function dailySeed(day = new Date().toISOString().slice(0, 10)) {
  let hash = 2166136261;
  for (let i = 0; i < day.length; i += 1) hash = Math.imul(hash ^ day.charCodeAt(i), 16777619);
  return (hash >>> 0) || 1;
}

export function rngNext(state: number) {
  let a = state >>> 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: a >>> 0 };
}

function roll(run: { rng: number }) {
  const next = rngNext(run.rng || 1);
  run.rng = next.state;
  return next.value;
}

function pick<T>(run: { rng: number }, list: T[]) {
  return list[Math.floor(roll(run) * list.length)] as T;
}

function shuffle<T>(list: T[], run: { rng: number }) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(roll(run) * (i + 1));
    const swap = copy[i] as T;
    copy[i] = copy[j] as T;
    copy[j] = swap;
  }
  return copy;
}

export function say(en: string, nl: string): Line {
  return { en, nl };
}

export function text(line: Line, lang: Lang) {
  return line[lang];
}

export function createRun(seed: number, daily: boolean, lang: Lang): Run {
  return {
    version: RULES_VERSION,
    seed,
    rng: seed >>> 0 || 1,
    daily,
    lang,
    discipline: null,
    companion: null,
    hp: 70,
    maxHp: 70,
    gold: 40,
    deck: [],
    relics: [],
    phoenixUsed: false,
    map: [],
    at: "entry",
    phase: "class",
    battle: null,
    reward: null,
    rewardTag: "card",
    relicChoices: null,
    notice: null,
    event: null,
    stats: { rooms: 0, kills: 0, damage: 0, biggest: 0, bestCard: "", relicHits: 0 },
    result: null,
    cause: null,
  };
}

export function chooseClass(run: Run, id: Discipline): Run {
  const job = DISCIPLINES.find((item) => item.id === id);
  if (!job) return run;
  return { ...run, discipline: id, maxHp: job.maxHp, hp: job.maxHp, phase: "friend" };
}

export function chooseCompanion(run: Run, id: CompanionId): Run {
  const job = DISCIPLINES.find((item) => item.id === run.discipline);
  if (!job) return run;
  const next = { ...run, companion: id, rng: run.rng };
  let seq = 1;
  next.deck = job.deck.map((card) => ({ uid: `c${seq++}`, id: card, plus: 0 }));
  next.map = buildMap(next);
  next.phase = "map";
  next.at = "entry";
  next.notice = say("The staircase is open. Both roads reach the commander.", "De trap is open. Beide wegen leiden naar de bevelhebber.");
  return next;
}

function buildMap(run: Run): MapNode[] {
  const combats = ["armour", "banner", "shade", "sprite", "shade"];
  const first = pick(run, combats);
  const event = pick(run, ["dragon", "merchant", "restaurant", "portrait", "door"]);
  return [
    { id: "entry", kind: "event", name: say("Gate", "Poort"), next: ["rest", "fight"], done: true },
    { id: "rest", kind: "rest", name: say("Fireplace", "Haard"), next: ["event"], done: false },
    { id: "fight", kind: "combat", name: say("Hall fight", "Zaalgevecht"), next: ["elite"], done: false, enemies: [first] },
    { id: "library", kind: "library", name: say("Library", "Bibliotheek"), next: ["shop", "boss"], done: false },
    { id: "elite", kind: "elite", name: say("Elite", "Elite"), next: ["shop"], done: false, enemies: ["squire"] },
    {
      id: "event",
      kind: "event",
      name: say("Mystery", "Mysterie"),
      next: ["library"],
      done: false,
      event,
    },
    {
      id: "shop",
      kind: "shop",
      name: say("Merchant", "Handelaar"),
      next: ["boss"],
      done: false,
      shop: { cards: shuffle(offerPool(run.discipline), run).slice(0, 3), relic: offerRelic(run) },
    },
    { id: "boss", kind: "boss", name: say("Hollow Commander", "Holle bevelhebber"), next: [], done: false, enemies: ["commander"] },
  ];
}

function offerPool(discipline: Discipline | null) {
  return Object.values(CARD_MAP)
    .filter((card) => !card.discipline || card.discipline === discipline)
    .map((card) => card.id);
}

function relicPool(run: Run): RelicId[] {
  let pool = RELICS.map((relic) => relic.id).filter((id) => !run.relics.includes(id));
  if (run.relics.includes("crown")) pool = pool.filter((id) => id !== "dragon-heart");
  if (run.relics.includes("dragon-heart")) pool = pool.filter((id) => id !== "crown");
  return pool;
}

function offerRelic(run: Run): RelicId {
  const pool = relicPool(run);
  return pick(run, pool.length ? pool : RELICS.map((relic) => relic.id));
}

function relicDraft(run: Run, n: number): RelicId[] {
  return shuffle(relicPool(run), run).slice(0, n);
}

export function openNodes(run: Run) {
  const here = run.map.find((node) => node.id === run.at);
  if (!here) return [];
  return run.map.filter((node) => here.next.includes(node.id) && !node.done);
}

export function enterNode(run: Run, id: string): Run {
  if (!openNodes(run).some((node) => node.id === id)) return run;
  const node = run.map.find((item) => item.id === id);
  if (!node) return run;
  const next: Run = { ...run, at: id, notice: null, reward: null, relicChoices: null, event: node.event ?? null };
  if (node.kind === "combat" || node.kind === "elite" || node.kind === "boss") {
    next.battle = startBattle(next, node.enemies ?? ["armour"]);
    next.phase = "battle";
    return next;
  }
  if (node.kind === "rest") {
    next.phase = "room";
    next.notice = say("The fire is warm. Rest to mend about a third of your health.", "Het vuur is warm. Rust om ongeveer een derde van je leven te helen.");
    return next;
  }
  if (node.kind === "library") {
    next.phase = "reward";
    next.rewardTag = "card";
    next.relicChoices = relicDraft(next, 3);
    next.reward = shuffle(offerPool(run.discipline), next).slice(0, 3);
    next.notice = say(
      "One relic from the case, then one spell. You may refuse either. The stall is downstairs.",
      "Eén relikwie uit de kast, daarna één spreuk. Je mag beide weigeren. De kraam is beneden.",
    );
    return next;
  }
  if (node.kind === "shop") {
    next.phase = "shop";
    return next;
  }
  if (node.kind === "event") {
    next.phase = "event";
    return next;
  }
  return next;
}

export function forgeHere(run: Run, uid: string): Run {
  const card = run.deck.find((item) => item.uid === uid);
  if (!card || card.plus >= 6) return run;
  return finishRoom(
    {
      ...run,
      deck: run.deck.map((item) => (item.uid === uid ? { ...item, plus: Math.min(6, item.plus + 3) } : item)),
    },
    say("The fire tempers one card.", "Het vuur tempert één kaart."),
  );
}

export function offerPurse(run: Run): Run {
  if (run.phase !== "room" || run.gold <= 0) return run;
  const spent = run.gold;
  return finishRoom(
    { ...run, gold: 0 },
    say(`The fire eats ${spent} gold. An empty purse is a kind of key.`, `Het vuur eet ${spent} goud. Een lege beurs is een soort sleutel.`),
  );
}

export function restHere(run: Run): Run {
  const heal = Math.max(8, Math.round(run.maxHp * 0.3));
  return finishRoom({ ...run, hp: Math.min(run.maxHp, run.hp + heal) }, say(`You mend ${heal}.`, `Je heelt ${heal}.`));
}

export function finishRoom(run: Run, notice: Line): Run {
  const map = run.map.map((node) => (node.id === run.at ? { ...node, done: true } : node));
  return { ...run, map, phase: "map", notice, stats: { ...run.stats, rooms: run.stats.rooms + 1 }, battle: null };
}

function inst(battle: Battle, id: string, plus = 0): CardInst {
  battle.seq += 1;
  return { uid: `b${battle.seq}`, id, plus };
}

export function startBattle(run: Run, enemyIds: string[]): Battle {
  const bag = { rng: run.rng };
  const draw = shuffle(
    run.deck.map((card) => ({ ...card })),
    bag,
  );
  const battle: Battle = {
    lang: run.lang,
    discipline: run.discipline ?? "ronin",
    companion: run.companion ?? "lampio",
    companionPower: (run.relics.includes("banner") ? 3 : 0),
    hp: run.hp,
    maxHp: run.maxHp,
    block: 0,
    energy: 0,
    strength: run.relics.includes("last-coin") && run.gold === 0 ? 3 : 0,
    reflect: false,
    burn: 0,
    echo: null,
    hand: [],
    draw,
    discard: [],
    exhaust: [],
    enemies: enemyIds.map((id) => spawn(id)),
    target: 0,
    relics: [...run.relics],
    attackCount: 0,
    cardsPlayed: 0,
    pouch: 0,
    phoenix: run.relics.includes("phoenix") && !run.phoenixUsed,
    hourglass: run.relics.includes("hourglass"),
    last: null,
    turn: 0,
    lostHp: 0,
    phase: "player",
    log: [],
    lastStrikes: [],
    rng: bag.rng,
    seq: 100,
    stats: { damage: 0, biggest: 0, taken: 0, cards: {}, relics: {} },
  };
  beginTurn(battle);
  const names = battle.enemies.map((enemy) => text(enemy.name, run.lang)).join(", ");
  battle.log.push(say(`${names} shows the next move.`, "De tegenstander toont de volgende zet."));
  return battle;
}

function spawn(id: string): Fighter {
  const def = ENEMY_MAP[id] ?? ENEMY_MAP.armour;
  if (!def) throw new Error("missing enemy");
  return {
    id: def.id,
    name: def.name,
    hp: def.hp,
    maxHp: def.hp,
    block: 0,
    burn: 0,
    pattern: def.pattern.map((intent) => ({ ...intent })),
    step: 0,
    elite: def.elite,
    boss: def.boss,
  };
}

export function intentOf(enemy: Fighter): Intent {
  return enemy.pattern[enemy.step % enemy.pattern.length] ?? { k: "attack", n: 4 };
}

function beginTurn(battle: Battle) {
  if (battle.burn > 0 && battle.phase === "player") {
    hurt(battle, battle.burn, false);
    battle.burn -= 1;
    battle.log.push(say("Burn bites.", "Brand bijt."));
  }
  if (battle.phase !== "player") return;
  battle.block = 0;
  battle.energy = 3 + battle.pouch;
  battle.pouch = 0;
  battle.lostHp = 0;
  battle.turn += 1;
  if (battle.companion === "lotil") battle.block += battle.relics.includes("banner") ? 6 : 3;
  if (battle.companion === "kwaki") battle.hp = Math.min(battle.maxHp, battle.hp + 2);
  const need = Math.max(0, 5 - battle.hand.length);
  draw(battle, need);
}

function draw(battle: Battle, n: number) {
  const bag = { rng: battle.rng };
  for (let i = 0; i < n; i += 1) {
    if (battle.hand.length >= 10) break;
    if (battle.draw.length === 0) {
      if (battle.discard.length === 0) break;
      battle.draw = shuffle(battle.discard, bag);
      battle.discard = [];
    }
    const card = battle.draw.pop();
    if (card) battle.hand.push(card);
  }
  battle.rng = bag.rng;
}

export function living(battle: Battle) {
  return battle.enemies.filter((enemy) => enemy.hp > 0);
}

export function currentTarget(battle: Battle) {
  const alive = living(battle);
  return alive[battle.target] ?? alive[0] ?? null;
}

export function playCard(battle: Battle, uid: string, mode: "play" | "store"): { battle: Battle; error?: Line } {
  const next = clone(battle);
  if (next.phase !== "player") return { battle: next, error: say("The turn is over.", "De beurt is voorbij.") };
  const index = next.hand.findIndex((card) => card.uid === uid);
  const card = next.hand[index];
  if (!card) return { battle: next, error: say("That card is gone.", "Die kaart is weg.") };
  const def = CARD_MAP[card.id];
  if (!def) return { battle: next, error: say("Unknown card.", "Onbekende kaart.") };
  if (def.cost > next.energy) return { battle: next, error: say("Not enough energy.", "Te weinig energie.") };
  if (mode === "store" && (!def.echo || next.echo)) {
    return { battle: next, error: say("You cannot store that.", "Dat kan je niet bewaren.") };
  }
  next.energy -= def.cost;
  next.hand.splice(index, 1);
  (def.exhaust ? next.exhaust : next.discard).push(card);
  next.cardsPlayed += 1;
  next.stats.cards[card.id] = (next.stats.cards[card.id] ?? 0) + 1;
  next.lastStrikes = [];
  if (mode === "store") {
    next.echo = { id: card.id, plus: card.plus };
    next.log.push(say(`Stored ${text(def.name, next.lang)}.`, `${text(def.name, "nl")} bewaard.`));
    if (next.companion === "inkra") draw(next, 1);
  } else {
    resolve(next, def, card.plus, false);
    next.last = { id: card.id, plus: card.plus };
  }
  if (next.relics.includes("bell") && next.cardsPlayed % 4 === 0) {
    ping(next, "bell");
    for (const enemy of living(next)) strike(next, enemy, 6, false);
    next.log.push(say("Thunder Bell strikes.", "De donderbel slaat."));
  }
  sweep(next);
  return { battle: next };
}

export function releaseEcho(battle: Battle): { battle: Battle; error?: Line } {
  const next = clone(battle);
  if (!next.echo || next.phase !== "player") return { battle: next, error: say("No Echo is waiting.", "Er wacht geen Echo.") };
  const def = CARD_MAP[next.echo.id];
  if (!def) return { battle: next };
  const plus = next.echo.plus;
  next.echo = null;
  next.lastStrikes = [];
  resolve(next, def, plus, true);
  next.log.push(say(`Echo releases ${text(def.name, next.lang)}.`, `Echo laat ${text(def.name, "nl")} los.`));
  if (next.discipline === "ronin" && (def.effect.k === "hit" || def.effect.k === "execute" || def.effect.k === "flare" || def.effect.k === "edge")) {
    const enemy = currentTarget(next);
    if (enemy && enemy.hp > 0) strike(next, enemy, 4 + plus, true);
  }
  if (next.discipline === "pyro") {
    for (const enemy of living(next)) enemy.burn += 3;
  }
  if (next.discipline === "blood") next.hp = Math.min(next.maxHp, next.hp + 4);
  if (next.discipline === "beast") {
    const enemy = currentTarget(next);
    if (enemy && enemy.hp > 0) strike(next, enemy, 5 + next.companionPower, true);
  }
  sweep(next);
  return { battle: next };
}

export function repeatLast(battle: Battle): { battle: Battle; error?: Line } {
  const next = clone(battle);
  if (!next.hourglass || !next.last || next.phase !== "player") {
    return { battle: next, error: say("Nothing to repeat.", "Niets om te herhalen.") };
  }
  const def = CARD_MAP[next.last.id];
  if (!def) return { battle: next };
  next.hourglass = false;
  next.lastStrikes = [];
  ping(next, "hourglass");
  resolve(next, def, next.last.plus, false);
  sweep(next);
  return { battle: next };
}

export function endTurn(battle: Battle): Battle {
  if (battle.phase !== "player") return clone(battle);
  const next = clone(battle);
  next.lastStrikes = [];
  if (next.relics.includes("pouch")) next.pouch = Math.min(2, next.energy);
  next.energy = 0;
  if (!next.relics.includes("pocket")) {
    next.discard.push(...next.hand);
    next.hand = [];
  }
  for (const enemy of living(next)) {
    const intent = intentOf(enemy);
    if (intent.k === "attack") {
      const times = intent.times ?? 1;
      for (let i = 0; i < times; i += 1) hurt(next, intent.n, true, enemy);
    } else if (intent.k === "burn") {
      hurt(next, intent.hit, true, enemy);
      next.burn += intent.n;
    } else enemy.block += intent.n;
    enemy.step += 1;
    if (next.phase === "lost") break;
  }
  for (const enemy of living(next)) {
    if (enemy.burn > 0) {
      enemy.hp = Math.max(0, enemy.hp - enemy.burn);
      enemy.burn -= 1;
    }
  }
  sweep(next);
  if (next.phase === "player") beginTurn(next);
  return next;
}

function resolve(battle: Battle, def: CardDef, plus: number, fromEcho: boolean) {
  const effect = def.effect;
  const enemy = currentTarget(battle);
  if (def.id === "moon" && battle.echo && effect.k === "hit") {
    if (enemy) strike(battle, enemy, effect.n + plus + 5, true);
    return;
  }
  if (def.id === "counter") {
    battle.block += 8 + plus;
    battle.strength += 2;
    return;
  }
  if (def.id === "vow") {
    if (enemy) strike(battle, enemy, 12 + plus, true);
    if (battle.lostHp > 0) battle.hp = Math.min(battle.maxHp, battle.hp + 4);
    return;
  }
  if (def.id === "fang") {
    if (enemy) {
      strike(battle, enemy, 6 + plus, true);
      if (enemy.hp > 0) strike(battle, enemy, 4 + battle.companionPower, true);
    }
    return;
  }
  if (def.id === "price") {
    hurt(battle, 3, false);
    battle.strength += 2;
    return;
  }
  apply(battle, effect, plus, fromEcho);
}

function apply(battle: Battle, effect: Effect, plus: number, _fromEcho: boolean) {
  const enemy = currentTarget(battle);
  if (effect.k === "hit") {
    const times = effect.times ?? 1;
    for (let i = 0; i < times; i += 1) if (enemy && enemy.hp > 0) strike(battle, enemy, effect.n + plus, true);
    if (effect.burn && enemy) enemy.burn += effect.burn;
  } else if (effect.k === "block") battle.block += effect.n + plus;
  else if (effect.k === "draw") {
    draw(battle, effect.n);
    battle.energy += effect.energy ?? 0;
  } else if (effect.k === "execute" && enemy) {
    const amount = enemy.hp <= enemy.maxHp * 0.25 ? (effect.n + plus) * 3 : effect.n + plus;
    strike(battle, enemy, amount, true);
  } else if (effect.k === "mirror") battle.reflect = true;
  else if (effect.k === "offer") {
    hurt(battle, 5, false);
    battle.energy += 2;
  } else if (effect.k === "pact") {
    hurt(battle, 4, false);
    battle.strength += 2;
  } else if (effect.k === "flare" && enemy) {
    const bonus = enemy.burn > 0 ? effect.bonus : 0;
    strike(battle, enemy, effect.n + plus + bonus, true);
  } else if (effect.k === "last") {
    battle.block += 8 + plus;
    if (battle.hp * 2 < battle.maxHp && enemy) strike(battle, enemy, 8 + plus, true);
  } else if (effect.k === "companion" && enemy) strike(battle, enemy, effect.n + plus + battle.companionPower, true);
  else if (effect.k === "heal") {
    battle.block += effect.block ?? 0;
    battle.hp = Math.min(battle.maxHp, battle.hp + effect.n);
  } else if (effect.k === "evolve") battle.companionPower += 3;
  else if (effect.k === "edge" && enemy) {
    strike(battle, enemy, effect.n + plus, true);
    battle.hp = Math.min(battle.maxHp, battle.hp + effect.heal);
  }
}

function strike(battle: Battle, enemy: Fighter, amount: number, attack: boolean) {
  let damage = amount;
  let dragon = false;
  if (attack) {
    damage += battle.strength;
    if (battle.relics.includes("crown")) damage *= 2;
    battle.attackCount += 1;
    if (battle.relics.includes("dragon-heart") && battle.attackCount % 10 === 0) {
      damage *= 5;
      dragon = true;
      ping(battle, "dragon-heart");
      battle.log.push(
        say(
          `Dragon Heart multiplies hit ${battle.attackCount}.`,
          `Drakenhart vermenigvuldigt treffer ${battle.attackCount}.`,
        ),
      );
    }
    if (battle.companion === "lampio") enemy.burn += 1;
  }
  damage = Math.max(0, damage);
  battle.lastStrikes ??= [];
  battle.lastStrikes.push({ index: attack ? battle.attackCount : 0, amount: damage, dragon });
  const blocked = Math.min(enemy.block, damage);
  enemy.block -= blocked;
  const dealt = damage - blocked;
  enemy.hp -= dealt;
  battle.stats.damage += dealt;
  battle.stats.biggest = Math.max(battle.stats.biggest, dealt);
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    if (enemy.boss && !enemy.phase2) {
      enemy.phase2 = true;
      enemy.hp = Math.max(1, Math.round(enemy.maxHp * 0.45));
      enemy.pattern = BOSS_PHASE.map((intent) => ({ ...intent }));
      enemy.step = 0;
      enemy.block = 0;
      battle.log.push(say("The armour stands up empty.", "Het harnas staat leeg op."));
    }
  }
}

function hurt(battle: Battle, amount: number, reflect: boolean, source?: Fighter) {
  if (reflect && battle.reflect && source) {
    battle.reflect = false;
    strike(battle, source, amount, false);
    battle.log.push(say("The shield answers.", "Het schild antwoordt."));
  }
  const blocked = Math.min(battle.block, amount);
  battle.block -= blocked;
  const dealt = amount - blocked;
  if (dealt <= 0) return;
  battle.hp -= dealt;
  battle.lostHp += dealt;
  battle.stats.taken += dealt;
  if (battle.hp <= 0) {
    if (battle.phoenix) {
      battle.phoenix = false;
      battle.hp = 1;
      ping(battle, "phoenix");
      battle.log.push(say("The feather burns instead of you.", "De veer brandt in jouw plaats."));
    } else {
      battle.hp = 0;
      battle.phase = "lost";
    }
  }
}

function ping(battle: Battle, id: string) {
  battle.stats.relics[id] = (battle.stats.relics[id] ?? 0) + 1;
}

function sweep(battle: Battle) {
  if (battle.phase === "lost") return;
  if (living(battle).length === 0) battle.phase = "won";
}

export function forecast(battle: Battle, uid: string) {
  const card = battle.hand.find((item) => item.uid === uid);
  const def = card ? CARD_MAP[card.id] : undefined;
  if (!card || !def) return null;
  const before = currentTarget(battle)?.hp ?? 0;
  const played = playCard(battle, uid, "play");
  if (played.error) {
    return { name: def.name, cost: def.cost, damage: 0, through: 0, block: 0, energy: battle.energy, dragon: false, strikes: [], echo: false, hp: 0 };
  }
  const strikes = played.battle.lastStrikes;
  const afterEnemy = played.battle.enemies.find((enemy) => enemy.id === currentTarget(battle)?.id);
  const through = Math.max(0, before - (afterEnemy?.hp ?? before));
  return {
    name: def.name,
    cost: def.cost,
    damage: strikes.reduce((sum, hit) => sum + hit.amount, 0),
    through,
    block: played.battle.block - battle.block,
    energy: played.battle.energy,
    dragon: strikes.some((hit) => hit.dragon),
    strikes,
    echo: def.echo && !battle.echo,
    hp: played.battle.hp - battle.hp,
  };
}

export function syncBattle(run: Run, battle: Battle): Run {
  if (battle.phase !== "player") return takeBattle(run, battle);
  return {
    ...run,
    battle,
    hp: battle.hp,
    maxHp: battle.maxHp,
    rng: battle.rng,
    phoenixUsed: run.phoenixUsed || (run.relics.includes("phoenix") && !battle.phoenix),
  };
}

export function takeBattle(run: Run, battle: Battle): Run {
  if (battle.phase !== "player" && run.phase !== "battle") return run;
  const next: Run = {
    ...run,
    hp: battle.hp,
    maxHp: battle.maxHp,
    rng: battle.rng,
    phoenixUsed: run.phoenixUsed || (run.relics.includes("phoenix") && !battle.phoenix),
    battle,
    stats: {
      ...run.stats,
      damage: run.stats.damage + 0,
      biggest: Math.max(run.stats.biggest, battle.stats.biggest),
      kills: run.stats.kills,
      bestCard: bestCard(battle.stats.cards) || run.stats.bestCard,
      relicHits: run.stats.relicHits + Object.values(battle.stats.relics).reduce((sum, n) => sum + n, 0),
    },
  };
  if (battle.phase === "player") return next;
  next.stats.damage += battle.stats.damage;
  next.stats.kills += battle.enemies.filter((enemy) => enemy.hp <= 0 || enemy.phase2).length;
  if (battle.phase === "lost") {
    next.phase = "summary";
    next.result = "lose";
    next.cause = say("Your health reached zero.", "Je leven werd nul.");
    next.battle = battle;
    next.relicChoices = null;
    next.stats.rooms += 1;
    return next;
  }
  const node = next.map.find((item) => item.id === next.at);
  const gold = node?.kind === "elite" ? 30 : node?.kind === "boss" ? 0 : 20;
  if (gold) next.gold += gold;
  if (node?.kind === "boss") {
    next.stats.rooms += 1;
    next.phase = "summary";
    next.result = "win";
    next.cause = say("The commander folds. The purse does not grow after the last door.", "De bevelhebber valt. De beurs groeit niet na de laatste deur.");
    next.map = next.map.map((item) => (item.id === next.at ? { ...item, done: true } : item));
    const reward = relicDraft(next, 3);
    next.relicChoices = reward;
    return next;
  }
  if (node?.kind === "elite") {
    next.phase = "reward";
    next.rewardTag = "relic";
    next.reward = null;
    next.relicChoices = relicDraft(next, 3);
    next.notice = say(
      `The elite pays ${gold} gold. Take a relic you can carry into the stall, or leave it.`,
      `De elite betaalt ${gold} goud. Neem een relikwie mee naar de kraam, of laat het liggen.`,
    );
    return next;
  }
  next.phase = "reward";
  next.rewardTag = "card";
  next.reward = shuffle(offerPool(next.discipline), next).slice(0, 3);
  next.notice = say(`The fight pays ${gold} gold. Take a card or skip.`, `Het gevecht betaalt ${gold} goud. Neem een kaart of sla over.`);
  return next;
}

function bestCard(counts: Record<string, number>) {
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

export function chooseReward(run: Run, id: string | null): Run {
  let next = { ...run, deck: [...run.deck] };
  if (id && CARD_MAP[id]) {
    next.deck = [...next.deck, { uid: `r${next.deck.length}-${id}`, id, plus: 0 }];
  }
  if (run.at === "boss" && run.result === "win") return next;
  return finishRoom({ ...next, relicChoices: null }, next.notice ?? say("Onward.", "Verder."));
}

export function chooseRelic(run: Run, id: RelicId | null): Run {
  let next = { ...run };
  if (id && !next.relics.includes(id)) next = grantRelic(next, id);
  if (next.result === "win") return { ...next, phase: "summary", relicChoices: null };
  const took = Boolean(id && next.relics.includes(id));
  return finishRoom(
    next,
    took ? say("The relic is yours.", "Het relikwie is van jou.") : say("You leave the relic.", "Je laat het relikwie liggen."),
  );
}

export function holdRelic(run: Run, id: RelicId): Run {
  if (run.result === "win" || !run.relicChoices?.includes(id)) return run;
  const next = grantRelic(run, id);
  if (!next.relics.includes(id)) return run;
  return {
    ...next,
    relicChoices: null,
    notice: say("The relic is yours. Take a spell, or walk on.", "Het relikwie is van jou. Neem een spreuk, of loop door."),
  };
}

export function grantRelic(run: Run, id: RelicId): Run {
  if (run.relics.includes(id)) return run;
  if (id === "crown" && run.relics.includes("dragon-heart")) return run;
  if (id === "dragon-heart" && run.relics.includes("crown")) return run;
  const next = { ...run, relics: [...run.relics, id] };
  if (id === "crown") {
    next.maxHp = Math.max(20, Math.round(next.maxHp * 0.75));
    next.hp = Math.min(next.hp, next.maxHp);
  }
  return next;
}

export function buyCard(run: Run, id: string): Run {
  const node = run.map.find((item) => item.id === run.at);
  const stock = node?.shop?.cards ?? [];
  const at = stock.indexOf(id);
  if (run.gold < PRICES.card || !CARD_MAP[id] || at < 0) return run;
  const cards = stock.filter((_, index) => index !== at);
  const map = run.map.map((item) => (item.id === run.at && item.shop ? { ...item, shop: { ...item.shop, cards } } : item));
  return { ...run, gold: run.gold - PRICES.card, map, deck: [...run.deck, { uid: `s${run.deck.length}-${id}-${run.gold}`, id, plus: 0 }] };
}

export function buyRelic(run: Run): Run {
  const node = run.map.find((item) => item.id === run.at);
  const id = node?.shop?.relic;
  if (!id || run.gold < PRICES.relic || run.relics.includes(id)) return run;
  if (id === "crown" && run.relics.includes("dragon-heart")) return run;
  if (id === "dragon-heart" && run.relics.includes("crown")) return run;
  return grantRelic({ ...run, gold: run.gold - PRICES.relic }, id);
}

export function removeCard(run: Run, uid: string): Run {
  if (run.gold < PRICES.remove || run.deck.length < 6) return run;
  if (!run.deck.some((card) => card.uid === uid)) return run;
  const next: Run = { ...run, gold: run.gold - PRICES.remove, deck: run.deck.filter((card) => card.uid !== uid) };
  if (!next.relics.includes("mimic")) return next;
  return { ...next, maxHp: next.maxHp + 8 };
}

export function healShop(run: Run): Run {
  if (run.gold < PRICES.heal) return run;
  return { ...run, gold: run.gold - PRICES.heal, hp: Math.min(run.maxHp, run.hp + 20) };
}

export function leaveShop(run: Run): Run {
  return finishRoom(run, say("The merchant nods.", "De handelaar knikt."));
}

export function upgradeCard(run: Run, uid: string): Run {
  if (run.gold < PRICES.upgrade) return run;
  return {
    ...run,
    gold: run.gold - PRICES.upgrade,
    deck: run.deck.map((card) => (card.uid === uid && card.plus < 6 ? { ...card, plus: card.plus + 3 } : card)),
  };
}

export function eventChoice(run: Run, choice: string): Run {
  const next = clone(run);
  const event = next.event;
  if (event === "dragon") {
    if (choice === "steal") {
      const lucky = roll(next) > 0.45;
      if (lucky) return finishRoom({ ...next, gold: next.gold + 35 }, say("A handful of quiet gold.", "Een handvol stil goud."));
      return {
        ...next,
        gold: next.gold + 15,
        phase: "battle",
        battle: startBattle(next, ["drake"]),
        notice: say("The drake wakes.", "Het draakje wordt wakker."),
      };
    }
    if (choice === "food") return finishRoom({ ...next, hp: Math.min(next.maxHp, next.hp + 12) }, say("It eats and goes back to sleep.", "Het eet en slaapt verder."));
    if (choice === "wake") return { ...next, phase: "battle", battle: startBattle(next, ["drake"]) };
    return finishRoom(next, say("You leave the sleeper.", "Je laat de slaper liggen."));
  }
  if (event === "merchant") {
    if (choice === "trade" && next.deck.length >= 8) {
      const cut = shuffle(next.deck, next).slice(0, 3).map((card) => card.uid);
      const relic = offerRelic(next);
      return finishRoom(
        grantRelic({ ...next, deck: next.deck.filter((card) => !cut.includes(card.uid)) }, relic),
        say("Three cards for a sealed relic.", "Drie kaarten voor een verzegeld relikwie."),
      );
    }
    return finishRoom(next, say("You keep your cards.", "Je houdt je kaarten."));
  }
  if (event === "restaurant") {
    if (choice === "meal" && next.gold >= 12) {
      return finishRoom(
        { ...next, gold: next.gold - 12, hp: Math.min(next.maxHp, next.hp + 16) },
        say("The dumplings clocked out early, but they were good.", "De dumplings klokten vroeg uit, maar ze waren goed."),
      );
    }
    if (choice === "help") {
      return finishRoom(
        { ...next, deck: [...next.deck, { uid: `dump-${next.deck.length}`, id: "dumpling", plus: 0 }] },
        say("The chef hands you a guard of dough.", "De kok geeft je een wacht van deeg."),
      );
    }
    if (choice === "challenge") return { ...next, phase: "battle", battle: startBattle(next, ["regular"]) };
    return finishRoom({ ...next, gold: next.gold + 8 }, say("Tips were left under a plate.", "Fooi lag onder een bord."));
  }
  if (event === "portrait") {
    if (choice === "take") {
      const maxHp = Math.max(30, next.maxHp - 8);
      return finishRoom(
        { ...next, maxHp, hp: Math.min(next.hp, maxHp), deck: [...next.deck, { uid: `future-${next.deck.length}`, id: "future", plus: 0 }] },
        say("Your older self lends you a slash.", "Je oudere zelf leent je een houw."),
      );
    }
    return finishRoom(next, say("You leave the portrait staring.", "Je laat het portret staren."));
  }
  if (event === "door" && choice === "trim" && next.deck.length >= 8) {
    const cut = shuffle(next.deck, next).slice(0, 3).map((card) => card.uid);
    const deck = next.deck.filter((card) => !cut.includes(card.uid));
    const trimmed = { ...next, deck };
    if (deck.length === 7) {
      const relic = pick(trimmed, ["hourglass", "pocket", "bell"] as RelicId[]);
      return finishRoom(
        grantRelic(trimmed, relic),
        say("Exactly seven cards. The door agrees.", "Precies zeven kaarten. De deur stemt toe."),
      );
    }
    return finishRoom(trimmed, say("Three cards burn. The door wanted seven.", "Drie kaarten branden. De deur wilde zeven."));
  }
  if (choice === "try") {
    if (next.gold === 0 && !next.relics.includes("last-coin")) {
      return finishRoom(grantRelic(next, "last-coin"), say("An empty wallet opens the door.", "Een lege beurs opent de deur."));
    }
    if (next.deck.length === 7) {
      return finishRoom(
        grantRelic(next, pick(next, ["hourglass", "pocket", "bell"] as RelicId[])),
        say("Exactly seven cards. The door agrees.", "Precies zeven kaarten. De deur stemt toe."),
      );
    }
    if (next.companion === "lotil") return finishRoom(grantRelic(next, "banner"), say("Lotil knows this door.", "Lotil kent deze deur."));
    return finishRoom({ ...next, gold: next.gold + 8 }, say("A bonus door, not a dead end.", "Een extra deur, geen doodlopende weg."));
  }
  return finishRoom(next, say("You pass the door.", "Je loopt de deur voorbij."));
}

export function merchantOffer(run: Run): CardInst[] {
  if (run.deck.length < 3) return [];
  const next = clone(run);
  return shuffle(next.deck, next).slice(0, 3);
}

export function aim(battle: Battle, index: number): Battle {
  const next = clone(battle);
  if (!living(next)[index]) return battle;
  next.target = index;
  return next;
}

export function setLang(run: Run, lang: Lang): Run {
  return { ...run, lang, battle: run.battle ? { ...run.battle, lang } : null };
}

export function noteBattleWinGold(run: Run) {
  return run;
}

export function disciplineName(id: Discipline | null, lang: Lang) {
  return text(DISCIPLINES.find((item) => item.id === id)?.name ?? say("Walker", "Wandelaar"), lang);
}

export function companionName(id: CompanionId | null, lang: Lang) {
  return text(COMPANIONS.find((item) => item.id === id)?.name ?? say("None", "Geen"), lang);
}

export function cardDef(id: string) {
  return CARD_MAP[id];
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

export function publicDeckSize(run: Run) {
  return run.deck.length;
}
