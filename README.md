# ST-Plus

A [SillyTavern](https://github.com/SillyTavern/SillyTavern) extension by CttCJim that makes large libraries start and respond faster. Each feature has its own switch.

**ST-Plus is temporary.** Speed fixes for SillyTavern itself are proposed in [#6601](https://github.com/SillyTavern/SillyTavern/pull/6601), [#6602](https://github.com/SillyTavern/SillyTavern/pull/6602) and [#6670](https://github.com/SillyTavern/SillyTavern/pull/6670). As such fixes are released, the matching features will be removed here.

## Features

| Feature | What it does |
|---|---|
| **Quick start** | Opens SillyTavern with the character list from your last visit, then refreshes it in the background once your first chat has opened. |
| **Fast tag bar** | Speeds up the tag filter bar, which SillyTavern redraws on every list refresh. |

Both are on by default. To change them, open **Extensions > ST-Plus**. Changes apply immediately, except that quick start helps from the second visit in each browser. The info button next to each feature explains it and shows its tested impact.

ST-Plus doesn't change your cards, tags, chats or any SillyTavern files.

**Privacy:** quick start keeps a copy of the character list (names, tags, creators and creator notes) in your browser's storage. Nothing is sent anywhere. Turning the feature off deletes the copy.

For exact tag search, see [Tag Search](https://github.com/CttCJim/ST-TagSearch).

## Tested impact

Measured with a generated library of 6,000 cards, 4,700 tags and 78,000 tag assignments:

| | Without ST-Plus | With ST-Plus |
|---|---|---|
| Loading screen, on the same computer | 4.0–4.1 s | 2.6–2.8 s |
| Loading screen, on a slow network (60 ms delay) | 13.5–14.1 s | 9.4–9.6 s |
| Redrawing the tag bar | 370–540 ms | 29–105 ms |

Small libraries won't see a difference in speed. See [docs/benchmarks.md](docs/benchmarks.md) for the method and how to measure your own library.

## Install

Requires SillyTavern 1.20.1 or later.

1. In SillyTavern, open **Extensions** and select **Install extension**.
2. Paste `https://github.com/CttCJim/ST-Plus` and confirm.

To uninstall, open **Extensions > Manage extensions** and delete ST-Plus.

## Limitations

- Quick start uses the saved character list only with `performance.lazyLoadCharacters: true` in `config.yaml`. Without it, only the faster loading of extensions remains.
- With quick start, changes made on another device appear a few seconds after the page opens. A card opened during that refresh can take about half a second longer.
- With a group open, part of the group tag bar isn't sped up. The Manage Tags window isn't affected.
- Quick start replaces the browser's `fetch` function while it is on, to answer the first request for the character list. This can conflict with other extensions that do the same.
- ST-Plus relies on parts of SillyTavern that can change between versions. It was tested with 1.20.1 and 1.20.2.

## Troubleshooting

If something looks wrong after a SillyTavern update, turn the features off one at a time to find the cause. Error messages in the browser console (F12) start with `[ST-Plus]`.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

This extension was written with the help of Claude Code.

## Support the author

This extension is free, and all of its features always will be. If it helps you and you'd like to support my work, you can do that here:

- [Patreon](https://www.patreon.com/CttCJim)
- [Ko-fi](https://ko-fi.com/cttcjim)
- Bitcoin (BTC): `bc1qjhqks79z20ymczk0fxtzg9n5j7y74usxgadm2j`
- Litecoin (LTC): `ltc1qsrk2j7yn43q505ltf46n5jnue3fa6xcs2gzxfe`

Bug reports and ideas help just as much.

## License

AGPL-3.0, the same as SillyTavern. See [LICENSE](LICENSE).
