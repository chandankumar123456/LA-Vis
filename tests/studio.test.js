import test from 'node:test';
import assert from 'node:assert/strict';
import {exactReduce,exactRowOperation,svd,leastSquares,dimensionQuestion,diagnoseDimension} from '../src/studio-math.js';
import {apply,transpose,dot,norm,sub} from '../src/math.js';

test('Exact elimination preserves entered fractions through every row operation',()=>{
 const solved=exactReduce([['1/3','1/2'],['2/3','1/5']],['5/6','13/15']);
 assert.deepEqual(solved.rref,[['1','0','1'],['0','1','1']]);
 assert.deepEqual(solved.pivots,[0,1]);
 assert.ok(solved.steps.some(step=>step.stage==='REF'));
 assert.deepEqual(exactReduce([['1','1'],['1','1.0000000000000001']]).pivots,[0,1]);
 assert.throws(()=>exactReduce([['1/0']]),/zero denominator/);
});
test('SVD reconstructs rectangular and rank-deficient maps',()=>{
 for(const a of [[[1,2,0,3],[0,0,1,2],[2,4,1,8]],[[2,0],[0,1],[1,1]],[[0,0],[0,0]]]){
  const f=svd(a);
  const n=a[0].length;
  for(let j=0;j<n;j++){
   const reconstructed=a.map((_,i)=>f.components.reduce((sum,{sigma,u,v})=>sum+sigma*u[i]*v[j],0));
   assert.ok(norm(sub(a.map(row=>row[j]),reconstructed))<1e-9);
  }
  for(const a of f.components)for(const b of f.components){
   assert.ok(Math.abs(dot(a.u,b.u)-(a===b?1:0))<1e-9);
   assert.ok(Math.abs(dot(a.v,b.v)-(a===b?1:0))<1e-9);
  }
 }
});
test('Least squares residual is orthogonal and the solution has minimum norm',()=>{
 const a=[[1,1],[2,2],[0,0]], b=[1,3,2];
 const q=leastSquares(a,b);
 assert.ok(norm(sub(q.x,[.7,.7]))<1e-9);
 assert.ok(norm(apply(transpose(a),q.residual))<1e-9);
 assert.ok(norm(sub(q.projected,[1.4,2.8,0]))<1e-9);
});
test('Practice distinguishes right and left nullity and generates a new case',()=>{
 const first={kind:'nullity',m:4,n:5,rank:2};
 assert.equal(diagnoseDimension(first,2).code,'ambient');
 const next=dimensionQuestion('nullity',first);
 assert.notDeepEqual(next.dimensionTask,first);
 const {m,n,rank}=next.dimensionTask;
 assert.equal(next.answer,n-rank);
 assert.equal(svd(next.A).components.length,rank);
 assert.notEqual(m,n);
});

test('Manual exact row replacement retains a third rather than a rounded decimal',()=>{
 assert.deepEqual(exactRowOperation([['1/3','2/3'],['1','1']],'add',1,0,'-1/3'),[['1/3','2/3'],['8/9','7/9']]);
 assert.throws(()=>exactRowOperation([['1']],'scale',0,0,'0'),/nonzero/);
});

