import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { findUserById } from '../models/index.js';
import { handleConnection } from './handler.js';
import logger from '../utils/logger.js';

interface JwtPayload {
  sub: string;
  email: string;
}

export function setupWebSocket(server: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 1024 * 1024,
  });

  wss.on('connection', async (ws: WebSocket, req: IncomingMessage) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const token = url.searchParams.get('token');

      if (!token) {
        ws.close(4001, 'Authentication required');
        return;
      }

      let payload: JwtPayload;
      try {
        payload = jwt.verify(token, config.jwtSecret) as JwtPayload;
      } catch {
        ws.close(4001, 'Invalid or expired token');
        return;
      }

      const user = await findUserById(payload.sub);
      if (!user) {
        ws.close(4001, 'User not found');
        return;
      }

      const userData = {
        id: user.id,
        email: user.email,
        username: user.username,
        avatar: user.avatar,
        provider: user.provider,
      };

      logger.info(`WebSocket connection established for user ${user.id}`);
      handleConnection(ws, userData);
    } catch (err) {
      logger.error('WebSocket connection error', err);
      ws.close(4000, 'Internal server error');
    }
  });

  wss.on('error', (err) => {
    logger.error('WebSocket server error', err);
  });

  logger.info('WebSocket server initialized');
  return wss;
}
