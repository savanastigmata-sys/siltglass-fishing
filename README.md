![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg) ![rank](https://make.fun/badge/best-fishing-game-20261213-1200/savanastigmata-sys/siltglass-fishing/rank.svg) ![reward](https://make.fun/badge/best-fishing-game-20261213-1200/savanastigmata-sys/siltglass-fishing/reward.svg)

# SILTGLASS

A fishing day on a flooded chalk quarry: white cliffs, a drowned railway
viaduct, kelp shelves and a brackish sluice gate, drawn as a woodblock
coastal print. Cast from the salt weir, read the bobber, fight the fish on
line tension, and sell the creel before dark. What the day was worth is
always on screen.

Entered in [make.fun — Best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

![A quarry sturgeon leaps on a taut line at dusk](screenshots/01-cover.png)

## How to play

Open `game/index.html` in a desktop browser (or serve the `game/` folder).
No network, no libraries — canvas, DOM and WebAudio only.

- **Choose your mark** — Chalk Shelf, Viaduct Arch, Sluice Gate, Kelp Beds
  (keys **1–4**). Each holds different fish at a different depth, and the
  hour matters: eels and sturgeon feed after dark, mullet ride the dusk.
- **Cast** — aim with the mouse, hold **Space** (or mouse) to charge, release
  to throw. The sweet spot on the meter is the clean cast; where the lure
  lands (shallow / mid / deep) decides what can answer.
- **Read the bite** — the bobber dips for nibbles and pulls *under* for the
  true bite. Strike (**Space**) on a nibble and you scare the fish; strike
  late and it is gone.
- **Fight on tension** — hold **R** to reel, **G** to give line. Fish run,
  sulk, shake their heads and leap. Reel through a run and the line snaps;
  keep the tension in the green and the fish tires.
- **Count the day** — every catch is weighed, priced and logged. Sell the
  creel at the tackle shop, buy a longer rod, a deeper lure, stronger line,
  and chase the eight species in the logbook. The day ends at 22:00; the
  summary says what it was worth. Progress saves in `localStorage`.

## The fish

Chalk Perch, Viaduct Pike, Sluice Eel, Kelp Wrasse, Mirror Carp, Glass
Minnow, Quarry Sturgeon and Dusk Mullet — each drawn as its own species in
the fight, the day log and the logbook.

## Structure

- `main.ts` — Node 22 entry: copies `game/` + `screenshots/` to the output
  and writes `dossier.json` via the vendored make.fun library.
- `game/src/species-data.js` — the eight fish: water, hours, fight, price.
- `game/src/spots-and-times.js` — the four marks and the day's light.
- `game/src/cast-and-bite.js` — cast power/depth and the nibble-vs-bite read.
- `game/src/tension-fight.js` — reel/give-line fight simulation.
- `game/src/render-water.js` — sky, cliffs, viaduct, sluice, kelp, water.
- `game/src/render-angler.js` — the fisher, rod bend and the line itself.
- `game/src/render-fish.js` — every species painted as itself.
- `game/src/catch-log.js` — day log (the counted catch) and species logbook.
- `game/src/tackle-shop.js` — gear that changes the cast, and the shop.
- `game/src/save-day.js` — day, purse, records, `localStorage`.
- `game/src/audio-synth.js` — all sound synthesized, no audio files.
- `game/src/main.js` — state, loop, input, staged screenshot scenes
  (`?scene=cover|spots|logbook|shop`).

MIT licensed. All names, art and sounds are original to this entry.

![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg) ![rank](https://make.fun/badge/best-fishing-game-20261213-1200/savanastigmata-sys/siltglass-fishing/rank.svg) ![reward](https://make.fun/badge/best-fishing-game-20261213-1200/savanastigmata-sys/siltglass-fishing/reward.svg)
