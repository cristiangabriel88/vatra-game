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

`npm run build` produces `dist/index.html`, the whole game in one file.
Double-click it to play with no server at all.
