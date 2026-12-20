#!/bin/sh
set -euo pipefail

if [ -n "${DATABASE_URL:-}" ]; then
  echo "Applying Prisma migrations..."
  if [ -d "apps/backend/prisma/migrations" ] && [ "$(ls -A apps/backend/prisma/migrations 2>/dev/null)" ]; then
    npx prisma migrate deploy --schema apps/backend/prisma/schema.prisma
  else
    npx prisma db push --schema apps/backend/prisma/schema.prisma
  fi
else
  echo "DATABASE_URL not set, skipping migrations."
fi

echo "Starting API..."
exec node apps/backend/dist/index.js
