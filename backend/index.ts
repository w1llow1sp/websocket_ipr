import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import { wsRoutes } from './routes/ws.ts';
import { ticketRoutes } from './routes/ticket.ts';
import { orderRoutes } from './routes/orders.ts';
import { tokenRoutes, startSocketIo } from './socket-io.ts';

const app = Fastify({ logger: true });

await app.register(websocket, {
  options: {
    perMessageDeflate: true,
    // для задачи 01: сервер знает только подпротокол app.v1
    handleProtocols: (protocols) => (protocols.has('app.v1') ? 'app.v1' : false),
  },
});

await app.register(wsRoutes);
await app.register(ticketRoutes);
await app.register(orderRoutes);
await app.register(tokenRoutes);

startSocketIo(8081);

try {
  await app.listen({ port: 8080 });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
