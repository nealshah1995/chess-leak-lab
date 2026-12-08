# Chess Leak Lab: notes for any AI agent working on this project

Chess Leak Lab is a free chess improvement site. It pulls a player's games from Chess.com or Lichess, analyses them with Stockfish in the browser, finds the mistakes that cost the most points, and trains them. Everything runs in the visitor's browser. There is no server, no database and no login.

## The one rule that matters

`public/index.html` is generated. Never edit it by hand.
Edit the files in `src/`, then run `python3 build.py`, which rewrites `public/index.html`. Commit both.

## Do not restructure

- Do not convert this to React, Vue, TypeScript, Next.js, Vite or any framework.
- Do not add a Node/Express/Flask server. The site is static files only.
- Do not split the page into multiple HTML pages or add a router library. Navigation is hash-based (`#home`, `#games`, ...).
- Do not add npm dependencies to the app. The only bundled libraries are in `vendor/`.
If a request seems to need one of these, stop and ask the owner first.

## Layout

- `src/body.html`: all markup and CSS. The design tokens and the current look live in the last `<style id="skin">` block.
- `src/rep.js`: built-in opening courses.
- `src/parts/*.js`: the app, in load order (the order is the `ORDER` list in `build.py`). A new file must be added to that list.
- `vendor/`: Chessground 9.1.1 and chess.js 0.10.3 bundled as `vendor.js`, plus Chessground's CSS.
- `public/index.html`: the built site. Publish this folder.
- `tests/`: headless browser checks with mocked network (see the top of `tests/run.py`).

## How the script is put together

All parts are concatenated inside a single `{ }` block in one `<script>`. Consequences:

- `let`, `const` and `async function` declarations are not globals. Plain `function` declarations are visible across parts.
- Order matters. A `const` declared in a later part cannot be read by code that runs at load time in an earlier part. Shared state that early code needs goes in `00_pre.js`.
- Names must be unique across all parts. Search before adding a helper (past clashes: `THEMES`, `pieceCount`, `loadScript`).
- The code is dense and uses short helper names (`$`, `esc`, `pct`, `fmt`, `LS`). Match the surrounding style; do not reformat files.

## Data and privacy

- Settings and progress: `localStorage`, keys prefixed `cll.`. Analysis cache and downloaded engine files: IndexedDB database `cll`, store `kv`.
- The Lichess token (`cll.lctok`) is typed by the visitor, stays in their browser, is sent only to lichess.org, and is excluded from backups. Keep it that way.
- Outside requests the page makes: api.chess.com, lichess.org, tablebase.lichess.ovh, cdn.jsdelivr.net (Stockfish 17.1, onnxruntime-web, Maia 3 model), cdnjs.cloudflare.com (Stockfish 10), unpkg and Hugging Face (Maia fallbacks), Google Fonts. Do not add analytics, trackers or new third-party hosts without asking.

## Design rules

Black and white, like the pieces. Colour (green, red, orange, gold) only where it means something: move quality, better or worse. Selection is shown by inversion. One typeface (Archivo), with width and weight for hierarchy. Flat sheets and divider rows, not boxed cards. No shadows, gradients, pill tags, all-caps labels, emoji, or strings joined with middle dots. Check light theme, dark theme and phone width after visual changes.

## Checks before finishing a change

1. `python3 build.py`
2. `node -e "const s=require('fs').readFileSync('public/index.html','utf8');const a=s.split('<script>');new Function(a[a.length-1].split('</script>')[0]);console.log('syntax ok')"`
3. Open the page, load games, and confirm there are no console errors on the screens you touched.

## Open items before a public launch

- Rename the "Game review" page and the Brilliant / Great / Miss labels (Chess.com asks third-party tools not to reuse its feature names).
- Decide the licence (see `THIRD-PARTY.md`): the board library is GPL-3.0, so a public site must offer this source code unless the board is replaced.
- Host the engine files and the Maia model on the site itself instead of public CDNs.
- Bundle a puzzle set instead of calling the Lichess puzzle API.
- Add privacy and credits pages. Test with real accounts on Safari, Firefox and phones.
