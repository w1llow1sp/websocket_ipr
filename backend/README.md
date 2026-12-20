# Сервер

```bash
npm run dev       # запуск с перезапуском при изменениях
npm run no-pong   # клиент, который не отвечает на ping (задача 03)
```

Порт 8080, Socket.IO работает на отдельном порту 8081. Все подключения, закрытия и debug-команды пишутся в лог.

## Адреса

- `/ws` - основной WebSocket
- `/ws?room=<id>` - то же самое, но сообщения чата уходят всем в комнате
- `/ws-auth?ticket=<тикет>` - WebSocket только с тикетом и только с Origin `http://localhost:3000`. Без тикета отвечает 401, с чужим Origin 403. Через 30 секунд закрывает соединение с кодом 4001
- `POST /api/ticket` - выдаёт `{ ticket }`, тикет живёт 30 секунд и сгорает после первой попытки подключения
- `GET /api/orders` - список заказов

Сервер понимает подпротокол `app.v1` и сжатие `permessage-deflate`. Раз в 10 секунд он шлёт ping-фрейм и обрывает соединение, если pong не пришёл до следующего ping.

## Сообщения

Все сообщения в JSON, типы есть в `client/src/shared/protocol.ts`.

От клиента:

```
{ type: 'chat', text }                      ответ: chat с "echo: text", в комнате рассылка всем
{ type: 'request', id, method }             method: time - сразу, slow - через 3 секунды, never - без ответа
{ type: 'ping' }                            ответ: { type: 'pong' }
{ type: 'subscribe', topic: 'orders' }      события по заказам (задача 08)
```

От сервера:

```
{ type: 'welcome', connectionId }           сразу после подключения
{ type: 'response', id, result }            или { type: 'response', id, error }
{ type: 'error', message }                  не JSON, нет type или неизвестный type
{ type: 'order-updated', order }            раз в 3 секунды, у заказа сменился статус
{ type: 'orders-changed' }                  раз в 15 секунд, появился новый заказ, данных нет
```

Debug-команды, чтобы воспроизводить разные ситуации:

```
{ type: 'debug', action: 'close', code, reason }    закрыть соединение с этим кодом
{ type: 'debug', action: 'terminate' }              оборвать TCP без close-фрейма
{ type: 'debug', action: 'silence' }                перестать отвечать, соединение не закрывать
{ type: 'debug', action: 'binary' }                 прислать бинарный фрейм на 16 байт
{ type: 'debug', action: 'garbage' }                прислать не-JSON и сообщение с неизвестным type
```

## Socket.IO

Отдельный сервер на порту 8081, путь по умолчанию `/socket.io`. Типы событий в `client/src/shared/socketEvents.ts`.

Подключение только с токеном: `POST /api/token` возвращает `{ token, expiresIn }`, токен передаётся в `auth: { token }`. Без токена клиент получает `connect_error` с текстом `unauthorized`. Через 60 секунд сервер присылает `session:expired` и отключает клиента.

От клиента:

```
chat:send (text, ack)                ack: { ok: true, id } или { ok: false, error }, сообщение уходит всем
job:start ({ steps, fail? }, ack)    ack: { jobId }, потом job:progress каждые 0.5 с и job:done
slow:ping (ack)                      ack через 3 секунды
orders:subscribe                     события по заказам, подписка живёт до разрыва соединения
debug:close-transport                закрыть транспорт, клиент переподключится сам
debug:disconnect                     отключить клиента со стороны сервера
```

От сервера:

```
welcome { id }
chat:message { id, from, text }
job:progress { jobId, progress }
job:done { jobId, result } или { jobId, error }
session:expired
order:updated (order)
orders:changed
```
