#!/usr/bin/env bash
set -euo pipefail

CLIENT_SLUG="${1:?usage: extract.sh <client_slug>}"
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CLIENT_DIR="$SKILL_DIR/clients/$CLIENT_SLUG"

# shellcheck source=/dev/null
source "$CLIENT_DIR/.env"
: "${MAKE_API_TOKEN:?MAKE_API_TOKEN not set in $CLIENT_DIR/.env}"
: "${MAKE_ZONE:?MAKE_ZONE not set}"
: "${MAKE_TEAM_ID:?MAKE_TEAM_ID not set}"

BLUE_DIR="$CLIENT_DIR/blueprints"
mkdir -p "$BLUE_DIR"

slugify() {
  echo "$1" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-|-$//g' | cut -c1-60
}

echo "Listing scenarios in team $MAKE_TEAM_ID on $MAKE_ZONE..."
LIST_RESP="$(curl -fsSL \
  -H "Authorization: Token $MAKE_API_TOKEN" \
  "https://$MAKE_ZONE/api/v2/scenarios?teamId=$MAKE_TEAM_ID&pg%5Blimit%5D=10000")"

echo "$LIST_RESP" > "$CLIENT_DIR/_scenarios_list.json"

COUNT="$(echo "$LIST_RESP" | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["scenarios"]))')"
echo "Found $COUNT scenarios. Fetching blueprints..."

echo "$LIST_RESP" | python3 -c '
import json, sys
data = json.load(sys.stdin)
for s in data["scenarios"]:
    print(f"{s[\"id\"]}\t{s.get(\"name\",\"unnamed\")}\t{s.get(\"isActive\",False)}\t{s.get(\"scheduling\",{}).get(\"type\",\"?\")}")
' > "$CLIENT_DIR/_scenarios.tsv"

MANIFEST="$CLIENT_DIR/manifest.json"
echo "[" > "$MANIFEST"
FIRST=1

while IFS=$'\t' read -r SID NAME ACTIVE SCHED; do
  SLUG="$(slugify "$NAME")"
  OUT="$BLUE_DIR/${SID}_${SLUG}.json"
  echo "  [$SID] $NAME"
  if curl -fsSL \
      -H "Authorization: Token $MAKE_API_TOKEN" \
      "https://$MAKE_ZONE/api/v2/scenarios/$SID/blueprint" \
      -o "$OUT"; then
    MODULE_COUNT="$(python3 -c "
import json
b=json.load(open('$OUT'))
flow=b.get('response',{}).get('blueprint',{}).get('flow',[]) or b.get('blueprint',{}).get('flow',[]) or b.get('flow',[])
print(len(flow))
")"
    [[ $FIRST -eq 0 ]] && echo "," >> "$MANIFEST"
    FIRST=0
    cat >> "$MANIFEST" <<EOF
  {"id": "$SID", "name": $(printf '%s' "$NAME" | python3 -c 'import json,sys;print(json.dumps(sys.stdin.read()))'), "slug": "$SLUG", "active": $ACTIVE, "scheduling": "$SCHED", "modules": $MODULE_COUNT, "blueprint_file": "blueprints/${SID}_${SLUG}.json"}
EOF
  else
    echo "    FAILED to fetch blueprint for $SID — skipping" >&2
  fi
done < "$CLIENT_DIR/_scenarios.tsv"

echo "]" >> "$MANIFEST"
rm -f "$CLIENT_DIR/_scenarios.tsv"

echo
echo "Done. $COUNT blueprints in $BLUE_DIR/"
echo "Manifest: $MANIFEST"
echo "Next: review the manifest, then run translate.py $CLIENT_SLUG"
