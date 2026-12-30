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

const ACK_TIMEOUT_MS = 2000;

let currentLog: Log | null = null;
let listenersAttached = false;
let connecting = false;
// Сервер прислал session:expired и сейчас сам закроет соединение
let reconnectAfterExpired = false;

type PendingJob = {
	onProgress: (progress: number) => void;
	resolve: (result: string) => void;
	reject: (error: Error) => void;
};

const pendingJobs = new Map<string, PendingJob>();

function writeLog(line: string): void {
	currentLog?.(line);
}

async function fetchToken(): Promise<string> {
	const response = await fetch('/api/token', { method: 'POST' });
	if (!response.ok) {
		throw new Error(`POST /api/token вернул ${response.status}`);
	}

	// Без any: проверяем форму ответа руками
	const data: unknown = await response.json();
	if (
		typeof data !== 'object' ||
		data === null ||
		!('token' in data) ||
		typeof data.token !== 'string'
	) {
		throw new Error('POST /api/token: в ответе нет строки token');
	}
	return data.token;
}

async function connectWithNewToken(): Promise<void> {
	if (connecting) return;
	connecting = true;

	try {
		const token = await fetchToken();
		socket.auth = { token };
		socket.connect();
	} catch (error) {
		writeLog(`token: ${error instanceof Error ? error.message : String(error)}`);
	} finally {
		connecting = false;
	}
}

function attachListeners(): void {
	// Повторный connectSocket не навешивает обработчики второй раз
	if (listenersAttached) return;
	listenersAttached = true;

	socket.on('connect', () => {
		writeLog(`connect: ${socket.id ?? 'без id'}`);
	});

	socket.on('disconnect', (reason) => {
		writeLog(`disconnect: ${reason}`);

		// Не оставляем runJob висеть, если соединение пропало
		for (const [jobId, job] of pendingJobs) {
			pendingJobs.delete(jobId);
			job.reject(new Error(`job ${jobId}: соединение закрыто (${reason})`));
		}

		// "io server disconnect" сам не переподключится — делаем это вручную
		if (reconnectAfterExpired) {
			reconnectAfterExpired = false;
			void connectWithNewToken();
		}
	});

	socket.on('connect_error', (error) => {
		writeLog(`connect_error: ${error.message}`);
	});

	socket.on('session:expired', () => {
		writeLog('session:expired');
		// Новый токен берём не здесь, а после disconnect — чтобы не гоняться с сервером
		reconnectAfterExpired = true;
	});

	socket.on('job:progress', ({ jobId, progress }) => {
		pendingJobs.get(jobId)?.onProgress(progress);
	});

	socket.on('job:done', (data) => {
		const job = pendingJobs.get(data.jobId);
		if (!job) return; // чужое или уже завершённое задание
		pendingJobs.delete(data.jobId);

		if ('error' in data) {
			job.reject(new Error(data.error));
		} else {
			job.resolve(data.result);
		}
	});
}

export function connectSocket(log: Log): void {
	currentLog = log;
	attachListeners();

	// Уже подключены или Socket.IO сам открывает/переподключает соединение
	if (socket.connected || socket.active) return;

	void connectWithNewToken();
}

export function disconnectSocket(): void {
	// Ручное отключение не должно запускать переподключение после session:expired
	reconnectAfterExpired = false;
	socket.disconnect();
}

export function sendChat(text: string): Promise<ChatAckResponse> {
	return new Promise((resolve, reject) => {
		if (!socket.connected) {
			reject(new Error('chat:send: нет соединения'));
			return;
		}

		socket.timeout(ACK_TIMEOUT_MS).emit('chat:send', text, (error, response) => {
			if (error) {
				reject(new Error(`chat:send: нет ответа за ${ACK_TIMEOUT_MS} мс`));
				return;
			}
			resolve(response);
		});
	});
}

export function slowPing(): Promise<string> {
	return new Promise((resolve, reject) => {
		if (!socket.connected) {
			reject(new Error('slow:ping: нет соединения'));
			return;
		}

		socket.timeout(ACK_TIMEOUT_MS).emit('slow:ping', (error, response) => {
			if (error) {
				reject(new Error(`slow:ping: нет ответа за ${ACK_TIMEOUT_MS} мс`));
				return;
			}
			resolve(response);
		});
	});
}

export function runJob(
	steps: number,
	fail: boolean,
	onProgress: (progress: number) => void,
): Promise<string> {
	return new Promise((resolve, reject) => {
		if (!socket.connected) {
			reject(new Error('job:start: нет соединения'));
			return;
		}

		socket.emit('job:start', { steps, fail }, (response) => {
			// jobId приходит только в ack — привязываем задание к нему в Map
			pendingJobs.set(response.jobId, { onProgress, resolve, reject });
		});
	});
}