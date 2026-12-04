/**
 * Peak absolute amplitude of a block of PCM samples (-1..1).
 */
export function peakOf(samples: ArrayLike<number>): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i]);
    if (v > peak) peak = v;
  }
  return peak;
}

/**
 * Below this peak a take is treated as silence. Real microphones always
 * pick up some room noise (about 0.01 and up); a muted input reads 0.
 */
export const SILENCE_PEAK = 0.001;

export function isSilentTake(peak: number): boolean {
  return peak < SILENCE_PEAK;
}
