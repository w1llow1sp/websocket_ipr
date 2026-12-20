import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthSocket, type AuthStatus } from '../tasks/04_auth/Task';
import { EventLog } from '../shared/EventLog';
import { useLog } from '../shared/log';
import { wsUrl } from '../shared/wsUrl';

export const AuthPage = () => {
	const socketRef = useRef<AuthSocket | null>(null);
	const [status, setStatus] = useState<AuthStatus>('closed');
	const { lines, log, clear } = useLog();

	const connectWithoutTicket = () => {
		const ws = new WebSocket(wsUrl('/ws-auth'));
		ws.onopen = () => log('без тикета: open');
		ws.onerror = () => log('без тикета: error');
		ws.onclose = (event) => log(`без тикета: close, code ${event.code}, wasClean ${event.wasClean}`);
	};

	const connect = () => {
		try {
			if (!socketRef.current) {
				socketRef.current = new AuthSocket(log, setStatus);
			}
			socketRef.current.connect();
		} catch (error) {
			log(String(error));
		}
	};

	const close = () => {
		try {
			socketRef.current?.close();
		} catch (error) {
			log(String(error));
		}
	};

	return (
		<div>
			<Link to="/">← назад</Link>
			<h1>04. Аутентификация</h1>
			<p>
				Статус: <b>{status}</b>. Сессия на сервере длится 30 секунд, потом приходит 4001.
			</p>

			<div className="buttons">
				<button onClick={connectWithoutTicket}>Подключиться без тикета</button>
				<button onClick={connect}>Подключиться</button>
				<button onClick={close}>Закрыть</button>
			</div>

			<EventLog lines={lines} onClear={clear} />
		</div>
	);
};
