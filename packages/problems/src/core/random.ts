import alea from 'seedrandom/lib/alea.js';
import type { Random } from './types';
/** Alea from seedrandom, used locally: this never patches Math.random. */
export function createRandom(seed: string): Random {
  const next = alea(seed);
  const int = (min: number, max: number): number => {
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max || max - min > 0xffffffff - 1) throw new RangeError('Invalid integer sampling range.');
    // Rejection of the incomplete uint32 tail avoids modulo bias. Bounded ranges are small.
    const span = max - min + 1;
    const limit = 0x100000000 - (0x100000000 % span);
    let sample: number;
    do sample = next.int32() >>> 0; while (sample >= limit);
    return min + sample % span;
  };
  return {
    float: () => next(), int,
    nonzero(min, max) {
      if (min > max || (min === 0 && max === 0)) throw new RangeError('Range must contain a nonzero integer.');
      if (min > 0 || max < 0) return int(min, max);
      const value = int(min, max - 1); return value >= 0 ? value + 1 : value;
    },
    bool: () => int(0, 1) === 1,
    pick<T>(values: readonly T[]): T { if (!values.length) throw new RangeError('Cannot sample an empty list.'); return values[int(0, values.length - 1)]; },
    shuffle<T>(values: readonly T[]): T[] { const result = [...values]; for (let i = result.length - 1; i > 0; i--) { const j = int(0, i); [result[i], result[j]] = [result[j], result[i]]; } return result; }
  };
}
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${stableStringify((value as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(value);
}
export function shortHash(value: string): string {
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < value.length; i++) { a = Math.imul(a ^ value.charCodeAt(i), 0x01000193); b = Math.imul(b ^ value.charCodeAt(i), 0x85ebca6b); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
