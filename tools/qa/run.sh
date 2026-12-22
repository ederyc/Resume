#!/bin/sh
# Runs the portfolio QA check (check.js) in headless Chrome.
# Usage: sh tools/qa/run.sh [--external]
# Needs Google Chrome and Node. puppeteer-core (no browser download) is installed here on first run.
set -e
here=$(cd "$(dirname "$0")" && pwd)
cd "$here"
[ -d node_modules/puppeteer-core ] || npm install --silent --no-audit --no-fund
node check.js "$@"
