/**
 *  ИПР (WebSocket с react-query, Socket.IO)
 *
 *  Та же таблица заказов, что в задаче 08, но через Socket.IO: после
 *  orders:subscribe сервер присылает order:updated и orders:changed.
 *  Загрузка через useQuery уже готова.
 *
 *  Написать хук useOrdersSocket: подключить клиент из задачи 09 через
 *  connectSocket, подписаться на заказы (и заново после каждого
 *  переподключения, комнаты на сервере после обрыва теряются), обновлять
 *  кэш так же, как в задаче 08, и в cleanup снимать только свои обработчики.
 *
 *  Ожидания: обработчики не дублируются, после кнопки "Сервер: закрыть
 *  транспорт" обновления продолжают приходить, компонент LastUpdate
 *  обновляется и после "Скрыть таблицу".
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import type { Order } from '../../shared/protocol';
import { connectSocket, socket } from '../09_socketio/Task';

const ORDERS_KEY = ['socketio-orders'];

async function fetchOrders(): Promise<Order[]> {
	const response = await fetch('/api/orders');
	if (!response.ok) throw new Error(`GET /api/orders: ${response.status}`);
	return response.json();
}

function useOrdersSocket(): void {
	const queryClient = useQueryClient();

	useEffect(() => {
		const subscribe = (): void => {
			socket.emit('orders:subscribe');
		};

		const onOrderUpdated = (order: Order): void => {
			queryClient.setQueryData<Order[]>(ORDERS_KEY, (old) => {
				if (!old) return old;
				return old.map((item) => (item.id === order.id ? order : item));
			});
		};

		const onOrdersChanged = (): void => {
			void queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
		};

		// На каждое подключение (первое и после переподключения) — заново в комнату
		socket.on('connect', subscribe);
		socket.on('order:updated', onOrderUpdated);
		socket.on('orders:changed', onOrdersChanged);

		// Лог из задачи 09 здесь не показываем — передаём пустую функцию
		connectSocket(() => {});

		// Если сокет уже подключён, события connect в этом эффекте не будет
		if (socket.connected) subscribe();

		return () => {
			// Снимаем только свои обработчики: LastUpdate продолжает слушать order:updated
			socket.off('connect', subscribe);
			socket.off('order:updated', onOrderUpdated);
			socket.off('orders:changed', onOrdersChanged);
		};
	}, [queryClient]);
}

const STATUS_TEXT: Record<Order['status'], string> = {
	new: 'новый',
	in_progress: 'в работе',
	done: 'готов',
};

function OrdersTable(): ReactNode {
	useOrdersSocket();
	const { data: orders = [], isLoading } = useQuery({ queryKey: ORDERS_KEY, queryFn: fetchOrders });

	if (isLoading) return <p>Загрузка...</p>;

	return (
		<table>
			<thead>
				<tr>
					<th>Заказ</th>
					<th>Статус</th>
					<th>Обновлён</th>
				</tr>
			</thead>
			<tbody>
				{orders.map((order) => (
					<tr key={order.id}>
						<td>{order.title}</td>
						<td>{STATUS_TEXT[order.status]}</td>
						<td>{new Date(order.updatedAt).toLocaleTimeString()}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

function LastUpdate(): ReactNode {
	const [last, setLast] = useState<Order | null>(null);

	useEffect(() => {
		const onUpdate = (order: Order) => setLast(order);
		socket.on('order:updated', onUpdate);
		return () => {
			socket.off('order:updated', onUpdate);
		};
	}, []);

	if (!last) return <p>Последнее изменение: ждём событие</p>;
	return (
		<p>
			Последнее изменение: {last.title}, {STATUS_TEXT[last.status]}
		</p>
	);
}

export function SocketIoOrders(): ReactNode {
	const [showTable, setShowTable] = useState(true);

	return (
		<div className="stack">
			<div className="buttons">
				<button onClick={() => setShowTable((value) => !value)}>
					{showTable ? 'Скрыть таблицу' : 'Показать таблицу'}
				</button>
				<button onClick={() => socket.emit('debug:close-transport')}>Сервер: закрыть транспорт</button>
			</div>
			<LastUpdate />
			{showTable && <OrdersTable />}
		</div>
	);
}
