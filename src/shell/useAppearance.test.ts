import {afterEach, expect, it, vi} from 'vitest';
import {createElement} from 'react';
import {renderToString} from 'react-dom/server';
import {readSettings} from './preferences';
import {applyAppearance, useAppearance} from './useAppearance';

afterEach(() => vi.unstubAllGlobals());

it('locks Ghost Matrix dark appearance and persists wordmark and display toggles', () => {
  const dataset: Record<string, string> = {};
  vi.stubGlobal('document', {documentElement: {dataset}});
  applyAppearance('gradient');
  expect(dataset).toEqual({
    scheme: 'dark',
    family: 'ghost-matrix',
    flavour: 'neon',
    wordmark: 'gradient'
  });

  const stored = new Map<string, string>();
  const storage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => {
      stored.set(key, value);
    },
    removeItem: vi.fn()
  };
  vi.stubGlobal('localStorage', storage);
  let appearance!: ReturnType<typeof useAppearance>;
  function Probe() {
    appearance = useAppearance(readSettings(storage));
    return null;
  }
  const render = () => renderToString(createElement(Probe));
  render();
  expect(appearance.wordmark).toBe('gradient');
  appearance.pickWordmark('plain');
  expect(readSettings(storage).wordmark).toBe('plain');
  appearance.pickSparklines(false);
  expect(readSettings(storage).sparklines).toBe(false);
  appearance.pickCountryFlags(false);
  expect(readSettings(storage).countryFlags).toBe(false);
});
