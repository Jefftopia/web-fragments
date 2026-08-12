import { useEffect, useState } from 'react';

interface WidgetData {
	message: string;
	servedBy: string;
}

/**
 * This component runs inside a reframed fragment: its `document` and `location` are virtualized —
 * it believes it is a standalone page at /react-widget/, while its DOM lives inside the Angular
 * host's shadow root and its JavaScript runs in a separate context.
 */
export function App() {
	const [count, setCount] = useState(0);
	const [data, setData] = useState<WidgetData | null>(null);
	const [fetchedFrom, setFetchedFrom] = useState('loading…');

	useEffect(() => {
		// the fragment sees its own title, not the host page's — and writing it doesn't touch the host
		document.title = 'React Widget (virtualized title)';

		// a relative fetch: resolves through the fragment namespace (/__wf/frag/react-widget/…),
		// so it can never be misrouted to the host app or another fragment
		fetch('./widget-data.json')
			.then(async (response) => {
				setFetchedFrom(new URL(response.url).pathname);
				setData(await response.json());
			})
			.catch(() => setFetchedFrom('fetch failed'));
	}, []);

	return (
		<div className="widget">
			<h3>React Widget</h3>
			<p className="stack">React 19 · React Compiler · Vite</p>

			<dl>
				<dt>My location (virtualized)</dt>
				<dd data-testid="widget-location">{location.pathname}</dd>
				<dt>My document.title (virtualized)</dt>
				<dd data-testid="widget-title">{document.title || '…'}</dd>
				<dt>Data fetched via</dt>
				<dd data-testid="widget-fetched-from">{fetchedFrom}</dd>
				<dt>Data says</dt>
				<dd data-testid="widget-data">{data ? `${data.message} (served by ${data.servedBy})` : 'loading…'}</dd>
			</dl>

			<button type="button" onClick={() => setCount((value) => value + 1)} data-testid="widget-counter">
				react count: {count}
			</button>
		</div>
	);
}
