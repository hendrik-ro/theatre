# syntax=docker/dockerfile:1

# Build: full install (vite is a devDep), then produce the static bundle.
# @theatre/shared compiles first because the client's prebuild step runs
# it via the workspace (its exports point at dist/).
FROM node:24-bookworm-slim AS build
# VITE_* variables are inlined into the bundle at build time, not runtime.
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/client/package.json packages/client/
COPY packages/server/package.json packages/server/
COPY packages/shared/package.json packages/shared/
RUN npm ci
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/client ./packages/client
RUN npm run build -w @theatre/client

# Runtime: static files served by nginx with an SPA fallback. No Node
# process at runtime — the bundle is fully self-contained.
FROM nginx:1.29-alpine
COPY packages/client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/packages/client/dist /usr/share/nginx/html
EXPOSE 80
