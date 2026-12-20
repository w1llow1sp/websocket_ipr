import { Link } from 'react-router-dom';
import { ExternalStoreChat } from '../tasks/07_external_store/Task';

export const ExternalStorePage = () => (
	<div>
		<Link to="/">← назад</Link>
		<h1>07. useSyncExternalStore</h1>
		<p>Статус, форма и список работают через одно соединение.</p>
		<ExternalStoreChat />
	</div>
);
