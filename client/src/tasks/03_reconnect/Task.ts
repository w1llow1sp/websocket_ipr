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
import type { ClientMessage } from '../../shared/protocol';

export type SocketStatus = 'connecting' | 'open' | 'reconnecting' | 'closed';

interface Options {
	log: Log;
	onStatus: (status: SocketStatus, attempt: number) => void;
}

export class ReconnectingSocket {
	constructor(url: string, options: Options) {}

	connect(): void {
		throw new Error('Задача не выполнена');
	}

	send(message: ClientMessage): void {
		throw new Error('Задача не выполнена');
	}

	close(): void {
		throw new Error('Задача не выполнена');
	}
}
