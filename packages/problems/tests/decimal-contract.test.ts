import test from 'node:test';
import assert from 'node:assert/strict';
import { math, validateAnswer, type AnswerSpec } from '../src/index';

test('zero-tolerance decimal answers reject values that collapse to the same binary float', async () => {
  const p = await math.generate({ skill: 'fractions.to-decimal', seed: 'review' });
  assert.equal(math.formatAnswer(p.answer), '1.4');
  assert.ok(math.validate(p, '1.40000000000000000').correct);
  for (const input of ['1.40000000000000001', '1.39999999999999999', '1.4000000000000001']) {
    assert.equal(math.validate(p, input).correct, false, input);
  }
  assert.equal(math.validate(p, '7/5').correct, false, 'Exact value still requires the requested decimal form.');
  const rounded: AnswerSpec = { kind: 'decimal', value: 1.234, precision: 2, absoluteTolerance: 0 };
  assert.ok(validateAnswer(rounded, '1.23').correct, 'Zero tolerance uses the public canonical decimal precision.');
  assert.equal(validateAnswer(rounded, '1.234').correct, false);
});

test('nonzero decimal tolerance retains the existing numeric comparison', () => {
  const answer: AnswerSpec = { kind: 'decimal', value: 1.4, precision: 2, absoluteTolerance: 0.0000001 };
  for (const input of ['1.4', '1.40000000000000001', '1.40000005']) assert.ok(validateAnswer(answer, input).correct, input);
  assert.equal(validateAnswer(answer, '1.400001').correct, false);
});

test('decimal family ASTs preserve the prompt operands in default MathML worksheets', async () => {
  const cases: [string, string[]][] = [
    ['decimals.multiply', ['0.12', '0.32']],
    ['decimals.divide', ['100.8950', '8.50']],
    ['decimals.subtract', ['9.06', '5.55']],
    ['decimals.round', ['7.629']],
  ];
  for (const [skill, operands] of cases) {
    const p = await math.generate({ skill, seed: 'review', difficulty: { maxNumber: 12 } });
    const expression = p.expression;
    assert.ok(expression.type === 'operation' || expression.type === 'call');
    const actual = expression.args.slice(0, operands.length).map(node => {
      assert.equal(node.type, 'number');
      return node.type === 'number' ? node.value : '';
    });
    assert.deepEqual(actual, operands, skill);
    const html = math.exportWorksheet([p]);
    const mathml = html.match(/<math\b[^>]*>([\s\S]*?)<\/math>/)?.[1];
    assert.ok(mathml, 'Default export must include mathematical content.');
    for (const value of operands) {
      assert.ok(p.statement.includes(value));
      assert.ok(p.latex.includes(value));
      assert.ok(mathml.includes(`<mn>${value}</mn>`));
    }
  }
});
