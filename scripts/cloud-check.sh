#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
(cd server
  export DATABASE_URL=postgresql://dev:dev@127.0.0.1:5432/schedulewise_test
  ./node_modules/.bin/prisma validate
  node --check server.js
  find routes middleware -name '*.js' -print0 | xargs -0 -n 1 node --check
  node --input-type=module -e "await import('./routes/institutionRoutes.js'); await import('./routes/adminRoutes.js')"
)
npm --prefix client run build
