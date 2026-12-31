# Benchmarks

## Results

Median times in milliseconds. Each range covers three page loads, with seven measurements per test.

| Test | `lazyLoadCharacters: true` | `lazyLoadCharacters: false` |
|---|---|---|
| Tag bar redraw, feature off | 476–540 | 367–420 |
| Tag bar redraw, feature on | 35–42 | 29–35 |
| Lookup of used tags only, feature off | 438–568 | 354–397 |
| Lookup of used tags only, feature on | 16–17 | 13–16 |

These were measured without quick start. With both features on and a saved character list in use, a tag bar redraw took 97–105 ms and the lookup 80–91 ms (four page loads, five measurements each, lazy loading on). The cause isn't known.

**Library:** 6,000 generated cards plus the one that comes with SillyTavern, 4,700 tags, 78,000 tag assignments. No real cards were used.

**Setup:** SillyTavern 1.20.1, Chromium 156, Windows 11, a desktop PC with a 24-thread processor.

## Start-up

Seconds until the loading screen closes, with `lazyLoadCharacters: true` and 12 other extensions installed.

| | Quick start off | Quick start on |
|---|---|---|
| Same computer (3 loads each) | 4.0–4.1 | 2.6–2.8 |
| 60 ms added to every request (2 loads each) | 13.5–14.1 | 9.4–9.6 |

These were measured with ST-Plus 1.2.0, where the current character list arrived 1.2–2.2 seconds after the page was ready. Since 1.2.1 it is requested once the first chat has opened, or after 5 seconds.

Where the time goes without quick start, on the same computer: SillyTavern's own files and settings take about 1.5 s, starting the extensions 1–1.5 s, and the character list 1–2 s. The list alone took 7 s on the first start with a new library, before the server had filled its cache. Quick start removes the wait for the list, whatever its length, and shortens the wait for extensions. It can't affect what happens before extensions start.

The times come from marks added to SillyTavern's start-up code by a test proxy, which slows every load a little.

## First card

Seconds until the first card in the list is open, when it is clicked as soon as the list appears.

| | Quick start off | Quick start, 1.2.0 | Quick start, 1.2.1 |
|---|---|---|---|
| Wait after the click | 0.20–0.23 | 0.91–0.97 | 0.19–0.22 |
| Card open, counted from page load | 6.0–6.2 | 4.1–4.2 | 3.4–3.5 |
| Same, with the browser slowed 4 times | 7.7–8.3 | 7.4–7.5 | 7.0–7.1 |

To build the current list, the server queues the file reads for all cards at once, so a card opened meanwhile waits behind them. In 1.2.0 that held up the first card. In 1.2.1 it can still hold up a card that is opened during the refresh: a first click 5.5 seconds after the list appeared took 0.55–0.63 s.

**Setup:** the same generated library and computer, SillyTavern 1.20.2, Chrome controlled by a script, and one other extension installed. Three or four loads each at normal speed, two each when slowed. Compare only within a row, because the computer's speed varied between runs. A slower device or server wasn't tested.

## Reading the results

- The tag bar is redrawn at least once per list refresh, so its time is added to every search, tag change and similar action.
- The fast tag bar's gain depends on how tags are spread. A tag that first appears late in the library takes longer to find without the index.
- Times differ between page loads and computers. Compare the ratios, not the exact numbers.

## Measuring your own library

With ST-Plus installed in a folder named `ST-Plus`, open the browser console (F12) on the SillyTavern page and run:

    (await import('/scripts/extensions/third-party/ST-Plus/tools/benchmark.js')).run()

The report contains only timings and counts, so it can be shared without revealing names or tags. The page doesn't respond while it runs.

## Repeating these tests

    node tools/make-test-library.js --sillytavern <SillyTavern folder> --out <new folder> --cards 6000 --tags 4700 --links 78000

These are the default sizes, and the same options always produce the same library. [CONTRIBUTING.md](../CONTRIBUTING.md#testing) explains how to start SillyTavern with it.
