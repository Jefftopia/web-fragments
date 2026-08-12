/**
 * The fragment gateway for the react-angular demo.
 *
 * Sits on a single origin (:3000) in front of:
 * - the Angular SSR dev server (:4200) — the app shell / host application,
 * - the React widget dev server (:5173) — the fragment endpoint.
 *
 * The gateway routes fragment requests (including everything under the exact /__wf/frag/:id/*
 * namespace) to the fragment endpoint and proxies all remaining traffic to the Angular host.
 */
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { fileURLToPath } from 'node:url';
import { FragmentGateway } from 'web-fragments/gateway';
import { getNodeMiddleware } from 'web-fragments/gateway/node';

const PORT = 3000;
const ANGULAR_HOST_URL = 'http://localhost:4200';
const REACT_WIDGET_URL = 'http://localhost:5173';

const gateway = new FragmentGateway();

gateway.registerFragment({
	fragmentId: 'react-widget',
	routePatterns: ['/react-widget/:_*'],
	endpoint: REACT_WIDGET_URL,
});

const app = express();

// Serve the built web-fragments elements library — the Angular host's index.html loads it from
// here with a plain <script type="module">, no build integration required.
const elementsDist = fileURLToPath(new URL('../../../packages/web-fragments/dist/', import.meta.url));
app.use('/wf', express.static(elementsDist, { immutable: false, maxAge: 0 }));

// The host page bootstrap: served as an external module so the host app's dev server never needs
// to resolve or transform it.
app.get('/wf/init.js', (_req, res) => {
	res
		.type('application/javascript')
		.send(
			`import { initializeWebFragments } from '/wf/elements.js';\n` +
				`initializeWebFragments({ hostIsolation: 'strict' });\n`,
		);
});

// Fragment gateway: handles /react-widget/* (route patterns) and /__wf/frag/react-widget/* (exact).
app.use(getNodeMiddleware(gateway, { mode: 'development' }));

// Everything else is the app shell: the Angular SSR dev server.
const angularProxy = createProxyMiddleware({
	target: ANGULAR_HOST_URL,
	changeOrigin: true,
	ws: true,
});
app.use(angularProxy);

const server = app.listen(PORT, () => {
	console.log(`
  web-fragments demo gateway  →  http://localhost:${PORT}
    app shell (Angular SSR)   ←  ${ANGULAR_HOST_URL}
    fragment "react-widget"   ←  ${REACT_WIDGET_URL}
`);
});

// forward websocket upgrades (Angular dev server live reload) to the Angular host
server.on('upgrade', angularProxy.upgrade!);
