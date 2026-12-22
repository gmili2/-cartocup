#!/usr/bin/env bash
# Déploie la démo CartoCup sur https://cartocup.mygympro.club (hébergement cPanel).
set -euo pipefail
cd "$(dirname "$0")/.."

KEY="$HOME/.ssh/gmbijoux_deploy"
HOST="gmbimeor@server71-1.web-hosting.com"
PORT=21098
SUB="cartocup"
ROOT_DOMAIN="mygympro.club"
DIR="cartocup.mygympro.club"
SSH=(ssh -i "$KEY" -p "$PORT" -o BatchMode=yes "$HOST")

echo "→ Build"
npm run build

echo "→ Sous-domaine $SUB.$ROOT_DOMAIN"
if "${SSH[@]}" "uapi --output=jsonpretty DomainInfo list_domains" | grep -q "\"$SUB.$ROOT_DOMAIN\""; then
  echo "  déjà présent"
else
  "${SSH[@]}" "uapi SubDomain addsubdomain domain=$SUB rootdomain=$ROOT_DOMAIN dir=$DIR" | grep -E "status|errors" || true
fi

echo "→ Envoi des fichiers"
rsync -az --delete -e "ssh -i $KEY -p $PORT" dist/ "$HOST:~/$DIR/"

echo "→ Certificat HTTPS (AutoSSL)"
"${SSH[@]}" "uapi SSL start_autossl_check" >/dev/null 2>&1 || true

echo "✓ https://$SUB.$ROOT_DOMAIN"
