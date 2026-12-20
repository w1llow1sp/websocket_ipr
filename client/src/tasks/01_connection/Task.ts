/**
 *  ИПР (подключение WebSocket и обработка основных событий)
 *
 *  Написать функцию openConnection, которая открывает соединение по url
 *  с протоколами protocols (их передаёт страница) и возвращает созданный
 *  сокет. Все события сокета (open, message, error, close) выводить через
 *  log вместе с readyState, для close ещё code, reason и wasClean. Для
 *  бинарных сообщений достаточно вывести размер.
 *
 *  На странице задачи есть кнопки, которые закрывают соединение разными
 *  способами. Пройтись по ним и записать в комментарии в конце файла, какой
 *  код пришёл на клиенте и какой на сервере (лог в терминале backend).
 *  Заодно открыть DevTools -> Network -> WS и посмотреть заголовки handshake.
 *
 *  Ожидания: заполнена таблица кодов, понятно, почему close(1001) бросает
 *  ошибку, что значит 1006 и что будет при подключении с протоколом,
 *  который сервер не знает.
 */

import type { Log } from '../../shared/log';

export function openConnection(url: string, protocols: string[], log: Log): WebSocket {
	//throw new Error('Задача не выполнена');
	const socket = protocols.length > 0
		? new WebSocket(url, protocols)
		: new WebSocket(url)

	//Открыть соединение 
	socket.addEventListener('open', () => {
		log(`open readyState=${socket.readyState}`);
	});

	//Закрыть соединение 
	socket.addEventListener('close', (event: CloseEvent) => {
		log(`close code=${event.code}, close reason=${event.reason}, wasClean=${event.wasClean},close readyState=${socket.readyState}`,)
	})

	socket.addEventListener('error', (event: Event) => {
		log(`error readyState=${socket.readyState} ${String(event)}`)
	})

	socket.addEventListener('message', (event: MessageEvent) => {
		if (typeof event.data === 'string') {
			log(`message readyState=${socket.readyState} text="${event.data}"`);
		} else if (event.data instanceof Blob) {
			log(`message readyState=${socket.readyState} binary Blob size=${event.data.size}`);
		} else if (event.data instanceof ArrayBuffer) {
			log(`message readyState=${socket.readyState} binary ArrayBuffer size=${event.data.byteLength}`);
		} else {
			log(`message readyState=${socket.readyState} unknown=${String(event.data)}`);
		}
	});

	return socket;
}


// сценарий | код на клиенте | код на сервере

// Подключится |  --- | --- |
// Подключиться с app.v1 | --- | --- |
// Подключиться с unknown.v1 | 1106 (wasClean=false, был open до close) | 1006 () |
// close| 1105 | 1005 |
// close(4000, 'bye') | 4000 | 4000 |
// close(1001)| InvalidAccessError | --- | 
// Сервер: 1000| 1000 | 1000 |
// Сервер: 1008 | 1008 | 1008 | // нажать app.v1
// Сервер: 1011 | 1011 | 1011 |
// Сервер: 4000 | 4000 | 4000 |
// Сервер: оборвать TCP | 1006 | 1006 |
// Сервер: бинарное сообщение | --- | --- |


/** Комментарии 
 * 1. close(1001) -- бросает ошибку потому что бесокет имеет отправлять только 1000 и 3000-4999 из ошибки 
 * 2.Что значит 1006 -- зарезервирован, никогда не отправится явно
 * 3.Что будет при подключении с протоколом,
 *  который сервер не знает (unknown.v1):  сервер принимает upgrade => клиент не получает согласованый протокол, соединение рвется без закрывающего фрейма => 1006 (wasClean=false)
 */
