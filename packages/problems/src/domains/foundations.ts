/**
 * Arithmetic/fraction distractors and constructive division adapted from Jondi Haynes,
 * maths-engine (MIT), fca1b3171154521698b2208a9dace088a7f913fe,
 * mathgen/generators/arithmetic.py. Full notice: provenance/licenses/maths-engine-MIT.txt.
 * All prompts, explanations, constraints and remaining families are original.
 */
import { foundationCatalog } from '../catalog/foundations';
import { q, rat, num, op, gcd, lcm } from '../core/math';
import type { GeneratorContext, ProblemDraft, SkillDefinition, Provenance } from '../core/types';
const SOURCE: Provenance[] = [{ kind: 'adapted', source: 'https://github.com/Jondi-Studio-Public/maths-engine/blob/fca1b3171154521698b2208a9dace088a7f913fe/mathgen/generators/arithmetic.py', note: 'MIT. Adapted constructive division and arithmetic/fraction misconception distractors; original TypeScript implementation, prompts and solution steps.' }];
const n = (v: number) => v < 0 ? `(${v})` : String(v);
const make = (statement: string, latex: string, value: string | number, params: Record<string, unknown>, hints: string[], steps: string[], expression = num(value)): ProblemDraft => ({ statement, latex, answer: {kind:'rational',value:rat(value),form:'value'}, params, hints, solution: steps.map(text => ({text})), expression });
const generators: Record<string, (c: GeneratorContext) => ProblemDraft> = {
  'number-sense.place-value': ({rng,max}) => {
    const value = rng.int(10, max * 100), place = rng.int(0, String(value).length - 1), unit = 10 ** place;
    const digit = Math.floor(value / unit) % 10, names = ['ones','tens','hundreds','thousands','ten-thousands','hundred-thousands'];
    return make(`What value does the digit in the ${names[place]} place represent in ${value}?`, String(value), digit * unit, {value,place}, [`The ${names[place]} place is worth ${unit} per digit.`, `The digit in that place is ${digit}.`], [`Identify the digit: ${digit}.`, `Multiply its face value by its place value: ${digit} × ${unit} = ${digit * unit}.`], num(value));
  },
  'number-sense.compare': ({integer}) => {
    const a=integer(),b=integer(),sign=a<b?'<':a>b?'>':'=';
    return {statement:`Which sign belongs between ${a} and ${b}?`,latex:`${a}\\;\\square\\;${b}`,answer:{kind:'text',value:sign,accepted:[]},hints:['Think about which number lies farther to the right on a number line.'],solution:[{text:`${a} ${sign} ${b}. Numbers farther right on the number line are greater.`}],expression:{type:'list',items:[num(a),num(b)]},params:{a,b}};
  },
  'number-sense.round': ({rng,max}) => {
    const unit=rng.pick([10,100,1000]),value=rng.int(1,max*unit),rounded=Math.floor((value+unit/2)/unit)*unit;
    return make(`Round ${value} to the nearest ${unit}. At an exact halfway point, round up.`,String(value),rounded,{value,unit},[`Look at the remainder after dividing by ${unit}.`], [`The nearest lower multiple is ${Math.floor(value/unit)*unit}.`,`The remainder is ${value%unit}; ${value%unit>=unit/2?'round up':'round down'} to ${rounded}.`],num(value));
  },
  'arithmetic.addition': ({integer}) => {
    const a=integer(),b=integer(),answer=a+b;
    return {...make(`Add ${a} and ${b}.`,`${a} + ${n(b)}`,answer,{a,b},['Combine the two quantities. A negative addend moves left on the number line.'],[`Start at ${a}. Add ${b} to reach ${answer}.`],op('+',num(a),num(b))),distractors:[answer+10,answer-10,answer+1,answer-1].map(String),misconceptions:['Carrying one ten too many or too few.','Moving in the wrong direction for a negative addend.'],provenance:SOURCE};
  },
  'arithmetic.subtraction': ({integer,difficulty}) => {
    let a=integer(),b=integer();if(!difficulty.allowNegatives&&a<b)[a,b]=[b,a]; const answer=a-b;
    return {...make(`Subtract ${b} from ${a}.`,`${a} - ${n(b)}`,answer,{a,b},['Subtracting is adding the opposite.'],[`${a} - ${n(b)} = ${a} + ${n(-b)} = ${answer}.`],op('-',num(a),num(b))),distractors:[answer+10,answer-10,answer+1,answer-1].filter(x=>difficulty.allowNegatives||x>=0).map(String),misconceptions:['Missing a regrouping step.','Treating subtraction as commutative.'],provenance:SOURCE};
  },
  'arithmetic.multiplication': ({integer}) => {
    const a=integer(),b=integer(),answer=a*b;
    return {...make(`Multiply ${a} by ${b}.`,`${n(a)} \\times ${n(b)}`,answer,{a,b},['Multiply the magnitudes, then determine the sign.','Equal signs give a positive product; different signs give a negative product.'],[`${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(answer)}.`,`The signed product is ${answer}.`],op('*',num(a),num(b))),distractors:[a*(b+1),a*(b-1),(a+1)*b,(a-1)*b].map(String),misconceptions:['Using a neighboring multiplication fact.'],provenance:SOURCE};
  },
  'arithmetic.division': ({integer}) => {
    const quotient=integer(),divisor=integer(),dividend=quotient*divisor;
    return {...make(`Divide ${dividend} by ${divisor}.`,`${n(dividend)} \\div ${n(divisor)}`,quotient,{dividend,divisor},[`Find the number that multiplies ${divisor} to make ${dividend}.`],[`${divisor} × ${quotient} = ${dividend}, so the quotient is ${quotient}.`],op('/',num(dividend),num(divisor))),distractors:[quotient+1,quotient-1,divisor].map(String),misconceptions:['Confusing the divisor with the quotient.'],provenance:SOURCE};
  },
  'arithmetic.order-of-operations': ({integer}) => {
    const a=integer(),b=integer(),c=integer();
    return {...make('Evaluate the expression.',`${a} + ${n(b)} \\times ${n(c)}`,a+b*c,{a,b,c},['Do multiplication before addition.'],[`${b} × ${c} = ${b*c}.`,`${a} + ${n(b*c)} = ${a+b*c}.`],op('+',num(a),op('*',num(b),num(c)))),distractors:[String((a+b)*c)],misconceptions:['Computing strictly left to right.']};
  },
  'arithmetic.powers': ({integer,difficulty}) => {
    const base=integer(),exponent=difficulty.degree??3,answer=q(base).pow(exponent).toFraction();
    return make('Evaluate the integer power.',`${n(base)}^{${exponent}}`,answer,{base,exponent},['The exponent counts repeated factors, not a multiplier.'],[`${Array.from({length:exponent},()=>n(base)).join(' × ')} = ${answer}.`],op('^',num(base),num(exponent)));
  },
  'roots.square': ({rng,max}) => {
    const root=rng.int(1,max),square=root*root;
    return make('Find the principal (nonnegative) square root.',`\\sqrt{${square}}`,root,{square},['Find a nonnegative number whose square equals the radicand.'],[`${root} × ${root} = ${square}, so the principal square root is ${root}.`],{type:'operation',operator:'^',args:[num(square),num('1/2')]});
  },
  'fractions.simplify': ({rng,max}) => {
    const numerator=rng.int(1,max),denominator=rng.int(2,max),factor=rng.int(2,max),a=numerator*factor,b=denominator*factor,g=gcd(a,b);
    const p=make('Write the fraction in lowest terms.',`\\frac{${a}}{${b}}`,q(a,b).toFraction(),{a,b},['Divide the numerator and denominator by their greatest common divisor.'],[`The greatest common divisor is ${g}.`,`${a} ÷ ${g} = ${a/g}; ${b} ÷ ${g} = ${b/g}.`],op('/',num(a),num(b)));
    p.answer={kind:'rational',value:q(a,b).toFraction(),form:'reduced'};return p;
  },
  'decimals.add': ({rng,max}) => {
    const a=rng.int(1,max*100),b=rng.int(1,max*100),left=(a/100).toFixed(2),right=(b/100).toFixed(2);
    return make('Add the decimal quantities.',`${left} + ${right}`,q(a+b,100).toFraction(),{a,b},['Line up the decimal points. Treat the values as hundredths.'],[`${a} hundredths + ${b} hundredths = ${a+b} hundredths.`,`The total is ${((a+b)/100).toFixed(2)}.`],op('+',{type:'number',value:left},{type:'number',value:right}));
  },
  'decimals.to-fraction': ({rng,max}) => {
    const a=rng.int(1,max*100),p=make('Convert this decimal to a fraction in lowest terms.',(a/100).toFixed(2),q(a,100).toFraction(),{a},['Two decimal places represent hundredths.'],[`Write ${a}/100, then divide numerator and denominator by ${gcd(a,100)}.`],{type:'number',value:(a/100).toFixed(2)});
    p.answer={kind:'rational',value:q(a,100).toFraction(),form:'reduced'};return p;
  },
  'percentages.of': ({rng,max}) => {
    const percent=rng.int(1,99),whole=rng.int(1,max)*10,answer=q(percent*whole,100).toFraction();
    return make(`What is ${percent}% of ${whole}?`,`\\frac{${percent}}{100} \\times ${whole}`,answer,{percent,whole},['Convert the percent to a fraction over 100.'],[`${percent}% = ${percent}/100.`,`Multiply by ${whole} to get ${answer}.`],op('*',num(q(percent,100)),num(whole)));
  },
  'percentages.change': ({rng,max}) => {
    const original=rng.int(1,max)*100,percent=rng.int(1,90),direction=rng.bool()?1:-1,updated=original+direction*original*percent/100;
    return make(`A quantity changes from ${original} to ${updated}. What is the percentage ${direction>0?'increase':'decrease'}? Enter a positive percentage.`,`\\frac{|${updated}-${original}|}{${original}} \\times 100`,percent,{original,updated},['Use the original amount as the denominator.'],[`The absolute change is ${Math.abs(updated-original)}.`,`Divide by ${original} and multiply by 100: ${percent}%.`],op('*',op('/',num(Math.abs(updated-original)),num(original)),num(100)));
  },
  'ratios.unit-rate': ({rng,max}) => {
    const count=rng.int(2,max),rate=rng.int(1,max),total=count*rate;
    return make(`${count} identical notebooks cost $${total}. What is the cost per notebook?`,`\\frac{${total}}{${count}}`,rate,{count,total},['Divide the total cost by the number of identical items.'],[`${total} ÷ ${count} = ${rate}. Each notebook costs $${rate}.`],op('/',num(total),num(count)));
  },
  'number-theory.gcd': ({rng,max}) => {
    const factor=rng.int(2,max),a=factor*rng.int(1,max),b=factor*rng.int(1,max),answer=gcd(a,b);let x=a,y=b;const steps:string[]=[];
    while(y){steps.push(`${x} = ${Math.floor(x/y)} × ${y} + ${x%y}.`);[x,y]=[y,x%y];}
    return make(`Find the greatest common divisor of ${a} and ${b}.`,`\\gcd(${a},${b})`,answer,{a,b},['Use the Euclidean algorithm, or compare prime factors.'],[...steps,`The last nonzero remainder/divisor is ${answer}.`],{type:'list',items:[num(a),num(b)]});
  },
  'number-theory.lcm': ({rng,max}) => {
    const a=rng.int(2,max),b=rng.int(2,max),g=gcd(a,b),answer=lcm(a,b);
    return make(`Find the least common multiple of ${a} and ${b}.`,`\\operatorname{lcm}(${a},${b})`,answer,{a,b},['Multiply the numbers and divide by their greatest common divisor.'],[`gcd(${a}, ${b}) = ${g}.`,`lcm = ${a} × ${b} ÷ ${g} = ${answer}.`],{type:'list',items:[num(a),num(b)]});
  },
  'number-theory.is-prime': ({rng,max}) => {
    const value=rng.int(2,Math.max(3,max*5));let divisor=0;for(let i=2;i*i<=value;i++){if(value%i===0){divisor=i;break;}}
    return {statement:`Is ${value} prime or composite?`,latex:String(value),answer:{kind:'text',value:divisor?'composite':'prime',accepted:[]},hints:[`Check possible divisors from 2 through ${Math.floor(Math.sqrt(value))}.`],solution:[{text:divisor?`${value} = ${divisor} × ${value/divisor}, so it is composite.`:`No integer from 2 to ${Math.floor(Math.sqrt(value))} divides ${value}; it is prime.`}],expression:num(value),params:{value}};
  },
  'word-problems.unit-cost': ({rng,max}) => {
    const count=rng.int(2,max),cost=rng.int(1,max),change=rng.int(1,max),paid=count*cost+change;
    return make(`You buy ${count} pencils at $${cost} each and pay $${paid}. How much change do you receive?`,`${paid} - ${count} \\times ${cost}`,change,{count,cost,paid},['First find the total cost, then subtract it from the amount paid.'],[`Total cost: ${count} × $${cost} = $${count*cost}.`,`Change: $${paid} − $${count*cost} = $${change}.`],op('-',num(paid),op('*',num(count),num(cost))));
  }
};
for(const [name,operator] of [['add','+'],['subtract','-'],['multiply','*'],['divide','/']] as const) {
  generators[`fractions.${name}`]=({rng,max,integer,difficulty})=>{
    let a=integer(),b=rng.int(2,max),c=integer(),d=rng.int(2,max);
    if(operator==='-'&&!difficulty.allowNegatives&&q(a,b).lt(q(c,d)))[a,b,c,d]=[c,d,a,b];
    const left=q(a,b),right=q(c,d),answer=operator==='+'?left.add(right):operator==='-'?left.sub(right):operator==='*'?left.mul(right):left.div(right);
    const symbol={'+':'+','-':'-','*':'\\times','/':'\\div'}[operator];
    const denominator=lcm(b,d);
    const steps=operator==='+'||operator==='-'?[`Use a common denominator of ${denominator}.`,`${a*(denominator/b)}/${denominator} ${operator} ${c*(denominator/d)}/${denominator} = ${answer.toFraction()}.`]:operator==='*'?[`Multiply numerators: ${a} × ${c} = ${a*c}.`,`Multiply denominators: ${b} × ${d} = ${b*d}. Reduce to ${answer.toFraction()}.`]:[`Rewrite division as multiplication by ${d}/${c}.`,`${a}/${b} × ${d}/${c} = ${answer.toFraction()}.`];
    const candidates=operator==='+'?[q(a+c,b+d),q(a+c,Math.max(b,d)),left.mul(right)]:operator==='-'?[q(a-c,Math.max(b,d)),left.add(right)]:operator==='*'?[q(a*c,b+d),left.add(right),left.div(right)]:[left.mul(right),right.div(left),left.add(right)];
    return {...make(`${{add:'Add',subtract:'Subtract',multiply:'Multiply',divide:'Divide'}[name]} the fractions.`,`\\frac{${a}}{${b}} ${symbol} \\frac{${c}}{${d}}`,answer.toFraction(),{a,b,c,d},[operator==='/'?'Keep the first fraction and multiply by the reciprocal of the second.':operator==='*'?'Multiply corresponding numerators and denominators.':'Use equivalent fractions with a common denominator.'],steps,op(operator,num(left),num(right))),distractors:candidates.map(v=>v.toFraction()),misconceptions:['Combining denominators with the wrong operation.','Using the wrong fraction operation.'],provenance:SOURCE};
  };
}

/** Original foundation extensions. Existing families above retain their RNG sequence
 * and generator version; these are additional independently addressable skills. */
const decimalAnswer = (value: string, precision: number) => ({kind:'decimal' as const,value:Number(q(value)),precision,absoluteTolerance:0});
const finiteDecimalPlaces = (value: string): number => {
  let denominator=q(value).d,twos=0,fives=0;
  while(denominator%2n===0n){denominator/=2n;twos++;}
  while(denominator%5n===0n){denominator/=5n;fives++;}
  if(denominator!==1n)throw new Error('Expected a terminating decimal.');
  return Math.max(twos,fives);
};
Object.assign(generators, {
  'fractions.compare': ({rng,max,integer}:GeneratorContext):ProblemDraft => {
    const a=integer(),b=rng.int(2,max),c=integer(),d=rng.int(2,max),left=a*d,right=c*b,sign=left<right?'<':left>right?'>':'=';
    return {statement:`Which sign belongs between ${a}/${b} and ${c}/${d}?`,latex:`\\frac{${a}}{${b}}\\;\\square\\;\\frac{${c}}{${d}}`,answer:{kind:'text',value:sign,accepted:[]},params:{a,b,c,d},hints:['Both denominators are positive, so you can compare cross products.','Multiply each numerator by the other fraction’s denominator.'],solution:[{text:`Compare ${a} × ${d} = ${left} with ${c} × ${b} = ${right}.`},{text:`Therefore ${a}/${b} ${sign} ${c}/${d}.`}],expression:{type:'call',fn:'compare',args:[op('/',num(a),num(b)),op('/',num(c),num(d))]}};
  },
  'fractions.of-quantity': ({rng,max}:GeneratorContext):ProblemDraft => {
    const denominator=rng.int(2,max),numerator=rng.int(1,denominator-1),whole=rng.int(1,max),value=q(numerator*whole,denominator).toFraction();
    return make(`Find ${numerator}/${denominator} of ${whole}.`,`\\frac{${numerator}}{${denominator}}\\text{ of }${whole}`,value,{numerator,denominator,whole},['Divide the whole into the denominator’s number of equal parts.','Take the numerator’s number of those parts.'],[`One part is ${whole}/${denominator}.`,`${numerator} parts make ${numerator} × ${whole}/${denominator} = ${value}.`],op('*',op('/',num(numerator),num(denominator)),num(whole)));
  },
  'fractions.to-decimal': ({rng,max}:GeneratorContext):ProblemDraft => {
    const numerator=rng.int(1,max),denominator=rng.pick([2,4,5,8,10,20,25,40,50,100]),value=q(numerator,denominator).toFraction(),precision=finiteDecimalPlaces(value),decimal=Number(q(value)).toFixed(precision);
    return {...make(`Write ${numerator}/${denominator} as an exact decimal.`,`\\frac{${numerator}}{${denominator}}`,value,{numerator,denominator},['A terminating decimal can be written with a power of ten as its denominator.','Convert to an equivalent fraction over 10, 100 or 1000, or divide the numerator by the denominator.'],[`The reduced denominator contains only factors of 2 and 5.`,`${numerator}/${denominator} = ${decimal}.`],op('/',num(numerator),num(denominator))),answer:decimalAnswer(value,precision)};
  },
  'fractions.mixed-to-improper': ({rng,max}:GeneratorContext):ProblemDraft => {
    const whole=rng.int(1,max),denominator=rng.int(2,max),numerator=rng.int(1,denominator-1),top=whole*denominator+numerator,value=q(top,denominator).toFraction();
    return {...make(`Write the mixed number ${whole} ${numerator}/${denominator} as an improper fraction in lowest terms.`,`${whole}\\;\\frac{${numerator}}{${denominator}}`,value,{whole,numerator,denominator},['Each whole contains the denominator’s number of equal fractional parts.','Multiply the whole number by the denominator, then add the numerator.'],[`${whole} wholes contain ${whole*denominator} parts of size 1/${denominator}.`,`There are ${whole*denominator} + ${numerator} = ${top} parts altogether.`,`Reduce ${top}/${denominator} to ${value}.`],op('+',num(whole),op('/',num(numerator),num(denominator)))),answer:{kind:'rational',value,form:'reduced'}};
  },
  'percentages.reverse': ({rng,max}:GeneratorContext):ProblemDraft => {
    const original=rng.int(1,max)*10,percent=rng.int(1,90),direction=rng.bool()?1:-1,multiplier=100+direction*percent,updatedNumerator=original*multiplier,updatedDenominator=100,updated=q(updatedNumerator,updatedDenominator),shown=updated.valueOf().toFixed(2);
    return make(`After a ${percent}% ${direction>0?'increase':'decrease'}, a quantity is ${shown}. What was its original value?`,`\\text{Original}\\times\\frac{${multiplier}}{100}=${shown}`,original,{percent,direction,updatedNumerator,updatedDenominator},[`After the change, the quantity is ${multiplier}% of its original value.`,'Divide the new quantity by the percentage multiplier.'],[`The multiplier is ${multiplier}/100.`,`Original = ${shown} ÷ (${multiplier}/100) = ${original}.`],op('=',op('*',{type:'symbol',name:'original'},num(q(multiplier,100))),num(updated)));
  },
  'ratios.proportional-sharing': ({rng,max,difficulty}:GeneratorContext):ProblemDraft => {
    const count=difficulty.terms??3,weights=Array.from({length:count},()=>rng.int(1,max)),onePart=rng.int(1,max),sum=weights.reduce((a,b)=>a+b,0),total=sum*onePart,shares=weights.map(w=>w*onePart),names=weights.map((_,i)=>String.fromCharCode(65+i));
    return {statement:`Share ${total} counters among ${names.join(', ')} in the ratio ${weights.join(':')}, in that order. Give each person’s share in the same order.`,latex:`${total}\\text{ shared in the ratio }${weights.join(':')}`,answer:{kind:'tuple',values:shares.map(String),labels:names},params:{total,weights},hints:['Add the ratio parts to find the total number of parts.','Divide the total by that sum, then multiply by each person’s ratio part.'],solution:[{text:`Total ratio parts = ${weights.join(' + ')} = ${sum}.`},{text:`One part = ${total}/${sum} = ${onePart}.`},{text:names.map((name,i)=>`${name}: ${weights[i]} × ${onePart} = ${shares[i]}`).join('; ')}],expression:{type:'call',fn:'proportionalShares',args:[num(total),{type:'list',items:weights.map(num)}]}};
  },
  'number-theory.prime-factorization': ({rng,max}:GeneratorContext):ProblemDraft => {
    const value=rng.int(2,max*max),factors:number[]=[];let remaining=value;
    for(let divisor=2;divisor*divisor<=remaining;divisor+=divisor===2?1:2){while(remaining%divisor===0){factors.push(divisor);remaining/=divisor;}}
    if(remaining>1)factors.push(remaining);
    return {statement:`Find the prime factorization of ${value}. List its prime factors in ascending order, separated by commas, including repeated factors.`,latex:`${value}=?`,answer:{kind:'tuple',values:factors.map(String)},params:{value},hints:['Try dividing by the smallest prime, 2, then continue with larger primes.','Keep dividing by a prime until it no longer divides evenly.'],solution:[{text:`Repeated division into prime factors gives ${value} = ${factors.join(' × ')}.`},{text:'Every listed factor is prime; their product recovers the original integer.'}],expression:{type:'call',fn:'primeFactorization',args:[num(value)]}};
  },
  'arithmetic.division-with-remainder': ({rng,max}:GeneratorContext):ProblemDraft => {
    const divisor=rng.int(2,max),quotient=rng.int(0,max),remainder=rng.int(1,divisor-1),dividend=divisor*quotient+remainder;
    return {statement:`Divide ${dividend} by ${divisor}. Give the nonnegative integer quotient and the remainder, in that order.`,latex:`${dividend}\\div${divisor}`,answer:{kind:'tuple',values:[String(quotient),String(remainder)],labels:['quotient','remainder']},params:{dividend,divisor},hints:['Find the greatest multiple of the divisor that does not exceed the dividend.','The remainder must be at least 0 and smaller than the divisor.'],solution:[{text:`${divisor} × ${quotient} = ${divisor*quotient} ≤ ${dividend}.`},{text:`Remainder = ${dividend} − ${divisor*quotient} = ${remainder}.`},{text:`Check: ${dividend} = ${divisor} × ${quotient} + ${remainder}, with ${remainder} < ${divisor}.`}],expression:{type:'call',fn:'quotientAndRemainder',args:[num(dividend),num(divisor)]}};
  },
  'decimals.multiply': ({rng,max}:GeneratorContext):ProblemDraft => {
    const a=rng.int(1,max*100),b=rng.int(1,max*100),left=(a/100).toFixed(2),right=(b/100).toFixed(2),value=q(BigInt(a)*BigInt(b),10000).toFraction(),precision=finiteDecimalPlaces(value);
    return {...make(`Multiply ${left} by ${right}. Enter the exact decimal product.`,`${left}\\times${right}`,value,{a,b},['Multiply as whole-number hundredths.','Each operand has two decimal places, so the unscaled product has four decimal places.'],[`${a} × ${b} = ${a*b}.`,`Divide by 10,000 to obtain ${Number(q(value)).toFixed(precision)}.`],op('*',{type:'number',value:left},{type:'number',value:right})),answer:decimalAnswer(value,precision)};
  },
  'decimals.divide': ({rng,max}:GeneratorContext):ProblemDraft => {
    const divisorUnits=rng.int(1,max*100),quotientUnits=rng.int(1,max*100),dividendUnits=divisorUnits*quotientUnits,dividendScale=10000,divisorScale=100,dividend=q(dividendUnits,dividendScale),divisor=q(divisorUnits,divisorScale),value=q(quotientUnits,100).toFraction(),precision=finiteDecimalPlaces(value),left=dividend.valueOf().toFixed(4),right=divisor.valueOf().toFixed(2);
    return {...make(`Divide ${left} by ${right}. Enter the exact decimal quotient.`,`${left}\\div${right}`,value,{dividendUnits,dividendScale,divisorUnits,divisorScale},['Multiply both the dividend and divisor by the same power of ten to make the divisor a whole number.','Check your quotient by multiplying it by the original divisor.'],[`(${dividendUnits}/10000) ÷ (${divisorUnits}/100) = ${dividendUnits}/(${divisorUnits} × 100).`,`The exact quotient is ${Number(q(value)).toFixed(precision)}.`],op('/',{type:'number',value:left},{type:'number',value:right})),answer:decimalAnswer(value,precision)};
  },
  'decimals.round': ({rng,max}:GeneratorContext):ProblemDraft => {
    const units=rng.int(1,max*1000),places=rng.int(0,2),value=q(units,1000).round(places).toFraction(),shown=(units/1000).toFixed(3),rounded=Number(q(value)).toFixed(places),step=10**(3-places),remainder=units%step;
    return {...make(`Round ${shown} to ${places} decimal ${places===1?'place':'places'}. At an exact halfway point, round up.`,shown,value,{units,places},['Look at the first digit after the final decimal place you will keep.','If that digit is 5 or more, increase the retained digit; carry if necessary.'],[`The discarded part is ${remainder}/${step} of one rounding unit.`,`It is ${2*remainder>=step?'at least':'less than'} one half, so round ${2*remainder>=step?'up':'down'}.`,`The result is ${rounded}.`],{type:'call',fn:'roundHalfUp',args:[{type:'number',value:shown},num(places)]}),answer:decimalAnswer(value,places)};
  },
  'decimals.subtract': ({rng,max}:GeneratorContext):ProblemDraft => {
    let a=rng.int(1,max*100),b=rng.int(1,max*100);if(a<b)[a,b]=[b,a];const left=(a/100).toFixed(2),right=(b/100).toFixed(2),value=q(a-b,100).toFraction(),precision=finiteDecimalPlaces(value);
    return {...make(`Subtract ${right} from ${left}. Enter the exact decimal difference.`,`${left}-${right}`,value,{a,b},['Align the decimal points so that like place values subtract.','Treat both numbers as counts of hundredths and regroup when needed.'],[`${a} hundredths − ${b} hundredths = ${a-b} hundredths.`,`The difference is ${Number(q(value)).toFixed(precision)}.`],op('-',{type:'number',value:left},{type:'number',value:right})),answer:decimalAnswer(value,precision)};
  },
  'arithmetic.missing-addend': ({integer}:GeneratorContext):ProblemDraft => {
    const known=integer(),missing=integer(),total=known+missing;
    return {...make(`Find the missing integer: ${known} + □ = ${total}.`,`${n(known)}+\\square=${total}`,missing,{known,total},['Addition and subtraction undo each other.','Subtract the known addend from the total.'],[`Missing addend = ${total} − (${known}) = ${missing}.`,`Check: ${known} + (${missing}) = ${total}.`],op('=',op('+',num(known),{type:'symbol',name:'missing'}),num(total))),answer:{kind:'rational',value:String(missing),form:'integer'}};
  },
  'arithmetic.missing-subtrahend': ({integer}:GeneratorContext):ProblemDraft => {
    const missing=integer(),difference=integer(),minuend=missing+difference;
    return {...make(`Find the missing integer: ${minuend} − □ = ${difference}.`,`${n(minuend)}-\\square=${difference}`,missing,{minuend,difference},['The amount removed is the gap between the starting value and the final value.','Subtract the stated difference from the starting value.'],[`Missing subtrahend = ${minuend} − (${difference}) = ${missing}.`,`Check: ${minuend} − (${missing}) = ${difference}.`],op('=',op('-',num(minuend),{type:'symbol',name:'missing'}),num(difference))),answer:{kind:'rational',value:String(missing),form:'integer'}};
  },
  'measurement.rectangle-perimeter': ({rng,max}:GeneratorContext):ProblemDraft => {
    const width=rng.int(1,max),height=rng.int(1,max),perimeter=2*(width+height);
    return {...make(`A rectangle is ${width} units wide and ${height} units high. What is its perimeter in length units?`,`P=?`,perimeter,{width,height},['Perimeter is the distance around the outside, not the area inside.','A rectangle has two sides of each stated length.'],[`Add all four sides: ${width} + ${height} + ${width} + ${height}.`,`The perimeter is ${perimeter} units.`],op('*',num(2),op('+',num(width),num(height)))),diagram:{type:'rectangle',width,height,labels:[String(width),String(height)],caption:`Rectangle with width ${width} and height ${height}.`}};
  },
  'measurement.cuboid-volume': ({rng,max}:GeneratorContext):ProblemDraft => {
    const length=rng.int(1,max),width=rng.int(1,max),height=rng.int(1,max),volume=length*width*height;
    return make(`A rectangular cuboid has length ${length}, width ${width}, and height ${height}, all in units. Find its volume in cubic units.`,`V=?`,volume,{length,width,height},['First find the number of unit squares in one base layer.','Multiply by the number of layers along the height.'],[`One base layer has ${length} × ${width} = ${length*width} unit squares.`,`${height} layers contain ${length*width} × ${height} = ${volume} unit cubes.`],op('*',num(length),num(width),num(height)));
  }
} satisfies Record<string,(c:GeneratorContext)=>ProblemDraft>);

export const skills: SkillDefinition[] = foundationCatalog.map(meta=>({...meta,version:'1',generate:generators[meta.id]}));
