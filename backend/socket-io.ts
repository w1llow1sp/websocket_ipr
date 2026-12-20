import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { Server } from 'socket.io';
import { ordersEvents } from './routes/orders.ts';

// токен -> до какого времени он действует
const tokens = new Map<string, number>();

export async function tokenRoutes(app: FastifyInstance) {
  app.post('/api/token', async () => {
    const token = randomUUID();
    tokens.set(token, Date.now() + 60000);
    return { token, expiresIn: 60 };
  });
}

// Socket.IO запускается на своём порту: на 8080 все upgrade-запросы
// забирает @fastify/websocket
export function startSocketIo(port: number) {
  const io = new Server(port);

  io.use((socket, next) => {
    const expires = tokens.get(socket.handshake.auth.token);
    if (!expires || expires < Date.now()) {
      return next(new Error('unauthorized'));
    }
    socket.data.expires = expires;
    next();
  });

  ordersEvents.on('event', (event) => {
    if (event.type === 'order-updated') {
      io.to('orders').emit('order:updated', event.order);
    } else {
      io.to('orders').emit('orders:changed');
    }
  });

  io.on('connection', (socket) => {
    console.log('socket.io: подключился', socket.id);
    socket.emit('welcome', { id: socket.id });

    const sessionTimer = setTimeout(() => {
      socket.emit('session:expired');
      socket.disconnect();
    }, socket.data.expires - Date.now());

    socket.on('chat:send', (text, callback) => {
      if (!text) {
        return callback({ ok: false, error: 'пустое сообщение' });
      }
      const id = randomUUID().slice(0, 8);
      io.emit('chat:message', { id, from: socket.id, text });
      callback({ ok: true, id });
    });

    socket.on('job:start', ({ steps, fail }, callback) => {
      const jobId = randomUUID().slice(0, 8);
      callback({ jobId });

      let step = 0;
      const timer = setInterval(() => {
        step++;
        socket.emit('job:progress', { jobId, progress: Math.round((step / steps) * 100) });

        if (fail && step === Math.ceil(steps / 2)) {
          clearInterval(timer);
          socket.emit('job:done', { jobId, error: 'задание упало на середине' });
        } else if (step === steps) {
          clearInterval(timer);
          socket.emit('job:done', { jobId, result: `готово, шагов: ${steps}` });
        }
      }, 500);

      socket.on('disconnect', () => clearInterval(timer));
    });

    socket.on('slow:ping', (callback) => {
      setTimeout(() => callback('pong через 3 секунды'), 3000);
    });

    socket.on('orders:subscribe', () => {
      socket.join('orders');
    });

    socket.on('debug:close-transport', () => socket.conn.close());
    socket.on('debug:disconnect', () => socket.disconnect(true));

    socket.on('disconnect', (reason) => {
      clearTimeout(sessionTimer);
      console.log('socket.io: отключился', socket.id, reason);
    });
  });
}
