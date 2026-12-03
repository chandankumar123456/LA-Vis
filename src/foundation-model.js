import {identity,transpose,apply,add,sub,multiply,scale,dot,norm,angle,analyze} from './math.js';
import {zero,reduce,fundamental,basisOf,columnMatrix,coordinates,extendBasis,subspaces,complement,project,orthogonalize,exactIntegerRank} from './foundation-math.js';
import {vector,space,shades,generators} from './foundation-plot.js';
import {esc,mathFormat,pair,matrix,detail} from './views.js';
import {byId} from './foundation-content.js';

const fmt=x=>mathFormat(x,5,true);
const p=x=>pair(x,fmt);
const R=n=>'ℝ<sup>'+n+'</sup>';
const textR=n=>'ℝ^'+n;
const formula=x=>'<p class="f-equation">'+x+'</p>';
const list=b=>b.length?'{'+b.map(p).join(', ')+'}':'∅';
const equation=(key,value)=>'<dt>'+key+'</dt><dd>'+value+'</dd>';
const values=(...pairs)=>'<dl class="f-values">'+pairs.map(([k,v])=>equation(k,v)).join('')+'</dl>';
const note=(msg,warning=false)=>'<p class="callout'+(warning?' warn':'')+'">'+msg+'</p>';
const status=s=>({inconsistent:'No solution',unique:'Unique solution',infinite:'Infinitely many solutions'})[s];
const scene=(dim,title,vectors=[],spaces=[],extra={})=>({dim,title,vectors,spaces,...extra});
const named=(vectors,base='v',key='u',color)=>vectors.map((v,i)=>vector(v,base+(i+1),color??generators[i%generators.length],key?key+':'+i:''));
const combine=(vectors,coefficients,n)=>vectors.reduce((running,v,i)=>add(running,scale(v,coefficients[i]??0)),zero(n));
const sample=(basis,n)=>basis.reduce((sum,v,i)=>add(sum,scale(v,(i+1)/(i+2))),zero(n));

function baseExplanation(route,html,code) {
 const entry=byId[route];
 if(!entry)return html;
 return html+detail('Definition and GATE pitfall','<p>'+entry.definition+'</p>'+formula(esc(entry.formula))+'<p>'+entry.trap+'</p><p>'+entry.example+'</p>')+
 (code?detail('Computational check','<pre>'+esc(code)+'</pre><p class="helper">A numerical check illustrates the result. The definitions and algebra establish it.</p>'):'');
}
function model(route,scenes,html,description,code) {
 return {scenes,html:baseExplanation(route,html,code),description};
}

function vectorLab(route,s,t) {
 const {dim:n,coeff,target,vectorMode}=s;
 const U=route==='dimension'&&s.dimensionBuild?s.U.slice(0,Math.ceil(t*s.U.length)):s.U;
 const u=U[0]??zero(n),v=U[1]??zero(n),w=U[2]??zero(n),rank=basisOf(U,n).length;
 const inputs=named(U), ambient=R(n);
 const sceneOptions=[];
 let html,layers=[],vectors=inputs,segments=[],points=[],caption,description,scenes=[];
 if(route==='vectors') {
  const operations={
   sum:{name:'u + v',result:add(u,v),path:[u,v]},
   difference:{name:'u − v',result:sub(u,v),path:[u,scale(v,-1)]},
   triple:{name:'u + v + w',result:add(add(u,v),w),path:[u,v,w]},
   scale:{name:'c₁u',result:scale(u,coeff[0]??0),path:[scale(u,coeff[0]??0)]},
   normalize:{name:'u / ‖u‖',result:norm(u)?scale(u,1/norm(u)):zero(n),path:[]},
   zero:{name:'u − u',result:zero(n),path:[u,scale(u,-1)]},
   dot:{name:'u · v',result:v,path:[]},
   free:{name:'Free displacement',result:u,path:[]}
  };
  const op=operations[vectorMode]??operations.sum;
  vectors=named(U,'v','u');
  if(vectorMode==='free')vectors.push(vector(u,'same displacement',shades.blue,'',target));
  else if(vectorMode!=='dot')vectors.push(vector(op.result,op.name,shades.blue));
  if(vectorMode==='sum'&&s.parallelogram){
   segments=[{from:u,value:op.result,color:shades.orange},{from:v,value:op.result,color:shades.green}];
  }
  let from=zero(n);
  op.path.forEach((value,i)=>{
   const part=scale(value,Math.max(0,Math.min(1,t*op.path.length-i)));
   vectors.push(vector(part,'',generators[i%generators.length],'',from));from=add(from,value);
  });
  if(vectorMode==='dot'&&norm(u)&&norm(v)){
   const q=project(v,[u]).projection;
   segments=[{from:q,value:v,color:shades.blue}];points=[{value:q,label:'projection',color:shades.blue}];
   if(n===2) {
    const start=Math.atan2(u[1],u[0]),end=Math.atan2(v[1],v[0]);
    const delta=Math.atan2(Math.sin(end-start),Math.cos(end-start));
    const radius=Math.min(norm(u),norm(v))*.57;
    const arc=Array.from({length:25},(_,i)=>[radius*Math.cos(start+delta*i/24),radius*Math.sin(start+delta*i/24)]);
    arc.slice(1).forEach((point,i)=>segments.push({from:arc[i],value:point,color:shades.purple}));
   }
  }
  if(n===2&&s.normBall!=='off'){
   const vertices=s.normBall==='l1'?[[1,0],[0,1],[-1,0],[0,-1]]:s.normBall==='linf'?[[1,1],[-1,1],[-1,-1],[1,-1]]:Array.from({length:40},(_,i)=>[Math.cos(i*Math.PI/20),Math.sin(i*Math.PI/20)]);
   segments.push(...vertices.map((a,i)=>({from:a,value:vertices[(i+1)%vertices.length],color:shades.purple})));
  }
  html=formula(vectorMode==='dot'?'v₁·v₂ = '+fmt(dot(u,v)):op.name+' = '+p(op.result))+
   values(['Ambient space',ambient],['Column / row form',matrix(u.map(x=>[x]),fmt)+' &nbsp; '+matrix([u],fmt)],['Euclidean length ‖v₁‖',fmt(norm(u))],['L₁ length',fmt(u.reduce((sum,x)=>sum+Math.abs(x),0))],['L∞ length',fmt(Math.max(...u.map(Math.abs)))],['Distance ‖v₁ − v₂‖',fmt(norm(sub(u,v)))],['Angle v₁, v₂',angle(u,v)==null?'Undefined':fmt(angle(u,v))+'°'])+
   (vectorMode==='normalize'&&!norm(u)?note('Zero has no direction. Dividing it by its length is undefined.',true):'')+
   detail('Position and free vectors','<p>The same displacement can be drawn from different starting points. The position vector uses the origin as its tail.</p><p>Componentwise real addition proves commutativity and associativity, regardless of how arrows are placed.</p>');
  description=vectorMode==='dot'?'Compare the two directions. The dashed path meets the projection on v₁.':'Trace the head-to-tail addition. Drag generator tips to change the result.';
 } else {
  const restricted=s.spanPreset==='restricted';
  const coefficients=restricted?coeff.map(x=>Math.max(0,Math.min(1,x))):coeff;
  const current=coefficients.map((x,i)=>x*Math.max(0,Math.min(1,t*Math.max(U.length,1)-i)));
  const result=combine(U,current,n);
  const exact=combine(U,coefficients,n);
  const generated=basisOf(U,n);
  const targetInfo=coordinates(U,target);
  const relation=coordinates(U,zero(n)).kernel[0];
  if(route!=='combinations'&&!restricted)layers=[space(generated,'span',shades.green)];
  if(restricted&&U.length===2){
   const c=add(...U);
   segments=[[zero(n),U[0]],[zero(n),U[1]],[U[0],c],[U[1],c]].map(([from,value])=>({from,value,color:shades.green}));
  }
  vectors=[...inputs,vector(result,'result',shades.blue),vector(target,'target',shades.white,'target')];
  let from=zero(n);
  U.forEach((x,i)=>{
   const contribution=scale(x,current[i]??0);vectors.push(vector(contribution,'',generators[i%generators.length],'',from));from=add(from,contribution);
  });
  if(route==='basis'&&s.basisExtended) vectors.push(...named(extendBasis(U,n).slice(rank),'extension ',null,shades.white));
  if(route==='combinations'&&U.length>0){
   const coef=vector(coefficients,'coefficients',shades.blue,'coeff');
   scenes.push(scene(U.length,'Coefficient space',[coef],[],{caption:'Each entry is a coefficient. Drag to change the world result.',kind:'coeff'}));
  }
  html=values(['Ambient dimension',n],['Span dimension',rank],['Generators',U.length],['Independent?',rank===U.length?'Yes':'No'],['Spans '+ambient+'?',rank===n?'Yes':'No'],['Basis of the current span',esc(list(generated))],['Target membership',status(targetInfo.status)])+
   (targetInfo.particular?formula('One coefficient column for the target: '+p(targetInfo.particular)):'')+
   formula('Ac = '+p(exact))+(t<1?formula('Animated partial sum = '+p(result)):'');
  if(route==='independence'||route==='basis'||route==='dimension'){
   html+=relation?note('Nonzero dependence relation: c = '+p(relation)+' gives Ac = '+p(combine(U,relation,n))+'.'):note('No nonzero dependence relation. The homogeneous coefficient system has just the zero solution.');
  }
  if(route==='basis')html+=values(['Basis of the ambient space after extension',esc(list(extendBasis(U,n)))])+note('Original pivot columns give a basis of the span. Add independent standard axes to extend that basis to the ambient space.');
  if(rank===0)html+=note('The span is {0}. Its dimension is zero and the empty set is its basis.');
  if(restricted)html+=note('Coefficients are restricted to [0,1] for this illustration. The displayed parallelogram is bounded, unlike the span. Target membership above uses unrestricted coefficients.');
  caption=restricted?'Bounded coefficient region [0,1]ᵏ.':'Finite viewing window · an entire span includes every real coefficient.';
  description=U.length?'Trace the scaled contributions and compare the generated set with the target.':'Add a generator to grow the zero span.';
 }
 sceneOptions.push(scene(n,route==='vectors'?'Geometric vectors':'Geometric space',vectors,layers,{segments,points,caption,windowSize:s.spanWindow*(route==='dimension'?.35+.65*t:1),cell:route==='span'&&n===3&&rank===3?basisOf(U,n):null}),...scenes);
 return model(route,sceneOptions,html,description,'import numpy as np\nA = np.column_stack(vectors)\nworld = A @ coefficients\nbasis_rank = np.linalg.matrix_rank(A)');
}

const axioms=['Closure under addition','Commutativity of addition','Associativity of addition','Additive identity','Additive inverses','Closure under scalar multiplication','Scalar identity','Compatibility of scalar multiplication','Distributivity over vector addition','Distributivity over scalar addition'];
const axiomChecks=[
 (u,v)=>add(u,v), (u,v)=>sub(add(u,v),add(v,u)),
 (u,v,_a,b)=>sub(add(add(u,v),scale(u,b)),add(u,add(v,scale(u,b)))),
 (u)=>add(u,zero(u.length)),(u)=>add(u,scale(u,-1)),
 (u,_v,a)=>scale(u,a),(u)=>sub(scale(u,1),u),
 (u,_v,a,b)=>sub(scale(scale(u,b),a),scale(u,a*b)),
 (u,v,a)=>sub(scale(add(u,v),a),add(scale(u,a),scale(v,a))),
 (u,_v,a,b)=>sub(scale(u,a+b),add(scale(u,a),scale(u,b)))
];
function candidate(s) {
 const n=s.dim,k=s.candidate;
 const origin=zero(n);
 if(k==='full'||k==='polynomial'||k==='matrix'||k==='complex'){
  const basis=identity(n);
  return {origin,basis,member:()=>true,proof:'The operations act componentwise. Closure and the other axioms follow from the real number operations.',isSpace:true};
 }
 if(k==='zero')return {origin,basis:[],member:x=>norm(x)<1e-9,proof:'Every combination of zero vectors is zero.',isSpace:true};
 if(k==='quadrant')return {origin,basis:[],member:x=>x[0]>=-1e-9&&x[1]>=-1e-9,
  proof:'The first quadrant contains e₁ but excludes −e₁. It fails scalar closure.',isSpace:false};
 if(k==='union')return {origin,basis:[],member:x=>Math.abs(x[0])<1e-9||Math.abs(x[1])<1e-9,
  proof:'The two coordinate hyperplanes contain e₁ and e₂ respectively, but neither contains e₁ + e₂.',isSpace:false};
 if(k==='circle'||k==='parabola')return {origin,basis:[],member:x=>k==='circle'?Math.abs(Math.hypot(x[0],x[1])-1)<1e-8:Math.abs(x[1]-x[0]**2)<1e-8,
  proof:k==='circle'?'The unit circle excludes zero.':'(1,1) lies on y = x², but (2,2) does not.',isSpace:false};
 const constraints=s.C, rhs=k==='homogeneous'?zero(constraints.length):s.d;
 const info=reduce(constraints,rhs,false);
 const member=x=>norm(sub(apply(constraints,x),rhs))<=1e-9*Math.max(Number.MIN_VALUE,norm(rhs),norm(x)*norm(constraints.flat()));
 const isSpace=!rhs.some(Boolean);
 return {origin:info.particular,basis:info.kernel,member,isSpace,
  proof:isSpace?'Linearity gives C(au + bv) = aCu + bCv = 0. Zero satisfies every equation.':
   info.particular?'At least one equation has nonzero right-hand side, so zero is outside the set.':'The constraints are inconsistent. The empty set excludes zero.'};
}
function spaceLab(route,s,t) {
 const {dim:n,candidate:k,alpha,beta}=s;
 const u=s.U[0]??zero(n),v=s.U[1]??zero(n);
 const test=candidate(s),combined=add(scale(u,alpha),scale(v,beta)),active=add(scale(u,alpha*t),scale(v,beta*t));
 const leg=[vector(u,'u',shades.green,'u:0'),vector(v,'v',shades.orange,'u:1'),vector(active,'au + bv',shades.blue)];
 const layers=[];
 if(test.origin&& !['quadrant','union','circle','parabola'].includes(k))layers.push(space(test.basis,'candidate set',shades.green,test.origin));
 if(k==='union'){
  layers.push(space(identity(n).filter((_,i)=>i!==0),'x₁ = 0',shades.green),
   space(identity(n).filter((_,i)=>i!==1),'x₂ = 0',shades.orange));
 }
 const segments=[];
 if(k==='circle'||k==='parabola'||k==='quadrant'){
  const points=k==='quadrant'?[[0,8],[0,0],[8,0]]:Array.from({length:65},(_,i)=>k==='circle'?[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)]:[(i-32)/12,((i-32)/12)**2]);
  points.slice(1).forEach((q,i)=>segments.push({from:[...points[i],...zero(n-2)],value:[...q,...zero(n-2)],color:shades.green}));
 }
 const hasInputs=test.member(u)&&test.member(v);
 const failed=hasInputs&&!test.member(combined);
 let html=values(['Zero belongs?',test.member(zero(n))?'Yes':'No'],['u belongs?',test.member(u)?'Yes':'No'],['v belongs?',test.member(v)?'Yes':'No'],['au + bv belongs?',test.member(combined)?'Yes':'No'])+
  formula(fmt(alpha)+'u + '+fmt(beta)+'v = '+p(combined))+
  note(failed?'These inputs are a counterexample to closure.':!hasInputs?'A closure test needs inputs inside the candidate set.':'This example passes. The general conclusion needs the argument below.',failed)+
  '<h3>'+(test.isSpace?'Why this is a subspace':'Why this candidate fails')+'</h3><p>'+test.proof+'</p>';
 if(['homogeneous','constraints'].includes(k))html+=formula('C = '+matrix(s.C,fmt)+' &nbsp; d = '+p(k==='homogeneous'?zero(s.C.length):s.d))+
  values(['Direction basis',esc(list(test.basis))],['Affine offset',p(test.origin)]);
 if(route==='spaces'){
  html+=detail('Selected axiom','<p>'+axioms[s.axiom]+'.</p>'+formula('Evaluation: '+p(axiomChecks[s.axiom](u,v,alpha,beta)))+
    '<p>For equalities evaluated as left minus right, a zero result verifies the displayed instance. For addition and multiplication closure, check membership above.</p>',true);
  if(k==='polynomial')html+=formula('u(x) = '+u.map((c,i)=>fmt(c)+(i?'x^'+i:'')).join(' + '));
  if(k==='matrix')html+=formula('Unflatten u = '+matrix([u.slice(0,2),u.slice(2,4)],fmt));
  if(k==='complex')html+=formula('u as a complex vector = '+fmt(u[0])+' + ('+fmt(u[1])+')i');
 }
 return model(route,[scene(n,'Candidate set and closure',leg,layers,{segments,caption:k==='quadrant'?'The candidate extends into the first quadrant from the shown boundaries.':'Finite viewing window · editable samples u and v'})],html,
 'Change u, v and the scalars. A single failed closure test is a counterexample.','from sympy import Matrix\nC = Matrix(equations)\nprint(C.nullspace())');
}
export {axioms};

function algebraLab(s,t) {
 const n=s.dim,result=subspaces(s.U,s.V,n);
 const {U,V,sum,intersection,witness}=result;
 const colors={sum:shades.blue,intersection:shades.purple,union:shades.orange};
 const layers=s.setMode==='sum'?[space(sum,'U + V',colors.sum)]:s.setMode==='intersection'?[space(intersection,'U ∩ V',colors.intersection)]:[];
 const active=[space(U,'U',shades.green),space(V,'V',shades.orange),...layers];
 const u=witness?.p??sample(U,n),v=witness?.q??sample(V,n);
 const endpoint=add(u,scale(v,t));
 const leg=[vector(u,'u ∈ U',shades.green),vector(v,'v ∈ V',shades.orange),vector(endpoint,'u + tv',shades.blue)];
 const segments=[{from:u,value:endpoint,color:shades.orange}];
 const html=values(['U basis',list(U)],['V basis',list(V)],['Intersection basis',list(intersection)],['Sum basis',list(sum)],['U ⊆ V?',result.uInV?'Yes':'No'],['V ⊆ U?',result.vInU?'Yes':'No'],['Equal spaces?',result.equal?'Yes':'No'],['Direct sum?',result.direct?'Yes':'No'],['Union a subspace?',result.unionIsSpace?'Yes':'No'])+
  formula(sum.length+' = '+U.length+' + '+V.length+' − '+intersection.length)+
  (witness?note(p(u)+' + '+p(v)+' = '+p(witness.sum)+' lies in the sum but outside the union.',true):note('One space contains the other. The union equals the larger space.'))+
  detail('How the intersection basis is computed','<p>Solve [U −V](a,b)ᵀ = 0, map each solution basis vector through U a, and keep independent vectors.</p>');
 return model('subspace-algebra',[scene(n,'Selected operation: '+s.setMode,leg,active,{segments,windowSize:s.spanWindow})],html,
  'Animate addition across the two spaces and compare it with the selected set operation.');
}

const spaceNames={row:['Row(A)',shades.green],kernel:['Null(A)',shades.orange],column:['Col(A)',shades.blue],left:['Null(Aᵀ)',shades.purple]};
function dimensionStrip(name,blocks) {
 return '<section class="f-dimension"><h3>'+name+'</h3><div class="f-dimension-blocks">'+blocks.map(([caption,length,color])=>length?'<span style="flex:'+length+';--bar:'+color+'">'+caption+' '+length+'</span>':'').join('')+'</div></section>';
}
function matrixFacts(A,f) {
 const m=A.length,n=A[0].length;
 const e=exactIntegerRank(A),diff=e!=null&&e!==f.rank;
 return values(['Shape',m+' × '+n],['Domain',R(n)],['Codomain',R(m)],['Numerical rank',f.rank],['Exact integer rank',e==null?'Available for integer entries':e],['Right nullity',n-f.rank],['Left nullity',m-f.rank])+
 (diff?note('Exact and numerical ranks differ here. Pivots below the numerical tolerance were treated as zero for the plotted bases.',true):'');
}
function basisCard(key,basis,n) {
 const [name,color]=spaceNames[key];
 return '<section class="f-basis-result" style="--space:'+color+'"><h3>'+name+'</h3>'+
  values(['Ambient space',R(n)],['Dimension',basis.length],['Basis',list(basis)])+'</section>';
}

function matrixLab(route,s,t) {
 const A=s.transposed?transpose(s.A):s.A,m=A.length,n=A[0].length;
 let x=s.transposed?s.transInput:s.x,b=s.transposed?s.transTarget:s.b;
 const result=fundamental(A),{row,kernel,column,left,rank}=result;
 const output=apply(A,x);
 const rowPart=project(x,row).projection, nullPart=sub(x,rowPart);
 const colPart=project(b,column).projection,leftPart=sub(b,colPart);
 const arithmetic=reduce(A,undefined,false);
 const brief=matrixFacts(A,result);
 if(route==='matrices') {
  const B=s.B, colsB=B[0].length, rowsB=B.length;
  const modes={transpose:()=>transpose(A),sum:()=>m===rowsB&&n===colsB?A.map((r,i)=>add(r,B[i])):null,
   difference:()=>m===rowsB&&n===colsB?A.map((r,i)=>sub(r,B[i])):null,
   scale:()=>A.map(r=>scale(r,s.alpha)),
   product:()=>n===rowsB?multiply(A,B):null,reverse:()=>colsB===m?multiply(B,A):null};
  const converted=modes[s.matrixMode]?.(), vectorMode=s.matrixMode==='apply';
  let html=formula('A = '+matrix(A,fmt,true))+brief;
  html+=vectorMode?formula('x = '+p(x)+' &nbsp; Ax = '+p(output)):converted?formula('Result ('+converted.length+' × '+converted[0].length+') '+matrix(converted,fmt)):note('Incompatible shapes. Addition and subtraction require equal shapes. Multiplication requires equal inner dimensions.',true);
  if(m===n) {
   const square=analyze(A,zero(n));
   html+=values(['Determinant',fmt(square.determinant)],['Condition estimate',square.condition==null?'Unbounded':fmt(square.condition)]);
  }
  const total=columnMatrix(transpose(A).map((col,i)=>scale(col,x[i]*t)),m).map(r=>r.reduce((a,b)=>a+b,0));
  return model(route,[scene(m,'Columns and matrix–vector product',[
   ...named(transpose(A),'a',null),vector(total,'Ax',shades.blue)
  ],[space(column,'Col(A)',shades.blue)])],html,
  'Read each output as a weighted sum of the columns. Edit the matrix or input to compare.','A.shape\nA.T\nA @ x\nA @ B');
 }
 if(route==='elimination') {
  const info=reduce(A,s.augmented?b:undefined);
  const index=Math.max(0,Math.min(s.step??0,info.steps.length-1)), step=info.steps[index];
  const final=info.rref;
  const active=step.active.length?' · active rows '+step.active.map(i=>i+1).join(', '):'';
  const highlight=tableFor(step.rows,info.pivots,step.active,s.augmented?n:-1);
  const html=brief+values(['Pivot columns',info.pivots.map(i=>i+1).join(', ')||'—'],['Free variables',info.free.map(i=>'x'+(i+1)).join(', ')||'—'],
   ['Pivot spread diagnostic',info.pivotSpread===null?'—':fmt(info.pivotSpread)])+
   detail('REF and RREF',formula('REF '+matrix(info.ref,fmt))+formula('RREF '+matrix(final,fmt)))+
   note('Row operations preserve the row space, null space and rank. They can change the column space. Select the indexed pivot columns from A.');
  return {...model(route,[scene(m,'Original columns and image',named(transpose(A),'a',null),[space(column,'image',shades.blue)])],
   html,step.message,'from sympy import Matrix\nR, pivots = Matrix(A).rref()'),table:highlight,stage:step.stage+active,steps:info.steps,step:index};
 }
 if(route==='systems') {
  const info=reduce(A,b,false);
  const nullDirection=combine(info.kernel,info.kernel.map((_,i)=>(i+1)*t*s.parameter),n);
  const solution=info.particular?add(info.particular,nullDirection):null;
  const bCert=left.find(v=>Math.abs(dot(v,b))>1e-9*Math.max(norm(v)*norm(b),Number.MIN_VALUE));
  let html=brief+values(['System',b.some(Boolean)?'Nonhomogeneous':'Homogeneous'],['Solution status',status(info.status)],['Target b',p(b)],['Particular xₚ',p(info.particular)],['Kernel directions',list(kernel)],['Residual ‖Axₚ − b‖',fmt(info.residual)]);
  if(solution)html+=formula('x(t) = '+p(solution)+' &nbsp; Ax(t) = '+p(apply(A,solution)))+
   note('All solutions form xₚ + Null(A). The free parameters move x while its output remains b.');
  if(info.status==='inconsistent'&&bCert)html+=note('Inconsistency witness: y = '+p(bCert)+' has Aᵀy = 0 and y·b = '+fmt(dot(bCert,b))+'.',true);
  const colors=[shades.green,shades.orange,shades.purple];
  const constraints=A.flatMap((a,i)=>{
   if(!norm(a))return [];
   const anchor=scale(a,b[i]/dot(a,a));
   return [space(complement([a],n),'row '+(i+1),colors[i%3],anchor)];
  });
  const input=scene(n,'Row picture · domain',solution?[vector(solution,'solution',shades.blue)]:[],
   s.systemMode==='row'?[...constraints,...(solution?[space(kernel,'solution set',shades.blue,info.particular)]:[])]:solution?[space(kernel,'solution family',shades.green,info.particular)]:[],
   {caption:'Each row imposes one affine constraint. An intersection represents solutions.'});
  const out=scene(m,'Column picture · codomain',[vector(b,'b',shades.white,'b'),vector(output,'Ax',shades.blue)],
   [space(column,'Col(A)',shades.blue)],{caption:'b is reachable exactly when it belongs to the column space.'});
  return model(route,s.systemMode==='column'?[out]:s.systemMode==='row'?[input]:[input,out],html,
   'Adjust the free parameter. A kernel contribution never changes the output.','from sympy import Matrix, linsolve\nprint(linsolve((Matrix(A), Matrix(b))))');
 }
 if(route==='transform') {
  const display=s.nonlinear;
  const transformed=display==='square'?x.map(v=>v*v):display==='shift'?output.map((v,i)=>v+ +(i===0)):output;
  const presetOrigin=display==='shift'?1:0;
  const outputVector=m===n&&display==='linear'?add(scale(x,1-t),scale(output,t)):transformed;
  const tests=display==='linear'?'The displayed map preserves linear combinations.':display==='square'?'T(0)=0, but T(2e₁)=4e₁ while 2T(e₁)=2e₁.':'T(0) has a nonzero first component, so translation by it is not linear.';
  const input=scene(n,'Input world · '+textR(n),[vector(x,'x',shades.blue,'x'),...named(kernel,'kernel ',null,shades.orange)],[space(kernel,'kernel',shades.orange)]);
  const outputScene=scene(display==='square'?n:m,'Output world · '+textR(display==='square'?n:m),
   [vector(outputVector,display==='linear'?(t<1&&m===n?'intermediate':'Ax'):'T(x)',shades.blue)],display==='linear'?[space(column,'image',shades.blue)]:[],
   m===n&&n===2&&display==='linear'?{gridMap:{matrix:A,progress:t},caption:'The grid moves by the displayed linear map.'}:{caption:'The output always has the codomain’s number of components.'});
  const html=display==='linear'?brief+values(['x',p(x)],['Ax',p(output)],['Injective?',rank===n?'Yes':'No'],['Surjective?',rank===m?'Yes':'No'],['Kernel basis',list(kernel)],['Image basis',list(column)]):
   values(['Map',display==='square'?'Componentwise square':'Ax + e₁'],['T(0) first entry',presetOrigin],['T(x)',p(transformed)]);
  return model(route,[input,outputScene],html+note(tests),n===m?'Follow how the input x moves to its image.':'Rectangular maps connect different ambient dimensions.','image = A @ x\nrank = np.linalg.matrix_rank(A)');
 }
 const current=s.selectedSpace??'row';
 const inputVectors=[vector(x,'x',shades.white,'x'),vector(rowPart,'x row',shades.green),vector(scale(nullPart,t),'',''+shades.orange,'',rowPart)];
 const input=scene(n,'Input world · '+textR(n),inputVectors,[space(row,'Row(A)',shades.green),space(kernel,'Null(A)',shades.orange)],
  {caption:'Row directions survive the map. Null directions disappear.'});
 const outputVectors=[vector(b,'b',shades.white,'b'),vector(colPart,'b col',shades.blue),vector(scale(leftPart,t),'',shades.purple,'',colPart),vector(output,'Ax',shades.blue)];
 const out=scene(m,'Output world · '+textR(m),outputVectors,[space(column,'Col(A)',shades.blue),space(left,'Null(Aᵀ)',shades.purple)],
  {caption:'The left-null component of b is orthogonal to all attainable outputs.'});
 let html=brief+dimensionStrip('Input world ℝ'+n,[['Row',rank,'#61dfac'],['Null',n-rank,'#ffb27c']])+
  dimensionStrip('Output world ℝ'+m,[['Column',rank,'#6bbcff'],['Left null',m-rank,'#c4a7ff']]);
 const focus={row:'row',column:'column',null:'kernel',left:'left'}[route]??current;
 html+=basisCard(focus,result[focus],['row','kernel'].includes(focus)?n:m);
 if(route==='fundamental')for(const key of Object.keys(spaceNames))if(key!==focus)html+=basisCard(key,result[key],['row','kernel'].includes(key)?n:m);
 if(['fundamental','row','null','column','left'].includes(route)){
  const nullOutput=apply(A,nullPart);
  html+=detail('Orthogonal decomposition and checks',values(['x₍row₎',p(rowPart)],['x₍null₎',p(nullPart)],['A x₍row₎',p(apply(A,rowPart))],['A x₍null₎',p(nullOutput)],
   ['x₍row₎ · x₍null₎',fmt(dot(rowPart,nullPart))],['b₍col₎',p(colPart)],['b₍left₎',p(leftPart)],['Aᵀ b₍left₎',p(apply(transpose(A),leftPart))],['b₍col₎ · b₍left₎',fmt(dot(colPart,leftPart))]),route==='fundamental');
 }
 if(route==='rank'||s.matrixPreset==='exam')html+=detail('GATE-style dimension check',
  '<p>Maximum independent vectors orthogonal to the entire null space: <strong>'+rank+'</strong>.</p><p>Maximum independent vectors orthogonal to the entire left null space: <strong>'+rank+'</strong>.</p><p>Count the dimension of each orthogonal complement. Rank plus right nullity equals n. Rank plus left nullity equals m.</p>',true);
 html+=formula('Pivot indices in original A: '+(arithmetic.pivots.map(i=>i+1).join(', ')||'none'));
 const animatedX=add(rowPart,scale(nullPart,t));
 html+=formula('A(x₍row₎ + t x₍null₎) = '+p(apply(A,animatedX)));
 const individual={row:[input],kernel:[input],column:[out],left:[out]};
 const scenes=route==='fundamental'||route==='rank'?[input,out]:individual[focus];
 return model(route,scenes,html,'Slide the null-space contribution in and out. A(x₍row₎ + t x₍null₎) stays fixed.',
 'from sympy import Matrix\nM = Matrix(A)\nprint(M.columnspace(), M.rowspace())\nprint(M.nullspace(), M.T.nullspace())');
}

function tableFor(rows,pivots,active,divider) {
 return '<table class="f-reduction"><caption>Current elimination frame</caption><thead><tr><th scope="col">Row</th>'+rows[0].map((_,i)=>'<th scope="col">'+(i===divider?'b':'x'+(i+1))+'</th>').join('')+'</tr></thead><tbody>'+
 rows.map((row,i)=>'<tr '+(active.includes(i)?'class="f-current-row"':'')+'><th scope="row">R'+(i+1)+'</th>'+row.map((x,j)=>'<td class="'+(pivots[i]===j?'f-pivot ':'')+(j===divider?'f-augmented':'')+'">'+fmt(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}

function orthogonalityLab(s,t) {
 const n=s.dim, u=s.U[0]??zero(n),v=s.target,spaceBasis=basisOf(s.U,n);
 const {projection,residual}=project(v,spaceBasis);
 const gs=orthogonalize(s.U);
 const orth=gs.basis;
 const foot=scale(projection,t);
 const layers=[space(spaceBasis,'W',shades.green)];
 if(s.showComplement)layers.push(space(complement(spaceBasis,n),'W⊥',shades.orange));
 const geometry=[...named(s.U),vector(v,'x',shades.blue,'target'),vector(foot,'projW(x)',shades.purple)];
 if(s.gramSchmidt)geometry.push(...named(orth.slice(0,Math.ceil(t*orth.length)),'q',null,shades.white));
 if(t>0)geometry.push(vector(scale(residual,t),'',shades.orange,'',foot));
 const orthogonality=spaceBasis.map(w=>dot(w,residual));
 const html=values(['W basis',list(spaceBasis)],['W⊥ basis',list(complement(spaceBasis,n))],['u₁ · x',fmt(dot(u,v))],['Angle u₁, x',angle(u,v)==null?'Undefined':fmt(angle(u,v))+'°'],
  ['Projection',p(projection)],['Residual',p(residual)],['Residual ⋅ basis vectors',p(orthogonality)],['Orthonormal basis',list(orth)])+
  note('Any nonzero pairwise orthogonal family is independent. A zero vector makes the family dependent.')+
  detail('Gram–Schmidt steps',gs.steps.map(({original,removed,residual,unit},i)=>'<p>v'+(i+1)+' '+p(original)+'; remove '+esc(list(removed))+'; residual '+p(residual)+'; '+(unit?'unit direction '+p(unit):'skip zero residual')+'.</p>').join(''),s.gramSchmidt);
 return model('orthogonality',[scene(n,'Orthogonal projection and residual',geometry,layers,
  {segments:[{from:projection,value:v,color:shades.orange}],points:[{value:projection,label:'foot',color:shades.purple}]})],html,
  'Move x, then follow the projection and perpendicular residual.','Q, _ = np.linalg.qr(independent_columns)\nprojection = Q @ (Q.T @ x)\nresidual = x - projection');
}

export function derive(route,s,t) {
 if(['vectors','combinations','span','independence','basis','dimension'].includes(route))return vectorLab(route,s,t);
 if(route==='spaces'||route==='subspace')return spaceLab(route,s,t);
 if(route==='subspace-algebra')return algebraLab(s,t);
 if(route==='orthogonality')return orthogonalityLab(s,t);
 return matrixLab(route,s,t);
}
export {fmt};

