/**
 *  ИПР (WebSocket в React)
 *
 *  Написать хук useChatRoom(roomId, countNew), который в useEffect
 *  подключается к /ws?room=<roomId> (адрес через wsUrl) и собирает
 *  сообщения чата комнаты. Отправка в формате { type: 'chat', text }.
 *  Компонент ChatRoom уже готов.
 *
 *  При смене комнаты старое соединение закрывается и открывается новое.
 *  Если включён флажок "Считать новые", каждое новое сообщение увеличивает
 *  unread, при этом переключение флажка не должно переподключать сокет.
 *  Проверять удобно, открыв страницу в двух вкладках.
 *
 *  Ожидания: при смене комнаты сервер видит код 1000, линтер не ругается
 *  на зависимости и нет eslint-disable. Поразмышлять, почему onmessage
 *  может видеть старое значение countNew.
 */

import { useState, type ReactNode } from 'react';

const ROOMS = ['general', 'frontend', 'random'];

interface ChatRoomState {
	messages: string[];
	unread: number;
	send: (text: string) => void;
	resetUnread: () => void;
}

function useChatRoom(roomId: string, countNew: boolean): ChatRoomState {
	throw new Error('Задача не выполнена');
}

export function ChatRoom(): ReactNode {
	const [roomId, setRoomId] = useState(ROOMS[0]);
	const [countNew, setCountNew] = useState(true);
	const [text, setText] = useState('');
	const { messages, unread, send, resetUnread } = useChatRoom(roomId, countNew);

	return (
		<div className="stack">
			<label>
				Комната{' '}
				<select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
					{ROOMS.map((room) => (
						<option key={room}>{room}</option>
					))}
				</select>
			</label>
			<label>
				<input type="checkbox" checked={countNew} onChange={(e) => setCountNew(e.target.checked)} />
				Считать новые
			</label>
			<p>
				Новых: {unread} <button onClick={resetUnread}>Прочитано</button>
			</p>
			<div>
				<input value={text} onChange={(e) => setText(e.target.value)} />
				<button
					onClick={() => {
						send(text);
						setText('');
					}}
				>
					Отправить
				</button>
			</div>
			<ul>
				{messages.map((message, index) => (
					<li key={index}>{message}</li>
				))}
			</ul>
		</div>
	);
}
