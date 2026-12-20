import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Orders } from '../tasks/08_react_query/Task';

const queryClient = new QueryClient();

export const ReactQueryPage = () => (
	<QueryClientProvider client={queryClient}>
		<div>
			<Link to="/">← назад</Link>
			<h1>08. WebSocket и react-query</h1>
			<p>
				Статусы заказов меняются раз в 3 секунды, новый заказ появляется раз в 15 секунд. Страницу
				перезагружать не нужно.
			</p>
			<Orders />
		</div>
	</QueryClientProvider>
);
