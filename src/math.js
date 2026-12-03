/** @param {number} n */
export const identity = n => Array.from({length:n}, (_, i) => Array.from({length:n}, (_, j) => +(i === j)));
/** @param {number[][]} a */
export const transpose = a => a[0].map((_,i) => a.map(row => row[i]));
/** @param {number[]} u @param {number[]} v */
export const dot = (u,v) => u.reduce((sum,x,i) => sum + x*v[i], 0);
/** @param {number[]} u */
export const norm = u => Math.hypot(...u);
/** @param {number[]} u @param {number[]} v */
export const add = (u,v) => u.map((x,i) => x+v[i]);
/** @param {number[]} u @param {number[]} v */
export const sub = (u,v) => u.map((x,i) => x-v[i]);
/** @param {number[]} u @param {number} t */
export const scale = (u,t) => u.map(x => x*t);
/** @param {number[][]} a @param {number[]} v */
export const apply = (a,v) => a.map(row => dot(row,v));
/** @param {number[][]} a @param {number[][]} b */
export const multiply = (a,b) => transpose(transpose(b).map(col => apply(a,col)));
/** @param {number[][]} a */
export const gram = a => multiply(transpose(a),a);
/** @param {number[]} u @param {number[]} v */
export const angle = (u,v) => norm(u) && norm(v) ? Math.acos(Math.max(-1,Math.min(1,dot(u,v)/norm(u)/norm(v))))*180/Math.PI : null;
/** @param {number[][]} a */
const amplitude = a => Math.max(...a.flat().map(Math.abs));
const tol = 16*Number.EPSILON;

// One-sided Jacobi rotations retain small singular values without squaring the matrix.
/** @param {number[][]} a */
function singularValues(a) {
  const cols = transpose(a);
  for (let pass=0;pass<24;pass++) {
    let changed=false;
    for(let i=0;i<cols.length;i++) for(let j=i+1;j<cols.length;j++) {
      const u=cols[i], v=cols[j], aa=dot(u,u), bb=dot(v,v), ab=dot(u,v);
      if (Math.abs(ab)<=Number.EPSILON*Math.sqrt(aa*bb) || !ab) continue;
      const tau=(bb-aa)/(2*ab);
      const t=(tau<0?-1:1)/(Math.abs(tau)+Math.hypot(1,tau));
      const c=1/Math.hypot(1,t), s=t*c;
      cols[i]=sub(scale(u,c),scale(v,s));
      cols[j]=add(scale(u,s),scale(v,c));
      changed=true;
    }
    if(!changed) break;
  }
  return cols.map(norm).sort((a,b)=>b-a);
}

/** @param {number[][]} a @param {number[]} rhs @param {boolean} [explain] */
function eliminate(a, rhs, explain=false) {
  const n=a.length, unit=amplitude(a)||1;
  const rows=a.map((row,i)=>[...row.map(x=>x/unit),rhs[i]/unit]);
  const steps=[];
  const capture=label=>{if(explain) steps.push({label, rows:rows.map(row=>row.slice())});};
  capture(unit===1?'Write the augmented matrix':'Scale the entire system by 1 ÷ '+unit);
  let rank=0, product=1;
  const threshold=tol*n;
  for(let col=0;col<n;col++) {
    let pivot=rank;
    for(let i=rank+1;i<n;i++) if(Math.abs(rows[i][col])>Math.abs(rows[pivot][col])) pivot=i;
    if(Math.abs(rows[pivot][col])<=threshold) continue;
    if(pivot!==rank) {
      [rows[pivot],rows[rank]]=[rows[rank],rows[pivot]];
      product *= -1;
      capture('Swap rows '+(pivot+1)+' and '+(rank+1));
    }
    const divisor=rows[rank][col];
    product*=divisor;
    if(divisor!==1) {
      rows[rank]=scale(rows[rank],1/divisor);
      capture('Divide row '+(rank+1)+' by its pivot ('+Number(divisor.toPrecision(6))+')');
    }
    for(let i=0;i<n;i++) {
      if(i===rank || !rows[i][col]) continue;
      const coefficient=rows[i][col];
      rows[i]=sub(rows[i],scale(rows[rank],coefficient));
      rows[i][col]=0;
      capture('R'+(i+1)+' ← R'+(i+1)+' − ('+Number(coefficient.toPrecision(6))+')R'+(rank+1));
    }
    rank++;
  }
  const inconsistent=rows.slice(rank).some(row=>Math.abs(row[n])>threshold*Math.max(...rhs.map(x=>Math.abs(x/unit)), Number.MIN_VALUE));
  return {solution:rank===n?rows.map(row=>row[n]):null, rank,
    determinant:rank===n?product*unit**n:0, steps,
    status:rank===n?'unique':inconsistent?'none':'infinite'};
}

/** @param {number[][]} a @param {number[]} v @param {boolean} [explain] */
export function analyze(a,v,explain=false) {
  const unit=amplitude(a)||1;
  const singular=singularValues(a.map(row=>row.map(x=>x/unit)));
  const result=eliminate(a,v,explain);
  return {...result, condition:result.rank===a.length?singular[0]/singular.at(-1):null,
    singularValues:singular.map(x=>x*unit)};
}
/** @param {number[][]} a @param {number[]} v */
export const solve = (a,v) => eliminate(a,v).solution;
/** @param {number[][]} a */
export const inverse = a => {
  const cols=identity(a.length).map(v=>solve(a,v));
  return cols.every(Boolean)?transpose(cols):null;
};
/** @param {number[][]} from @param {number[][]} to @param {number[]} c */
export const convert = (from,to,c) => solve(to,apply(from,c));

/** @param {number[][]} basis @param {number[]} coordinates @param {number} progress */
export function trace(basis, coordinates, progress) {
  const columns=transpose(basis);
  let start=coordinates.map(()=>0);
  return columns.map((column,i)=>{
    const value=coordinates[i], amount=Math.max(0,Math.min(1,progress*columns.length-i));
    const end=add(start,scale(column,value*amount));
    const segment={start,end,column,value,amount};
    start=add(start,scale(column,value));
    return segment;
  });
}

