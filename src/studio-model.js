import {apply,transpose,add,sub,scale,norm} from './math.js';
import {reduce,fundamental,project,zero} from './foundation-math.js';
import {leastSquares} from './studio-math.js';
import {vector,space,shades,generators} from './foundation-plot.js';
import {esc,pair,matrix,detail} from './views.js';
import {derive,fmt} from './foundation-model.js';

export const journeySteps=[
 {title:'Read the map',question:'How many directions go in, and how many come out?',route:'matrices',action:'Focus a column label to find the image of that coordinate axis.'},
 {title:'Find the pivots',question:'Which columns actually add a new output direction?',route:'elimination',action:'Advance the row operations. Compare the pivot indices with the original columns.'},
 {title:'Split an input',question:'Which part of the input can the map see?',route:'fundamental',action:'Compare the green row-space component and the orange null-space component.'},
 {title:'Make a direction disappear',question:'What happens to Ax as you add more of a null-space vector?',route:'fundamental',action:'Move the null coefficient through negative, zero and positive values. Watch which coordinates stay fixed.'}
];
const labels=(pairs)=>'<dl class="f-values">'+pairs.map(([term,value])=>'<dt>'+term+'</dt><dd>'+value+'</dd>').join('')+'</dl>';
const p=v=>pair(v,fmt);
const mark=(entry,name)=>({...entry,mark:name});
const segment=(from,value,color)=>({from,value,color});
function figure(dim,title,vectors,spaces=[],caption='',segments=[]) {
 return {dim,title,vectors,spaces,caption,segments};
}
export function columnButtons(columns,pivots=[],free=[]) {
 return '<div class="studio-map-actions" aria-label="Linked mathematical objects">'+columns.map((column,i)=>
  '<button type="button" data-studio-focus="col:'+i+'" aria-pressed="false" title="Column '+(i+1)+' = '+esc(p(column))+'">a'+(i+1)+(pivots.includes(i)?' · pivot':'')+'</button>').join('')+
  free.map((j,i)=>'<button type="button" data-studio-focus="null:'+i+'" aria-pressed="false">x'+(j+1)+' · free</button>').join('')+'</div>';
}
export function withLinkedObjects(sceneData,s,route) {
 if(!['matrices','elimination','fundamental','null','rank'].includes(route))return sceneData;
 const A=s.transposed?transpose(s.A):s.A;
 const columns=transpose(A),info=reduce(A,undefined,false),n=A[0].length,m=A.length;
 const {pivots,free,kernel}=info;
 const scenes=sceneData.scenes.map(sc=>{
  const columnsVisible=['matrices','elimination'].includes(route)||sc.title.startsWith('Output world');
  const kernelVisible=['fundamental','null','rank'].includes(route)&&sc.title.startsWith('Input world');
  const base=sc.vectors.map(v=>{
   const match=/^a(\d+)$/.exec(v.label);
   return match&&columnsVisible?mark(v,'col:'+(Number(match[1])-1)):v;
  });
  if(columnsVisible&&sc.dim===m) columns.forEach((c,i)=>{
   if(!base.some(v=>v.mark==='col:'+i))base.push({...mark(vector(c,'a'+(i+1),generators[i%generators.length]),'col:'+i),optional:true});
  });
  if((kernelVisible&&sc.dim===n)||route==='elimination')return {...sc,vectors:base.concat(kernelVisible?kernel.map((k,i)=>({...mark(vector(k,'null '+(i+1),shades.orange),'null:'+i),optional:true})):[])};
  return {...sc,vectors:base};
 });
 if(route==='elimination')scenes.unshift(figure(n,'Input space · free directions',kernel.map((v,i)=>({...mark(vector(v,'null '+(i+1),shades.orange),'null:'+i),optional:true})),[], 'Focus a free variable to reveal its associated null-space vector.'));
 return {...sceneData,scenes,links:columnButtons(columns,pivots,free)};
}

export function guidedModel(s,stage,tau) {
 const current=journeySteps[stage], A=s.transposed?transpose(s.A):s.A,n=A[0].length,m=A.length;
 const x=s.transposed?s.transInput:s.x;
 const f=fundamental(A),info=reduce(A,undefined,false);
 if(stage===1)return withLinkedObjects(derive('elimination',s,1),s,'elimination');
 const columns=transpose(A);
 if(stage===0) {
  const vectors=columns.map((v,i)=>mark(vector(v,'a'+(i+1),generators[i%generators.length]),'col:'+i));
  return {scenes:[figure(m,'Output space',vectors,[space(f.column,'Col(A)',shades.blue)],'Each column is A applied to one input coordinate axis.')],
   links:columnButtons(columns),
   html:labels([['Shape',m+' × '+n],['Input', 'ℝ<sup>'+n+'</sup>'],['Output','ℝ<sup>'+m+'</sup>'],['Rank',f.rank]])+
   '<p>'+current.action+'</p>',description:current.action};
 }
 const rowPart=project(x,f.row).projection;
 const k=f.kernel[0]??zero(n);
 const right=stage===2?sub(x,rowPart):scale(k,tau);
 const origin=stage===2?rowPart:x;
 const moved=add(origin,right), output=apply(A,moved), baseline=apply(A,origin);
 const inVectors=[vector(origin,stage===2?'row part':'initial x',shades.green),vector(moved,'current x',shades.white),
  vector(right,'null component',shades.orange,'',origin),...f.kernel.map((v,i)=>({...mark(vector(v,'null '+(i+1),shades.orange),'null:'+i),optional:true}))];
 const outVectors=[vector(output,'current Ax',shades.blue),...columns.map((v,i)=>({...mark(vector(v,'a'+(i+1),generators[i%generators.length]),'col:'+i),optional:true}))];
 return {scenes:[
  figure(n,'Input space',inVectors,[space(f.row,'Row(A)',shades.green),space(f.kernel,'Null(A)',shades.orange)],'Orange shows a contribution in the kernel.'),
  figure(m,'Output space',outVectors,[space(f.column,'Col(A)',shades.blue)],'The image stays in the column space.')
 ],links:columnButtons(columns,info.pivots,info.free),
 html:labels([['Row-space component',p(rowPart)],['Current input',p(moved)],['Added null vector',p(right)],['Norm of A times the null vector',fmt(norm(apply(A,right)))],['Before adding the null vector',p(baseline)],['After adding the null vector','<strong id="journey-output">'+p(output)+'</strong>']])+
 (f.kernel.length?'<p>'+current.action+'</p>':'<p>This matrix has trivial null space. Load the 3 × 4 example to explore a nonzero direction.</p>'),description:current.action};
}

export function fitModel(s,stage) {
 const A=s.transposed?transpose(s.A):s.A;
 const b=s.transposed?s.transTarget:s.b,n=A[0].length,m=A.length;
 const {projected,residual,x,spectrum}=leastSquares(A,b),{components,kernel}=spectrum;
 const f=fundamental(A), index=Math.max(0,Math.min(components.length-1,s.fitDirection??0));
 const chosen=components[index];
 const question=['Which part of b can the matrix reach?','Which input gets as close as possible to b?','Which directions stretch, and which disappear?'][stage];
 let html='<h3>'+question+'</h3>'+labels([['Target b',p(b)],['Reachable projection',p(projected)],['Residual b − projection',p(residual)],['Residual length',fmt(norm(residual))],['Aᵀ times residual',p(apply(transpose(A),residual))]]);
 let out=figure(m,'Output space · closest point',[vector(b,'target b',shades.white,'b'),vector(projected,'Ax̂',shades.blue),vector(residual,'residual',shades.orange,'',projected)],
  [space(f.column,'Col(A)',shades.blue)],'The residual is orthogonal to all reachable outputs.',[segment(projected,b,shades.orange)]);
 let scenes=[out];
 if(stage>=1)html+=labels([['Minimum-norm x̂',p(x)],['Ax̂',p(apply(A,x))],['Residual squared',fmt(norm(residual)**2)]])+
  '<p>Every least-squares minimizer has the form x̂ + z with z in Null(A). The displayed x̂ is perpendicular to that null space and has the smallest norm.</p>';
 if(stage===2) {
  html+=labels([['Positive singular values',p(components.map(item=>item.sigma))],['Numerical threshold',fmt(spectrum.threshold)],['Null directions',kernel.length]]);
  if(chosen)html+=labels([['Selected v',p(chosen.v)],['Scale σ',fmt(chosen.sigma)],['Av = σu',p(scale(chosen.u,chosen.sigma))]]);
  html+=detail('Reconstruction','<p>A = Σ σᵢuᵢvᵢᵀ over the retained directions.</p><p>For the least-squares solution, project b onto each uᵢ, divide its coefficient by σᵢ, then combine the corresponding vᵢ.</p>');
  const vs=components.map(({v},i)=>mark(vector(v,'v'+(i+1),i===index?shades.green:shades.muted),'sv:'+i));
  const us=components.map(({u,sigma},i)=>mark(vector(scale(u,sigma),'Av'+(i+1),i===index?shades.blue:shades.muted),'sv:'+i));
  scenes=[figure(n,'Right singular directions',vs,[space(kernel,'Null(A)',shades.orange)],'Each shown input vᵢ has unit length. The kernel maps to zero.'),
   figure(m,'Images of the singular directions',us,[space(f.column,'Col(A)',shades.blue)],'Avᵢ = σᵢuᵢ. Arrow length shows the stretch σᵢ.')];
 }
 return {scenes,html,description:question,links:stage===2?'<div class="studio-map-actions">'+components.map((q,i)=>'<button type="button" data-studio-focus="sv:'+i+'" data-f-action="fit-direction" data-f-value="'+i+'">Direction '+(i+1)+'</button>').join('')+'</div>':''};
}
export function exactFrame(info,index) {
 const step=info.steps[Math.max(0,Math.min(index,info.steps.length-1))];
 const label=step.stage+' · exact fractions';
 const table='<table class="f-reduction"><caption>Current elimination frame</caption><tbody>'+step.rows.map((row,i)=>
  '<tr'+(step.active.includes(i)?' class="f-current-row"':'')+'><th scope="row">R'+(i+1)+'</th>'+row.map((x,j)=>'<td'+(info.pivots[i]===j?' class="f-pivot"':'')+'>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const summary=labels([['Exact rank',info.rank],['Pivot columns',info.pivots.map(i=>i+1).join(', ')||'—'],['Free columns',info.free.map(i=>i+1).join(', ')||'—'],['Solution type',info.status]])+
  detail('Exact REF and RREF','<p>REF '+matrix(info.ref,x=>x)+'</p><p>RREF '+matrix(info.rref,x=>x)+'</p>');
 return {table,stage:label,description:step.message,steps:info.steps,step:info.steps.indexOf(step),html:summary};
}

