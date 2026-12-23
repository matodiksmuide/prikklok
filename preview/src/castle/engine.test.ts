import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CARD_MAP } from "./data.ts";
import {
  buyRelic,
  chooseClass,
  chooseCompanion,
  chooseRelic,
  chooseReward,
  createRun,
  dailySeed,
  endTurn,
  enterNode,
  eventChoice,
  forecast,
  healShop,
  offerPurse,
  openNodes,
  playCard,
  PRICES,
  releaseEcho,
  removeCard,
  restHere,
  startBattle,
  syncBattle,
  takeBattle,
  type Battle,
  type Run,
} from "./engine.ts";

function ready(seed = 1): Run {
  return chooseCompanion(chooseClass(createRun(seed, false, "en"), "ronin"), "lampio");
}

function twinBattle(relics: Battle["relics"], attackCount = 9): Battle {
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
    enemies: started.enemies.map((enemy) => ({ ...enemy, hp: 100, maxHp: 100, block: 0, burn: 0 })),
  };
}

function reaches(run: Run, from: string, goal: string) {
  const seen = new Set<string>();
  const walk = (id: string): boolean => {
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
        { index: 11, amount: 4, dragon: false },
      ],
    );
    assert.equal(preview.damage, 24);
    assert.equal(preview.through, 24);
    assert.equal(preview.dragon, true);
    assert.equal(played.enemies[0]?.hp, 76);
    assert.equal(played.attackCount, 11);
    assert.match(played.log.map((line) => line.en).join("\n"), /hit 10/);
    assert.equal(battle.attackCount, 9);
    assert.equal(battle.enemies[0]?.hp, 100);
    const reloaded = JSON.parse(JSON.stringify(played)) as Battle;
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
      [40, 8],
    );
  });
});

describe("echo and armour", () => {
  it("stores a slash, refuses a second echo, then releases it", () => {
    const run = ready();
    const started = startBattle(run, ["shade"]);
    const battle: Battle = {
      ...started,
      energy: 3,
      block: 0,
      hand: [
        { uid: "s", id: "slash", plus: 0 },
        { uid: "g", id: "guard", plus: 0 },
      ],
      enemies: started.enemies.map((enemy) => ({ ...enemy, hp: 40, maxHp: 40, block: 0 })),
    };
    const stored = playCard(battle, "s", "store");
    assert.equal(stored.error, undefined);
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
    const battle: Battle = {
      ...started,
      energy: 3,
      block: 0,
      hp: 50,
      hand: [{ uid: "g", id: "guard", plus: 0 }],
      enemies: started.enemies.map((enemy) => ({ ...enemy, pattern: [{ k: "attack", n: 8 }], step: 0 })),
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
    const first = run.battle.hand.find((card) => CARD_MAP[card.id]?.cost <= run.battle!.energy);
    assert.ok(first);
    const step = playCard(run.battle, first.uid, "play").battle;
    run = syncBattle(run, step);
    const saved = JSON.parse(JSON.stringify(run)) as Run;
    assert.deepEqual(saved.battle?.hand, step.hand);
    assert.deepEqual(saved.battle?.enemies.map((enemy) => enemy.hp), step.enemies.map((enemy) => enemy.hp));
    assert.equal(saved.battle?.energy, step.energy);
  });

  it("opens the impossible door without stranding the player", () => {
    let run = ready();
    run = {
      ...run,
      map: run.map.map((node) => (node.id === "event" ? { ...node, event: "door" } : node)),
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
      map: run.map.map((node) =>
        node.id === "shop" && node.shop ? { ...node, shop: { ...node.shop, relic: "dragon-heart" } } : node,
      ),
    };
    const bought = buyRelic(run);
    assert.equal(bought.gold, 90);
    assert.deepEqual(bought.relics, ["crown"]);
  });

  it("burns a fresh deck down to seven for the door", () => {
    let run = ready();
    run = {
      ...run,
      map: run.map.map((node) => (node.id === "event" ? { ...node, event: "door" } : node)),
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
      map: run.map.map((node) => (node.id === "event" ? { ...node, event: "door" } : node)),
    };
    run = enterNode(run, "rest");
    run = offerPurse(run);
    assert.equal(run.gold, 0);
    run = enterNode(run, "event");
    run = eventChoice(run, "try");
    assert.ok(run.relics.includes("last-coin"));
  });

  it("gives Lotil six armour when the banner is up", () => {
    const run = { ...chooseCompanion(chooseClass(createRun(3, false, "en"), "ronin"), "lotil"), relics: ["banner" as const] };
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
