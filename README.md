<p align="center">
  <img src="assets/logo.svg" alt="LxDPanel Logo" width="120" />
</p>

<h1 align="center">LxDPanel</h1>

<p align="center">
  <strong>A modern web-based panel tool for creating, managing, and distributing LXDE/VPS containers.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/github/license/IN3PIRE/lxdpanel" alt="License">
  <img src="https://img.shields.io/github/stars/IN3PIRE/lxdpanel" alt="Stars">
  <img src="https://img.shields.io/github/issues/IN3PIRE/lxdpanel" alt="Issues">
  <img src="https://img.shields.io/badge/status-alpha-orange" alt="Status">
  <img src="https://img.shields.io/badge/build-passing-brightgreen" alt="Build">
</p>

---

## ✨ Overview

LxDPanel is a **modern control panel** for LXDE/VPS container lifecycle management. It provides a clean, intuitive web interface for:

- 🖥️ **Creating** LXDE containers with one click
- 🔄 **Managing** container lifecycle (start, stop, restart)
- 🌐 **Remote access** via SSH and VNC
- 📦 **Distributing** containers with custom configurations
- 🎨 **Custom theming** for personalized environments

## 🚀 Features

| Feature | Description |
|---------|-------------|
| 🔐 **OAuth Authentication** | Login with Google, GitHub, or Discord |
| 🖥️ **Container Creation** | One-click LXDE/VPS container provisioning |
| 🔄 **Lifecycle Management** | Start, stop, restart, and monitor containers |
| 🌐 **Remote Access** | Built-in SSH and VNC tunneling |
| 📊 **Resource Monitoring** | Real-time CPU, RAM, and storage metrics |
| 🎨 **Custom Theming** | Personalize container environments |
| 🔌 **Multi-Session (SSR)** | Persistent session management |
| 🖧 **Tmux Integration** | Terminal multiplexing support |
| 📡 **WebSocket Updates** | Real-time status and log streaming |

## 🏗️ Project Structure

```
lxdpanel/
├── client/              # Frontend application
│   ├── public/          # Static assets
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Page views
│   │   ├── hooks/       # Custom React hooks
│   │   ├── services/    # API client services
│   │   ├── store/       # State management
│   │   ├── types/       # TypeScript definitions
│   │   └── utils/       # Utility functions
│   ├── package.json
│   └── tsconfig.json
│
├── server/              # Backend application
│   ├── src/
│   │   ├── api/         # API routes
│   │   ├── auth/        # Authentication logic
│   │   ├── core/        # Container orchestration
│   │   ├── models/      # Data models
│   │   ├── services/    # Business logic
│   │   └── ws/          # WebSocket handlers
│   ├── package.json
│   └── tsconfig.json
│
├── runtime/             # Container runtime scripts
│   ├── lxd/             # LXDE container templates
│   ├── scripts/         # Automation & lifecycle scripts
│   └── Dockerfile
│
├── docs/                # Documentation
│   ├── api.md           # API reference
│   ├── deployment.md    # Deployment guide
│   └── architecture.md  # System architecture
│
├── assets/              # Brand & media assets
├── .github/             # GitHub workflows & templates
├── docker-compose.yml   # Local development setup
├── package.json          # Root workspace config
└── README.md            # This file
```

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|------------|--------|
| Next.js (Pages Router) | SSR & static generation |
| TypeScript | Type-safe development |
| React 18 | Component-based UI framework |
| Tailwind CSS | Utility-first styling |
| Zustand | State management |
| Axios | HTTP client |
| WebSocket | Real-time container updates |

### Backend
| Technology | Purpose |
|------------|--------|
| Node.js / Express | API server |
| TypeScript | Type-safe backend |
| Passport.js | Authentication (JWT + OAuth) |
| Prisma | Database ORM (PostgreSQL) |
| Redis (ioredis) | Session caching |
| Dockerode | Docker container orchestration |
| WebSocket (ws) | Real-time communication |
| Zod | Request validation |

### Infrastructure
| Technology | Purpose |
|------------|--------|
| Docker | Container runtime |
| LXDE | Desktop environment |
| PostgreSQL | Persistent storage |
| Redis | Session caching |
| Nginx | Reverse proxy |

## 🚦 Getting Started

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- pnpm

### Quick Start

```bash
# Clone the repository
git clone https://github.com/IN3PIRE/lxdpanel.git
cd lxdpanel

# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env

# Generate Prisma client
pnpm --filter server exec prisma generate

# Start development infrastructure
docker compose up -d postgres redis

# Start development servers (API on :4000, UI on :3000)
pnpm dev

# Open in browser
open http://localhost:3000
```

## 🔧 Configuration

Copy the environment template and configure your settings:

```bash
cp .env.example .env
```

Key environment variables:

| Variable | Description | Default |
|----------|-------------|--------|
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://...` |
| `REDIS_URL` | Redis connection string | `redis://...` |
| `JWT_SECRET` | JWT signing secret | — |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID | — |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | — |
| `DISCORD_CLIENT_ID` | Discord OAuth client ID | — |

## 📖 API Overview

```
POST   /api/auth/login              # Local login
GET    /api/auth/oauth/:provider     # OAuth redirect
POST   /api/containers               # Create container
GET    /api/containers               # List containers
GET    /api/containers/:id           # Container details
POST   /api/containers/:id/start     # Start container
POST   /api/containers/:id/stop      # Stop container
POST   /api/containers/:id/restart   # Restart container
GET    /api/containers/:id/logs      # Stream container logs
DELETE /api/containers/:id           # Destroy container
WS     /ws/container/:id             # Real-time container status
```

## 🧪 Development

```bash
# Run linting (TypeScript type-check)
pnpm lint

# Build for production
pnpm build

# Run in production mode
pnpm start

# Server-side only (for debugging API)
pnpm --filter server dev

# Client-side only (for debugging UI)
pnpm --filter client dev
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgements

- Built with ❤️ by the [IN3PIRE](https://github.com/IN3PIRE) team
- Inspired by modern container management tools

---

<p align="center">
  <sub>If you find this project useful, please consider ⭐ starring the repo!</sub>
</p>
