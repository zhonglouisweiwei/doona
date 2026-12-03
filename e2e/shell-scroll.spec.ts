import {expect, settle, test} from './fixtures';
import type {Page} from '@playwright/test';

// The top telemetry ribbon and floating bottom cyber-dock hold still while the page scrolls under them.
type Recorder = {chromeFrames: {frames: number[][]; id: number}};

async function open(page: Page, route: string) {
  await page.goto(`/#/${route}`);
  await expect(page.locator('.rp-content h1')).toBeVisible();
  await settle(page);
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeGreaterThan(120);
}

test.describe('1956x1021', () => {
  test.use({viewport: {width: 1956, height: 1021}, storage: {'doona-lang': 'zh-TW'}});
  for (const route of ['dns', 'activity?view=widgets'])
    test(`${route} keeps the top ribbon and bottom cyber-dock still through a wheel scroll`, async ({page}) => {
      await open(page, route);
      const watched = await page.evaluate(() => {
        const links = [...document.querySelectorAll('nav.cyber-dock-blade .gm-dock-item')];
        const elements = [
          document.querySelector('.gm-top-ribbon'),
          document.querySelector('.cyber-dock-blade'),
          document.querySelector('.gm-top-ribbon .gm-wordmark'),
          links[0],
          links.at(-1)
        ];
        const recorder = window as unknown as Recorder;
        const frames: number[][] = [];
        const record = () => {
          frames.push(
            elements.flatMap(element => {
              const box = element!.getBoundingClientRect();
              return [box.x, box.y, box.width, box.height];
            })
          );
          recorder.chromeFrames.id = requestAnimationFrame(record);
        };
        recorder.chromeFrames = {frames, id: requestAnimationFrame(record)};
        return elements.filter(Boolean).length;
      });
      expect(watched).toBe(5);
      const main = (await page.locator('.rp-main').boundingBox())!;
      await page.mouse.move(main.x + main.width / 2, main.y + 400);
      for (let step = 0; step < 12; step++) await page.mouse.wheel(0, 37);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
      for (let step = 0; step < 12; step++) await page.mouse.wheel(0, -23);
      const frames = await page.evaluate(() => {
        const {chromeFrames} = window as unknown as Recorder;
        cancelAnimationFrame(chromeFrames.id);
        return chromeFrames.frames;
      });
      expect(frames.length).toBeGreaterThan(5);
      const drift = frames[0].map((_, index) => Math.max(...frames.map(frame => Math.abs(frame[index] - frames[0][index]))));
      expect(Math.max(...drift)).toBeLessThanOrEqual(0.01);
    });
});

test.describe('125% zoom', () => {
  test.use({viewport: {width: 1565, height: 817}, deviceScaleFactor: 1.25, storage: {'doona-lang': 'zh-TW'}});
  test('the top ribbon and cyber-dock hold their geometry at fractional scroll offsets', async ({page}) => {
    await open(page, 'dns');
    const measure = () =>
      page.evaluate(() => {
        const top = document.querySelector('.gm-top-ribbon')!.getBoundingClientRect();
        const dock = document.querySelector('.cyber-dock-blade')!.getBoundingClientRect();
        return {top: [top.x, top.y, top.width, top.height], dock: [dock.x, dock.y, dock.width, dock.height]};
      });
    const atRest = await measure();
    for (const offset of [101, 102, 103]) {
      await page.evaluate(offset => scrollTo(0, offset), offset);
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(offset);
      expect(await measure(), `chrome at ${offset}`).toEqual(atRest);
    }
  });
});
