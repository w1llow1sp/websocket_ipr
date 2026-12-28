/**
 *  ИПР (WebSocket в React)
 *
 *  Ниже хук useChat из старого кода. Он работает, но приложение обёрнуто
 *  в StrictMode. Открыть страницу и посмотреть Network -> WS, консоль и лог
 *  сервера: сколько было подключений, какие закрылись и почему в консоли
 *  "WebSocket is closed before the connection is established".
 *
 *  Потом разобраться, на что в этом файле ругается npm run lint, и
 *  переписать хук.
 *
 *  Ожидания: StrictMode не отключать, линтер проходит, в итоге открыто одно
 *  соединение и в консоли нет ошибок. В комментарии описать, что было видно
 *  до исправления.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { wsUrl } from '../../shared/wsUrl';

function useChat() {
	const [messages, setMessages] = useState<string[]>([]);
	//const [ws, setWs] = useState<WebSocket | null>(null);
	const wsRef = useRef<WebSocket | null>(null)

	useEffect(() => {
		const websocket = new WebSocket(wsUrl('/ws'));
		wsRef.current = websocket;

		websocket.onopen = () => console.log('Connected to WebSocket server');
		websocket.onmessage = (event: MessageEvent<string>) => {
			setMessages((prevMessages) => [...prevMessages, event.data]);
		};
		websocket.onclose = () => console.log('Disconnected from WebSocket server');

		return () => {
			wsRef.current = null
			if(websocket.readyState === WebSocket.CONNECTING) {
				websocket.addEventListener('open', () => websocket.close(1000), {once: true})
			} else {
				websocket.close(1000)
			}
		};
	}, []);

	const sendMessage = (text: string) => {
		const ws = wsRef.current
		if (ws && ws.readyState === WebSocket.OPEN) {
			ws.send(JSON.stringify({ type: 'chat', text }));
		}
	};

	return { messages, sendMessage };
}

export function Chat(): ReactNode {
	const { messages, sendMessage } = useChat();
	const [input, setInput] = useState('');

	return (
		<div className="stack">
			<div>
				<input value={input} onChange={(e) => setInput(e.target.value)} />
				<button
					onClick={() => {
						sendMessage(input);
						setInput('');
					}}
				>
					Отправить
				</button>
			</div>
			<ul>
				{messages.map((item, index) => (
					<li key={index}>{item}</li>
				))}
			</ul>
		</div>
	);
}

/**
 * Ответы на вопросы в практике:
 * 
 * 1. На что орал линт: на react-hooks/set-state-in-effect или же каскадные рендеры
 * 
 * 2. Что было в консоле: 
 * WebSocket connection to 'ws://localhost:3000/ws' failed: WebSocket is closed before the connection is established
 * Disconnected from WebSocket server
 * Connected to WebSocket server
 * 
 * После исправления:
 * Connected to WebSocket server
 * Disconnected from WebSocket server
 * Connected to WebSocket server
 * 
 */