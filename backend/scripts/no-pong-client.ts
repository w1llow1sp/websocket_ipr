// Клиент, который не отвечает на ping-фреймы сервера.
// Из браузера так не сделать: на ping отвечает сам браузер, а не JS.
// Запуск: npm run no-pong. Примерно через 20 секунд сервер должен оборвать соединение.
import WebSocket from 'ws';

const ws = new WebSocket('ws://localhost:8080/ws', { autoPong: false });

ws.on('open', () => console.log('подключился, на ping отвечать не буду'));
ws.on('message', (data) => console.log('сообщение:', data.toString()));
ws.on('ping', () => console.log('пришёл ping, pong не отправляю'));
ws.on('close', (code, reason) => console.log('соединение закрыто', code, reason.toString()));
