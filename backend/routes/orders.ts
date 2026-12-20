import { EventEmitter } from 'node:events';
import type { FastifyInstance } from 'fastify';

type Order = {
  id: number;
  title: string;
  status: 'new' | 'in_progress' | 'done';
  updatedAt: string;
};

// сюда подписываются WebSocket и Socket.IO, чтобы рассылать изменения заказов
export const ordersEvents = new EventEmitter();

let lastId = 0;
const orders: Order[] = [];

function createOrder(): Order {
  lastId++;
  return { id: lastId, title: `Заказ №${lastId}`, status: 'new', updatedAt: new Date().toISOString() };
}

for (let i = 0; i < 5; i++) {
  orders.push(createOrder());
}

// раз в 3 секунды меняем статус случайного заказа: new -> in_progress -> done -> new
setInterval(() => {
  const order = orders[Math.floor(Math.random() * orders.length)];
  if (!order) return;

  if (order.status === 'new') order.status = 'in_progress';
  else if (order.status === 'in_progress') order.status = 'done';
  else order.status = 'new';
  order.updatedAt = new Date().toISOString();
  ordersEvents.emit('event', { type: 'order-updated', order });
}, 3000);

// раз в 15 секунд появляется новый заказ
setInterval(() => {
  orders.unshift(createOrder());
  if (orders.length > 15) orders.pop();
  ordersEvents.emit('event', { type: 'orders-changed' });
}, 15000);

export async function orderRoutes(app: FastifyInstance) {
  app.get('/api/orders', async () => orders);
}
