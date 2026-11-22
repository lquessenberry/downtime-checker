# Tiny static server for the WASM globe and PMTiles packs. Draft, not deployed.
# Build context: deploy/tiles (run build-site.sh first to fill ./site).
# 2.11.x: 2.10.2 answered plain precompressed GETs with 206 in local tests.
FROM caddy:2.11.9-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY site/ /srv/www/
RUN mkdir -p /tiles
EXPOSE 8080
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
