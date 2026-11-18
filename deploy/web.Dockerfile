# Builds the Angular apps and serves them with Caddy, which also proxies /api to the API.
FROM node:22 AS build
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npx ng build buyer-web --configuration production \
 && npx ng build backoffice --configuration production --base-href /admin/

FROM caddy:2
COPY deploy/Caddyfile /etc/caddy/Caddyfile
# No COPY --chmod: Azure Container Registry builds run without BuildKit.
COPY deploy/gateway-entrypoint.sh /usr/local/bin/gateway-entrypoint.sh
RUN chmod 755 /usr/local/bin/gateway-entrypoint.sh
COPY --from=build /web/dist/buyer-web/browser /srv/buyer-web
COPY --from=build /web/dist/backoffice/browser /srv/backoffice
# Public front door: one static page, with its own copies of the fonts and the emblem.
COPY web/landing /srv/landing
COPY --from=build /web/node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2 /web/node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2 /web/node_modules/@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2 /web/node_modules/@fontsource/noto-sans-sinhala/files/noto-sans-sinhala-sinhala-400-normal.woff2 /web/node_modules/@fontsource/noto-sans-sinhala/files/noto-sans-sinhala-sinhala-600-normal.woff2 /web/node_modules/@fontsource/noto-serif-sinhala/files/noto-serif-sinhala-sinhala-700-normal.woff2 /srv/landing/fonts/
COPY --from=build /web/dist/buyer-web/browser/brand/emblem-640.webp /web/dist/buyer-web/browser/brand/emblem-1200.webp /web/dist/buyer-web/browser/favicon.svg /srv/landing/
CMD ["/usr/local/bin/gateway-entrypoint.sh"]
