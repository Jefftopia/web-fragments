import { test, expect } from '@playwright/test';
const { beforeEach, step } = test;
import { failOnBrowserErrors } from '../playwright.utils';

beforeEach(failOnBrowserErrors);

test('fragment subresources are routed by fragment id through the fragment namespace', async ({ page }) => {
	const namespacedRequestPathnames: string[] = [];
	page.on('request', (request) => {
		const url = new URL(request.url());
		if (url.pathname.startsWith('/__wf/frag/')) {
			namespacedRequestPathnames.push(url.pathname);
		}
	});

	await page.goto('/namespace-routing/');

	await step('ensure the test harness app loaded', async () => {
		await expect(page.locator('h1')).toHaveText('WF Playground: namespace-routing');
	});

	const fragmentA = page.locator('web-fragment[fragment-id="namespace-routing"]');
	const fragmentB = page.locator('web-fragment[fragment-id="namespace-routing-alt"]');

	await step('fragments with fully overlapping route patterns resolve their own relative assets', async () => {
		await expect(fragmentA.locator('#who')).toHaveText('fragment-a');
		await expect(fragmentB.locator('#who')).toHaveText('fragment-b');
	});

	await step('relative subresource requests are addressed by fragment id within the namespace', async () => {
		expect(namespacedRequestPathnames).toContain('/__wf/frag/namespace-routing/namespace-routing/a/who.json');
		expect(namespacedRequestPathnames).toContain('/__wf/frag/namespace-routing-alt/namespace-routing/b/who.json');
	});

	await step('the fragment location illusion shows the route url, not the namespace url', async () => {
		await expect(fragmentA.locator('#path')).toHaveText('/namespace-routing/a/fragment.html');
		await expect(fragmentB.locator('#path')).toHaveText('/namespace-routing/b/fragment.html');
	});
});
