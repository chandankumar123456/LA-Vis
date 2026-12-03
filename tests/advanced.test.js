import test from 'node:test';
import assert from 'node:assert/strict';
import {apply,multiply,transpose,dot,sub,norm} from '../src/math.js';
import {factorLU,luSolve,eigen2,symmetricEigen,quadraticFacts,specialFacts} from '../src/advanced-math.js';
const close=(a,b,eps=1e-9)=>assert.ok(norm(sub(a,b))<eps,a+' vs '+b);

test('Pivoted LU reconstructs the permuted matrix and gets determinant parity',()=>{
 const A=[[0,2,1],[2,1,0],[1,0,1]],f=factorLU(A);
 multiply(f.L,f.U).forEach((row,i)=>close(row,multiply(f.P,A)[i]));
 assert.equal(f.determinant,-5);
 assert.ok(f.steps.some(step=>step.type==='swap'));
 assert.equal(factorLU([[1,2],[2,4]]).determinant,0);
 assert.ok(factorLU([[1e-80,0],[0,2e-80]]).determinant>0);
});
test('Eigen directions, rotation and defective repeated eigenvalue',()=>{
 const A=[[2,1],[0,3]], result=eigen2(A);
 assert.equal(result.kind,'distinct');
 for(const {value,directions} of result.values)directions.forEach(v=>close(apply(A,v),v.map(x=>value*x)));
 assert.equal(eigen2([[0,-1],[1,0]]).kind,'complex');
 assert.equal(eigen2([[2,1],[0,2]]).values[0].directions.length,1);
 assert.equal(eigen2([[2,0],[0,2]]).values[0].directions.length,2);
});
test('Symmetric eigensystem reconstructs A with orthonormal axes',()=>{
 const A=[[3,1,2],[1,4,-1],[2,-1,5]];
 const pairs=symmetricEigen(A);
 pairs.forEach(({value,vector})=>close(apply(A,vector),vector.map(x=>x*value)));
 pairs.forEach(({vector},i)=>pairs.forEach(({vector:w},j)=>assert.ok(Math.abs(dot(vector,w)-Number(i===j))<1e-10)));
});
test('Quadratic form uses the symmetric part and classifies its curvature',()=>{
 const A=[[2,4],[0,2]], x=[2,-1];
 const q=quadraticFacts(A,x);
 assert.equal(q.value,dot(x,apply(A,x)));
 assert.equal(q.kind,'Positive semidefinite');
 close(q.gradient,[4,4]);
 assert.equal(quadraticFacts([[2,0],[0,-1]],x).kind,'Indefinite');
 assert.equal(quadraticFacts([[0,1],[-1,0]],x).kind,'Zero form');
});
test('Oblique and orthogonal projections differ by symmetry',()=>{
 assert.equal(specialFacts([[1,1],[0,0]]).projection,'Oblique projection');
 assert.equal(specialFacts([[1,0],[0,0]]).projection,'Orthogonal projection');
 assert.equal(specialFacts([[0,-1],[1,0]]).orthogonal,true);
 assert.equal(specialFacts([[0,-1],[1,0]]).idempotent,false);
 assert.deepEqual(transpose([[0,-1],[1,0]]),[[0,1],[-1,0]]);
});


test('Pivoted triangular solves reuse factors for changing right-hand sides',()=>{
 const A=[[0,1,2],[1,3,2],[2,1,0]];
 for(const x of [[1,2,3],[-1,2,0]]){
  const b=apply(A,x),f=luSolve(A,b);
  close(f.x,x);
  close(apply(f.L,f.y),f.pb);
  close(apply(f.U,f.x),f.y);
 }
 assert.equal(luSolve([[1,2],[2,4]],[1,2]).x,null);
});
