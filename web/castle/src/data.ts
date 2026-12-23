export type Discipline = "ronin" | "pyro" | "blood" | "beast";
export type CompanionId = "lampio" | "lotil" | "kwaki" | "inkra";
export type RelicId =
  | "dragon-heart"
  | "phoenix"
  | "hourglass"
  | "pouch"
  | "banner"
  | "crown"
  | "bell"
  | "pocket"
  | "last-coin"
  | "mimic";
export type Lang = "en" | "nl";
export type Line = { en: string; nl: string };

export type Effect =
  | { k: "hit"; n: number; times?: number; burn?: number }
  | { k: "block"; n: number }
  | { k: "draw"; n: number; energy?: number }
  | { k: "execute"; n: number }
  | { k: "mirror" }
  | { k: "offer" }
  | { k: "pact" }
  | { k: "flare"; n: number; bonus: number }
  | { k: "last" }
  | { k: "companion"; n: number }
  | { k: "heal"; n: number; block?: number }
  | { k: "evolve" }
  | { k: "edge"; n: number; heal: number };

export type CardDef = {
  id: string;
  name: Line;
  text: Line;
  cost: number;
  type: "attack" | "skill" | "spell";
  rarity: "common" | "uncommon" | "rare";
  discipline?: Discipline;
  exhaust?: boolean;
  echo: boolean;
  effect: Effect;
};

export const CARDS: CardDef[] = [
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
  { id: "dumpling", name: { en: "Dumpling Guard", nl: "Dumplingwacht" }, text: { en: "Gain 12 armour.", nl: "Krijg 12 pantser." }, cost: 1, type: "skill", rarity: "common", echo: true, effect: { k: "block", n: 12 } },
];

export const CARD_MAP = Object.fromEntries(CARDS.map((card) => [card.id, card]));

export const RELICS: { id: RelicId; name: Line; text: Line }[] = [
  { id: "dragon-heart", name: { en: "Dragon Heart", nl: "Drakenhart" }, text: { en: "Every 10th hit deals five times damage.", nl: "Elke 10e treffer doet vijf keer schade." } },
  { id: "phoenix", name: { en: "Phoenix Feather", nl: "Feniksveer" }, text: { en: "Survive one fatal blow this expedition.", nl: "Overleef één dodelijke klap deze tocht." } },
  { id: "hourglass", name: { en: "Forgotten Hourglass", nl: "Vergeten zandloper" }, text: { en: "Repeat the last action once each battle.", nl: "Herhaal de laatste actie één keer per gevecht." } },
  { id: "pouch", name: { en: "Bottomless Pouch", nl: "Bodemloze buidel" }, text: { en: "Keep up to 2 energy.", nl: "Bewaar tot 2 energie." } },
  { id: "banner", name: { en: "Royal Banner", nl: "Koninklijke banier" }, text: { en: "Companion hits 3 harder. Lotil starts each turn with 6 armour.", nl: "Metgezel slaat 3 harder. Lotil begint elke beurt met 6 pantser." } },
  { id: "crown", name: { en: "Glass Crown", nl: "Glazen kroon" }, text: { en: "Double hit damage. Lower max health by 25%.", nl: "Dubbele trefferschade. Max leven −25%." } },
  { id: "bell", name: { en: "Thunder Bell", nl: "Donderbel" }, text: { en: "Every 4th card calls a lightning bolt.", nl: "Elke 4e kaart roept bliksem." } },
  { id: "pocket", name: { en: "Pocket Dimension", nl: "Zakdimensie" }, text: { en: "Keep unplayed cards.", nl: "Bewaar ongebruikte kaarten." } },
  { id: "last-coin", name: { en: "The Last Coin", nl: "De laatste munt" }, text: { en: "While you have no gold, gain 3 strength.", nl: "Zonder goud krijg je 3 kracht." } },
  { id: "mimic", name: { en: "Hungry Mimic", nl: "Hongerige mimic" }, text: { en: "A removed card raises max health by 8.", nl: "Een verwijderde kaart geeft 8 max leven." } },
];

export const RELIC_MAP = Object.fromEntries(RELICS.map((relic) => [relic.id, relic]));

export const DISCIPLINES: { id: Discipline; name: Line; blurb: Line; deck: string[]; maxHp: number }[] = [
  { id: "ronin", name: { en: "Ronin", nl: "Ronin" }, blurb: { en: "An echoed strike swings a second time.", nl: "Een geëchode houw slaat een tweede keer." }, deck: ["slash", "slash", "slash", "guard", "guard", "twin", "moon", "counter", "petals", "draw"], maxHp: 70 },
  { id: "pyro", name: { en: "Pyromancer", nl: "Vuurmagiër" }, blurb: { en: "An echoed fire spreads burn.", nl: "Een geëchood vuur verspreidt brand." }, deck: ["slash", "slash", "guard", "guard", "ember", "ember", "solar", "flame", "wild", "draw"], maxHp: 64 },
  { id: "blood", name: { en: "Blood Knight", nl: "Bloedridder" }, blurb: { en: "Releasing an Echo mends some of the cost.", nl: "Een Echo loslaten heelt een deel van de prijs." }, deck: ["slash", "slash", "guard", "guard", "crimson", "crimson", "price", "offer", "stand", "twin"], maxHp: 78 },
  { id: "beast", name: { en: "Beastmaster", nl: "Beestmeester" }, blurb: { en: "Your companion copies a released Echo.", nl: "Je metgezel kopieert een losgelaten Echo." }, deck: ["slash", "slash", "guard", "guard", "pack", "pack", "fang", "vine", "draw", "twin"], maxHp: 72 },
];

export const COMPANIONS: { id: CompanionId; name: Line; blurb: Line }[] = [
  { id: "lampio", name: { en: "Lampio", nl: "Lampio" }, blurb: { en: "Hits you land apply 1 burn.", nl: "Jouw treffers geven 1 brand." } },
  { id: "lotil", name: { en: "Lotil", nl: "Lotil" }, blurb: { en: "Gain 3 armour at the start of your turn.", nl: "Krijg 3 pantser aan het begin van je beurt." } },
  { id: "kwaki", name: { en: "Kwaki", nl: "Kwaki" }, blurb: { en: "Heal 2 at the start of your turn.", nl: "Genees 2 aan het begin van je beurt." } },
  { id: "inkra", name: { en: "Inkra", nl: "Inkra" }, blurb: { en: "Storing an Echo draws a card.", nl: "Een Echo bewaren trekt een kaart." } },
];

export type Intent = { k: "attack"; n: number; times?: number } | { k: "block"; n: number } | { k: "burn"; n: number; hit: number };

export type EnemyDef = {
  id: string;
  name: Line;
  hp: number;
  pattern: Intent[];
  boss?: boolean;
  elite?: boolean;
};

export const ENEMIES: EnemyDef[] = [
  { id: "armour", name: { en: "Restless Armour", nl: "Onrustig harnas" }, hp: 28, pattern: [{ k: "attack", n: 8 }, { k: "block", n: 8 }] },
  { id: "banner", name: { en: "Torn Banner", nl: "Gescheurde banier" }, hp: 22, pattern: [{ k: "burn", n: 2, hit: 6 }, { k: "attack", n: 9 }] },
  { id: "shade", name: { en: "Portrait Shade", nl: "Portretschaduw" }, hp: 18, pattern: [{ k: "attack", n: 7 }, { k: "attack", n: 7 }] },
  { id: "sprite", name: { en: "Chandelier Sprite", nl: "Kroonluchtergeest" }, hp: 16, pattern: [{ k: "attack", n: 4, times: 2 }, { k: "block", n: 6 }] },
  { id: "drake", name: { en: "Gold Drake", nl: "Gouden draakje" }, hp: 24, pattern: [{ k: "attack", n: 9 }, { k: "attack", n: 6 }] },
  { id: "regular", name: { en: "Kitchen Regular", nl: "Vaste gast" }, hp: 26, pattern: [{ k: "attack", n: 7 }, { k: "block", n: 7 }] },
  { id: "squire", name: { en: "Hollow Squire", nl: "Holle schildknaap" }, hp: 42, elite: true, pattern: [{ k: "attack", n: 12 }, { k: "block", n: 10 }, { k: "attack", n: 8, times: 2 }] },
  { id: "commander", name: { en: "Hollow Commander", nl: "Holle bevelhebber" }, hp: 68, boss: true, pattern: [{ k: "attack", n: 11 }, { k: "block", n: 10 }, { k: "attack", n: 14 }] },
];

export const ENEMY_MAP = Object.fromEntries(ENEMIES.map((enemy) => [enemy.id, enemy]));

export const BOSS_PHASE: Intent[] = [{ k: "attack", n: 8, times: 2 }, { k: "attack", n: 16 }];

export function line(text: Line, lang: Lang) {
  return text[lang];
}
