// /ws проксируется Vite на сервер, см. vite.config.ts
export const wsUrl = (path: string) => `ws://${location.host}${path}`;
