import Fraction from 'fraction.js';
import type { MathNode } from './types';
export { Fraction };
export type RationalInput = string | number | bigint | Fraction;
export const q = (v: RationalInput, denominator?: string | number | bigint): Fraction => denominator === undefined ? new Fraction(v) : new Fraction(v).div(new Fraction(denominator));
export const rat = (v: RationalInput): string => q(v).toFraction();
export function gcd(a: number, b: number): number { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }
export function lcm(a: number, b: number): number { return a === 0 || b === 0 ? 0 : Math.abs(a / gcd(a, b) * b); }
export const num = (v: RationalInput): MathNode => ({ type: 'number', value: rat(v) });
export const op = (operator: '+' | '-' | '*' | '/' | '^' | '=' | '<' | '>', ...args: MathNode[]): MathNode => ({ type: 'operation', operator, args });
export function polyText(coeffs: (string | number)[], variable = 'x'): string {
  const result: string[] = [];
  for (let i = coeffs.length - 1; i >= 0; i--) {
    const c = q(coeffs[i]); if (c.equals(0)) continue;
    const magnitude = c.abs().toFraction();
    const term = i === 0 ? magnitude : `${magnitude === '1' ? '' : magnitude.includes('/') ? `(${magnitude})*` : magnitude}${variable}${i === 1 ? '' : `^${i}`}`;
    result.push(`${result.length ? c.s < 0n ? ' - ' : ' + ' : c.s < 0n ? '-' : ''}${term}`);
  }
  return result.join('') || '0';
}
export function polyLatex(coeffs: (string | number)[], variable = 'x'): string {
  const result: string[] = [];
  for (let i = coeffs.length - 1; i >= 0; i--) {
    const c = q(coeffs[i]); if (c.equals(0)) continue;
    const term = i === 0 ? c.abs().toLatex() : `${c.abs().equals(1) ? '' : c.abs().toLatex()}${variable}${i > 1 ? `^{${i}}` : ''}`;
    result.push(`${result.length ? c.s < 0n ? ' - ' : ' + ' : c.s < 0n ? '-' : ''}${term}`);
  }
  return result.join('') || '0';
}
