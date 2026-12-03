import AxeBuilder from '@axe-core/playwright';
import {expect, expectRoute, isLive, offered, routes, test, detail, mockBackend, loadingState} from './fixtures';

// Highlighted rule tokens take the palette's code colours; other text is checked.
const highlighted = (html: string) => /^<span class="rp-dae-(comment|string|keyword|number|propertyName|variableName|punctuation|operator)">/.test(html);
// React Aria's Meter names `progressbar` as the fallback for `meter`, as ARIA allows, but axe reads no role from the pair
// and then rejects the meter's value attributes. Only that pair is let through; any other attribute finding fails.
const meterFallback = (html: string) => /^<div [^>]*role="meter progressbar"/.test(html);

test.describe('ghost-matrix neon dark', () => {
  for (const route of routes) {
    test(route, async ({page}, testInfo) => {
      await page.goto(`/#/${route}`);
      test.skip(!(await offered(page, route)), 'not offered by this backend');
      await expect(page.locator('html')).toHaveAttribute('data-family', 'ghost-matrix');
      await expect(page.locator('html')).toHaveAttribute('data-flavour', 'neon');
      await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark');
      await expect(page.locator('.rp-content')).toBeVisible();
      await expectRoute(page, route);
      // A loading notice stays hidden for its first 150ms, and a role query skips hidden elements: select it and the
      // skeletons by CSS so a fast machine does not scan the page before its data has arrived.
      await expect(page.locator(`.rp-content ${loadingState}`)).toHaveCount(0);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const results = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa']).analyze();
      const findings = Object.fromEntries(
        results.violations.map(rule => [
          rule.id,
          {count: rule.nodes.length, nodes: rule.nodes.map(node => ({target: node.target, html: node.html, summary: node.failureSummary}))}
        ])
      );
      await testInfo.attach('axe.json', {body: JSON.stringify({route, findings}, null, 2), contentType: 'application/json'});
      const gated = results.violations
        .map(rule =>
          rule.id === 'color-contrast'
            ? {...rule, nodes: rule.nodes.filter(node => !highlighted(node.html))}
            : rule.id === 'aria-allowed-attr'
              ? {...rule, nodes: rule.nodes.filter(node => !meterFallback(node.html))}
              : rule
        )
        .filter(rule => rule.nodes.length > 0);
      expect(
        gated.map(rule => rule.id),
        'Unexpected rules; see axe.json for affected nodes'
      ).toHaveLength(0);
    });
  }
});

// Each panel's More menu, open, passes the same rules as the page.
const menus = [
  ['connections?id=1', (page: import('@playwright/test').Page) => detail(page), 'More actions'],
  ['policies', (page: import('@playwright/test').Page) => page.getByRole('region', {name: 'auto', exact: true}), 'More actions'],
  ['nodes?tab=list', (page: import('@playwright/test').Page) => page.locator('body'), 'More actions for harbor']
] as const;
for (const [route, scope, name] of menus)
  test(`the More menu on ${route.split('?')[0]} passes axe`, async ({page}) => {
    test.skip(isLive, 'Requires demo connection, policy and node rows for the More menus');
    await mockBackend(page);
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto(`/#/${route}`);
    await scope(page).getByRole('button', {name, exact: true}).click();
    await expect(page.getByRole('menu', {name})).toBeVisible();
    const results = await new AxeBuilder({page}).include('[role=menu]').withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations.map(rule => rule.id)).toHaveLength(0);
  });

// Headings step down one level at a time: cards under the page's h1 are h2, on each page and with a row's detail open.
for (const route of ['activity', 'overview', 'connections?id=1', 'flows', 'dns', 'policies', 'config', 'logs'])
  test(`headings on ${route.split('?')[0]} keep their order`, async ({page}) => {
    await page.goto(`/#/${route}`);
    await expect(page.locator('.rp-content').getByRole('heading').first()).toBeVisible();
    await expect(page.locator(`.rp-content ${loadingState}`)).toHaveCount(0);
    const results = await new AxeBuilder({page}).withRules(['heading-order']).analyze();
    expect(results.violations.flatMap(rule => rule.nodes.map(node => node.target.join(' ')))).toEqual([]);
  });
