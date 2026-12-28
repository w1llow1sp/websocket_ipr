/**
 *  ИПР (WebSocket с react-query)
 *
 *  Список заказов грузится через fetchOrders, она уже готова. Если отправить
 *  на /ws { type: 'subscribe', topic: 'orders' }, сервер присылает
 *  order-updated с изменённым заказом и orders-changed без данных, когда
 *  появился новый заказ.
 *
 *  Написать useOrders на useQuery и useOrdersLiveUpdates, который держит
 *  соединение и обновляет кэш: order-updated через setQueryData,
 *  orders-changed через invalidateQueries.
 *
 *  Ожидания: заказы берутся только из кэша react-query, статусы меняются
 *  без перезагрузки страницы, на order-updated нет лишнего запроса
 *  /api/orders. По желанию: после переподключения подписываться заново
 *  и обновлять список.
 */

import { useEffect, type ReactNode } from 'react';
import type { Order, ServerMessage } from '../../shared/protocol';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { wsUrl } from '../../shared/wsUrl';

export async function fetchOrders(): Promise<Order[]> {
	const response = await fetch('/api/orders');
	if (!response.ok) throw new Error(`GET /api/orders: ${response.status}`);
	return response.json();
}

function useOrders(): { orders: Order[]; isLoading: boolean } {
	const { isLoading, data } = useQuery({
		queryKey: ['orders', 'list'],
		queryFn: fetchOrders,
	});

	return {
		isLoading,
		orders: data ?? [],
	};
	//throw new Error('Задача не выполнена');
}

function useOrdersLiveUpdates(): void {
	const queryClient = useQueryClient()
	useEffect(() => {
		const ws = new WebSocket(wsUrl('/ws'))

		ws.onopen = () => {
			ws.send(JSON.stringify({ type: 'subscribe', topic: 'orders' }))
		}

		ws.onmessage = (event) => {
			const data = JSON.parse(event.data) as ServerMessage;

			if (data.type === 'order-updated') {
				queryClient.setQueryData<Order[]>(['orders', 'list'], (old) => {
					if (!old) return old;
					return old.map((o) => (o.id === data.order.id ? data.order : o));
				});
			} else if (data.type === 'orders-changed') {
				queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
			}
		};

		return () => {
			ws.close()
		}
	}, [queryClient])
	//throw new Error('Задача не выполнена');
}

const STATUS_TEXT: Record<Order['status'], string> = {
	new: 'новый',
	in_progress: 'в работе',
	done: 'готов',
};

export function Orders(): ReactNode {
	useOrdersLiveUpdates();
	const { orders, isLoading } = useOrders();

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
