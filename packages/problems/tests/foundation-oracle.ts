import type { Problem } from '../src/core/types';
// Independent exact arithmetic: no Fraction.js, generator imports, or core math helpers.
type Pair = [bigint,bigint];
const pair = (n: number|bigint,d: number|bigint=1):Pair=>[BigInt(n),BigInt(d)];
const equal = (value:string,expected:Pair):boolean=>{const [a,b='1']=value.split('/');return BigInt(a)*expected[1]===BigInt(b)*expected[0];};
const euclid=(a:bigint,b:bigint):bigint=>b===0n?a:euclid(b,a%b);
const decimalEqual=(value:number,expected:Pair):boolean=>{
  if(!Number.isFinite(value))return false;
  const written=String(value),match=written.match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if(!match)return false;
  const digits=match[3]??'',numerator=BigInt((match[1]||'')+match[2]+digits),denominator=10n**BigInt(digits.length);
  return numerator*expected[1]===denominator*expected[0];
};
const isPrime=(value:bigint):boolean=>{if(value<2n)return false;for(let divisor=2n;divisor*divisor<=value;divisor++)if(value%divisor===0n)return false;return true;};
export function verifyFoundationProblem(problem:Problem):boolean {
  const p=problem.params as Record<string,number>;
  const {a,b,c,d}=p;
  let expected:Pair;
  switch(problem.skill){
    case 'number-sense.place-value':expected=pair(Math.floor(p.value/10**p.place)%10*10**p.place);break;
    case 'number-sense.compare':return problem.answer.kind==='text'&&problem.answer.value===(a<b?'<':a>b?'>':'=');
    case 'number-sense.round':{const below=Math.trunc(p.value/p.unit)*p.unit,above=below+p.unit;expected=pair(p.value-below<above-p.value?below:above);break;}
    case 'arithmetic.addition':expected=pair(BigInt(a)+BigInt(b));break;
    case 'arithmetic.subtraction':expected=pair(BigInt(a)-BigInt(b));break;
    case 'arithmetic.multiplication':expected=pair(BigInt(a)*BigInt(b));break;
    case 'arithmetic.division':expected=pair(p.dividend,p.divisor);break;
    case 'arithmetic.order-of-operations':expected=pair(BigInt(a)+BigInt(b)*BigInt(c));break;
    case 'arithmetic.powers':{let v=1n;for(let i=0;i<p.exponent;i++)v*=BigInt(p.base);expected=pair(v);break;}
    case 'roots.square':{if(problem.answer.kind!=='rational')return false;const root=BigInt(problem.answer.value);return root>=0n&&root*root===BigInt(p.square);}
    case 'fractions.simplify':expected=pair(a,b);break;
    case 'fractions.add':expected=pair(BigInt(a)*BigInt(d)+BigInt(c)*BigInt(b),BigInt(b)*BigInt(d));break;
    case 'fractions.subtract':expected=pair(BigInt(a)*BigInt(d)-BigInt(c)*BigInt(b),BigInt(b)*BigInt(d));break;
    case 'fractions.multiply':expected=pair(BigInt(a)*BigInt(c),BigInt(b)*BigInt(d));break;
    case 'fractions.divide':expected=pair(BigInt(a)*BigInt(d),BigInt(b)*BigInt(c));break;
    case 'decimals.add':expected=pair(a+b,100);break;
    case 'decimals.to-fraction':expected=pair(a,100);break;
    case 'percentages.of':expected=pair(p.percent*p.whole,100);break;
    case 'percentages.change':expected=pair(Math.abs(p.updated-p.original)*100,p.original);break;
    case 'ratios.unit-rate':expected=pair(p.total,p.count);break;
    case 'number-theory.gcd':expected=pair(euclid(BigInt(a),BigInt(b)));break;
    case 'number-theory.lcm':expected=pair(BigInt(a)*BigInt(b)/euclid(BigInt(a),BigInt(b)));break;
    case 'number-theory.is-prime':{let factors=0;for(let i=1;i<=p.value;i++)if(p.value%i===0)factors++;return problem.answer.kind==='text'&&problem.answer.value===(factors===2?'prime':'composite');}
    case 'word-problems.unit-cost':expected=pair(BigInt(p.paid)-BigInt(p.count)*BigInt(p.cost));break;
    case 'fractions.compare':{const left=BigInt(a)*BigInt(d),right=BigInt(c)*BigInt(b);return problem.answer.kind==='text'&&problem.answer.value===(left<right?'<':left>right?'>':'=');}
    case 'fractions.of-quantity':expected=pair(BigInt(p.numerator)*BigInt(p.whole),p.denominator);break;
    case 'fractions.to-decimal':return problem.answer.kind==='decimal'&&decimalEqual(problem.answer.value,pair(p.numerator,p.denominator));
    case 'fractions.mixed-to-improper':expected=pair(BigInt(p.whole)*BigInt(p.denominator)+BigInt(p.numerator),p.denominator);break;
    case 'percentages.reverse':expected=pair(BigInt(p.updatedNumerator)*100n,BigInt(p.updatedDenominator)*(100n+BigInt(p.direction)*BigInt(p.percent)));break;
    case 'ratios.proportional-sharing':{const weights=problem.params.weights as number[],sum=weights.reduce((a,b)=>a+BigInt(b),0n);return problem.answer.kind==='tuple'&&problem.answer.values.length===weights.length&&problem.answer.values.every((value,i)=>equal(value,pair(BigInt(p.total)*BigInt(weights[i]),sum)));}
    case 'number-theory.prime-factorization':{
      if(problem.answer.kind!=='tuple'||problem.answer.values.length===0||problem.answer.values.some(value=>!/^\d+$/.test(value)))return false;
      const factors=problem.answer.values.map(BigInt);
      return factors.every((factor,i)=>isPrime(factor)&&(i===0||factors[i-1]<=factor))&&factors.reduce((a,b)=>a*b,1n)===BigInt(p.value);
    }
    case 'arithmetic.division-with-remainder':{
      if(problem.answer.kind!=='tuple'||problem.answer.values.length!==2||problem.answer.values.some(value=>!/^\d+$/.test(value)))return false;
      const [quotient,remainder]=problem.answer.values.map(BigInt),divisor=BigInt(p.divisor),dividend=BigInt(p.dividend);
      return quotient>=0n&&remainder>=0n&&remainder<divisor&&quotient*divisor+remainder===dividend;
    }
    case 'decimals.multiply':return problem.answer.kind==='decimal'&&decimalEqual(problem.answer.value,pair(BigInt(a)*BigInt(b),10000));
    case 'decimals.divide':return problem.answer.kind==='decimal'&&decimalEqual(problem.answer.value,pair(BigInt(p.dividendUnits)*BigInt(p.divisorScale),BigInt(p.divisorUnits)*BigInt(p.dividendScale)));
    case 'decimals.round':{const scale=10n**BigInt(3-p.places),units=BigInt(p.units),lower=units/scale,remainder=units-lower*scale,rounded=lower+(remainder*2n>=scale?1n:0n);return problem.answer.kind==='decimal'&&decimalEqual(problem.answer.value,pair(rounded,10n**BigInt(p.places)));}
    case 'decimals.subtract':return problem.answer.kind==='decimal'&&decimalEqual(problem.answer.value,pair(BigInt(a)-BigInt(b),100));
    case 'arithmetic.missing-addend':expected=pair(BigInt(p.total)-BigInt(p.known));break;
    case 'arithmetic.missing-subtrahend':expected=pair(BigInt(p.minuend)-BigInt(p.difference));break;
    case 'measurement.rectangle-perimeter':expected=pair(BigInt(p.width)+BigInt(p.height)+BigInt(p.width)+BigInt(p.height));break;
    case 'measurement.cuboid-volume':expected=pair(BigInt(p.length)*BigInt(p.width)*BigInt(p.height));break;
    default:throw new Error(`Missing independent oracle: ${problem.skill}`);
  }
  return problem.answer.kind==='rational'&&equal(problem.answer.value,expected);
}
