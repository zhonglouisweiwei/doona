import {expect, test} from './fixtures';
import type {PaletteId} from '../src/shell/palettes';

// Single Ghost Matrix Neon-Synth HUD dark palette contrast verification.
const palettes = {
  'ghost-matrix/neon': 1
} satisfies Record<PaletteId, 0 | 1>;
const roles = ['accent', 'negative', 'notice', 'positive', 'info'];

test('accent, status and secondary text and text on accent, success, error and notice fills reach 4.5:1 in Ghost Matrix dark mode', async ({page}) => {
  await page.goto('/#/activity');
  const failures: string[] = [];
  for (const [palette, checked] of Object.entries(palettes)) {
    if (!checked) continue;
    const scheme = 'dark';
    const {ratios, faded} = await page.evaluate(
      ([palette, scheme, roles]) => {
        const [family, flavour] = palette.split('/');
        Object.assign(document.documentElement.dataset, {family, flavour, scheme});
        const rgb = (value: string) => {
          const probe = document.createElement('i');
          probe.style.color = value;
          document.body.append(probe);
          const color = getComputedStyle(probe).color;
          probe.remove();
          const channels = color.match(/[\d.]+/g)!.map(Number);
          return color.startsWith('color(') ? channels.map((channel, i) => (i < 3 ? channel * 255 : channel)) : channels;
        };
        const over = (value: number[], below: number[]) => {
          const [r, g, b, a = 1] = value;
          return [r, g, b].map((channel, i) => channel * a + below[i] * (1 - a));
        };
        const luminance = (channels: number[]) => {
          const [r, g, b] = channels.map(c => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const pair = (fg: string, bg: string, page: string) => {
          const below = over(rgb(bg), rgb(page));
          const [hi, lo] = [luminance(over(rgb(fg), below)), luminance(below)].sort((x, y) => y - x);
          return (hi + 0.05) / (lo + 0.05);
        };
        const ratio = (fg: string, bg: string) => pair(fg, bg, 'var(--rp-base)');
        const tile = (fg: string, bg: string) => Math.min(pair(fg, bg, 'var(--rp-base)'), pair(fg, bg, 'var(--rp-surface)'));
        const on = (fg: string) => ({
          base: ratio(fg, 'var(--rp-base)'),
          surface: ratio(fg, 'var(--rp-surface)'),
          tile: tile(fg, 'var(--rp-overlay)'),
          'selected tile': tile(fg, 'var(--rp-selected)')
        });
        const each = (name: string, values: Record<string, number>) =>
          Object.entries(values).map(([ground, value]): [string, number] => [`${name} on ${ground}`, value]);
        const subtle = on('var(--rp-subtle-text, transparent)');
        const faded = roles.filter(
          role =>
            Math.min(ratio(`var(--rp-${role})`, 'var(--rp-base)'), ratio(`var(--rp-${role})`, 'var(--rp-surface)')) >= 4.5 &&
            rgb(`var(--rp-${role}-text)`).join() !== rgb(`var(--rp-${role})`).join()
        );
        const ratios = {
          ...Object.fromEntries(
            roles.flatMap(role => {
              const page = on(`var(--rp-${role}-text, transparent)`);
              const tiled = on(`var(--rp-${role}-tile-text, transparent)`);
              return each(`${role} text`, {base: page.base, surface: page.surface, tile: tiled.tile, 'selected tile': tiled['selected tile']});
            })
          ),
          'subtle text on base': ratio('var(--rp-subtle)', 'var(--rp-base)'),
          'subtle text on surface': ratio('var(--rp-subtle)', 'var(--rp-surface)'),
          'subtle text on tile': subtle.tile,
          'subtle text on selected tile': subtle['selected tile'],
          'text on accent': ratio('var(--rp-on-accent)', 'var(--rp-accent)'),
          'text on positive': ratio('var(--rp-on-positive, transparent)', 'var(--rp-positive)'),
          'text on negative': ratio('var(--rp-on-negative, transparent)', 'var(--rp-negative)'),
          'text on notice': ratio('var(--rp-on-notice, transparent)', 'var(--rp-notice)'),
          'code string on base': ratio('var(--rp-code-string, transparent)', 'var(--rp-base)'),
          'code string on surface': ratio('var(--rp-code-string, transparent)', 'var(--rp-surface)'),
          ...Object.fromEntries(each('text', on('var(--rp-text)')))
        };
        return {ratios, faded};
      },
      [palette, scheme, roles] as const
    );
    for (const role of faded) failures.push(`${palette} ${scheme} ${role} text lost its colour on the page`);
    for (const [pair, value] of Object.entries(ratios)) if (value < 4.5) failures.push(`${palette} ${scheme} ${pair}: ${value.toFixed(2)}`);
  }
  expect(failures).toEqual([]);
});

test('the warning toast takes the text colour of the info toast in Ghost Matrix', async ({page}) => {
  await page.goto('/#/activity');
  const differing = await page.evaluate(palettes => {
    const colour = (className: string) => {
      const toast = document.createElement('div');
      toast.className = `rp-toast ${className}`;
      document.body.append(toast);
      const {color} = getComputedStyle(toast);
      toast.remove();
      return color;
    };
    return palettes.flatMap(palette => {
      const [family, flavour] = palette.split('/');
      Object.assign(document.documentElement.dataset, {family, flavour, scheme: 'dark'});
      const [warning, info] = [colour('warning'), colour('info')];
      return warning === info ? [] : [`${palette} dark: ${warning} against ${info}`];
    });
  }, Object.keys(palettes));
  expect(differing).toEqual([]);
});

test('lines and quiet fills show on a card, and chart marks reach 3:1, in Ghost Matrix', async ({page}) => {
  await page.goto('/#/activity');
  const failures: string[] = [];
  for (const [palette, checked] of Object.entries(palettes)) {
    if (!checked) continue;
    const scheme = 'dark';
    const ratios = await page.evaluate(
      ([palette, scheme]) => {
        const [family, flavour] = palette.split('/');
        Object.assign(document.documentElement.dataset, {family, flavour, scheme});
        const rgb = (value: string) => {
          const probe = document.createElement('i');
          probe.style.color = value;
          document.body.append(probe);
          const color = getComputedStyle(probe).color;
          probe.remove();
          const channels = color.match(/[\d.]+/g)!.map(Number);
          return color.startsWith('color(') ? channels.map((channel, i) => (i < 3 ? channel * 255 : channel)) : channels;
        };
        const luminance = (value: number[], below: number[]) => {
          const [r, g, b, a = 1] = value;
          const [lr, lg, lb] = [r, g, b]
            .map((channel, i) => (channel * a + below[i] * (1 - a)) / 255)
            .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
          return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
        };
        const on = (token: string, ground = '--rp-surface') => {
          const below = rgb(`var(${ground})`);
          const [hi, lo] = [luminance(rgb(`var(${token})`), below), luminance(below, below)].sort((x, y) => y - x);
          return (hi + 0.05) / (lo + 0.05);
        };
        return {line: on('--rp-line'), fill: on('--rp-fill'), mark: on('--rp-subtle'), 'mark on base': on('--rp-subtle', '--rp-base')};
      },
      [palette, scheme] as const
    );
    for (const [token, value] of Object.entries(ratios))
      if (value < (token.startsWith('mark') ? 3 : 1.1)) failures.push(`${palette} ${scheme} ${token}: ${value.toFixed(3)}`);
  }
  expect(failures).toEqual([]);
});
