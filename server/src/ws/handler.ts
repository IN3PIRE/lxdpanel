import { WebSocket } from 'ws';
import logger from '../utils/logger.js';

interface UserData {
  id: string;
  email: string;
  username: string;
  avatar: string | null;
  provider: string;
}

interface ClientMessage {
  type: string;
  payload?: Record<string, unknown>;
}

interface Subscription {
  userId: string;
  containerId: string;
}

const subscriptions = new Map<WebSocket, Subscription[]>();
const heartbeatInterval = 30000;
const heartbeatTimeout = 60000;

export function handleConnection(ws: WebSocket, user: UserData): void {
  let alive = true;
  let heartbeatTimer: NodeJS.Timeout | null = null;

  const send = (data: Record<string, unknown>) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  };

  send({
    type: 'connected',
    payload: {
      userId: user.id,
      timestamp: new Date().toISOString(),
    },
  });

  const heartbeat = () => {
    alive = false;
    send({ type: 'ping', payload: { timestamp: Date.now() } });

    if (heartbeatTimer) clearTimeout(heartbeatTimer);
    heartbeatTimer = setTimeout(() => {
      if (!alive) {
        logger.warn(`WebSocket heartbeat timeout for user ${user.id}`);
        ws.terminate();
      }
    }, heartbeatTimeout);
  };

  const interval = setInterval(heartbeat, heartbeatInterval);

  ws.on('message', (raw: Buffer) => {
    try {
      const message: ClientMessage = JSON.parse(raw.toString());

      switch (message.type) {
        case 'pong':
          alive = true;
          break;

        case 'subscribe_container': {
          const containerId = message.payload?.containerId as string | undefined;
          if (!containerId) {
            send({ type: 'error', payload: { message: 'containerId is required' } });
            return;
          }

          const userSubs = subscriptions.get(ws) || [];
          const exists = userSubs.some((s) => s.containerId === containerId);
          if (!exists) {
            userSubs.push({ userId: user.id, containerId });
            subscriptions.set(ws, userSubs);
          }

          send({ type: 'subscribed', payload: { containerId } });
          break;
        }

        case 'unsubscribe_container': {
          const containerId = message.payload?.containerId as string | undefined;
          if (!containerId) {
            send({ type: 'error', payload: { message: 'containerId is required' } });
            return;
          }

          const userSubs = subscriptions.get(ws) || [];
          const filtered = userSubs.filter((s) => s.containerId !== containerId);
          subscriptions.set(ws, filtered);

          send({ type: 'unsubscribed', payload: { containerId } });
          break;
        }

        case 'request_logs': {
          const containerId = message.payload?.containerId as string | undefined;
          const tail = (message.payload?.tail as number) || 100;

          if (!containerId) {
            send({ type: 'error', payload: { message: 'containerId is required' } });
            return;
          }

          send({
            type: 'logs_requested',
            payload: { containerId, tail },
          });
          break;
        }

        default:
          send({ type: 'error', payload: { message: `Unknown message type: ${message.type}` } });
      }
    } catch (err) {
      send({ type: 'error', payload: { message: 'Invalid JSON message' } });
    }
  });

  ws.on('close', () => {
    clearInterval(interval);
    if (heartbeatTimer) clearTimeout(heartbeatTimer);
    subscriptions.delete(ws);
    logger.info(`WebSocket connection closed for user ${user.id}`);
  });

  ws.on('error', (err) => {
    logger.error(`WebSocket error for user ${user.id}`, err);
    subscriptions.delete(ws);
  });
}

export function broadcastContainerUpdate(
  userId: string,
  containerId: string,
  event: string,
  data: Record<string, unknown>
): void {
  const message = JSON.stringify({
    type: 'container_update',
    payload: {
      event,
      containerId,
      timestamp: new Date().toISOString(),
      data,
    },
  });

  for (const [ws, subs] of subscriptions.entries()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    const relevant = subs.some((s) => s.userId === userId && s.containerId === containerId);
    if (relevant) {
      ws.send(message);
    }
  }
}

export function broadcastToUser(userId: string, data: Record<string, unknown>): void {
  const message = JSON.stringify(data);

  for (const [ws, subs] of subscriptions.entries()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    const hasUserSub = subs.some((s) => s.userId === userId);
    if (hasUserSub) {
      ws.send(message);
    }
  }
}
