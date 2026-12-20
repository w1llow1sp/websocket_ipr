// События Socket.IO-сервера, подробнее в backend/README.md

import type { Socket } from 'socket.io-client';
import type { Order } from './protocol';

export type ChatAckResponse = { ok: true; id: string } | { ok: false; error: string };

export type JobDone = { jobId: string; result: string } | { jobId: string; error: string };

export interface ServerToClientEvents {
	welcome: (data: { id: string }) => void;
	'chat:message': (message: { id: string; from: string; text: string }) => void;
	'job:progress': (data: { jobId: string; progress: number }) => void;
	'job:done': (data: JobDone) => void;
	'session:expired': () => void;
	'order:updated': (order: Order) => void;
	'orders:changed': () => void;
}

export interface ClientToServerEvents {
	'chat:send': (text: string, ack: (response: ChatAckResponse) => void) => void;
	'job:start': (options: { steps: number; fail?: boolean }, ack: (response: { jobId: string }) => void) => void;
	'slow:ping': (ack: (response: string) => void) => void;
	'orders:subscribe': () => void;
	'debug:disconnect': () => void;
	'debug:close-transport': () => void;
}

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
