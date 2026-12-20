import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';

// тикет -> до какого времени он действует
export const tickets = new Map<string, number>();

export async function ticketRoutes(app: FastifyInstance) {
  app.post('/api/ticket', async () => {
    const ticket = randomUUID();
    tickets.set(ticket, Date.now() + 30000);
    return { ticket };
  });
}
