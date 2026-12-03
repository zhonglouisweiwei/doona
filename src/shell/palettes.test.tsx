import {expect, it} from 'vitest';
import {DEFAULT_PALETTE, isPaletteId, palettes} from './palettes';

it('locks doona to the single Ghost Matrix Neon-Synth HUD theme', () => {
  expect(palettes).toEqual([{id: 'ghost-matrix/neon'}]);
  expect(DEFAULT_PALETTE).toBe('ghost-matrix/neon');
  expect(isPaletteId('ghost-matrix/neon')).toBe(true);
  expect(isPaletteId('rose-pine/moon')).toBe(false);
  expect(isPaletteId('glass/clear')).toBe(false);
  expect(isPaletteId(null)).toBe(false);
});
