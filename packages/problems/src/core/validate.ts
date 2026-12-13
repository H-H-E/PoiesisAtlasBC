import { q, polyText } from './math';
import { parsePolynomial, parseRational, isExpandedPolynomial } from './parser';
import type { AnswerSpec, Problem, ValidationResult } from './types';

export function formatAnswer(answer: AnswerSpec): string {
  switch (answer.kind) {
    case 'rational': return answer.value;
    case 'decimal': return answer.value.toFixed(answer.precision);
    case 'tuple': return answer.values.join(', ');
    case 'set': return `{${answer.values.join(', ')}}`;
    case 'polynomial': return polyText(answer.coefficients, answer.variable);
    case 'matrix': return answer.rows.map(row => row.join(', ')).join('; ');
    case 'text': return answer.value;
  }
}
const normalizeText = (s: string, sensitive = false) => { const text = s.trim().replace(/\s+/g, ' '); return sensitive ? text : text.toLocaleLowerCase('en'); };
function splitList(input: string): string[] {
  let text = input.trim();
  const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
  const stack: string[] = []; let firstClose = -1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (pairs[c]) stack.push(pairs[c]);
    else if (')]}'.includes(c)) {
      if (stack.pop() !== c) throw new Error('Use matching brackets around the list.');
      if (!stack.length && firstClose < 0) firstClose = i;
    }
  }
  if (stack.length) throw new Error('Close each bracket.');
  if (pairs[text[0]] && firstClose === text.length - 1) text = text.slice(1, -1);
  const items = text.split(',').map(x => x.trim());
  if (items.some(x => !x) || items.length > 50) throw new Error('Separate each value with a comma.');
  return items;
}
export function validateAnswer(answer: AnswerSpec, input: string): ValidationResult {
  try {
    if (typeof input !== 'string' || !input.trim()) throw new Error('Enter an answer first.');
    if (input.length > 2048) throw new Error('Answer is too long.');
    let correct = false, normalized = input.trim();
    switch (answer.kind) {
      case 'rational': {
        const actual = parseRational(input);
        correct = actual.equals(answer.value); normalized = actual.toFraction();
        if (correct && answer.form === 'value' && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+))?$/.test(input.trim()) && !/^[+-]?\d+\s+\d+\s*\/\s*[1-9]\d*$/.test(input.trim())) return {correct:false,status:'incorrect',feedback:'The expression has the right value. Finish the calculation and enter a number or fraction.'};
        if (correct && answer.form === 'integer' && !/^[+-]?\d+$/.test(input.trim())) return { correct: false, status: 'incorrect', feedback: 'The value is right. Write it as an integer.' };
        if (correct && answer.form === 'reduced') {
          const written = input.trim().match(/^([+-]?\d+)(?:\s*\/\s*([1-9]\d*))?$/);
          if (!written || (written[2] && (q(written[1]).div(written[2]).d !== BigInt(written[2]) || (BigInt(written[2]) === 1n)))) return { correct: false, status: 'incorrect', feedback: 'The value is right. Write a fraction in lowest terms, or an integer if it simplifies to one.' };
        }
        break;
      }
      case 'decimal': {
        const parsed = parseRational(input), actual = Number(parsed); normalized = String(actual);
        if (!Number.isFinite(actual)) throw new Error('Enter a finite number.');
        // Zero tolerance requires exact equality to the displayed canonical decimal.
        // Positive tolerance retains the numeric comparison and its rounding-boundary epsilon.
        correct = answer.absoluteTolerance === 0
          ? parsed.equals(answer.value.toFixed(answer.precision))
          : Math.abs(actual - answer.value) <= answer.absoluteTolerance + Number.EPSILON * Math.max(1, Math.abs(answer.value));
        if (correct && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(input.trim())) return {correct:false,status:'incorrect',feedback:`Finish the calculation and enter a decimal rounded to ${answer.precision} places.`};
        break;
      }
      case 'tuple': {
        const actual = splitList(input).map(parseRational); normalized = actual.map(x => x.toFraction()).join(', ');
        correct = actual.length === answer.values.length && actual.every((x, i) => x.equals(answer.values[i])); break;
      }
      case 'set': {
        const actual = /^\s*(?:\{\s*\}|\[\s*\]|∅)\s*$/.test(input) ? [] : splitList(input).map(parseRational);
        const values = actual.map(x => x.toFraction());
        correct = new Set(values).size === values.length && values.length === answer.values.length && answer.values.every(v => actual.some(a => a.equals(v)));
        normalized = values.join(', '); break;
      }
      case 'polynomial': {
        const actual = parsePolynomial(input, answer.variable);
        const expected = answer.coefficients.map(v => q(v));
        while (expected.length > 1 && expected.at(-1)!.equals(0)) expected.pop();
        correct = actual.length === expected.length && actual.every((v, i) => v.equals(expected[i]));
        normalized = polyText(actual.map(v => v.toFraction()), answer.variable);
        if (correct && answer.form === 'expanded' && !isExpandedPolynomial(input, answer.variable)) return {correct:false,status:'incorrect',feedback:'The expression is equivalent. Expand the brackets and collect like terms to finish this task.'};
        break;
      }
      case 'matrix': {
        let rows: string[][];
        if (input.trim().startsWith('[[')) {
          const parsed: unknown = JSON.parse(input);
          if (!Array.isArray(parsed) || parsed.some(row => !Array.isArray(row))) throw new Error('Use rows separated by semicolons.');
          if (parsed.some(row => row.some((v: unknown) => !['number', 'string'].includes(typeof v)))) throw new Error('Matrix entries must be numbers or numeric strings.');
          rows = parsed.map(row => row.map(String));
        } else rows = input.split(';').map(splitList);
        if (rows.length > 12 || rows.some(row => row.length > 12)) throw new Error('Matrix is too large.');
        correct = rows.length === answer.rows.length && rows.every((row, i) => row.length === answer.rows[i].length && row.every((v, j) => parseRational(v).equals(answer.rows[i][j])));
        normalized = rows.map(row => row.join(', ')).join('; '); break;
      }
      case 'text': correct = [answer.value, ...answer.accepted].some(v => normalizeText(v, answer.caseSensitive) === normalizeText(input, answer.caseSensitive)); break;
    }
    return { correct, status: correct ? 'correct' : 'incorrect', feedback: correct ? 'Correct. Your answer checks out.' : 'Not quite. Check your working, or open a hint.', normalized };
  } catch (error) {
    return { correct: false, status: 'invalid', feedback: error instanceof Error && !/division|zero/i.test(error.message) ? error.message : 'Check the expression. Division by zero is undefined.' };
  }
}
export const validate = (problem: Problem, answer: string): ValidationResult => validateAnswer(problem.answer, answer);
