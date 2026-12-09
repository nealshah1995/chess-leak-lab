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
- `src/parts/13o_patterns.js`: the Analysis library card (`libHtml`, `analyzeBatch`: batches of unanalyzed games, newest first) and the Patterns page (`#patterns`), which reuses the Stats chart builders. Its comparisons are against the player's own opponents, measured the same way from both sides (`gSwing`'s `ol`, `ptGame`'s `down`). A note or a colour that says better or worse must pass `ptGap` (a gap bigger than chance); do not add one that speaks on a handful of games. From Patterns, `showGamesKind` opens Game breakdown on one kind of game (the Kind filter, `G_KINDS` and `gKindOk` in `11_game_reports.js`) and `startPlayout` replays a thrown game from the move where it slipped.
- `src/parts/13p_admin.js`: usage figures (`utStart`, `utBump`, `utFlush`) and the owner's Admin page (`#admin`, `renderAdmin`). See "Usage figures and the Admin page" below.
- `replit.md`: the notes file Replit's Agent keeps for itself. Never change it from outside Replit: when both sides edit it, the next pull in Replit stops halfway.
- `firestore.rules`: the Firestore rules the project must have. The owner pastes them into the Firebase console with their own address in place of `OWNER_EMAIL_HERE`.
- `vendor/`: Chessground 9.1.1 and chess.js 0.10.3 bundled as `vendor.js`, plus Chessground's CSS.
- `public/index.html`: the built site. Publish this folder.
- `tests/`: headless browser checks with mocked network (see the top of `tests/run.py`). `CLOUD=1` with `tests/steps/cloud.json`, `cloud2.json` and `admin.json` tests accounts and the Admin page against a fake Firebase. `VERBOSE=1` shows which step a console error came from. `INJECT='<js>'` appends code inside the app's script block, to reach its private state when profiling or comparing an old and a new function.

## How the script is put together

All parts are concatenated inside a single `{ }` block in one `<script>`. Consequences:

- `let`, `const` and `async function` declarations are not globals. Plain `function` declarations are visible across parts.
- Order matters. A `const` declared in a later part cannot be read by code that runs at load time in an earlier part. Shared state that early code needs goes in `00_pre.js`.
- Names must be unique across all parts. Search before adding a helper (past clashes: `THEMES`, `pieceCount`, `loadScript`).
- The code is dense and uses short helper names (`$`, `esc`, `pct`, `fmt`, `LS`). Match the surrounding style; do not reformat files.

## Accounts (optional Google sign-in)

All of it is in `src/parts/13m_cloud.js`.

- `FBCFG` at the top of that file holds the Firebase web config of the owner's project (`chess-leak-lab`). Setting it to `null` hides the feature and nothing is loaded from Google. Sign-in only works on the domains authorised in the Firebase console (the site's address, chesstuneup.com, which also covers its subdomains, and localhost). The config is public by design; the Firestore rules protect the data.
- The Firebase SDK (version pinned in `FBU`) is loaded from gstatic shortly after the page opens (`cloudWarm`), so that the Google window can open inside the click. Never put an `await` before `signInWithPopup`: browsers block a pop-up that does not open in the same click. No account request is made until someone signs in.
- Stored per user in Firestore: `users/{uid}/s/kv` (every synced setting in one document, each with a last-changed time), `users/{uid}/ac/{chunk}` (saved analysis in append-only chunks of up to `CL_PER` games) and `users/{uid}/s/ax` (the index of chunks, `{c:{chunkId:{n,s}}}`). Documents are gzipped JSON and must stay under 1 MiB. The index is always written with `{merge:true}`, so two devices never overwrite each other's entries.
- Each device appends to its own open chunk and starts a new one when it is full. A chunk written by another device is downloaded once; what a device has already seen is kept in IndexedDB under `cloudan`. A normal page load costs two reads (settings and the index). During an analysis run, uploads are held to one every `CL_AN_RUN`, with one more when the run ends.
- "Clear saved analysis" clears the device only. The account keeps its copy and Games & filters offers to load it back (`CLD.anPull`). Only deleting the account removes analysis from it. If a chunk a device has seen is missing from the index, the device uploads its analysis again; it never deletes because of what another device did.
- The first layout (`s/ix` and `an/00`..`0f`) is no longer read. `anDocs` still lists those documents so that deleting an account removes them.
- The Firestore rules are in `firestore.rules`: each account reads and writes only `users/{uid}/**`. When a feature needs a new collection or field, change that file in the same commit and tell the owner to publish it in the Firebase console before the site is republished.
- Settings merge per key, newest change wins. `LS.set` records the change time in `LSTS`; always write settings through `LS.set`, never `localStorage.setItem`, or the change will not sync.
- Keys listed in `CL_LOCAL` (`src/parts/00_pre.js`) never leave the device. Add any new device-specific or secret key there.
- Saved analysis is pooled across devices. Call `anDirty(key)` after storing a new `ev:` or `rv:` entry.
- Keep reads and writes low: the free tier allows 50,000 reads and 20,000 writes a day across all users. Do not sync on a short timer or add per-item documents.

## Data and privacy

- Settings and progress: `localStorage`, keys prefixed `cll.`. Analysis cache and downloaded engine files: IndexedDB database `cll`, store `kv`. Its keys: `ev:<site>:<id>:<depth>` and `rv:<site>:<id>` (analysis of a game), `last` (the raw games of the last pull), `prep` and `prep:N` (the prepared game list), `memo` (remembered mistake themes), `cloudan` (what this device has synced), `bin:*` (engine files). Backups hold `ev`, `rv` and `last` only.
- The Lichess token (`cll.lctok`) is typed by the visitor, stays in their browser, is sent only to lichess.org, and is excluded from backups. Keep it that way.
- For everyone: www.gstatic.com (Firebase SDK files) and firestore.googleapis.com (the anonymous daily usage counters). For signed-in users only: identitytoolkit.googleapis.com and securetoken.googleapis.com (sign-in), firestore.googleapis.com for their saved data, and the project's firebaseapp.com sign-in window.
- Outside requests the page makes for everyone: api.chess.com, lichess.org, tablebase.lichess.ovh, cdn.jsdelivr.net (Stockfish 17.1, onnxruntime-web, Maia 3 model), cdnjs.cloudflare.com (Stockfish 10), unpkg and Hugging Face (Maia fallbacks), Google Fonts. The site's own usage figures (below) are the only analytics. Do not add an outside analytics service, trackers or new third-party hosts without asking.

## Usage figures and the Admin page

The owner asked for these. All of it is in `src/parts/13p_admin.js`; the privacy page describes it to visitors and must stay in step with the code.

- `daily/{day}` (day is the number of days since 1970, UTC): totals for everyone, signed in or not. Counters only: visits, browsers per day, new browsers, seconds, games analyzed, signed-in browsers, phone visits, five buckets for where a visit came from, and fifteen for which part of the site was opened. Nothing that identifies a visitor may ever be added here: no username, no address of the referring page, no identifier.
- `usage/{uid}`: one small flat document per account: name, email, chess username and site, first and last visit, visits, active days, seconds, games in the library, games analyzed. Deleted with the account (`cloudDelete`).
- Only the owner can read either collection. Who the owner is is decided by `firestore.rules` alone; the address is never put in the code or this repository. The page asks for the figures and shows them if the rules allow it; the Admin link in the account menu appears on a device once that has worked (`cll.adm`, device-only).
- Everything the Admin page reads was written by other people's browsers. Force numbers with `adN`, cut and escape text, and keep the formula guard in `adCsv`.
- A browser that sends Global Privacy Control or Do Not Track sends no daily counters (`utQuiet`).
- Writes are kept few: one shortly after a visit starts, one every `UT_EVERY` while the page is in use, one when the tab is hidden. Waiting figures live in `cll.ut` (device-only). If the rules refuse a write, nothing is sent for `UT_DENY`.
- A new counter needs three changes together: the code, the key lists and limits in `firestore.rules`, and the fake rules at the top of `cloud()` in `tests/run.py`. `tests/steps/admin.json` (with `CLOUD=1`) covers the owner, another account, a signed-out visitor and a browser that asks not to be tracked.
- The rules can be checked for syntax with Firebase's own parser: `npm i eslint @firebase/eslint-plugin-security-rules`, then `eslint firestore.rules` with the plugin's `flat/recommended` config. That does not run them; only the Firebase console or emulator does.

## Return visits and big libraries

The point of the site is that a game is analyzed once. Someone with thousands of games must be able to come back, or add a batch, without waiting. Keep these in place:

- A return visit replays nothing and analyzes nothing. `loadPrep` reads the prepared games (`prep` is the manifest; `prep:N` holds `PREP_N` games each, with positions and moves packed into strings), `attachCached` reads every saved analysis in one transaction (`IDB.many`), and `memoLoad` restores the mistake themes. If `prep` is missing or damaged the games are replayed from `last`.
- Bump `PREP_V` whenever `parsePGN` or `prepGames` changes what a game object holds. Any cache that hangs off a game object (`ms`, `msE`, `msS`, `cq`, `sw`, `mt`, ...) must be in the delete list in `prepPack`, or it is written to disk with every game.
- Replay SAN in bulk with `sanMove(c,san)` (`03_PGN_parsing.js`), not `c.move(san)`. It finds the squares by piece geometry, lets chess.js make the move and checks the SAN that comes back, falling back to chess.js's own parser on any difference. It is about ten times faster and cannot change a result.
- `compute()` runs on every load and again and again during analysis, so it must stay cheap per analyzed game. No chess.js work per move or per drill there: drill move names are worked out when shown (`lazyP`), a game's derived moves are kept (`deriveC`), mistake themes are remembered on the evaluation objects and saved (`memoSave`), and `isSac` has an exact fast first look (`sacMaybe`).
- During analysis the report is rebuilt at most about a tenth of the time (`costR` in `analyzeAll`).
- The opening book is built in short slices after the page loads (`obStep`); `obBuild` finishes it when it is needed at once. The first game on Game breakdown is opened when that page is visited, not on every rebuild.
- Chessground cannot place arrows on a board with no size. Thumbnails (`mini`) do not animate, and `route()` puts aside the arrows of boards on the page being left (`Bd.park`); `redraw` brings them back.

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
- Privacy and terms (`#privacy`) and About and credits (`#about`) live in `src/body.html`. Update both when data handling or third-party services change. Link `https://chesstuneup.com/#privacy` from Google's sign-in consent screen. Test with real accounts on Safari, Firefox and phones.
