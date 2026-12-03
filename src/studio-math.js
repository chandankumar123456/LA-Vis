import {identity,transpose,add,sub,scale,dot,norm} from './math.js';

/** @typedef {{p:bigint,q:bigint}} Rational */
/** @param {bigint} a @param {bigint} b */
function gcd(a,b) {
 a=a<0n?-a:a;b=b<0n?-b:b;
 while(b!==0n)[a,b]=[b,a%b];
 return a;
}
/** @param {bigint} p @param {bigint} q */
function rational(p,q=1n) {
 if(q===0n)throw Error('A fraction cannot have a zero denominator.');
 if(q<0n){p=-p;q=-q;}
 const d=gcd(p,q);
 return {p:p/d,q:q/d};
}
function decimal(text) {
 const match=/^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(text.trim());
 if(!match||!(match[2]||match[3]))throw Error('Enter an integer, a decimal or a fraction.');
 const [,sign,whole,frac='',exponent='0']=match;
 const shift=Number(exponent)-frac.length;
 if(Math.abs(shift)>100||whole.length+frac.length>80)throw Error('Exact mode allows up to 80 digits and decimal shifts up to 100.');
 const digits=BigInt((sign==='-'?'-':'')+(whole+frac));
 return shift>=0?rational(digits*10n**BigInt(shift)):rational(digits,10n**BigInt(-shift));
}
/** @param {Rational} a @param {Rational} b */
const divid=(a,b)=>rational(a.p*b.q,a.q*b.p);
/** @param {Rational} a @param {Rational} b */
const times=(a,b)=>rational(a.p*b.p,a.q*b.q);
/** @param {Rational} a @param {Rational} b */
const minus=(a,b)=>rational(a.p*b.q-b.p*a.q,a.q*b.q);
/** @param {Rational} a */
const print=a=>String(a.p)+(a.q===1n?'':'/'+a.q);
export function parseRational(input) {
 const parts=String(input).replaceAll('−','-').split('/');
 if(parts.length===1)return decimal(parts[0]);
 if(parts.length===2)return divid(decimal(parts[0]),decimal(parts[1]));
 throw Error('Use at most one fraction bar.');
}
/** @param {(string|number)[][]} a @param {(string|number)[]} [b] */
export function exactReduce(a,b) {
 const m=a.length,n=a[0]?.length;
 if(!m||!n||m>5||n>5||!a.every(r=>r.length===n)||(b&&b.length!==m))throw Error('Exact elimination supports rectangular matrices up to 5 × 5.');
 const rows=a.map((row,i)=>(b?[...row,b[i]]:row).map(parseRational));
 const pivots=[],steps=[];
 const snapshot=()=>rows.map(row=>row.map(print));
 const capture=(stage,message,active=[])=>steps.push({stage,message,active,rows:snapshot()});
 capture('Start','Start with exact input fractions.');
 let r=0;
 function clear(target,source,col,stage) {
  if(rows[target][col].p===0n)return;
  const factor=divid(rows[target][col],rows[source][col]);
  rows[target]=rows[target].map((x,j)=>minus(x,times(factor,rows[source][j])));
  capture(stage,'R'+(target+1)+' ← R'+(target+1)+' − ('+print(factor)+')R'+(source+1)+'.',[target,source]);
 }
 for(let c=0;c<n&&r<m;c++){
  const k=rows.findIndex((row,i)=>i>=r&&row[c].p!==0n);
  if(k<0)continue;
  if(k!==r){[rows[r],rows[k]]=[rows[k],rows[r]];capture('Forward','Swap R'+(r+1)+' and R'+(k+1)+'.',[r,k]);}
  for(let i=r+1;i<m;i++)clear(i,r,c,'Forward');
  pivots.push(c);r++;
 }
 const ref=snapshot();capture('REF','Read the leading entries in exact row echelon form.');
 for(let i=r-1;i>=0;i--){
  const c=pivots[i],pivot=rows[i][c];
  if(pivot.p!==pivot.q){rows[i]=rows[i].map(x=>divid(x,pivot));capture('Backward','Divide R'+(i+1)+' by '+print(pivot)+'.',[i]);}
  for(let k=0;k<i;k++)clear(k,i,c,'Backward');
 }
 capture('RREF','The leading entries are 1 and their columns are cleared.');
 const free=Array.from({length:n},(_,i)=>i).filter(i=>!pivots.includes(i));
 const inconsistent=!!b&&rows.slice(r).some(row=>row[n].p!==0n);
 return {steps,ref,rref:snapshot(),pivots,free,rank:r,status:inconsistent?'inconsistent':free.length?'infinite':'unique'};
}

/** One-sided Jacobi, with an independently accumulated right factor. @param {number[][]} a */
export function svd(a) {
 const m=a.length,n=a[0].length, amplitude=Math.max(0,...a.flat().map(Math.abs));
 const columns=transpose(a).map(c=>c.map(x=>x/(amplitude||1))), right=identity(n);
 const tolerance=32*Number.EPSILON*Math.max(m,n);
 for(let sweep=0;sweep<64;sweep++){
  let changed=false;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
   const x=columns[i],y=columns[j],xx=dot(x,x),yy=dot(y,y),xy=dot(x,y);
   if(Math.min(xx,yy)<tolerance**2||Math.abs(xy)<=Number.EPSILON*Math.sqrt(xx*yy))continue;
   const tau=(yy-xx)/(2*xy);
   const t=(tau<0?-1:1)/(Math.abs(tau)+Math.hypot(1,tau));
   const c=1/Math.hypot(1,t), s=t*c;
   columns[i]=sub(scale(x,c),scale(y,s));columns[j]=add(scale(x,s),scale(y,c));
   const u=right[i],v=right[j];right[i]=sub(scale(u,c),scale(v,s));right[j]=add(scale(u,s),scale(v,c));
   changed=true;
  }
  if(!changed)break;
 }
 const sorted=columns.map((col,i)=>({col,v:right[i],length:norm(col)})).sort((a,b)=>b.length-a.length);
 const threshold=tolerance*(sorted[0]?.length||1);
 const components=sorted.filter(q=>q.length>threshold).map(({col,v,length})=>({u:scale(col,1/length),v,sigma:length*amplitude}));
 return {components,kernel:sorted.filter(q=>q.length<=threshold).map(q=>q.v),threshold:threshold*amplitude};
}
/** @param {number[][]} a @param {number[]} b */
export function leastSquares(a,b) {
 const spectrum=svd(a);
 const x=Array(a[0].length).fill(0),projected=Array(a.length).fill(0);
 for(const {u,v,sigma} of spectrum.components) {
  const c=dot(u,b);
  x.forEach((_,i)=>{x[i]+=v[i]*c/sigma;});
  projected.forEach((_,i)=>{projected[i]+=u[i]*c;});
 }
 return {x,projected,residual:sub(b,projected),spectrum};
}
export function diagnoseDimension(meta,value) {
 if(!meta)return null;
 const {kind,m,n,rank}=meta;
 const ambient=kind==='left'?m:n,other=kind==='left'?n:m;
 const world=kind==='left'?'output':'input';
 const correct=kind==='complement'?rank:ambient-rank;
 if(value===correct)return null;
 if(kind==='complement'&&value===n-rank)return {code:'complement',reason:'You counted the null space itself. The question asks for its orthogonal complement, the row space.',formula:n+' − ('+n+' − '+rank+') = '+rank};
 if(value===other-rank&&m!==n)return {code:'ambient',reason:'You subtracted rank from the other ambient dimension. This question belongs to the '+world+' world.',formula:ambient+' − '+rank+' = '+correct};
 if(value===rank&&kind!=='complement')return {code:'rank',reason:'You found the rank. Nullity counts how many directions are left over in the '+world+' world.',formula:ambient+' − '+rank+' = '+correct};
 return {code:'dimension',reason:'Start with the '+world+' dimension and identify which subspace the question asks for.',formula:kind==='complement'?n+' − ('+n+' − '+rank+') = '+rank:ambient+' − '+rank+' = '+correct};
}
export function dimensionQuestion(kind='nullity',previous=null) {
 const choices=[[3,5,1],[4,6,2],[6,4,2],[5,7,3],[7,5,3],[3,6,2]].filter(([m,n,r])=>!(m===previous?.m&&n===previous?.n&&r===previous?.rank));
 const [m,n,rank]=choices[Math.floor(Math.random()*choices.length)];
 const A=Array.from({length:m},(_,i)=>Array.from({length:n},(_,j)=>i<rank?(i===j?1:j>=rank?((i+2)*(j+1))%5:0):0));
 const answer=kind==='complement'?rank:(kind==='left'?m:n)-rank;
 const target=kind==='complement'?'the dimension orthogonal to the entire right null space':kind==='left'?'the left nullity':'the right nullity';
 return {route:'rank',type:'NAT',text:'A '+m+' × '+n+' matrix has rank '+rank+'. Find '+target+'.',answer,
  solution:'The input dimension is '+n+' and the output dimension is '+m+'. The requested dimension is '+answer+'.',A,dimensionTask:{m,n,rank,kind}};
}


/** @param {(string|number)[][]} a @param {string} op @param {number} target @param {number} source @param {string|number} [factor] */
export function exactRowOperation(a,op,target,source,factor='1') {
 const rows=a.map(row=>row.map(parseRational));
 if(!rows[target]||!rows[source])throw Error('Select valid row numbers.');
 if(op==='swap')[rows[target],rows[source]]=[rows[source],rows[target]];
 else {
  const k=parseRational(factor);
  if(op==='scale'){
   if(!k.p)throw Error('Scaling a row requires a nonzero scalar.');
   rows[target]=rows[target].map(x=>times(x,k));
  } else if(op==='add'){
   if(target===source)throw Error('Select different rows for a row replacement.');
   rows[target]=rows[target].map((x,i)=>minus(x,times(rows[source][i],rational(-k.p,k.q))));
  } else throw Error('Select an elementary row operation.');
 }
 return rows.map(row=>row.map(print));
}
