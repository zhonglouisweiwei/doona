import type {Locator, Page} from '@playwright/test';
import {box, expect, test} from './fixtures';

// The mirrored layout: Settings turns the page right to left while the language, here English, stays left to right.

const mirrorSwitch = (page: Page) => page.getByRole('switch', {name: 'Mirrored layout'});
// The input is hidden under its track, so a click goes to the switch as drawn.
const flip = (page: Page) => page.locator('.rp-switch').filter({hasText: 'Mirrored layout'}).click();

// The direction <html> has at the first frame, which the first-paint stamp sets before the stylesheet paints.
test.beforeEach(async ({page}) => {
  await page.addInitScript(() => {
    requestAnimationFrame(() => {
      const d = document.documentElement;
      (window as unknown as {firstFrame: string}).firstFrame = `${d.dir} ${d.hasAttribute('data-mirror')}`;
    });
  });
});
const firstFrame = (page: Page) => page.waitForFunction(() => (window as unknown as {firstFrame?: string}).firstFrame).then(value => value.jsonValue());

async function expectMirrored(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('data-mirror', '');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'horizontal page overflow').toBeLessThanOrEqual(0);
  // The wordmark and page title sit at the inline start (right).
  const width = page.viewportSize()!.width;
  const wordmark = await box(page.locator('.gm-top-ribbon .gm-wordmark'));
  expect(wordmark.x).toBeGreaterThan(width / 2);
  const main = await box(page.locator('.rp-main'));
  const title = await box(page.locator('.rp-h1'));
  expect(main.x + main.width - (title.x + title.width), 'title gap on the right').toBeLessThan(title.x - main.x);
}

// The characters of a text in the order they are drawn: left to right text draws each one right of the one before on its line.
const drawnInOrder = (locator: Locator) =>
  locator.evaluate(el => {
    const text = [...el.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent!.trim()) as Text;
    const boxes = [...text.textContent!].flatMap((char, at) => {
      if (!char.trim()) return [];
      const range = document.createRange();
      range.setStart(text, at);
      range.setEnd(text, at + 1);
      const rect = range.getBoundingClientRect();
      return [{x: rect.left, y: rect.top}];
    });
    return boxes.every((pos, at) => at === 0 || pos.y > boxes[at - 1].y + 2 || pos.x > boxes[at - 1].x);
  });

test.describe('mirrored layout at 1280px', () => {
  test.use({viewport: {width: 1280, height: 900}});

  test('the setting mirrors the page before first paint and turns back', async ({page}) => {
    await page.goto('/#/settings?tab=appearance');
    expect(await firstFrame(page)).toBe('ltr false');
    const toggle = mirrorSwitch(page);
    await expect(toggle).not.toBeChecked();
    await expect(toggle).toHaveAccessibleDescription('Flips the layout left to right for left-handed use.');
    await flip(page);
    await expectMirrored(page);

    await page.reload();
    expect(await firstFrame(page)).toBe('rtl true');
    await expect(mirrorSwitch(page)).toBeChecked();
    await expectMirrored(page);

    await flip(page);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('html')).not.toHaveAttribute('data-mirror');
    expect((await box(page.locator('.gm-top-ribbon .gm-wordmark'))).x).toBeLessThan(200);
    await page.reload();
    expect(await firstFrame(page)).toBe('ltr false');
  });

  test.describe('mirrored', () => {
    test.use({storage: {'doona-mirror': 'on'}});

    test('labels with punctuation, times and parentheses keep their order', async ({page}) => {
      await page.goto('/#/overview');
      await expectMirrored(page);
      // "daeuniverse/native v1 (draft)" ends with punctuation, and a time such as "9/26/26, 14:14:27" runs digits through
      // slashes, a comma and colons; a right-to-left line would move or reorder those.
      const api = page.locator('.rp-kv .v').filter({hasText: /\(draft\)$/});
      await expect(api).toBeVisible();
      expect(await drawnInOrder(api)).toBe(true);
      const time = page
        .locator('.rp-kv .v')
        .filter({hasText: /^\d+\/\d+\/\d+, \d{2}:\d{2}:\d{2}$/})
        .first();
      await expect(time).toBeVisible();
      expect(await drawnInOrder(time)).toBe(true);
      // The value lines up with its label at the right.
      const [label, value] = [await box(api.locator('xpath=preceding-sibling::*[1]')), await box(api)];
      expect(Math.abs(label.x + label.width - (value.x + value.width))).toBeLessThanOrEqual(1);
    });

    // React Aria's keys follow the page: the next tab is on the left, so the right arrow goes back to the first.
    test('ArrowRight on a tab list moves to the tab on the right', async ({page}) => {
      await page.goto('/#/rules');
      const tabs = page.getByRole('tablist').first().getByRole('tab');
      await tabs.nth(1).focus();
      const from = await box(tabs.nth(1));
      await page.keyboard.press('ArrowRight');
      await expect(tabs.first()).toBeFocused();
      expect((await box(tabs.first())).x).toBeGreaterThan(from.x);
    });
  });
});

test.describe('mirrored layout at 390px', () => {
  test.use({viewport: {width: 390, height: 844}, storage: {'doona-mirror': 'on'}});

  test('the language menu popover mirrors cleanly inside the viewport', async ({page}) => {
    await page.goto('/#/overview');
    await expect(page.locator('.rp-content > *').first()).toBeVisible();
    await page.locator('.gm-top-ribbon').getByRole('button', {name: 'Language', exact: true}).click();
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await expect(page.locator('.rp-popover').filter({has: menu})).toHaveAttribute('dir', 'rtl');
    const rect = await box(menu);
    expect(rect.x).toBeGreaterThanOrEqual(0);
    expect(rect.x + rect.width).toBeLessThanOrEqual(390);
  });
});
