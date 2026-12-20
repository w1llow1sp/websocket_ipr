export const EventLog = ({ lines, onClear }: { lines: string[]; onClear: () => void }) => (
	<div className="log">
		<button onClick={onClear}>Очистить лог</button>
		<pre>{lines.join('\n') || 'пока пусто'}</pre>
	</div>
);
