# vatra-game

## Run the game

**Double-click `Start Vatra.command`** in Finder. It opens the game in your browser.
Close the Terminal window to stop it.

**In VS Code:** press **Cmd+Shift+B**. Stop it with the trash-can icon on the terminal panel.

Node.js is installed in `~/.local/node` and dependencies are already installed.
If macOS blocks it ("unidentified developer"), right-click the file → **Open** → **Open**. You only need to do that once.

### Why not Live Server?

The game is written in TypeScript, which browsers can't run directly, so Live Server
on `index.html` shows a blank page. `Start Vatra.command` runs Vite, which compiles it on the fly
and reloads the page when you edit code.

### A single file you can double-click

`npm run build:single` produces `dist-single/index.html`, the whole game in one file.
Double-click it to play with no server at all.

## The website

playvatra.com is built by Netlify from the main branch with `npm run build`: a tiny page, with the code and the
sounds in separate files beside it. Keep it that way: traffic is paid for by size, and most visitors are bots
that only fetch the page.

- A push deploys only when something the site is made of has changed (the `ignore` line in `netlify.toml`).
- **Statistics:** tap the VATRA title five times, or open `/stats`. The passphrase is the `STATS_KEY` environment
  variable in Netlify. The game sends one anonymous summary per playthrough (`src/stats.ts`), and the functions in
  `netlify/functions` keep it in Netlify Blobs.
- To try the statistics on this computer: `STATS_KEY=test npx netlify-cli dev`, then open `http://localhost:8888`.
- `public/og.jpg` is the picture shown when the link is shared.
