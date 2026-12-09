# Chess Leak Lab

A free chess improvement site: it reads your games from Chess.com or Lichess, analyses them in your browser, finds the mistakes that cost you the most points, and trains them.

## Run it

Open `public/index.html` in a browser. Nothing to install.

## Change it

1. Edit files in `src/` (never `public/index.html`, which is generated).
2. Run `python3 build.py`.
3. Reload the page.

`CLAUDE.md` explains the structure and the rules for AI coding agents. Read it, or have your agent read it, before making changes. `replit.md` is the notes file Replit's Agent keeps for itself; leave it to Replit.

## Publish it

It is a static site: publish the `public` folder. No build command or server is needed on the host.

- Replit: Publish, choose Static, set the public directory to `public`.
- Any other static host (Cloudflare, Netlify, GitHub Pages): point it at `public`.

## Accounts

Google sign-in and saving to an account are optional and run on Firebase. They are switched on by the Firebase web config in `FBCFG` in `src/parts/13m_cloud.js`; set it to `null` to switch them off. The Firebase project needs the rules in `firestore.rules` (put your own Google address where it says `OWNER_EMAIL_HERE`; that account can then open the Admin page at `#admin`). `replit.md` lists the Firebase console setup and the security rule.

## Licence

GNU General Public License, version 3 (see `LICENSE`), because the board library is licensed that way. `THIRD-PARTY.md` lists the bundled libraries and their licences.
