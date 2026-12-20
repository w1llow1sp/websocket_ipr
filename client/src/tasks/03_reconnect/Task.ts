/**
 *  ИПР (реконнект и обработка ошибок в WebSocket)
 *
 *  Написать класс ReconnectingSocket, который сам замечает, что соединение
 *  умерло, и переподключается:
 *  - раз в 5 секунд отправлять { type: 'ping' }, если pong не пришёл за
 *    3 секунды, считать соединение мёртвым (проверяется кнопкой
 *    "Сервер: молчать");
 *  - переподключаться с растущей задержкой (exponential backoff и jitter),
 *    но не дольше 10 секунд между попытками;
 *  - на коды 1000 и 1008 и после ручного close() не переподключаться.
 *
 *  Ожидания: после перезапуска сервера клиент переподключается сам, в логе
 *  видно, что задержки растут, одновременно открыто не больше одного
 *  соединения. По желанию: переподключаться сразу по событию online
 *  и запустить npm run no-pong в backend, чтобы увидеть, как сервер
 *  обрывает клиента, который не отвечает на ping.
 */

import type { Log } from '../../shared/log';
import type { ClientMessage, ServerMessage } from '../../shared/protocol';

export type SocketStatus = 'connecting' | 'open' | 'reconnecting' | 'closed';

interface Options {
	log: Log;
	onStatus: (status: SocketStatus, attempt: number) => void;
}

function getReconnectDelay(
	attempt: number,
	baseDelay = 1000,
	maxDelay = 10000
): number {
	const expDelay = Math.min(maxDelay, baseDelay * 2 ** attempt);
	// Full Jitter: случайное значение от 0 до expDelay
	return Math.floor(Math.random() * expDelay);
}



export class ReconnectingSocket {
	private readonly url: string;
	private readonly options: Options
	private socket: WebSocket | null = null;
	private attempt = 0;
	private manualClose = false;
	private status: SocketStatus = 'closed'
	private reconnectTimer: ReturnType<typeof setTimeout> | null = null
	private pingTimer: ReturnType<typeof setInterval> | null = null
	private PING_DELAY = 5000
	private pongTimer: ReturnType<typeof setTimeout> | null = null
	private PONG_DELAY = 3000

	constructor(url: string, options: Options) {
		this.options = options
		this.url = url

	}

	connect(): void {
		// Ecли есть соединение (соединение или активное) - то не открываем
		if (this.socket !== null && (this.socket?.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) return

		// Иначе -- открываем соединение, пишем сост подключения в логи
		this.socket = new WebSocket(this.url)
		this.status = 'connecting'
		this.manualClose = false
		this.options.onStatus(this.status, this.attempt)

		// Открываем соеднинеие 
		this.socket.addEventListener('open', () => {
			this.status = 'open'
			this.attempt = 0
			this.options.onStatus(this.status, this.attempt)
			this.options.log(`connect readyState=${this.socket?.readyState}, `)
			this.pingTimer = setInterval(() => {
				if (this.socket?.readyState === WebSocket.OPEN) {
					this.options.log('ping')
					this.send({ type: 'ping' })
					this.pongTimer = setTimeout(() => {
						this.options.log('pong timeout')
						this?.socket?.close()
					}, this.PONG_DELAY)
				}
			}, this.PING_DELAY)
		})

		this.socket.addEventListener('message', (event: MessageEvent) => {
			let data: ServerMessage
			try {
				data = JSON.parse(event.data) as ServerMessage
			} catch (error) {
				this.options.log(`failed to parse message: ${String(error)}`)
				return
			}
			if (data.type === 'pong') {
				if (this.pongTimer !== null) {
					clearTimeout(this.pongTimer)
					this.pongTimer = null
				}
			}
			this.options.log(`message: ${event.data}`)
		})

		this.socket.addEventListener('close', (event: CloseEvent) => {
			this.options.log(`close code=${event.code}, close reason=${event.reason}, wasClean=${event.wasClean},close readyState=${this.socket?.readyState}`)
			this.clearHeartbeat()
			// Если сами закрыли -- то передаем статус и 
			if (this.manualClose || event.code === 1000 || event.code === 1008) {
				this.status = 'closed'
				this.attempt = 0
				this.options.onStatus(this.status, this.attempt)
				if (this.reconnectTimer) {
					clearTimeout(this.reconnectTimer);
					this.reconnectTimer = null
				}
			} else {
				// Иначе -- ставим статус, добавляем попытку и заходим в переподключение  
				this.status = 'reconnecting'
				this.attempt++
				this.options.onStatus(this.status, this.attempt)

				const delay = getReconnectDelay(this.attempt)
				this.options.log(`Разрыв соединения серез ${delay} мс, попытка ${this.attempt}`)
				this.reconnectTimer = setTimeout(() => this.connect(), delay)

			}
		})

		this.socket.addEventListener('error', (event: Event) => {
			this.options.log(`error readyState=${this.socket?.readyState} ${String(event)}`)
		})
	}

	send(message: ClientMessage): void {
		//throw new Error('Задача не выполнена');
		if (this.socket?.readyState === WebSocket.OPEN) {
			this.socket?.send(JSON.stringify(message))
		} else {
			this.options.log(`socket not open, message dropped`)
		}
	}

	close(): void {
		this.options.log('manual close requested')
		this.manualClose = true;
		if (this.reconnectTimer !== null) {
			clearTimeout(this.reconnectTimer)
		}
		this.reconnectTimer = null
		this.clearHeartbeat()
		this.socket?.close();
	}

	private clearHeartbeat() {
		if (this.pingTimer) {
			clearInterval(this.pingTimer);
			this.pingTimer = null
		}
		if (this.pongTimer) {
			clearTimeout(this.pongTimer)
			this.pongTimer = null
		}
	}
}

