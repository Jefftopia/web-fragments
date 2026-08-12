import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
	// the widget lives under its fragment route — root-relative asset urls stay inside it
	base: '/react-widget/',
	plugins: [
		react({
			babel: {
				plugins: [['babel-plugin-react-compiler', {}]],
			},
		}),
	],
	server: {
		// the gateway (not a browser) fetches this dev server, so allow any host header
		allowedHosts: true,
		// the widget's page is served via the gateway origin (:3000), which doesn't forward
		// websockets — connect the HMR client straight to this dev server instead
		hmr: {
			protocol: 'ws',
			host: 'localhost',
			port: 5173,
			clientPort: 5173,
		},
	},
});
