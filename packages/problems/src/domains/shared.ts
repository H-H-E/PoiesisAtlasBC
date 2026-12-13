import Fraction from 'fraction.js';
import { advancedCatalog } from '../catalog/advanced';
import type { AnswerSpec, GeneratorContext, MathNode, ProblemDraft, Provenance, SkillDefinition } from '../core/types';
export const Q = (n: string | number | bigint, d?: string | number | bigint): Fraction => d === undefined ? new Fraction(n) : new Fraction(n).div(new Fraction(d));
export const str = (n: string | number | bigint | Fraction): string => new Fraction(n).toFraction();
export const rational = (n: string | number | bigint | Fraction): AnswerSpec => ({ kind: 'rational', value: str(n), form: 'value' });
export const tuple = (v: Array<string | number | Fraction>): AnswerSpec => ({ kind:'tuple', values: v.map(str) });
export const set = (v: Array<string | number>): AnswerSpec => ({ kind:'set', values: [...new Set(v.map(str))] });
export const polynomial = (v: Array<string | number | Fraction>, form?: 'expanded'): AnswerSpec => ({ kind:'polynomial', coefficients: v.map(str), variable:'x', ...(form ? {form} : {}) });
export const numberNode = (v: string | number): MathNode => ({ type:'number', value:String(v) });
export const variable: MathNode = {type:'symbol', name:'x'};
export const operation = (operator: '+' | '-' | '*' | '/' | '^' | '=' | '<' | '>', ...args: MathNode[]): MathNode => ({ type:'operation', operator,args });
export const dataNode = (v: unknown): MathNode => {
  if(Array.isArray(v))return {type:'list',items:v.map(dataNode)};
  if(typeof v==='number'&&Number.isFinite(v))return numberNode(v);
  if(typeof v==='string'&&/^-?\d+(?:\/\d+)?$/.test(v))return numberNode(v);
  if(typeof v==='boolean')return {type:'symbol',name:String(v)};
  return {type:'text',value:String(v)};
};
export function define(id:string, generate:SkillDefinition['generate']): SkillDefinition {
  const meta=advancedCatalog.find(s=>s.id===id);
  if (!meta) throw new Error(`No descriptor for ${id}`);
  return {...meta,version:'1.0.0',generate(context) { const result=generate(context); return {...result, expression:semanticExpression(id,result.params)}; }};
}
export function signed(c:GeneratorContext, min=1, max=c.max):number {
  const v=c.rng.int(min,max);
  const negative=c.rng.bool();
  return v === 0 ? 0 : c.difficulty.allowNegatives && negative ? -v : v;
}
export function draft(statement:string, latex:string, answer:AnswerSpec, params:Record<string,unknown>, hints:string[], solution: Array<string | {text:string;latex?:string}>, extra:Partial<ProblemDraft>={}): ProblemDraft {
  return {statement,latex,answer,params,hints,solution:solution.map(s=>typeof s==='string'?{text:s}:s),expression:{type:'list',items:Object.values(params).map(dataNode)},...extra};
}
export function poly(coeffs:Array<number|string|Fraction>, variableName='x', latex=false): string {
  const terms:string[]=[];
  for(let i=coeffs.length-1;i>=0;i--){
    const v=new Fraction(coeffs[i]);
    if(v.equals(0))continue;
    const neg=v.compare(0)<0, a=v.abs(), f=a.toFraction();
    const scalar=latex && a.d!==1n?`\\frac{${a.n}}{${a.d}}`:f;
    const coefficient=a.equals(1)?'':(!latex&&a.d!==1n?`(${scalar})*`:scalar);
    const body=i===0?scalar:`${coefficient}${variableName}${i>1?(latex?`^{${i}}`:`^${i}`):''}`;
    terms.push(`${terms.length?(neg?' - ':' + '):(neg?'-':'')}${body}`);
  }
  return terms.join('')||'0';
}
export const matrixLatex=(a:Array<Array<string|number>>) => `\\begin{pmatrix}${a.map(row=>row.join('&')).join('\\\\')}\\end{pmatrix}`;
export const adopted=(file:string,fn:string): Provenance[] => [{kind:'adapted',source:`https://github.com/lukew3/mathgenerator/blob/b3c584db4bdcf9f1ceb4cf8bf915ee838225f9f0/mathgenerator/${file}.py`,note:`MIT: Luke Weiler (2021), ${fn}. Seeded TypeScript port with bounded parameters, exact answers, structured output and independent tests; see THIRD_PARTY_NOTICES.md.`}];
export function choose(n:number,k:number):bigint {let v=1n;for(let i=1;i<=k;i++)v=v*BigInt(n-i+1)/BigInt(i);return v;}
export function evaluate(coeffs:number[],x:number):Fraction {return coeffs.reduceRight((sum,a)=>sum.mul(x).add(a),Q(0));}
export function coefficients(c:GeneratorContext):number[]{const d=c.difficulty.degree??3; if(d<1||d>6||!Number.isInteger(d))throw new RangeError('degree must be an integer from 1 to 6'); return Array.from({length:d+1},()=>signed(c));}

export const symbolNode=(name:string):MathNode=>({type:'symbol',name});
export const callNode=(fn:string,...args:MathNode[]):MathNode=>({type:'call',fn,args});
export function polynomialNode(coeff:Array<string|number>,variableName='x'):MathNode {
  const terms=coeff.map((v,i)=>i===0?numberNode(v):operation('*',numberNode(v),i===1?symbolNode(variableName):operation('^',symbolNode(variableName),numberNode(i))));
  return terms.length===1?terms[0]:operation('+',...terms);
}
/** A mathematical expression tree built from the stated data. It is deliberately
 * independent of the generated answer, so renderers need not parse prose or TeX. */
function semanticExpression(id:string,p:Record<string,any>):MathNode {
  const n=numberNode,s=symbolNode,o=operation,f=callNode;
  const list=(v:any[])=>({type:'list' as const,items:v.map(dataNode)});
  const matrix=(v:number[][]):MathNode=>({type:'matrix',rows:v.map(row=>row.map(n))});
  const evalAt=(coeff:number[],x:number)=>f('evaluate',polynomialNode(coeff),s('x'),n(x));
  const equation=(a:number,b:number,right:number|string)=>o('=',polynomialNode([b,a]),n(right));
  switch(id){
    case 'algebra.linear-equations.two-step':return equation(p.a,p.b,p.rhs);
    case 'algebra.linear-equations.both-sides':return o('=',polynomialNode([p.b,p.a]),polynomialNode([p.e,p.d]));
    case 'algebra.quadratics.real-roots':return o('=',polynomialNode(p.coeff),n(0));
    case 'algebra.polynomials.expand-product':return o('*',polynomialNode([p.b,p.a]),polynomialNode([p.e,p.d]));
    case 'algebra.polynomials.evaluate':return evalAt(p.coeff,p.x);
    case 'algebra.systems.two-variable':return {type:'list',items:p.matrix.map((row:number[],i:number)=>o('=',o('+',o('*',n(row[0]),s('x')),o('*',n(row[1]),s('y'))),n(p.rhs[i])))};
    case 'algebra.inequalities.integer-bound':return f('greatestIntegerSolution',o('<',polynomialNode([p.b,p.a]),n(p.rhs)),s('x'));
    case 'algebra.exponents.solve':return o('=',o('^',n(p.base),s('x')),n(p.value));
    case 'functions.quadratic.value':return evalAt([p.d,p.b,p.a],p.x);
    case 'functions.composition.affine':return f('evaluate',polynomialNode([p.b,p.a]),s('x'),evalAt([p.e,p.d],p.x));
    case 'functions.inverse.affine':return equation(p.a,p.b,p.y);
    case 'functions.sequences.arithmetic-term':return f('nthTerm',f('arithmeticSequence',n(p.a),n(p.d)),n(p.n));
    case 'functions.sequences.arithmetic-sum':return f('sumFirstTerms',f('arithmeticSequence',n(p.a),n(p.d)),n(p.n));
    case 'functions.sequences.geometric-term':return f('nthTerm',f('geometricSequence',n(p.a),n(p.r)),n(p.n));
    case 'functions.trigonometry.right-triangle-sine':return f('sineFromRightTriangle',n(p.opposite),n(p.adjacent),n(p.hypotenuse));
    case 'functions.trigonometry.quadrantal-cosine':return f('cosineDegrees',n(p.degrees));
    case 'functions.trigonometry.degrees-to-radians':return f('radianPiCoefficient',n(p.degrees));
    case 'geometry.measurement.metric-length':return f('convertLength',n(p.value),s(p.from),s(p.to));
    case 'calculus.differential-equations.polynomial-ivp':return f('antiderivativeWithValue',polynomialNode(p.coeff),s('x'),n(0),n(p.initial));
    case 'functions.logarithms.exact':return f('logarithm',n(p.value),n(p.base));
    case 'geometry.rectangle.area':return o('*',n(p.width),n(p.height));
    case 'geometry.triangle.area':return o('/',o('*',n(p.base),n(p.height)),n(2));
    case 'geometry.circle.area':return f('coefficientOf',o('*',s('pi'),o('^',n(p.radius),n(2))),s('pi'));
    case 'geometry.pythagorean.missing-leg':return f('positiveSquareRoot',o('-',o('^',n(p.h),n(2)),o('^',n(p.a),n(2))));
    case 'geometry.coordinate.midpoint':return f('midpoint',list(p.a),list(p.b));
    case 'geometry.coordinate.slope':return o('/',o('-',n(p.y2),n(p.y1)),o('-',n(p.x2),n(p.x1)));
    case 'geometry.angles.triangle':return o('-',o('-',n(180),n(p.a)),n(p.b));
    case 'calculus.derivatives.polynomial':return f('differentiate',polynomialNode(p.coeff),s('x'));
    case 'calculus.integrals.polynomial':return f('antiderivativeWithValue',polynomialNode(p.coeff),s('x'),n(0),n(0));
    case 'calculus.integrals.definite':return f('definiteIntegral',polynomialNode(p.coeff),s('x'),n(p.lo),n(p.hi));
    case 'calculus.tangent.line':return f('tangentLine',polynomialNode([p.d,p.b,p.a]),s('x'),n(p.x));
    case 'calculus.derivatives.chain-rule':return f('differentiate',o('^',polynomialNode([p.b,p.a]),n(p.n)),s('x'));
    case 'calculus.multivariable.gradient':return f('evaluateGradient',o('+',o('*',n(p.a),o('^',s('x'),n(2))),o('*',n(p.b),s('x'),s('y')),o('*',n(p.d),o('^',s('y'),n(2)))),{type:'list',items:[s('x'),s('y')]},list([p.x,p.y]));
    case 'linear-algebra.matrices.determinant-2':return f('determinant',matrix(p.matrix));
    case 'linear-algebra.matrices.vector-product':return o('*',matrix(p.matrix),list(p.vector));
    case 'linear-algebra.matrices.inverse-2':return f('matrixInverse',matrix(p.matrix));
    case 'linear-algebra.vectors.dot-product':return f('dotProduct',list(p.a),list(p.b));
    case 'linear-algebra.vectors.cross-product':return f('crossProduct',list(p.a),list(p.b));
    case 'linear-algebra.eigenvalues.triangular':return f('eigenvalues',matrix(p.matrix));
    case 'probability.urn.single':return o('/',n(p.red),o('+',n(p.red),n(p.blue)));
    case 'probability.events.independent':return o('*',o('/',n(p.a),n(p.d)),o('/',n(p.e),n(p.b)));
    case 'probability.urn.without-replacement':return o('/',f('choose',n(p.red),n(2)),f('choose',n(p.red+p.blue),n(2)));
    case 'probability.conditional.table':return f('conditionalProbabilityFromCounts',matrix([[p.a,p.b],[p.d,p.e]]),n(0),n(0));
    case 'probability.binomial.exact':return f('binomialProbability',n(p.n),n(p.k),o('/',n(p.num),n(p.den)));
    case 'probability.dice.sum':return f('fairDiceSumProbability',n(p.dice),n(6),n(p.sum));
    case 'statistics.mean':return f('mean',list(p.data));
    case 'statistics.median':return f('median',list(p.data));
    case 'statistics.range':return f('range',list(p.data));
    case 'statistics.variance.population':return f('populationVariance',list(p.data));
    case 'discrete.combinatorics.combinations':return f('choose',n(p.n),n(p.k));
    case 'discrete.combinatorics.permutations':return f('permutations',n(p.n),n(p.k));
    case 'discrete.modular.exponent':return f('mod',o('^',n(p.base),n(p.exponent)),n(p.mod));
    case 'discrete.sets.union':return f('setUnion',list(p.a),list(p.b));
    case 'discrete.sets.intersection':return f('setIntersection',list(p.a),list(p.b));
    case 'discrete.logic.implication':return f('implies',s(String(p.p)),s(String(p.q)));
    case 'discrete.graphs.handshake':return f('edgeCountFromDegrees',list(p.degrees));
    case 'finance.interest.simple':return o('*',n(p.principal),o('/',n(p.rate),n(100)),n(p.years));
    case 'finance.interest.compound':return f('roundToPlaces',o('*',n(p.principal),o('^',o('+',n(1),o('/',n(p.rate),n(100))),n(p.years))),n(2));
    case 'finance.discount.tax':return f('roundToPlaces',o('*',n(p.price),o('-',n(1),o('/',n(p.discount),n(100))),o('+',n(1),o('/',n(p.tax),n(100)))),n(2));
    default:throw new Error(`Missing mathematical expression for ${id}`);
  }
}
