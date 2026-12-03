import {add,apply,dot,identity,inverse,multiply,norm,scale,sub,transpose} from './math.js';
import {fundamental} from './foundation-math.js';
import {eigen2,factorLU,luSolve,quadraticFacts,specialFacts,symmetricEigen} from './advanced-math.js';
import {svd} from './studio-math.js';
import {vector,space,shades} from './foundation-plot.js';
import {detail,esc,matrix,pair} from './views.js';
import {fmt} from './foundation-model.js';

export const advancedRoutes=['quadratic','eigen','determinant','lu','special'];
export const advancedPresets={
 positive:{label:'Positive definite · bowl',matrix:[[3,1],[1,2]]},
 saddle:{label:'Indefinite · rotated saddle',matrix:[[1,2],[2,-1]]},
 flat:{label:'Positive semidefinite · trough',matrix:[[1,1],[1,1]]},
 negative:{label:'Negative definite · dome',matrix:[[-3,-1],[-1,-2]]},
 skew:{label:'Skew-symmetric · zero form',matrix:[[0,-2],[2,0]]},
 shear:{label:'Defective shear',matrix:[[1,1],[0,1]]},
 rotation:{label:'Quarter-turn · complex eigenvalues',matrix:[[0,-1],[1,0]]},
 reflection:{label:'Reflection · orientation reversal',matrix:[[1,0],[0,-1]]},
 orthoproject:{label:'Orthogonal projection',matrix:[[1,0],[0,0]]},
 oblique:{label:'Oblique projection',matrix:[[1,1],[0,0]]},
 pivot:{label:'LU example · requires pivoting',matrix:[[0,2,1],[2,1,0],[1,0,1]]},
 symmetric3:{label:'Three-dimensional symmetric map',matrix:[[3,1,0],[1,3,0],[0,0,1]]},
 blocks:{label:'Four-dimensional block map',matrix:[[2,1,0,0],[1,3,0,0],[0,0,2,-1],[0,0,1,2]]}
};
export const advancedPrompts={
 transform:['What does a matrix do to space?','Follow an input to its image, compare kernel and image, or apply a second map in the Composition view.'],
 quadratic:['Why does a quadratic form make a bowl, a trough, or a saddle?','Drag the probe in the contour view or edit its components. Compare the cross-term with the eigenvalues of the symmetric part.'],
 eigen:['Which directions keep their line under A?','Compare a real stretch with a quarter-turn. An eigenvector can reverse direction, but it stays on its original line.'],
 determinant:['How much does A stretch area or volume?','Compare the image of a unit cell and its orientation. Swap two rows to see the sign flip.'],
 lu:['How does elimination become a reusable factorization?','Advance through the pivot swaps and multipliers. Then change b without changing the factors.'],
 special:['Why does a projection stop moving after one application?','Compare Ax with A²x. Use the projection and partition views to inspect different matrix structures.'],
 svd:['Which inputs does A stretch, and what can a low-rank approximation keep?','Choose a singular pair and move the rank slider. The same rectangular matrix can be sent to the transformation or least-squares lab.']
};

const p=v=>pair(v,fmt);
const mat=a=>matrix(a,fmt);
const stats=rows=>'<dl class="f-values">'+rows.map(([key,value])=>'<dt>'+key+'</dt><dd>'+value+'</dd>').join('')+'</dl>';
const formula=html=>'<p class="f-equation">'+html+'</p>';
const yes=x=>x?'Yes':'No';
const scene=(dim,title,vectors=[],spaces=[],more={})=>({dim,title,vectors,spaces,...more});
const line=(from,value,color,width=1,solid=true)=>({from,value,color,width,solid});
const mark=(item,key)=>({...item,mark:key});
const axisMark=(matrix,i,j)=>matrix[i][j];
const basisColors=[shades.green,shades.orange,shades.purple,shades.blue,shades.white];

function formSlice(s) {
 const requested={xy:[0,1],xz:[0,2],yz:[1,2]}[s.squareSlice]??[0,1];
 return requested[1]<s.square.length?requested:[0,1];
}

function contours(a,radius,levels) {
 const cells=22,h=2*radius/cells;
 const grid=Array.from({length:cells+1},(_,i)=>Array.from({length:cells+1},(_,j)=>{
  const p=[-radius+h*i,-radius+h*j];
  return {p,z:dot(p,apply(a,p))};
 }));
 const segments=[];
 for(const [level,color] of levels)for(let i=0;i<cells;i++)for(let j=0;j<cells;j++){
  const [p,q,r,s]=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]];
  for(const triangle of [[p,q,r],[p,r,s]]){
   const intersections=[];
   for(let k=0;k<3;k++){
    const x=triangle[k],y=triangle[(k+1)%3];
    if((x.z<level)===(y.z<level))continue;
    const t=(level-x.z)/(y.z-x.z);
    intersections.push(add(x.p,scale(sub(y.p,x.p),t)));
   }
   if(intersections.length===2)segments.push(line(...intersections,color,1.5));
  }
 }
 return segments;
}

function quadratic(s,t) {
 const A=s.square,x=s.squareProbe, q=quadraticFacts(A,x);
 const [i,j]=formSlice(s), names=['x'+(i+1),'x'+(j+1)];
 const S2=[i,j].map(k=>[i,j].map(l=>axisMark(q.S,k,l)));
 const u=[x[i],x[j]];
 const f=p=>dot(p,apply(S2,p));
 const size=Math.max(Math.abs(S2[0][0]),Math.abs(S2[1][1]),Math.abs(S2[0][1]));
 const radius=3.2;
 const levelUnit=(size||1)*radius*radius/4;
 const axes=symmetricEigen(S2).map(({vector:v},k)=>space([v],'Principal axis '+(k+1),basisColors[k]));
 const levels=[[-2*levelUnit,shades.orange],[-levelUnit,shades.orange],[levelUnit,shades.blue],[2*levelUnit,shades.green]];
 const flat=scene(2,'Level curves',[
  vector(u,'Probe',shades.white,'quad-probe:'+i+':'+j)
 ],axes,{axisNames:names,fitRadius:Math.max(radius,norm(u)*1.12),segments:contours(S2,radius,levels),caption:'Sampled level curves for the selected coordinate slice. Negative levels are orange.'});
 const sampleCount=20, wire=[];
 const verticalScale=size ? .85/(size*radius) : 1;
 const height=point=>[...point,t*f(point)*verticalScale];
 for(let k=0;k<=10;k++)for(const direction of [0,1]){
  const value=-radius+2*radius*k/10;
  const wireColor=direction===0?shades.blue:shades.green;
  const point=(m)=>direction===0?[value,-radius+2*radius*m/sampleCount]:[-radius+2*radius*m/sampleCount,value];
  for(let m=0;m<sampleCount;m++)wire.push(line(height(point(m)),height(point(m+1)),wireColor,.9));
 }
 const surface=scene(3,'Surface of the slice',[],[],{axisNames:[...names,'q (scaled)'],fitRadius:Math.max(radius*1.1,Math.min(12,norm(u)*1.14)),segments:wire,
  points:[{value:height(u),color:shades.white,label:'q = '+fmt(t*f(u))}],
  caption:'The surface uses a vertical display factor of '+fmt(verticalScale)+'. Reported q values use the original units.'});
 const html='<h3 id="form-class">'+q.kind+'</h3>'+formula('q(x) = xᵀAx = <strong id="form-value">'+fmt(q.value)+'</strong>')+
  stats([['Input x',p(x)],['Symmetric part S',mat(q.S)],['Eigenvalues of S',p(q.pairs.map(pair=>pair.value))],['Positive / negative / zero',q.positive+' / '+q.negative+' / '+q.zero],['Gradient 2Sx',p(q.gradient)],['Slice value at probe',fmt(f(u))],['Contour values',size?p(levels.map(([level])=>level)):'q = 0 throughout']])+
  '<p>In principal coordinates y = Vᵀx, the cross-terms disappear and q = Σ λᵢyᵢ².</p>'+
  detail('Principal coordinates and Hessian',stats([['Principal coordinates',p(q.principal)],['Hessian 2S',mat(q.hessian)],['λ tolerance',fmt(q.threshold)]]))+
  detail('Why only the symmetric part matters','<p>The skew part K satisfies xᵀKx = −xᵀKx, so it contributes zero.</p>');
 return {scenes:s.quadView==='contour'?[flat]:s.quadView==='surface'?[surface]:[flat,surface],html,description:advancedPrompts.quadratic[1]};
}

function mappedCell(a,t,showCell=true) {
 const n=a.length,I=identity(n);
 const B=a.map((row,i)=>row.map((value,j)=>I[i][j]+t*(value-I[i][j])));
 const col=transpose(B);
 const lines=[],fills=[];
 if(n===2&&showCell){
  const corners=[[0,0],col[0],add(col[0],col[1]),col[1]];
  fills.push({points:corners,color:shades.purple});
  corners.forEach((v,i)=>lines.push(line(v,corners[(i+1)%corners.length],shades.purple,2)));
 }
 return {B,col,lines,fills};
}

function eigen(s,t) {
 const A=s.square,x=s.squareProbe,n=A.length,symmetric=specialFacts(A).symmetric;
 const e=n===2?eigen2(A):symmetric?{kind:'symmetric',values:symmetricEigen(A).map(pair=>({value:pair.value,directions:[pair.vector]}))}:null;
 const out=apply(A,x), moved=add(scale(x,1-t),scale(out,t));
 const modes=e?.values.flatMap(({value,directions})=>directions.map(v=>({value,v})))??[];
 const lines=modes.map(({v},i)=>space([v],'Eigenline '+(i+1),basisColors[i%basisColors.length]));
 const factors=modes.length===n?transpose(modes.map(pair=>pair.v)):null;
 const html=stats([['Trace',fmt(specialFacts(A).trace)],['Determinant',fmt(factorLU(A).determinant)],['Real eigenbasis?',e?yes(!!factors):'Outside current solver scope'],['Ax',p(out)]])+
  (!e?'<p class="callout warn">For this size, the interactive solver requires a symmetric matrix. Select a symmetric preset or reduce to 2 × 2.</p>':
  e.kind==='complex'?formula('λ = '+fmt(e.real)+' ± '+fmt(e.imaginary)+'i')+'<p>A complex conjugate pair yields zero real eigendirections.</p>':
  modes.map(({value,v},i)=>'<p class="f-equation" style="border-left:3px solid '+basisColors[i%basisColors.length]+';padding-left:6px">λ = '+fmt(value)+'<br>v = '+p(v)+'<br>Av = '+p(apply(A,v))+'</p>').join('')+
  (e.kind==='repeated'?'<p>Repeated eigenvalue. Eigenspace dimension: <strong>'+modes.length+'</strong>.</p>':''))+
  (factors?detail('Real similarity factorization',formula('A = V Λ V⁻¹')+stats([['V',mat(factors)],['Λ',mat(modes.map(({value},i)=>modes.map((_,j)=>i===j?value:0)))],['V⁻¹',mat(inverse(factors))]])):'');
 const vectors=[vector(x,'x',shades.white,'squareProbe'),vector(moved,'mapped x',shades.blue),
  ...modes.map(({v},i)=>vector(v,'v'+(i+1),basisColors[i%basisColors.length]))];
 const picture=scene(n,'Eigenlines and mapped vector',vectors,lines,{segments:[line(x,moved,shades.white,1,false)],caption:'The timeline interpolates x → Ax. Eigenvectors stay on their own lines.'});
 return {scenes:[picture],html,description:advancedPrompts.eigen[1]};
}

function determinant(s,t) {
 const A=s.square,n=A.length,{B,col,lines,fills}=mappedCell(A,t),f=factorLU(A),blended=factorLU(B);
 const orientation=f.determinant>0?'Preserved':f.determinant<0?'Reversed':'Collapsed';
 const cell=scene(n,'Image of the unit cell',col.map((v,i)=>vector(v,'Ae'+(i+1),basisColors[i%basisColors.length])),[],
  {segments:lines,fills,fitRadius:n===2?Math.max(2.5,...col.map(norm))*1.3:undefined,cell:n===3?col:undefined,caption:n>3?'Component view of the mapped axes. The determinant still evaluates full-dimensional volume.':'The timeline maps the entire unit cell using A(t) = (1 − t)I + tA.'});
 const html=formula('det(A) = <strong id="determinant-value">'+fmt(f.determinant)+'</strong>')+
  stats([['Orientation',orientation],['Unsigned area / volume scale',fmt(Math.abs(f.determinant))],['Current det(A(t))',fmt(blended.determinant)],['Pivot row swaps',f.swaps],['Diagonal of U',p(f.U.map((row,i)=>row[i]))]])+
  (n===2?formula(fmt(A[0][0])+' · '+fmt(A[1][1])+' − ('+fmt(A[0][1])+' · '+fmt(A[1][0])+') = '+fmt(f.determinant)):'')+
  '<p>Each row swap reverses the determinant sign. The product of the pivots gives det(U).</p>';
 return {scenes:[cell],html,description:advancedPrompts.determinant[1]};
}

function luLab(s,t) {
 const A=s.square,b=s.squareRhs, f=luSolve(A,b);
 const k=Math.min(f.steps.length-1,Math.round(t*(f.steps.length-1))), step=f.steps[k];
 const n=A.length,x=f.x??s.squareProbe, img=apply(A,x);
 const plots=[scene(n,'Linear system Ax = b',[vector(b,'b',shades.white,'squareRhs'),vector(img,'Ax',shades.blue)],[],
  {caption:'When the triangular solves succeed, Ax lands on b.'})];
 const table='<div class="advanced-factors"><section><h3>P · row permutation</h3>'+mat(step.P)+'</section><section><h3>L · multipliers</h3>'+mat(step.L)+'</section><section><h3>U · triangular form</h3>'+mat(step.U)+'</section></div>';
 const html='<p class="callout"><strong>Step '+(k+1)+' / '+f.steps.length+'.</strong> '+esc(step.message)+'</p>'+formula('PA = LU')+
   stats([['Row swaps',f.swaps],['‖PA − LU‖ max entry',fmt(f.residual)],['Permuted target Pb',p(f.pb)],['Forward solve Ly = Pb',p(f.y)],['Backward solve Ux = y',p(f.x)],['Solve residual',fmt(f.solveResidual)]])+
   (!f.x?'<p class="callout warn">A zero or numerically small pivot prevents a unique triangular solve. Use the systems lab to distinguish solution families and inconsistency.</p>':'');
 return {scenes:plots,html,table,stage:'LU frame '+(k+1)+' / '+f.steps.length,description:step.message};
}

function blockView(a,x,split) {
 const k=Math.max(1,Math.min(a.length-1,Math.trunc(split)));
 const A11=a.slice(0,k).map(r=>r.slice(0,k)), A12=a.slice(0,k).map(r=>r.slice(k));
 const A21=a.slice(k).map(r=>r.slice(0,k)), A22=a.slice(k).map(r=>r.slice(k));
 const x1=x.slice(0,k), x2=x.slice(k);
 return '<div class="advanced-factors advanced-blocks"><section><h3>A₁₁</h3>'+mat(A11)+'</section><section><h3>A₁₂</h3>'+mat(A12)+'</section><section><h3>A₂₁</h3>'+mat(A21)+'</section><section><h3>A₂₂</h3>'+mat(A22)+'</section></div>'+
  formula('y₁ = A₁₁x₁ + A₁₂x₂ = '+p(add(apply(A11,x1),apply(A12,x2))))+
  formula('y₂ = A₂₁x₁ + A₂₂x₂ = '+p(add(apply(A21,x1),apply(A22,x2))));
}

function special(s,t) {
 const A=s.square,x=s.squareProbe,n=A.length, f=specialFacts(A);
 const ax=apply(A,x), aax=apply(A,ax);
 const img=fundamental(A).column;
 const moving=t<=.5?add(scale(x,1-2*t),scale(ax,2*t)):add(scale(ax,2-2*t),scale(aax,2*t-1));
 const html='<h3 id="matrix-kind">'+(f.projection??(f.orthogonal?'Orthogonal matrix':'Matrix properties'))+'</h3>'+
  stats([['Symmetric?',yes(f.symmetric)],['Skew-symmetric?',yes(f.skewSymmetric)],['Orthogonal?',yes(f.orthogonal)],['Idempotent?',yes(f.idempotent)],
   ['Diagonal?',yes(f.diagonal)],['Upper / lower triangular?',yes(f.upper)+' / '+yes(f.lower)],['Ax',p(ax)],['A²x',p(aax)],['‖Ax − A²x‖₂',fmt(norm(sub(ax,aax)))]])+
  detail('Matrix checks',stats([['A²',mat(f.product)],['AᵀA',mat(f.gram)],['max |A² − A|',fmt(f.idempotenceError)],['max |AᵀA − I|',fmt(f.orthogonalityError)]]))+
  (s.specialView==='blocks'?blockView(A,x,s.blockSplit):'<p>An idempotent map is a projection onto its image. If it is also symmetric, that projection is orthogonal.</p>');
 return {scenes:[scene(n,'Apply the matrix twice',[vector(x,'x',shades.white,'squareProbe'),vector(ax,'Ax',shades.blue),vector(moving,'current',shades.green)],f.idempotent?[space(img,'Image',shades.blue)]:[],
  {segments:[line(x,ax,shades.orange,1,false),line(ax,aax,shades.purple,1,false)],caption:'The playhead moves x → Ax → A²x. For a projection the second leg has zero length.'})],html,description:advancedPrompts.special[1]};
}

export function advancedModel(route,state,t) {
 const models={quadratic,eigen,determinant,lu:luLab,special};
 return models[route](state,t);
}

export function svdModel(s,t) {
 const A=s.transposed?transpose(s.A):s.A,n=A[0].length,m=A.length;
 const x=s.transposed?s.transInput:s.x;
 const {components,kernel,threshold}=svd(A);
 const count=Math.min(components.length,Math.max(0,Math.round(s.svdRank)));
 const chosen=components[Math.min(components.length-1,Math.round(s.fitDirection))];
 const truncated=Array.from({length:m},(_,i)=>Array.from({length:n},(_,j)=>components.slice(0,count).reduce((sum,{u,v,sigma})=>sum+sigma*u[i]*v[j],0)));
 const full=apply(A,x), approx=apply(truncated,x);
 const circle=n===2?Array.from({length:65},(_,i)=>[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)]):[];
 const input=scene(n,'Input · unit directions',components.map(({v},i)=>mark(vector(v,'v'+(i+1),basisColors[i%basisColors.length]),'sv:'+i)),
  [space(kernel,'Kernel',shades.orange)],{fitRadius:n===2?1.5:undefined,segments:circle.slice(1).map((v,i)=>line(circle[i],v,shades.purple,1.4)),caption:'The right singular vectors vᵢ have unit length. When present, the kernel has no image.'});
 const orbit=[];
 if(n===2&&m<=3){
  const image=Array.from({length:65},(_,i)=>apply(truncated,[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)]));
  image.slice(1).forEach((v,i)=>orbit.push(line(image[i],v,shades.purple,1.4)));
 }
 const outputs=components.map(({u,sigma},i)=>({...mark(vector(scale(u,i<count?sigma*t:0),i<count?'σ'+(i+1)+'u'+(i+1):'',basisColors[i%basisColors.length]),'sv:'+i),optional:i>=count}));
 outputs.push(vector(full,'Ax',shades.white),vector(approx,'Aₖx',shades.blue));
 const output=scene(m,'Output · scaled directions',outputs,[],{segments:orbit,fitRadius:m<=3?Math.max(1.5,norm(full),norm(approx),components[0]?.sigma??0)*1.2:undefined,caption:'Purple is the image of the unit circle in two-input examples. White is exact Ax and blue is the truncated output.'});
 const loss=Math.hypot(...components.slice(count).map(o=>o.sigma));
 const html=formula('A = U Σ Vᵀ &nbsp; · &nbsp; Aₖ = Σ₁ᵏ σᵢuᵢvᵢᵀ')+
  stats([['Matrix shape',m+' × '+n],['Numerical rank',components.length],['Singular values',p(components.map(item=>item.sigma))],['Numerical cutoff',fmt(threshold)],['Retained terms',count],['‖A − Aₖ‖F',fmt(loss)],['Ax',p(full)],['Truncated Aₖx',p(approx)]])+
  (chosen?detail('Selected singular triplet',stats([['σ',fmt(chosen.sigma)],['Input v',p(chosen.v)],['Output u',p(chosen.u)],['Av',p(apply(A,chosen.v))]]),true):'')+
  detail('Truncated matrix',mat(truncated))+
  (components.length?detail('Thin SVD factors',stats([['Uᵣ',mat(transpose(components.map(item=>item.u)))],['Σᵣ',mat(components.map((row,i)=>components.map((_,j)=>i===j?row.sigma:0)))],['Vᵣᵀ',mat(components.map(item=>item.v))]])):'');
 const histogram='<div class="singular-spectrum"><strong>Singular-value spectrum</strong>'+components.map(({sigma},i)=>'<button type="button" data-f-action="fit-direction" data-f-value="'+i+'" data-studio-focus="sv:'+i+'" style="--bar-width:'+(sigma/components[0].sigma*100)+'%" class="'+(i<count?'s-keep':'')+'"><span>σ'+(i+1)+'</span><i aria-hidden="true"></i><b>'+fmt(sigma)+'</b></button>').join('')+'</div>';
 return {scenes:[input,output],html,links:histogram,description:advancedPrompts.svd[1]};
}


export function compositionModel(s,t) {
 const A=s.transposed?transpose(s.A):s.A, B=s.B;
 const m=A.length,n=A[0].length,r=B.length,k=B[0].length;
 const x=Array.from({length:k},(_,i)=>s.compositionProbe[i]??0), intermediate=apply(B,x);
 const input=scene(k,'Before B',[vector(x,'x',shades.white,'compositionProbe')],[],{caption:'Apply B first. Its number of columns is the input dimension.'});
 const middle=scene(r,'After B',[vector(intermediate,'Bx',shades.green)],[],{caption:'The output dimension of B must equal the input dimension of A.'});
 if(r!==n)return {scenes:[input,middle],html:'<p class="callout warn">Composition requires '+n+' rows in B because A has '+n+' columns. B currently has '+r+' rows.</p>',description:'Resize B until A can take Bx as input.'};
 const product=multiply(A,B), result=apply(product,x);
 const reverse=k===m?multiply(B,A):null;
 const output=scene(m,'After A',[vector(scale(result,t),'A(Bx)',shades.blue)],[space(fundamental(product).column,'Image of AB',shades.blue)],{caption:'The final output is A(Bx) = (AB)x.'});
 const html=formula('ℝ<sup>'+k+'</sup> →<sub>B</sub> ℝ<sup>'+n+'</sup> →<sub>A</sub> ℝ<sup>'+m+'</sup>')+
  stats([['x',p(x)],['Bx',p(intermediate)],['A(Bx)',p(apply(A,intermediate))],['(AB)x',p(result)],['Rank of AB',fundamental(product).rank]])+
  detail('Product and reverse order',formula('AB = '+mat(product))+(reverse?formula('BA = '+mat(reverse)):'<p>BA is undefined for these shapes.</p>'),true);
 return {scenes:[input,middle,output],html,description:'Vary x or edit a matrix. Work right to left: apply B, then A.'};
}

