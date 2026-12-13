#!/bin/zsh
# Double-click this file in Finder to start Vatra in your browser.
# Close this Terminal window (or press Ctrl+C) to stop the game server.

cd "$(dirname "$0")"

# Pick up Node from the usual install locations (Homebrew, nvm, installer).
export PATH="$HOME/.local/node/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
[ -s "$HOME/.nvm/nvm.sh" ] && source "$HOME/.nvm/nvm.sh"

if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js is not installed."
  echo "Install the LTS version from https://nodejs.org, then double-click this file again."
  open "https://nodejs.org"
  read -k 1 "?Press any key to close..."
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "First run: installing dependencies (one time only)..."
  npm install || { read -k 1 "?Install failed. Press any key to close..."; exit 1; }
fi

echo "Starting Vatra... the game will open in your browser."
BROWSER=Safari npm run dev -- --open
