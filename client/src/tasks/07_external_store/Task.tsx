/**
 *  ИПР (WebSocket в React)
 *
 *  Реализовать класс SocketStore, который держит одно соединение с /ws,
 *  хранит статус и сообщения чата и сообщает подписчикам об изменениях.
 *  Хуки useSocketStatus и useSocketMessages написать на useSyncExternalStore.
 *  Компоненты ниже уже готовы, отправку из SendForm нужно подключить
 *  в ExternalStoreChat.
 *
 *  Ожидания: при StrictMode на сервере одно соединение, Status не
 *  перерисовывается на каждое сообщение (в консоли пишется "render Status").
 *  Поразмышлять, где лучше вызывать connect() и что будет, если
 *  getMessages каждый раз возвращает новый массив.
 */

import { useState, type ReactNode } from 'react';

type Status = 'connecting' | 'open' | 'closed';

export class SocketStore {
	constructor(url: string) {}

	connect(): void {
		throw new Error('Задача не выполнена');
	}

	send(text: string): void {
		throw new Error('Задача не выполнена');
	}

	subscribe = (listener: () => void): (() => void) => {
		throw new Error('Задача не выполнена');
	};

	getStatus = (): Status => {
		throw new Error('Задача не выполнена');
	};

	getMessages = (): readonly string[] => {
		throw new Error('Задача не выполнена');
	};
}

function useSocketStatus(): Status {
	throw new Error('Задача не выполнена');
}

function useSocketMessages(): readonly string[] {
	throw new Error('Задача не выполнена');
}

function Status(): ReactNode {
	const status = useSocketStatus();
	console.log('render Status');
	return <p>Статус: {status}</p>;
}

function Messages(): ReactNode {
	const messages = useSocketMessages();
	return (
		<ul>
			{messages.map((message, index) => (
				<li key={index}>{message}</li>
			))}
		</ul>
	);
}

function SendForm({ onSend }: { onSend: (text: string) => void }): ReactNode {
	const [text, setText] = useState('');
	return (
		<div>
			<input value={text} onChange={(e) => setText(e.target.value)} />
			<button
				onClick={() => {
					onSend(text);
					setText('');
				}}
			>
				Отправить
			</button>
		</div>
	);
}

export function ExternalStoreChat(): ReactNode {
	return (
		<div className="stack">
			<Status />
			<SendForm onSend={() => {}} />
			<Messages />
		</div>
	);
}
