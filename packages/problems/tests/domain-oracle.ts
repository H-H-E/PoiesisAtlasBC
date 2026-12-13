/** Independent verification oracle. No generator functions, Fraction.js, or core answer
 * validators are imported. Arithmetic uses a separate BigInt rational implementation;
 * constructions are checked from public mathematical inputs, not hidden answer witnesses.
 */
import type { AnswerSpec, Problem } from '../src/core/types';
type R = readonly [bigint,bigint];
const abs=(n:bigint)=>n<0n?-n:n;
function gcd(a:bigint,b:bigint):bigint{a=abs(a);b=abs(b);while(b){const r=a%b;a=b;b=r;}return a;}
function r(a:bigint|number|string,b:bigint|number=1):R{
  if(typeof a==='string'&&a.includes('/')){const [n,d]=a.split('/').map(BigInt);return r(n,d);}
  let n=BigInt(a),d=BigInt(b);if(!d)throw Error('Oracle division by zero');if(d<0n){n=-n;d=-d;}const g=gcd(n,d);return [n/g,d/g];
}
const add=(a:R,b:R):R=>r(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const sub=(a:R,b:R):R=>r(a[0]*b[1]-b[0]*a[1],a[1]*b[1]);
const mul=(a:R,b:R):R=>r(a[0]*b[0],a[1]*b[1]);
const div=(a:R,b:R):R=>r(a[0]*b[1],a[1]*b[0]);
const pow=(a:R,n:number):R=>r(a[0]**BigInt(n),a[1]**BigInt(n));
const canon=(a:R):string=>a[1]===1n?String(a[0]):`${a[0]}/${a[1]}`;
const exact=(v:R):AnswerSpec=>({kind:'rational',value:canon(v)});
const tup=(v:R[]):AnswerSpec=>({kind:'tuple',values:v.map(canon)});
const collection=(v:R[]):AnswerSpec=>({kind:'set',values:[...new Set(v.map(canon))]});
const pol=(v:R[]):AnswerSpec=>({kind:'polynomial',coefficients:v.map(canon),variable:'x'});
const sum=(v:R[])=>v.reduce(add,r(0));
const polyAt=(coeff:number[],x:number)=>sum(coeff.map((c,i)=>mul(r(c),pow(r(x),i))));
function factorial(n:number):bigint{let out=1n;for(let i=2;i<=n;i++)out*=BigInt(i);return out;}
function binomial(n:number,k:number):bigint{return factorial(n)/(factorial(k)*factorial(n-k));}
function sqrt(n:bigint):bigint{if(n<0n)throw Error('Negative square root');if(n<2n)return n;let a=n,b=(a+1n)/2n;while(b<a){a=b;b=(a+n/a)/2n;}return a;}
const toCents=(v:R)=>Number((v[0]*100n*2n+v[1])/(2n*v[1]))/100;
const decimal=(value:number):AnswerSpec=>({kind:'decimal',value,precision:2,absoluteTolerance:0.0000001});
const trim=(v:string[])=>{const a=v.map(x=>canon(r(x)));while(a.length>1&&a.at(-1)==='0')a.pop();return a;};
function same(actual:AnswerSpec,expected:AnswerSpec):boolean{
  if(actual.kind!==expected.kind)return false;
  switch(expected.kind){
    case 'rational':return actual.kind==='rational'&&canon(r(actual.value))===expected.value;
    case 'decimal':return actual.kind==='decimal'&&Number.isFinite(actual.value)&&Math.abs(actual.value-expected.value)<1e-8;
    case 'tuple':return actual.kind==='tuple'&&JSON.stringify(actual.values.map(v=>canon(r(v))))===JSON.stringify(expected.values);
    case 'set':return actual.kind==='set'&&new Set(actual.values).size===actual.values.length&&JSON.stringify(actual.values.map(v=>canon(r(v))).sort())===JSON.stringify([...expected.values].sort());
    case 'polynomial':return actual.kind==='polynomial'&&actual.variable==='x'&&JSON.stringify(trim(actual.coefficients))===JSON.stringify(trim(expected.coefficients));
    case 'matrix':return actual.kind==='matrix'&&JSON.stringify(actual.rows.map(row=>row.map(v=>canon(r(v)))))===JSON.stringify(expected.rows);
    case 'text':return actual.kind==='text'&&actual.value===expected.value;
  }
}
export function expectedDomainAnswer(problem:Problem):AnswerSpec {
  // Values originate from generated JSON, never from the answer field.
  const p=problem.params as Record<string,any>;
  switch(problem.skill){
    case 'algebra.linear-equations.two-step':return exact(div(sub(r(p.rhs),r(p.b)),r(p.a)));
    case 'algebra.linear-equations.both-sides':return exact(div(sub(r(p.e),r(p.b)),sub(r(p.a),r(p.d))));
    case 'algebra.quadratics.real-roots':{const [c,b,a]=(p.coeff as number[]).map(v=>BigInt(v)),disc=b*b-4n*a*c,s=sqrt(disc);if(s*s!==disc||s===0n)throw Error('Invalid distinct real roots');return collection([r(-b+s,2n*a),r(-b-s,2n*a)]);}
    case 'algebra.polynomials.expand-product':{const left=[p.b,p.a],right=[p.e,p.d],out=[r(0),r(0),r(0)];for(let i=0;i<2;i++)for(let j=0;j<2;j++)out[i+j]=add(out[i+j],mul(r(left[i]),r(right[j])));return pol(out);}
    case 'algebra.polynomials.evaluate':return exact(polyAt(p.coeff,p.x));
    case 'algebra.systems.two-variable':{const [[a,b],[c,d]]=p.matrix,[u,v]=p.rhs,det=a*d-b*c;return tup([r(u*d-b*v,det),r(a*v-u*c,det)]);}
    case 'algebra.inequalities.integer-bound':{const threshold=div(sub(r(p.rhs),r(p.b)),r(p.a)),[n,d]=threshold;const ceil=n>=0n?(n+d-1n)/d:n/d;return exact(r(ceil-1n));}
    case 'algebra.exponents.solve':
    case 'functions.logarithms.exact':{let power=1n,e=0;while(power<BigInt(p.value)&&e<100){power*=BigInt(p.base);e++;}if(power!==BigInt(p.value))throw Error('Not a power of the given base');return exact(r(e));}
    case 'functions.trigonometry.right-triangle-sine':if(p.opposite*p.opposite+p.adjacent*p.adjacent!==p.hypotenuse*p.hypotenuse)throw Error('Invalid right triangle');return exact(r(p.opposite,p.hypotenuse));
    case 'functions.trigonometry.quadrantal-cosine':{const quarter=p.degrees/90;return exact(r(quarter%2===0?(Math.abs(quarter)%4===0?1:-1):0));}
    case 'functions.trigonometry.degrees-to-radians':return exact(r(p.degrees,180));
    case 'geometry.measurement.metric-length':{const powers:Record<string,number>={mm:-3,cm:-2,m:0,km:3},exponent=powers[p.from]-powers[p.to];return exact(exponent>=0?mul(r(p.value),r(10n**BigInt(exponent))):div(r(p.value),r(10n**BigInt(-exponent))));}
    case 'calculus.differential-equations.polynomial-ivp':return pol([r(p.initial),...p.coeff.map((v:number,i:number)=>r(v,i+1))]);
    case 'functions.quadratic.value':return exact(polyAt([p.d,p.b,p.a],p.x));
    case 'functions.composition.affine':return exact(add(mul(r(p.a),add(mul(r(p.d),r(p.x)),r(p.e))),r(p.b)));
    case 'functions.inverse.affine':return exact(div(sub(r(p.y),r(p.b)),r(p.a)));
    case 'functions.sequences.arithmetic-term':{let value=r(p.a);for(let i=1;i<p.n;i++)value=add(value,r(p.d));return exact(value);}
    case 'functions.sequences.arithmetic-sum':return exact(sum(Array.from({length:p.n},(_,i)=>add(r(p.a),mul(r(i),r(p.d))))));
    case 'functions.sequences.geometric-term':{let value=r(p.a);for(let i=1;i<p.n;i++)value=mul(value,r(p.r));return exact(value);}
    case 'geometry.rectangle.area':return exact(mul(r(p.width),r(p.height)));
    case 'geometry.triangle.area':return exact(div(mul(r(p.base),r(p.height)),r(2)));
    case 'geometry.circle.area':return exact(pow(r(p.radius),2));
    case 'geometry.pythagorean.missing-leg':{const squared=BigInt(p.h)**2n-BigInt(p.a)**2n,v=sqrt(squared);if(v*v!==squared||v===0n)throw Error('Invalid triangle');return exact(r(v));}
    case 'geometry.coordinate.midpoint':return tup(p.a.map((v:number,i:number)=>div(add(r(v),r(p.b[i])),r(2))));
    case 'geometry.coordinate.slope':return exact(div(sub(r(p.y2),r(p.y1)),sub(r(p.x2),r(p.x1))));
    case 'geometry.angles.triangle':if(p.a<=0||p.b<=0||p.a+p.b>=180)throw Error('Invalid angles');return exact(r(180-p.a-p.b));
    case 'calculus.derivatives.polynomial':return pol(p.coeff.slice(1).map((v:number,i:number)=>mul(r(v),r(i+1))));
    case 'calculus.integrals.polynomial':return pol([r(0),...p.coeff.map((v:number,i:number)=>div(r(v),r(i+1)))]);
    case 'calculus.integrals.definite':return exact(sum(p.coeff.map((v:number,i:number)=>div(mul(r(v),sub(pow(r(p.hi),i+1),pow(r(p.lo),i+1))),r(i+1)))));
    case 'calculus.tangent.line':{const slope=add(mul(r(2*p.a),r(p.x)),r(p.b)),intercept=sub(polyAt([p.d,p.b,p.a],p.x),mul(slope,r(p.x)));return pol([intercept,slope]);}
    case 'calculus.derivatives.chain-rule':{let expanded=[r(1)];for(let i=0;i<p.n;i++){const out=Array.from({length:expanded.length+1},()=>r(0));for(let j=0;j<expanded.length;j++){out[j]=add(out[j],mul(expanded[j],r(p.b)));out[j+1]=add(out[j+1],mul(expanded[j],r(p.a)));}expanded=out;}return pol(expanded.slice(1).map((v,i)=>mul(v,r(i+1))));}
    case 'calculus.multivariable.gradient':return tup([r(2*p.a*p.x+p.b*p.y),r(p.b*p.x+2*p.d*p.y)]);
    case 'linear-algebra.matrices.determinant-2':{const [[a,b],[c,d]]=p.matrix;return exact(sub(mul(r(a),r(d)),mul(r(b),r(c))));}
    case 'linear-algebra.matrices.vector-product':return tup(p.matrix.map((row:number[])=>sum(row.map((v,i)=>mul(r(v),r(p.vector[i]))))));
    case 'linear-algebra.matrices.inverse-2':{const [[a,b],[c,d]]=p.matrix,det=a*d-b*c;return {kind:'matrix',rows:[[r(d,det),r(-b,det)],[r(-c,det),r(a,det)]].map(row=>row.map(canon))};}
    case 'linear-algebra.vectors.dot-product':return exact(sum(p.a.map((v:number,i:number)=>mul(r(v),r(p.b[i])))));
    case 'linear-algebra.vectors.cross-product':return tup([0,1,2].map(i=>sub(mul(r(p.a[(i+1)%3]),r(p.b[(i+2)%3])),mul(r(p.a[(i+2)%3]),r(p.b[(i+1)%3])))));
    case 'linear-algebra.eigenvalues.triangular':{const [[a,b],[c,d]]=p.matrix,trace=BigInt(a+d),det=BigInt(a*d-b*c),disc=trace*trace-4n*det,root=sqrt(disc);if(root*root!==disc)throw Error('Nonintegral eigenvalues');return collection([r(trace+root,2),r(trace-root,2)]);}
    case 'probability.urn.single':return exact(r(p.red,p.red+p.blue));
    case 'probability.events.independent':return exact(r(BigInt(p.a)*BigInt(p.e),BigInt(p.d)*BigInt(p.b)));
    case 'probability.urn.without-replacement':return exact(r(binomial(p.red,2),binomial(p.red+p.blue,2)));
    case 'probability.conditional.table':return exact(r(p.a,p.a+p.d));
    case 'probability.binomial.exact':return exact(r(binomial(p.n,p.k)*BigInt(p.num)**BigInt(p.k)*BigInt(p.den-p.num)**BigInt(p.n-p.k),BigInt(p.den)**BigInt(p.n)));
    case 'probability.dice.sum':{let favourable=0;function enumerate(left:number,total:number):void{if(!left){if(total===p.sum)favourable++;return;}for(let face=1;face<=6;face++)enumerate(left-1,total+face);}enumerate(p.dice,0);return exact(r(favourable,6**p.dice));}
    case 'statistics.mean':return exact(div(sum(p.data.map((v:number)=>r(v))),r(p.data.length)));
    case 'statistics.median':{const data=[...p.data].sort((a:number,b:number)=>a-b),n=data.length;return exact(n%2?r(data[(n-1)/2]):r(data[n/2-1]+data[n/2],2));}
    case 'statistics.range':return exact(r(Math.max(...p.data)-Math.min(...p.data)));
    case 'statistics.variance.population':{const n=r(p.data.length),mean=div(sum(p.data.map((v:number)=>r(v))),n),secondMoment=div(sum(p.data.map((v:number)=>pow(r(v),2))),n);return exact(sub(secondMoment,pow(mean,2)));}
    case 'discrete.combinatorics.combinations':return exact(r(binomial(p.n,p.k)));
    case 'discrete.combinatorics.permutations':return exact(r(factorial(p.n)/factorial(p.n-p.k)));
    case 'discrete.modular.exponent':return exact(r(BigInt(p.base)**BigInt(p.exponent)%BigInt(p.mod)));
    case 'discrete.sets.union':return collection([...new Set<number>([...p.a,...p.b])].map(v=>r(v)));
    case 'discrete.sets.intersection':return collection(p.a.filter((v:number)=>p.b.includes(v)).map((v:number)=>r(v)));
    case 'discrete.logic.implication':return {kind:'text',value:(p.p===true&&p.q===false)?'false':'true',accepted:[]};
    case 'discrete.graphs.handshake':{const degrees=Array(p.degrees.length).fill(0),seen=new Set<string>();for(const [a,b] of p.edges){if(a===b||a<0||b>=degrees.length||seen.has([a,b].sort().join(',')))throw Error('Invalid simple graph');seen.add([a,b].sort().join(','));degrees[a]++;degrees[b]++;}if(JSON.stringify(degrees)!==JSON.stringify(p.degrees))throw Error('Graph degree mismatch');return exact(r(degrees.reduce((a,b)=>a+b,0),2));}
    case 'finance.interest.simple':return exact(r(BigInt(p.principal)*BigInt(p.rate)*BigInt(p.years),100));
    case 'finance.interest.compound':{let balance=r(p.principal);for(let year=0;year<p.years;year++)balance=add(balance,mul(balance,r(p.rate,100)));return decimal(toCents(balance));}
    case 'finance.discount.tax':{const subtotal=sub(r(p.price),mul(r(p.price),r(p.discount,100))),total=add(subtotal,mul(subtotal,r(p.tax,100)));return decimal(toCents(total));}
    default:throw new Error(`No independent domain oracle for ${problem.skill}`);
  }
}
export function verifyDomainProblem(problem:Problem):boolean {
  try {
    const valid=same(problem.answer,expectedDomainAnswer(problem));
    if(!valid)return false;
    if(problem.skill==='linear-algebra.matrices.inverse-2'&&problem.answer.kind==='matrix'){
      const a=problem.params.matrix as number[][],inverse=problem.answer.rows.map(row=>row.map(v=>r(v)));
      for(let i=0;i<2;i++)for(let j=0;j<2;j++)if(canon(sum([0,1].map(k=>mul(r(a[i][k]),inverse[k][j]))))!==String(i===j?1:0))return false;
    }
    return true;
  } catch {return false;}
}
