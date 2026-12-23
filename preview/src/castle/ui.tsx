import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CARD_MAP, COMPANIONS, DISCIPLINES, RELIC_MAP, type Intent, type Lang, type RelicId } from "./data";
import {
  aim,
  buyCard,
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
  forgeHere,
  healShop,
  holdRelic,
  intentOf,
  leaveShop,
  merchantOffer,
  offerPurse,
  openNodes,
  playCard,
  PRICES,
  releaseEcho,
  removeCard,
  repeatLast,
  restHere,
  say,
  setLang,
  syncBattle,
  takeBattle,
  text,
  upgradeCard,
  type Battle,
  type Run,
} from "./engine";
import { loadMeta, loadRun, remember, saveMeta, saveRun, type CastleMeta } from "./save";
import { castleSfx, sfx, unlockAudio } from "@/game/sound";

function tx(en: string, nl: string, lang: Lang) {
  return text(say(en, nl), lang);
}

export function CastleApp() {
  const [run, setRun] = useState<Run | null>(null);
  const [meta, setMeta] = useState<CastleMeta | null>(null);
  const [lang, setLanguage] = useState<Lang>("en");
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [relic, setRelic] = useState<string | null>(null);
  const [float, setFloat] = useState<{ id: number; text: string } | null>(null);
  const [abandon, setAbandon] = useState(false);

  useEffect(() => {
    const saved = loadRun();
    const savedMeta = loadMeta();
    setMeta(savedMeta);
    setLanguage(saved?.lang ?? savedMeta.lang);
    if (saved) setRun(saved);
  }, []);

  useEffect(() => {
    if (!float) return;
    const id = window.setTimeout(() => setFloat(null), 700);
    return () => window.clearTimeout(id);
  }, [float]);

  useEffect(() => {
    if (!run || run.phase !== "summary") return;
    setMeta((current) => remember(current ?? loadMeta(), run));
  }, [run]);

  useEffect(() => {
    if (!run || run.phase !== "battle" || !run.battle || run.battle.phase === "player") return;
    commit(takeBattle(run, run.battle));
  }, [run]);

  function commit(next: Run) {
    const prev = run?.phase;
    setRun(next);
    setPicked(null);
    setNote("");
    setAbandon(false);
    saveRun(next);
    if (prev !== "summary" && next.phase === "summary" && next.result === "win") sfx.win();
    if (prev !== "summary" && next.phase === "summary" && next.result === "lose") sfx.lose();
  }

  function useLang(nextLang: Lang) {
    unlockAudio();
    setLanguage(nextLang);
    if (meta) {
      const updated = { ...meta, lang: nextLang };
      setMeta(updated);
      saveMeta(updated);
    }
    if (run) commit(setLang(run, nextLang));
  }

  function begin(daily: boolean) {
    unlockAudio();
    castleSfx.ui();
    const seed = daily ? dailySeed() : (Math.floor(Math.random() * 1_000_000_000) >>> 0) || 1;
    commit(createRun(seed, daily, lang));
  }

  const battle = run?.battle ?? null;
  const preview = battle && picked ? forecast(battle, picked) : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-3 py-3">
      <header className="flex items-center justify-between gap-2">
        <Link to="/" className="text-xs font-extrabold tracking-[0.16em] text-gold">
          ECHO ISLES
        </Link>
        <p className="text-xs font-bold text-cream/80">{run ? `${run.gold} g` : tx("Lantern Hall", "Lantaarnzaal", lang)}</p>
        <div className="flex rounded-full border border-cream/20 p-0.5 text-[11px] font-extrabold">
          {(["en", "nl"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => useLang(code)}
              className={`rounded-full px-2 py-1 ${lang === code ? "bg-gold text-night" : "text-cream/70"}`}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      {run && run.phase !== "class" && run.phase !== "friend" ? (
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold tracking-[0.14em] text-gold">
            {tx("I  /  FORGOTTEN HALLS", "I  /  VERGETEN ZALEN", lang)}
          </p>
          <RelicRow relics={run.relics} open={relic} lang={lang} onOpen={setRelic} battle={battle} />
        </div>
      ) : null}

      {note ? <p className="castle-rise mt-3 rounded-2xl bg-ink-soft px-3 py-2 text-sm text-cream/85">{note}</p> : null}
      {run?.notice && run.phase !== "battle" ? (
        <p className="mt-3 text-sm text-cream/75">{text(run.notice, lang)}</p>
      ) : null}

      <div className="mt-3 flex-1">
        {!run ? (
          <Hall lang={lang} meta={meta} onBegin={begin} />
        ) : run.phase === "class" ? (
          <PickClass lang={lang} onPick={(id) => commit(chooseClass(run, id))} />
        ) : run.phase === "friend" ? (
          <PickFriend lang={lang} onPick={(id) => commit(chooseCompanion(run, id))} />
        ) : run.phase === "map" ? (
          <Road
            run={run}
            lang={lang}
            abandon={abandon}
            onAbandon={() => (abandon ? (saveRun(null), setRun(null)) : setAbandon(true))}
            onEnter={(id) => {
              unlockAudio();
              castleSfx.ui();
              commit(enterNode(run, id));
            }}
          />
        ) : run.phase === "room" ? (
          <Fireplace
            run={run}
            lang={lang}
            onRest={() => commit(restHere(run))}
            onForge={(uid) => commit(forgeHere(run, uid))}
            onPurse={() => commit(offerPurse(run))}
          />
        ) : run.phase === "event" ? (
          <Mystery run={run} lang={lang} onChoose={(choice) => commit(eventChoice(run, choice))} />
        ) : run.phase === "shop" ? (
          <Shop
            run={run}
            lang={lang}
            onBuyCard={(id) => pay(run, buyCard(run, id), commit, setNote, lang)}
            onBuyRelic={() => pay(run, buyRelic(run), commit, setNote, lang)}
            onRemove={(uid) => pay(run, removeCard(run, uid), commit, setNote, lang)}
            onHeal={() => pay(run, healShop(run), commit, setNote, lang)}
            onUpgrade={(uid) => pay(run, upgradeCard(run, uid), commit, setNote, lang)}
            onLeave={() => commit(leaveShop(run))}
          />
        ) : run.phase === "reward" ? (
          <Reward
            run={run}
            lang={lang}
            onTake={(id) => commit(chooseReward(run, id))}
            onHold={(id) => commit(holdRelic(run, id))}
            onRelic={(id) => commit(chooseRelic(run, id))}
          />
        ) : run.phase === "battle" && battle ? (
          <Fight
            run={run}
            battle={battle}
            lang={lang}
            picked={picked}
            preview={preview}
            float={float}
            onPick={setPicked}
            onAim={(index) => commit(syncBattle(run, aim(battle, index)))}
            onPlay={(mode) => {
              if (!picked) return;
              unlockAudio();
              const result = playCard(battle, picked, mode);
              if (result.error) {
                setNote(text(result.error, lang));
                return;
              }
              if (mode === "store") castleSfx.store();
              else if (result.battle.lastStrikes.some((hit) => hit.dragon)) castleSfx.relic();
              else if (result.battle.block > battle.block) castleSfx.block();
              else castleSfx.hit();
              const dealt = result.battle.lastStrikes.reduce((sum, hit) => sum + (hit.index > 0 ? hit.amount : 0), 0);
              if (dealt) setFloat({ id: Date.now(), text: result.battle.lastStrikes.some((hit) => hit.dragon) ? `${dealt}` : `${dealt}` });
              commit(syncBattle(run, result.battle));
            }}
            onRelease={() => {
              unlockAudio();
              const result = releaseEcho(battle);
              if (result.error) {
                setNote(text(result.error, lang));
                return;
              }
              castleSfx.relic();
              commit(syncBattle(run, result.battle));
            }}
            onRepeat={() => {
              unlockAudio();
              const result = repeatLast(battle);
              if (result.error) {
                setNote(text(result.error, lang));
                return;
              }
              castleSfx.play();
              commit(syncBattle(run, result.battle));
            }}
            onEnd={() => {
              unlockAudio();
              castleSfx.ui();
              commit(syncBattle(run, endTurn(battle)));
            }}
          />
        ) : (
          <Summary
            run={run}
            lang={lang}
            onRelic={(id) => {
              unlockAudio();
              castleSfx.relic();
              commit(chooseRelic(run, id));
            }}
            onAgain={() => begin(run.daily)}
            onHall={() => {
              saveRun(null);
              setRun(null);
            }}
          />
        )}
      </div>
    </main>
  );
}

function pay(before: Run, after: Run, commit: (run: Run) => void, setNote: (note: string) => void, lang: Lang) {
  if (after.gold === before.gold && after.deck.length === before.deck.length && after.hp === before.hp && after.relics.length === before.relics.length) {
    setNote(tx("That offer is gone, or the purse is short.", "Dat aanbod is weg, of de beurs is te licht.", lang));
    return;
  }
  unlockAudio();
  castleSfx.coin();
  commit(after);
}

function Hall({ lang, meta, onBegin }: { lang: Lang; meta: CastleMeta | null; onBegin: (daily: boolean) => void }) {
  return (
    <section className="castle-rise">
      <CastleMark />
      <h1 className="font-display text-5xl leading-none">{tx("Lantern Hall", "Lantaarnzaal", lang)}</h1>
      <p className="mt-3 text-cream/80">
        {tx(
          "The fire is lit. Pick a discipline, bring a creature, and take one road. Both reach the Hollow Commander.",
          "Het vuur brandt. Kies een discipline, neem een wezen mee, en kies een weg. Beide leiden naar de Holle bevelhebber.",
          lang,
        )}
      </p>
      <p className="mt-2 text-sm text-cream/60">
        {tx(
          "This is not a shift. It never touches the clock, your wages, or an evaluation.",
          "Dit is geen dienst. Het raakt de prikklok, je loon of een beoordeling niet.",
          lang,
        )}
      </p>
      <div className="mt-5 grid gap-2">
        <Door onClick={() => onBegin(false)} title={tx("New expedition", "Nieuwe tocht", lang)} detail={tx("A fresh castle.", "Een nieuw kasteel.", lang)} />
        <Door
          onClick={() => onBegin(true)}
          title={tx("Daily castle", "Dagelijks kasteel", lang)}
          detail={tx("Same doors on this phone today. Not a ranked score.", "Dezelfde deuren op deze telefoon, vandaag. Geen ranglijst.", lang)}
        />
      </div>
      {meta && (meta.wins > 0 || meta.losses > 0) ? (
        <p className="mt-4 text-sm text-cream/70">
          {tx("Remembered", "Onthouden", lang)} · {meta.wins} {tx("wins", "zeges", lang)} · {meta.losses}{" "}
          {tx("falls", "nederlagen", lang)} · {tx("best hit", "zwaarste treffer", lang)} {meta.bestHit}
        </p>
      ) : null}
    </section>
  );
}

function PickClass({ lang, onPick }: { lang: Lang; onPick: (id: Run["discipline"] & string) => void }) {
  return (
    <section>
      <h1 className="font-display text-4xl leading-none">{tx("Choose a discipline", "Kies een discipline", lang)}</h1>
      <p className="mt-2 text-sm text-cream/70">{tx("Draw 5. Spend 3 energy. Store one card as an Echo.", "Trek 5. Besteed 3 energie. Bewaar één kaart als Echo.", lang)}</p>
      <div className="mt-4 grid gap-2">
        {DISCIPLINES.map((job) => (
          <button key={job.id} type="button" onClick={() => onPick(job.id)} className="flex items-center gap-3 rounded-card border border-cream/15 bg-ink-soft px-3 py-3 text-left">
            <Mark id={job.id} />
            <span>
              <span className="block font-display text-2xl leading-none">{text(job.name, lang)}</span>
              <span className="mt-1 block text-sm text-cream/75">{text(job.blurb, lang)}</span>
              <span className="mt-1 block text-xs text-gold">{job.maxHp} {tx("health", "leven", lang)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function PickFriend({ lang, onPick }: { lang: Lang; onPick: (id: NonNullable<Run["companion"]>) => void }) {
  return (
    <section>
      <h1 className="font-display text-4xl leading-none">{tx("Bring a creature", "Neem een wezen mee", lang)}</h1>
      <div className="mt-4 grid gap-2">
        {COMPANIONS.map((friend) => (
          <button key={friend.id} type="button" onClick={() => onPick(friend.id)} className="flex items-center gap-3 rounded-card border border-cream/15 bg-ink-soft px-3 py-3 text-left">
            <Mark id={friend.id} />
            <span>
              <span className="block font-display text-2xl leading-none">{text(friend.name, lang)}</span>
              <span className="mt-1 block text-sm text-cream/75">{text(friend.blurb, lang)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Road({
  run,
  lang,
  abandon,
  onAbandon,
  onEnter,
}: {
  run: Run;
  lang: Lang;
  abandon: boolean;
  onAbandon: () => void;
  onEnter: (id: string) => void;
}) {
  const open = new Set(openNodes(run).map((node) => node.id));
  const roads = [
    ["rest", "event", "library", "shop", "boss"],
    ["fight", "elite", "shop", "boss"],
  ];
  return (
    <section>
      <h1 className="font-display text-4xl leading-none">{tx("Two roads", "Twee wegen", lang)}</h1>
      <p className="mt-2 text-sm text-cream/70">
        {tx(
          "The fire mends, or you can feed it your gold. The library lends a relic before the commander. The lower hall pays, then sells. Seed",
          "De haard heelt, of je voert haar je goud. De bibliotheek leent een relikwie voor de bevelhebber. De onderste zaal betaalt, en verkoopt daarna. Zaad",
          lang,
        )} {run.seed}
        {run.daily ? ` · ${tx("daily", "dagelijks", lang)}` : ""}
      </p>
      <div className="mt-4 grid gap-3">
        {roads.map((road) => (
          <ol key={road.join("-")} className="grid gap-2">
            {road.map((id) => {
              const node = run.map.find((item) => item.id === id);
              if (!node) return null;
              const ready = open.has(id);
              return (
                <li key={`${road[0]}-${id}`}>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onEnter(id)}
                    className={`flex w-full items-center justify-between rounded-2xl border px-3 py-3 text-left ${ready ? "border-gold bg-ink-soft" : "border-cream/10 bg-night text-cream/45"}`}
                  >
                    <span>
                      <span className="block font-display text-xl leading-none">{text(node.name, lang)}</span>
                      <span className="mt-1 block text-xs">{stake(node.kind, lang)}</span>
                    </span>
                    <span className="text-xs font-extrabold tracking-wide">{node.done ? tx("DONE", "KLAAR", lang) : ready ? tx("OPEN", "OPEN", lang) : ""}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        ))}
      </div>
      <button type="button" onClick={onAbandon} className="mt-4 text-sm text-cream/50 underline">
        {abandon ? tx("Abandon this expedition? Tap again.", "Deze tocht verlaten? Tik nog eens.", lang) : tx("Abandon expedition", "Tocht verlaten", lang)}
      </button>
    </section>
  );
}

function stake(kind: string, lang: Lang) {
  if (kind === "rest") return tx("Mend, or temper one card.", "Heel, of temper één kaart.", lang);
  if (kind === "event") return tx("A choice with a real price.", "Een keuze met een echte prijs.", lang);
  if (kind === "library") return tx("A relic, then a spell. The stall is optional.", "Een relikwie, daarna een spreuk. De kraam is optioneel.", lang);
  if (kind === "combat") return tx("A fight. Then choose a card.", "Een gevecht. Daarna een kaart.", lang);
  if (kind === "elite") return tx("Harder fight. A relic you use before the stall.", "Zwaarder gevecht. Een relikwie voor de kraam.", lang);
  if (kind === "shop") return tx("Relic 50, card 25, remove 25. Bandages make change.", "Relikwie 50, kaart 25, weghalen 25. Verband maakt wisselgeld.", lang);
  return tx("He falls. The empty armour stands up.", "Hij valt. Het lege harnas staat op.", lang);
}

function Fireplace({
  run,
  lang,
  onRest,
  onForge,
  onPurse,
}: {
  run: Run;
  lang: Lang;
  onRest: () => void;
  onForge: (uid: string) => void;
  onPurse: () => void;
}) {
  return (
    <section className="grid gap-2">
      <h1 className="font-display text-4xl leading-none">{tx("Fireplace", "Haard", lang)}</h1>
      <p className="text-sm text-cream/70">{tx("Choose one. The stairs wait.", "Kies één. De trap wacht.", lang)}</p>
      <Door onClick={onRest} title={tx("Rest by the fire", "Rust bij het vuur", lang)} detail={tx("Mend about a third of your health.", "Heel ongeveer een derde van je leven.", lang)} />
      <Door
        onClick={onPurse}
        disabled={run.gold <= 0}
        title={tx(`Feed the fire ${run.gold} gold`, `Voer het vuur ${run.gold} goud`, lang)}
        detail={tx("The purse ends empty. The door down the hall likes that.", "De beurs eindigt leeg. De deur verderop houdt daarvan.", lang)}
      />
      {run.deck.map((card) => {
        const def = CARD_MAP[card.id];
        if (!def || card.plus >= 6) return null;
        return (
          <Door
            key={card.uid}
            onClick={() => onForge(card.uid)}
            title={`${text(def.name, lang)} +3`}
            detail={tx("Temper this card instead of resting.", "Temper deze kaart in plaats van te rusten.", lang)}
          />
        );
      })}
    </section>
  );
}

function Mystery({ run, lang, onChoose }: { run: Run; lang: Lang; onChoose: (choice: string) => void }) {
  const event = run.event;
  const offer = event === "merchant" ? merchantOffer(run) : [];
  return (
    <section className="grid gap-2">
      <h1 className="font-display text-4xl leading-none">{titleFor(event, lang)}</h1>
      <p className="text-sm text-cream/75">{bodyFor(event, lang)}</p>
      {event === "dragon" ? (
        <>
          <Door onClick={() => onChoose("steal")} title={tx("Steal a handful", "Steel een handvol", lang)} detail={tx("Gold. It might wake.", "Goud. Het kan wakker worden.", lang)} />
          <Door onClick={() => onChoose("food")} title={tx("Offer food", "Bied eten aan", lang)} detail={tx("It sleeps. You mend 12.", "Het slaapt. Je heelt 12.", lang)} />
          <Door onClick={() => onChoose("wake")} title={tx("Wake it", "Maak het wakker", lang)} detail={tx("A fight.", "Een gevecht.", lang)} />
          <Door onClick={() => onChoose("leave")} title={tx("Leave quietly", "Ga stilletjes", lang)} detail={tx("Nothing changes.", "Er verandert niets.", lang)} />
        </>
      ) : null}
      {event === "merchant" ? (
        <>
          <p className="text-sm text-cream/70">
            {offer.map((card) => text(CARD_MAP[card.id]?.name ?? say("Card", "Kaart"), lang)).join(" · ") || tx("Not enough cards.", "Te weinig kaarten.", lang)}
          </p>
          <Door disabled={run.deck.length < 8} onClick={() => onChoose("trade")} title={tx("Trade those three", "Ruil die drie", lang)} detail={tx("For a sealed relic that might be cursed. Needs 8 cards.", "Voor een verzegeld relikwie dat vervloekt kan zijn. 8 kaarten nodig.", lang)} />
          <Door onClick={() => onChoose("leave")} title={tx("Walk away", "Loop weg", lang)} detail={tx("Keep the deck.", "Houd het deck.", lang)} />
        </>
      ) : null}
      {event === "restaurant" ? (
        <>
          <Door onClick={() => onChoose("meal")} title={tx("Order dumplings · 12g", "Bestel dumplings · 12g", lang)} detail={tx("Mend 16. The kitchen is kind, not nosy.", "Heel 16. De keuken is vriendelijk, niet nieuwsgierig.", lang)} />
          <Door onClick={() => onChoose("help")} title={tx("Help the chef", "Help de kok", lang)} detail={tx("Learn Dumpling Guard.", "Leer Dumplingwacht.", lang)} />
          <Door onClick={() => onChoose("challenge")} title={tx("Challenge a regular", "Daag een vaste gast uit", lang)} detail={tx("A fight over the last table.", "Een gevecht om de laatste tafel.", lang)} />
          <Door onClick={() => onChoose("leave")} title={tx("Look under the plates", "Kijk onder de borden", lang)} detail={tx("A small tip. No names.", "Een kleine fooi. Geen namen.", lang)} />
        </>
      ) : null}
      {event === "portrait" ? (
        <>
          <Door onClick={() => onChoose("take")} title={tx("Take the future slash", "Neem de toekomstige houw", lang)} detail={tx("A rare card. Maximum health −8.", "Een zeldzame kaart. Max leven −8.", lang)} />
          <Door onClick={() => onChoose("leave")} title={tx("Leave it staring", "Laat het staren", lang)} detail={tx("No bargain.", "Geen ruil.", lang)} />
        </>
      ) : null}
      {event === "door" || !event ? (
        <>
          <p className="text-sm text-cream/70">
            {tx(
              "Burn three cards to reach seven, bring Lotil, or arrive with an empty purse.",
              "Verbrand drie kaarten tot zeven, breng Lotil mee, of kom met een lege beurs.",
              lang,
            )}
          </p>
          <Door
            disabled={run.deck.length < 8}
            onClick={() => onChoose("trim")}
            title={tx("Burn three cards", "Verbrand drie kaarten", lang)}
            detail={tx("A fresh deck of ten becomes seven. The door pays a relic.", "Een vers deck van tien wordt zeven. De deur betaalt een relikwie.", lang)}
          />
          <Door onClick={() => onChoose("try")} title={tx("Try the inscription", "Probeer het opschrift", lang)} detail={tx("Lotil, an empty purse, or seven cards already in hand.", "Lotil, een lege beurs, of al zeven kaarten.", lang)} />
          <Door onClick={() => onChoose("pass")} title={tx("Pass the door", "Loop de deur voorbij", lang)} detail={tx("The stairs continue.", "De trap gaat verder.", lang)} />
        </>
      ) : null}
    </section>
  );
}

function titleFor(event: string | null, lang: Lang) {
  if (event === "dragon") return tx("Sleeping Dragon", "Slapende draak", lang);
  if (event === "merchant") return tx("Suspicious Merchant", "Wantrouwende handelaar", lang);
  if (event === "restaurant") return tx("Forgotten Restaurant", "Vergeten restaurant", lang);
  if (event === "portrait") return tx("Portrait of Yourself", "Portret van jezelf", lang);
  return tx("Impossible Door", "Onmogelijke deur", lang);
}

function bodyFor(event: string | null, lang: Lang) {
  if (event === "dragon") return tx("A tiny dragon sleeps on a hill of gold.", "Een klein draakje slaapt op een heuvel van goud.", lang);
  if (event === "merchant") return tx("Three cards for a relic you cannot read.", "Drie kaarten voor een relikwie dat je niet kunt lezen.", lang);
  if (event === "restaurant") return tx("Creatures run a tiny kitchen under the stairs.", "Wezens runnen een kleine keuken onder de trap.", lang);
  if (event === "portrait") return tx("An older you offers a slash from later.", "Een oudere jij biedt een houw uit later aan.", lang);
  return tx("The inscription is a bonus door.", "Het opschrift is een extra deur.", lang);
}

function Shop({
  run,
  lang,
  onBuyCard,
  onBuyRelic,
  onRemove,
  onHeal,
  onUpgrade,
  onLeave,
}: {
  run: Run;
  lang: Lang;
  onBuyCard: (id: string) => void;
  onBuyRelic: () => void;
  onRemove: (uid: string) => void;
  onHeal: () => void;
  onUpgrade: (uid: string) => void;
  onLeave: () => void;
}) {
  const shop = run.map.find((node) => node.id === run.at)?.shop;
  const relic = shop ? RELIC_MAP[shop.relic] : undefined;
  return (
    <section className="grid gap-2">
      <h1 className="font-display text-4xl leading-none">{tx("Treasure merchant", "Schathandelaar", lang)}</h1>
      <p className="text-sm text-cream/70">{run.hp}/{run.maxHp} · {run.gold} g</p>
      {shop?.cards.map((id) => {
        const def = CARD_MAP[id];
        if (!def) return null;
        return <Door key={id} onClick={() => onBuyCard(id)} title={`${text(def.name, lang)} · ${PRICES.card}g`} detail={text(def.text, lang)} />;
      })}
      {relic && !run.relics.includes(relic.id) ? (
        <Door onClick={onBuyRelic} title={`${text(relic.name, lang)} · ${PRICES.relic}g`} detail={text(relic.text, lang)} />
      ) : null}
      <Door onClick={onHeal} title={`${tx("Bandages", "Verband", lang)} · ${PRICES.heal}g`} detail={tx("Mend 20.", "Heel 20.", lang)} />
      {run.deck.map((card) => {
        const def = CARD_MAP[card.id];
        if (!def) return null;
        return (
          <div key={card.uid} className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => onRemove(card.uid)} className="rounded-2xl border border-cream/15 px-3 py-2 text-left text-sm">
              {tx("Remove", "Weg", lang)} {text(def.name, lang)} · {PRICES.remove}g
            </button>
            <button type="button" disabled={card.plus >= 6} onClick={() => onUpgrade(card.uid)} className="rounded-2xl border border-cream/15 px-3 py-2 text-left text-sm disabled:opacity-40">
              {tx("Upgrade", "Versterk", lang)} +3 · {PRICES.upgrade}g
            </button>
          </div>
        );
      })}
      <Door onClick={onLeave} title={tx("Leave the stall", "Verlaat de kraam", lang)} detail={tx("Onward.", "Verder.", lang)} />
    </section>
  );
}

function Reward({
  run,
  lang,
  onTake,
  onHold,
  onRelic,
}: {
  run: Run;
  lang: Lang;
  onTake: (id: string | null) => void;
  onHold: (id: RelicId) => void;
  onRelic: (id: RelicId | null) => void;
}) {
  const relicPick = run.rewardTag === "relic";
  const relics = run.relicChoices ?? [];
  return (
    <section className="grid gap-2">
      <h1 className="font-display text-4xl leading-none">{relicPick ? tx("Take a relic", "Neem een relikwie", lang) : tx("Take one", "Neem één", lang)}</h1>
      {!relicPick && relics.length
        ? relics.map((id) => {
            const relic = RELIC_MAP[id];
            if (!relic) return null;
            return <Door key={id} onClick={() => onHold(id)} title={text(relic.name, lang)} detail={text(relic.text, lang)} />;
          })
        : null}
      {relicPick
        ? relics.map((id) => {
            const relic = RELIC_MAP[id];
            if (!relic) return null;
            return <Door key={id} onClick={() => onRelic(id)} title={text(relic.name, lang)} detail={text(relic.text, lang)} />;
          })
        : run.reward?.map((id) => {
            const def = CARD_MAP[id];
            if (!def) return null;
            return <Door key={id} onClick={() => onTake(id)} title={`${text(def.name, lang)} · ${def.cost}`} detail={text(def.text, lang)} />;
          })}
      <Door
        onClick={() => (relicPick ? onRelic(null) : onTake(null))}
        title={tx("Skip", "Sla over", lang)}
        detail={relicPick ? tx("Leave the relic and walk on.", "Laat het relikwie liggen en loop door.", lang) : tx("Keep the deck as it is.", "Houd het deck zoals het is.", lang)}
      />
    </section>
  );
}

function Fight({
  run,
  battle,
  lang,
  picked,
  preview,
  float,
  onPick,
  onAim,
  onPlay,
  onRelease,
  onRepeat,
  onEnd,
}: {
  run: Run;
  battle: Battle;
  lang: Lang;
  picked: string | null;
  preview: ReturnType<typeof forecast>;
  float: { id: number; text: string } | null;
  onPick: (uid: string) => void;
  onAim: (index: number) => void;
  onPlay: (mode: "play" | "store") => void;
  onRelease: () => void;
  onRepeat: () => void;
  onEnd: () => void;
}) {
  const alive = battle.enemies.filter((item) => item.hp > 0);
  const enemy = alive[battle.target] ?? alive[0] ?? battle.enemies[0];
  const pickedCard = battle.hand.find((card) => card.uid === picked);
  const pickedDef = pickedCard ? CARD_MAP[pickedCard.id] : undefined;
  const mark = battle.attackCount % 10;
  return (
    <section>
      <div className="relative rounded-card border border-cream/10 bg-ink px-3 py-3">
        {float ? (
          <p key={float.id} className="castle-float pointer-events-none absolute right-4 top-2 font-display text-3xl text-gold">
            {float.text}
          </p>
        ) : null}
        <button type="button" onClick={() => onAim(0)} className="flex w-full items-center gap-3 text-left">
          <Mark id={enemy?.id ?? "armour"} />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-2xl leading-none">{enemy ? text(enemy.name, lang) : ""}</span>
            {enemy?.phase2 ? <span className="text-xs text-cinnabar">{tx("The armour stands alone.", "Het harnas staat alleen.", lang)}</span> : null}
            <span className="mt-1 block text-sm font-extrabold text-gold">{enemy ? intentLabel(intentOf(enemy), lang) : ""}</span>
            <Bar hp={enemy?.hp ?? 0} max={enemy?.maxHp ?? 1} tone="bg-cinnabar" />
            <span className="mt-1 block text-xs text-cream/70">
              {enemy?.hp}/{enemy?.maxHp}
              {enemy && enemy.block > 0 ? ` · ${tx("armour", "pantser", lang)} ${enemy.block}` : ""}
              {enemy && enemy.burn > 0 ? ` · ${tx("burn", "brand", lang)} ${enemy.burn}` : ""}
            </span>
          </span>
        </button>
        <div className="mt-3 flex items-center gap-3 border-t border-cream/10 pt-3">
          <Mark id={run.companion ?? "lampio"} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">
              {tx("You", "Jij", lang)} + {text(COMPANIONS.find((friend) => friend.id === run.companion)?.name ?? say("Friend", "Vriend"), lang)}
            </p>
            <Bar hp={battle.hp} max={battle.maxHp} tone="bg-moss" />
            <p className="mt-1 text-xs text-cream/70">
              {battle.hp}/{battle.maxHp} · {tx("armour", "pantser", lang)} {battle.block}
              {battle.strength ? ` · ${tx("power", "kracht", lang)} ${battle.strength}` : ""}
              {battle.burn ? ` · ${tx("burn", "brand", lang)} ${battle.burn}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="rounded-full bg-ink-soft px-2 py-1">{tx("Energy", "Energie", lang)} {battle.energy}/3</span>
        <span className="rounded-full bg-ink-soft px-2 py-1">{tx("Draw", "Trek", lang)} {battle.draw.length}</span>
        <span className="rounded-full bg-ink-soft px-2 py-1">{tx("Discard", "Afleg", lang)} {battle.discard.length}</span>
        {battle.relics.includes("dragon-heart") ? (
          <span className="rounded-full bg-gold px-2 py-1 text-night">{tx("Heart", "Hart", lang)} {mark}/10</span>
        ) : null}
        {battle.echo ? (
          <span className="rounded-full border border-gold px-2 py-1 text-gold">
            {tx("Echo", "Echo", lang)} · {text(CARD_MAP[battle.echo.id]?.name ?? say("Echo", "Echo"), lang)}
          </span>
        ) : null}
      </div>

      {preview && pickedDef ? (
        <p className="castle-rise mt-3 rounded-2xl bg-ink-soft px-3 py-2 text-sm">
          {text(pickedDef.name, lang)} · {tx("through", "door", lang)} {preview.through}
          {preview.block > 0 ? ` · ${tx("armour", "pantser", lang)} +${preview.block}` : ""}
          {preview.strikes
            .filter((hit) => hit.index > 0)
            .map((hit) => ` · ${tx("hit", "treffer", lang)} ${hit.index}${hit.dragon ? " ×5" : ""} = ${hit.amount}`)
            .join("")}
        </p>
      ) : null}

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {battle.hand.map((card) => {
          const def = CARD_MAP[card.id];
          if (!def) return null;
          const selected = picked === card.uid;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => onPick(card.uid)}
              className={`w-28 shrink-0 rounded-2xl border px-2 py-2 text-left ${selected ? "border-gold bg-cream text-night" : "border-cream/20 bg-ink-soft"}`}
            >
              <span className="flex items-center justify-between text-xs font-extrabold">
                <span className={`grid h-6 w-6 place-items-center rounded-full ${selected ? "bg-night text-gold" : "bg-gold text-night"}`}>{def.cost}</span>
                {card.plus ? <span>+{card.plus}</span> : null}
              </span>
              <span className="mt-2 block font-display text-base leading-tight">{text(def.name, lang)}</span>
              <span className={`mt-1 block text-[11px] leading-snug ${selected ? "text-night/80" : "text-cream/70"}`}>{text(def.text, lang)}</span>
            </button>
          );
        })}
      </div>

      <div className="sticky bottom-0 mt-3 grid grid-cols-2 gap-2 bg-gradient-to-t from-night via-night to-transparent pb-2 pt-3">
        <button type="button" disabled={!pickedDef || (pickedDef?.cost ?? 9) > battle.energy} onClick={() => onPlay("play")} className="min-h-12 rounded-2xl bg-gold font-extrabold text-night disabled:opacity-40">
          {tx("Play", "Speel", lang)}
        </button>
        <button
          type="button"
          disabled={!pickedDef || !pickedDef.echo || Boolean(battle.echo) || pickedDef.cost > battle.energy}
          onClick={() => onPlay("store")}
          className="min-h-12 rounded-2xl border border-gold font-extrabold text-gold disabled:opacity-40"
        >
          {tx("Store echo", "Bewaar echo", lang)}
        </button>
        {battle.echo ? (
          <button type="button" onClick={onRelease} className="min-h-12 rounded-2xl bg-cream font-extrabold text-night">
            {tx("Release echo", "Laat echo los", lang)}
          </button>
        ) : null}
        {battle.hourglass && battle.last ? (
          <button type="button" onClick={onRepeat} className="min-h-12 rounded-2xl border border-cream/30 font-bold">
            {tx("Repeat once", "Herhaal één keer", lang)}
          </button>
        ) : null}
        <button type="button" onClick={onEnd} className="col-span-2 min-h-12 rounded-2xl bg-cinnabar font-extrabold">
          {tx("End turn", "Beëindig beurt", lang)}
        </button>
      </div>
      <p className="text-xs text-cream/50">{battle.log.at(-1) ? text(battle.log.at(-1)!, lang) : ""}</p>
    </section>
  );
}

function intentLabel(intent: Intent, lang: Lang) {
  if (intent.k === "attack") {
    const times = intent.times && intent.times > 1 ? ` ×${intent.times}` : "";
    return `${tx("Attack", "Aanval", lang)} ${intent.n}${times}`;
  }
  if (intent.k === "block") return `${tx("Armour", "Pantser", lang)} ${intent.n}`;
  return `${tx("Attack", "Aanval", lang)} ${intent.hit} + ${tx("burn", "brand", lang)} ${intent.n}`;
}

function Summary({
  run,
  lang,
  onRelic,
  onAgain,
  onHall,
}: {
  run: Run;
  lang: Lang;
  onRelic: (id: RelicId | null) => void;
  onAgain: () => void;
  onHall: () => void;
}) {
  const won = run.result === "win";
  return (
    <section className="castle-rise">
      <h1 className="font-display text-5xl leading-none">{won ? tx("The hall is quiet", "De zaal is stil", lang) : tx("You fall", "Je valt", lang)}</h1>
      <p className="mt-2 text-cream/80">{run.cause ? text(run.cause, lang) : ""}</p>
      {run.relicChoices?.length ? (
        <div className="mt-4 grid gap-2">
          <p className="text-sm text-cream/70">{tx("Take a relic, or leave them.", "Neem een relikwie, of laat ze liggen.", lang)}</p>
          {run.relicChoices.map((id) => {
            const relic = RELIC_MAP[id];
            if (!relic) return null;
            return <Door key={id} onClick={() => onRelic(id)} title={text(relic.name, lang)} detail={text(relic.text, lang)} />;
          })}
          <Door onClick={() => onRelic(null)} title={tx("Leave them", "Laat ze liggen", lang)} detail={tx("The expedition still ends.", "De tocht eindigt toch.", lang)} />
        </div>
      ) : (
        <>
          <ul className="mt-4 space-y-1 text-sm text-cream/80">
            <li>{tx("Rooms", "Kamers", lang)} {run.stats.rooms}</li>
            <li>{tx("Foes", "Tegenstanders", lang)} {run.stats.kills}</li>
            <li>{tx("Damage", "Schade", lang)} {run.stats.damage}</li>
            <li>{tx("Strongest hit", "Zwaarste treffer", lang)} {run.stats.biggest}</li>
            <li>{tx("Most used", "Meest gebruikt", lang)} {CARD_MAP[run.stats.bestCard] ? text(CARD_MAP[run.stats.bestCard]!.name, lang) : "—"}</li>
            <li>{tx("Relic triggers", "Relikwieën", lang)} {run.stats.relicHits}</li>
            <li>{tx("Seed", "Zaad", lang)} {run.seed} · {tx("rules", "regels", lang)} {run.version}</li>
          </ul>
          <p className="mt-3 text-xs text-cream/50">{run.deck.map((card) => text(CARD_MAP[card.id]?.name ?? say("Card", "Kaart"), lang)).join(" · ")}</p>
          <div className="mt-4 grid gap-2">
            <Door onClick={onAgain} title={tx("Play again", "Speel opnieuw", lang)} detail={tx("A new door. The last deck stays behind.", "Een nieuwe deur. Het vorige deck blijft achter.", lang)} />
            <Door onClick={onHall} title={tx("Return to the hall", "Terug naar de zaal", lang)} detail={tx("Discoveries stay. The expedition does not.", "Ontdekkingen blijven. De tocht niet.", lang)} />
          </div>
        </>
      )}
    </section>
  );
}

function RelicRow({
  relics,
  open,
  lang,
  onOpen,
  battle,
}: {
  relics: RelicId[];
  open: string | null;
  lang: Lang;
  onOpen: (id: string | null) => void;
  battle: Battle | null;
}) {
  if (!relics.length) return null;
  const shown = open ? RELIC_MAP[open as RelicId] : undefined;
  return (
    <div className="flex max-w-[60%] flex-col items-end gap-1">
      <div className="flex gap-1">
        {relics.map((id) => (
          <button key={id} type="button" onClick={() => onOpen(open === id ? null : id)} className="grid h-8 w-8 place-items-center rounded-full border border-gold/70 text-[9px] font-extrabold">
            {id.slice(0, 2).toUpperCase()}
            {id === "phoenix" && battle && !battle.phoenix ? "·" : ""}
          </button>
        ))}
      </div>
      {shown ? <p className="text-right text-[11px] text-cream/75">{text(shown.name, lang)} — {text(shown.text, lang)}</p> : null}
    </div>
  );
}

function Door({ title, detail, onClick, disabled }: { title: string; detail: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="rounded-card border border-cream/15 bg-ink-soft px-3 py-3 text-left disabled:opacity-40">
      <span className="block font-display text-xl leading-tight">{title}</span>
      <span className="mt-1 block text-sm text-cream/70">{detail}</span>
    </button>
  );
}

function Bar({ hp, max, tone }: { hp: number; max: number; tone: string }) {
  const width = Math.max(0, Math.min(100, (hp / Math.max(1, max)) * 100));
  return (
    <span className="mt-1 block h-2 overflow-hidden rounded-full bg-night">
      <span className={`block h-full ${tone}`} style={{ width: `${width}%` }} />
    </span>
  );
}

function CastleMark() {
  return (
    <svg viewBox="0 0 360 160" className="mb-2 w-full" aria-hidden>
      <rect width="360" height="160" fill="#12182a" />
      <circle cx="248" cy="52" r="28" fill="#e8a23a" />
      <path d="M18 142 V86 l36-28 22 18 V58 h22 v22 l30-24 28 24 V46 h34 v34 l32-26 24 26 v62z" fill="#2a3450" />
      <path d="M168 142 V92 h28 v50z" fill="#12182a" />
      <path d="M174 108 h16 v20 h-16z" fill="#e8a23a" />
      <rect x="58" y="96" width="8" height="10" fill="#f6f0e4" />
      <rect x="96" y="78" width="8" height="10" fill="#f6f0e4" />
      <rect x="214" y="70" width="8" height="10" fill="#f6f0e4" />
      <rect x="258" y="96" width="8" height="10" fill="#f6f0e4" />
      <rect x="300" y="108" width="8" height="10" fill="#f6f0e4" />
    </svg>
  );
}

function Mark({ id }: { id: string }) {
  const fill = id === "pyro" || id === "lampio" || id === "drake" ? "#e8a23a" : id === "blood" || id === "commander" ? "#c4523a" : id === "lotil" || id === "beast" ? "#5c7a55" : "#f6f0e4";
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#12182a" />
      {id === "ronin" || id === "slash" ? <path d="M32 8c10 14 8 22 2 36h-4C22 30 22 22 32 8z" fill={fill} /> : null}
      {id === "pyro" ? <path d="M32 50c-12-8-14-20-4-30 2 8 8 8 8 2 10 8 12 20 4 28-2-4-6-4-8 0z" fill={fill} /> : null}
      {id === "blood" ? <path d="M12 18h28l8 14-8 14H12l8-14z" fill={fill} /> : null}
      {id === "beast" || id === "inkra" ? <path d="M16 40c0-16 8-24 16-24s16 8 16 24H16zM20 28l-6-12M44 28l6-12" stroke={fill} strokeWidth="4" fill="none" /> : null}
      {id === "lampio" ? <path d="M24 40h16l-2 10H26zM32 8a10 10 0 0 1 0 20 10 10 0 0 1 0-20z" fill={fill} /> : null}
      {id === "lotil" ? <circle cx="32" cy="30" r="12" fill="none" stroke={fill} strokeWidth="4" /> : null}
      {id === "kwaki" ? <path d="M14 36c8-14 28-14 36 0-10 4-26 4-36 0z" fill={fill} /> : null}
      {id === "commander" || id === "squire" || id === "armour" ? <path d="M20 16h24v8H20zM16 28h32v20H16z" fill={fill} /> : null}
      {id === "drake" ? <path d="M18 40c8-18 20-18 28 0-8 6-20 6-28 0zM30 18l2-8 2 8" fill={fill} /> : null}
      {id === "shade" || id === "banner" || id === "sprite" || id === "regular" ? <circle cx="32" cy="28" r="12" fill={fill} /> : null}
      {!["ronin", "pyro", "blood", "beast", "lampio", "lotil", "kwaki", "inkra", "commander", "squire", "armour", "shade", "banner", "sprite", "regular", "drake"].includes(id) ? (
        <circle cx="32" cy="32" r="10" fill={fill} />
      ) : null}
    </svg>
  );
}
