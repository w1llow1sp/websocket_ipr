import { randomBytes, randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { WebSocket } from 'ws';
import { tickets } from './ticket.ts';
import { ordersEvents } from './orders.ts';

const rooms = new Map<string, Set<WebSocket>>();
const alive = new Set<WebSocket>();

function send(socket: WebSocket, data: object) {
  if (socket.readyState === socket.OPEN) {
    socket.send(JSON.stringify(data));
  }
}

function handleSocket(socket: WebSocket, req: FastifyRequest, room?: string) {
  const id = randomUUID().slice(0, 8);
  let silent = false;

  req.log.info({ id, room, protocol: socket.protocol }, 'клиент подключился');

  alive.add(socket);
  socket.on('pong', () => alive.add(socket));

  if (room) {
    if (!rooms.has(room)) rooms.set(room, new Set());
    rooms.get(room)?.add(socket);
  }

  const onOrderEvent = (event: object) => send(socket, event);

  send(socket, { type: 'welcome', connectionId: id });

  socket.on('message', (message, isBinary) => {
    if (silent) return;

    if (isBinary) {
      send(socket, { type: 'error', message: 'бинарные сообщения не поддерживаются' });
      return;
    }

    let data: any;
    try {
      data = JSON.parse(message.toString());
    } catch {
      data = null;
    }

    if (!data || typeof data.type !== 'string') {
      send(socket, { type: 'error', message: 'ожидается JSON с полем type' });
      return;
    }

    switch (data.type) {
      case 'chat':
        req.log.info({ id, length: String(data.text).length }, 'сообщение в чат');
        if (room) {
          rooms.get(room)?.forEach((client) => send(client, { type: 'chat', text: data.text, from: id }));
        } else {
          send(socket, { type: 'chat', text: `echo: ${data.text}` });
        }
        break;

      case 'request':
        if (data.method === 'time') {
          send(socket, { type: 'response', id: data.id, result: new Date().toISOString() });
        } else if (data.method === 'slow') {
          setTimeout(() => send(socket, { type: 'response', id: data.id, result: 'медленный ответ' }), 3000);
        } else if (data.method !== 'never') {
          send(socket, { type: 'response', id: data.id, error: `неизвестный метод ${data.method}` });
        }
        break;

      case 'ping':
        send(socket, { type: 'pong' });
        break;

      case 'subscribe':
        if (data.topic === 'orders') {
          ordersEvents.off('event', onOrderEvent);
          ordersEvents.on('event', onOrderEvent);
        }
        break;

      case 'debug':
        req.log.info({ id, action: data.action }, 'debug-команда');
        if (data.action === 'close') {
          try {
            socket.close(data.code, data.reason);
          } catch (err) {
            send(socket, { type: 'error', message: String(err) });
          }
        } else if (data.action === 'terminate') {
          socket.terminate();
        } else if (data.action === 'silence') {
          silent = true;
        } else if (data.action === 'binary') {
          socket.send(randomBytes(16));
        } else if (data.action === 'garbage') {
          socket.send('это не JSON');
          send(socket, { type: 'surprise' });
        }
        break;

      default:
        send(socket, { type: 'error', message: `неизвестный type: ${data.type}` });
    }
  });

  socket.on('close', (code, reason) => {
    req.log.info({ id, code, reason: reason.toString() }, 'соединение закрыто');
    alive.delete(socket);
    if (room) rooms.get(room)?.delete(socket);
    ordersEvents.off('event', onOrderEvent);
  });
}

export async function wsRoutes(app: FastifyInstance) {
  // heartbeat как в примере из README пакета ws
  const interval = setInterval(() => {
    app.websocketServer.clients.forEach((socket) => {
      if (!alive.has(socket)) {
        app.log.info('нет ответа на ping, обрываю соединение');
        socket.terminate();
        return;
      }
      alive.delete(socket);
      socket.ping();
    });
  }, 10000);

  app.addHook('onClose', async () => clearInterval(interval));

  app.get<{ Querystring: { room?: string } }>('/ws', { websocket: true }, (socket, req) => {
    handleSocket(socket, req, req.query.room);
  });

  app.get<{ Querystring: { ticket?: string } }>(
    '/ws-auth',
    {
      websocket: true,
      preValidation: async (req, reply) => {
        if (req.headers.origin !== 'http://localhost:3000') {
          req.log.warn({ origin: req.headers.origin }, 'чужой Origin');
          return reply.code(403).send();
        }

        const { ticket } = req.query;
        const expires = ticket ? tickets.get(ticket) : undefined;
        if (ticket) tickets.delete(ticket);

        if (!expires || expires < Date.now()) {
          req.log.warn('нет тикета или он уже использован');
          return reply.code(401).send();
        }
      },
    },
    (socket, req) => {
      handleSocket(socket, req);
      // сессия живёт 30 секунд
      const timer = setTimeout(() => socket.close(4001, 'session expired'), 30000);
      socket.on('close', () => clearTimeout(timer));
    },
  );
}
