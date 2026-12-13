import test from 'node:test';
import assert from 'node:assert/strict';
import { math, createRandom } from '../src/index';
import type { Difficulty, GeneratorContext, ProblemDraft } from '../src/core/types';
import { skills } from '../src/domains/foundations';
import { verifyFoundationProblem } from './foundation-oracle';

export const extensionIds = [
  'fractions.compare','fractions.of-quantity','fractions.to-decimal','fractions.mixed-to-improper',
  'percentages.reverse','ratios.proportional-sharing','number-theory.prime-factorization',
  'arithmetic.division-with-remainder','decimals.multiply','decimals.divide','decimals.round',
  'decimals.subtract','arithmetic.missing-addend','arithmetic.missing-subtrahend',
  'measurement.rectangle-perimeter','measurement.cuboid-volume'
];

test('sixteen foundation extensions verify at parameter boundaries and round-trip exactly',async()=>{
  const catalog=math.listSkills();
  for(const id of extensionIds){
    const metadata=catalog.find(s=>s.id===id)!;assert.ok(metadata);
    for(const maxNumber of [2,1000])for(let seed=0;seed<30;seed++){
      const difficulty:Difficulty={maxNumber};
      if(metadata.parameters.includes('allowNegatives'))difficulty.allowNegatives=true;
      if(metadata.parameters.includes('terms'))difficulty.terms=seed%2?2:8;
      const p=await math.generate({skill:id,seed:`extension-boundary-${seed}`,difficulty});
      assert.ok(verifyFoundationProblem(p),`${id}:${seed}`);
      assert.deepEqual(p,JSON.parse(JSON.stringify(p)));
      assert.deepEqual(p,await math.generate({skill:id,seed:p.seed,difficulty}));
      assert.ok(math.validate(p,math.formatAnswer(p.answer)).correct,`${id}: canonical answer`);
      assert.equal(p.provenance[0].kind,'original');
    }
  }
});

test('prime factorization keeps multiplicities, rejects composite factors and preserves order',async()=>{
  let repeated=false;
  for(let seed=0;seed<100;seed++){
    const p=await math.generate({skill:'number-theory.prime-factorization',seed,difficulty:{maxNumber:20}});
    assert.equal(p.answer.kind,'tuple');if(p.answer.kind!=='tuple')continue;
    const factors=p.answer.values.map(Number);
    assert.equal(factors.reduce((a,b)=>a*b,1),p.params.value);
    if(new Set(factors).size<factors.length)repeated=true;
    if(factors.length>1){
      const collapsed=[factors[0]*factors[1],...factors.slice(2)].join(',');
      assert.equal(math.validate(p,collapsed).correct,false);
      assert.equal(verifyFoundationProblem({...p,answer:{kind:'tuple',values:collapsed.split(',')}}),false);
    }
    if(new Set(factors).size>1)assert.equal(math.validate(p,[...factors].reverse().join(',')).correct,false);
  }
  assert.ok(repeated,'The sample must include repeated prime factors.');
});

test('quotient and remainder satisfy the division identity and the strict remainder bound',async()=>{
  let zeroQuotient=false;
  for(let seed=0;seed<100;seed++){
    const p=await math.generate({skill:'arithmetic.division-with-remainder',seed,difficulty:{maxNumber:2}});
    assert.equal(p.answer.kind,'tuple');if(p.answer.kind!=='tuple')continue;
    const [quotient,remainder]=p.answer.values.map(Number),divisor=p.params.divisor as number;
    assert.equal(quotient*divisor+remainder,p.params.dividend);
    assert.ok(remainder>0&&remainder<divisor);
    if(quotient===0)zeroQuotient=true;
    assert.equal(math.validate(p,`${quotient-1}, ${remainder+divisor}`).correct,false);
  }
  assert.ok(zeroQuotient);
});

test('proportional sharing preserves both the total and ordered ratios',async()=>{
  for(const terms of [2,8])for(let seed=0;seed<30;seed++){
    const p=await math.generate({skill:'ratios.proportional-sharing',seed,difficulty:{terms,maxNumber:1000}});
    assert.equal(p.answer.kind,'tuple');if(p.answer.kind!=='tuple')continue;
    const shares=p.answer.values.map(BigInt),weights=(p.params.weights as number[]).map(BigInt);
    assert.equal(shares.length,terms);assert.equal(shares.reduce((a,b)=>a+b,0n),BigInt(p.params.total as number));
    for(let i=1;i<terms;i++)assert.equal(shares[i]*weights[0],shares[0]*weights[i]);
  }
});

function withInputs(id:string,values:number[]):ProblemDraft {
  const integers=[...values],rng=createRandom('fixed-inputs');
  rng.int=()=>{const value=integers.shift();if(value===undefined)throw new Error('Missing test fixture input');return value;};
  const context:GeneratorContext={rng,max:1000,difficulty:{maxNumber:1000},integer:()=>{throw new Error('Unexpected signed sampling');}};
  return skills.find(s=>s.id===id)!.generate(context);
}

test('decimal rounding handles exact ties and carries without binary rounding errors',()=>{
  for(const [units,places,expected] of [[1005,2,1.01],[9995,2,10],[1499,0,1],[1500,0,2],[999,1,1],[5,2,0.01]]){
    const p=withInputs('decimals.round',[units,places]);
    assert.equal(p.answer.kind,'decimal');if(p.answer.kind==='decimal')assert.equal(p.answer.value,expected);
  }
});

test('decimal tasks require finished decimal notation, integer tasks reject expression-only answers',async()=>{
  for(const skill of ['fractions.to-decimal','decimals.multiply','decimals.divide','decimals.round','decimals.subtract']){
    const p=await math.generate({skill,seed:'final-form',difficulty:{maxNumber:12}});
    assert.equal(p.answer.kind,'decimal');if(p.answer.kind!=='decimal')continue;
    assert.ok(math.validate(p,math.formatAnswer(p.answer)).correct);
    assert.equal(math.validate(p,`${math.formatAnswer(p.answer)}/1`).correct,false);
  }
  for(const skill of ['arithmetic.missing-addend','arithmetic.missing-subtrahend']){
    const p=await math.generate({skill,seed:'final-form'});
    assert.equal(p.answer.kind,'rational');if(p.answer.kind!=='rational')continue;
    assert.equal(math.validate(p,`${p.answer.value}/1`).correct,false);
    assert.equal(math.validate(p,`${p.answer.value}+0`).correct,false);
  }
});

test('reverse percentages recover original values for both increases and decreases',async()=>{
  const directions=new Set<number>();
  for(let seed=0;seed<100;seed++){
    const p=await math.generate({skill:'percentages.reverse',seed,difficulty:{maxNumber:1000}});
    directions.add(p.params.direction as number);assert.ok(verifyFoundationProblem(p));
    assert.equal(p.answer.kind,'rational');if(p.answer.kind!=='rational')continue;
    const original=BigInt(p.answer.value),percent=BigInt(p.params.percent as number),direction=BigInt(p.params.direction as number);
    assert.equal(original*(100n+direction*percent),BigInt(p.params.updatedNumerator as number));
  }
  assert.equal(directions.size,2);
});
