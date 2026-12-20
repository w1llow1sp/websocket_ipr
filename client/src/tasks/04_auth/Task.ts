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
import type { ServerMessage } from '../../shared/protocol';
import { wsUrl } from '../../shared/wsUrl';

export type AuthStatus = 'connecting' | 'open' | 'closed';

export async function fetchTicket(): Promise<string> {
	//throw new Error('Задача не выполнена');
	const response = await fetch('/api/ticket', {
		method: 'POST',
	})

	if (!response.ok) {
		throw new Error(`Ошибка получения тикета: ${response.status}`)
	}

	const data = await response.json()
	console.log('data from request', data )
	return data.ticket

}

export class AuthSocket {
	private readonly log: Log
	private readonly onStatus: (status: AuthStatus) => void
	private readonly url: string = wsUrl('/ws-auth')
	private ws: WebSocket | null = null
	private attempt = 0;
	private status: AuthStatus = 'closed'
	private manualClose = false;
	private connecting = false // Флга соединения 


	constructor(log: Log, onStatus: (status: AuthStatus) => void) {
		this.log = log
		this.onStatus = onStatus

	}

	async connect(): Promise<void> {
		// Ecли есть соединение (соединение или активное) - то не открываем
		if (this.connecting) return
		if (this.ws !== null && (this.ws?.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return

		// Иначе -- открываем соединение, пишем сост подключения в логи
		try {
			this.connecting = true
			const ticket = await fetchTicket()
			// Уходим если сами закрыли 
			if (this.manualClose) return

			this.ws = new WebSocket(`${this.url}?ticket=${ticket}`)
			this.status = 'connecting'
			this.manualClose = false
			this.onStatus(this.status)
			this.log(`${this.status},${this.attempt}`)

			// Открываем соеднинеие 
			this.ws.addEventListener('open', () => {
				this.status = 'open'
				this.attempt = 0
				this.onStatus(this.status)
				this.log(`connect readyState=${this.ws?.readyState}, `)
			})

			this.ws.addEventListener('message', (event: MessageEvent) => {
				let data: ServerMessage
				try {
					data = JSON.parse(event.data) as ServerMessage
				} catch (error) {
					this.log(`failed to parse message: ${String(error)}`)
					return
				}
				this.log(`message: ${event.data}`)
			})

			this.ws.addEventListener('close', (event: CloseEvent) => {
				this.log(`close code=${event.code}, close reason=${event.reason}, wasClean=${event.wasClean},close readyState=${this.ws?.readyState}`)
				// Если сами закрыли -- то передаем статус и 
				if (this.manualClose || event.code === 1000 || event.code === 1008) {
					this.status = 'closed'
					this.attempt = 0
					this.onStatus(this.status)
				} else if (event.code === 4001) {
					this.status = 'connecting'
					this.log('Переподключение')
					void this.connect()
				}
			})

			this.ws.addEventListener('error', (event: Event) => {
				this.log(`error readyState=${this.ws?.readyState} ${String(event)}`)
			})
		}
		catch (error) {
			this.log(`connect failed: ${String(error)}`)
			this.status = 'closed'
			this.onStatus(this.status)
		}
		finally {
			this.connecting = false
		}


	}

	close(): void {
		this.log('manual close requested')
		this.manualClose = true
		this.ws?.close();
	}
}

/**
 * Комментарий к задаче:
 * 
 * 1. почему JS не видит ответ 401
 * 
 * Ответ: Если браузхер устанавливает сокет-соединение, то от делает HTTP Upgrade запрос. Если сервер отвечает 401 кодом (или 403), бразуер не отдает этот ответ в JS. Апи вебсокета не доет доступ к статусу хэдшейк ответа --> в ошибке увидим эвент без кода , а в onclose 1006 код 
 * 
 * Если в кратце, то потому что 401 приходит на WebSocket handshake, а не на fetch
 * 
 * 2. Какой способ авторизации из статьи в ИПР подошёл бы нам.
 * 
 * Подошел бы способ с одноразовым тикетом в квери-параметре. Потому что бразуерный JS не может передать кастомный заголовое в handshake и не видит статус handshake - ответа.
 * 
 */