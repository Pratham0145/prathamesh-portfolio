export interface ScenePalette {
  ink: string;
  accent: string;
  alert: string;
  dim: string;
  /** The four home hues (the --layer-N tokens), in order. */
  layers: string[];
  /** The skill categories' hues, in order: the home hues plus two more. */
  skills: string[];
}

/** The palette with its accent swapped for hue `index` (reused in order past the last). */
export function layerPalette(palette: ScenePalette, index: number): ScenePalette {
  const n = palette.layers.length;
  return n
    ? { ...palette, accent: palette.layers[((index % n) + n) % n] ?? palette.accent }
    : palette;
}
