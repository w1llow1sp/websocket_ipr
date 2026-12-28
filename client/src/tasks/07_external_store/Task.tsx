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

import { useState, useSyncExternalStore, type ReactNode } from 'react';

type Status = 'connecting' | 'open' | 'closed';

export class SocketStore {
	private ws: WebSocket | null = null
	private status: Status = 'closed'
	private messages: readonly string[] = []
	private listeners = new Set<() => void>()
	private url: string; 

	constructor( url: string) { 
		this.url = url;
	}

	private emit(): void {
		for (const listener of this.listeners) listener();
	}

	connect(): void {
		//throw new Error('Задача не выполнена');
		if (this.ws) return; // уже подключены / подключаемся
		this.status = 'connecting';
		this.emit();

		const ws = new WebSocket(this.url);
		this.ws = ws;

		ws.onopen = () => {
			if (this.ws !== ws) return;
			this.status = 'open';
			this.emit();
		};

		ws.onmessage = (event: MessageEvent<string>) => {
			if (this.ws !== ws) return;
			this.messages = [...this.messages, event.data];
			this.emit();
		};

		ws.onclose = () => {
			if (this.ws !== ws) return;
			this.ws = null;
			this.status = 'closed';
			this.emit();
		};
	}

	send(text: string): void {
		const ws = this.ws;
		if (ws && ws.readyState === WebSocket.OPEN) {
			ws.send(JSON.stringify({ type: 'chat', text }));
		}
		//throw new Error('Задача не выполнена');
	}

	subscribe = (listener: () => void): (() => void) => {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
		//throw new Error('Задача не выполнена');
	};

	getStatus = (): Status => {
		return this.status;
		//throw new Error('Задача не выполнена');
	};

	getMessages = (): readonly string[] => {
		//throw new Error('Задача не выполнена');
		return this.messages;
	};
}

function useSocketStatus(): Status {
	//throw new Error('Задача не выполнена');
	return useSyncExternalStore(socketStore.subscribe, socketStore.getStatus);
}

function useSocketMessages(): readonly string[] {
	return useSyncExternalStore(socketStore.subscribe, socketStore.getMessages);
	//throw new Error('Задача не выполнена');
}

// Синглтон на уровне модуля — соединение живёт дольше любого компонента
const socketStore = new SocketStore('/ws');
socketStore.connect();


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
			<SendForm onSend={(text) => socketStore.send(text)} />
			<Messages />
		</div>
	);
}

/**
 * Вопрос:где лучше вызывать connect() и что будет, если getMessages каждый раз возвращает новый массив.
 * 
 * Ответ:
 * connect() лучше звать сразу при создании синглтона (на уровне модуля) —
 * тогда соединение точно одно, и StrictMode не мешает.Можно и в subscribe
 * лениво, но модульный вариант проще.В useEffect тоже можно, но без
 * disconnect в cleanup, иначе StrictMode дёрнет его дважды
 *
 * Если getMessages каждый раз возвращает новый массив, useSyncExternalStore
 * сравнивает снапшоты через Object.is и всегда видит "изменение" → бесконечный
 * ререндер. Поэтому надо возвращать стабильную ссылку this.messages,
 * а новый массив делать только когда реально пришло сообщение.
 */