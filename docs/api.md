# LxDPanel API Reference

Base URL: `http://localhost:3000/api`

## Table of Contents

- [Authentication](#authentication)
  - [Register](#register)
  - [Login](#login)
  - [OAuth](#oauth)
  - [Get Current User](#get-current-user)
- [Containers](#containers)
  - [Create Container](#create-container)
  - [List Containers](#list-containers)
  - [Get Container](#get-container)
  - [Start Container](#start-container)
  - [Stop Container](#stop-container)
  - [Restart Container](#restart-container)
  - [Destroy Container](#destroy-container)
  - [Get Container Logs](#get-container-logs)
- [Real-Time WebSocket API](#real-time-websocket-api)
- [Error Codes](#error-codes)
- [Rate Limiting](#rate-limiting)

---

## Authentication

All authenticated endpoints require a `Bearer` token in the `Authorization` header:

```
Authorization: Bearer <jwt_token>
```

### Register

Create a new local account.

```
POST /api/auth/register
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "username": "johndoe",
  "password": "securePassword123"
}
```

**Response `201 Created`:**

```json
{
  "status": "success",
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "user@example.com",
      "username": "johndoe",
      "avatar": null,
      "provider": "LOCAL",
      "createdAt": "2025-01-15T10:30:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 201  | Account created successfully |
| 400  | Validation error (missing fields, weak password, invalid email) |
| 409  | Email already registered |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "username": "johndoe",
    "password": "securePassword123"
  }'
```

### Login

Authenticate with email and password.

```
POST /api/auth/login
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response `200 OK`:**

```json
{
  "status": "success",
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "user@example.com",
      "username": "johndoe",
      "avatar": null,
      "provider": "LOCAL"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200  | Login successful |
| 400  | Missing email or password |
| 401  | Invalid credentials |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securePassword123"
  }'
```

### OAuth

Initiate OAuth authentication with a supported provider.

```
GET /api/auth/oauth/:provider
```

**Parameters:**

| Param | Type | Description |
|-------|------|-------------|
| provider | string | One of: `github`, `google`, `discord` |

**Response `302 Found`:** Redirects to the provider's OAuth consent page.

**Callback URL (configured in provider's application settings):**

```
GET /api/auth/oauth/:provider/callback
```

After successful authentication, the user is redirected to the frontend with a JWT token:

```
http://localhost:3000/auth/callback?token=eyJhbGciOiJIUzI1NiIs...
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 302  | Redirect to OAuth provider |
| 400  | Invalid provider name |
| 401  | OAuth authentication failed |

**curl Example:**

```bash
# Open in browser (redirects to provider's consent page)
open "http://localhost:3000/api/auth/oauth/github"
```

### Get Current User

Retrieve the authenticated user's profile.

```
GET /api/auth/me
```

**Headers:** `Authorization: Bearer <token>`

**Response `200 OK`:**

```json
{
  "status": "success",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "username": "johndoe",
    "avatar": "https://avatars.githubusercontent.com/u/12345",
    "provider": "GITHUB",
    "createdAt": "2025-01-15T10:30:00.000Z"
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200  | Profile retrieved |
| 401  | Missing or invalid token |

**curl Example:**

```bash
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

---

## Containers

### Create Container

Provision a new container with the specified desktop environment.

```
POST /api/containers
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "name": "my-workspace",
  "image": "ubuntu-lxde",
  "cpu": 2,
  "memory": 2048,
  "disk": 20
}
```

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| name | string | — | Container name (alphanumeric, hyphens allowed) |
| image | string | `ubuntu-lxde` | Template image: `ubuntu-lxde` or `ubuntu-xfce` |
| cpu | number | `1` | Number of CPU cores |
| memory | number | `512` | Memory in MB |
| disk | number | `10` | Disk size in GB |

**Response `201 Created`:**

```json
{
  "status": "success",
  "data": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "name": "my-workspace",
    "image": "ubuntu-lxde",
    "status": "CREATING",
    "cpu": 2,
    "memory": 2048,
    "disk": 20,
    "port": 49152,
    "vncPort": 49153,
    "createdAt": "2025-01-15T11:00:00.000Z"
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 201  | Container creation initiated |
| 400  | Validation error (invalid name, image, or resource limits) |
| 401  | Authentication required |
| 402  | Insufficient resources (quota exceeded) |
| 409  | Container name already exists |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/containers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..." \
  -d '{
    "name": "my-workspace",
    "image": "ubuntu-lxde",
    "cpu": 2,
    "memory": 2048,
    "disk": 20
  }'
```

### List Containers

List all containers belonging to the authenticated user.

```
GET /api/containers
```

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| status | string | — | Filter by status: `CREATING`, `RUNNING`, `STOPPED`, `ERROR` |
| limit | number | `20` | Maximum items per page |
| offset | number | `0` | Pagination offset |

**Response `200 OK`:**

```json
{
  "status": "success",
  "data": [
    {
      "id": "660e8400-e29b-41d4-a716-446655440001",
      "name": "my-workspace",
      "image": "ubuntu-lxde",
      "status": "RUNNING",
      "cpu": 2,
      "memory": 2048,
      "disk": 20,
      "port": 49152,
      "vncPort": 49153,
      "createdAt": "2025-01-15T11:00:00.000Z"
    }
  ],
  "meta": {
    "total": 1,
    "limit": 20,
    "offset": 0
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200  | Containers retrieved |
| 401  | Authentication required |

**curl Example:**

```bash
curl http://localhost:3000/api/containers \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

### Get Container

Retrieve details for a specific container.

```
GET /api/containers/:id
```

**Headers:** `Authorization: Bearer <token>`

**Response `200 OK`:**

```json
{
  "status": "success",
  "data": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "name": "my-workspace",
    "image": "ubuntu-lxde",
    "status": "RUNNING",
    "cpu": 2,
    "memory": 2048,
    "disk": 20,
    "port": 49152,
    "vncPort": 49153,
    "dockerContainerId": "abc123def456",
    "createdAt": "2025-01-15T11:00:00.000Z"
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200  | Container details retrieved |
| 401  | Authentication required |
| 403  | Access denied (not your container) |
| 404  | Container not found |

**curl Example:**

```bash
curl http://localhost:3000/api/containers/660e8400-e29b-41d4-a716-446655440001 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

### Start Container

Start a stopped container.

```
POST /api/containers/:id/start
```

**Headers:** `Authorization: Bearer <token>`

**Response `200 OK`:**

```json
{
  "status": "success",
  "data": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "status": "RUNNING"
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200  | Container started |
| 401  | Authentication required |
| 403  | Access denied |
| 404  | Container not found |
| 409  | Container is already running or in a transitional state |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/containers/660e8400-e29b-41d4-a716-446655440001/start \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

### Stop Container

Stop a running container.

```
POST /api/containers/:id/stop
```

**Headers:** `Authorization: Bearer <token>`

**Response `200 OK`:**

```json
{
  "status": "success",
  "data": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "status": "STOPPED"
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200  | Container stopped |
| 401  | Authentication required |
| 403  | Access denied |
| 404  | Container not found |
| 409  | Container is already stopped or in a transitional state |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/containers/660e8400-e29b-41d4-a716-446655440001/stop \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

### Restart Container

Restart a container (stop then start).

```
POST /api/containers/:id/restart
```

**Headers:** `Authorization: Bearer <token>`

**Response `200 OK`:**

```json
{
  "status": "success",
  "data": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "status": "RESTARTING"
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200  | Container restart initiated |
| 401  | Authentication required |
| 403  | Access denied |
| 404  | Container not found |
| 409  | Container is in a transitional state |

**curl Example:**

```bash
curl -X POST http://localhost:3000/api/containers/660e8400-e29b-41d4-a716-446655440001/restart \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

### Destroy Container

Permanently destroy a container. This action is irreversible.

```
DELETE /api/containers/:id
```

**Headers:** `Authorization: Bearer <token>`

**Response `200 OK`:**

```json
{
  "status": "success",
  "message": "Container destroyed successfully"
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200  | Container destroyed |
| 401  | Authentication required |
| 403  | Access denied |
| 404  | Container not found |
| 409  | Container is in a transitional state (try again later) |

**curl Example:**

```bash
curl -X DELETE http://localhost:3000/api/containers/660e8400-e29b-41d4-a716-446655440001 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

### Get Container Logs

Stream logs from a running container.

```
GET /api/containers/:id/logs
```

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| tail | number | `100` | Number of recent log lines to return |
| stream | boolean | `false` | Set to `true` to stream logs via Server-Sent Events |

**Response `200 OK` (non-streaming):**

```json
{
  "status": "success",
  "data": {
    "logs": [
      "[2025-01-15 11:00:05] Starting SSH server...",
      "[2025-01-15 11:00:06] SSH server started on port 22",
      "[2025-01-15 11:00:07] Starting VNC server..."
    ]
  }
}
```

**Status Codes:**

| Code | Description |
|------|-------------|
| 200  | Logs retrieved |
| 401  | Authentication required |
| 403  | Access denied |
| 404  | Container not found |
| 409  | Container is not running |

**curl Example:**

```bash
# Fetch recent logs
curl "http://localhost:3000/api/containers/660e8400-e29b-41d4-a716-446655440001/logs?tail=50" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."

# Stream logs (SSE)
curl -N "http://localhost:3000/api/containers/660e8400-e29b-41d4-a716-446655440001/logs?stream=true" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

---

## Real-Time WebSocket API

The WebSocket API provides real-time container status updates.

### Connect

```
ws://localhost:3000/ws/container/:id
```

**Headers (query params for auth):**

| Param | Description |
|-------|-------------|
| token | JWT authentication token |

**Example:**

```javascript
const ws = new WebSocket('ws://localhost:3000/ws/container/660e8400-e29b-41d4-a716-446655440001?token=eyJhbGciOiJIUzI1NiIs...');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Container update:', data);
};
```

### Message Types

#### Server → Client: Status Update

```json
{
  "type": "status",
  "data": {
    "containerId": "660e8400-e29b-41d4-a716-446655440001",
    "status": "RUNNING",
    "timestamp": "2025-01-15T11:00:10.000Z"
  }
}
```

#### Server → Client: Resource Metrics

```json
{
  "type": "metrics",
  "data": {
    "containerId": "660e8400-e29b-41d4-a716-446655440001",
    "cpu": 45.2,
    "memory": {
      "used": 1024,
      "total": 2048,
      "percentage": 50
    },
    "disk": {
      "used": 4.2,
      "total": 20,
      "percentage": 21
    },
    "timestamp": "2025-01-15T11:00:10.000Z"
  }
}
```

#### Server → Client: Log Entry

```json
{
  "type": "log",
  "data": {
    "containerId": "660e8400-e29b-41d4-a716-446655440001",
    "message": "User lxdpanel logged in via SSH",
    "timestamp": "2025-01-15T11:00:10.000Z"
  }
}
```

#### Server → Client: Error

```json
{
  "type": "error",
  "data": {
    "code": "CONTAINER_NOT_FOUND",
    "message": "Container not found or access denied"
  }
}
```

### Client → Server: Ping

```json
{
  "type": "ping"
}
```

**Server responds:**

```json
{
  "type": "pong"
}
```

---

## Error Codes

All errors follow a consistent format:

```json
{
  "status": "error",
  "message": "Human-readable error description"
}
```

### HTTP Status Code Summary

| Code | Meaning |
|------|---------|
| 200  | Success |
| 201  | Created |
| 400  | Bad Request — validation error or malformed input |
| 401  | Unauthorized — missing or invalid authentication token |
| 402  | Payment Required — quota exceeded (future use) |
| 403  | Forbidden — insufficient permissions |
| 404  | Not Found — resource does not exist |
| 409  | Conflict — resource in an invalid state for the operation |
| 429  | Too Many Requests — rate limit exceeded |
| 500  | Internal Server Error — unexpected server failure |

### Common Error Messages

| Message | Likely Cause |
|---------|-------------|
| `Authentication required` | Missing `Authorization` header |
| `Invalid credentials` | Wrong email or password |
| `Email already registered` | Duplicate email during registration |
| `Container not found` | Invalid container ID or access denied |
| `Container is already running` | Attempted to start an already-running container |
| `Container is in a transitional state` | Container is currently creating/stopping/restarting |
| `Validation error` | Request body failed Zod schema validation |
| `Resource not found` | Endpoint does not exist |

---

## Rate Limiting

Rate limiting is applied per IP address and per authenticated user.

| Endpoint Group | Limit | Window |
|---------------|-------|--------|
| Authentication (`/api/auth/*`) | 10 requests | 15 minutes |
| Container creation (`POST /api/containers`) | 5 requests | 1 hour |
| Container actions (`/api/containers/*/start\|stop\|restart`) | 30 requests | 15 minutes |
| Read operations (`GET /api/*`) | 100 requests | 15 minutes |
| WebSocket connections | 10 concurrent per user | — |

### Rate Limit Headers

Each response includes rate limit information:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1736938800
```

When rate limit is exceeded, the API returns `429 Too Many Requests`:

```json
{
  "status": "error",
  "message": "Rate limit exceeded. Try again later."
}
```

---

## Pagination

List endpoints support cursor-based pagination via `limit` and `offset` query parameters.

**Request:**

```
GET /api/containers?limit=10&offset=20
```

**Response includes a `meta` object:**

```json
{
  "status": "success",
  "data": [...],
  "meta": {
    "total": 42,
    "limit": 10,
    "offset": 20
  }
}
```
