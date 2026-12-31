# Changelog

## 1.2.1

- Quick start: the refresh of the character list now waits until the first chat has opened, or for 5 seconds if none is opened. Before, it could hold up opening the first card.
- Added the time until the first card is open to the [benchmarks](docs/benchmarks.md#first-card)
- Tested with SillyTavern 1.20.2

## 1.2.0

First public release.

- Removed the exact search and tag suggestions. They are now a separate extension, [Tag Search](https://github.com/CttCJim/ST-TagSearch).
- Corrected the tested impact of the fast tag bar when quick start is also on

## 1.1.0 (not published)

- Quick start: uses the saved character list while loading, and loads the files of all extensions at once
- ST-Plus now loads before other extensions

## 1.0.0 (not published)

First version. Combines two earlier extensions, Tag Search and Fast Tags.

- Exact tag and word search
- Tag suggestions, with their own switch
- Fast tag bar
- Info button for each feature
- Fixed: choosing a suggested tag could garble the search if the typed tag had accents, underscores or hyphens
