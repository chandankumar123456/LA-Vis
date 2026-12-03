import {identity,transpose,multiply,apply,scale,sub,dot,norm} from './math.js';

const epsilon=64*Number.EPSILON;
const amplitude=a=>Math.max(0,...a.flat().map(Math.abs));
const squared=x=>x*x;
const clone=a=>a.map(row=>row.slice());
const normalize=x=>scale(x,1/(norm(x)||1));
const difference=(a,b)=>Math.max(0,...a.flatMap((row,i)=>row.map((x,j)=>Math.abs(x-b[i][j]))));

/** @param {number[][]} a */
export function factorLU(a) {
 const n=a.length, unit=amplitude(a)||1;
 const u=a.map(row=>row.map(value=>value/unit)), l=identity(n), p=identity(n);
 let swaps=0;
 const steps=[];
 const output=()=>u.map(row=>scale(row,unit));
 const save=(type,message,active=[])=>steps.push({type,message,active,L:clone(l),U:output(),P:clone(p)});
 save('start','Start with P = I, L = I, and U = A.');
 for(let k=0;k<n;k++) {
  let pivot=k;
  for(let i=k+1;i<n;i++)if(Math.abs(u[i][k])>Math.abs(u[pivot][k]))pivot=i;
  if(u[pivot][k]===0){save('zero','Column '+(k+1)+' has no pivot in the remaining rows.',[k]);continue;}
  if(pivot!==k) {
   [u[k],u[pivot]]=[u[pivot],u[k]];
   [p[k],p[pivot]]=[p[pivot],p[k]];
   for(let j=0;j<k;j++)[l[k][j],l[pivot][j]]=[l[pivot][j],l[k][j]];
   swaps++;
   save('swap','Swap rows '+(k+1)+' and '+(pivot+1)+' in U and P. Swap their earlier multipliers in L.',[k,pivot]);
  }
  for(let i=k+1;i<n;i++){
   const factor=u[i][k]/u[k][k];
   if(!factor)continue;
   l[i][k]=factor;
   for(let j=k+1;j<n;j++)u[i][j]-=factor*u[k][j];
   u[i][k]=0;
   save('eliminate','Clear entry ('+(i+1)+', '+(k+1)+') and store the multiplier in L.',[i,k]);
  }
 }
 save('finish','The factors satisfy P A = L U.');
 const U=output();
 const residual=difference(multiply(p,a),multiply(l,U));
 const determinant=(swaps%2?-1:1)*U.reduce((product,row,i)=>product*row[i],1);
 return {P:p,L:l,U,swaps,steps,residual,determinant:determinant||0};
}

/** @param {number[][]} a */
export function eigen2(a) {
 const unit=amplitude(a)||1;
 const S=a.map(row=>row.map(x=>x/unit));
 const [[w,b],[c,d]]=S, sum=w+d, product=w*d-b*c;
 const discriminant=squared(w-d)+4*b*c;
 const tolerance=epsilon*Math.max(squared(w-d),4*Math.abs(b*c),Number.MIN_VALUE);
 if(discriminant < -tolerance)return {kind:'complex',real:sum*unit/2,imaginary:Math.sqrt(-discriminant)*unit/2,values:[]};
 if(Math.abs(discriminant)<=tolerance) {
  const value=sum/2, rows=[[w-value,b],[c,d-value]];
  const strongest=rows[norm(rows[0])>=norm(rows[1])?0:1];
  const directions=norm(strongest)>epsilon?[normalize([-strongest[1],strongest[0]])]:identity(2);
  return {kind:'repeated',values:[{value:value*unit,directions}],real:null,imaginary:null};
 }
 const root=Math.sqrt(discriminant), first=(sum+(sum<0?-1:1)*root)/2;
 const values=[first,product/first].sort((x,y)=>y-x).map(value=>{
  const rows=[[w-value,b],[c,d-value]];
  const r=rows[norm(rows[0])>=norm(rows[1])?0:1];
  return {value:value*unit,directions:[normalize([-r[1],r[0]])]};
 });
 return {kind:'distinct',values,real:null,imaginary:null};
}

/** @param {number[][]} a */
export function symmetricPart(a) {
 const t=transpose(a);
 return a.map((row,i)=>row.map((x,j)=>x/2+t[i][j]/2));
}

/** Symmetric Jacobi rotations. Input is real and symmetric. @param {number[][]} a */
export function symmetricEigen(a) {
 const n=a.length, unit=amplitude(a)||1;
 const m=a.map(row=>row.map(value=>value/unit)), v=identity(n);
 for(let k=0;k<80*n*n;k++){
  let i=0,j=0,peak=0;
  for(let r=0;r<n;r++)for(let c=r+1;c<n;c++){
   if(Math.abs(m[r][c])>peak){i=r;j=c;peak=Math.abs(m[r][c]);}
  }
  if(peak<=epsilon)break;
  const off=m[i][j],tau=(m[j][j]-m[i][i])/(2*off);
  const t=(tau<0?-1:1)/(Math.abs(tau)+Math.hypot(1,tau));
  const c=1/Math.hypot(1,t),s=t*c;
  m[i][i]-=t*off;m[j][j]+=t*off;
  m[i][j]=0;m[j][i]=0;
  for(let r=0;r<n;r++){
   if(r!==i&&r!==j) {
    const x=m[r][i],y=m[r][j];
    m[r][i]=m[i][r]=c*x-s*y;m[r][j]=m[j][r]=s*x+c*y;
   }
   const x=v[r][i],y=v[r][j];
   v[r][i]=c*x-s*y;v[r][j]=s*x+c*y;
  }
 }
 return transpose(v).map((vector,i)=>({vector,value:m[i][i]*unit})).sort((x,y)=>y.value-x.value);
}

/** @param {number[][]} a @param {number[]} x */
export function quadraticFacts(a,x) {
 const S=symmetricPart(a), pairs=symmetricEigen(S);
 const threshold=epsilon*Math.max(Number.MIN_VALUE,amplitude(S))*a.length;
 const positive=pairs.filter(q=>q.value>threshold).length;
 const negative=pairs.filter(q=>q.value<-threshold).length;
 const zero=a.length-positive-negative;
 const kind=positive&&negative?'Indefinite':positive?(zero?'Positive semidefinite':'Positive definite'):
  negative?(zero?'Negative semidefinite':'Negative definite'):'Zero form';
 const sx=apply(S,x);
 return {S,pairs,positive,negative,zero,kind,threshold,value:dot(x,sx),gradient:scale(sx,2),hessian:S.map(row=>scale(row,2)),
  principal:pairs.map(q=>dot(q.vector,x))};
}

/** @param {number[][]} a */
export function specialFacts(a) {
 const I=identity(a.length), t=transpose(a), n=a.length;
 const product=multiply(a,a), gram=multiply(t,a);
 const unit=amplitude(a),tol=epsilon*n;
 const symmetryError=difference(a,t), idempotenceError=difference(product,a), orthogonalityError=difference(gram,I);
 const symmetric=symmetryError<=tol*Math.max(unit,Number.MIN_VALUE);
 const idempotent=idempotenceError<=tol*Math.max(unit,unit*unit,Number.MIN_VALUE);
 const orthogonal=orthogonalityError<=tol*Math.max(1,unit*unit);
 const diagonal=a.every((row,i)=>row.every((x,j)=>i===j||Math.abs(x)<=unit*tol));
 const upper=a.every((row,i)=>row.every((x,j)=>i<=j||Math.abs(x)<=unit*tol));
 const lower=a.every((row,i)=>row.every((x,j)=>i>=j||Math.abs(x)<=unit*tol));
 const off=a.flatMap((row,i)=>row.filter((_,j)=>i!==j));
 const skewSymmetric=amplitude(a.map((row,i)=>row.map((x,j)=>x+t[i][j])))<=tol*Math.max(unit,Number.MIN_VALUE);
 const trace=a.reduce((sum,row,i)=>sum+row[i],0);
 return {symmetric,idempotent,orthogonal,diagonal,upper,lower,skewSymmetric,trace,product,gram,
  symmetryError,idempotenceError,orthogonalityError,offDiagonalLength:norm(off),
  projection:idempotent?(symmetric?'Orthogonal projection':'Oblique projection'):null};
}

/** @param {number[][]} a @param {number[]} b */
export function luSolve(a,b) {
 const factor=factorLU(a), n=a.length, pb=apply(factor.P,b);
 const y=Array(n).fill(0),x=Array(n).fill(0);
 const limit=epsilon*n*amplitude(a);
 if(factor.U.some((row,i)=>Math.abs(row[i])<=limit))return {...factor,x:null,y:null,pb};
 for(let i=0;i<n;i++)y[i]=pb[i]-dot(factor.L[i].slice(0,i),y.slice(0,i));
 for(let i=n-1;i>=0;i--)x[i]=(y[i]-dot(factor.U[i].slice(i+1),x.slice(i+1)))/factor.U[i][i];
 return {...factor,x,y,pb,solveResidual:norm(sub(apply(a,x),b))};
}

