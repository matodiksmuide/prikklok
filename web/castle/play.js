import * as R from "./rules.js";

const RUN_KEY = "echo-castle-run";
const META_KEY = "echo-castle-meta";

const ART = {
  entry: "pictures/gate.svg",
  rest: "pictures/fire.svg",
  fight: "pictures/hall.svg",
  elite: "pictures/elite.svg",
  library: "pictures/library.svg",
  event: "pictures/mystery.svg",
  shop: "pictures/shop.svg",
  boss: "pictures/boss.svg",
  hall: "pictures/gate.svg",
};

const root = document.querySelector("#app");
let run = loadRun();
let lang = run?.lang || loadMeta().lang || "en";
let note = "";
let picked = null;
let abandon = false;

function loadRun() {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== R.RULES_VERSION || !saved.phase) return null;
    if (saved.battle && !Array.isArray(saved.battle.lastStrikes)) saved.battle.lastStrikes = [];
    return saved;
  } catch {
    return null;
  }
}

function loadMeta() {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveRun(next) {
  if (!next) localStorage.removeItem(RUN_KEY);
  else localStorage.setItem(RUN_KEY, JSON.stringify(next));
}

function remember(next) {
  if (!next || next.phase !== "summary") return;
  const meta = loadMeta();
  const key = `${next.seed}:${next.result}`;
  const noted = new Set(meta.noted || []);
  if (noted.has(key)) return;
  noted.add(key);
  const seen = new Set(meta.seen || []);
  for (const card of next.deck) seen.add(card.id);
  localStorage.setItem(
    META_KEY,
    JSON.stringify({
      wins: (meta.wins || 0) + (next.result === "win" ? 1 : 0),
      losses: (meta.losses || 0) + (next.result === "lose" ? 1 : 0),
      best: Math.max(meta.best || 0, next.stats?.biggest || 0),
      seen: [...seen],
      lang,
      noted: [...noted],
    }),
  );
}

function t(en, nl) {
  return lang === "nl" ? nl : en;
}

function line(value) {
  if (!value) return "";
  return value[lang] || value.en || "";
}

function commit(next) {
  if (!next || next === run) {
    note = t("That does not change the run.", "Dat verandert de tocht niet.");
    draw();
    return;
  }
  run = next;
  lang = run.lang || lang;
  saveRun(run);
  remember(run);
  if (run.phase !== "battle") picked = null;
  abandon = false;
  draw();
}

function fresh(daily) {
  const seed = daily ? R.dailySeed() : (Math.floor(Math.random() * 1e9) || 1);
  note = "";
  picked = null;
  commit(R.createRun(seed, daily, lang));
}

function useLang(next) {
  lang = next;
  const meta = loadMeta();
  localStorage.setItem(META_KEY, JSON.stringify({ ...meta, lang }));
  if (run) commit(R.setLang(run, next));
  else draw();
}

function h(tag, props, kids) {
  const node = document.createElement(tag);
  const fields = props || {};
  if (fields.class) node.className = fields.class;
  if (fields.src) node.src = fields.src;
  if (fields.alt) node.alt = fields.alt;
  if (fields.type) node.type = fields.type;
  if (fields.disabled) node.disabled = true;
  if (fields.on) node.addEventListener("click", fields.on);
  for (const kid of kids || []) {
    if (kid == null || kid === false) continue;
    node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

function p(text, className) {
  return h("p", { class: className }, [text]);
}

function door(title, detail, on, disabled) {
  return h("button", { type: "button", class: "door", on, disabled }, [
    h("strong", {}, [title]),
    detail ? h("span", {}, [detail]) : null,
  ]);
}

function art(id) {
  return h("img", { class: "art", src: ART[id] || ART.hall, alt: "" });
}

function bar(hp, max, tone) {
  const fill = h("i", { class: tone });
  fill.style.width = `${Math.max(0, Math.min(100, (hp / Math.max(1, max)) * 100))}%`;
  return h("div", { class: "bar" }, [fill]);
}

function top() {
  const meta = loadMeta();
  return h("header", { class: "top" }, [
    h("div", {}, [
      p("CASTLE OF ECHOES", "kicker"),
      h("h1", {}, [t("Lantern Hall", "Lantaarnzaal")]),
    ]),
    h("div", { class: "top-side" }, [
      h("button", { type: "button", class: "chip", on: () => useLang(lang === "en" ? "nl" : "en") }, [lang === "en" ? "NL" : "EN"]),
      run
        ? h("button", { type: "button", class: "chip", on: leave }, [abandon ? t("Wipe", "Weg") : t("Hall", "Zaal")])
        : null,
      p(`${meta.wins || 0} ${t("quiet", "stil")} · ${meta.losses || 0} ${t("falls", "vallen")}`, "tiny"),
    ]),
  ]);
}

function leave() {
  if (!abandon) {
    abandon = true;
    note = t("Tap Hall again to wipe this climb. The gold stays behind.", "Tik Zaal nog eens om deze klim te wissen. Het goud blijft achter.");
    draw();
    return;
  }
  run = null;
  saveRun(null);
  note = "";
  abandon = false;
  draw();
}

function purse() {
  if (!run || run.phase === "class" || run.phase === "friend") return null;
  return p(`${run.hp}/${run.maxHp} · ${run.gold} ${t("gold", "goud")} · ${run.deck.length} ${t("cards", "kaarten")}`, "purse");
}

function notice() {
  const text = note || (run ? line(run.notice) : "");
  return text ? p(text, "notice") : null;
}

function screen(nodes) {
  root.replaceChildren(h("main", { class: "sheet" }, [top(), purse(), notice(), ...nodes]));
}

function hall() {
  const saved = run && run.phase !== "summary";
  screen([
    art("hall"),
    p(t("A voluntary climb. The gold ends when you leave. Nothing here reads the clock or a wage.", "Een vrijwillige klim. Het goud stopt als je weggaat. Niets hier leest de klok of een loon."), "lead"),
    saved ? door(t("Continue", "Ga verder"), line(R.disciplineName ? { en: R.disciplineName(run.discipline, "en"), nl: R.disciplineName(run.discipline, "nl") } : null) || run.phase, () => draw()) : null,
    door(t("New climb", "Nieuwe klim"), t("A fresh seed.", "Een nieuw lot."), () => fresh(false)),
    door(t("Today's climb", "De klim van vandaag"), t("Same seed all day, on this phone only.", "Dezelfde zaad de hele dag, alleen op deze telefoon."), () => fresh(true)),
    saved
      ? door(t("Leave this climb", "Verlaat deze klim"), t("The saved rooms are wiped.", "De bewaarde kamers gaan weg."), () => {
          run = null;
          saveRun(null);
          note = "";
          draw();
        })
      : null,
  ]);
}

function pickClass() {
  screen([
    h("h2", {}, [t("Choose a discipline", "Kies een discipline")]),
    ...R.DISCIPLINES.map((job) =>
      door(`${line(job.name)} · ${job.maxHp}`, line(job.blurb), () => commit(R.chooseClass(run, job.id))),
    ),
  ]);
}

function pickFriend() {
  screen([
    h("h2", {}, [t("Bring a creature", "Neem een wezen mee")]),
    ...R.COMPANIONS.map((friend) => door(line(friend.name), line(friend.blurb), () => commit(R.chooseCompanion(run, friend.id)))),
  ]);
}

function roads() {
  const open = R.openNodes(run);
  const here = run.map.find((node) => node.id === run.at);
  screen([
    art(here?.id || "entry"),
    h("h2", {}, [t("Two roads", "Twee wegen")]),
    p(t("Both roads reach the Hollow Commander. A room you have cleared does not open again.", "Beide wegen leiden naar de Holle bevelhebber. Een kamer die je leegde gaat niet opnieuw open."), "lead"),
    h("ol", { class: "trail" }, run.map.map((node) => {
      const mark = node.done ? "done" : open.some((item) => item.id === node.id) ? "open" : "wait";
      return h("li", { class: mark }, [`${line(node.name)} · ${node.kind}`]);
    })),
    ...open.map((node) => door(line(node.name), stake(node.kind), () => commit(R.enterNode(run, node.id)))),
    door(
      abandon ? t("Yes, leave", "Ja, weg") : t("Abandon", "Opgeven"),
      abandon ? t("Back to the hall. The purse does not leave with you.", "Terug naar de zaal. De beurs gaat niet mee.") : t("Tap again to confirm.", "Tik nog eens om te bevestigen."),
      () => {
        if (!abandon) {
          abandon = true;
          draw();
          return;
        }
        run = null;
        saveRun(null);
        note = "";
        draw();
      },
    ),
  ]);
}

function stake(kind) {
  if (kind === "rest") return t("Mend, temper a card, or feed the fire your gold.", "Heel, temper een kaart, of voer het vuur je goud.");
  if (kind === "event") return t("A choice with a real price.", "Een keuze met een echte prijs.");
  if (kind === "library") return t("A relic, then a spell. The stall is downstairs.", "Een relikwie, daarna een spreuk. De kraam is beneden.");
  if (kind === "combat") return t("A fight. Then choose a card.", "Een gevecht. Daarna een kaart.");
  if (kind === "elite") return t("A harder fight. The relic is yours before the stall.", "Een zwaarder gevecht. Het relikwie is van jou vóór de kraam.");
  if (kind === "shop") return t("Relic 50, card 25, remove 25, bandages 15.", "Relikwie 50, kaart 25, weghalen 25, verband 15.");
  return t("He falls. The empty armour stands up.", "Hij valt. Het lege harnas staat op.");
}

function fireplace() {
  screen([
    art("rest"),
    h("h2", {}, [t("Fireplace", "Haard")]),
    p(t("Choose one. The stairs wait.", "Kies één. De trap wacht."), "lead"),
    door(t("Rest by the fire", "Rust bij het vuur"), t("Mend about a third of your health.", "Heel ongeveer een derde van je leven."), () => commit(R.restHere(run))),
    door(
      t(`Feed the fire ${run.gold} gold`, `Voer het vuur ${run.gold} goud`),
      t("The purse ends empty. A door down the hall likes that.", "De beurs eindigt leeg. Een deur verderop houdt daarvan."),
      () => commit(R.offerPurse(run)),
      run.gold <= 0,
    ),
    ...run.deck.map((card) => {
      const def = R.cardDef(card.id);
      if (!def || card.plus >= 6) return null;
      return door(`${line(def.name)} +3`, t("Temper this card instead of resting.", "Temper deze kaart in plaats van te rusten."), () => commit(R.forgeHere(run, card.uid)));
    }),
  ]);
}

function mystery() {
  const event = run.event;
  const titles = {
    dragon: [t("Sleeping Dragon", "Slapende draak"), t("A tiny dragon sleeps on a hill of gold.", "Een klein draakje slaapt op een heuvel van goud.")],
    merchant: [t("Suspicious Merchant", "Wantrouwende handelaar"), t("Three cards for a relic you cannot read.", "Drie kaarten voor een relikwie dat je niet kunt lezen.")],
    restaurant: [t("Forgotten Restaurant", "Vergeten restaurant"), t("Creatures run a tiny kitchen under the stairs.", "Wezens runnen een kleine keuken onder de trap.")],
    portrait: [t("Portrait of Yourself", "Portret van jezelf"), t("An older you offers a slash from later.", "Een oudere jij biedt een houw uit later aan.")],
    door: [t("Impossible Door", "Onmogelijke deur"), t("Burn three cards to seven, bring Lotil, or arrive with an empty purse.", "Verbrand drie kaarten tot zeven, breng Lotil mee, of kom met een lege beurs.")],
  };
  const pair = titles[event] || titles.door;
  const buttons = [];
  if (event === "dragon") {
    buttons.push(
      door(t("Steal a handful", "Steel een handvol"), t("Gold. It might wake.", "Goud. Het kan wakker worden."), () => commit(R.eventChoice(run, "steal"))),
      door(t("Offer food", "Bied eten aan"), t("It sleeps. You mend 12.", "Het slaapt. Je heelt 12."), () => commit(R.eventChoice(run, "food"))),
      door(t("Wake it", "Maak het wakker"), t("A fight.", "Een gevecht."), () => commit(R.eventChoice(run, "wake"))),
      door(t("Leave quietly", "Ga stilletjes"), t("Nothing changes.", "Er verandert niets."), () => commit(R.eventChoice(run, "leave"))),
    );
  } else if (event === "merchant") {
    const offer = R.merchantOffer(run).map((card) => line(R.cardDef(card.id)?.name)).join(" · ");
    buttons.push(
      p(offer || t("Not enough cards.", "Te weinig kaarten."), "lead"),
      door(t("Trade those three", "Ruil die drie"), t("Needs 8 cards. The relic might be cursed.", "8 kaarten nodig. Het relikwie kan vervloekt zijn."), () => commit(R.eventChoice(run, "trade")), run.deck.length < 8),
      door(t("Walk away", "Loop weg"), t("Keep the deck.", "Houd het deck."), () => commit(R.eventChoice(run, "leave"))),
    );
  } else if (event === "restaurant") {
    buttons.push(
      door(t("Order dumplings · 12g", "Bestel dumplings · 12g"), t("Mend 16.", "Heel 16."), () => commit(R.eventChoice(run, "meal"))),
      door(t("Help the chef", "Help de kok"), t("Learn Dumpling Guard.", "Leer Dumplingwacht."), () => commit(R.eventChoice(run, "help"))),
      door(t("Challenge a regular", "Daag een vaste gast uit"), t("A fight over the last table.", "Een gevecht om de laatste tafel."), () => commit(R.eventChoice(run, "challenge"))),
      door(t("Look under the plates", "Kijk onder de borden"), t("A small tip.", "Een kleine fooi."), () => commit(R.eventChoice(run, "leave"))),
    );
  } else if (event === "portrait") {
    buttons.push(
      door(t("Take the future slash", "Neem de toekomstige houw"), t("A rare card. Maximum health −8.", "Een zeldzame kaart. Max leven −8."), () => commit(R.eventChoice(run, "take"))),
      door(t("Leave it staring", "Laat het staren"), t("No bargain.", "Geen ruil."), () => commit(R.eventChoice(run, "leave"))),
    );
  } else {
    buttons.push(
      door(t("Burn three cards", "Verbrand drie kaarten"), t("Ten cards become seven. The door pays a relic.", "Tien kaarten worden zeven. De deur betaalt een relikwie."), () => commit(R.eventChoice(run, "trim")), run.deck.length < 8),
      door(t("Try the inscription", "Probeer het opschrift"), t("Lotil, an empty purse, or seven cards.", "Lotil, een lege beurs, of zeven kaarten."), () => commit(R.eventChoice(run, "try"))),
      door(t("Pass the door", "Loop de deur voorbij"), t("The stairs continue.", "De trap gaat verder."), () => commit(R.eventChoice(run, "pass"))),
    );
  }
  screen([art("event"), h("h2", {}, [pair[0]]), p(pair[1], "lead"), ...buttons]);
}

function shop() {
  const node = run.map.find((item) => item.id === run.at);
  const stock = node?.shop;
  const relic = R.RELICS.find((item) => item.id === stock?.relic);
  screen([
    art("shop"),
    h("h2", {}, [t("Treasure merchant", "Schathandelaar")]),
    ...(stock?.cards || []).map((id) => {
      const def = R.cardDef(id);
      if (!def) return null;
      return door(`${line(def.name)} · ${R.PRICES.card}g`, line(def.text), () => commit(R.buyCard(run, id)), run.gold < R.PRICES.card);
    }),
    relic && !run.relics.includes(relic.id)
      ? door(`${line(relic.name)} · ${R.PRICES.relic}g`, line(relic.text), () => commit(R.buyRelic(run)), run.gold < R.PRICES.relic)
      : null,
    door(`${t("Bandages", "Verband")} · ${R.PRICES.heal}g`, t("Mend 20.", "Heel 20."), () => commit(R.healShop(run)), run.gold < R.PRICES.heal),
    ...run.deck.map((card) => {
      const def = R.cardDef(card.id);
      if (!def) return null;
      return h("div", { class: "split" }, [
        h("button", { type: "button", class: "door", on: () => commit(R.removeCard(run, card.uid)), disabled: run.gold < R.PRICES.remove || run.deck.length < 6 }, [
          h("strong", {}, [`${t("Remove", "Weg")} ${line(def.name)}`]),
          h("span", {}, [`${R.PRICES.remove}g`]),
        ]),
        h("button", { type: "button", class: "door", on: () => commit(R.upgradeCard(run, card.uid)), disabled: run.gold < R.PRICES.upgrade || card.plus >= 6 }, [
          h("strong", {}, [`${t("Upgrade", "Versterk")} +3`]),
          h("span", {}, [`${line(def.name)} · ${R.PRICES.upgrade}g`]),
        ]),
      ]);
    }),
    door(t("Leave the stall", "Verlaat de kraam"), t("Onward.", "Verder."), () => commit(R.leaveShop(run))),
  ]);
}

function reward() {
  const relics = run.relicChoices || [];
  const relicPick = run.rewardTag === "relic";
  const nodes = [
    art(run.at === "library" ? "library" : run.at === "boss" ? "boss" : "hall"),
    h("h2", {}, [relicPick ? t("Take a relic", "Neem een relikwie") : t("Take one", "Neem één")]),
  ];
  if (!relicPick && relics.length) {
    for (const id of relics) {
      const relic = R.RELICS.find((item) => item.id === id);
      if (!relic) continue;
      nodes.push(door(line(relic.name), line(relic.text), () => commit(R.holdRelic(run, id))));
    }
  }
  if (relicPick) {
    for (const id of relics) {
      const relic = R.RELICS.find((item) => item.id === id);
      if (!relic) continue;
      nodes.push(door(line(relic.name), line(relic.text), () => commit(R.chooseRelic(run, id))));
    }
  } else {
    for (const id of run.reward || []) {
      const def = R.cardDef(id);
      if (!def) continue;
      nodes.push(door(`${line(def.name)} · ${def.cost}`, line(def.text), () => commit(R.chooseReward(run, id))));
    }
  }
  nodes.push(
    door(
      t("Skip", "Sla over"),
      relicPick ? t("Leave the relic and walk on.", "Laat het relikwie liggen en loop door.") : t("Keep the deck as it is.", "Houd het deck zoals het is."),
      () => commit(relicPick ? R.chooseRelic(run, null) : R.chooseReward(run, null)),
    ),
  );
  screen(nodes);
}

function intentLabel(intent) {
  if (!intent) return "";
  if (intent.k === "attack") return t(`Next: hits ${intent.n}${intent.times > 1 ? ` × ${intent.times}` : ""}`, `Volgende: ${intent.n} schade${intent.times > 1 ? ` × ${intent.times}` : ""}`);
  if (intent.k === "block") return t(`Next: armour ${intent.n}`, `Volgende: ${intent.n} pantser`);
  return t(`Next: hits ${intent.hit}, then burn ${intent.n}`, `Volgende: ${intent.hit} schade, daarna ${intent.n} brand`);
}

function fight() {
  const battle = run.battle;
  if (!battle) {
    screen([p(t("The room is empty.", "De kamer is leeg."), "lead")]);
    return;
  }
  const alive = R.living(battle);
  const enemy = R.currentTarget(battle) || battle.enemies[0];
  const preview = picked ? R.forecast(battle, picked) : null;
  const card = battle.hand.find((item) => item.uid === picked);
  const def = card ? R.cardDef(card.id) : null;
  const echo = battle.echo ? R.cardDef(battle.echo.id) : null;
  screen([
    art(run.at),
    h("section", { class: "fight" }, [
      h("button", { type: "button", class: "foe", on: () => {} }, [
        h("strong", {}, [enemy ? line(enemy.name) : ""]),
        enemy?.phase2 ? p(t("The armour stands alone.", "Het harnas staat alleen."), "tiny") : null,
        p(intentLabel(enemy ? R.intentOf(enemy) : null), "gold"),
        bar(enemy?.hp || 0, enemy?.maxHp || 1, "hot"),
        p(`${enemy?.hp ?? 0}/${enemy?.maxHp ?? 0}${enemy?.block ? ` · ${t("armour", "pantser")} ${enemy.block}` : ""}${enemy?.burn ? ` · ${t("burn", "brand")} ${enemy.burn}` : ""}`, "tiny"),
      ]),
      alive.length > 1
        ? h("div", { class: "split" }, alive.map((item, index) =>
            h("button", { type: "button", class: "door", on: () => commit({ ...run, battle: R.aim(battle, index) }) }, [
              h("strong", {}, [line(item.name)]),
              h("span", {}, [`${item.hp}`]),
            ]),
          ))
        : null,
      h("div", { class: "you" }, [
        p(`${t("You", "Jij")} + ${R.companionName(run.companion, lang)}`, "name"),
        bar(battle.hp, battle.maxHp, "cool"),
        p(`${battle.hp}/${battle.maxHp} · ${t("armour", "pantser")} ${battle.block}${battle.strength ? ` · ${t("power", "kracht")} ${battle.strength}` : ""}${battle.burn ? ` · ${t("burn", "brand")} ${battle.burn}` : ""}`, "tiny"),
      ]),
    ]),
    h("div", { class: "meters" }, [
      h("span", {}, [`${t("Energy", "Energie")} ${battle.energy}`]),
      h("span", {}, [`${t("Draw", "Trek")} ${battle.draw.length}`]),
      h("span", {}, [`${t("Hit", "Treffer")} ${battle.attackCount % 10}/10`]),
      echo ? h("span", {}, [`${t("Echo", "Echo")} ${line(echo.name)}`]) : null,
    ]),
    preview
      ? p(
          `${line(preview.name)} · ${t("through", "door")} ${preview.through}${preview.dragon ? ` · ${t("Dragon Heart", "Drakenhart")}` : ""}${preview.block ? ` · ${t("armour", "pantser")} +${preview.block}` : ""}`,
          "notice",
        )
      : null,
    h("div", { class: "hand" }, battle.hand.map((item) => {
      const cardDef = R.cardDef(item.id);
      const look = R.forecast(battle, item.uid);
      const poor = !look || cardDef.cost > battle.energy;
      return h("button", {
        type: "button",
        class: `card${picked === item.uid ? " picked" : ""}${poor ? " poor" : ""}`,
        on: () => {
          picked = item.uid;
          note = "";
          draw();
        },
      }, [
        h("b", {}, [String(cardDef.cost)]),
        h("strong", {}, [`${line(cardDef.name)}${item.plus ? ` +${item.plus}` : ""}`]),
        h("span", {}, [line(cardDef.text)]),
        h("em", {}, [look ? `${t("through", "door")} ${look.through}` : ""]),
      ]);
    })),
    h("div", { class: "split" }, [
      door(t("Play", "Speel"), def ? line(def.text) : t("Pick a card.", "Kies een kaart."), () => act("play"), !def),
      door(t("Store as Echo", "Bewaar als Echo"), t("It waits. It does not hit yet.", "Het wacht. Het slaat nog niet."), () => act("store"), !def || !def.echo || battle.echo),
    ]),
    battle.echo ? door(t("Release the Echo", "Laat de Echo los"), line(echo?.text), () => {
      const result = R.releaseEcho(battle);
      if (result.error) {
        note = line(result.error);
        draw();
        return;
      }
      note = "";
      commit(R.syncBattle(run, result.battle));
    }) : null,
    battle.hourglass && battle.last ? door(t("Repeat the last card", "Herhaal de laatste kaart"), t("Once this battle.", "Eén keer dit gevecht."), () => {
      const result = R.repeatLast(battle);
      if (result.error) {
        note = line(result.error);
        draw();
        return;
      }
      commit(R.syncBattle(run, result.battle));
    }) : null,
    door(t("End turn", "Beurt voorbij"), t("They do the move they showed.", "Zij doen de zet die ze toonden."), () => {
      note = "";
      commit(R.syncBattle(run, R.endTurn(battle)));
    }),
    battle.log.length ? p(line(battle.log[battle.log.length - 1]), "tiny") : null,
  ]);
}

function act(mode) {
  if (!run?.battle || !picked) return;
  const result = R.playCard(run.battle, picked, mode);
  if (result.error) {
    note = line(result.error);
    draw();
    return;
  }
  note = "";
  picked = null;
  commit(R.syncBattle(run, result.battle));
}

function summary() {
  const won = run.result === "win";
  const relics = run.relicChoices || [];
  screen([
    art("boss"),
    h("h2", {}, [won ? t("The hall is quiet", "De zaal is stil") : t("You fall", "Je valt")]),
    p(line(run.cause), "lead"),
    p(`${t("Rooms", "Kamers")} ${run.stats.rooms} · ${t("biggest hit", "zwaarste treffer")} ${run.stats.biggest} · ${t("gold left behind", "goud blijft hier")} ${run.gold}`, "tiny"),
    run.relics.length ? p(run.relics.map((id) => line(R.RELICS.find((item) => item.id === id)?.name)).join(" · "), "tiny") : null,
    ...relics.map((id) => {
      const relic = R.RELICS.find((item) => item.id === id);
      if (!relic) return null;
      return door(line(relic.name), line(relic.text), () => commit(R.chooseRelic(run, id)));
    }),
    relics.length ? door(t("Leave the relics", "Laat de relikwieën"), t("The climb is already over.", "De klim is al voorbij."), () => commit(R.chooseRelic(run, null))) : null,
    door(t("Back to the hall", "Terug naar de zaal"), t("This climb is not kept.", "Deze klim blijft niet bewaard."), () => {
      run = null;
      saveRun(null);
      note = "";
      draw();
    }),
  ]);
}

function draw() {
  if (!run) {
    hall();
    return;
  }
  if (run.phase === "class") pickClass();
  else if (run.phase === "friend") pickFriend();
  else if (run.phase === "map") roads();
  else if (run.phase === "room") fireplace();
  else if (run.phase === "event") mystery();
  else if (run.phase === "shop") shop();
  else if (run.phase === "reward") reward();
  else if (run.phase === "battle") fight();
  else if (run.phase === "summary") summary();
  else hall();
}

draw();
