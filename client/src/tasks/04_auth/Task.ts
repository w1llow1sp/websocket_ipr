/**
 *  ИПР (реконнект и обработка ошибок в WebSocket)
 *
 *  /ws-auth пускает только с одноразовым тикетом: POST /api/ticket отдаёт
 *  { ticket }, после этого можно подключиться к /ws-auth?ticket=...
 *  Через 30 секунд сервер закрывает соединение с кодом 4001, как будто
 *  истекла сессия.
 *
 *  Написать fetchTicket и класс AuthSocket, который берёт новый тикет перед
 *  каждым подключением и на 4001 сразу переподключается. Класс из задачи 03
 *  можно взять за основу.
 *
 *  Перед этим нажать "Подключиться без тикета" и сравнить, что видно в логе
 *  и что видно в Network. Ещё попробовать подключиться с другого origin:
 *  открыть http://localhost:8080/api/orders и из консоли получить тикет
 *  и создать new WebSocket('ws://localhost:8080/ws-auth?ticket=...').
 *
 *  Ожидания: тикет не используется повторно, 4001 не выглядит для
 *  пользователя как ошибка. В комментарии объяснить, почему JS не видит
 *  ответ 401 и какой способ авторизации из статьи в ИПР подошёл бы нам.
 */

import type { Log } from '../../shared/log';

export type AuthStatus = 'connecting' | 'open' | 'closed';

export async function fetchTicket(): Promise<string> {
	throw new Error('Задача не выполнена');
}

export class AuthSocket {
	constructor(log: Log, onStatus: (status: AuthStatus) => void) {}

	connect(): void {
		throw new Error('Задача не выполнена');
	}

	close(): void {
		throw new Error('Задача не выполнена');
	}
}
