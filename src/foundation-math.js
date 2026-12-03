import {identity,transpose,apply,add,sub,scale,dot,norm} from './math.js';

export const zero = n => Array(n).fill(0);
export const relativeTolerance = size => 32 * Number.EPSILON * Math.max(1,size);
const maximum = values => Math.max(0,...values.map(Math.abs));
export const columnMatrix = (columns,rows) => Array.from({length:rows},(_,i)=>columns.map(col=>col[i]));

function validate(a,b) {
 if(!Array.isArray(a)||!a.length||!Array.isArray(a[0])||!a.every(row=>Array.isArray(row)&&row.length===a[0].length&&row.every(Number.isFinite))) {
  throw new Error('Enter a rectangular matrix with finite entries.');
 }
 if(b!==undefined&&(!Array.isArray(b)||b.length!==a.length||!b.every(Number.isFinite))) throw new Error('The right-hand side must have one finite entry per row.');
}

/** @param {number[][]} a @param {number[]} [b] @param {boolean} [record] */
export function reduce(a,b,record=true) {
 validate(a,b);
 const m=a.length,n=a[0].length;
 const amplitude=maximum(a.flat())||1;
 const tolerance=relativeTolerance(Math.max(m,n));
 const original=a.map((row,i)=>b?[...row,b[i]]:[...row]);
 const rows=original.map(row=>row.map(x=>x/amplitude));
 const pivots=[],magnitudes=[],steps=[];
 const capture=(stage,message,active=[])=>{if(record)steps.push({stage,message,active,rows:rows.map(row=>row.slice())});};
 if(record)steps.push({stage:'Start',message:'Write the input matrix'+(b?' and its right-hand side.':'.'),active:[],rows:original});
 if(amplitude!==1)capture('Scale','Divide every row by '+amplitude+'. This global scaling preserves the solution set.');
 let pivot=0;
 for(let col=0;col<n&&pivot<m;col++) {
  let best=pivot;
  for(let j=pivot+1;j<m;j++)if(Math.abs(rows[j][col])>Math.abs(rows[best][col]))best=j;
  if(Math.abs(rows[best][col])<=tolerance) continue;
  if(best!==pivot) {
   [rows[best],rows[pivot]]=[rows[pivot],rows[best]];
   capture('Forward','Swap R'+(pivot+1)+' and R'+(best+1)+'.',[pivot,best]);
  }
  pivots.push(col);magnitudes.push(Math.abs(rows[pivot][col]));
  for(let j=pivot+1;j<m;j++) {
   const factor=rows[j][col]/rows[pivot][col];
   if(!factor)continue;
   rows[j]=sub(rows[j],scale(rows[pivot],factor));rows[j][col]=0;
   capture('Forward','R'+(j+1)+' ← R'+(j+1)+' − ('+Number(factor.toPrecision(6))+')R'+(pivot+1)+'.',[j,pivot]);
  }
  pivot++;
 }
 if(pivot<m)for(let j=pivot;j<m;j++)for(let k=0;k<n;k++)if(Math.abs(rows[j][k])<=tolerance)rows[j][k]=0;
 const ref=rows.map(row=>row.slice());
 capture('REF','The pivot positions move right down the rows. Entries below each pivot are zero.');
 for(let i=pivots.length-1;i>=0;i--) {
  const col=pivots[i], divisor=rows[i][col];
  if(divisor!==1) {
   rows[i]=scale(rows[i],1/divisor);rows[i][col]=1;
   capture('Backward','Divide R'+(i+1)+' by '+Number(divisor.toPrecision(6))+'.',[i]);
  }
  for(let j=0;j<i;j++) {
   const factor=rows[j][col];if(!factor)continue;
   rows[j]=sub(rows[j],scale(rows[i],factor));rows[j][col]=0;
   capture('Backward','R'+(j+1)+' ← R'+(j+1)+' − ('+Number(factor.toPrecision(6))+')R'+(i+1)+'.',[j,i]);
  }
 }
 capture('RREF','Every leading entry is 1 and is the only nonzero entry in its column.');
 const free=Array.from({length:n},(_,i)=>i).filter(i=>!pivots.includes(i));
 const kernel=free.map(col=>{
  const x=zero(n);x[col]=1;
  pivots.forEach((j,i)=>x[j]=-rows[i][col]||0);
  return x;
 });
 const rank=pivots.length;
 const largestRhs=b?maximum(rows.map(row=>row[n])):0;
 const inconsistent=!!b&&rows.slice(rank).some(row=>Math.abs(row[n])>tolerance*largestRhs);
 const particular=b&&!inconsistent?zero(n):null;
 if(particular)pivots.forEach((j,i)=>particular[j]=rows[i][n]);
 return {ref,rref:rows,steps,pivots,free,rank,nullity:n-rank,kernel,particular,
  status:inconsistent?'inconsistent':free.length?'infinite':'unique',tolerance,
  pivotSpread:rank?maximum(magnitudes)/Math.min(...magnitudes):null,
  residual:particular&&b?norm(sub(apply(a,particular),b)):null};
}

/** @param {number[][]} a */
export function exactIntegerRank(a) {
 if(!a.flat().every(Number.isSafeInteger))return null;
 const rows=a.map(row=>row.map(BigInt));
 let rank=0, denominator=1n;
 for(let c=0;c<a[0].length&&rank<rows.length;c++) {
  const index=rows.findIndex((row,i)=>i>=rank&&row[c]!==0n);
  if(index<0)continue;
  [rows[index],rows[rank]]=[rows[rank],rows[index]];
  const pivot=rows[rank][c];
  for(let i=rank+1;i<rows.length;i++) {
   for(let j=c+1;j<a[0].length;j++) rows[i][j]=(pivot*rows[i][j]-rows[i][c]*rows[rank][j])/denominator;
   rows[i][c]=0n;
  }
  denominator=pivot;rank++;
 }
 return rank;
}

/** @param {number[][]} a */
export function fundamental(a) {
 const info=reduce(a,undefined,false);
 const left=reduce(transpose(a),undefined,false);
 return {rank:info.rank,row:info.rref.slice(0,info.rank),column:info.pivots.map(j=>a.map(row=>row[j])),kernel:info.kernel,left:left.kernel,pivots:info.pivots};
}

/** @param {number[][]} columns @param {number} n */
export function basisOf(columns,n) {
 if(!columns.length)return [];
 const info=reduce(columnMatrix(columns,n),undefined,false);
 return info.pivots.map(i=>columns[i].slice());
}

/** @param {number[][]} columns @param {number[]} target */
export function coordinates(columns,target) {
 return reduce(columnMatrix(columns,target.length),target,false);
}

/** @param {number[][]} columns @param {number} n */
export function extendBasis(columns,n) {
 return basisOf([...columns,...identity(n)],n);
}

/** @param {number[][]} columns @param {number} n */
export function complement(columns,n) {
 return columns.length?reduce(columns,undefined,false).kernel:identity(n);
}

/** @param {number[][]} u @param {number[][]} v @param {number} n */
export function subspaces(u,v,n) {
 const U=basisOf(u,n),V=basisOf(v,n);
 const both=[...U,...V.map(vector=>scale(vector,-1))];
 const shared=reduce(columnMatrix(both,n),undefined,false).kernel.map(x=>apply(columnMatrix(U,n),x.slice(0,U.length)));
 const intersection=basisOf(shared,n);
 const sum=basisOf([...U,...V],n);
 const outside=(from,to)=>from.find(vector=>coordinates(to,vector).status==='inconsistent');
 const p=outside(U,V),q=outside(V,U);
 return {U,V,intersection,sum,direct:!intersection.length,equal:!p&&!q,uInV:!p,vInU:!q,
  unionIsSpace:!p||!q,witness:p&&q?{p,q,sum:add(p,q)}:null};
}

/** @param {number[][]} vectors */
export function orthogonalize(vectors) {
 const basis=[],steps=[];
 const tolerance=relativeTolerance(vectors.length);
 for(const v of vectors) {
  const length=norm(v);
  let residual=v.slice();
  const removed=[];
  for(const u of basis) {
   const part=scale(u,dot(residual,u));
   residual=sub(residual,part);removed.push(part);
  }
  // A second modified Gram-Schmidt pass reduces accumulated cancellation.
  for(const u of basis)residual=sub(residual,scale(u,dot(residual,u)));
  const magnitude=norm(residual),unit=magnitude>length*tolerance?scale(residual,1/magnitude):null;
  steps.push({original:v,removed,residual,unit});
  if(unit)basis.push(unit);
 }
 return {basis,steps};
}

/** @param {number[]} x @param {number[][]} vectors */
export function project(x,vectors) {
 const {basis}=orthogonalize(vectors);
 const projection=basis.reduce((sum,u)=>add(sum,scale(u,dot(x,u))),zero(x.length));
 return {projection,residual:sub(x,projection),basis};
}

/** @param {number[][]} a @param {string} op @param {number} target @param {number} source @param {number} [factor] */
export function rowOperation(a,op,target,source,factor=1) {
 validate(a);
 if(!a[target]||!a[source])throw new Error('Select valid row numbers.');
 const rows=a.map(row=>row.slice());
 if(op==='swap'){[rows[target],rows[source]]=[rows[source],rows[target]];return rows;}
 if(!Number.isFinite(factor))throw new Error('Enter a finite scalar.');
 if(op==='scale'){
  if(!factor)throw new Error('Scaling a row requires a nonzero scalar.');
  rows[target]=scale(rows[target],factor);
 } else if(op==='add'){
  if(target===source)throw new Error('Select different rows for a row replacement.');
  rows[target]=add(rows[target],scale(rows[source],factor));
 } else throw new Error('Select an elementary row operation.');
 if(!rows[target].every(Number.isFinite))throw new Error('This row operation would overflow.');
 return rows;
}

