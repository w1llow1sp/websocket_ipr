import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { openConnection } from '../tasks/01_connection/Task';
import { EventLog } from '../shared/EventLog';
import { useLog } from '../shared/log';
import type { ClientMessage } from '../shared/protocol';
import { wsUrl } from '../shared/wsUrl';

export const ConnectionPage = () => {
	const socketRef = useRef<WebSocket | null>(null);
	const { lines, log, clear } = useLog();

	const connect = (protocols: string[]) => {
		try {
			socketRef.current = openConnection(wsUrl('/ws'), protocols, log);
		} catch (error) {
			log(String(error));
		}
	};

	const close = (code?: number, reason?: string) => {
		try {
			socketRef.current?.close(code, reason);
		} catch (error) {
			log(String(error));
		}
	};

	const debug = (message: ClientMessage) => {
		socketRef.current?.send(JSON.stringify(message));
	};

	return (
		<div>
			<Link to="/">← назад</Link>
			<h1>01. Подключение и коды закрытия</h1>
			<p>
				Каждое событие сокета должно появиться в логе. Кнопки "Сервер: ..." просят сервер закрыть
				соединение сам.
			</p>

			<div className="buttons">
				<button onClick={() => connect([])}>Подключиться</button>
				<button onClick={() => connect(['app.v1'])}>Подключиться с app.v1</button>
				<button onClick={() => connect(['unknown.v1'])}>Подключиться с unknown.v1</button>
			</div>
			<div className="buttons">
				<button onClick={() => close()}>close()</button>
				<button onClick={() => close(4000, 'bye')}>close(4000, 'bye')</button>
				<button onClick={() => close(1001)}>close(1001)</button>
			</div>
			<div className="buttons">
				<button onClick={() => debug({ type: 'debug', action: 'close', code: 1000 })}>Сервер: 1000</button>
				<button onClick={() => debug({ type: 'debug', action: 'close', code: 1008, reason: 'policy' })}>
					Сервер: 1008
				</button>
				<button onClick={() => debug({ type: 'debug', action: 'close', code: 1011, reason: 'oops' })}>
					Сервер: 1011
				</button>
				<button onClick={() => debug({ type: 'debug', action: 'close', code: 4000, reason: 'custom' })}>
					Сервер: 4000
				</button>
				<button onClick={() => debug({ type: 'debug', action: 'terminate' })}>Сервер: оборвать TCP</button>
				<button onClick={() => debug({ type: 'debug', action: 'binary' })}>Сервер: бинарное сообщение</button>
			</div>

			<EventLog lines={lines} onClear={clear} />
		</div>
	);
};
