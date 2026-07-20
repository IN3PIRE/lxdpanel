import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { config } from './config.js';
import { connectRedis, disconnectRedis } from './utils/redis.js';
import { getPrisma, disconnectPrisma } from './models/index.js';
import { setupPassport } from './auth/index.js';
import apiRoutes from './api/index.js';
import { setupWebSocket } from './ws/index.js';
import { errorHandler, notFound } from './middleware/error.js';
import logger from './utils/logger.js';

async function main(): Promise<void> {
  logger.info(`Starting LXD Panel server in ${config.nodeEnv} mode`);

  try {
    await getPrisma().$connect();
    logger.info('Database connected');
  } catch (err) {
    logger.error('Failed to connect to database', err);
    process.exit(1);
  }

  try {
    await connectRedis();
  } catch {
    logger.warn('Redis not available, continuing without cache');
  }

  setupPassport();
  logger.info('Passport strategies initialized');

  const app = express();

  app.use(cors({
    origin: config.corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  app.use(helmet({
    contentSecurityPolicy: false,
  }));

  app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev', {
    stream: { write: (msg: string) => logger.info(msg.trim()) },
  }));

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  app.use(apiRoutes);
  app.use(notFound);
  app.use(errorHandler);

  const server = createServer(app);
  const wss = setupWebSocket(server);

  server.listen(config.port, () => {
    logger.info(`Server listening on port ${config.port}`);
    logger.info(`WebSocket server available at ws://localhost:${config.port}/ws`);
    logger.info(`Health check: http://localhost:${config.port}/api/health`);
  });

  const gracefulShutdown = async (signal: string) => {
    logger.info(`${signal} received. Starting graceful shutdown...`);

    wss.close(() => {
      logger.info('WebSocket server closed');
    });

    server.close(async () => {
      logger.info('HTTP server closed');

      try {
        await disconnectRedis();
      } catch {
        // ignore
      }

      try {
        await disconnectPrisma();
      } catch {
        // ignore
      }

      logger.info('Graceful shutdown complete');
      process.exit(0);
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

main().catch((err) => {
  logger.error('Fatal startup error', err);
  process.exit(1);
});
