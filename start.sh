#!/usr/bin/env bash
#
# Start गedi on your machine.
#
#   ./start.sh            start the dev server (http://localhost:5173)
#   ./start.sh build      make a production build and preview it
#
# The first run installs the dependencies; after that it starts straight away.

set -e                      # stop at the first error
cd "$(dirname "$0")"        # always run from this folder, wherever it is called from

if ! command -v npm >/dev/null 2>&1; then
  echo "npm was not found. Install Node.js 20 or newer from https://nodejs.org and try again."
  exit 1
fi

# Install dependencies if they are missing, or if package.json changed since the last install.
if [ ! -d node_modules ] || [ package.json -nt node_modules ]; then
  echo "Installing dependencies…"
  npm install
fi

if [ "$1" = "build" ]; then
  npm run build
  npm run preview -- --open
else
  npm run dev -- --open     # --open launches the browser for you
fi
