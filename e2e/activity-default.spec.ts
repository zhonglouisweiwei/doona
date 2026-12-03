import {expect, test} from './fixtures';

for (const lang of ['en', 'zh-TW'])
  test.describe(`default Activity ${lang}`, () => {
    test.use({storage: {'doona-lang': lang}});
    for (const [width, height] of [
      [1440, 900],
      [1280, 900],
      [1024, 768],
      [768, 1024],
      [390, 844]
    ]) {
      test(`renders the Ghost Matrix cockpit cleanly at ${width}`, async ({page}) => {
        await page.setViewportSize({width, height});
        await page.goto('/#/activity');
        await expect(page.locator('html')).toHaveAttribute('data-family', 'ghost-matrix');
        await expect(page.locator('html')).toHaveAttribute('data-flavour', 'neon');
        await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark');
        await expect(page.locator('header.gm-top-ribbon')).toBeVisible();
        await expect(page.locator('nav.cyber-dock-blade')).toBeVisible();
        await expect(page.locator('.gm-cockpit-grid')).toBeVisible();
        await expect(page.locator('.gm-cockpit-grid .gm-holo-panel')).toHaveCount(4);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(1);
      });
    }

    test('widget dashboard view renders 13 cards and preserves widths in edit mode', async ({page}) => {
      await page.setViewportSize({width: 1280, height: 900});
      await page.goto('/#/activity?view=widgets');
      const cards = page.locator(".rp-dash-section:not([data-profile='extensions']) > .rp-dashboard-cell > .rp-card");
      await expect(cards).toHaveCount(13);
      for (const card of await cards.all()) {
        await card.scrollIntoViewIfNeeded();
        await expect(card.locator('.rp-chart-wait')).toHaveCount(0);
      }
      await page.evaluate(() => document.fonts.ready);
      const actual = await cards.evaluateAll(nodes =>
        nodes.map(node => {
          const b = node.getBoundingClientRect();
          return {width: b.width, height: b.height};
        })
      );
      await page.getByRole('button', {name: lang === 'en' ? 'Edit dashboard' : '編輯儀表板', exact: true}).click();
      const editing = page.locator(".rp-dash-section:not([data-profile='extensions']) .rp-dashboard-body > .rp-card");
      await expect(editing).toHaveCount(13);
      await expect
        .poll(async () => {
          const boxes = await editing.evaluateAll(nodes =>
            nodes.map(node => {
              const b = node.getBoundingClientRect();
              return {width: b.width, height: b.height};
            })
          );
          return boxes.every((box, i) => Math.abs(box.width - actual[i].width) <= 1);
        })
        .toBe(true);
    });
  });
