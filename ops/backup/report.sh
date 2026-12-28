#!/usr/bin/env bash
# NL6: tells the admin panel how the backup went, so a backup that fails, or
# stops running, shows on Ops health and in the morning email.
#
#   REPORT_KEY   the same value as BACKUP_REPORT_KEY in Vercel
#   OUTCOME      "success", or anything else for a failed run
#   BYTES, DOCUMENTS, REPO_BYTES   optional numbers
#   REPORT_URL   default https://bustandeen.com/api/cron/backup-report
#
# The key reaches curl through a pipe, never the command line.
set -euo pipefail

REPORT_URL="${REPORT_URL:-https://bustandeen.com/api/cron/backup-report}"
if [ -z "${REPORT_KEY:-}" ]; then
  echo "::warning::BACKUP_REPORT_KEY is not set: the admin panel does not hear of this backup."
  exit 0
fi

ok=false
[ "${OUTCOME:-}" = "success" ] && ok=true
body="{\"ok\":$ok"
for pair in "bytes:${BYTES:-}" "documents:${DOCUMENTS:-}" "repoBytes:${REPO_BYTES:-}"; do
  value="${pair#*:}"
  if [[ "$value" =~ ^[0-9]+$ ]]; then body="$body,\"${pair%%:*}\":$value"; fi
done
body="$body}"

# The status is checked here: some versions of curl end with 0 after --retry
# although the server refused.
status="$(printf 'header = "Authorization: Bearer %s"\n' "$REPORT_KEY" |
  curl --config - --silent --show-error --max-time 30 --retry 3 \
    --output /dev/null --write-out '%{http_code}' \
    --header 'Content-Type: application/json' --data "$body" "$REPORT_URL" || true)"
if [ "$status" != "200" ]; then
  echo "::error::The admin panel did not take the report (HTTP ${status:-none})." >&2
  exit 1
fi
echo "Reported to the admin panel."
