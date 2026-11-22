# Global Status with the Rust/WASM globe at "/" and the PHP API (all of
# /api/*: outages, designations, violence, claims, zones, ...) beside it.
# The Cesium page stays reachable at /cesium.html.
#
# Build context is the repository root:
#   fly deploy -c deploy/globe/fly.globe.toml      (NOT run; needs Lee's yes)
#   docker build -f deploy/globe/Dockerfile .

# ---- 1. the WASM globe ----
# wasm-bindgen-cli 0.2.130 needs rustc 1.86+ to install.
FROM rust:1.90-bookworm AS globe
RUN apt-get update && apt-get install -y --no-install-recommends python3-brotli \
 && rm -rf /var/lib/apt/lists/* \
 && cargo install wasm-bindgen-cli --version 0.2.130 --locked
WORKDIR /src
COPY rust/ rust/
# rust/rust-toolchain.toml pins the toolchain; add the wasm target to it.
RUN cd rust && rustup target add wasm32-unknown-unknown
COPY deploy/tiles/build-site.sh deploy/tiles/index.template.html deploy/tiles/
ARG TILES=https://globalstatus-tiles.fly.dev/tiles/v20261121
ARG DAY=bluemarble-z0-7.pmtiles,bluemarble-z0-3.pmtiles
ARG NIGHT=citylights-z0-6.pmtiles,citylights-z0-3.pmtiles
RUN OUT=/out/globe BASE=/globe TILES="$TILES" DAY="$DAY" NIGHT="$NIGHT" API= \
    CARGO_TARGET_DIR=/tmp/target bash deploy/tiles/build-site.sh

# ---- 2. the PHP app (same as Dockerfile.gsa) plus the globe ----
FROM php:8.3-fpm-bookworm
RUN apt-get update \
  && apt-get install -y --no-install-recommends nginx libcurl4-openssl-dev iputils-ping \
  && docker-php-ext-install curl \
  && rm -rf /var/lib/apt/lists/* \
  && rm -f /etc/nginx/sites-enabled/default \
  && { echo 'opcache.enable=1'; echo 'opcache.memory_consumption=64'; } \
       > /usr/local/etc/php/conf.d/opcache-gsa.ini

WORKDIR /app
COPY globalstatus/ /app/
RUN cp /app/index.html /app/cesium.html
COPY --from=globe /out/globe/ /app/globe/
COPY deploy/globe/nginx.globe.conf /etc/nginx/conf.d/gsa.conf
COPY scripts/gsa-php-fpm.conf /usr/local/etc/php-fpm.d/zz-gsa.conf
COPY scripts/gsa-start.sh /usr/local/bin/gsa-start.sh
RUN chmod -R a+rwX /app/data \
  && chmod +x /usr/local/bin/gsa-start.sh \
  && sed -i 's/^user /# user /' /etc/nginx/nginx.conf \
  && sed -i 's/worker_processes .*/worker_processes auto;/' /etc/nginx/nginx.conf

ENV PORT=8080
EXPOSE 8080
CMD ["/usr/local/bin/gsa-start.sh"]
