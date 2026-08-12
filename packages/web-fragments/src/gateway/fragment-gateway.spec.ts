import { FragmentGateway, parseFragmentNamespacePathname } from './fragment-gateway';
import { describe, test, expect, beforeAll } from 'vitest';

describe('matchRequestToFragment()', () => {
	const fragmentGateway = new FragmentGateway();
	fragmentGateway.registerFragment({
		fragmentId: 'fragment-1',
		routePatterns: ['/foo/:_*', '/_fragments/foo/:_*', '/__shared?a=a&b=b', '/__shared?param=/:id/foo'],
		endpoint: 'https://example-fragment.com',
	});
	fragmentGateway.registerFragment({
		fragmentId: 'fragment-2',
		routePatterns: ['/bar/:_*', '/_fragments/bar/:_*', '/__shared?param=/:id/bar'],
		endpoint: 'https://example-fragment-bar.com',
	});

	test('should match fragment-1: /foo/bar', () => {
		const url = '/foo/bar';
		const fragment = fragmentGateway.matchRequestToFragment(url);
		expect(fragment?.fragmentId).toBe('fragment-1');
	});

	test('should match fragment-1: /_fragments/foo/app.js', () => {
		const url = '/_fragments/foo/app.js';
		const fragment = fragmentGateway.matchRequestToFragment(url);
		expect(fragment?.fragmentId).toBe('fragment-1');
	});

	test('should match fragment-1: /__shared?param=/hash123/foo', () => {
		const url = '/__shared?param=%2Fhash123%2Ffoo';
		const fragment = fragmentGateway.matchRequestToFragment(url);
		expect(fragment?.fragmentId).toBe('fragment-1');
	});

	test('should match fragment-1: /__shared?param=/hash123/foo&extra_param=bar', () => {
		const url = '/__shared?param=%2Fhash123%2Ffoo';
		const fragment = fragmentGateway.matchRequestToFragment(url);
		expect(fragment?.fragmentId).toBe('fragment-1');
	});

	test('should match fragment-1: /__shared?a=a&b=b', () => {
		const url = '/__shared?a=a&b=b';
		const fragment = fragmentGateway.matchRequestToFragment(url);
		expect(fragment?.fragmentId).toBe('fragment-1');
	});

	test('should match fragment-2: /__shared?param=/hash123/bar', () => {
		const url = '/__shared?param=%2Fhash123%2Fbar';
		const fragment = fragmentGateway.matchRequestToFragment(url);
		expect(fragment?.fragmentId).toBe('fragment-2');
	});

	test('should fail to match any fragment: /baz', () => {
		const url = '/baz';
		const fragment = fragmentGateway.matchRequestToFragment(url);
		expect(fragment).not.toBeTruthy();
	});

	test('should fail to match any fragment: /__shared', () => {
		const url = '/__shared';
		const fragment = fragmentGateway.matchRequestToFragment(url);
		expect(fragment).not.toBeTruthy();
	});

	test('should fail to match any fragment: /__shared?a=a', () => {
		const url = '/__shared?a=a';
		const fragment = fragmentGateway.matchRequestToFragment(url);
		expect(fragment).not.toBeTruthy();
	});
});

describe('route specificity ordering', () => {
	const fragmentGateway = new FragmentGateway();
	// register from least to most specific to prove that specificity beats registration order
	fragmentGateway.registerFragment({
		fragmentId: 'catch-all',
		routePatterns: ['/:path*'],
		endpoint: 'https://catch-all.test',
	});
	fragmentGateway.registerFragment({
		fragmentId: 'workers',
		routePatterns: ['/:accountId/workers/:_*'],
		endpoint: 'https://workers.test',
	});
	fragmentGateway.registerFragment({
		fragmentId: 'workers-static',
		routePatterns: ['/abc/workers/:_*'],
		endpoint: 'https://workers-static.test',
	});

	test('literal segments rank above named parameters', () => {
		expect(fragmentGateway.matchRequestToFragment('/abc/workers/foo')?.fragmentId).toBe('workers-static');
	});

	test('named parameters rank above wildcards', () => {
		expect(fragmentGateway.matchRequestToFragment('/xyz/workers/foo')?.fragmentId).toBe('workers');
	});

	test('wildcard pattern matches whatever is left', () => {
		expect(fragmentGateway.matchRequestToFragment('/anything/else')?.fragmentId).toBe('catch-all');
	});
});

describe('strict fragment id matching', () => {
	const fragmentGateway = new FragmentGateway();
	fragmentGateway.registerFragment({
		fragmentId: 'overlap-a',
		routePatterns: ['/overlap/:_*'],
		endpoint: 'https://overlap-a.test',
	});
	fragmentGateway.registerFragment({
		fragmentId: 'overlap-b',
		routePatterns: ['/overlap/:_*'],
		endpoint: 'https://overlap-b.test',
	});
	fragmentGateway.registerFragment({
		fragmentId: 'elsewhere',
		routePatterns: ['/elsewhere/:_*'],
		endpoint: 'https://elsewhere.test',
	});

	test('a request that identifies its fragment is matched to that fragment even when patterns overlap', () => {
		expect(fragmentGateway.matchRequestToFragment('/overlap/x', 'overlap-b')?.fragmentId).toBe('overlap-b');
		expect(fragmentGateway.matchRequestToFragment('/overlap/x', 'overlap-a')?.fragmentId).toBe('overlap-a');
	});

	test('a request that identifies a registered fragment is never served by another fragment', () => {
		// the request self-identifies as belonging to the registered fragment "elsewhere", whose route
		// patterns don't cover this path — another fragment's routes must not serve it
		expect(fragmentGateway.matchRequestToFragment('/overlap/x', 'elsewhere')).toBe(null);
	});

	test('a request with an unregistered fragment id (e.g. a dynamically generated instance id) falls back to route pattern matching', () => {
		expect(fragmentGateway.matchRequestToFragment('/overlap/x', 'overlap-a-instance42')?.fragmentId).toBe('overlap-a');
	});
});

describe('parseFragmentNamespacePathname()', () => {
	test('parses the fragment id and remaining pathname', () => {
		expect(parseFragmentNamespacePathname('/__wf/frag/my-fragment/assets/app.js')).toEqual({
			fragmentId: 'my-fragment',
			pathname: '/assets/app.js',
		});
	});

	test('decodes encoded fragment ids', () => {
		expect(parseFragmentNamespacePathname('/__wf/frag/my%20fragment/x')).toEqual({
			fragmentId: 'my fragment',
			pathname: '/x',
		});
	});

	test('defaults the pathname to / when the namespace contains only the fragment id', () => {
		expect(parseFragmentNamespacePathname('/__wf/frag/my-fragment')).toEqual({
			fragmentId: 'my-fragment',
			pathname: '/',
		});
	});

	test('returns null for pathnames outside the namespace or without a fragment id', () => {
		expect(parseFragmentNamespacePathname('/foo/bar')).toBe(null);
		expect(parseFragmentNamespacePathname('/__wf/frag/')).toBe(null);
		expect(parseFragmentNamespacePathname('/__wf/other/x')).toBe(null);
	});
});

describe('trailing slash matching parity', () => {
	const fragmentGateway = new FragmentGateway();
	fragmentGateway.registerFragment({
		fragmentId: 'slashy',
		routePatterns: ['/slashy/:_*', '/exact'],
		endpoint: 'https://slashy.test',
	});

	test('rest patterns match the bare directory path with and without a trailing slash', () => {
		expect(fragmentGateway.matchRequestToFragment('/slashy')?.fragmentId).toBe('slashy');
		expect(fragmentGateway.matchRequestToFragment('/slashy/')?.fragmentId).toBe('slashy');
		expect(fragmentGateway.matchRequestToFragment('/slashy/deep/path')?.fragmentId).toBe('slashy');
	});

	test('literal patterns tolerate a trailing slash', () => {
		expect(fragmentGateway.matchRequestToFragment('/exact')?.fragmentId).toBe('slashy');
		expect(fragmentGateway.matchRequestToFragment('/exact/')?.fragmentId).toBe('slashy');
		expect(fragmentGateway.matchRequestToFragment('/exactly-not')).toBe(null);
	});
});
