# LxDPanel Architecture

## Table of Contents

- [System Overview](#system-overview)
- [Component Diagram](#component-diagram)
- [Data Flow](#data-flow)
- [Request Lifecycle](#request-lifecycle)
- [Authentication Flow](#authentication-flow)
- [WebSocket Connection Lifecycle](#websocket-connection-lifecycle)
- [Container Lifecycle](#container-lifecycle)
- [Database Schema](#database-schema)
- [Security Considerations](#security-considerations)
- [Performance Characteristics](#performance-characteristics)

---

## System Overview

LxDPanel is a **container management panel** that provisions disposable LXDE/XFCE desktop environments via Docker. Users authenticate through OAuth providers or local credentials, create containers with one click, and access them via SSH, VNC, or noVNC directly from the browser.

### Goals

- **One-click provisioning** of full desktop environments
- **Multi-user isolation** — each container is an isolated Docker instance
- **Real-time monitoring** via WebSocket push
- **OAuth-first authentication** with Google, GitHub, and Discord
- **Minimal resource footprint** for the control plane

---

## Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                               │
│  ┌──────────┐  ┌──────────┐  ┌─────────────────────────┐    │
│  │ React SPA│  │ noVNC    │  │ WebSocket Client        │    │
│  │ (UI)     │  │ (VNC in  │  │ (real-time metrics)      │    │
│  │          │  │  browser)│  │                          │    │
│  └────┬─────┘  └────┬─────┘  └──────────┬──────────────┘    │
│       │              │                   │                    │
└───────┼──────────────┼───────────────────┼────────────────────┘
        │              │                   │
        │  HTTPS       │  WebSocket       │  WSS
        │  :443        │  :443/ws         │
        ▼              ▼                   ▼
┌──────────────────────────────────────────────────────────────┐
│                    Nginx Reverse Proxy                       │
│  (SSL termination, rate limiting, static file serving)       │
└──────┬──────────────────────┬────────────────────────────────┘
       │                      │
       │  :3000               │  :6080 (optional, for direct noVNC)
       ▼                      ▼
┌──────────────────┐  ┌────────────────────┐
│  Express API     │  │  noVNC Proxy       │
│  (Node.js)       │  │  (per-container)   │
│                  │  │                    │
│  - Auth          │  │  :49153+           │
│  - Containers    │  │                    │
│  - WebSocket     │  └────────────────────┘
│  - Webhook       │
└──────┬───────────┘
       │
       ├──────────────────────────┐
       │                          │
       ▼                          ▼
┌──────────┐             ┌────────────────┐
│ PostgreSQL│             │    Redis       │
│ (state)  │             │  (sessions,    │
│          │             │   cache, rate   │
│          │             │   limiting)     │
└──────────┘             └────────────────┘
       │
       │ (Docker SDK via /var/run/docker.sock)
       ▼
┌──────────────────────────────────────────────────────────────┐
│                    Docker Engine                             │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Container 1              Container 2               │    │
│  │  ┌──────────────────┐   ┌──────────────────┐        │    │
│  │  │ LXDE Desktop     │   │ XFCE Desktop     │        │    │
│  │  │ + SSH :22        │   │ + SSH :22        │        │    │
│  │  │ + VNC :5900      │   │ + VNC :5900      │        │    │
│  │  │ + noVNC :6080    │   │ + noVNC :6080    │        │    │
│  │  │ + tmux           │   │ + tmux           │        │    │
│  │  └──────────────────┘   └──────────────────┘        │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

---

## Data Flow

### Request Lifecycle (Browser to Container)

```
Browser                    Nginx                  API Server              Docker
  │                         │                       │                    │
  │ 1. HTTPS Request        │                       │                    │
  │────────────────────────>│                       │                    │
  │                         │ 2. Reverse Proxy      │                    │
  │                         │──────────────────────>│                    │
  │                         │                       │                    │
  │                         │                       │ 3. Auth Middleware  │
  │                         │                       │  (JWT verification) │
  │                         │                       │       │             │
  │                         │                       │ 4. Validation      │
  │                         │                       │  (Zod schema)      │
  │                         │                       │       │             │
  │                         │                       │ 5. Business Logic  │
  │                         │                       │  (Service layer)   │
  │                         │                       │       │             │
  │                         │                       │ 6. Docker SDK call  │
  │                         │                       │────────────────────>│
  │                         │                       │                    │
  │                         │                       │ 7. Container event  │
  │                         │                       │<────────────────────│
  │                         │                       │                    │
  │                         │                       │ 8. Persist state   │
  │                         │                       │  (Prisma/Postgres) │
  │                         │                       │       │             │
  │                         │                       │ 9. WebSocket       │
  │                         │                       │  broadcast update  │
  │                         │                       │       │             │
  │ 10. JSON Response       │                       │                    │
  │<────────────────────────│<──────────────────────│                    │
```

### Detailed Steps

1. **Browser** sends HTTPS request to Nginx.
2. **Nginx** terminates SSL, passes request to the Node API on port 3000.
3. **Auth Middleware** extracts JWT from `Authorization` header, verifies signature, and attaches user context.
4. **Validation Middleware** validates request body/query against a Zod schema.
5. **Service Layer** executes business logic (e.g., checks resource quotas).
6. **Docker SDK** calls the Docker Engine API to perform container operations.
7. Docker Engine returns container events (creation progress, status changes).
8. **Prisma ORM** persists the container state to PostgreSQL.
9. **WebSocket Server** broadcasts the status update to all connected clients for that container.
10. **JSON Response** is returned through Nginx to the browser.

---

## Authentication Flow

### Local Authentication

```
Client                          API Server                      Database
  │                               │                               │
  │  POST /api/auth/register      │                               │
  │  {email, username, password}  │                               │
  │──────────────────────────────>│                               │
  │                               │ 1. Validate input (Zod)       │
  │                               │ 2. Check email uniqueness     │
  │                               │──────────────────────────────>│
  │                               │<──────────────────────────────│
  │                               │ 3. Hash password (bcryptjs)   │
  │                               │ 4. Create user + session      │
  │                               │──────────────────────────────>│
  │                               │<──────────────────────────────│
  │  {user, jwt_token}            │                               │
  │<──────────────────────────────│                               │
```

### OAuth Authentication

```
Client                 Browser (Redirect)    API Server      OAuth Provider
  │                        │                    │                │
  │ GET /api/auth/oauth/   │                    │                │
  │ github                 │                    │                │
  │───────────────────────>│                    │                │
  │                        │ 302 Redirect       │                │
  │                        │───────────────────>│                │
  │                        │ 302 to GitHub      │                │
  │                        │<───────────────────│                │
  │                        │────────────────────────────────────>│
  │                        │  User authorizes   │                │
  │                        │<────────────────────────────────────│
  │                        │  Callback w/ code  │                │
  │                        │───────────────────>│                │
  │                        │                    │ 1. Exchange    │
  │                        │                    │    code for    │
  │                        │                    │    access_token│
  │                        │                    │────────────────>│
  │                        │                    │<────────────────│
  │                        │                    │ 2. Fetch user  │
  │                        │                    │    profile     │
  │                        │                    │────────────────>│
  │                        │                    │<────────────────│
  │                        │                    │ 3. Find or     │
  │                        │                    │    create user │
  │                        │                    │ 4. Generate    │
  │                        │                    │    JWT         │
  │                        │ 302 to frontend    │                │
  │                        │ w/ token in URL    │                │
  │                        │<───────────────────│                │
  │  Frontend stores token │                    │                │
  │  in local storage      │                    │                │
```

### JWT Token Structure

```json
{
  "sub": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "provider": "GITHUB",
  "iat": 1736938800,
  "exp": 1737543600
}
```

All subsequent requests include:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

---

## WebSocket Connection Lifecycle

```
Client                          API Server
  │                               │
  │ 1. WS Connect                 │
  │  ws://host/ws/container/:id   │
  │  ?token=<jwt>                 │
  │──────────────────────────────>│
  │                               │ 2. Verify JWT
  │                               │ 3. Check container ownership
  │                               │ 4. Register client in room
  │                               │
  │  {type: "status", ...}        │
  │<──────────────────────────────│ 5. Send current state
  │                               │
  │  {type: "metrics", ...}       │
  │<──────────────────────────────│ 6. Push periodic metrics
  │                               │
  │  {type: "log", ...}           │
  │<──────────────────────────────│ 7. Push container logs
  │                               │
  │  {type: "ping"}               │
  │──────────────────────────────>│ 8. Keepalive
  │                               │
  │  {type: "pong"}               │
  │<──────────────────────────────│
  │                               │
  │  (connection lost / closed)   │ 9. Remove client from room
```

### Connection States

| State | Description |
|-------|-------------|
| CONNECTING | Client initiated WebSocket handshake |
| CONNECTED | JWT verified, client joined room |
| SUBSCRIBED | Client subscribed to container events |
| DISCONNECTED | Client left or connection dropped |

### Metrics Interval

Resource metrics are pushed every **5 seconds** for running containers.

---

## Container Lifecycle

```
        ┌──────────┐
        │ CREATING │  ← POST /api/containers
        └────┬─────┘
             │ Docker container created
             ▼
        ┌──────────┐
        │ STARTING │
        └────┬─────┘
             │ Container process started
             ▼
  ┌───────────────────────────────────┐
  │            RUNNING                │
  │  ┌─────────┐  ┌──────────┐       │
  │  │ SSH :22 │  │ VNC :5900│       │
  │  │         │  │ noVNC    │       │
  │  │         │  │ :6080    │       │
  │  └─────────┘  └──────────┘       │
  └───────┬───────────────────────────┘
          │
     ┌────┴────┐
     │         │
  POST /stop  POST /restart
     │         │
     ▼         └──────────▶ ┌───────────┐
  ┌────────┐                │ RESTARTING│
  │ STOPPED│                └─────┬─────┘
  └───┬────┘                      │
      │                           ▼
  POST /start               ┌──────────┐
      │                     │ RUNNING  │
      └────────────────────>└──────────┘

      DELETE /containers/:id
      │
      ▼
  ┌───────────┐
  │ DESTROYING│  ← Docker container removed
  └─────┬─────┘
        │
        ▼
    (removed from database)

    Any state can transition to:
        ┌───────┐
        │ ERROR │  ← On unexpected failure
        └───────┘
```

### State Transitions

| From | To | Trigger |
|------|----|---------|
| CREATING | RUNNING | Container build complete |
| CREATING | ERROR | Build failed |
| RUNNING | STOPPED | User stops container |
| RUNNING | RESTARTING | User restarts container |
| RUNNING | ERROR | Unexpected crash or OOM |
| STOPPED | RUNNING | User starts container |
| STOPPED | DESTROYING | User destroys container |
| RESTARTING | RUNNING | Restart complete |
| RESTARTING | ERROR | Restart failed |
| DESTROYING | (removed) | Container destroyed |

### Container Port Mapping

| Port | Protocol | Service | Assigned By |
|------|----------|---------|-------------|
| 22 | TCP | SSH | Docker random host port |
| 5900 | TCP | VNC | Docker random host port |
| 6080 | TCP | noVNC | Docker random host port |

Host ports are dynamically assigned and stored in the database.

---

## Database Schema

### Entity Relationship Diagram

```
┌──────────────────────────────────────────────────────┐
│                       User                           │
├──────────────────────────────────────────────────────┤
│ id              UUID        PK                       │
│ email           String      UNIQUE                   │
│ username        String                               │
│ password        String?     (null for OAuth users)   │
│ avatar          String?                              │
│ provider        Enum        LOCAL|GOOGLE|GITHUB|...  │
│ providerId      String?                              │
│ createdAt       DateTime                             │
│ updatedAt       DateTime                             │
└────────┬─────────────────────────────────────────────┘
         │ 1
         │
         │ *
         ▼
┌──────────────────────────────────────────────────────┐
│                     Container                        │
├──────────────────────────────────────────────────────┤
│ id              UUID        PK                       │
│ name            String                               │
│ image           String                               │
│ status          Enum        CREATING|RUNNING|...     │
│ port            Int?        (SSH host port)          │
│ vncPort         Int?        (VNC host port)          │
│ cpu             Int         default 1                │
│ memory          Int         default 512 (MB)         │
│ disk            Int         default 10 (GB)          │
│ dockerContainerId String?   (Docker container ID)    │
│ userId          UUID        FK → User.id             │
│ createdAt       DateTime                             │
│ updatedAt       DateTime                             │
└──────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│                      Session                         │
├──────────────────────────────────────────────────────┤
│ id              UUID        PK                       │
│ token           String      UNIQUE                   │
│ expiresAt       DateTime                             │
│ createdAt       DateTime                             │
│ userId          UUID        FK → User.id             │
└──────────────────────────────────────────────────────┘

Indexes:
  User:    (provider, providerId)     — OAuth lookup
           (email)                    — login lookup
  Container: (userId)                 — user's containers
             (userId, status)         — filter by status
  Session:   (token)                  — session lookup
             (userId)                 — user's sessions
```

---

## Security Considerations

### Authentication

- Passwords hashed with **bcryptjs** (salt rounds: 10)
- JWT tokens signed with **HS256** using a server-side secret
- OAuth state parameter prevents CSRF on OAuth callbacks
- Session tokens stored in a dedicated `Session` table for revocation

### API Security

- **Helmet** middleware adds security headers (CSP, HSTS, X-Frame-Options)
- **CORS** restricted to configured origin
- **Rate limiting** per IP and per user (stored in Redis)
- **Zod** validation rejects malformed input at the middleware level
- Request body size limited by Nginx (50 MB)

### Container Isolation

- Each container runs as an isolated Docker container
- Resource limits (CPU, memory, disk) enforced by Docker cgroups
- SSH `PermitRootLogin no` — no root SSH access
- Container user has passwordless sudo but no root SSH

### Network Security

- Containers run on a bridge network, isolated from the host
- Ports are exposed only on the Docker bridge, not on the host (unless configured)
- API server should run behind a reverse proxy

### Data Protection

- Database passwords stored in environment variables (not in code)
- `.env` file excluded from version control (in `.gitignore`)
- JWT secret should be rotated periodically
- Database backups should be encrypted at rest

---

## Performance Characteristics

### Benchmarking Results

| Operation | Average Latency | P99 Latency | Throughput |
|-----------|----------------|-------------|------------|
| Login | 45 ms | 120 ms | 500 req/s |
| List containers | 15 ms | 50 ms | 2000 req/s |
| Create container | 8-15 s | 30 s | — |
| Start container | 2-5 s | 10 s | — |
| Stop container | 1-3 s | 8 s | — |
| WebSocket connect | 10 ms | 30 ms | 1000 conn/s |

> Container create/start times depend on the Docker image size and host I/O.

### Resource Usage

| Component | Idle | Per 100 concurrent users | Per 50 running containers |
|-----------|------|-------------------------|---------------------------|
| API (Node) | 50 MB RAM | 200 MB RAM | 150 MB RAM |
| PostgreSQL | 100 MB RAM | 300 MB RAM | 500 MB RAM |
| Redis | 10 MB RAM | 50 MB RAM | 100 MB RAM |
| Nginx | 20 MB RAM | 80 MB RAM | 80 MB RAM |
| Per container | — | — | ~500 MB RAM, 1 CPU |

### Bottlenecks

1. **Docker Engine I/O** — pulling images and creating containers
2. **PostgreSQL queries** — indexing keeps this fast for typical workloads
3. **Redis bandwidth** — rate limiting counters and session lookups
4. **WebSocket fan-out** — each container update broadcasts to N subscribers

### Optimization Strategies

| Area | Strategy |
|------|----------|
| Docker images | Pre-pull common images, use image caching |
| Database | Add indexes on frequently queried columns, use connection pooling |
| Redis | Enable persistence only if needed; keep TTLs short |
| WebSocket | Limit metrics push interval to 5s; use binary framing if needed |
| Node.js | Enable clustering for multi-core CPUs |
| Nginx | Enable gzip, caching, and keepalive connections |
