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
import type { ClientMessage, RequestMethod, ServerMessage } from '../../shared/protocol';

export function isServerMessage(value: unknown): value is ServerMessage {
	throw new Error('Задача не выполнена');
}

export class MessageClient {
	private readonly ws: WebSocket;

	constructor(url: string, log: Log) {
		this.ws = new WebSocket(url);
	}

	get bufferedAmount(): number {
		return this.ws.bufferedAmount;
	}

	send(message: ClientMessage): void {
		throw new Error('Задача не выполнена');
	}

	request(method: RequestMethod, timeoutMs = 5000): Promise<unknown> {
		throw new Error('Задача не выполнена');
	}

	close(): void {
		this.ws.close(1000);
	}
}
