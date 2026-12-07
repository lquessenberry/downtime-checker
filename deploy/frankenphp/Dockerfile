# FrankenPHP (Caddy + PHP 8.4, classic mode) serving the globalstatus/ Cesium site.
# Build from the repo root:
#   docker build -f deploy/frankenphp/Dockerfile -t globalstatus-franken .

# VOACAP (ITS public domain; James Watson's Linux port is CC0).
# Pinned to jawatson/voacapl v0.7.7, commit c12a98b348c39f36f2659b8b3aa97b86284c8a1d.
# make -j breaks the anttyp99 Fortran modules, so the build is serial.
# /opt/voacap/itshfbc must stay at or under 52 characters with no spaces.
FROM dunglas/frankenphp:1-php8.4-alpine AS voacap
RUN apk add --no-cache build-base gfortran
ADD --checksum=sha256:744ba977bb97394e3ba68fd53e82fc0d51ef1234023ebee89b4fe4bbc98c922c \
    https://github.com/jawatson/voacapl/archive/refs/tags/v0.7.7.tar.gz /tmp/voacapl.tar.gz
RUN tar -xzf /tmp/voacapl.tar.gz -C /tmp \
 && cd /tmp/voacapl-0.7.7 \
 && ./configure --prefix=/opt/voacap \
 && make -j1 \
 && make install \
 && HOME=/opt/voacap /opt/voacap/bin/makeitshfbc \
 && test -x /opt/voacap/bin/voacapl \
 && test -d /opt/voacap/itshfbc/coeffs \
 && rm -rf /tmp/voacapl-0.7.7 /tmp/voacapl.tar.gz

FROM dunglas/frankenphp:1-php8.4-alpine

# iputils: real ICMP ping for the grid pass (otherwise probe_mode falls back to HTTPS).
# su-exec: start as root to chown the Fly volume, then drop to user app.
# mdbtools-utils: mdb-export for the daily NTSB weekly-update refresh (aviation/).
RUN apk add --no-cache zstd brotli iputils su-exec python3 py3-numpy py3-onnxruntime mdbtools-utils libgfortran \
 && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

COPY deploy/frankenphp/php.ini $PHP_INI_DIR/conf.d/zz-globalstatus.ini
COPY deploy/frankenphp/Caddyfile /etc/frankenphp/Caddyfile
COPY deploy/frankenphp/start.sh /usr/local/bin/gsa-start
COPY deploy/frankenphp/targets.json /app/share/targets.json

# Search sidecar (retrieval only): bge-small-en-v1.5, int8 ONNX, MIT. Pinned by sha256
# (cms/scripts/rag/model.lock.json has the same pins). Loaded lazily at first query.
ADD --checksum=sha256:6c9c6101a956d62dfb5e7190c538226c0c5bb9cb27b651234b6df063ee7dbfe4 https://huggingface.co/Xenova/bge-small-en-v1.5/resolve/ea104dacec62c0de699686887e3f920caeb4f3e3/onnx/model_quantized.onnx /app/share/rag-model/model.onnx
ADD --checksum=sha256:07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3 https://huggingface.co/BAAI/bge-small-en-v1.5/resolve/5c38ec7c405ec4b44b94cc5a9bb96e735b38267a/vocab.txt /app/share/rag-model/vocab.txt
COPY deploy/frankenphp/rag/ /app/share/rag/
# NTSB aviation refresh (public domain data, run by the poller at most once a day).
COPY deploy/frankenphp/aviation/ /app/share/aviation/
ENV PYTHONDONTWRITEBYTECODE=1 OMP_NUM_THREADS=1 GS_RAG_MODEL=/app/share/rag-model \
    GS_VOACAP_BIN=/opt/voacap/bin/voacapl GS_ITSHFBC=/opt/voacap/itshfbc
# ALPR refresh scripts (OpenStreetMap + EFF Atlas), started in the background by the poller.
COPY deploy/frankenphp/alpr/ /app/share/alpr/
COPY --from=voacap /opt/voacap /opt/voacap
COPY globalstatus/ /app/public/

# Precompress the big static files once, so requests never compress them live.
# index.js / index.cjs are npm entry points the page never loads.
# Stay root so start.sh can chown a mounted volume, then drop privileges.
RUN rm -f /app/public/vendor/cesium/index.js /app/public/vendor/cesium/index.cjs \
          /app/public/dev-router.php /app/public/.htaccess /app/public/data/.htaccess /app/public/media/.htaccess \
 && find /app/public -type f \( -name '*.js' -o -name '*.json' -o -name '*.css' -o -name '*.html' -o -name '*.svg' -o -name '*.geojson' -o -name '*.webmanifest' \) \
      -not -path '/app/public/data/*' -size +1k \
      -exec sh -c 'for f; do gzip -9 -k -f "$f"; brotli -q 11 -f -k "$f"; case "$f" in */layers-data/places/*) ;; *) zstd -q -19 -f -k "$f";; esac; done' _ {} + \
 && chmod -R a+rX /app/share/rag /app/share/rag-model && rm -rf /app/share/rag/tests \
 && chmod +x /usr/local/bin/gsa-start \
 && adduser -D -H -u 10001 app \
 && mkdir -p /app/public/data /data/caddy /config/caddy \
 && chown -R app:app /app/public /app/share /opt/voacap /data/caddy /config/caddy

ENV PORT=8080 XDG_DATA_HOME=/data XDG_CONFIG_HOME=/config
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["gsa-start"]
