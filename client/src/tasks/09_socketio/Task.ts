/**
 *  ИПР (кастомные протоколы поверх WS, Socket.IO)
 *
 *  Сервер Socket.IO запускается вместе с backend на порту 8081, Vite
 *  проксирует /socket.io. Типы событий в shared/socketEvents.ts. Клиент
 *  ниже создан с autoConnect: false, нужно дописать функции:
 *  - connectSocket: передать токен из POST /api/token через auth и писать
 *    в log connect, disconnect с причиной и connect_error. Токен живёт
 *    60 секунд, потом сервер присылает session:expired и отключает клиента,
 *    после этого переподключиться с новым токеном;
 *  - sendChat и slowPing: отправить событие и ждать подтверждение не дольше
 *    2 секунд (slow:ping отвечает через 3, поэтому должен упасть);
 *  - runJob: запустить job:start, отдавать прогресс в onProgress и вернуть
 *    результат из job:done, слушая только свой jobId.
 *
 *  Ожидания: без any, обработчики не навешиваются повторно, два задания
 *  одновременно не путают прогресс. Посмотреть в Network, как Socket.IO
 *  подключается, и объяснить, почему после "io server disconnect" клиент
 *  сам не переподключается.
 */

import { io } from 'socket.io-client';
import type { Log } from '../../shared/log';
import type { AppSocket, ChatAckResponse } from '../../shared/socketEvents';

export const socket: AppSocket = io({ autoConnect: false });

export function connectSocket(log: Log): void {
	throw new Error('Задача не выполнена');
}

export function disconnectSocket(): void {
	throw new Error('Задача не выполнена');
}

export function sendChat(text: string): Promise<ChatAckResponse> {
	throw new Error('Задача не выполнена');
}

export function slowPing(): Promise<string> {
	throw new Error('Задача не выполнена');
}

export function runJob(steps: number, fail: boolean, onProgress: (progress: number) => void): Promise<string> {
	throw new Error('Задача не выполнена');
}
