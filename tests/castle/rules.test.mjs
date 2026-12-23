// src/castle/engine.test.ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";

// src/castle/data.ts
var CARDS = [
  { id: "slash", name: { en: "Quick Slash", nl: "Snelle houw" }, text: { en: "Deal 8.", nl: "Doe 8 schade." }, cost: 1, type: "attack", rarity: "common", echo: true, effect: { k: "hit", n: 8 } },
  { id: "guard", name: { en: "Iron Guard", nl: "IJzeren wacht" }, text: { en: "Gain 10 armour.", nl: "Krijg 10 pantser." }, cost: 1, type: "skill", rarity: "common", echo: true, effect: { k: "block", n: 10 } },
  { id: "twin", name: { en: "Twin Strike", nl: "Dubbele slag" }, text: { en: "Deal 4 twice.", nl: "Doe twee keer 4." }, cost: 1, type: "attack", rarity: "common", echo: true, effect: { k: "hit", n: 4, times: 2 } },
  { id: "draw", name: { en: "Adrenaline", nl: "Adrenaline" }, text: { en: "Draw 2. Gain 1 energy. Exhaust.", nl: "Trek 2. Krijg 1 energie. Uitputten." }, cost: 0, type: "skill", rarity: "uncommon", exhaust: true, echo: false, effect: { k: "draw", n: 2, energy: 1 } },
  { id: "flame", name: { en: "Flame Blade", nl: "Vlammenzwaard" }, text: { en: "Deal 15. Apply 3 burn.", nl: "Doe 15. Geef 3 brand." }, cost: 2, type: "spell", rarity: "uncommon", echo: true, effect: { k: "hit", n: 15, burn: 3 } },
  { id: "execute", name: { en: "Execution", nl: "Vonnissen" }, text: { en: "Deal 10. Triple below 25% health.", nl: "Doe 10. Drie keer onder 25% leven." }, cost: 2, type: "attack", rarity: "rare", echo: true, effect: { k: "execute", n: 10 } },
  { id: "mirror", name: { en: "Mirror Shield", nl: "Spiegel schild" }, text: { en: "Reflect the next attack.", nl: "Kaats de volgende aanval terug." }, cost: 2, type: "skill", rarity: "rare", echo: true, effect: { k: "mirror" } },
  { id: "offer", name: { en: "Blood Offering", nl: "Bloedoffer" }, text: { en: "Lose 5 health. Gain 2 energy. Exhaust.", nl: "Verlies 5 leven. Krijg 2 energie. Uitputten." }, cost: 0, type: "skill", rarity: "uncommon", exhaust: true, echo: false, effect: { k: "offer" } },
  { id: "moon", name: { en: "Moonlight Slash", nl: "Maanhouw" }, text: { en: "Deal 7. Deal 5 more if an Echo is stored.", nl: "Doe 7. Doe 5 extra met een Echo." }, cost: 1, type: "attack", rarity: "uncommon", discipline: "ronin", echo: true, effect: { k: "hit", n: 7 } },
  { id: "counter", name: { en: "Perfect Counter", nl: "Perfecte tegenzet" }, text: { en: "Gain 8 armour and 2 strength.", nl: "Krijg 8 pantser en 2 kracht." }, cost: 1, type: "skill", rarity: "uncommon", discipline: "ronin", echo: true, effect: { k: "block", n: 8 } },
  { id: "petals", name: { en: "Thousand Petals", nl: "Duizend blaadjes" }, text: { en: "Deal 3 three times.", nl: "Doe drie keer 3." }, cost: 1, type: "attack", rarity: "uncommon", discipline: "ronin", echo: true, effect: { k: "hit", n: 3, times: 3 } },
  { id: "dance", name: { en: "Blade Dance", nl: "Zwaarddans" }, text: { en: "Deal 6 twice.", nl: "Doe twee keer 6." }, cost: 2, type: "attack", rarity: "rare", discipline: "ronin", echo: true, effect: { k: "hit", n: 6, times: 2 } },
  { id: "silent", name: { en: "Silent Execution", nl: "Stille vonnis" }, text: { en: "Deal 14.", nl: "Doe 14 schade." }, cost: 2, type: "attack", rarity: "rare", discipline: "ronin", echo: true, effect: { k: "hit", n: 14 } },
  { id: "ember", name: { en: "Ember Seed", nl: "Vonkenzaad" }, text: { en: "Deal 6. Apply 2 burn.", nl: "Doe 6. Geef 2 brand." }, cost: 1, type: "spell", rarity: "common", discipline: "pyro", echo: true, effect: { k: "hit", n: 6, burn: 2 } },
  { id: "solar", name: { en: "Solar Flare", nl: "Zonnevlam" }, text: { en: "Deal 5. Deal 8 more if the target burns.", nl: "Doe 5. Doe 8 extra als het doel brandt." }, cost: 1, type: "spell", rarity: "uncommon", discipline: "pyro", echo: true, effect: { k: "flare", n: 5, bonus: 8 } },
  { id: "wild", name: { en: "Wildfire", nl: "Veldbrand" }, text: { en: "Deal 4. Apply 3 burn.", nl: "Doe 4. Geef 3 brand." }, cost: 1, type: "spell", rarity: "uncommon", discipline: "pyro", echo: true, effect: { k: "hit", n: 4, burn: 3 } },
  { id: "pact", name: { en: "Infernal Pact", nl: "Helleg pact" }, text: { en: "Lose 4 health. Gain 2 strength.", nl: "Verlies 4 leven. Krijg 2 kracht." }, cost: 1, type: "spell", rarity: "rare", discipline: "pyro", echo: false, effect: { k: "pact" } },
  { id: "meteor", name: { en: "Meteor Shower", nl: "Meteorenzwerm" }, text: { en: "Deal 20. Apply 4 burn.", nl: "Doe 20. Geef 4 brand." }, cost: 3, type: "spell", rarity: "rare", discipline: "pyro", echo: true, effect: { k: "hit", n: 20, burn: 4 } },
  { id: "crimson", name: { en: "Crimson Edge", nl: "Karmozijnrand" }, text: { en: "Deal 6. Heal 2.", nl: "Doe 6. Genees 2." }, cost: 1, type: "attack", rarity: "common", discipline: "blood", echo: true, effect: { k: "edge", n: 6, heal: 2 } },
  { id: "price", name: { en: "Blood Price", nl: "Bloedprijs" }, text: { en: "Lose 3 health. Gain 2 strength.", nl: "Verlies 3 leven. Krijg 2 kracht." }, cost: 1, type: "skill", rarity: "uncommon", discipline: "blood", echo: false, effect: { k: "pact" } },
  { id: "stand", name: { en: "Last Stand", nl: "Laatste stelling" }, text: { en: "Gain 8 armour. If you are below half, also deal 8.", nl: "Krijg 8 pantser. Onder half leven ook 8 schade." }, cost: 1, type: "skill", rarity: "uncommon", discipline: "blood", echo: true, effect: { k: "last" } },
  { id: "vow", name: { en: "Grave Vow", nl: "Grafgelofte" }, text: { en: "Deal 12. Heal 4 if you lost health this turn.", nl: "Doe 12. Genees 4 als je deze beurt leven verloor." }, cost: 2, type: "attack", rarity: "rare", discipline: "blood", echo: true, effect: { k: "hit", n: 12 } },
  { id: "pack", name: { en: "Pack Call", nl: "Roep de roedel" }, text: { en: "Your companion deals 8.", nl: "Je metgezel doet 8." }, cost: 1, type: "skill", rarity: "common", discipline: "beast", echo: true, effect: { k: "companion", n: 8 } },
  { id: "vine", name: { en: "Vine Guard", nl: "Rankenwacht" }, text: { en: "Gain 7 armour. Heal 3.", nl: "Krijg 7 pantser. Genees 3." }, cost: 1, type: "skill", rarity: "common", discipline: "beast", echo: true, effect: { k: "heal", n: 3, block: 7 } },
  { id: "fang", name: { en: "Shared Fang", nl: "Gedeelde tand" }, text: { en: "Deal 6. Companion deals 4.", nl: "Doe 6. Metgezel doet 4." }, cost: 1, type: "attack", rarity: "uncommon", discipline: "beast", echo: true, effect: { k: "hit", n: 6 } },
  { id: "evolve", name: { en: "Brief Evolution", nl: "Korte evolutie" }, text: { en: "Companion hits 3 harder for this fight.", nl: "Metgezel slaat 3 harder deze strijd." }, cost: 2, type: "skill", rarity: "rare", discipline: "beast", echo: false, effect: { k: "evolve" } },
  { id: "future", name: { en: "Future Slash", nl: "Toekomstige houw" }, text: { en: "Deal 14.", nl: "Doe 14 schade." }, cost: 1, type: "attack", rarity: "rare", echo: true, effect: { k: "hit", n: 14 } },
  { id: "dumpling", name: { en: "Dumpling Guard", nl: "Dumplingwacht" }, text: { en: "Gain 12 armour.", nl: "Krijg 12 pantser." }, cost: 1, type: "skill", rarity: "common", echo: true, effect: { k: "block", n: 12 } }
];
var CARD_MAP = Object.fromEntries(CARDS.map((card) => [card.id, card]));
var RELICS = [
  { id: "dragon-heart", name: { en: "Dragon Heart", nl: "Drakenhart" }, text: { en: "Every 10th hit deals five times damage.", nl: "Elke 10e treffer doet vijf keer schade." } },
  { id: "phoenix", name: { en: "Phoenix Feather", nl: "Feniksveer" }, text: { en: "Survive one fatal blow this expedition.", nl: "Overleef \xE9\xE9n dodelijke klap deze tocht." } },
  { id: "hourglass", name: { en: "Forgotten Hourglass", nl: "Vergeten zandloper" }, text: { en: "Repeat the last action once each battle.", nl: "Herhaal de laatste actie \xE9\xE9n keer per gevecht." } },
  { id: "pouch", name: { en: "Bottomless Pouch", nl: "Bodemloze buidel" }, text: { en: "Keep up to 2 energy.", nl: "Bewaar tot 2 energie." } },
  { id: "banner", name: { en: "Royal Banner", nl: "Koninklijke banier" }, text: { en: "Companion hits 3 harder. Lotil starts each turn with 6 armour.", nl: "Metgezel slaat 3 harder. Lotil begint elke beurt met 6 pantser." } },
  { id: "crown", name: { en: "Glass Crown", nl: "Glazen kroon" }, text: { en: "Double hit damage. Lower max health by 25%.", nl: "Dubbele trefferschade. Max leven \u221225%." } },
  { id: "bell", name: { en: "Thunder Bell", nl: "Donderbel" }, text: { en: "Every 4th card calls a lightning bolt.", nl: "Elke 4e kaart roept bliksem." } },
  { id: "pocket", name: { en: "Pocket Dimension", nl: "Zakdimensie" }, text: { en: "Keep unplayed cards.", nl: "Bewaar ongebruikte kaarten." } },
  { id: "last-coin", name: { en: "The Last Coin", nl: "De laatste munt" }, text: { en: "While you have no gold, gain 3 strength.", nl: "Zonder goud krijg je 3 kracht." } },
  { id: "mimic", name: { en: "Hungry Mimic", nl: "Hongerige mimic" }, text: { en: "A removed card raises max health by 8.", nl: "Een verwijderde kaart geeft 8 max leven." } }
];
var RELIC_MAP = Object.fromEntries(RELICS.map((relic) => [relic.id, relic]));
var DISCIPLINES = [
  { id: "ronin", name: { en: "Ronin", nl: "Ronin" }, blurb: { en: "An echoed strike swings a second time.", nl: "Een ge\xEBchode houw slaat een tweede keer." }, deck: ["slash", "slash", "slash", "guard", "guard", "twin", "moon", "counter", "petals", "draw"], maxHp: 70 },
  { id: "pyro", name: { en: "Pyromancer", nl: "Vuurmagi\xEBr" }, blurb: { en: "An echoed fire spreads burn.", nl: "Een ge\xEBchood vuur verspreidt brand." }, deck: ["slash", "slash", "guard", "guard", "ember", "ember", "solar", "flame", "wild", "draw"], maxHp: 64 },
  { id: "blood", name: { en: "Blood Knight", nl: "Bloedridder" }, blurb: { en: "Releasing an Echo mends some of the cost.", nl: "Een Echo loslaten heelt een deel van de prijs." }, deck: ["slash", "slash", "guard", "guard", "crimson", "crimson", "price", "offer", "stand", "twin"], maxHp: 78 },
  { id: "beast", name: { en: "Beastmaster", nl: "Beestmeester" }, blurb: { en: "Your companion copies a released Echo.", nl: "Je metgezel kopieert een losgelaten Echo." }, deck: ["slash", "slash", "guard", "guard", "pack", "pack", "fang", "vine", "draw", "twin"], maxHp: 72 }
];
var ENEMIES = [
  { id: "armour", name: { en: "Restless Armour", nl: "Onrustig harnas" }, hp: 28, pattern: [{ k: "attack", n: 8 }, { k: "block", n: 8 }] },
  { id: "banner", name: { en: "Torn Banner", nl: "Gescheurde banier" }, hp: 22, pattern: [{ k: "burn", n: 2, hit: 6 }, { k: "attack", n: 9 }] },
  { id: "shade", name: { en: "Portrait Shade", nl: "Portretschaduw" }, hp: 18, pattern: [{ k: "attack", n: 7 }, { k: "attack", n: 7 }] },
  { id: "sprite", name: { en: "Chandelier Sprite", nl: "Kroonluchtergeest" }, hp: 16, pattern: [{ k: "attack", n: 4, times: 2 }, { k: "block", n: 6 }] },
  { id: "drake", name: { en: "Gold Drake", nl: "Gouden draakje" }, hp: 24, pattern: [{ k: "attack", n: 9 }, { k: "attack", n: 6 }] },
  { id: "regular", name: { en: "Kitchen Regular", nl: "Vaste gast" }, hp: 26, pattern: [{ k: "attack", n: 7 }, { k: "block", n: 7 }] },
  { id: "squire", name: { en: "Hollow Squire", nl: "Holle schildknaap" }, hp: 42, elite: true, pattern: [{ k: "attack", n: 12 }, { k: "block", n: 10 }, { k: "attack", n: 8, times: 2 }] },
  { id: "commander", name: { en: "Hollow Commander", nl: "Holle bevelhebber" }, hp: 68, boss: true, pattern: [{ k: "attack", n: 11 }, { k: "block", n: 10 }, { k: "attack", n: 14 }] }
];
var ENEMY_MAP = Object.fromEntries(ENEMIES.map((enemy) => [enemy.id, enemy]));
var BOSS_PHASE = [{ k: "attack", n: 8, times: 2 }, { k: "attack", n: 16 }];

// src/castle/engine.ts
var RULES_VERSION = 2;
var PRICES = { card: 25, relic: 50, remove: 25, heal: 15, upgrade: 40 };
function dailySeed(day = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) {
  let hash = 2166136261;
  for (let i = 0; i < day.length; i += 1) hash = Math.imul(hash ^ day.charCodeAt(i), 16777619);
  return hash >>> 0 || 1;
}
function rngNext(state) {
  let a = state >>> 0;
  a = a + 1831565813 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  const value = ((t ^ t >>> 14) >>> 0) / 4294967296;
  return { value, state: a >>> 0 };
}
function roll(run) {
  const next = rngNext(run.rng || 1);
  run.rng = next.state;
  return next.value;
}
function pick(run, list) {
  return list[Math.floor(roll(run) * list.length)];
}
function shuffle(list, run) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(roll(run) * (i + 1));
    const swap = copy[i];
    copy[i] = copy[j];
    copy[j] = swap;
  }
  return copy;
}
function say(en, nl) {
  return { en, nl };
}
function text(line, lang) {
  return line[lang];
}
function createRun(seed, daily, lang) {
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
    cause: null
  };
}
function chooseClass(run, id) {
  const job = DISCIPLINES.find((item) => item.id === id);
  if (!job) return run;
  return { ...run, discipline: id, maxHp: job.maxHp, hp: job.maxHp, phase: "friend" };
}
function chooseCompanion(run, id) {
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
function buildMap(run) {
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
      event
    },
    {
      id: "shop",
      kind: "shop",
      name: say("Merchant", "Handelaar"),
      next: ["boss"],
      done: false,
      shop: { cards: shuffle(offerPool(run.discipline), run).slice(0, 3), relic: offerRelic(run) }
    },
    { id: "boss", kind: "boss", name: say("Hollow Commander", "Holle bevelhebber"), next: [], done: false, enemies: ["commander"] }
  ];
}
function offerPool(discipline) {
  return Object.values(CARD_MAP).filter((card) => !card.discipline || card.discipline === discipline).map((card) => card.id);
}
function relicPool(run) {
  let pool = RELICS.map((relic) => relic.id).filter((id) => !run.relics.includes(id));
  if (run.relics.includes("crown")) pool = pool.filter((id) => id !== "dragon-heart");
  if (run.relics.includes("dragon-heart")) pool = pool.filter((id) => id !== "crown");
  return pool;
}
function offerRelic(run) {
  const pool = relicPool(run);
  return pick(run, pool.length ? pool : RELICS.map((relic) => relic.id));
}
function relicDraft(run, n) {
  return shuffle(relicPool(run), run).slice(0, n);
}
function openNodes(run) {
  const here = run.map.find((node) => node.id === run.at);
  if (!here) return [];
  return run.map.filter((node) => here.next.includes(node.id) && !node.done);
}
function enterNode(run, id) {
  if (!openNodes(run).some((node2) => node2.id === id)) return run;
  const node = run.map.find((item) => item.id === id);
  if (!node) return run;
  const next = { ...run, at: id, notice: null, reward: null, relicChoices: null, event: node.event ?? null };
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
      "E\xE9n relikwie uit de kast, daarna \xE9\xE9n spreuk. Je mag beide weigeren. De kraam is beneden."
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
function offerPurse(run) {
  if (run.phase !== "room" || run.gold <= 0) return run;
  const spent = run.gold;
  return finishRoom(
    { ...run, gold: 0 },
    say(`The fire eats ${spent} gold. An empty purse is a kind of key.`, `Het vuur eet ${spent} goud. Een lege beurs is een soort sleutel.`)
  );
}
function restHere(run) {
  const heal = Math.max(8, Math.round(run.maxHp * 0.3));
  return finishRoom({ ...run, hp: Math.min(run.maxHp, run.hp + heal) }, say(`You mend ${heal}.`, `Je heelt ${heal}.`));
}
function finishRoom(run, notice) {
  const map = run.map.map((node) => node.id === run.at ? { ...node, done: true } : node);
  return { ...run, map, phase: "map", notice, stats: { ...run.stats, rooms: run.stats.rooms + 1 }, battle: null };
}
function startBattle(run, enemyIds) {
  const bag = { rng: run.rng };
  const draw2 = shuffle(
    run.deck.map((card) => ({ ...card })),
    bag
  );
  const battle = {
    lang: run.lang,
    discipline: run.discipline ?? "ronin",
    companion: run.companion ?? "lampio",
    companionPower: run.relics.includes("banner") ? 3 : 0,
    hp: run.hp,
    maxHp: run.maxHp,
    block: 0,
    energy: 0,
    strength: run.relics.includes("last-coin") && run.gold === 0 ? 3 : 0,
    reflect: false,
    burn: 0,
    echo: null,
    hand: [],
    draw: draw2,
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
    stats: { damage: 0, biggest: 0, taken: 0, cards: {}, relics: {} }
  };
  beginTurn(battle);
  const names = battle.enemies.map((enemy) => text(enemy.name, run.lang)).join(", ");
  battle.log.push(say(`${names} shows the next move.`, "De tegenstander toont de volgende zet."));
  return battle;
}
function spawn(id) {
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
    boss: def.boss
  };
}
function intentOf(enemy) {
  return enemy.pattern[enemy.step % enemy.pattern.length] ?? { k: "attack", n: 4 };
}
function beginTurn(battle) {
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
function draw(battle, n) {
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
function living(battle) {
  return battle.enemies.filter((enemy) => enemy.hp > 0);
}
function currentTarget(battle) {
  const alive = living(battle);
  return alive[battle.target] ?? alive[0] ?? null;
}
function playCard(battle, uid, mode) {
  const next = clone(battle);
  if (next.phase !== "player") return { battle: next, error: say("The turn is over.", "De beurt is voorbij.") };
  const index = next.hand.findIndex((card2) => card2.uid === uid);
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
function releaseEcho(battle) {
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
function endTurn(battle) {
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
function resolve(battle, def, plus, fromEcho) {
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
function apply(battle, effect, plus, _fromEcho) {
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
function strike(battle, enemy, amount, attack) {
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
          `Drakenhart vermenigvuldigt treffer ${battle.attackCount}.`
        )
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
function hurt(battle, amount, reflect, source) {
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
function ping(battle, id) {
  battle.stats.relics[id] = (battle.stats.relics[id] ?? 0) + 1;
}
function sweep(battle) {
  if (battle.phase === "lost") return;
  if (living(battle).length === 0) battle.phase = "won";
}
function forecast(battle, uid) {
  const card = battle.hand.find((item) => item.uid === uid);
  const def = card ? CARD_MAP[card.id] : void 0;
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
    hp: played.battle.hp - battle.hp
  };
}
function syncBattle(run, battle) {
  if (battle.phase !== "player") return takeBattle(run, battle);
  return {
    ...run,
    battle,
    hp: battle.hp,
    maxHp: battle.maxHp,
    rng: battle.rng,
    phoenixUsed: run.phoenixUsed || run.relics.includes("phoenix") && !battle.phoenix
  };
}
function takeBattle(run, battle) {
  if (battle.phase !== "player" && run.phase !== "battle") return run;
  const next = {
    ...run,
    hp: battle.hp,
    maxHp: battle.maxHp,
    rng: battle.rng,
    phoenixUsed: run.phoenixUsed || run.relics.includes("phoenix") && !battle.phoenix,
    battle,
    stats: {
      ...run.stats,
      damage: run.stats.damage + 0,
      biggest: Math.max(run.stats.biggest, battle.stats.biggest),
      kills: run.stats.kills,
      bestCard: bestCard(battle.stats.cards) || run.stats.bestCard,
      relicHits: run.stats.relicHits + Object.values(battle.stats.relics).reduce((sum, n) => sum + n, 0)
    }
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
    next.map = next.map.map((item) => item.id === next.at ? { ...item, done: true } : item);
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
      `De elite betaalt ${gold} goud. Neem een relikwie mee naar de kraam, of laat het liggen.`
    );
    return next;
  }
  next.phase = "reward";
  next.rewardTag = "card";
  next.reward = shuffle(offerPool(next.discipline), next).slice(0, 3);
  next.notice = say(`The fight pays ${gold} gold. Take a card or skip.`, `Het gevecht betaalt ${gold} goud. Neem een kaart of sla over.`);
  return next;
}
function bestCard(counts) {
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}
function chooseReward(run, id) {
  let next = { ...run, deck: [...run.deck] };
  if (id && CARD_MAP[id]) {
    next.deck = [...next.deck, { uid: `r${next.deck.length}-${id}`, id, plus: 0 }];
  }
  if (run.at === "boss" && run.result === "win") return next;
  return finishRoom({ ...next, relicChoices: null }, next.notice ?? say("Onward.", "Verder."));
}
function chooseRelic(run, id) {
  let next = { ...run };
  if (id && !next.relics.includes(id)) next = grantRelic(next, id);
  if (next.result === "win") return { ...next, phase: "summary", relicChoices: null };
  const took = Boolean(id && next.relics.includes(id));
  return finishRoom(
    next,
    took ? say("The relic is yours.", "Het relikwie is van jou.") : say("You leave the relic.", "Je laat het relikwie liggen.")
  );
}
function grantRelic(run, id) {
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
function buyRelic(run) {
  const node = run.map.find((item) => item.id === run.at);
  const id = node?.shop?.relic;
  if (!id || run.gold < PRICES.relic || run.relics.includes(id)) return run;
  if (id === "crown" && run.relics.includes("dragon-heart")) return run;
  if (id === "dragon-heart" && run.relics.includes("crown")) return run;
  return grantRelic({ ...run, gold: run.gold - PRICES.relic }, id);
}
function removeCard(run, uid) {
  if (run.gold < PRICES.remove || run.deck.length < 6) return run;
  if (!run.deck.some((card) => card.uid === uid)) return run;
  const next = { ...run, gold: run.gold - PRICES.remove, deck: run.deck.filter((card) => card.uid !== uid) };
  if (!next.relics.includes("mimic")) return next;
  return { ...next, maxHp: next.maxHp + 8 };
}
function healShop(run) {
  if (run.gold < PRICES.heal) return run;
  return { ...run, gold: run.gold - PRICES.heal, hp: Math.min(run.maxHp, run.hp + 20) };
}
function eventChoice(run, choice) {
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
        notice: say("The drake wakes.", "Het draakje wordt wakker.")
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
        say("Three cards for a sealed relic.", "Drie kaarten voor een verzegeld relikwie.")
      );
    }
    return finishRoom(next, say("You keep your cards.", "Je houdt je kaarten."));
  }
  if (event === "restaurant") {
    if (choice === "meal" && next.gold >= 12) {
      return finishRoom(
        { ...next, gold: next.gold - 12, hp: Math.min(next.maxHp, next.hp + 16) },
        say("The dumplings clocked out early, but they were good.", "De dumplings klokten vroeg uit, maar ze waren goed.")
      );
    }
    if (choice === "help") {
      return finishRoom(
        { ...next, deck: [...next.deck, { uid: `dump-${next.deck.length}`, id: "dumpling", plus: 0 }] },
        say("The chef hands you a guard of dough.", "De kok geeft je een wacht van deeg.")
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
        say("Your older self lends you a slash.", "Je oudere zelf leent je een houw.")
      );
    }
    return finishRoom(next, say("You leave the portrait staring.", "Je laat het portret staren."));
  }
  if (event === "door" && choice === "trim" && next.deck.length >= 8) {
    const cut = shuffle(next.deck, next).slice(0, 3).map((card) => card.uid);
    const deck = next.deck.filter((card) => !cut.includes(card.uid));
    const trimmed = { ...next, deck };
    if (deck.length === 7) {
      const relic = pick(trimmed, ["hourglass", "pocket", "bell"]);
      return finishRoom(
        grantRelic(trimmed, relic),
        say("Exactly seven cards. The door agrees.", "Precies zeven kaarten. De deur stemt toe.")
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
        grantRelic(next, pick(next, ["hourglass", "pocket", "bell"])),
        say("Exactly seven cards. The door agrees.", "Precies zeven kaarten. De deur stemt toe.")
      );
    }
    if (next.companion === "lotil") return finishRoom(grantRelic(next, "banner"), say("Lotil knows this door.", "Lotil kent deze deur."));
    return finishRoom({ ...next, gold: next.gold + 8 }, say("A bonus door, not a dead end.", "Een extra deur, geen doodlopende weg."));
  }
  return finishRoom(next, say("You pass the door.", "Je loopt de deur voorbij."));
}
function clone(value) {
  return structuredClone(value);
}

// src/castle/engine.test.ts
function ready(seed = 1) {
  return chooseCompanion(chooseClass(createRun(seed, false, "en"), "ronin"), "lampio");
}
function twinBattle(relics, attackCount = 9) {
  const run = { ...ready(), relics };
  const started = startBattle(run, ["shade"]);
  return {
    ...started,
    relics,
    attackCount,
    energy: 3,
    block: 0,
    strength: 0,
    hand: [{ uid: "twin-1", id: "twin", plus: 0 }],
    lastStrikes: [],
    enemies: started.enemies.map((enemy) => ({ ...enemy, hp: 100, maxHp: 100, block: 0, burn: 0 }))
  };
}
function reaches(run, from, goal) {
  const seen = /* @__PURE__ */ new Set();
  const walk = (id) => {
    if (seen.has(id)) return false;
    seen.add(id);
    if (id === goal) return true;
    const node = run.map.find((item) => item.id === id);
    return Boolean(node?.next.some(walk));
  };
  return walk(from);
}
describe("dragon heart", () => {
  it("multiplies the tenth hit of Twin Strike and agrees after reload", () => {
    const battle = twinBattle(["dragon-heart"]);
    const preview = forecast(battle, "twin-1");
    const played = playCard(battle, "twin-1", "play").battle;
    assert.ok(preview);
    assert.deepEqual(preview.strikes, played.lastStrikes);
    assert.deepEqual(
      played.lastStrikes.map((hit) => ({ index: hit.index, amount: hit.amount, dragon: hit.dragon })),
      [
        { index: 10, amount: 20, dragon: true },
        { index: 11, amount: 4, dragon: false }
      ]
    );
    assert.equal(preview.damage, 24);
    assert.equal(preview.through, 24);
    assert.equal(preview.dragon, true);
    assert.equal(played.enemies[0]?.hp, 76);
    assert.equal(played.attackCount, 11);
    assert.match(played.log.map((line) => line.en).join("\n"), /hit 10/);
    assert.equal(battle.attackCount, 9);
    assert.equal(battle.enemies[0]?.hp, 100);
    const reloaded = JSON.parse(JSON.stringify(played));
    assert.equal(reloaded.enemies[0]?.hp, 76);
    assert.equal(reloaded.attackCount, 11);
    assert.equal(reloaded.lastStrikes[0]?.dragon, true);
    assert.equal(reloaded.lastStrikes[1]?.dragon, false);
    assert.match(reloaded.log.map((line) => line.en).join("\n"), /hit 10/);
  });
  it("applies Glass Crown before the fivefold hit", () => {
    const battle = twinBattle(["dragon-heart", "crown"]);
    const played = playCard(battle, "twin-1", "play").battle;
    assert.deepEqual(
      played.lastStrikes.map((hit) => hit.amount),
      [40, 8]
    );
  });
});
describe("echo and armour", () => {
  it("stores a slash, refuses a second echo, then releases it", () => {
    const run = ready();
    const started = startBattle(run, ["shade"]);
    const battle = {
      ...started,
      energy: 3,
      block: 0,
      hand: [
        { uid: "s", id: "slash", plus: 0 },
        { uid: "g", id: "guard", plus: 0 }
      ],
      enemies: started.enemies.map((enemy) => ({ ...enemy, hp: 40, maxHp: 40, block: 0 }))
    };
    const stored = playCard(battle, "s", "store");
    assert.equal(stored.error, void 0);
    assert.equal(stored.battle.echo?.id, "slash");
    assert.equal(stored.battle.enemies[0]?.hp, 40);
    const denied = playCard(stored.battle, "g", "store");
    assert.ok(denied.error);
    assert.equal(denied.battle.echo?.id, "slash");
    const released = releaseEcho(stored.battle).battle;
    assert.equal(released.echo, null);
    assert.equal(released.enemies[0]?.hp, 28);
  });
  it("lets armour stop the announced hit", () => {
    const run = ready();
    const started = startBattle(run, ["armour"]);
    const battle = {
      ...started,
      energy: 3,
      block: 0,
      hp: 50,
      hand: [{ uid: "g", id: "guard", plus: 0 }],
      enemies: started.enemies.map((enemy) => ({ ...enemy, pattern: [{ k: "attack", n: 8 }], step: 0 }))
    };
    const guarded = playCard(battle, "g", "play").battle;
    const after = endTurn(guarded);
    assert.equal(after.hp, 50);
    assert.equal(after.phase, "player");
  });
});
describe("map and rewards", () => {
  it("reaches the commander from both doors and keeps the mystery on the way", () => {
    const run = ready();
    assert.equal(reaches(run, "rest", "boss"), true);
    assert.equal(reaches(run, "fight", "boss"), true);
    assert.equal(reaches(run, "rest", "event"), true);
    assert.ok(run.map.some((node) => node.next.includes("event")));
  });
  it("counts a room once and does not grant the mimic by removing a card", () => {
    let run = ready();
    run = enterNode(run, "fight");
    assert.equal(run.phase, "battle");
    assert.ok(run.battle);
    let battle = run.battle;
    for (let i = 0; i < 80 && battle.phase === "player"; i += 1) {
      const card = battle.hand.find((item) => {
        const def = CARD_MAP[item.id];
        return def && def.cost <= battle.energy && (def.effect.k === "hit" || def.effect.k === "execute" || def.type === "spell");
      });
      if (card) battle = playCard(battle, card.uid, "play").battle;
      else battle = endTurn(battle);
    }
    assert.equal(battle.phase, "won");
    run = takeBattle(run, battle);
    assert.equal(run.phase, "reward");
    assert.equal(run.stats.rooms, 0);
    run = chooseReward(run, null);
    assert.equal(run.stats.rooms, 1);
    const uid = run.deck[0]?.uid;
    assert.ok(uid);
    const stripped = removeCard({ ...run, gold: 40 }, uid);
    assert.deepEqual(stripped.relics, []);
    assert.equal(stripped.maxHp, run.maxHp);
    const fed = removeCard({ ...stripped, gold: 40, relics: ["mimic"] }, stripped.deck[0]?.uid ?? "");
    assert.deepEqual(fed.relics, ["mimic"]);
    assert.equal(fed.maxHp, stripped.maxHp + 8);
  });
  it("keeps a reloaded hand identical to the live one", () => {
    let run = enterNode(ready(8), "fight");
    assert.ok(run.battle);
    const first = run.battle.hand.find((card) => CARD_MAP[card.id]?.cost <= run.battle.energy);
    assert.ok(first);
    const step = playCard(run.battle, first.uid, "play").battle;
    run = syncBattle(run, step);
    const saved = JSON.parse(JSON.stringify(run));
    assert.deepEqual(saved.battle?.hand, step.hand);
    assert.deepEqual(saved.battle?.enemies.map((enemy) => enemy.hp), step.enemies.map((enemy) => enemy.hp));
    assert.equal(saved.battle?.energy, step.energy);
  });
  it("opens the impossible door without stranding the player", () => {
    let run = ready();
    run = {
      ...run,
      map: run.map.map((node) => node.id === "event" ? { ...node, event: "door" } : node)
    };
    run = restHere(enterNode(run, "rest"));
    run = enterNode(run, "event");
    assert.equal(run.phase, "event");
    run = eventChoice(run, "try");
    assert.equal(run.phase, "map");
    assert.equal(run.map.find((node) => node.id === "event")?.done, true);
    assert.ok((run.map.find((node) => node.id === "event")?.next.length ?? 0) > 0);
  });
  it("offers a boss relic and returns to the summary", () => {
    let run = enterNode(ready(), "fight");
    run = { ...run, at: "boss" };
    const battle = run.battle;
    assert.ok(battle);
    battle.phase = "won";
    run = takeBattle(run, battle);
    assert.equal(run.result, "win");
    assert.equal(run.relicChoices?.length, 3);
    const relic = run.relicChoices?.[0];
    assert.ok(relic);
    run = chooseRelic(run, relic);
    assert.equal(run.phase, "summary");
    assert.ok(run.relics.includes(relic));
    assert.equal(chooseRelic(run, relic).relics.filter((id) => id === relic).length, 1);
  });
});
describe("purse", () => {
  it("spends a full elite purse down to empty", () => {
    let run = ready();
    run = { ...run, at: "shop", gold: 90, phase: "shop" };
    run = buyRelic(run);
    assert.equal(run.gold, 90 - PRICES.relic);
    assert.equal(run.relics.length, 1);
    const uid = run.deck[0]?.uid;
    assert.ok(uid);
    run = removeCard(run, uid);
    run = healShop(run);
    assert.equal(run.gold, 0);
  });
  it("will not sell the dragon heart to a crowned walker", () => {
    let run = ready();
    run = {
      ...run,
      relics: ["crown"],
      at: "shop",
      gold: 90,
      phase: "shop",
      map: run.map.map(
        (node) => node.id === "shop" && node.shop ? { ...node, shop: { ...node.shop, relic: "dragon-heart" } } : node
      )
    };
    const bought = buyRelic(run);
    assert.equal(bought.gold, 90);
    assert.deepEqual(bought.relics, ["crown"]);
  });
  it("burns a fresh deck down to seven for the door", () => {
    let run = ready();
    run = {
      ...run,
      map: run.map.map((node) => node.id === "event" ? { ...node, event: "door" } : node)
    };
    run = restHere(enterNode(run, "rest"));
    run = enterNode(run, "event");
    assert.equal(run.deck.length, 10);
    run = eventChoice(run, "trim");
    assert.equal(run.deck.length, 7);
    assert.equal(run.phase, "map");
    assert.equal(run.relics.length, 1);
  });
  it("lets an empty purse open the door", () => {
    let run = ready();
    run = {
      ...run,
      map: run.map.map((node) => node.id === "event" ? { ...node, event: "door" } : node)
    };
    run = enterNode(run, "rest");
    run = offerPurse(run);
    assert.equal(run.gold, 0);
    run = enterNode(run, "event");
    run = eventChoice(run, "try");
    assert.ok(run.relics.includes("last-coin"));
  });
  it("gives Lotil six armour when the banner is up", () => {
    const run = { ...chooseCompanion(chooseClass(createRun(3, false, "en"), "ronin"), "lotil"), relics: ["banner"] };
    const battle = startBattle(run, ["shade"]);
    assert.equal(battle.block, 6);
  });
  it("pays the elite in a relic before the stall", () => {
    let run = { ...ready(), at: "fight" };
    run = enterNode(run, "elite");
    assert.equal(run.phase, "battle");
    const battle = run.battle;
    assert.ok(battle);
    battle.phase = "won";
    run = takeBattle(run, battle);
    assert.equal(run.result, null);
    assert.equal(run.rewardTag, "relic");
    assert.equal(run.relicChoices?.length, 3);
    const relic = run.relicChoices?.[0];
    assert.ok(relic);
    run = chooseRelic(run, relic);
    assert.equal(run.phase, "map");
    assert.ok(run.relics.includes(relic));
    assert.ok(openNodes(run).some((node) => node.id === "shop"));
  });
  it("lets the library turn toward the stall or the commander", () => {
    const run = ready();
    const library = run.map.find((node) => node.id === "library");
    assert.ok(library?.next.includes("shop"));
    assert.ok(library?.next.includes("boss"));
  });
});
describe("daily seed", () => {
  it("is stable for a date and local only", () => {
    assert.equal(dailySeed("2026-12-23"), dailySeed("2026-12-23"));
    assert.notEqual(dailySeed("2026-12-23"), dailySeed("2026-12-24"));
  });
});
describe("quiet road", () => {
  it("walks from the fire to a finished expedition", () => {
    let run = ready(11);
    run = restHere(enterNode(run, "rest"));
    run = eventChoice(enterNode(run, "event"), "leave");
    assert.equal(run.phase, "map");
    run = chooseReward(enterNode(run, "library"), null);
    run = enterNode(run, "boss");
    assert.equal(run.phase, "battle");
    assert.equal(run.battle?.enemies[0]?.boss, true);
    let battle = run.battle;
    assert.ok(battle);
    for (let i = 0; i < 120 && battle.phase === "player"; i += 1) {
      const card = battle.hand.find((item) => {
        const def = CARD_MAP[item.id];
        return def && def.cost <= battle.energy && def.effect.k !== "block" && def.effect.k !== "mirror";
      });
      battle = card ? playCard(battle, card.uid, "play").battle : endTurn(battle);
    }
    run = syncBattle(run, battle);
    assert.equal(run.phase, "summary");
    assert.ok(run.cause);
    assert.ok(run.result === "win" || run.result === "lose");
  });
});
