# LxDPanel Deployment Guide

## Table of Contents

- [Production Requirements](#production-requirements)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Redis Setup](#redis-setup)
- [Docker Compose Deployment](#docker-compose-deployment)
- [Kubernetes Deployment](#kubernetes-deployment)
- [Nginx Reverse Proxy](#nginx-reverse-proxy)
- [SSL/TLS with Let's Encrypt](#ssltls-with-lets-encrypt)
- [Monitoring and Logging](#monitoring-and-logging)
- [Backup and Restore](#backup-and-restore)
- [Scaling Considerations](#scaling-considerations)

---

## Production Requirements

### Hardware

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| CPU | 2 cores | 4+ cores |
| RAM | 4 GB | 8+ GB |
| Disk | 40 GB SSD | 100+ GB SSD |

The main server process is lightweight; most resources are consumed by running containers.

### Software

- **Docker Engine** 24+ with Compose plugin
- **PostgreSQL** 16 (managed or containerized)
- **Redis** 7 (managed or containerized)
- **Node.js** 20+ (only needed if running outside Docker)
- **Nginx** or another reverse proxy (recommended for production)

---

## Environment Variables

Copy the example file and configure for production:

```bash
cp .env.example .env
```

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@db:5432/lxdpanel` |
| `JWT_SECRET` | Secret key for signing JWT tokens | `openssl rand -hex 64` |
| `JWT_EXPIRES_IN` | JWT token expiration duration | `7d` |

### Optional Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | API server port |
| `NODE_ENV` | `development` | Set to `production` |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection string |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed CORS origin |
| `DOCKER_HOST` | `unix:///var/run/docker.sock` | Docker daemon socket |
| `GITHUB_CLIENT_ID` | — | GitHub OAuth client ID |
| `GITHUB_CLIENT_SECRET` | — | GitHub OAuth client secret |
| `GOOGLE_CLIENT_ID` | — | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | — | Google OAuth client secret |
| `DISCORD_CLIENT_ID` | — | Discord OAuth client ID |
| `DISCORD_CLIENT_SECRET` | — | Discord OAuth client secret |

### Generating Secrets

```bash
# Generate a secure JWT secret
openssl rand -hex 64

# Generate a secure database password
openssl rand -base64 32
```

---

## Database Setup

### Using Docker (recommended)

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: lxdpanel
      POSTGRES_PASSWORD: <secure-password>
      POSTGRES_DB: lxdpanel
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U lxdpanel"]
      interval: 5s
      timeout: 5s
      retries: 5
```

### Using Managed Postgres (AWS RDS, Cloud SQL, etc.)

Create a database and user:

```sql
CREATE USER lxdpanel WITH PASSWORD '<secure-password>';
CREATE DATABASE lxdpanel OWNER lxdpanel;
GRANT ALL PRIVILEGES ON DATABASE lxdpanel TO lxdpanel;
```

Update `DATABASE_URL` in `.env`:

```
DATABASE_URL=postgresql://lxdpanel:<secure-password>@<host>:5432/lxdpanel?sslmode=require
```

### Run Migrations

```bash
# If running outside Docker:
npx prisma migrate deploy

# Inside Docker Compose, migrations run automatically via the entrypoint script.
```

---

## Redis Setup

### Using Docker

```yaml
services:
  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
```

### Using Managed Redis (Upstash, ElastiCache, etc.)

```
REDIS_URL=rediss://default:<token>@<host>:6379
```

---

## Docker Compose Deployment

### Production `docker-compose.yml`

```yaml
version: "3.8"

services:
  app:
    build:
      context: .
      dockerfile: runtime/Dockerfile
    ports:
      - "3000:3000"
    env_file: .env
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_started
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
    restart: unless-stopped
    networks:
      - lxdpanel
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: lxdpanel
      POSTGRES_PASSWORD: ${DB_PASSWORD:-lxdpanel}
      POSTGRES_DB: lxdpanel
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U lxdpanel"]
      interval: 5s
      timeout: 5s
      retries: 5
    restart: unless-stopped
    networks:
      - lxdpanel

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    restart: unless-stopped
    networks:
      - lxdpanel

volumes:
  postgres_data:
  redis_data:

networks:
  lxdpanel:
    driver: bridge
```

### Deploy

```bash
# Build and start
docker compose -f docker-compose.yml build
docker compose -f docker-compose.yml up -d

# View logs
docker compose logs -f app

# Stop
docker compose down
```

---

## Kubernetes Deployment

### Prerequisites

- Kubernetes cluster 1.24+
- kubectl configured
- (Optional) Ingress controller (nginx-ingress, traefik)

### Deployment Manifest

```yaml
# deploy/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: lxdpanel
```

```yaml
# deploy/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: lxdpanel-config
  namespace: lxdpanel
data:
  NODE_ENV: "production"
  PORT: "3000"
  CORS_ORIGIN: "https://panel.yourdomain.com"
```

```yaml
# deploy/secret.yaml
apiVersion: v1
kind: Secret
metadata:
  name: lxdpanel-secrets
  namespace: lxdpanel
type: Opaque
stringData:
  DATABASE_URL: "postgresql://..."
  REDIS_URL: "redis://..."
  JWT_SECRET: "..."
```

```yaml
# deploy/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: lxdpanel
  namespace: lxdpanel
spec:
  replicas: 2
  selector:
    matchLabels:
      app: lxdpanel
  template:
    metadata:
      labels:
        app: lxdpanel
    spec:
      containers:
        - name: lxdpanel
          image: ghcr.io/in3pire/lxdpanel:latest
          ports:
            - containerPort: 3000
          envFrom:
            - configMapRef:
                name: lxdpanel-config
            - secretRef:
                name: lxdpanel-secrets
          volumeMounts:
            - name: docker-socket
              mountPath: /var/run/docker.sock
          livenessProbe:
            httpGet:
              path: /api/health
              port: 3000
            initialDelaySeconds: 30
            periodSeconds: 15
          readinessProbe:
            httpGet:
              path: /api/health
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 10
          resources:
            requests:
              cpu: "500m"
              memory: "512Mi"
            limits:
              cpu: "2"
              memory: "2Gi"
      volumes:
        - name: docker-socket
          hostPath:
            path: /var/run/docker.sock
```

```yaml
# deploy/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: lxdpanel
  namespace: lxdpanel
spec:
  selector:
    app: lxdpanel
  ports:
    - port: 3000
      targetPort: 3000
  type: ClusterIP
```

```yaml
# deploy/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: lxdpanel
  namespace: lxdpanel
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
    nginx.ingress.kubernetes.io/proxy-body-size: "50m"
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - panel.yourdomain.com
      secretName: lxdpanel-tls
  rules:
    - host: panel.yourdomain.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: lxdpanel
                port:
                  number: 3000
```

### Deploy to Kubernetes

```bash
kubectl apply -f deploy/namespace.yaml
kubectl apply -f deploy/configmap.yaml
kubectl apply -f deploy/secret.yaml
kubectl apply -f deploy/deployment.yaml
kubectl apply -f deploy/service.yaml
kubectl apply -f deploy/ingress.yaml
```

---

## Nginx Reverse Proxy

### Basic Configuration

```nginx
server {
    listen 80;
    server_name panel.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name panel.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/panel.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/panel.yourdomain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Proxy to LxDPanel
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 86400s;
    }

    # WebSocket support
    location /ws/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 86400s;
    }

    # Increase body size for container operations
    client_max_body_size 50M;
}
```

---

## SSL/TLS with Let's Encrypt

### Using Certbot

```bash
# Install certbot
apt-get install certbot python3-certbot-nginx

# Obtain certificate
certbot --nginx -d panel.yourdomain.com

# Auto-renewal (certbot adds a systemd timer automatically)
certbot renew --dry-run
```

### Using acme.sh

```bash
curl https://get.acme.sh | sh
acme.sh --issue -d panel.yourdomain.com --nginx
acme.sh --install-cert -d panel.yourdomain.com \
  --key-file /etc/ssl/panel.yourdomain.com/key.pem \
  --fullchain-file /etc/ssl/panel.yourdomain.com/fullchain.pem
```

---

## Monitoring and Logging

### Application Logs

Logs are written to stdout/stderr using Winston. In production, collect them via:

```bash
# Docker Compose
docker compose logs -f app

# Kubernetes
kubectl logs -f deployment/lxdpanel -n lxdpanel

# Journald (systemd)
journalctl -u lxdpanel -f
```

### Health Check Endpoint

```
GET /api/health
```

```json
{
  "status": "success",
  "data": {
    "uptime": 3600,
    "database": "connected",
    "redis": "connected",
    "docker": "connected",
    "version": "0.1.0"
  }
}
```

### Prometheus Metrics (optional)

If you need Prometheus metrics, add the `prom-client` package and expose metrics at `/api/metrics`.

### Recommended Monitoring Stack

| Tool | Purpose |
|------|---------|
| Prometheus + Grafana | Metrics collection and visualization |
| Loki + Promtail | Log aggregation |
| Sentry | Error tracking |
| Uptime Kuma | External uptime monitoring |
| Docker事件| Container event monitoring |

### Alerting Rules (Prometheus)

```yaml
groups:
  - name: lxdpanel
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High error rate on LxDPanel API"

      - alert: ContainerCreationFailing
        expr: rate(container_creation_failures_total[5m]) > 0
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "Container creation is failing"
```

---

## Backup and Restore

### Database Backup

```bash
# Manual backup
docker compose exec postgres pg_dump -U lxdpanel -d lxdpanel > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore
cat backup.sql | docker compose exec -T postgres psql -U lxdpanel -d lxdpanel
```

### Automated Backup Script

```bash
#!/bin/bash
# backups/lxdpanel-backup.sh

BACKUP_DIR="/var/backups/lxdpanel"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_CONTAINER="lxdpanel-postgres-1"
RETENTION_DAYS=30

mkdir -p "$BACKUP_DIR"

# Backup database
docker exec "$DB_CONTAINER" pg_dump -U lxdpanel -d lxdpanel \
  | gzip > "$BACKUP_DIR/db_$TIMESTAMP.sql.gz"

# Backup .env file
cp /opt/lxdpanel/.env "$BACKUP_DIR/env_$TIMESTAMP"

# Clean old backups
find "$BACKUP_DIR" -name "db_*.sql.gz" -mtime +$RETENTION_DAYS -delete
find "$BACKUP_DIR" -name "env_*" -mtime +$RETENTION_DAYS -delete

echo "Backup completed: $BACKUP_DIR/db_$TIMESTAMP.sql.gz"
```

### Cron Job

```bash
# Run daily at 2 AM
0 2 * * * /opt/lxdpanel/scripts/backup.sh >> /var/log/lxdpanel-backup.log 2>&1
```

### Disaster Recovery

```bash
# 1. Restore the database
gunzip -c backup_20250115_020000.sql.gz | docker compose exec -T postgres psql -U lxdpanel -d lxdpanel

# 2. Restore env file
cp backup_env_20250115 /opt/lxdpanel/.env

# 3. Restart the application
docker compose down && docker compose up -d
```

---

## Scaling Considerations

### Horizontal Scaling

LxDPanel is designed to run as a single instance. For horizontal scaling:

1. **Stateless API:** Ensure all sessions are stored in Redis (already the default).
2. **Database:** Use a managed PostgreSQL with connection pooling (PgBouncer).
3. **Docker Socket:** Use Docker-in-Docker (DinD) or a remote Docker host for container management.
4. **Load Balancer:** Place behind a load balancer (nginx, HAProxy, AWS ALB).

### Vertical Scaling

For most deployments, vertical scaling is sufficient:

- Increase CPU and RAM for the Docker host.
- Use SSDs for faster container I/O.
- Monitor disk usage and prune unused containers/images regularly.

### Resource Limits

Default resource limits per container (configurable at creation):

| Resource | Default | Maximum |
|----------|---------|---------|
| CPU | 1 core | 8 cores |
| RAM | 512 MB | 16 GB |
| Disk | 10 GB | 100 GB |

### Cleaning Up Orphaned Containers

```bash
# Remove all stopped containers
docker container prune -f

# Remove unused images
docker image prune -a -f

# Remove unused volumes
docker volume prune -f

# LxDPanel-specific: destroy containers that have been stopped for > 7 days
curl -X POST http://localhost:3000/api/admin/cleanup \
  -H "Authorization: Bearer <admin-token>"
```

### Performance Tuning

| Area | Recommendation |
|------|---------------|
| Docker storage driver | Use `overlay2` (default on modern Docker) |
| Docker log driver | Use `json-file` with `max-size=10m` and `max-file=3` |
| PostgreSQL | Set `shared_buffers` to 25% of RAM |
| Redis | Disable persistence if caching only (`save ""`) |
| Node.js | Set `NODE_OPTIONS="--max-old-space-size=512"` |

---

## Security Checklist

- [ ] Change all default passwords in `.env`
- [ ] Use a strong `JWT_SECRET` (64+ random bytes)
- [ ] Enable HTTPS with Let's Encrypt
- [ ] Set `NODE_ENV=production`
- [ ] Restrict `CORS_ORIGIN` to your domain
- [ ] Run the API server in a private network (not exposed directly)
- [ ] Use a reverse proxy (nginx) for SSL termination
- [ ] Enable rate limiting
- [ ] Regularly update dependencies (`pnpm audit`)
- [ ] Monitor for unusual container activity
- [ ] Backup the database daily
- [ ] Use Docker Content Trust (DCT) for image signing
- [ ] Enable Docker's user namespace remapping for container isolation
