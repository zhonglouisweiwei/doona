import type {Page} from '@playwright/test';
import {hubs} from '../src/shell/routes';
import {demoRouting, demoRoutingInclude} from '../src/dae/startingRouting';
import {dockLink, expect, expectRoute, isLive, mockBackend, routes, scrollTableToEnd, settle, test, box, loadingState} from './fixtures';

test.use({viewport: {width: 390, height: 844}});

const bar = (page: Page) => page.getByRole('navigation', {name: 'Sections'});

test('each hub opens its first page, then the page last seen in it', async ({page}) => {
  await page.goto('/#/activity');
  await expect(dockLink(page, 'activity')).toHaveAttribute('aria-current', 'page');
  await dockLink(page, 'routing').click();
  await expect(page).toHaveURL(/#\/policies$/);
  await page.locator('.rp-hubnav').getByText('Nodes', {exact: true}).click();
  await expect(page).toHaveURL(/#\/nodes$/);
  await expect(dockLink(page, 'routing')).toHaveAttribute('aria-current', 'page');
  await dockLink(page, 'ice').click();
  await expect(page).toHaveURL(/#\/rules$/);
  await expect(bar(page).locator('[aria-current]')).toHaveCount(1);
  await dockLink(page, 'routing').click();
  await expect(page).toHaveURL(/#\/nodes$/);
  // The memory lasts the session, through a reload.
  await settle(page);
  await page.reload();
  await dockLink(page, 'activity').click();
  await expect(page).toHaveURL(/#\/activity$/);
  for (const rect of await bar(page)
    .getByRole('link')
    .evaluateAll(links => links.map(link => link.getBoundingClientRect())))
    expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44);
});

test.describe('every page is at most two taps away: its hub, then its page', () => {
  for (const [index, hub] of hubs.entries()) {
    for (const route of hub.pages) {
      test(route, async ({page}) => {
        await page.goto(`/#/${index ? 'activity' : 'settings'}`);
        await bar(page).getByRole('link').nth(index).click();
        if (hub.pages.length > 1) {
          const pages = page.locator('.rp-hubnav');
          await expect(pages.locator('[aria-current="page"]')).toHaveAttribute('href', `#/${hub.pages[0]}`);
          if (route !== hub.pages[0]) await pages.locator(`[href="#/${route}"]`).click();
        }
        await expect(page).toHaveURL(new RegExp(`#/${route}$`));
        await expectRoute(page, route);
      });
    }
  }
});

test('the open hub lists its pages as links, the current one marked', async ({page}) => {
  await page.goto('/#/dns');
  const pages = page.locator('.rp-hubnav .rp-page-links');
  await expect(pages.getByRole('link')).toHaveText(['Rules', 'DNS']);
  await expect(pages.getByRole('radio')).toHaveCount(0);
  await expect(pages.locator('[aria-current]')).toHaveCount(1);
  await expect(pages.getByRole('link', {name: 'DNS'})).toHaveAttribute('aria-current', 'page');
  await pages.getByRole('link', {name: 'Rules'}).click();
  await expect(page).toHaveURL(/#\/rules$/);
  await expect(pages.getByRole('link', {name: 'Rules'})).toHaveAttribute('aria-current', 'page');
});

test('another page opens at its top, while a change within the page keeps the scroll position', async ({page}) => {
  if (!isLive) {
    const backend = await mockBackend(page);
    backend.handlers['GET config'] = async () => {
      await new Promise(resolve => setTimeout(resolve, 800));
      const config = await backend.api.config();
      return {
        ...config,
        sources: config.sources.map(source =>
          source.kind === 'main' ? {...source, content: demoRouting} : source.id === 'src-rules' ? {...source, content: demoRoutingInclude} : source
        )
      };
    };
  }
  await page.goto('/#/activity?view=widgets');
  await expect.poll(() => page.evaluate(() => (scrollTo(0, 400), scrollY))).toBe(400);
  await page.evaluate(() => {
    location.hash = '#/activity?view=widgets&unused=1';
  });
  await expect(page).toHaveURL(/unused=1$/);
  if (!isLive) await expect(page.getByRole('region', {name: 'Getting started'})).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(400);
  await dockLink(page, 'connections').click();
  await expect(page).toHaveURL(/#\/connections$/);
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Connections');
  if (!isLive) await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 400)).toBe(true);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('Back and Forward return a page to where it was left, while a link still opens at the top', async ({page}) => {
  test.skip(isLive, 'The page must be taller than the viewport, which the demo’s connections make it');
  await page.goto('/#/activity');
  await expect(dockLink(page, 'activity')).toBeVisible();
  await expect(page.locator(`.rp-content ${loadingState}`)).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (scrollTo(0, 400), scrollY))).toBe(400);
  await dockLink(page, 'connections').click();
  await expect(page).toHaveURL(/#\/connections$/);
  await expect(dockLink(page, 'connections')).toHaveAttribute('aria-current', 'page');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 300)).toBe(true);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.evaluate(() => scrollTo(0, 300));
  await page.goBack();
  await expect(page).toHaveURL(/#\/activity$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(400);
  await page.goForward();
  await expect(page).toHaveURL(/#\/connections$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(300);
  await dockLink(page, 'activity').click();
  await expect(page).toHaveURL(/#\/activity$/);
  await expect(dockLink(page, 'activity')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.rp-content > *').first()).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('the floating bottom cyber-dock leaves the end of the page uncovered', async ({page}) => {
  await page.goto('/#/overview');
  await expect(page.locator('.rp-content > *').first()).toBeVisible();
  await expect(page.locator(`.rp-content ${loadingState}`)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(true);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const {content, top} = await page.evaluate(() => ({
    content: document.querySelector('.rp-content')!.getBoundingClientRect().bottom,
    top: document.querySelector('.cyber-dock-blade')!.getBoundingClientRect().top
  }));
  expect(content).toBeLessThanOrEqual(top);
});

test('the top telemetry ribbon keeps search, refresh, reload, language and settings accessible on a phone', async ({page}) => {
  await page.emulateMedia({colorScheme: 'light'});
  await page.goto('/#/overview');
  await expect(page.locator('html')).toHaveAttribute('data-family', 'ghost-matrix');
  await expect(page.locator('html')).toHaveAttribute('data-flavour', 'neon');
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark');
  const top = page.locator('.gm-top-ribbon');
  await expect(top.getByRole('button', {name: 'Search'})).toBeVisible();
  await expect(top.getByRole('button', {name: 'Refresh'})).toBeVisible();
  await expect(top.getByRole('button', {name: 'Reload honk'})).toBeVisible();
  await expect(top.getByRole('link', {name: 'Settings'})).toBeVisible();
  await expect(top.getByRole('button', {name: 'Language', exact: true})).toBeVisible();
  await expect(top.getByRole('button', {name: 'Palette', exact: true})).toHaveCount(0);
  await expect(top.getByRole('button', {name: 'More options'})).toHaveCount(0);

  await top.getByRole('button', {name: 'Reload honk'}).click();
  const confirm = page.getByRole('dialog', {name: 'Reload honk?'});
  await confirm.getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect(confirm).toHaveCount(0);

  await top.getByRole('button', {name: 'Language', exact: true}).click();
  const choice = page.getByRole('menuitemradio', {name: /^简体中文/});
  const {x, width} = await box(choice);
  expect(x).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(390);
  await choice.click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(top.getByRole('button', {name: '语言', exact: true})).toBeVisible();
});

for (const width of [320, 360])
  for (const lang of ['en', 'zh-TW', 'zh-CN'])
    test.describe(`${width}px ${lang} top ribbon`, () => {
      test.use({viewport: {width, height: 700}, storage: {'doona-lang': lang}});
      test('fits on one 48px row without overflowing', async ({page}) => {
        await page.goto('/#/overview');
        await expect(page.locator('.gm-top-ribbon a.gm-wordmark')).toBeVisible();
        await expect(page.locator('nav.cyber-dock-blade')).toBeVisible();
        const layout = await page.locator('.gm-top-ribbon').evaluate(top => {
          const bounds = top.getBoundingClientRect();
          const visible = [...top.querySelectorAll<HTMLElement>('button, a')].filter(el => el.getClientRects().length);
          return {
            height: bounds.height,
            inside: visible.every(el => {
              const rect = el.getBoundingClientRect();
              return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
            })
          };
        });
        expect(layout.height).toBe(48);
        expect(layout.inside).toBe(true);
      });
    });

test.describe('desktop', () => {
  test.use({viewport: {width: 1280, height: 900}});
  test('moving between pages via cyber-dock and sub-route links adds history entries that Back retraces', async ({page}) => {
    await page.route('**/favicon.ico', route => route.fulfill({status: 204}));
    await page.goto('logo.svg');
    await page.goto('/#/overview');
    await dockLink(page, 'ice').click();
    await expect(page).toHaveURL(/#\/rules$/);
    await page.locator('.rp-hubnav a[href="#/dns"]').click();
    await expect(page).toHaveURL(/#\/dns$/);
    await dockLink(page, 'routing').click();
    await expect(page).toHaveURL(/#\/policies$/);
    for (const back of [/#\/dns$/, /#\/rules$/, /#\/overview$/, /\/logo\.svg$/]) {
      await page.goBack();
      await expect(page).toHaveURL(back);
    }
  });

  test('renders the 7-module floating cyber-dock and slim top telemetry ribbon on desktop', async ({page}) => {
    await page.goto('/#/overview');
    await expect(bar(page)).toBeVisible();
    await expect(bar(page).locator('a.gm-dock-item')).toHaveCount(7);
    await expect(page.locator('.rp-hubnav')).toBeVisible();
    const content = page.locator('.rp-content');
    for (const name of ['Export state JSON', 'Reload', ...(isLive ? [] : ['Suspend'])])
      await expect(content.getByRole('button', {name, exact: true})).toBeVisible();
    await expect(content.getByRole('button', {name: 'More actions'})).toBeHidden();
    const top = page.locator('.gm-top-ribbon');
    await expect(top.getByRole('button', {name: 'Language', exact: true})).toBeVisible();
    await expect(top.getByRole('button', {name: /^Search/})).toBeVisible();
    await expect(top.getByRole('button', {name: 'Refresh', exact: true})).toBeVisible();
    await expect(top.getByRole('link', {name: 'Settings', exact: true})).toBeVisible();
    await expect(top.getByRole('button', {name: 'Palette', exact: true})).toHaveCount(0);
    await expect(top.getByRole('button', {name: /^Theme: /})).toHaveCount(0);
    await expect(top.getByRole('button', {name: 'More options'})).toHaveCount(0);
  });

  test('the About dialog shows the doona version', async ({page}) => {
    await page.goto('/#/overview');
    await page.locator('.gm-top-ribbon .gm-telemetry-pill').click();
    await page.getByRole('dialog').getByRole('button', {name: 'About doona'}).click();
    const version = page.getByRole('dialog', {name: 'About doona'}).locator('.rp-brand-version');
    await expect(version).toBeVisible();
    await expect(version).toHaveText(/^v\d+\.\d+\.\d+/);
  });
});

test.describe('ghost-matrix neon dark layout', () => {
  test('tabs contain wrapped labels and their selection marker at phone width', async ({page}) => {
    for (const route of ['rules', 'config']) {
      await page.goto('/#/' + route);
      const tabBar = page.locator('.rp-tabbar:visible').first();
      await expect(tabBar.getByRole('tab').first()).toBeVisible();
      const bounds = await tabBar.getByRole('tab').evaluateAll(tabs =>
        tabs.map(tab => {
          const rect = tab.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(tab);
          const text = range.getBoundingClientRect();
          return {top: text.top - rect.top, bottom: rect.bottom - text.bottom};
        })
      );
      for (const boundsOfTab of bounds) {
        expect(boundsOfTab.top).toBeGreaterThanOrEqual(0);
        expect(boundsOfTab.bottom).toBeGreaterThanOrEqual(0);
      }
      const selected = await tabBar.locator('[data-selected]').boundingBox();
      const marker = await tabBar.locator('.rp-slider').boundingBox();
      expect(marker!.height).toBeGreaterThanOrEqual(selected!.height - 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }
  });

  test('diagnostic prose wraps and empty tables stay centered while scrolled', async ({page}) => {
    test.skip(isLive, 'Requires injected diagnostic prose and an empty DNS cache');
    const backend = await mockBackend(page);
    const config = await backend.api.config();
    const message = 'duplicate endpoint identity; retaining the first usable entry ' + 'identifier'.repeat(12);
    config.diagnostics = [
      {level: 'warning', message, source_id: config.sources[0].id, line: null, column: null, span: null, code: 'duplicate-subscription-entry'}
    ];
    backend.handlers['GET config'] = async () => config;
    const cache = await backend.api.dnsCache();
    backend.handlers['GET dns/cache'] = async () => ({...cache, total: 0, entries: []});
    await page.goto('/#/config?tab=source');
    await page
      .getByRole('region', {name: 'Diagnostics', exact: true})
      .getByRole('button', {name: /Warnings 1/})
      .click();
    const list = page.getByRole('list', {name: 'Diagnostics'});
    await list.getByRole('button', {name: 'Details', exact: true}).click();
    const backendText = list.getByText(message, {exact: true});
    await expect(backendText).toBeVisible();
    const prose = await backendText.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const rect = el.closest('[role=listitem]')!.getBoundingClientRect();
      return {lines: range.getClientRects().length, contained: [...range.getClientRects()].every(r => r.left >= rect.left && r.right <= rect.right)};
    });
    expect(prose.lines).toBeGreaterThan(1);
    expect(prose.contained).toBe(true);
    await page.goto('/#/dns?tab=cache');
    const table = page.locator('.rp-table');
    const empty = table.getByText('No cache entries', {exact: true});
    await expect(empty).toBeVisible();
    for (const scroll of [false, true]) {
      if (scroll)
        await table.evaluate(el => {
          el.scrollLeft = el.scrollWidth;
        });
      const offset = await empty.evaluate(el => {
        const viewport = el.closest('.rp-table')!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        return Math.abs((text.left + text.right) / 2 - (viewport.left + viewport.right) / 2);
      });
      expect(offset).toBeLessThanOrEqual(2);
    }
  });
});

// A press that drifts a few pixels still opens the page: a link in button dress is not dragged, and its label is not
// selected on the way.
test.describe('390px page links', () => {
  test.use({viewport: {width: 390, height: 844}});
  test('a press that moves before release still navigates and selects no text', async ({page}) => {
    const hub = hubs.find(item => item.pages.length > 1)!;
    await page.goto(`/#/${hub.pages[0]}`);
    const link = page.locator('.rp-hubnav:not([inert]) .rp-btn').nth(1);
    await expect(link).toHaveAttribute('draggable', 'false');
    const at = (await link.boundingBox())!;
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
    await page.mouse.down();
    await page.mouse.move(at.x + at.width / 2 + 8, at.y + at.height / 2, {steps: 4});
    await page.mouse.up();
    await expect(page).toHaveURL(new RegExp(`#/${hub.pages[1]}$`));
    expect(await page.evaluate(() => String(getSelection()))).toBe('');
  });
});

test.describe('360px', () => {
  test.use({viewport: {width: 360, height: 780}});
  for (const lang of ['en', 'zh-TW', 'zh-CN'])
    test.describe(lang, () => {
      test.use({storage: {'doona-lang': lang}});
      test('every multi-page hub reaches all its pages above the content without scrolling the page sideways', async ({page}) => {
        for (const hub of hubs.filter(item => item.pages.length > 1)) {
          for (const route of hub.pages) {
            await page.goto(`/#/${route}`);
            await expect(page.locator('.rp-hubnav .rp-btn')).toHaveCount(hub.pages.length);
            const strip = () =>
              page.locator('.rp-hubnav').evaluate(nav => {
                const rect = nav.getBoundingClientRect();
                const seg = nav.querySelector<HTMLElement>('.rp-page-links')!;
                const current = nav.querySelector('[aria-current="page"]')!.getBoundingClientRect();
                return {
                  visible: current.left >= rect.left - 1 && current.right <= rect.right + 1,
                  contained: seg.scrollWidth <= seg.clientWidth && [...seg.children].every(el => el.scrollWidth <= el.clientWidth),
                  pageScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth
                };
              });
            await expect.poll(async () => (await strip()).visible, {message: `${hub.id} ${route}`}).toBe(true);
            expect(await strip(), `${hub.id} ${route}`).toMatchObject({contained: true, pageScroll: 0});
          }
        }
      });
    });
});

// The narrowest supported phone: every page fits without scrolling sideways.
test.describe('320px', () => {
  test.use({viewport: {width: 320, height: 640}});
  for (const route of routes) {
    test(`no horizontal overflow on ${route}`, async ({page}) => {
      await page.goto(`/#/${route}`);
      await expect(page.locator('.rp-content > *').first()).toBeVisible();
      if (route !== 'flows') await expectRoute(page, route);
      await expect(page.locator(`.rp-content ${loadingState}`)).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }
});

test.describe('360px actions', () => {
  test.use({viewport: {width: 360, height: 740}});
  for (const route of routes)
    test(`every control on ${route} is reachable`, async ({page}) => {
      await page.goto(`/#/${route}`);
      await expect(page.locator('.rp-content > *').first()).toBeVisible();
      await expectRoute(page, route);
      const stranded = await page.locator('.rp-content').evaluate(content =>
        [...content.querySelectorAll<HTMLElement>('button, a[href]')]
          .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
          .filter(el => {
            for (let up = el.parentElement; up && up !== content; up = up.parentElement)
              if (/auto|scroll/.test(getComputedStyle(up).overflowX) && up.scrollWidth > up.clientWidth) return false;
            const rect = el.getBoundingClientRect();
            return rect.left < 0 || rect.right > innerWidth;
          })
          .map(el => el.getAttribute('aria-label') ?? el.textContent)
      );
      expect(stranded).toEqual([]);
    });

  test('moving between hubs and their pages adds history entries that Back retraces', async ({page}) => {
    await page.route('**/favicon.ico', route => route.fulfill({status: 204}));
    await page.goto('logo.svg');
    await page.goto('/#/overview');
    await expect(dockLink(page, 'activity')).toHaveAttribute('aria-current', 'page');
    const pages = page.locator('.rp-hubnav');
    await dockLink(page, 'connections').click();
    await expect(page).toHaveURL(/#\/connections$/);
    await dockLink(page, 'ice').click();
    await expect(page).toHaveURL(/#\/rules$/);
    await pages.getByRole('link', {name: 'DNS', exact: true}).click();
    await expect(page).toHaveURL(/#\/dns$/);
    await page.getByRole('tab', {name: 'Cache', exact: true}).click();
    await expect(page).toHaveURL(/#\/dns\?tab=cache$/);
    await dockLink(page, 'routing').click();
    await expect(page).toHaveURL(/#\/policies$/);
    // The page already open adds no entry.
    const entries = await page.evaluate(() => history.length);
    await pages.getByRole('link', {name: 'Policies', exact: true}).click();
    expect(await page.evaluate(() => history.length)).toBe(entries);
    await pages.getByRole('link', {name: 'Nodes', exact: true}).click();
    await expect(page).toHaveURL(/#\/nodes$/);
    for (const back of [/#\/policies$/, /#\/dns\?tab=cache$/, /#\/dns$/, /#\/rules$/, /#\/connections$/, /#\/overview$/, /\/logo\.svg$/]) {
      await page.goBack();
      await expect(page).toHaveURL(back);
    }
  });

  test('toolbar actions past the first move into a menu', async ({page}) => {
    test.skip(isLive, 'The menus list Suspend and Load older records, which depend on the backend’s capabilities and records');
    for (const [route, visible, collapsed] of [
      ['dns?tab=log', 'Refresh', ['Export CSV', 'DNS rules', 'Recording settings', 'Load older records']],
      ['logs', 'Clear', ['Export', 'Recording settings']],
      ['overview', 'Export state JSON', ['Reload', 'Suspend']]
    ] as const) {
      await page.goto(`/#/${route}`);
      const content = page.locator('.rp-content');
      const action = (name: string) => content.locator('button.rp-btn:not(.rp-narrow-only button)').filter({hasText: new RegExp(`^${name}$`), visible: true});
      await expect(action(visible)).toBeVisible();
      for (const name of collapsed) await expect(action(name)).toBeHidden();
      await content.getByRole('button', {name: 'More actions'}).click();
      await expect(page.getByRole('menu', {name: 'More actions'}).getByRole('menuitem').locator('[slot="label"]')).toHaveText([...collapsed]);
      await page.keyboard.press('Escape');
    }
    await page.goto('/#/logs');
    await expect(page.locator('.rp-table:visible [role=row]').nth(1)).toBeVisible();
    await page.locator('.rp-content').getByRole('button', {name: 'More actions'}).click();
    const download = page.waitForEvent('download');
    await page.getByRole('menuitem', {name: 'Export'}).click();
    expect((await download).suggestedFilename()).toMatch(/\.(json|jsonl|txt|log|csv)$/);
  });
});

for (const [width, columns] of [
  [360, 2],
  [390, 2],
  [1280, 2]
] as const)
  test.describe(`${width}px facts`, () => {
    test.use({viewport: {width, height: 800}});
    test(`the overview traffic counters use ${columns} columns`, async ({page}) => {
      await page.goto('/#/overview');
      const kv = page.locator('main .rp-kv:not(.inline)').nth(1);
      await expect(kv.locator('.v').first()).toBeVisible();
      const tops = await kv.locator(':scope > div').evaluateAll(cells => cells.map(cell => cell.getBoundingClientRect().top));
      expect(tops.filter(top => top === tops[0])).toHaveLength(columns);
    });
  });

test.describe('on a touch screen', () => {
  test.use({hasTouch: true, isMobile: true});
  test('a tap into a read-only source draws no caret or active line and shows the read-only notice', async ({page}) => {
    test.skip(isLive, 'The source and its path are the demo’s');
    await page.goto('/#/config?tab=source&source=src-generated');
    const editor = page.locator('.cm-content[aria-label="/var/lib/honk/generated/backup.dae"]');
    await expect(editor).toContainText('backup');
    await editor.tap();
    await expect(page.locator('.rp-toast.info', {hasText: 'This file is read-only'})).toBeVisible();
    await expect(page.locator('.cm-cursorLayer')).toHaveCount(0);
    await expect(page.locator('.cm-activeLine')).toHaveCount(0);
  });
});

async function expectReason(page: Page, button: ReturnType<Page['getByRole']>, reason: string) {
  await expect(button).toBeDisabled();
  const line = page.getByText(reason, {exact: true});
  await expect(line).toBeVisible();
  await expect(button).toHaveAccessibleDescription(reason);
  const rect = await box(line);
  expect(rect.x + rect.width).toBeLessThanOrEqual(390);
  return line;
}

test('the DNS cache says in view that the backend cannot clear or delete entries', async ({page}) => {
  test.skip(isLive, 'Requires DNS cache entries with flush and deletion capabilities disabled');
  const backend = await mockBackend(page);
  backend.capabilities.resources.dns_cache.flush = false;
  backend.capabilities.resources.dns_cache.delete_entry = false;
  await page.goto('/#/dns?tab=cache');
  await expectReason(page, page.getByRole('button', {name: 'Clear all cache', exact: true}), 'This backend does not support clearing the cache');
  const grid = page.getByRole('grid', {name: 'Cache', exact: true});
  const line = page.getByText('This backend does not support deleting cache entries', {exact: true});
  await expect(line).toBeVisible();
  expect((await box(line)).y).toBeLessThan((await box(grid)).y);
  await scrollTableToEnd(grid);
  await expectReason(page, grid.getByRole('button', {name: /^Delete the /}).first(), 'This backend does not support deleting cache entries');
});

test('the outbound mode keeps Apply disabled without a line until a mode is picked', async ({page}) => {
  await page.goto('/#/activity?view=widgets');
  const apply = page.locator('[data-instance="mode"]').getByRole('button', {name: 'Apply', exact: true});
  await expect(apply).toBeDisabled();
  await expect(page.getByText('No changes to apply', {exact: true})).toHaveCount(0);
  await page.getByRole('radiogroup', {name: 'Outbound mode'}).getByRole('radio', {name: 'Direct', exact: true}).click();
  await expect(apply).toBeEnabled();
});

test('a first run shows no profile actions until a backend is saved', async ({page}) => {
  test.skip(isLive, 'A live run starts from a saved profile');
  await page.goto('/#/settings');
  await expect(page.getByRole('button', {name: 'Use demo data', exact: true})).toBeVisible();
  for (const name of ['Add profile', 'Rename profile', 'Delete profile']) await expect(page.getByRole('button', {name, exact: true})).toHaveCount(0);
});

test('the route trace says what it lacks until a destination and port are given', async ({page}) => {
  await page.goto('/#/rules?tab=trace');
  const run = page.getByRole('button', {name: 'Run trace', exact: true});
  const line = await expectReason(page, run, 'Enter a domain or destination IP.');
  await page.getByLabel('Domain', {exact: true}).fill('example.com');
  await expect(line).toHaveCount(0);
  await expect(run).toHaveAccessibleDescription('Ports must be integers from 1 to 65535.');
  await page.getByRole('textbox', {name: 'Destination port', exact: true}).fill('443');
  await expect(run).toBeEnabled();
  await expect(page.getByText('Ports must be integers from 1 to 65535.', {exact: true})).toHaveCount(0);
});

for (const [width, columns] of [
  [390, 1],
  [440, 1],
  [1440, 5]
]) {
  test.describe(`${width}px node grids`, () => {
    test.use({viewport: {width, height: 900}, storage: {'doona-lang': 'zh-TW'}});
    test('a large group lines up with a small one and keeps its tiles off the scrollbar', async ({page}) => {
      test.skip(isLive, 'The groups and their names are the demo’s');
      await page.goto('/#/policies?group=gaming');
      await expect(page.getByRole('region', {name: 'gaming', exact: true}).locator('.rp-node').first()).toBeVisible();
      const large = page.getByRole('region', {name: 'backup'});
      await large.scrollIntoViewIfNeeded();
      await large.getByRole('button', {name: /^目前/}).click();
      const panel = large.locator('.rp-nodegrid');
      await expect(panel.locator('.rp-node').first()).toBeVisible();
      const m = await page.evaluate(() => {
        const panel = document.querySelector('[aria-label="backup"] .rp-nodegrid')!;
        const small = document.querySelector('[aria-label="gaming"] .rp-nodes')!;
        const edges = (tiles: NodeListOf<Element>) => {
          const boxes = [...tiles].map(t => t.getBoundingClientRect());
          const top = Math.min(...boxes.map(b => b.top));
          const row = boxes.filter(b => b.top === top);
          return {
            left: Math.min(...row.map(b => b.left)),
            right: Math.max(...row.map(b => b.right)),
            width: row[0].width,
            columns: row.length,
            row: row.map(b => ({left: b.left}))
          };
        };
        const range = document.createRange();
        const cut = [...document.querySelectorAll<HTMLElement>('.rp-node .n')].filter(n => {
          range.selectNodeContents(n);
          return range.getBoundingClientRect().width > n.clientWidth + 0.5;
        });
        const rect = panel.getBoundingClientRect();
        return {
          inner: rect.left + panel.clientLeft + panel.clientWidth,
          large: edges(panel.querySelectorAll('.rp-node')),
          small: edges(small.querySelectorAll('.rp-node')),
          cut: cut.map(n => n.textContent)
        };
      });
      expect(m.inner - m.large.right).toBeGreaterThanOrEqual(8);
      expect(m.large.columns).toBe(columns);
      expect(m.small.columns).toBe(Math.min(columns, 2));
      expect(Math.abs(m.large.width - m.small.width)).toBeLessThanOrEqual(1);
      for (const [index, tile] of m.small.row.entries()) expect(Math.abs(m.large.row[index].left - tile.left)).toBeLessThanOrEqual(columns === 1 ? 0.5 : 1);
      expect(m.cut).toEqual([]);
    });
  });
}

const pressCases: {name: string; width: number; route: string; target: string; open?: string}[] = [
  {name: 'button', width: 390, route: 'config', target: '.rp-content .rp-btn:not(.icon, .quiet, .rp-seg .rp-btn, [aria-current])'},
  {name: 'icon button', width: 390, route: 'overview', target: '.gm-top-ribbon .rp-btn.icon'},
  {name: 'tab', width: 390, route: 'config', target: '.rp-tab:not([data-selected])'},
  {name: 'segment', width: 390, route: 'rules', target: '.rp-seg .rp-btn:not([data-selected])'},
  {name: 'menu item', width: 390, route: 'overview', open: '.gm-top-ribbon button[aria-label="Language"]', target: '[role=menuitemradio].rp-item'},
  {name: 'list row', width: 390, route: 'connections?tab=list', target: '.rp-table [role=row][data-react-aria-pressable]'},
  {name: 'picker', width: 390, route: 'settings', target: '.rp-selectbtn:not([disabled])'}
];
for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test.describe(`a held press at 390px, ${reducedMotion} motion`, () => {
    test.use({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, reducedMotion});
    for (const c of pressCases) {
      test(`a ${c.name} shows its own rounded press`, async ({page, browserName}) => {
        await page.goto('/#/' + c.route);
        if (c.open) await page.locator(c.open).filter({visible: true}).first().tap();
        const target = page.locator(c.target).filter({visible: true}).first();
        await target.evaluate(el => el.scrollIntoView({block: 'center'}));
        const look = () =>
          target.evaluate(el => {
            const style = getComputedStyle(el);
            return {transform: style.transform, background: style.backgroundColor, radius: style.borderRadius};
          });
        await settle(page);
        const rest = await look();
        expect(await target.evaluate(el => getComputedStyle(el).getPropertyValue('-webkit-tap-highlight-color'))).toBe('rgba(0, 0, 0, 0)');
        const {x, y, width: w, height: h} = (await target.boundingBox())!;
        const at = {x: Math.round(x + (Math.min(x + w, 390) - x) / 2), y: Math.round(y + h / 2)};
        const cdp = browserName === 'chromium' ? await page.context().newCDPSession(page) : null;
        const touch = (type: string) =>
          page.evaluate(
            ({type, at}) => {
              const init = {bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: 'touch', isPrimary: true};
              const point = {clientX: at.x, clientY: at.y, button: 0, buttons: type === 'pointerdown' ? 1 : 0, width: 10, height: 10, pressure: 0.5};
              document.elementFromPoint(at.x, at.y)!.dispatchEvent(new PointerEvent(type, {...init, ...point}));
            },
            {type, at}
          );
        if (cdp) await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [at]});
        else await touch('pointerdown');
        await expect(target).toHaveAttribute('data-pressed');
        const sinks = c.name !== 'list row' && reducedMotion === 'no-preference';
        if (sinks) await expect.poll(async () => (await look()).transform).toContain('matrix3d');
        else await expect.poll(async () => (await look()).background).not.toBe(rest.background);
        const pressed = await look();
        if (!sinks) expect(pressed.transform).toBe(rest.transform);
        expect(pressed.radius).toBe(rest.radius);
        if (c.name !== 'list row') expect(pressed.radius).not.toBe('0px');
        if (cdp) await cdp.send('Input.dispatchTouchEvent', {type: 'touchCancel', touchPoints: []});
        else await touch('pointercancel');
        await expect(target).not.toHaveAttribute('data-pressed');
      });
    }
  });
}
