import {expect, isLive, test} from './fixtures';
import {version} from '../mock/fixtures';

test.use({storage: {'doona-lang': 'en'}});
test.skip(isLive, 'The facts and the state are the demo backend’s');

const engine = `${version.engine.name} ${version.engine.version}`;

test('the backend indicator shows the facts, opens About doona and closes on Escape', async ({page}) => {
  await page.goto('/#/activity');
  const indicator = page.locator('.gm-top-ribbon').getByRole('button', {name: `Backend: ${engine}, Connected`});
  await expect(indicator).toContainText(engine);
  await expect(page.locator('.gm-top-ribbon a[href*="github"]')).toHaveCount(0);
  await indicator.click();
  const popover = page.getByRole('dialog', {name: engine});
  for (const fact of ['Connected', 'API', 'Build', 'Backend URL', 'Built-in demo data']) await expect(popover).toContainText(fact);
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  await expect(indicator).toBeFocused();

  await indicator.click();
  await popover.getByRole('button', {name: 'About doona'}).click();
  const about = page.getByRole('dialog', {name: 'About doona'});
  await expect(about).toContainText('doona talks only to the backend you connect it to. It collects no data and sends nothing anywhere else.');
  await expect(popover).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(about).toBeHidden();
});

test('on a narrow viewport the top ribbon keeps Settings reachable directly', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/#/activity');
  await expect(page.locator('.gm-top-ribbon .gm-telemetry-pill')).toBeHidden();
  await page.locator('.gm-top-ribbon a[href="#/settings"]').click();
  await expect(page).toHaveURL(/#\/settings$/);
  await expect(page.locator('#settings-backend')).toBeVisible();
});

test('Edit backend closes the popover and opens the backend card in Settings', async ({page}) => {
  await page.goto('/#/activity');
  await page
    .locator('.gm-top-ribbon')
    .getByRole('button', {name: `Backend: ${engine}, Connected`})
    .click();
  const popover = page.getByRole('dialog', {name: engine});
  await popover.getByRole('link', {name: 'Edit backend'}).click();
  await expect(popover).toBeHidden();
  await expect(page).toHaveURL(/#\/settings\?card=backend/);
  await expect(page.locator('#settings-backend')).toBeInViewport();
});
