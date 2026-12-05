# Carp on a Bike · Kapr na kole

Day 5 of [Advent of AI Slop](https://advent-of-slop.quesma.com), "Pelican on a bike". The prompt asked for a
pelican. This one is a carp.

In Czechia, the Christmas carp lives in the bathtub until Christmas Eve. Karel the carp has read the calendar. He
puts his head in a fishbowl full of water, gets on a candy-cane bike and rides through a cut-paper Ostrava to the
river Odra, 2,412 metres away. On the way: carp sellers' tubs, a snowman wearing grandma's cooking pot, flying
shoes (a Czech wedding forecast), sledgers, the inflatable Santa that fell off its balcony, the Bolt Tower dressed
as a Christmas tree of lights, the Gong gas holder wrapped as a present and a mine headframe turned advent wreath.
Small jokes about Czechia pop up as you ride past.

**Play:** <https://tere-chu.github.io/advent-of-slop-05-pelican-on-a-bike/>

- Tap, click or Space to jump, once more in the air to double jump.
- Collect cukroví (Christmas cookies). Three hazelnuts give one extra gingerbread heart, and the golden piglet makes
  Karel golden for a few seconds.
- The sky follows the clock of whoever opens the page: a December day, so morning is dawn, 4 pm is already dusk and
  the evening is full of lit windows and fairy lights. The clock button in the corner previews the other times.
- English by default; the CZ button switches to Czech.

Everything is drawn in code on a canvas: every building, person and cookie is a piece of "paper" cut with a slightly
unsteady hand, with grain and a soft shadow. Nothing is a picture file.

## Sources

- Fonts: [Kalam](https://fonts.google.com/specimen/Kalam) (Indian Type Foundry) and
  [Nunito](https://fonts.google.com/specimen/Nunito) (Vernon Adams), both under the SIL Open Font License
  (`src/fonts/OFL.txt`).
- Music: the chorus of *Jingle Bells* (James Lord Pierpont, 1857, public domain), played by a little music box
  synthesised with Web Audio. All sounds are generated in the browser.
- The buildings of Dolní Vítkovice (blast furnace No. 1 with Bolt Tower, Gong, the Hlubina headframe) were drawn
  from reference photos, which are not part of this repository.

## How it was made

Made by **Claude Opus 5.5** (`claude-opus-5-5`) in **Claude Code** (desktop app), from a few messages in Czech by
[@terechee](https://x.com/terechee): "a different animal, cut paper, all the Christmas kitsch, Ostrava, jokes about
Czechia, snow, the time of day of the visitor, responsive". Then a few rounds of notes on the hat, the legs and
the signs. Vite + TypeScript, no other libraries. The working context of the session was about 455k tokens when the
page was published.

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```

Handy query parameters for checking: `?t=21.5` (any hour), `?lang=cs`, `?auto` (autopilot), `?dist=2300`
(start near the river), `?debug` (hit boxes).
