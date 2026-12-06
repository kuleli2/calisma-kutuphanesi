/** Day/night cycle maths (pure). A full day lasts DAY_LENGTH seconds. */
export const DAY_LENGTH = 600;

/** t in [0,1): 0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight. */
export function sunAngle(t: number): number {
  return t * Math.PI * 2;
}

/** 0 (night) .. 1 (day) brightness with soft twilight. */
export function daylight(t: number): number {
  const s = Math.sin(sunAngle(t));
  return Math.min(1, Math.max(0, (s + 0.15) / 0.45));
}

export function isNight(t: number): boolean {
  return daylight(t) < 0.3;
}
