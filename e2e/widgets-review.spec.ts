import {test, expect, mockBackend} from './fixtures';

test('a dashboard key-value metric two thirds wide or wider lists its statistics beside its readings', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 1000});
  await mockBackend(page);
  const items = [
    {id: 'speed', form: 'kv', size: 'medium', width: 'full'},
    {id: 'memory', form: 'kv', size: 'medium', width: '2/3'},
    {id: 'cpu', form: 'kv', size: 'medium', width: '1/2'}
  ];
  await page.addInitScript(value => localStorage.setItem('doona-dashboard', value), JSON.stringify({version: 3, sections: [{id: 'extensions', items}]}));
  await page.goto('/#/activity?view=widgets');
  const cell = (id: string) => page.locator(`.rp-dashboard-cell[data-instance="${id}"]`);
  for (const [id, facts] of [
    ['speed', 4],
    ['memory', 4]
  ] as const) {
    const strip = cell(id).locator('.rp-chart-stats > .rp-facts');
    await expect(strip).toBeVisible();
    await expect(strip.locator('dt')).toHaveCount(facts);
    const readings = await cell(id).locator('.rp-chart-stats > :first-child').boundingBox();
    expect((await strip.boundingBox())!.x).toBeGreaterThanOrEqual(readings!.x + readings!.width);
  }
  await expect(cell('memory').getByRole('meter')).toBeVisible();
  // Half a row keeps the readings alone.
  await expect(cell('cpu').locator('.rp-kv')).toBeVisible();
  await expect(cell('cpu').locator('.rp-facts')).toHaveCount(0);
});

test('ranking instances retain independent device and domain selections', async ({page}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('ranking-seeded')) return;
    sessionStorage.setItem('ranking-seeded', '1');
    localStorage.setItem(
      'doona-dashboard',
      JSON.stringify({
        version: 1,
        original: false,
        items: [
          {id: 'ranking', size: 'medium', form: 'ranked', by: 'domain'},
          {id: 'ranking', instance: 'second', size: 'medium', form: 'ranked', by: 'dev'}
        ]
      })
    );
  });
  await page.goto('/#/activity?view=widgets');
  const first = page.locator('[data-instance="ranking"]');
  const second = page.locator('[data-instance="second"]');
  await expect(first.getByRole('radio', {name: 'Domains', exact: true})).toBeChecked();
  await expect(second.getByRole('radio', {name: 'Devices', exact: true})).toBeChecked();
  await first.getByRole('radio', {name: 'Devices', exact: true}).click();
  await second.getByRole('radio', {name: 'Domains', exact: true}).click();
  await page.reload();
  await expect(first.getByRole('radio', {name: 'Devices', exact: true})).toBeChecked();
  await expect(second.getByRole('radio', {name: 'Domains', exact: true})).toBeChecked();
});
