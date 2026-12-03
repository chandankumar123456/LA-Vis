import test from 'node:test';
import assert from 'node:assert/strict';
import {apply,dot,norm,transpose} from '../src/math.js';
import {reduce,fundamental,subspaces,coordinates,project,extendBasis,orthogonalize,exactIntegerRank,rowOperation} from '../src/foundation-math.js';

const A=[[1,2,0,3],[0,0,1,2],[2,4,1,8]];
const close=(a,b)=>assert.ok(norm(a.map((x,i)=>x-b[i]))<1e-8);
test('Rectangular pivots track original columns and free variables',()=>{
 const info=reduce(A);
 assert.deepEqual(info.pivots,[0,2]);
 assert.deepEqual(info.free,[1,3]);
 assert.deepEqual(info.rref,[[1,2,0,3],[0,0,1,2],[0,0,0,0]]);
 assert.ok(info.steps.some(step=>step.stage==='REF'));
});
test('Affine solution families, inconsistency, zero and unique systems',()=>{
 const result=reduce(A,[7,3,17]);
 assert.equal(result.status,'infinite');
 close(apply(A,result.particular),[7,3,17]);
 assert.equal(reduce(A,[7,3,18]).status,'inconsistent');
 assert.equal(reduce([[0,0,0],[0,0,0]],[0,0]).nullity,3);
 assert.equal(reduce([[1,0],[0,1],[1,1]],[1,2,3]).status,'unique');
 assert.equal(reduce([[1e-12,0],[0,1e-12]],[1e-12,2e-12]).rank,2);
});
test('Four fundamental subspaces span complete orthogonal pairs',()=>{
 const f=fundamental(A);
 assert.deepEqual(f.column,[[1,0,2],[0,1,1]]);
 assert.equal(f.row.length,2);assert.equal(f.kernel.length,2);assert.equal(f.left.length,1);
 for(const n of f.kernel) {
  close(apply(A,n),[0,0,0]);
  for(const r of f.row) assert.ok(Math.abs(dot(r,n))<1e-8);
 }
 for(const l of f.left) {
  close(apply(transpose(A),l),[0,0,0,0]);
  for(const c of f.column) assert.ok(Math.abs(dot(c,l))<1e-8);
 }
 f.row.concat(f.kernel).forEach((_,i,all)=>{if(i===0)assert.equal(reduce(transpose(all)).rank,4);});
});
test('Basis extraction, membership and extension',()=>{
 const U=[[1,0,1],[0,1,1],[1,1,2]];
 assert.equal(coordinates(U,[1,1,2]).status,'infinite');
 assert.equal(coordinates(U,[0,0,1]).status,'inconsistent');
 assert.equal(coordinates([], [0,0,0]).status,'unique');
 assert.equal(coordinates([], [0,0,1]).status,'inconsistent');
 assert.equal(extendBasis(U,3).length,3);
});
test('Subspace algebra returns actual sum, intersection and a union witness',()=>{
 const U=[[1,0,0],[0,1,0]],V=[[0,1,0],[0,0,1]];
 const result=subspaces(U,V,3);
 assert.equal(result.sum.length,3);assert.equal(result.intersection.length,1);
 assert.equal(result.direct,false);assert.equal(result.unionIsSpace,false);
 assert.equal(coordinates(U,result.witness.sum).status,'inconsistent');
 assert.equal(coordinates(V,result.witness.sum).status,'inconsistent');
 const nested=subspaces(U,[[1,1,0]],3);
 assert.equal(nested.unionIsSpace,true);
 assert.equal(subspaces(U,U,3).equal,true);
 assert.equal(subspaces([],V,3).direct,true);
});
test('Projection residual and Gram-Schmidt are orthogonal',()=>{
 const basis=[[1,0,1],[0,1,1]],x=[4,2,6], out=project(x,basis);
 close(out.projection,x);close(out.residual,[0,0,0]);
 const other=project([3,0,0],basis);
 for(const b of basis)assert.ok(Math.abs(dot(b,other.residual))<1e-10);
 const gs=orthogonalize([[1,0,1],[0,1,1],[1,1,2]]);
 assert.equal(gs.basis.length,2);
 assert.ok(Math.abs(dot(...gs.basis))<1e-12);
 assert.ok(gs.basis.every(q=>Math.abs(norm(q)-1)<1e-12));
});
test('Controlled-rank rectangular products preserve rank and annihilate both kernels',()=>{
 let seed=109;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%9)-4;
 for(let i=0;i<100;i++){
  const r=1+i%3,m=4+i%2,n=5+i%3;
  const u=Array.from({length:m},(_,j)=>Array.from({length:r},(_,k)=>j<r?+(j===k):rnd()));
  const v=Array.from({length:r},(_,j)=>Array.from({length:n},(_,k)=>k<r?+(j===k):rnd()));
  const a=u.map(row=>transpose(v).map(col=>dot(row,col)));
  const f=fundamental(a);
  assert.equal(f.rank,r);assert.equal(f.kernel.length,n-r);assert.equal(f.left.length,m-r);
  f.kernel.forEach(k=>close(apply(a,k),Array(m).fill(0)));
  f.left.forEach(k=>close(apply(transpose(a),k),Array(n).fill(0)));
 }
});

test('GATE-style 4 × 5 rank-two dimensions distinguish the ambient spaces',()=>{
 const f=fundamental([[1,0,1,2,0],[0,1,1,0,2],[1,1,2,2,2],[2,-1,1,4,-2]]);
 assert.deepEqual([f.row.length,f.kernel.length,f.column.length,f.left.length],[2,3,2,2]);
 assert.ok(f.row.every(v=>v.length===5)&&f.kernel.every(v=>v.length===5));
 assert.ok(f.column.every(v=>v.length===4)&&f.left.every(v=>v.length===4));
});
test('Exact integer rank flags a numerically lost direction without claiming singularity',()=>{
 const x=100000000;
 const a=[[x,x+1],[x+1,x+2]];
 assert.equal(exactIntegerRank(a),2);
 assert.equal(reduce(a,undefined,false).rank,1);
 assert.throws(()=>reduce([[1],[1,2]]),/rectangular/);
 assert.throws(()=>reduce([[Infinity]]),/finite/);
});

test('Manual elementary operations are reversible on the augmented matrix',()=>{
 const augmented=[[1,2,3],[0,4,5]];
 const swap=rowOperation(augmented,'swap',0,1);
 assert.deepEqual(swap,[[0,4,5],[1,2,3]]);
 const scaled=rowOperation(swap,'scale',0,1,2);
 assert.deepEqual(scaled,[[0,8,10],[1,2,3]]);
 const added=rowOperation(scaled,'add',1,0,-.25);
 assert.deepEqual(added,[[0,8,10],[1,0,.5]]);
 assert.deepEqual(augmented,[[1,2,3],[0,4,5]]);
 assert.throws(()=>rowOperation(augmented,'scale',0,1,0),/nonzero/);
 assert.throws(()=>rowOperation(augmented,'add',0,0,-1),/different rows/);
});

