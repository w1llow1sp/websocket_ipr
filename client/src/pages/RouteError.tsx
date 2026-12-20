import { Link, useRouteError } from 'react-router-dom';

export const RouteError = () => {
	const error = useRouteError();
	const message = error instanceof Error ? error.message : String(error);

	return (
		<div>
			<Link to="/">← назад</Link>
			<h1>Ошибка</h1>
			<pre>{message}</pre>
		</div>
	);
};
