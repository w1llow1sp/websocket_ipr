/**
 *  ИПР (тестирование WebSocket в React)
 *
 *  Написать тесты на MessageClient из задачи 02. Сервер в тестах не нужен,
 *  MSW перехватывает WebSocket, и в каждом тесте можно описать ответы
 *  сервера. Один тест уже есть для примера. Что ещё проверить:
 *  - параллельные запросы получают свои ответы, даже если сервер ответил
 *    в другом порядке;
 *  - сообщение, отправленное до open, уходит после подключения;
 *  - request падает по таймауту, если сервер молчит;
 *  - мусор от сервера не ломает клиент;
 *  - при закрытии соединения все запросы отклоняются.
 *
 *  Запуск: npm test. Тесты идут в Node, там нет window, поэтому в решении
 *  задачи 02 нужен setTimeout, а не window.setTimeout.
 *
 *  Ожидания: тесты не ждут реальное время (vi.useFakeTimers) и падают, если
 *  сломать решение, например убрать связывание ответа с запросом по id.
 */

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ws } from 'msw';
import { setupServer } from 'msw/node';
import { MessageClient } from '../02_messages/Task';

const URL = 'ws://localhost/ws';
const api = ws.link(URL);
const server = setupServer();

beforeAll(() => server.listen());
afterEach(() => {
	vi.useRealTimers();
	server.resetHandlers();
});
afterAll(() => server.close());

function createClient(log: (line: string) => void = () => {}) {
	let markOpen: () => void = () => {};
	const opened = new Promise<void>((resolve) => {
		markOpen = resolve;
	});

	const client = new MessageClient(URL, (line) => {
		log(line);
		if (line === 'Соединение открыто') markOpen();
	});

	return { client, opened };
}

function getRequestId(event: MessageEvent): string | null {
	const data: unknown = JSON.parse(String(event.data));
	if (
		typeof data === 'object' &&
		data !== null &&
		'id' in data &&
		typeof data.id === 'string'
	) {
		return data.id;
	}
	return null;
}

describe('MessageClient', () => {
	it('request получает result из ответа сервера', async () => {
		server.use(
			api.addEventListener('connection', ({ client }) => {
				client.addEventListener('message', (event) => {
					const data = JSON.parse(String(event.data));
					client.send(JSON.stringify({ type: 'response', id: data.id, result: 'ok' }));
				});
			}),
		);

		const client = new MessageClient(URL, () => {});

		await expect(client.request('time')).resolves.toBe('ok');
		client.close();
	});

	it('параллельные запросы получают свои ответы, даже если сервер ответил в другом порядке', async () => {
		server.use(
			api.addEventListener('connection', ({ client }) => {
				const ids: string[] = [];

				client.addEventListener('message', (event) => {
					const id = getRequestId(event);
					if (id === null) return;
					ids.push(id);

					if (ids.length === 2) {
						const first = ids[0];
						const second = ids[1];
						if (first === undefined || second === undefined) return;

						// Отвечаем в обратном порядке: на второй запрос — первым
						client.send(JSON.stringify({ type: 'response', id: second, result: 'второй' }));
						client.send(JSON.stringify({ type: 'response', id: first, result: 'первый' }));
					}
				});
			}),
		);

		const { client, opened } = createClient();
		await opened;

		const first = client.request('time');
		const second = client.request('time');

		await expect(first).resolves.toBe('первый');
		await expect(second).resolves.toBe('второй');
		client.close();
	});

	it('сообщение, отправленное до open, уходит после подключения', async () => {
		let markReceived: (value: unknown) => void = () => {};
		const received = new Promise<unknown>((resolve) => {
			markReceived = resolve;
		});

		server.use(
			api.addEventListener('connection', ({ client }) => {
				client.addEventListener('message', (event) => {
					markReceived(JSON.parse(String(event.data)));
				});
			}),
		);

		const { client } = createClient();
		// Сокет ещё CONNECTING — сообщение должно попасть в очередь
		client.send({ type: 'chat', text: 'до подключения' });

		await expect(received).resolves.toEqual({ type: 'chat', text: 'до подключения' });
		client.close();
	});

	it('request падает по таймауту, если сервер молчит', async () => {
		server.use(
			api.addEventListener('connection', () => {
				// Сервер принимает соединение и молчит
			}),
		);

		const { client, opened } = createClient();
		await opened;

		vi.useFakeTimers();
		const pending = client.request('time', 1000);
		const rejection = expect(pending).rejects.toThrow('не ответил за 1000мс');

		await vi.advanceTimersByTimeAsync(1000);
		await rejection;

		vi.useRealTimers();
		client.close();
	});

	it('мусор от сервера не ломает клиент и пишется в лог', async () => {
		const logs: string[] = [];

		server.use(
			api.addEventListener('connection', ({ client }) => {
				client.addEventListener('message', (event) => {
					const id = getRequestId(event);
					if (id === null) return;

					client.send('это не JSON');
					client.send(JSON.stringify({ type: 'unknown' }));
					client.send(JSON.stringify({ type: 'order-updated', order: { id: '1' } }));
					client.send(JSON.stringify({ type: 'response', id, result: 'ok' }));
				});
			}),
		);

		const { client, opened } = createClient((line) => logs.push(line));
		await opened;

		await expect(client.request('time')).resolves.toBe('ok');
		expect(logs.some((line) => line.includes('Не JSON'))).toBe(true);
		expect(logs.some((line) => line.includes('Некорректное'))).toBe(true);
		client.close();
	});

	it('при закрытии соединения все ожидающие запросы отклоняются', async () => {
		server.use(
			api.addEventListener('connection', ({ client }) => {
				let received = 0;
				client.addEventListener('message', () => {
					received += 1;
					if (received === 2) client.close();
				});
			}),
		);

		const { client, opened } = createClient();
		await opened;

		const first = client.request('time', 10_000);
		const second = client.request('time', 10_000);

		// Вешаем обработчики сразу на оба промиса, чтобы не было unhandled rejection
		const firstResult = expect(first).rejects.toThrow('Соединение закрыто до ответа на');
		const secondResult = expect(second).rejects.toThrow('Соединение закрыто до ответа на');
		await Promise.all([firstResult, secondResult]);
	});
});
