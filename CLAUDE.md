# Chess Leak Lab: notes for any AI agent working on this project

Chess Leak Lab is a free chess improvement site. It pulls a player's games from Chess.com or Lichess, analyses them with Stockfish in the browser, finds the mistakes that cost the most points, and trains them. Everything runs in the visitor's browser and there is no server of our own. Signing in is optional: Google sign-in and saving to an account run on Firebase, called straight from the browser.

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
- `src/parts/13n_stats.js`: the Stats page (`#stats`). Every chart is hand-built inline SVG (`stLine`, `stBars`, `stDonut`, `stRadar`, `stCal`, `stSplit`); do not add a chart library. Hover text comes from `data-tip` attributes.
- `vendor/`: Chessground 9.1.1 and chess.js 0.10.3 bundled as `vendor.js`, plus Chessground's CSS.
- `public/index.html`: the built site. Publish this folder.
- `tests/`: headless browser checks with mocked network (see the top of `tests/run.py`). `CLOUD=1` with `tests/steps/cloud.json` tests accounts against a fake Firebase.

## How the script is put together

All parts are concatenated inside a single `{ }` block in one `<script>`. Consequences:

- `let`, `const` and `async function` declarations are not globals. Plain `function` declarations are visible across parts.
- Order matters. A `const` declared in a later part cannot be read by code that runs at load time in an earlier part. Shared state that early code needs goes in `00_pre.js`.
- Names must be unique across all parts. Search before adding a helper (past clashes: `THEMES`, `pieceCount`, `loadScript`).
- The code is dense and uses short helper names (`$`, `esc`, `pct`, `fmt`, `LS`). Match the surrounding style; do not reformat files.

## Accounts (optional Google sign-in)

All of it is in `src/parts/13m_cloud.js`.

- `FBCFG` at the top of that file holds the Firebase web config of the owner's project (`chess-leak-lab`). Setting it to `null` hides the feature and nothing is loaded from Google. Sign-in only works on the domains authorised in the Firebase console (chessleaklab.com and its subdomains, localhost). The config is public by design; the Firestore rules protect the data.
- The Firebase SDK (version pinned in `FBU`) is loaded from gstatic shortly after the page opens (`cloudWarm`), so that the Google window can open inside the click. Never put an `await` before `signInWithPopup`: browsers block a pop-up that does not open in the same click. No account request is made until someone signs in.
- Stored per user in Firestore: `users/{uid}/s/kv` (every synced setting in one document, each with a last-changed time), `users/{uid}/s/ix` (index of analysis buckets), `users/{uid}/an/00`..`0f` (saved analysis in 16 buckets). Documents are gzipped JSON and must stay under 1 MiB.
- Required Firestore rule: `match /users/{uid}/{document=**} { allow read, write: if request.auth != null && request.auth.uid == uid; }`
- Settings merge per key, newest change wins. `LS.set` records the change time in `LSTS`; always write settings through `LS.set`, never `localStorage.setItem`, or the change will not sync.
- Keys listed in `CL_LOCAL` (`src/parts/00_pre.js`) never leave the device. Add any new device-specific or secret key there.
- Saved analysis is pooled across devices. Call `anDirty(key)` after storing a new `ev:` or `rv:` entry.
- Keep reads and writes low: the free tier allows 50,000 reads and 20,000 writes a day across all users. Do not sync on a short timer or add per-item documents.

## Data and privacy

- Settings and progress: `localStorage`, keys prefixed `cll.`. Analysis cache and downloaded engine files: IndexedDB database `cll`, store `kv`.
- The Lichess token (`cll.lctok`) is typed by the visitor, stays in their browser, is sent only to lichess.org, and is excluded from backups. Keep it that way.
- For everyone: www.gstatic.com (Firebase SDK files). For signed-in users only: identitytoolkit.googleapis.com and securetoken.googleapis.com (sign-in), firestore.googleapis.com (saved data), and the project's firebaseapp.com sign-in window.
- Outside requests the page makes for everyone: api.chess.com, lichess.org, tablebase.lichess.ovh, cdn.jsdelivr.net (Stockfish 17.1, onnxruntime-web, Maia 3 model), cdnjs.cloudflare.com (Stockfish 10), unpkg and Hugging Face (Maia fallbacks), Google Fonts. Do not add analytics, trackers or new third-party hosts without asking.

## Design rules

Black and white, like the pieces. Colour (green, red, orange, gold) only where it means something: move quality, better or worse. Selection is shown by inversion. One typeface (Archivo), with width and weight for hierarchy. Flat sheets and divider rows, not boxed cards. No shadows, gradients, pill tags, all-caps labels, emoji, or strings joined with middle dots. Check light theme, dark theme and phone width after visual changes.

## Checks before finishing a change

1. `python3 build.py`
2. `node -e "const s=require('fs').readFileSync('public/index.html','utf8');const a=s.split('<script>');new Function(a[a.length-1].split('</script>')[0]);console.log('syntax ok')"`
3. Open the page, load games, and confirm there are no console errors on the screens you touched.

## Open items before a public launch

- Chess.com asks third-party tools not to reuse its feature names, move-classification glyphs, board colours or UI. Done so far: "Game breakdown" (not "Game review"), labels Sacrifice / Only move / Strong / Theory / Missed chance in our own colours, the "Sage" board in place of Chess.com's green. Keep new features clear of their names and look.
- The project is GPL-3.0 (`LICENSE`) because the board library is. The GitHub repository must be public, and the About page links to it.
- Host the engine files and the Maia model on the site itself instead of public CDNs.
- Bundle a puzzle set instead of calling the Lichess puzzle API.
- Privacy and terms (`#privacy`) and About and credits (`#about`) live in `src/body.html`. Update both when data handling or third-party services change. Link `#privacy` from Google's sign-in consent screen. Test with real accounts on Safari, Firefox and phones.
