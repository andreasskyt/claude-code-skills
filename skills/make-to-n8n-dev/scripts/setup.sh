#!/usr/bin/env bash
set -euo pipefail

CLIENT_SLUG="${1:?usage: setup.sh <client_slug>}"
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CLIENT_DIR="$SKILL_DIR/clients/$CLIENT_SLUG"
VENDOR_DIR="$SKILL_DIR/vendor/make-to-n8n-converter"
VENV_DIR="$SKILL_DIR/.venv"

mkdir -p "$CLIENT_DIR/blueprints" "$CLIENT_DIR/n8n_workflows"

if [[ ! -d "$VENDOR_DIR" ]]; then
  echo "Cloning Kohnnn/make-to-n8n-converter..."
  git clone --depth 1 https://github.com/Kohnnn/make-to-n8n-converter.git "$VENDOR_DIR"
fi

if [[ ! -d "$VENV_DIR" ]]; then
  echo "Creating Python venv..."
  python3 -m venv "$VENV_DIR"
fi
# shellcheck source=/dev/null
source "$VENV_DIR/bin/activate"
pip install -q --upgrade pip
if [[ -f "$VENDOR_DIR/backend/requirements.txt" ]]; then
  pip install -q -r "$VENDOR_DIR/backend/requirements.txt"
fi
pip install -q requests python-dotenv

ENV_FILE="$CLIENT_DIR/.env"
if [[ ! -f "$ENV_FILE" ]]; then
  cat > "$ENV_FILE" <<'EOF'
# Fill these in, then re-run extract.sh
MAKE_API_TOKEN=
MAKE_ZONE=eu1.make.com
MAKE_TEAM_ID=
N8N_BASE_URL=
N8N_API_KEY=
EOF
  echo "Wrote template $ENV_FILE — fill in credentials before running extract.sh"
else
  echo "Env file already exists at $ENV_FILE"
fi

echo "Setup complete for client: $CLIENT_SLUG"
