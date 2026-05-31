#!/usr/bin/env bash
set -euo pipefail

HOST="root@workminty.com"
REMOTE_DIR="/var/www/ielts-prep"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "==> Sync files to ${HOST}:${REMOTE_DIR}"
rsync -avz --delete \
  --exclude node_modules \
  --exclude .next \
  --exclude .git \
  --exclude '*.db' \
  --exclude '*.db-journal' \
  --exclude .env \
  "${ROOT}/" "${HOST}:${REMOTE_DIR}/"

echo "==> Install, migrate, build, restart on server"
ssh "${HOST}" bash -s <<'REMOTE'
set -euo pipefail
cd /var/www/ielts-prep

if [ ! -f .env ]; then
  JWT_SECRET=$(openssl rand -hex 32)
  cat > .env <<EOF
DATABASE_URL="file:./prod.db"
JWT_SECRET="${JWT_SECRET}"
NODE_ENV=production
PORT=3002
EOF
  echo "Created production .env"
fi

npm install
npx prisma db push
npm run db:seed
npm run generate:audio
npm run generate:listening-audio
npm run build

if pm2 describe ielts-prep >/dev/null 2>&1; then
  pm2 restart ielts-prep
else
  pm2 start deploy/ecosystem.config.cjs
fi
pm2 save
REMOTE

echo "==> Done. App should be on port 3002 (PM2: ielts-prep)"
