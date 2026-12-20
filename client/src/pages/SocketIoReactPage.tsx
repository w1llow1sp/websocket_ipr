import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { SocketIoOrders } from '../tasks/10_socketio_react/Task';

const queryClient = new QueryClient();

export const SocketIoReactPage = () => (
	<QueryClientProvider client={queryClient}>
		<div>
			<Link to="/">← назад</Link>
			<h1>10. Socket.IO в React</h1>
			<p>
				Статусы заказов меняются раз в 3 секунды, новый заказ появляется раз в 15 секунд. Клиент
				Socket.IO берётся из задачи 09.
			</p>
			<SocketIoOrders />
		</div>
	</QueryClientProvider>
);
