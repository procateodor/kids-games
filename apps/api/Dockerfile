# syntax=docker/dockerfile:1
# The single production image (doc 16 §1.6): the API process serves /api and the platform build of the web app.
# Build from the repository root:  docker build -f apps/api/Dockerfile -t poiana:local .
# Release step (migrations):         docker run --rm --env-file .env poiana:local node dist/migrate.js
ARG NODE_IMAGE=node:26-slim

FROM ${NODE_IMAGE} AS manifests
WORKDIR /src
# Every workspace's manifest (the root package.json lists them): one missing makes npm install the wrong tree.
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY apps/site/package.json apps/site/
COPY packages/shared/package.json packages/shared/
COPY packages/i18n/package.json packages/i18n/
COPY packages/tokens/package.json packages/tokens/
COPY packages/emails/package.json packages/emails/

# An optional extra CA for a build behind a TLS-inspecting proxy, passed as a secret so it never lands in a layer:
#   docker build --secret id=ca,src=/path/to/ca.crt ...   (absent: Node ignores the missing file with a warning)
FROM manifests AS build
RUN --mount=type=secret,id=ca,required=false NODE_EXTRA_CA_CERTS=/run/secrets/ca npm ci --no-audit --no-fund
COPY . .
ARG APP_RELEASE=local
# The web project's error-reporting address (a DSN is an address, not a secret; empty: the app reports nothing).
ARG SENTRY_DSN_WEB=
# The security contact of /.well-known/security.txt (mailto: or https://; empty: no file, tools/security-txt.mjs).
ARG SECURITY_CONTACT=
RUN APP_RELEASE=${APP_RELEASE} VITE_SENTRY_DSN_WEB=${SENTRY_DSN_WEB} SECURITY_CONTACT=${SECURITY_CONTACT} VITE_PLATFORM=on npm run build -w @poiana/web \
 && npm run build -w @poiana/api

# Production dependencies of the API only, from the same lockfile; no install scripts run.
FROM manifests AS deps
# npm keeps optional peers that dev tools installed (lockfile `devOptional`: typescript, @types, pglite, and vitest
# with vite and rolldown, optional peers of better-auth) and their dev-only dependencies (`dev`); they are removed
# here, with the workspace links, so the image holds what the server imports and nothing else.
RUN --mount=type=secret,id=ca,required=false NODE_EXTRA_CA_CERTS=/run/secrets/ca npm ci --omit=dev --workspace @poiana/api --no-audit --no-fund --ignore-scripts \
 && node -e "const fs=require('fs');const l=require('./package-lock.json').packages;for(const[k,v]of Object.entries(l))if((v.devOptional||v.dev)&&k.startsWith('node_modules/'))fs.rmSync(k,{recursive:true,force:true})" \
 && rm -rf node_modules/@poiana && find node_modules -mindepth 1 -maxdepth 1 -type d -empty -delete

FROM ${NODE_IMAGE} AS runtime
# The runtime only runs node: the base image's npm, npx and corepack (and the archive tools npm bundles, which the
# image scan flags) are removed, and Debian's security fixes published after the base image are applied.
RUN apt-get update && apt-get upgrade -y --no-install-recommends && rm -rf /var/lib/apt/lists/* \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
ENV NODE_ENV=production \
    WEB_ROOT=/app/web \
    MIGRATIONS_DIR=/app/migrations \
    PORT=8787
WORKDIR /app
COPY --from=deps --chown=root:root /src/node_modules ./node_modules
COPY --from=build --chown=root:root /src/apps/api/dist ./dist
COPY --from=build --chown=root:root /src/apps/api/src/db/migrations ./migrations
COPY --from=build --chown=root:root /src/apps/web/dist ./web
# Plus levels (doc 18 §6), written by `content:build` in the platform build above; served only to entitled actors.
COPY --from=build --chown=root:root /src/apps/api/content-plus ./content-plus
COPY --chown=root:root apps/api/package.json ./package.json
# Files belong to root and are read-only for the process, which runs as the image's unprivileged user.
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "--enable-source-maps", "dist/index.js"]
