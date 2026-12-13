import test from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { math, createEngine, createRandom, validateAnswer, q, type Difficulty, type MathNode, type Problem, type SkillDefinition } from '../src/index';
import { parsePolynomial, parseRational } from '../src/core/parser';
import { verifyFoundationProblem } from './foundation-oracle';
import { verifyDomainProblem } from './domain-oracle';

const verify=(p:Problem)=>p.domain==='foundations'?verifyFoundationProblem(p):verifyDomainProblem(p);
function visit(n:MathNode):void{
  assert.ok(n&&typeof n==='object');
  if(n.type==='number'){assert.match(n.value,/^-?\d+(?:\.\d+|\/\d+)?$/);assert.ok(!n.value.endsWith('/0'));}
  else if(n.type==='symbol')assert.ok(n.name.length);
  else if(n.type==='operation')n.args.forEach(visit);
  else if(n.type==='list')n.items.forEach(visit);
  else if(n.type==='matrix')n.rows.forEach(row=>row.forEach(visit));
  else if(n.type==='call'){assert.ok(n.fn);n.args.forEach(visit);}
  else if(n.type==='text')assert.equal(typeof n.value,'string');
  else assert.fail('Unknown AST node');
}

test('every family generates reproducible, serializable, independently verified problems',async()=>{
  const catalog=math.listSkills();assert.ok(catalog.length>=78);assert.equal(new Set(catalog.map(s=>s.id)).size,catalog.length);
  for(const skill of catalog){
    for(const seed of [0,1,42,'exam-A']){
      const p=await math.generate({skill:skill.id,seed});
      assert.ok(verify(p),`Independent oracle failed: ${skill.id}:${seed}`);
      assert.deepEqual(p,await math.generate({skill:skill.id,seed}));
      assert.deepEqual(p,JSON.parse(JSON.stringify(p)));
      assert.ok(math.validate(p,math.formatAnswer(p.answer)).correct,`Canonical answer rejected: ${skill.id}`);
      assert.ok(p.hints.length&&p.solution.length&&p.statement&&p.latex);visit(p.expression);
      const choices=math.generateDistractors(p);assert.equal(choices.length,new Set(choices).size);
      for(const choice of choices)assert.equal(math.validate(p,choice).correct,false);
    }
    for(const prerequisite of skill.prerequisites)assert.ok(catalog.some(s=>s.id===prerequisite),`Missing prerequisite ${prerequisite}`);
  }
});

test('exact rational answers accept equivalent fractions, decimals and bounded arithmetic',()=>{
  const answer={kind:'rational',value:'3/4'} as const;
  for(const input of ['3/4','6/8','0.75','(1+2)/4','3 ÷ 4'])assert.ok(validateAnswer(answer,input).correct,input);
  for(const input of ['0.750001','2/3','3/0','Infinity','NaN','alert(1)','globalThis.process','2**3'])assert.equal(validateAnswer(answer,input).correct,false,input);
  assert.equal(parseRational('-1 1/2').toFraction(),'-3/2');
  assert.equal(parseRational('-0 1/2').toFraction(),'-1/2');
  assert.equal(parseRational('-2^2').toFraction(),'-4');
  assert.equal(parseRational('(-2)^2').toFraction(),'4');
});

test('fraction value and requested reduced form are distinguished',()=>{
  const answer={kind:'rational',value:'3/4',form:'reduced'} as const;
  assert.ok(validateAnswer(answer,'3/4').correct);
  assert.equal(validateAnswer(answer,'6/8').correct,false);
  assert.match(validateAnswer(answer,'6/8').feedback,/value is right/);
  assert.equal(validateAnswer(answer,'0.75').correct,false);
});

test('polynomial checking handles factored equivalents without numerical guessing',()=>{
  const answer: import('../src/core/types').AnswerSpec={kind:'polynomial',coefficients:['-6','-1','1'],variable:'x'};
  for(const input of ['x^2-x-6','(x-3)(x+2)','x*x-x-6','-6+x*(x-1)'])assert.ok(validateAnswer(answer,input).correct,input);
  for(const input of ['x^2+x-6','x^2-x','(x^2-x-6)/(x-x)','sin(x)','x^999999','x^(-1)'])assert.equal(validateAnswer(answer,input).correct,false,input);
  assert.deepEqual(parsePolynomial('2/3*x + 0.5').map(x=>x.toFraction()),['1/2','2/3']);
  assert.throws(()=>parsePolynomial('('.repeat(30)+'1'+')'.repeat(30)));
});

test('sets ignore order, reject duplicates and accept the empty set',()=>{
  assert.ok(validateAnswer({kind:'set',values:['1','2']},'{2,1}').correct);
  assert.ok(validateAnswer({kind:'set',values:[]},'{}').correct);
  assert.ok(validateAnswer({kind:'set',values:[]},'∅').correct);
  assert.equal(validateAnswer({kind:'set',values:['1','2']},'1,2,2').correct,false);
  assert.equal(validateAnswer({kind:'tuple',values:['1','2']},'2,1').correct,false);
  assert.ok(validateAnswer({kind:'matrix',rows:[['1','0'],['0','1']]},'1,0;0,1').correct);
  assert.ok(validateAnswer({kind:'matrix',rows:[['1','0'],['0','1']]},'[[1,0],[0,1]]').correct);
});

test('property: independent cross products establish exact fraction equivalence',()=>{
  fc.assert(fc.property(fc.integer({min:-100000,max:100000}),fc.integer({min:1,max:10000}),fc.integer({min:1,max:100}), (n,d,k)=>{
    const answer={kind:'rational',value:`${n}/${d}`} as const;
    assert.ok(validateAnswer(answer,`${n*k}/${d*k}`).correct);
    assert.equal(validateAnswer(answer,`${n*k+1}/${d*k}`).correct,false);
  }),{numRuns:1000,seed:20261203});
});

test('property: exact rational arithmetic agrees with integer cross multiplication',()=>{
  fc.assert(fc.property(fc.integer({min:-1000,max:1000}),fc.integer({min:1,max:1000}),fc.integer({min:-1000,max:1000}),fc.integer({min:1,max:1000}), (a,b,c,d)=>{
    const sum=q(a,b).add(q(c,d));assert.equal(sum.s*sum.n*BigInt(b)*BigInt(d),(BigInt(a)*BigInt(d)+BigInt(c)*BigInt(b))*sum.d);
  }),{numRuns:1000,seed:20261203});
});

test('parameter boundaries, unsupported settings, and impossible ranges fail clearly',async()=>{
  for(const config of [
    {skill:'unknown',seed:1},
    {skill:'arithmetic.addition',seed:NaN},
    {skill:'arithmetic.addition',seed:''},
    {skill:'arithmetic.addition',seed:1,difficulty:{maxNumber:0}},
    {skill:'arithmetic.addition',seed:1,difficulty:{degree:2}},
    {skill:'algebra.linear-equations.two-step',seed:1,difficulty:{coefficientRange:[0,0]}},
    {skill:'algebra.linear-equations.two-step',seed:1,difficulty:{reasoningSteps:3}}
  ])await assert.rejects(math.generate(config as never));
  await assert.rejects(math.generateBatch({skill:'arithmetic.addition',seed:1},10001));
  await assert.rejects(math.generateBatch({skill:'arithmetic.addition',seed:1},4,{chunkSize:0}));
  const signal=AbortSignal.abort();await assert.rejects(math.generateBatch({skill:'arithmetic.addition',seed:1},10,{signal}),{name:'AbortError'});
});

test('batches have reproducible seeds and support cooperative cancellation',async()=>{
  const config={skill:'arithmetic.addition',seed:'a'.repeat(256)};
  const a=await math.generateBatch(config,10,{chunkSize:3});
  assert.equal(new Set(a.map(p=>p.id)).size,10);
  for(const p of a)assert.deepEqual(p,await math.generate({skill:p.skill,seed:p.seed,difficulty:p.difficulty}));
  assert.deepEqual(a,await math.generateBatch(config,10));
  const controller=new AbortController();
  await assert.rejects(math.generateBatch(config,100,{chunkSize:10,signal:controller.signal,onProgress:n=>{if(n>=10)controller.abort();}}),{name:'AbortError'});
});

test('changing the sign setting preserves operand magnitudes in arithmetic variants',async()=>{
  for(let seed=0;seed<20;seed++){
    const p=await math.generate({skill:'arithmetic.addition',seed,difficulty:{maxNumber:20}});
    const v=await math.generateVariant(p,{allowNegatives:true});
    assert.equal(p.params.a,Math.abs(v.params.a as number));assert.equal(p.params.b,Math.abs(v.params.b as number));
  }
});

test('plugins stay framework independent and registered IDs cannot collide',async()=>{
  const plugin:SkillDefinition={id:'example.double',title:'Double',domain:'foundations',description:'Double two.',version:'1',parameters:[],prerequisites:[],tags:[],answerFormat:'integer',level:'Elementary',generate:()=>({statement:'Double two.',latex:'2+2',answer:{kind:'rational',value:'4'},expression:{type:'number',value:'2'},params:{value:2},hints:['Add two to itself.'],solution:[{text:'2+2=4.'}]})};
  const local=createEngine({skills:[plugin]});assert.ok(local.validate(await local.generate({skill:plugin.id,seed:1}),'4').correct);
  assert.throws(()=>local.registerSkill(plugin));
});

test('random integer samples remain in bounds, exclude zero when requested, and reproduce',()=>{
  const a=createRandom('test'),b=createRandom('test');
  for(let i=0;i<1000;i++){assert.equal(a.int(-3,9),b.int(-3,9));const value=a.nonzero(-1,1);b.nonzero(-1,1);assert.ok(value===1||value===-1);}
  assert.throws(()=>a.nonzero(0,0));assert.throws(()=>a.int(2,1));
});

test('print export escapes untrusted titles and preserves complete prompts and seeds',async()=>{
  const p=await math.generate({skill:'arithmetic.addition',seed:'worksheet'});
  const html=math.exportWorksheet([p],{title:'<script>alert(1)</script>',includeAnswers:true});
  assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>alert'));assert.ok(html.includes(p.statement));assert.ok(html.includes('worksheet'));assert.ok(html.includes('<math'));
});


test('malformed decimals and mismatched lists cannot masquerade as correct values',()=>{
  for(const input of ['1.2.3','2..3','1 2'])assert.equal(validateAnswer({kind:'rational',value:'9/25'},input).status,'invalid');
  assert.equal(validateAnswer({kind:'tuple',values:['1','2']},'[1,2)').status,'invalid');
  assert.equal(validateAnswer({kind:'set',values:['1','2']},'{1,2]').status,'invalid');
  assert.ok(validateAnswer({kind:'tuple',values:['1','3']},'(1+1)/2,(3+3)/2').correct);
  assert.equal(validateAnswer({kind:'matrix',rows:[['1','2'],['3','4']]},'[[[1],[2]],[[3],[4]]]').status,'invalid');
});

test('a plugin cannot shadow an unloaded catalog family',()=>{
  const engine=createEngine({catalog:math.listSkills()});
  assert.throws(()=>engine.registerSkill({...math.listSkills()[0],version:'1',generate:()=>{throw Error('must not run')}}));
});

test('zero coefficients serialize canonically without negative zero',async()=>{
  for(const [skill,seed] of [['algebra.quadratics.real-roots','stress-v1-300'],['functions.trigonometry.quadrantal-cosine','stress-v1-1500']]){
    const p=await math.generate({skill,seed,difficulty:{maxNumber:2,allowNegatives:true}});
    assert.deepEqual(p,JSON.parse(JSON.stringify(p)));
  }
});


test('required final forms distinguish equivalent working from finished answers',async()=>{
  const expanded={kind:'polynomial',coefficients:['-6','-1','1'],variable:'x',form:'expanded'} as import('../src/core/types').AnswerSpec;
  assert.equal(validateAnswer(expanded,'(x-3)(x+2)').correct,false);
  assert.equal(validateAnswer(expanded,'x^2+2x-3x-6').correct,false);
  assert.ok(validateAnswer(expanded,'x^2-x-6').correct);
  assert.ok(validateAnswer(expanded,'(x^2-x-6)').correct);
  assert.ok(validateAnswer(expanded,'(1)*x^2-(1)*x-6').correct);
  const p=await math.generate({skill:'arithmetic.addition',seed:4});
  assert.equal(math.validate(p,`${p.params.a}+${p.params.b}`).correct,false);
  assert.ok(math.validate(p,math.formatAnswer(p.answer)).correct);
});
