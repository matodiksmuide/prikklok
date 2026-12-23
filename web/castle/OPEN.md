# Castle of Echoes

A voluntary climb inside Echo Isles. Gold, cards and relics live only in this climb. Nothing here reads the clock, a shift, or a wage.

## Open

From the repository root:

```
python3 -m http.server 8090 -d web
```

Then open [http://127.0.0.1:8090/castle/](http://127.0.0.1:8090/castle/).

Do not open `index.html` with a `file://` address. The browser will block the modules.

The page remembers the climb on this phone. Tap **Hall** twice to wipe it. **NL / EN** switches the words. **Today's climb** uses the same seed for the UTC day, on this device only.

## Test

```
node --test tests/castle/rules.test.mjs
```

18 checks. No network. No clock.

## What Claude is joining

| Path | What it is |
| --- | --- |
| `web/castle/index.html` | The screen |
| `web/castle/play.js` | Rooms, doors, fight, shop, save |
| `web/castle/rules.js` | The climb, with no page and no `Math.random` |
| `web/castle/src/` | The same rules, written so a person can read them |
| `web/castle/pictures/` | One picture per room, plus shots of the hall |
| `web/castle/texts.md` | The rooms and the lines, in English and Dutch |
| `tests/castle/rules.test.mjs` | The checks |

Two roads leave the gate. Both reach the Hollow Commander.

- Quiet road: fireplace, mystery, library, boss.
- Loud road: hall fight, elite, merchant, boss.

The library can also turn down to the stall. A relic from the elite is chosen before the stall, so it can be used. The commander pays no gold.
