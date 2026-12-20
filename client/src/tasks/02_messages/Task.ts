/**
 *  ИПР (кастомные протоколы поверх WS)
 *
 *  Написать класс MessageClient поверх WebSocket. Типы сообщений сервера
 *  лежат в shared/protocol.ts.
 *
 *  - send(message) отправляет сообщение, а если соединение ещё не открыто,
 *    складывает его в очередь и отправляет после open;
 *  - request(method, timeoutMs) отправляет { type: 'request', id, method }
 *    и возвращает Promise с result из ответа с тем же id. По таймауту и при
 *    закрытии соединения Promise отклоняется;
 *  - входящие сообщения проверять через isServerMessage, мусор от сервера
 *    писать в log, клиент при этом не должен падать.
 *
 *  Кнопки "Сервер: бинарное сообщение" и "Отправить 5 МБ" нужны, чтобы
 *  посмотреть на binaryType и bufferedAmount.
 *
 *  Ожидания: без any и as при разборе сообщений, параллельные запросы
 *  получают свои ответы. Поразмышлять, зачем нужен id, если WebSocket и так
 *  сохраняет порядок сообщений.
 */

import type { Log } from '../../shared/log';
import type { ClientMessage, Order, RequestMethod, ServerMessage } from '../../shared/protocol';

interface PendingRequest {
	resolve: (value: unknown) => void;
	reject: (reason: unknown) => void;
	timer: ReturnType<typeof setTimeout>;
}

// Проверка это вообще обьект
const isRecord = (val: unknown): val is Record<string, unknown> =>
	typeof val === 'object' && val !== null && !Array.isArray(val);

// Провекра по полям на клиенте 
const isOrder = (val: unknown): val is Order =>
	isRecord(val) &&
	typeof val.id === 'string' &&
	typeof val.title === 'string' &&
	typeof val.status === 'string' &&
	typeof val.updatedAt === 'string';

export function isServerMessage(value: unknown): value is ServerMessage {
	if (!isRecord(value) || typeof value.type !== 'string') return false;

	// О боже мой свитчи 
	switch (value.type) {
		case 'welcome':
			return typeof value.connectionId === 'string';

		case 'chat':
			return (
				typeof value.text === 'string' &&
				(value.from === undefined || typeof value.from === 'string')
			);

		case 'response': {
			if (typeof value.id !== 'string') return false;
			const hasResult = 'result' in value && value.result !== undefined;
			const hasError = typeof value.error === 'string';
			return hasResult !== hasError;
		}

		case 'pong':
		case 'orders-changed':
			return true;

		case 'error':
			return typeof value.message === 'string';

		case 'order-updated':
			return isOrder(value.order);

		default:
			return false;
	}
}

export class MessageClient {
	private readonly ws: WebSocket;
	private readonly log: Log;
	private queue: ClientMessage[] = []; // Очередь сообщений
	private readonly pending = new Map<string, PendingRequest>(); // Очередь из запросов, ожидающие ответа 

	constructor(url: string, log: Log) {
		this.log = log;
		this.ws = new WebSocket(url);
		this.ws.binaryType = 'arraybuffer';

		// Если что-то в очереди есть -- отправляем 
		this.ws.addEventListener('open', () => {
			this.log('Соединение открыто');
			while (this.queue.length > 0) {
				this.ws.send(JSON.stringify(this.queue.shift()!));
			}
		});

		this.ws.addEventListener('message', (event) => {
			const raw =
				event.data instanceof ArrayBuffer
					? new TextDecoder().decode(event.data)
					: String(event.data);

			let parsed: unknown;
			try {
				parsed = JSON.parse(raw);
			} catch {
				// Еслисервер прислал не JSON - логируем и не падаем
				this.log(`Не JSON от сервера: ${raw.slice(0, 200)}`);
				return;
			}

			// Если жсон валидный, но структура не наша - тоже в лог
			if (!isServerMessage(parsed)) {
				this.log(`Некорректное сообщение от сервера: ${JSON.stringify(parsed)}`);
				return;
			}

			// Для красоты, знаю что вроде как надо было только ошибки выводить :)
			this.log(`${parsed.type}${parsed.type === 'chat' ? `: ${parsed.text}` : ''}`);

			if (parsed.type === 'response') {
				const entry = this.pending.get(parsed.id);
				if (!entry) {
					this.log(`Ответ на неизвестный id: ${parsed.id}`);
					return;
				}
				clearTimeout(entry.timer);
				this.pending.delete(parsed.id);
				if ('error' in parsed) entry.reject(new Error(parsed.error));
				else entry.resolve(parsed.result);
			}
		});

		this.ws.addEventListener('close', (event) => {
			this.log(`Соединение закрыто: code=${event.code} reason=${event.reason || '-'}`);

			for (const [id, entry] of this.pending) {
				clearTimeout(entry.timer);
				entry.reject(new Error(`Соединение закрыто до ответа на ${id}`));
			}
			this.pending.clear();
			this.queue = [];
		});

		//  Ошибка соединения -- просто пишем в лог, дальше сработает close
		this.ws.addEventListener('error', () => {
			this.log('Ошибка WebSocket');
		});
	}

	// Сколько байт ещё не ушло в сокет — для демонстрации backpressure
	get bufferedAmount(): number {
		return this.ws.bufferedAmount;
	}

	send(message: ClientMessage): void {
		if (this.ws.readyState === WebSocket.OPEN && this.queue.length === 0) {
			this.ws.send(JSON.stringify(message));
		} else {
			this.queue.push(message);
		}
	}

	request(method: RequestMethod, timeoutMs = 5000): Promise<unknown> {

		// Если сокет уже закрыт или закрывается-- сразу отклоняем, нет смысла ждать
		if (this.ws.readyState === WebSocket.CLOSING || this.ws.readyState === WebSocket.CLOSED) {
			return Promise.reject(new Error('WebSocket закрыт'));
		}

		// Генерим ключи для порядка, чтобы сопоставить запросы и ответы 
		const id = crypto.randomUUID();
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				this.pending.delete(id);
				reject(new Error(`Запрос "${method}" не ответил за ${timeoutMs}мс`));
			}, timeoutMs);
			this.pending.set(id, { resolve, reject, timer });
			this.send({ type: 'request', id, method });
		});
	}

	close(): void {
		this.ws.close(1000);
	}
}

//WebSocket гарантирует порядок доставки фреймов, но сервер может обрабатывать запросы асинхронно и отвечать в произвольном порядке (например, slow и time). id нужен для корреляции ответа с запросом, а не для порядка — без него невозможно сопоставить response с конкретным request при параллельных запросах