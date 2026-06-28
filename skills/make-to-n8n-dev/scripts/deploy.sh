#!/usr/bin/env bash
set -euo pipefail

CLIENT_SLUG="${1:?usage: deploy.sh <client_slug>}"
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CLIENT_DIR="$SKILL_DIR/clients/$CLIENT_SLUG"

# shellcheck source=/dev/null
source "$CLIENT_DIR/.env"
: "${N8N_BASE_URL:?N8N_BASE_URL not set}"
: "${N8N_API_KEY:?N8N_API_KEY not set}"

WF_DIR="$CLIENT_DIR/n8n_workflows"
LOG="$CLIENT_DIR/deployment.log"
: > "$LOG"

if [[ ! -d "$WF_DIR" ]]; then
  echo "No translated workflows in $WF_DIR. Run translate.py first." >&2
  exit 1
fi

echo "Uploading workflows to $N8N_BASE_URL (all inactive)..."

shopt -s nullglob
for WF in "$WF_DIR"/*.json; do
  [[ "$WF" == *.warnings.json ]] && continue
  FNAME="$(basename "$WF")"
  SID="${FNAME%%_*}"
  echo "  Uploading $FNAME"

  # Force inactive on upload — never auto-enable migrated workflows.
  PAYLOAD="$(python3 -c "
import json, sys
wf = json.load(open('$WF'))
wf['active'] = False
# Tag and annotate so it's traceable back to the Make scenario.
tags = wf.get('tags') or []
if 'migrated-from-make' not in [t.get('name') if isinstance(t, dict) else t for t in tags]:
    tags.append({'name': 'migrated-from-make'})
wf['tags'] = tags
desc = wf.get('settings', {}).get('description', '') or ''
note = f'[migrated from Make scenario $SID]'
if note not in desc:
    wf.setdefault('settings', {})['description'] = (desc + ' ' + note).strip()
print(json.dumps(wf))
")"

  RESP="$(curl -fsSL -X POST \
    -H "X-N8N-API-KEY: $N8N_API_KEY" \
    -H "Content-Type: application/json" \
    -d "$PAYLOAD" \
    "$N8N_BASE_URL/api/v1/workflows" 2>&1)" || {
      echo "    FAILED: $RESP" | tee -a "$LOG"
      continue
    }

  N8N_ID="$(echo "$RESP" | python3 -c 'import json,sys;print(json.load(sys.stdin).get("id",""))')"
  echo "$N8N_ID <- $SID ($FNAME)" >> "$LOG"
  echo "    OK n8n_id=$N8N_ID"
done

echo
echo "Done. Deployment log: $LOG"
echo "All workflows are INACTIVE. Activate manually after QA."
