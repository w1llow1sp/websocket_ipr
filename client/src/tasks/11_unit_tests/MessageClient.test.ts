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

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ws } from 'msw';
import { setupServer } from 'msw/node';
import { MessageClient } from '../02_messages/Task';

const URL = 'ws://localhost/ws';
const api = ws.link(URL);
const server = setupServer();

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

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
	});
});
