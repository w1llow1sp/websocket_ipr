import { Link } from 'react-router-dom';
import { Chat } from '../tasks/06_strict_mode/Task';

export const StrictModePage = () => (
	<div>
		<Link to="/">← назад</Link>
		<h1>06. StrictMode</h1>
		<p>Чат работает и до исправления. Смотреть нужно в Network, консоль и лог сервера.</p>
		<Chat />
	</div>
);
