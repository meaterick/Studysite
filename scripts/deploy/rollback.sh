#!/usr/bin/env bash
# 이전 릴리스로 즉시 롤백한다. 사용법: DEPLOY_DIR=... DOMAIN=... rollback.sh [릴리스 디렉터리]
set -euo pipefail
: "${DEPLOY_DIR:?DEPLOY_DIR is required}"
: "${DOMAIN:?DOMAIN is required}"

HERE="$(cd "$(dirname "$0")" && pwd)"
RELEASES="$DEPLOY_DIR/releases"
STATE_PORT="$DEPLOY_DIR/active-port"
STATE_NAME="$DEPLOY_DIR/active-name"
LOCK_FILE="$DEPLOY_DIR/.deploy.lock"
NGINX_CONF="/etc/nginx/sites-available/aegis-ai-study.conf"
BASE_NAME="aegis-ai-study"

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "::error::배포 또는 롤백 작업이 이미 실행 중입니다."
  exit 1
fi

TARGET="${1:-}"
if [ -z "$TARGET" ]; then
  TARGET="$(ls -1dt "$RELEASES"/* 2>/dev/null | sed -n '2p' || true)"
fi
if [ -z "$TARGET" ] || [ ! -f "$TARGET/server.js" ]; then
  echo "::error::롤백할 이전 릴리스를 찾지 못했습니다: ${TARGET:-없음}"
  exit 1
fi

NGINX_PORT="$(grep -oE '127\.0\.0\.1:(3000|3001)' "$NGINX_CONF" 2>/dev/null | head -n 1 | cut -d: -f2 || true)"
ACTIVE_PORT="${NGINX_PORT:-$(cat "$STATE_PORT" 2>/dev/null || echo 3000)}"
ACTIVE_NAME="${BASE_NAME}-${ACTIVE_PORT}"
if [ "$ACTIVE_PORT" = "3000" ]; then NEW_PORT=3001; else NEW_PORT=3000; fi
NEW_NAME="${BASE_NAME}-${NEW_PORT}"

echo "rolling back: ${ACTIVE_NAME} @ ${ACTIVE_PORT} -> ${NEW_NAME} @ ${NEW_PORT} (${TARGET})"
pm2 delete "$NEW_NAME" >/dev/null 2>&1 || true
APP_NAME="$NEW_NAME" APP_PORT="$NEW_PORT" APP_DIR="$TARGET" pm2 start "$DEPLOY_DIR/ecosystem.config.js"

healthy=0
for _ in $(seq 1 60); do
  if curl -fsS -m 3 "http://127.0.0.1:${NEW_PORT}/api/health" >/dev/null 2>&1; then healthy=1; break; fi
  sleep 1
done
if [ "$healthy" != 1 ]; then
  echo "::error::롤백 대상 릴리스가 정상 응답하지 않습니다."
  pm2 delete "$NEW_NAME" || true
  exit 1
fi

DOMAIN="$DOMAIN" bash "$HERE/nginx-site.sh" "$NEW_PORT"
tmp_p="$(mktemp "${STATE_PORT}.XXXXXX")"; printf '%s\n' "$NEW_PORT" > "$tmp_p"; mv -f "$tmp_p" "$STATE_PORT"
tmp_n="$(mktemp "${STATE_NAME}.XXXXXX")"; printf '%s\n' "$NEW_NAME" > "$tmp_n"; mv -f "$tmp_n" "$STATE_NAME"
sleep 2
pm2 delete "$ACTIVE_NAME" >/dev/null 2>&1 || true
pm2 save
echo "rollback complete: ${NEW_NAME} @ ${NEW_PORT} -> ${TARGET}"
