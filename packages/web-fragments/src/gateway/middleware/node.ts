import http from 'node:http';

import { FragmentGateway, FragmentMiddlewareOptions } from 'web-fragments/gateway';
// import runtime values relatively — the bare 'web-fragments/gateway' specifier above is type-only
// and gets elided at build time, which keeps this module bundleable in all contexts
import { parseFragmentNamespacePathname } from '../fragment-gateway';
import { getWebMiddleware } from './web';
import { webToNodeMiddleware, nodeRequestToUrl } from './web-to-node-adapter';

/**
 * Creates middleware for handling fragment-based server-side rendering.
 * @param {FragmentGateway} gateway - The fragment gateway instance.
 * @param {FragmentMiddlewareOptions} [options={}] - Optional middleware settings.
 * @returns {Function} - Connect/Express-style middleware function.
 */
export function getNodeMiddleware(gateway: FragmentGateway, options: FragmentMiddlewareOptions = {}) {
	const webMiddleware = getWebMiddleware(gateway, options);

	return async (nodeRequest: http.IncomingMessage, nodeResponse: http.ServerResponse, nodeNext: () => void) => {
		const pathname = nodeRequest.url ? nodeRequestToUrl(nodeRequest).pathname : null;
		const isFragmentRequest =
			pathname !== null && (parseFragmentNamespacePathname(pathname) || gateway.matchRequestToFragment(pathname));

		if (!isFragmentRequest) {
			nodeResponse.setHeader('x-web-fragment-id', '<app-shell>');
			return nodeNext();
		}

		return webToNodeMiddleware(webMiddleware)(nodeRequest, nodeResponse, nodeNext);
	};
}
