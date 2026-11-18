#!/bin/sh
# Starts the gateway. When SITE_PASSWORD is set, the whole site (pages, QR links and API) asks for
# a user name and password first, and search engines are told not to index it. Only the front door
# page (/welcome/, where / sends visitors without a login) stays public.
set -eu
rm -f /etc/caddy/auth.caddy
if [ -n "${SITE_PASSWORD:-}" ]; then
  HASH=$(caddy hash-password --plaintext "$SITE_PASSWORD")
  {
    # Without a login, / goes to the public front door; its button (/?enter=1) asks for the password.
    echo "@frontdoor {"
    echo "	path /"
    echo "	not header Authorization *"
    echo "	not query enter=*"
    echo "}"
    echo "redir @frontdoor /welcome/ 302"
    echo "@protected not path /welcome/*"
    echo "basic_auth @protected {"
    echo "	${SITE_USER:-farmersample} $HASH"
    echo "}"
    echo 'header X-Robots-Tag "noindex, nofollow"'
  } > /etc/caddy/auth.caddy
  echo "Site password is ON (user: ${SITE_USER:-farmersample})"
fi
unset SITE_PASSWORD
exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
