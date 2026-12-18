# Web build of the Expo app, served as a static single-page app by nginx.
# Build from the repository root, passing the API's public HTTPS origin:
#
#   docker build -f apps/mobile/Dockerfile \
#     --build-arg EXPO_PUBLIC_API_URL=https://api.example.com -t my-web .
#
# EXPO_PUBLIC_API_URL is inlined into the bundle (it is public, not a secret).
# The web origin must be in the API's TRUSTED_ORIGINS and on the same site as
# the API (e.g. app.example.com + api.example.com). See docs/deployment.md.

ARG NODE_VERSION=22-slim

FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /app

# --- Keep only the mobile app and the workspace packages it depends on -------
FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2.11.7 prune @starter/mobile --docker

# --- Install from the pruned lockfile (cached until a manifest changes) -------
FROM base AS deps
COPY --from=pruner /app/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

# --- Export the web bundle ----------------------------------------------------
FROM deps AS builder
COPY --from=pruner /app/out/full/ .
COPY tsconfig.base.json starter.config.json ./
ARG EXPO_PUBLIC_API_URL
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL \
    EXPO_NO_TELEMETRY=1 \
    CI=1 \
    NODE_ENV=production
RUN test -n "$EXPO_PUBLIC_API_URL" || \
  (echo "Set the EXPO_PUBLIC_API_URL build argument to the API's origin." && exit 1)
RUN pnpm --filter @starter/mobile run build:web

# --- Runner: nginx serving the exported files ---------------------------------
FROM nginx:1.29-alpine AS runner
COPY apps/mobile/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/mobile/dist /usr/share/nginx/html
EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 CMD \
  wget -q --spider http://127.0.0.1/ || exit 1
