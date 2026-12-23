#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm --prefix client ci
npm --prefix server ci
(cd server && ./node_modules/.bin/prisma generate)
