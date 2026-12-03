// Doona runs a single dark-only holographic theme: Ghost Matrix Neon-Synth HUD.
export const palettes = [{id: 'ghost-matrix/neon'}] as const;

export type PaletteId = (typeof palettes)[number]['id'];
export const DEFAULT_PALETTE: PaletteId = 'ghost-matrix/neon';

export function isPaletteId(value: string | null): value is PaletteId {
  return value === DEFAULT_PALETTE;
}
