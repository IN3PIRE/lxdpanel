# ─── Stage 1: Builder ───────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml ./
COPY server/package.json server/
COPY client/package.json client/

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm build

RUN pnpm --filter server prune --prod

# ─── Stage 2: Production ────────────────────────────────────
FROM node:20-alpine

WORKDIR /app

ARG DEBIAN_FRONTEND=noninteractive

RUN apk add --no-cache \
    lxc \
    lxc-dev \
    openssh-server \
    x11vnc \
    novnc \
    supervisor \
    tmux \
    curl \
    ca-certificates \
    bash

RUN mkdir -p /run/sshd /var/log/supervisor /app/runtime/scripts /app/runtime/lxd

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/node_modules ./server/node_modules
COPY --from=builder /app/server/prisma ./server/prisma
COPY --from=builder /app/server/package.json ./server/
COPY --from=builder /app/client/dist ./client/dist
COPY --from=builder /app/client/package.json ./client/
COPY --from=builder /app/package.json ./

COPY runtime/scripts/ ./runtime/scripts/
COPY runtime/lxd/ ./runtime/lxd/
COPY runtime/Dockerfile ./runtime/

RUN chmod +x ./runtime/scripts/*.sh

COPY supervisor/ /etc/supervisor/

EXPOSE 3000 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD ["/app/runtime/scripts/healthcheck.sh"]

ENTRYPOINT ["/app/runtime/scripts/entrypoint.sh"]
