/** Limits a value to the inclusive range between a minimum and a maximum. */
export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
