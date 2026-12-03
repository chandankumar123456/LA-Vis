import test from 'node:test';
import assert from 'node:assert/strict';
import {identity,apply,multiply,solve,inverse,convert,analyze,gram,dot,norm,trace} from '../src/math.js';
import {examples,randomized} from '../src/content.js';
const D=[[2,5],[1,3]],v=[8,3],c=[9,-2],B=[[1,1],[1,2]];
function close(actual,expected) {
 assert.ok(actual);
 assert.equal(actual.length,expected.length);
 actual.forEach((x,i)=>assert.ok(Math.abs(x-expected[i])<=1e-8*Math.max(1,Math.abs(expected[i])),x+' vs '+expected[i]));
}
test('Default coefficients and reconstruction',()=>{
 close(solve(D,v),c);close(apply(D,c),v);assert.ok(Math.abs(analyze(D,v).determinant-1)<1e-12);
});
test('Identity and arbitrary conversions round-trip',()=>{
 close(convert(identity(2),identity(2),v),v);
 const alt=[[2,1],[0,1]],result=convert(B,alt,[3,2]);close(result,[-1,7]);close(convert(alt,B,result),[3,2]);
 multiply(multiply(inverse(B),alt),multiply(inverse(alt),B)).forEach((row,i)=>close(row,identity(2)[i]));
});
test('Singular consistency, rank and zero span',()=>{
 const p=[[1,2],[1,2]], z=[[0,0],[0,0]];
 assert.equal(inverse(p),null);assert.equal(analyze(p,v).status,'none');
 assert.equal(analyze(p,[3,3]).status,'infinite');assert.equal(analyze(p,[3,3]).rank,1);
 assert.equal(analyze(z,[0,1]).status,'none');assert.equal(analyze(z,[0,0]).status,'infinite');
});
test('Signed trace reaches (18,9) and then goes backward',()=>{
 const [first,second]=trace(D,c,1);
 assert.deepEqual(first.end,[18,9]);assert.deepEqual(second.start,[18,9]);assert.deepEqual(second.end,v);
 close(trace(D,c,.75)[1].end,[13,6]);
});
test('Gram norm equals the geometric length',()=>{
 const g=gram(D);assert.deepEqual(g,[[5,13],[13,34]]);assert.equal(dot(c,apply(g,c)),73);close([norm(c)],[Math.sqrt(85)]);
});
test('Condition estimate distinguishes size from sensitivity',()=>{
 const s=analyze([[1e-9,0],[0,1e-9]],[1e-9,2e-9]);
 assert.equal(s.rank,2);assert.equal(s.condition,1);close(s.solution,[1,2]);
 assert.ok(analyze([[1,1],[1,1.000001]],v).condition>1e6);
});
test('Arbitrary 3D conversions',()=>{
 const b=[[1,2,1],[2,1,2],[1,1,2]],d=[[1,1,0],[0,1,1],[0,0,2]];
 close(solve(d,[3,4,6]),[2,1,3]);
 const c=[-1,3,2],target=convert(b,d,c);close(apply(d,target),apply(b,c));close(convert(d,b,target),c);
});
test('Elimination ends at the reduced system',()=>{
 const s=analyze(D,v,true);assert.ok(s.steps.length>2);s.steps.at(-1).rows.forEach((row,i)=>close(row,[...identity(2)[i],c[i]]));
});
test('Seeded randomized reconstruction across 300 systems',()=>{
 let seed=9281;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)%19)-9;
 for(const n of [2,3])for(let i=0;i<150;i++){
  let a;do{a=identity(n).map(row=>row.map(random));}while(!inverse(a));
  const c=identity(n).map(random);close(solve(a,apply(a,c)),c);
 }
});
test('Experiments and randomized question answers are valid',()=>{
 examples.forEach(([,b,d,v],i)=>{assert.ok(solve(b,v));if(i!==6)close(apply(d,solve(d,v)),v);});
 for(const level of ['Beginner','Intermediate','Advanced','GATE-level'])for(let i=0;i<30;i++){
  const q=randomized(level),k=Number(q.title.match(/c([123])/)[1])-1;
  close([solve(q.setup[2],q.setup[3])[k]],[q.answer]);
 }
});

