import { createBrowserRouter } from 'react-router-dom';
import { Home } from './pages/Home';
import { RouteError } from './pages/RouteError';
import { ConnectionPage } from './pages/ConnectionPage';
import { MessagesPage } from './pages/MessagesPage';
import { ReconnectPage } from './pages/ReconnectPage';
import { AuthPage } from './pages/AuthPage';
import { EffectLifecyclePage } from './pages/EffectLifecyclePage';
import { StrictModePage } from './pages/StrictModePage';
import { ExternalStorePage } from './pages/ExternalStorePage';
import { ReactQueryPage } from './pages/ReactQueryPage';
import { SocketIoPage } from './pages/SocketIoPage';
import { SocketIoReactPage } from './pages/SocketIoReactPage';

export const router = createBrowserRouter([
	{ path: '/', element: <Home /> },
	{ path: '/tasks/connection', element: <ConnectionPage />, errorElement: <RouteError /> },
	{ path: '/tasks/messages', element: <MessagesPage />, errorElement: <RouteError /> },
	{ path: '/tasks/reconnect', element: <ReconnectPage />, errorElement: <RouteError /> },
	{ path: '/tasks/auth', element: <AuthPage />, errorElement: <RouteError /> },
	{ path: '/tasks/effect-lifecycle', element: <EffectLifecyclePage />, errorElement: <RouteError /> },
	{ path: '/tasks/strict-mode', element: <StrictModePage />, errorElement: <RouteError /> },
	{ path: '/tasks/external-store', element: <ExternalStorePage />, errorElement: <RouteError /> },
	{ path: '/tasks/react-query', element: <ReactQueryPage />, errorElement: <RouteError /> },
	{ path: '/tasks/socketio', element: <SocketIoPage />, errorElement: <RouteError /> },
	{ path: '/tasks/socketio-react', element: <SocketIoReactPage />, errorElement: <RouteError /> },
]);
