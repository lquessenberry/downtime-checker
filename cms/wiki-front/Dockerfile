# Staging Astro wiki front. Build from cms/wiki-front:
#   docker build -t globalstatus-wiki-front-stage .
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN ASTRO_TELEMETRY_DISABLED=1 npm test && ASTRO_TELEMETRY_DISABLED=1 npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=4321 \
    ASTRO_TELEMETRY_DISABLED=1 \
    GS_WIKI_ASTRO=1 \
    GS_WIKI_DRUPAL_ORIGIN=http://globalstatus-cms-stage.internal:8080
COPY --from=build /src/package.json /src/package-lock.json ./
COPY --from=build /src/node_modules ./node_modules
COPY --from=build /src/dist ./dist
COPY --from=build /src/server.mjs ./
COPY --from=build /src/src ./src
RUN adduser -D -H -u 10001 app && chown -R app:app /app
USER app
EXPOSE 4321
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:4321/_wiki-cache/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
