#!/usr/bin/env bash
#
# Start गedi: the backend and the frontend together, in the terminal you run this from
# (for example the VS Code terminal). Both servers print into this one terminal.
#
#   ./start.sh            backend + frontend dev server (opens http://localhost:5173)
#   ./start.sh build      backend + a production build of the frontend, previewed
#
# Press Ctrl+C once to stop both servers.
# Before the first run: set up backend/.env and the database (see backend/README.md).
# Want each server in its own VS Code terminal panel instead? Run the VS Code task
# "Start Gedi" (Terminal → Run Task…).

set -e                                # stop at the first error
ROOT="$(cd "$(dirname "$0")" && pwd)" # the gedi folder, wherever this script is called from

# 1. Check the things we need are there.
if ! command -v npm >/dev/null 2>&1; then
  echo "npm was not found. Install Node.js 22 or newer from https://nodejs.org and try again."
  exit 1
fi

if [ ! -f "$ROOT/backend/.env" ]; then
  echo "backend/.env is missing. Copy backend/.env.example to backend/.env and fill it in."
  exit 1
fi

# 2. Make sure MongoDB is running, because the backend cannot start without it.
#    (Skipped if MongoDB was not installed with Homebrew, e.g. when you use Atlas.)
if command -v brew >/dev/null 2>&1 && brew list mongodb-community >/dev/null 2>&1; then
  if ! brew services list | grep -q "mongodb-community.*started"; then
    echo "Starting MongoDB…"
    brew services start mongodb/brew/mongodb-community
  fi
fi

# 3. Install packages if they are missing, or if package.json changed since the last install.
install_if_needed() {
  if [ ! -d "$1/node_modules" ] || [ "$1/package.json" -nt "$1/node_modules" ]; then
    echo "Installing packages in $1…"
    (cd "$1" && npm install)
  fi
}
install_if_needed "$ROOT/backend"
install_if_needed "$ROOT"

# 4. When this script ends (Ctrl+C, or a server stops), stop everything it started.
#    "kill 0" means: stop every process this script started, the backend included.
#    (trap "" TERM first makes the script ignore that stop signal itself, so it exits quietly.)
trap 'trap "" TERM; kill 0' EXIT

# 5. Start the backend in the background (the "&" at the end), then wait until it answers,
#    so the frontend doesn't open in the browser before the API is ready.
(cd "$ROOT/backend" && npm run dev) &

echo "Waiting for the backend…"
for i in $(seq 1 20); do
  curl -s http://localhost:4000/api/health >/dev/null && break
  sleep 1
done

# 6. Start the frontend in the foreground. "--clearScreen false" stops Vite from wiping
#    the backend's messages off the screen.
cd "$ROOT"
if [ "$1" = "build" ]; then
  npm run build
  npm run preview -- --open
else
  npm run dev -- --open --clearScreen false   # --open launches the browser for you
fi
