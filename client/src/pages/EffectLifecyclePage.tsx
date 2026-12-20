import { Link } from 'react-router-dom';
import { ChatRoom } from '../tasks/05_effect_lifecycle/Task';

export const EffectLifecyclePage = () => (
	<div>
		<Link to="/">← назад</Link>
		<h1>05. Жизненный цикл эффектов</h1>
		<p>Откройте страницу в двух вкладках и выберите одну комнату, сообщения должны приходить в обе.</p>
		<ChatRoom />
	</div>
);
