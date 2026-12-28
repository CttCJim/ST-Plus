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

The current character list arrived 1.2–2.2 seconds after the page was ready.

Where the time goes without quick start, on the same computer: SillyTavern's own files and settings take about 1.5 s, starting the extensions 1–1.5 s, and the character list 1–2 s. The list alone took 7 s on the first start with a new library, before the server had filled its cache. Quick start removes the wait for the list, whatever its length, and shortens the wait for extensions. It can't affect what happens before extensions start.

The times come from marks added to SillyTavern's start-up code by a test proxy, which slows every load a little.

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
