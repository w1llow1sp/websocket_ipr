// Сообщения сервера, подробнее в backend/README.md

export type RequestMethod = 'time' | 'slow' | 'never';

export type DebugAction = 'terminate' | 'silence' | 'binary' | 'garbage';

export type ClientMessage =
	| { type: 'chat'; text: string }
	| { type: 'request'; id: string; method: RequestMethod }
	| { type: 'ping' }
	| { type: 'subscribe'; topic: 'orders' }
	| { type: 'debug'; action: 'close'; code: number; reason?: string }
	| { type: 'debug'; action: DebugAction };

export interface Order {
	id: number;
	title: string;
	status: 'new' | 'in_progress' | 'done';
	updatedAt: string;
}

export type ServerMessage =
	| { type: 'welcome'; connectionId: string }
	| { type: 'chat'; text: string; from?: string }
	| { type: 'response'; id: string; result: unknown }
	| { type: 'response'; id: string; error: string }
	| { type: 'pong' }
	| { type: 'error'; message: string }
	| { type: 'order-updated'; order: Order }
	| { type: 'orders-changed' };
