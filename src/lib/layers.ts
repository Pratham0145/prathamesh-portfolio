/** The four home hues: tokens --layer-1 to --layer-4 in src/styles.css, reused in order past four. The space scene drifts through them along the flight. */
export const LAYER_TOKENS = ["--layer-1", "--layer-2", "--layer-3", "--layer-4"] as const;

/** The skill categories' hues: the four home hues plus two more (--skill-5, --skill-6), reused in order past six. */
export const SKILL_TOKENS = [...LAYER_TOKENS, "--skill-5", "--skill-6"] as const;

export function skillToken(index: number): string {
  const n = SKILL_TOKENS.length;
  return SKILL_TOKENS[((index % n) + n) % n] ?? SKILL_TOKENS[0];
}

export function layerToken(index: number): string {
  const n = LAYER_TOKENS.length;
  return LAYER_TOKENS[((index % n) + n) % n] ?? LAYER_TOKENS[0];
}

export interface LayerMix {
  /** Index of the hue the blend starts from. */
  from: number;
  /** Index of the hue it moves to. */
  to: number;
  /** 0 = all `from`, 1 = all `to`. */
  amount: number;
}

/**
 * Which hues are showing at a flight progress (0 to 1), for `hues` hues spread along it.
 * The start uses the first hue and the end the last; each hue holds around its stop and blends in between.
 */
export function layerMix(progress: number, hues: number): LayerMix {
  const last = Math.max(0, hues - 1);
  const position = Math.min(last, Math.max(0, progress * (hues + 1) - 1));
  const from = Math.min(last, Math.floor(position));
  const t = Math.min(1, Math.max(0, (position - from - 0.25) / 0.5));
  return { from, to: Math.min(last, from + 1), amount: t * t * (3 - 2 * t) };
}

/** The same blend as a CSS color, built from the layer tokens. */
export function layerColorCss(progress: number, hues: number): string {
  const { from, to, amount } = layerMix(progress, hues);
  const percent = Math.round(amount * 100);
  if (percent <= 0 || from === to) return `var(${layerToken(from)})`;
  if (percent >= 100) return `var(${layerToken(to)})`;
  return `color-mix(in oklab, var(${layerToken(to)}) ${percent}%, var(${layerToken(from)}))`;
}
