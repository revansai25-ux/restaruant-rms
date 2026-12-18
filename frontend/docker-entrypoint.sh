#!/bin/sh
set -e

PORT="${PORT:-80}"
API_BASE_URL="${API_BASE_URL:-http://localhost:8080/api}"

cat <<EOF > /usr/share/nginx/html/env.js
window.__RMS_ENV__ = {
  apiBaseUrl: "${API_BASE_URL}"
};
EOF

export PORT
envsubst '${PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

exec nginx -g 'daemon off;'
