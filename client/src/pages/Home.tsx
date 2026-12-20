import { Link } from 'react-router-dom';

const tasks = [
	{ path: '/tasks/connection', title: '01. Подключение и коды закрытия' },
	{ path: '/tasks/messages', title: '02. Формат сообщений и запросы' },
	{ path: '/tasks/reconnect', title: '03. Heartbeat и переподключение' },
	{ path: '/tasks/auth', title: '04. Аутентификация' },
	{ path: '/tasks/effect-lifecycle', title: '05. Жизненный цикл эффектов' },
	{ path: '/tasks/strict-mode', title: '06. StrictMode' },
	{ path: '/tasks/external-store', title: '07. useSyncExternalStore' },
	{ path: '/tasks/react-query', title: '08. WebSocket и react-query' },
	{ path: '/tasks/socketio', title: '09. Socket.IO' },
	{ path: '/tasks/socketio-react', title: '10. Socket.IO в React' },
];

export const Home = () => (
	<div>
		<h1>WebSocket: задачи</h1>
		<ul>
			{tasks.map((task) => (
				<li key={task.path}>
					<Link to={task.path}>{task.title}</Link>
				</li>
			))}
		</ul>
	</div>
);
