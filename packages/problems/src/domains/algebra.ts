import { define,draft,Q,str,rational,tuple,set,polynomial,signed,poly,coefficients,evaluate,operation,numberNode,variable } from './shared';
export const skills = [
  define('algebra.linear-equations.two-step',c=>{
    if(c.difficulty.reasoningSteps!==undefined&&c.difficulty.reasoningSteps!==2)throw new RangeError('This family supports exactly 2 reasoning steps');
    const range=c.difficulty.coefficientRange??[c.difficulty.allowNegatives?-c.max:1,c.max];
    if(!Number.isSafeInteger(range[0])||!Number.isSafeInteger(range[1])||range[0]>range[1]||range[0]===0&&range[1]===0)throw new RangeError('coefficientRange must contain a nonzero integer');
    const a=c.rng.nonzero(range[0],range[1]), b=signed(c);
    const x=Q(signed(c),c.difficulty.allowFractions?c.rng.int(2,Math.max(2,c.max)):1), rhs=x.mul(a).add(b);
    const lhs=poly([b,a]);
    return draft(`Solve for x: ${lhs} = ${str(rhs)}.`,`${poly([b,a],'x',true)}=${str(rhs)}`,rational(x),{a,b,rhs:str(rhs)},['Undo the constant term first.','Then divide both sides by the coefficient of x.'],[{text:`Subtract ${b} from both sides.`,latex:`${a}x=${str(rhs.sub(b))}`},{text:`Divide both sides by ${a}.`,latex:`x=${str(x)}`}],{expression:operation('=',operation('+',operation('*',numberNode(a),variable),numberNode(b)),numberNode(str(rhs))),misconceptions:['Subtracting the coefficient instead of dividing.','Changing only one side of the equation.']});
  }),
  define('algebra.linear-equations.both-sides',c=>{
    const a=signed(c),delta=c.rng.int(1,c.max),b=signed(c),x=signed(c),d=a+delta,e=b-delta*x;
    return draft(`Solve ${poly([b,a])} = ${poly([e,d])}.`,`${poly([b,a],'x',true)}=${poly([e,d],'x',true)}`,rational(x),{a,b,d,e},['Subtract the smaller x term from both sides.','Keep equal operations on both sides while isolating x.'],[`Subtract ${a}x: ${b} = ${poly([e,delta])}.`,`Subtract ${e}: ${b-e} = ${delta}x.`,`Divide by ${delta}: x = ${x}.`]);
  }),
  define('algebra.quadratics.real-roots',c=>{
    const r=signed(c),s=r+c.rng.int(1,c.max),coeff=[r*s || 0,-r-s,1];
    return draft(`Find all real roots of ${poly(coeff)} = 0.`,`${poly(coeff,'x',true)}=0`,set([r,s]),{coeff},['Find two numbers whose sum is the x coefficient and whose product is the constant.','Set each factor equal to zero.'],[{text:'Factor the quadratic.',latex:`(${poly([-r,1],'x',true)})(${poly([-s,1],'x',true)})=0`},`The zero-product property gives x = ${r} or x = ${s}.`]);
  }),
  define('algebra.polynomials.expand-product',c=>{
    const a=signed(c),b=signed(c),d=signed(c),e=signed(c),out=[b*e,a*e+b*d,a*d];
    return draft(`Expand (${poly([b,a])})(${poly([e,d])}).`,`(${poly([b,a],'x',true)})(${poly([e,d],'x',true)})`,polynomial(out,'expanded'),{a,b,d,e},['Multiply every term in the first bracket by every term in the second.','Combine the two terms in x.'],[`The quadratic term is ${a*d}x^2.`,`The x coefficient is (${a})(${e}) + (${b})(${d}) = ${out[1]}.`,`The constant is ${b*e}; the result is ${poly(out)}.`]);
  }),
  define('algebra.polynomials.evaluate',c=>{const coeff=coefficients(c),x=signed(c),ans=evaluate(coeff,x);return draft(`Evaluate ${poly(coeff)} at x = ${x}.`,`${poly(coeff,'x',true)},\\quad x=${x}`,rational(ans),{coeff,x},['Substitute the given value for every x.','Evaluate powers before multiplying and adding.'],[`Substitute x = ${x}.`,`The terms sum to ${str(ans)}.`]);}),
  define('algebra.systems.two-variable',c=>{
    const a=signed(c),b=signed(c),x=signed(c),y=signed(c),d=a,e=b+1,f=a*x+b*y,g=d*x+e*y;
    return draft(`Solve the system: ${a}x + (${b})y = ${f}; ${d}x + (${e})y = ${g}.`,`\\begin{cases}${a}x+(${b})y=${f}\\\\${d}x+(${e})y=${g}\\end{cases}`,tuple([x,y]),{matrix:[[a,b],[d,e]],rhs:[f,g]},['Subtract the first equation from the second.','Substitute the resulting y into either equation.'],[`Subtract equations: y = ${g-f}.`,`Then ${a}x = ${f-b*y}.`,`Therefore x = ${x}, y = ${y}.`]);
  }),
  define('algebra.inequalities.integer-bound',c=>{const a=c.rng.int(1,c.max),b=signed(c),bound=signed(c),rhs=a*bound+b;return draft(`What is the largest integer x satisfying ${poly([b,a])} < ${rhs}?`,`${poly([b,a],'x',true)}<${rhs}`,rational(bound-1),{a,b,rhs},['Isolate x. The positive coefficient preserves the inequality direction.','A strict inequality excludes its boundary.'],[`Subtract ${b} and divide by ${a}: x < ${bound}.`,`The largest permitted integer is ${bound-1}.`]);}),
  define('algebra.exponents.solve',c=>{const base=c.rng.int(2,Math.min(c.max,12)),exponent=c.rng.int(1,6),value=base**exponent;return draft(`Solve ${base}^x = ${value}.`,`${base}^x=${value}`,rational(exponent),{base,value},['Express the right side as a power of the same base.','For a positive base different from 1, equal powers have equal exponents.'],[`${value} = ${base}^${exponent}.`,`Therefore x = ${exponent}.`]);})
];
