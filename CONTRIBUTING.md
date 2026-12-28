# Contributing

There is no build step. The browser loads the files as they are.

## Layout

| Path | Contents |
|---|---|
| `index.js` | Entry point: the hooks named in `manifest.json` |
| `src/core.js` | Everything imported from SillyTavern. Look here first after an update breaks something. |
| `src/registry.js` | The list of features, and the code that turns them on and off |
| `src/settings.js` | Saved settings |
| `src/ui.js` | Settings panel and info popups |
| `src/features/` | One file per feature |
| `src/character-list.js` | Comparing character lists, for quick start. No SillyTavern imports. |
| `src/extension-files.js` | Loading extension files in advance, for quick start |
| `src/tag-index.js` | How the fast tag bar works. No SillyTavern imports. |
| `templates/` | HTML for the settings panel and info popups |
| `tests/` | Unit tests |
| `tools/` | Test library generator and benchmark |

## Adding a feature

1. Create `src/features/<name>.js` that exports a `Feature` (described in `src/registry.js`).
2. Create `templates/info-<name>.html` with what it does, its tested impact and its limitations.
3. Add the feature to the list in `src/registry.js`. The checkbox and info button appear by themselves.
4. Add tests, and update `README.md` and `CHANGELOG.md`.

`enable()` and `disable()` must be safe to call repeatedly, and must take effect without a reload.

## Testing

    npm test

This needs Node.js 20 or later, and nothing has to be installed first.

To try changes, use a separate checkout of SillyTavern. Don't start a test server in a folder that you use for real, even with other data: on start, the server moves files from older versions out of its own folder.

    git clone https://github.com/SillyTavern/SillyTavern st-test
    cd st-test
    npm ci
    mkdir test-results
    node <ST-Plus folder>/tools/make-test-library.js --sillytavern . --out test-results/data

The generator needs Node.js 22.2 or later. Copy ST-Plus into `test-results/data/default-user/extensions/`, then start the server:

    node server.js --configPath ./test-results/config.yaml --dataRoot ./test-results/data --port 8011 --listen false --browserLaunchEnabled false

The first start creates `test-results/config.yaml`. Set `performance.lazyLoadCharacters: true` there to test quick start, and restart.

Check at least:

- each feature on and off, and with a reload in between
- quick start with an outdated list: change cards on another device or browser, reload here, and at once open a group, an old card, and a deleted card (the comment at the top of `quick-start.js` explains the risks)
- **Manage Tags > Prune**, which must not list an extra reference
- the browser console, for new errors

## Interface text

Follow SillyTavern's own guide in `.agents/skills/st-ui-text/SKILL.md`: short, neutral, and only what the user needs. Use `data-i18n` in templates and `translate()` in code. There are no translations yet.

Only publish figures you have measured, and say what they were measured with.
