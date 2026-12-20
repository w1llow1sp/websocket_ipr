import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { MessageClient } from '../tasks/02_messages/Task';
import { EventLog } from '../shared/EventLog';
import { useLog } from '../shared/log';
import type { ClientMessage, RequestMethod } from '../shared/protocol';
import { wsUrl } from '../shared/wsUrl';

export const MessagesPage = () => {
	const clientRef = useRef<MessageClient | null>(null);
	const { lines, log, clear } = useLog();

	const connect = () => {
		clientRef.current?.close();
		clientRef.current = new MessageClient(wsUrl('/ws'), log);
	};

	const send = (message: ClientMessage) => {
		try {
			clientRef.current?.send(message);
		} catch (error) {
			log(String(error));
		}
	};

	const request = async (method: RequestMethod) => {
		const start = Date.now();
		try {
			const result = await clientRef.current?.request(method, 4000);
			log(`${method}: ответ через ${Date.now() - start} мс: ${JSON.stringify(result)}`);
		} catch (error) {
			log(`${method}: ошибка через ${Date.now() - start} мс: ${error}`);
		}
	};

	const sendLarge = () => {
		const client = clientRef.current;
		if (!client) return;

		send({ type: 'chat', text: 'x'.repeat(5_000_000) });
		log(`bufferedAmount сразу после send: ${client.bufferedAmount}`);

		const timer = setInterval(() => {
			log(`bufferedAmount: ${client.bufferedAmount}`);
			if (client.bufferedAmount === 0) clearInterval(timer);
		}, 20);
	};

	return (
		<div>
			<Link to="/">← назад</Link>
			<h1>02. Формат сообщений и запросы</h1>
			<p>
				time отвечает сразу, slow через 3 секунды, never не отвечает никогда. Таймаут запросов на
				странице 4 секунды.
			</p>

			<div className="buttons">
				<button onClick={connect}>Подключиться</button>
				<button
					onClick={() => {
						connect();
						send({ type: 'chat', text: 'отправлено до open' });
					}}
				>
					Подключиться и сразу отправить
				</button>
				<button onClick={() => clientRef.current?.close()}>Закрыть</button>
			</div>
			<div className="buttons">
				<button onClick={() => request('time')}>request time</button>
				<button onClick={() => request('slow')}>request slow</button>
				<button onClick={() => request('never')}>request never</button>
				<button
					onClick={() => {
						request('slow');
						request('time');
						request('never');
					}}
				>
					slow + time + never сразу
				</button>
			</div>
			<div className="buttons">
				<button onClick={() => send({ type: 'chat', text: 'привет' })}>chat</button>
				<button onClick={() => send({ type: 'debug', action: 'garbage' })}>Сервер: мусор</button>
				<button onClick={() => send({ type: 'debug', action: 'binary' })}>Сервер: бинарное сообщение</button>
				<button onClick={sendLarge}>Отправить 5 МБ</button>
			</div>

			<EventLog lines={lines} onClear={clear} />
		</div>
	);
};
