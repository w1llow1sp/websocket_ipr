import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ReconnectingSocket, type SocketStatus } from '../tasks/03_reconnect/Task';
import { EventLog } from '../shared/EventLog';
import { useLog } from '../shared/log';
import type { ClientMessage } from '../shared/protocol';
import { wsUrl } from '../shared/wsUrl';

export const ReconnectPage = () => {
	const socketRef = useRef<ReconnectingSocket | null>(null);
	const [status, setStatus] = useState<SocketStatus>('closed');
	const [attempt, setAttempt] = useState(0);
	const { lines, log, clear } = useLog();

	const connect = () => {
		try {
			if (!socketRef.current) {
				socketRef.current = new ReconnectingSocket(wsUrl('/ws'), {
					log,
					onStatus: (newStatus, newAttempt) => {
						setStatus(newStatus);
						setAttempt(newAttempt);
					},
				});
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

	const send = (message: ClientMessage) => {
		try {
			socketRef.current?.send(message);
		} catch (error) {
			log(String(error));
		}
	};

	return (
		<div>
			<Link to="/">← назад</Link>
			<h1>03. Heartbeat и переподключение</h1>
			<p>
				Статус: <b>{status}</b>, попытка: {attempt}. Для проверки переподключения перезапустите сервер
				(Ctrl+C и npm run dev в backend).
			</p>

			<div className="buttons">
				<button onClick={connect}>Подключиться</button>
				<button onClick={close}>Закрыть</button>
				<button onClick={() => send({ type: 'chat', text: 'привет' })}>chat</button>
			</div>
			<div className="buttons">
				<button onClick={() => send({ type: 'debug', action: 'silence' })}>Сервер: молчать</button>
				<button onClick={() => send({ type: 'debug', action: 'terminate' })}>Сервер: оборвать TCP</button>
				<button onClick={() => send({ type: 'debug', action: 'close', code: 1000 })}>Сервер: 1000</button>
				<button onClick={() => send({ type: 'debug', action: 'close', code: 1008 })}>Сервер: 1008</button>
				<button onClick={() => send({ type: 'debug', action: 'close', code: 1011 })}>Сервер: 1011</button>
			</div>

			<EventLog lines={lines} onClear={clear} />
		</div>
	);
};
