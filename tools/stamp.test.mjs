import {runInNewContext} from 'node:vm';
import {expect, it} from 'vitest';
import {LANGS, LOCALE} from '../src/i18n';
import {pageDirection, rtlScripts, textDirection} from '../src/i18n/direction';
import {negotiationCases} from '../src/i18n/negotiation.test-cases';
import {stampScript} from './stamp.mjs';

const stamp = stampScript({
  locales: LOCALE,
  referenceLocale: LOCALE.en,
  rtlScripts
});

const prepaint = (stored, intl, tags = []) => {
  const document = {documentElement: {dataset: {}, lang: '', dir: ''}};
  const context = {
    document,
    navigator: {languages: tags, language: tags[0] ?? ''},
    localStorage: {getItem: key => stored[key] ?? null, setItem: (key, value) => (stored[key] = value), removeItem: key => delete stored[key]}
  };
  runInNewContext(stamp, intl ? {...context, Intl: intl} : context);
  return document.documentElement;
};

it('always stamps the Ghost Matrix dark theme regardless of legacy stored palette or scheme values', () => {
  for (const legacy of ['rose-pine/moon', 'glass/glass', 'catppuccin/mocha', null]) {
    expect(prepaint({'doona-palette': legacy, 'doona-scheme': 'light', 'doona-lang': 'en'})).toEqual({
      dataset: {scheme: 'dark', family: 'ghost-matrix', flavour: 'neon', wordmark: 'gradient'},
      lang: 'en-US',
      dir: 'ltr'
    });
  }
  expect(prepaint({'doona-wordmark': 'plain', 'doona-lang': 'zh-CN'})).toEqual({
    dataset: {scheme: 'dark', family: 'ghost-matrix', flavour: 'neon', wordmark: 'plain'},
    lang: 'zh-CN',
    dir: 'ltr'
  });
});

it('stamps the language and direction the app sets for every language', () => {
  for (const [lang] of LANGS) expect(prepaint({'doona-lang': lang})).toMatchObject({lang: LOCALE[lang], dir: textDirection(LOCALE[lang])});
});

it('stamps the browser language when no supported language was saved', () => {
  for (const {tags, lang} of negotiationCases)
    for (const saved of [null, 'unsupported', 'constructor', '__proto__']) expect(prepaint({'doona-lang': saved}, undefined, tags).lang).toBe(LOCALE[lang]);
});

it('reads the direction from the text info, or else from the likely script', () => {
  const engine = (info, script) => ({
    Locale: class {
      textInfo = info;
      maximize = () => ({script});
    }
  });
  expect(prepaint({}, engine({direction: 'rtl'}, 'Latn')).dir).toBe('rtl');
  expect(prepaint({}, engine({direction: 'ltr'}, 'Arab')).dir).toBe('ltr');
  expect(prepaint({}, engine(undefined, 'Arab')).dir).toBe('rtl');
  expect(prepaint({}, engine(undefined, 'Hebr')).dir).toBe('rtl');
  expect(prepaint({}, engine(undefined, 'Hant')).dir).toBe('ltr');
  expect(prepaint({}, {}).dir).toBe('ltr');
});

it('stamps the mirrored layout right to left in every language before first paint', () => {
  for (const [lang] of LANGS) {
    const html = prepaint({'doona-lang': lang, 'doona-mirror': 'on'});
    expect(html).toMatchObject({lang: LOCALE[lang], dir: pageDirection(LOCALE[lang], true)});
    expect(html.dataset.mirror).toBe('');
  }
  expect(prepaint({'doona-mirror': 'on'}, {}).dir).toBe('rtl');
  for (const value of ['off', 'true', '', null]) {
    const html = prepaint({'doona-lang': 'en', 'doona-mirror': value});
    expect(html.dir).toBe('ltr');
    expect(html.dataset).not.toHaveProperty('mirror');
  }
});
