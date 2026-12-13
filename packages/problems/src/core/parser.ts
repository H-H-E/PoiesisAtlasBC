import { q, type Fraction } from './math';
// Deliberately bounded grammar. No eval, Function constructor, property access, or arbitrary symbols.
export type Polynomial = Fraction[];
const ZERO = () => [q(0)];
function bounded(p: Polynomial): Polynomial {
  while (p.length > 1 && p[p.length - 1].equals(0)) p.pop();
  if (p.length > 13 || p.some(c => c.n.toString().length > 600 || c.d.toString().length > 600)) throw new Error('Expression is too large.');
  return p;
}
function add(a: Polynomial, b: Polynomial, subtract = false): Polynomial { return bounded(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => subtract ? (a[i] ?? q(0)).sub(b[i] ?? 0) : (a[i] ?? q(0)).add(b[i] ?? 0))); }
function multiply(a: Polynomial, b: Polynomial): Polynomial {
  if (a.length + b.length - 1 > 13) throw new Error('Maximum polynomial degree is 12.');
  const out = Array.from({ length: a.length + b.length - 1 }, () => q(0));
  a.forEach((x, i) => b.forEach((y, j) => { out[i + j] = out[i + j].add(x.mul(y)); }));
  return bounded(out);
}
export function parsePolynomial(input: string, variable: string | null = 'x'): Polynomial {
  if (typeof input !== 'string' || input.length > 512) throw new Error('Use an expression of at most 512 characters.');
  const source = input.trim().replaceAll('−', '-').replaceAll('×', '*').replaceAll('·', '*').replaceAll('÷', '/').replaceAll('²', '^2').replaceAll('³', '^3');
  if (!source) throw new Error('Enter an answer.');
  const tokens: string[] = [];
  const matcher = /\s*(\d+(?:\.\d*)?|\.\d+|[A-Za-z]|[()+\-*/^])/gy;
  let offset = 0;
  while (offset < source.length) {
    matcher.lastIndex = offset; const match = matcher.exec(source);
    if (!match || match[1].length > 64) throw new Error('Use numbers, arithmetic signs, parentheses, and the stated variable.');
    if (/^(?:\d|\.)/.test(match[1]) && /^(?:\d|\.)/.test(tokens.at(-1) ?? '')) throw new Error('Separate numbers with an arithmetic operator.');
    tokens.push(match[1]); offset = matcher.lastIndex;
    if (tokens.length > 128) throw new Error('Expression has too many terms.');
  }
  let at = 0, depth = 0;
  const peek = () => tokens[at];
  const primary = (): Polynomial => {
    if (++depth > 20) throw new Error('Expression has too many nested groups.');
    const token = tokens[at++]; let result: Polynomial;
    if (token === '(') { result = expression(); if (tokens[at++] !== ')') throw new Error('Close each parenthesis.'); }
    else if (/^(?:\d|\.)/.test(token ?? '')) result = [q(token)];
    else if (variable && token === variable) result = [q(0), q(1)];
    else throw new Error(variable ? `Use only the variable ${variable}.` : 'Use a numerical expression.');
    depth--; return result;
  };
  const power = (): Polynomial => {
    let base = primary();
    if (peek() === '^') {
      at++; const grouped = peek() === '('; if (grouped) at++;
      let sign = 1; if (peek() === '-' || peek() === '+') sign = tokens[at++] === '-' ? -1 : 1;
      const token = tokens[at++]; if (!/^\d+$/.test(token ?? '')) throw new Error('Use an integer exponent.');
      const exponent = sign * Number(token);
      if (Math.abs(exponent) > 12) throw new Error('Exponents must be between -12 and 12.');
      if (grouped && tokens[at++] !== ')') throw new Error('Close the exponent parenthesis.');
      if (exponent === 0 && base.length === 1 && base[0].equals(0)) throw new Error('0^0 is undefined here.');
      if (exponent < 0) { if (base.length !== 1) throw new Error('Negative powers of variables are not supported.'); base = [base[0].pow(exponent)]; }
      else { let result = [q(1)]; for (let i = 0; i < exponent; i++) result = multiply(result, base); base = result; }
    }
    return bounded(base);
  };
  const unary = (): Polynomial => { if (peek() === '+') { at++; return unary(); } if (peek() === '-') { at++; return unary().map(x => x.neg()); } return power(); };
  const term = (): Polynomial => {
    let result = unary();
    while (at < tokens.length) {
      const token = peek(); const implicit = token === '(' || token === variable || /^(?:\d|\.)/.test(token ?? '');
      if (token !== '*' && token !== '/' && !implicit) break;
      if (!implicit) at++;
      const right = unary();
      if (token === '/') { if (right.length !== 1) throw new Error('Division by a polynomial is not supported.'); result = bounded(result.map(x => x.div(right[0]))); }
      else result = multiply(result, right);
    }
    return result;
  };
  const expression = (): Polynomial => { let result = term(); while (peek() === '+' || peek() === '-') { const subtract = tokens[at++] === '-'; result = add(result, term(), subtract); } return result; };
  const result = expression(); if (at !== tokens.length) throw new Error('Check the expression syntax.'); return bounded(result);
}
export function parseRational(input: string): Fraction {
  // A space-separated mixed number is intentional; ordinary whitespace remains whitespace.
  if (input.length > 512) throw new Error('Use an expression of at most 512 characters.');
  const mixed = input.trim().match(/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const part = q(mixed[2]).div(mixed[3]);
    if (!part.lt(1) || mixed[3] === '0') throw new Error('Use a proper fraction in a mixed number.');
    return q(mixed[1]).abs().add(part).mul(mixed[1].startsWith('-') ? -1 : 1);
  }
  const result = parsePolynomial(input, null); return result[0];
}


/** Check a requested presentation form after exact coefficient equivalence is known. */
export function isExpandedPolynomial(input: string, variable: string): boolean {
  let source = input.trim().replaceAll('−', '-');
  // Harmless parentheses around the entire answer do not change expanded form.
  while (source.startsWith('(')) {
    let depth = 0, close = -1;
    for (let i = 0; i < source.length; i++) { if (source[i] === '(') depth++; if (source[i] === ')' && --depth === 0) { close = i; break; } }
    if (close !== source.length - 1) break;
    source = source.slice(1, -1).trim();
  }
  let depth = 0, termStart = 0; const terms: string[] = [];
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (depth > 0 && c === variable) return false;
    if (depth === 0 && i > termStart && (c === '+' || c === '-') && !'*/^'.includes(source.slice(0, i).trim().at(-1) ?? '')) { terms.push(source.slice(termStart, i)); termStart = i; }
  }
  terms.push(source.slice(termStart));
  const powers = new Set<number>();
  for (const term of terms) {
    if (term.split(variable).length > 2) return false;
    const coefficients = parsePolynomial(term, variable);
    const nonzero = coefficients.flatMap((v, i) => v.equals(0) ? [] : [i]);
    if (nonzero.length > 1 || (nonzero.length === 1 && powers.has(nonzero[0]))) return false;
    if (nonzero.length) powers.add(nonzero[0]);
  }
  return true;
}
