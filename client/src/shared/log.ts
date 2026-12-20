import { useState } from 'react';

export type Log = (line: string) => void;

export function useLog() {
	const [lines, setLines] = useState<string[]>([]);

	const log: Log = (line) => {
		setLines((prev) => [...prev, `${new Date().toLocaleTimeString()}  ${line}`]);
	};

	const clear = () => setLines([]);

	return { lines, log, clear };
}
