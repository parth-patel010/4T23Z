#!/usr/bin/env bash
# Adds the Garg Online upload service to an Ubuntu or Debian server that already runs nginx.
# It adds its own files only, and does not change other sites. Safe to run again: the key and uploads are kept.
set -euo pipefail
HOST="${1:-$(hostname -f)}"
PORT=4871
HERE="$(cd "$(dirname "$0")" && pwd)"
stop() { echo; echo "STOPPED: $1"; exit 1; }

echo "Checking the server (nothing is changed yet)"
[ "$(id -u)" = 0 ] || stop "Run this as root."
[[ "$HOST" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]] || stop "\"$HOST\" is not a full server name. Give it at the end of the command."
command -v apt-get >/dev/null || stop "This needs Ubuntu or Debian."
command -v nginx >/dev/null && systemctl is-active --quiet nginx || stop "nginx is not running directly on this server (it may be inside Docker or a control panel)."
nginx -t 2>/dev/null || stop "The current nginx settings already have an error (run: nginx -t)."
CONF="$(nginx -T 2>/dev/null)"
# nginx answers unknown addresses with the first site it loads, so this one is named to load last
if grep -qE '^\s*include\s+/etc/nginx/sites-enabled/\*' <<<"$CONF"; then SITE=/etc/nginx/sites-enabled/zz-garg-media.conf
elif grep -qE '^\s*include\s+/etc/nginx/conf\.d/\*\.conf;' <<<"$CONF"; then SITE=/etc/nginx/conf.d/zz-garg-media.conf
else stop "nginx keeps its sites in an unusual place."; fi
NAMES="$(grep -E '^\s*server_name\s' <<<"$CONF" || true)"
[ -e "$SITE" ] || ! grep -qwF -- "$HOST" <<<"$NAMES" || stop "Another site already uses $HOST."
[ -e /etc/systemd/system/garg-media.service ] || [ -z "$(ss -ltnH "sport = :$PORT")" ] || stop "Port $PORT is already used."

# Use IPv6 only where the other sites already do; otherwise their IPv6 visitors would land here
V6_80=""; V6_443=""
grep -qE '^\s*listen\s+\[::\]:80\b' <<<"$CONF" && V6_80="listen [::]:80;"
grep -qE '^\s*listen\s+\[::\]:443\b' <<<"$CONF" && V6_443="listen [::]:443 ssl;"

NODE=""
for n in /usr/bin/node /usr/local/bin/node; do [ -x "$n" ] && NODE=$n && break; done
NEED=(); [ -n "$NODE" ] || NEED+=(nodejs); command -v certbot >/dev/null || NEED+=(certbot)
if [ ${#NEED[@]} -gt 0 ]; then
  echo "Installing: ${NEED[*]}"
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive NEEDRESTART_SUSPEND=1 apt-get install -y -qq --no-install-recommends "${NEED[@]}" </dev/null >/dev/null
  [ -n "$NODE" ] || NODE=/usr/bin/node
fi
"$NODE" -e 'process.exit(parseInt(process.versions.node) >= 20 ? 0 : 1)' || stop "Node.js 20 or newer is needed. This server has $("$NODE" -v)."

echo "Adding the upload service"
install -d -m 755 /opt/garg-media /var/www/garg-media-acme
install -m 644 "$HERE/server.mjs" /opt/garg-media/server.mjs
if [ ! -s /etc/garg-media.env ]; then
  (umask 077; printf 'MEDIA_KEY=%s\nMEDIA_DIR=/var/lib/garg-media\nPORT=%s\n' "$(openssl rand -hex 32)" "$PORT" > /etc/garg-media.env)
fi
# A media.key file beside this script sets the key, so the website can have it in advance
if [ -s "$HERE/media.key" ]; then
  KEY="$(tr -d '[:space:]' < "$HERE/media.key")"
  [[ "$KEY" =~ ^[0-9a-f]{64}$ ]] || stop "media.key is not a valid key."
  sed -i "s/^MEDIA_KEY=.*/MEDIA_KEY=$KEY/" /etc/garg-media.env
  rm -f "$HERE/media.key"
fi
cat > /etc/systemd/system/garg-media.service <<UNIT
[Unit]
Description=Garg Online uploads
After=network.target

[Service]
ExecStart=$NODE /opt/garg-media/server.mjs
EnvironmentFile=/etc/garg-media.env
DynamicUser=yes
StateDirectory=garg-media
StateDirectoryMode=0700
UMask=0077
Restart=always
RestartSec=3
MemoryMax=300M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable -q garg-media
systemctl restart garg-media
for _ in 1 2 3 4 5 6 7 8 9 10; do curl -fs "http://127.0.0.1:$PORT/health" >/dev/null && break; sleep 0.5; done
curl -fs "http://127.0.0.1:$PORT/health" >/dev/null || stop "The upload service did not start (see: journalctl -u garg-media)."

# Put new nginx settings in place only if nginx accepts them; otherwise go back to how it was
apply() {
  local old=""; [ -e "$SITE" ] && old="$(cat "$SITE")"
  cat > "$SITE"
  if ! nginx -t 2>/tmp/garg-nginx.log; then
    if [ -n "$old" ]; then printf '%s\n' "$old" > "$SITE"; else rm -f "$SITE"; fi
    cat /tmp/garg-nginx.log; stop "nginx did not accept the new settings, so they were removed."
  fi
  systemctl reload nginx
}
plain() { cat <<NGINX
server {
  listen 80;
  $V6_80
  server_name $HOST;
  location /.well-known/acme-challenge/ { root /var/www/garg-media-acme; }
  location / { return 301 https://\$host\$request_uri; }
}
NGINX
}
CERT=/etc/letsencrypt/live/$HOST
if [ ! -e "$CERT/fullchain.pem" ]; then
  echo "Getting a free security certificate for $HOST"
  plain | apply
  certbot certonly --webroot -w /var/www/garg-media-acme -d "$HOST" --non-interactive --agree-tos --register-unsafely-without-email --deploy-hook "systemctl reload nginx" </dev/null \
    || { rm -f "$SITE"; systemctl reload nginx; stop "The certificate could not be created, so the web address was removed again."; }
fi
{ plain; cat <<NGINX
server {
  listen 443 ssl;
  $V6_443
  server_name $HOST;
  ssl_certificate $CERT/fullchain.pem;
  ssl_certificate_key $CERT/privkey.pem;
  access_log off;
  client_max_body_size 500m;
  location / {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_http_version 1.1;
    proxy_request_buffering off;
    proxy_buffering off;
    proxy_read_timeout 300s;
  }
}
NGINX
} | apply
sleep 1
curl -fs -m 10 "https://$HOST/health" >/dev/null || stop "The service runs, but https://$HOST does not answer yet."

echo
echo "DONE. Add these two settings to the website (Vercel > Settings > Environment Variables), then redeploy:"
echo
echo "MEDIA_URL=https://$HOST"
grep '^MEDIA_KEY=' /etc/garg-media.env
echo
echo "Keep MEDIA_KEY private. Uploads are kept in /var/lib/private/garg-media, so include that folder in your backups."
