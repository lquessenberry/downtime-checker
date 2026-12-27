# Global Status CMS: Drupal 11 on FrankenPHP (Caddy + PHP 8.4), same base as globalstatus-stage.
# Build from cms/:   docker build -t globalstatus-cms .
# Fly (only after Lee's yes):  flyctl deploy -c fly.toml   (see docs/FLY-DEPLOY.md)
#
# Persistent state lives on one volume at /data:
#   /data/db/gs.sqlite   SQLite database (when DB_DRIVER=sqlite, the default)
#   /data/files          public files   (web/sites/default/files symlinks here)
#   /data/private        private files
#   /data/backups        consistent SQLite copies (gs-backup), 7 kept
# Next.js admin panels (cms/admin-ui, WOR-34): static export only, no Node at
# runtime. Copied into web/admin-ui/ below and served by Caddy like any file.
FROM node:22-alpine AS adminui
WORKDIR /src
COPY admin-ui/package.json admin-ui/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY admin-ui/ ./
RUN NEXT_TELEMETRY_DISABLED=1 npx vitest run && NEXT_TELEMETRY_DISABLED=1 npx next build

FROM node:22-alpine AS wikifront
WORKDIR /src
COPY wiki-front/package.json wiki-front/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY wiki-front/ ./
RUN ASTRO_TELEMETRY_DISABLED=1 npm test && ASTRO_TELEMETRY_DISABLED=1 npm run build

FROM dunglas/frankenphp:1-php8.4-alpine

RUN apk add --no-cache su-exec git unzip sqlite libstdc++ \
 && install-php-extensions gd intl opcache pdo_sqlite pdo_pgsql zip apcu \
 && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app
# Dependencies first so code edits don't bust the vendor layer.
COPY composer.json composer.lock ./
RUN COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --no-progress \
      --prefer-dist --optimize-autoloader --no-scripts \
 && rm -rf /root/.composer/cache

COPY . .
COPY --from=adminui /src/out web/admin-ui
COPY --from=wikifront /usr/local/bin/node /usr/local/bin/node
COPY --from=wikifront /src /app/wiki-front
RUN COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --no-progress \
      --prefer-dist --optimize-autoloader \
 && rm -rf /root/.composer/cache web/sites/default/files web/sites/default/settings.php \
 && rm -f web/robots.txt \
 && mkdir -p web/sites/default config/sync \
 && cp docker/settings.php web/sites/default/settings.php \
 && cp docker/healthz.php web/healthz.php \
 && ln -s /data/files web/sites/default/files \
 && cp docker/php.ini "$PHP_INI_DIR/conf.d/zz-gs-cms.ini" \
 && cp docker/Caddyfile /etc/frankenphp/Caddyfile \
 && install -m 0755 docker/start.sh /usr/local/bin/gs-cms-start \
 && install -m 0755 docker/backup.sh /usr/local/bin/gs-backup \
 && install -m 0755 docker/first-install.sh /usr/local/bin/gs-cms-first-install \
 && rm -rf .ddev private docker/*.example admin-ui \
 && adduser -D -H -u 10001 app \
 && mkdir -p /data /config/caddy \
 && chown -R app:app /data /config/caddy config \
 && chmod 0444 web/sites/default/settings.php

ENV PORT=8080 \
    XDG_DATA_HOME=/data/caddy-data \
    XDG_CONFIG_HOME=/config \
    PATH="/app/vendor/bin:${PATH}" \
    DB_DRIVER=sqlite \
    DRUPAL_SQLITE_PATH=/data/db/gs.sqlite \
    DRUPAL_PRIVATE_PATH=/data/private \
    DRUPAL_TRUSTED_HOSTS='^localhost$,^127\.0\.0\.1$'
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/healthz.php || exit 1
# Starts as root only to create/chown /data on a fresh volume, then drops to user app.
CMD ["gs-cms-start"]
