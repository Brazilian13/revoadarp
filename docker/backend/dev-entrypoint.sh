#!/bin/sh
set -euo pipefail

npm --workspace apps/backend exec prisma generate
npm --workspace apps/backend exec prisma db push

exec npm --workspace apps/backend run dev
