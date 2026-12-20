import { Link } from 'react-router-dom';
import { connectSocket, disconnectSocket, runJob, sendChat, slowPing, socket } from '../tasks/09_socketio/Task';
import { EventLog } from '../shared/EventLog';
import { useLog } from '../shared/log';

export const SocketIoPage = () => {
	const { lines, log, clear } = useLog();

	const connect = () => {
		try {
			connectSocket(log);
		} catch (error) {
			log(String(error));
		}
	};

	const disconnect = () => {
		try {
			disconnectSocket();
		} catch (error) {
			log(String(error));
		}
	};

	const chat = async (text: string) => {
		try {
			const response = await sendChat(text);
			log(`chat:send: ${JSON.stringify(response)}`);
		} catch (error) {
			log(`chat:send: ${error}`);
		}
	};

	const ping = async () => {
		try {
			log(`slow:ping: ${await slowPing()}`);
		} catch (error) {
			log(`slow:ping: ${error}`);
		}
	};

	const job = async (name: string, fail: boolean) => {
		try {
			const result = await runJob(6, fail, (progress) => log(`${name}: ${progress}%`));
			log(`${name}: ${result}`);
		} catch (error) {
			log(`${name}: ${error}`);
		}
	};

	return (
		<div>
			<Link to="/">← назад</Link>
			<h1>09. Socket.IO</h1>
			<p>
				Сессия длится 60 секунд, потом сервер присылает session:expired и отключает клиента. Socket.IO
				работает на порту 8081, Vite проксирует его на /socket.io.
			</p>

			<div className="buttons">
				<button onClick={connect}>Подключиться</button>
				<button onClick={disconnect}>Отключиться</button>
			</div>
			<div className="buttons">
				<button onClick={() => chat('привет')}>chat:send</button>
				<button onClick={() => chat('')}>chat:send пустой</button>
				<button onClick={ping}>slow:ping</button>
				<button onClick={() => job('job', false)}>job</button>
				<button onClick={() => job('job с ошибкой', true)}>job с ошибкой</button>
				<button
					onClick={() => {
						job('job 1', false);
						job('job 2', true);
					}}
				>
					два job сразу
				</button>
			</div>
			<div className="buttons">
				<button onClick={() => socket.emit('debug:close-transport')}>Сервер: закрыть транспорт</button>
				<button onClick={() => socket.emit('debug:disconnect')}>Сервер: отключить клиента</button>
			</div>

			<EventLog lines={lines} onClear={clear} />
		</div>
	);
};
