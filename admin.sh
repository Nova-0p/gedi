#!/usr/bin/env bash
#
# Start the गedi admin tool: see every plan and its chat, delete plans or
# messages, or clear the database. It runs only on this computer and opens
# http://localhost:4100 in your browser.
#
#   ./admin.sh
#
# Press Ctrl+C to stop it.
# CAREFUL: it works on the database named in backend/admin.env, which is the
# LIVE website's database on Atlas. Deletes there cannot be undone.

set -e                                # stop at the first error
ROOT="$(cd "$(dirname "$0")" && pwd)" # the gedi folder, wherever this script is called from
URL="http://localhost:4100"

# 1. Check the things we need are there.
if ! command -v npm >/dev/null 2>&1; then
  echo "npm was not found. Install Node.js 22 or newer from https://nodejs.org and try again."
  exit 1
fi

if [ ! -f "$ROOT/backend/admin.env" ]; then
  echo "backend/admin.env is missing. Create it with one line:"
  echo "  MONGODB_URI=<your Atlas connection string, ending in /gedi?...>"
  exit 1
fi

# 2. Install the backend's packages if they are missing.
if [ ! -d "$ROOT/backend/node_modules" ]; then
  echo "Installing packages in backend…"
  (cd "$ROOT/backend" && npm install)
fi

# 3. Open the browser once the tool answers. This waits in the background
#    (the "&" at the end) while the tool starts in step 4.
(
  for i in $(seq 1 20); do
    if curl -s "$URL/api/stats" >/dev/null; then
      open "$URL"
      break
    fi
    sleep 1
  done
) &

# 4. Start the tool. It keeps running in this terminal until you press Ctrl+C.
cd "$ROOT/backend"
npm run admin
