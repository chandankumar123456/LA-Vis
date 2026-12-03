import {advancedRoutes,advancedPresets,advancedPrompts,advancedModel,svdModel,compositionModel} from './advanced-model.js';
import {exactReduce,exactRowOperation,diagnoseDimension,dimensionQuestion} from './studio-math.js';
import {journeySteps,guidedModel,fitModel,withLinkedObjects,exactFrame,columnButtons} from './studio-model.js';
import {identity,transpose,add,scale,apply,norm,sub} from './math.js';
import {zero,reduce,basisOf,columnMatrix,coordinates,rowOperation,fundamental,project} from './foundation-math.js';
import {derive,axioms,fmt} from './foundation-model.js';
import {initialCamera,renderScene} from './foundation-plot.js';
import {curriculum,byId,planned,theorems,matrixPresets,spanPresets,syllabus} from './foundation-content.js';
import {esc,detail} from './views.js';

const links=[['dashboard','Curriculum'],['journey','Guided matrix journey'],['connections','Concept connections'],['misconceptions','Theorems and misconceptions'],['arena','Practice arena'],['builder','Experiment builder'],['notes','Revision notes'],['saved','Saved experiments']];
const matrixRoutes=['matrices','elimination','systems','fundamental','row','column','null','left','rank','transform','fit','svd'];
const groups=[...new Set(curriculum.map(c=>c.group))];
const copyOf=structuredClone;
const prefsKey='linear-algebra-foundations-v1-';
const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(prefsKey+key))??fallback;}catch{return fallback;}};
const store=(key,value)=>{try{localStorage.setItem(prefsKey+key,JSON.stringify(value));return true;}catch{return false;}};
const option=(value,title,selected)=>'<option value="'+esc(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+esc(title)+'</option>';
const options=(entries,selected)=>Object.entries(entries).map(([value,title])=>option(value,title,selected)).join('');
const range=(n)=>Array.from({length:n},(_,i)=>i);
const href=id=>'#foundation/'+id;
const link=(id,title=byId[id]?.title??links.find(l=>l[0]===id)?.[1]??id)=>'<a href="'+href(id)+'" class="f-link">'+title+'</a>';
const button=(action,title,value='')=>'<button type="button" data-f-action="'+action+'" data-f-value="'+esc(value)+'">'+title+'</button>';
const primaryMatrix=matrixPresets.primary;
function newState() {
 return {dim:3,rotation:0,rankDial:2,U:[[3,5,7]],V:[[0,1,0],[0,0,1]],coeff:[1],target:[2,1,2],C:[[1,1,1]],d:[0],
  A:copyOf(primaryMatrix.A),B:identity(4),b:primaryMatrix.b.slice(),x:primaryMatrix.x.slice(),transInput:zero(3),transTarget:zero(4),
  matrixPreset:'primary',spanPreset:'line',vectorMode:'sum',parallelogram:false,normBall:'off',spanWindow:.72,basisExtended:false,dimensionBuild:true,
  candidate:'homogeneous',alpha:1,beta:1,axiom:0,setMode:'union',matrixMode:'apply',augmented:false,
  step:0,exactMode:false,fitDirection:0,transposed:false,systemMode:'row',parameter:2,selectedSpace:'row',nonlinear:'linear',showComplement:true,gramSchmidt:true,
  axes:[0,1],display:'components',square:copyOf(advancedPresets.positive.matrix),squareProbe:[1,1],squareRhs:[2,1],
  squarePreset:'positive',quadView:'both',squareSlice:'xy',specialView:'properties',blockSplit:1,svdRank:8,compositionProbe:[1,2,0,0]};
}
const resizeVector=(v,n)=>range(n).map(i=>v[i]??0);
const resizeMatrix=(a,m,n)=>range(m).map(i=>resizeVector(a[i]??[],n));
const parseNumber=value=>{
 const parts=String(value).trim().replaceAll('−','-').split('/');
 if(parts.length>2||parts.some(p=>!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(p.trim())))return null;
 const result=Number(parts[0])/(parts.length===2?Number(parts[1]):1);
 return Number.isFinite(result)&&Math.abs(result)<=1e6?result:null;
};
function resizeAmbient(s,n) {
 for(const key of ['U','V','C'])s[key]=s[key].map(row=>resizeVector(row,n));
 s.target=resizeVector(s.target,n);s.dim=n;
 s.axes=[0,Math.min(1,n-1)];
}
function resizeA(s,m,n) {
 s.A=resizeMatrix(s.A,m,n);
 s.b=resizeVector(s.b,m);s.x=resizeVector(s.x,n);
 s.transInput=resizeVector(s.transInput,m);s.transTarget=resizeVector(s.transTarget,n);s.rankDial=Math.min(s.rankDial,m,n);
 s.matrixPreset='custom';s.step=0;
}
function setMatrix(s,key) {
 const preset=matrixPresets[key];
 Object.assign(s,{A:copyOf(preset.A),B:identity(preset.A[0].length),b:preset.b.slice(),x:preset.x.slice(),matrixPreset:key,
  transInput:zero(preset.A.length),transTarget:zero(preset.A[0].length),rankDial:reduce(preset.A,undefined,false).rank,transposed:false,step:0,nonlinear:'linear'});
}
function setSpan(s,key) {
 const preset=spanPresets[key];
 const n=preset.U[0]?.length??2;
 resizeAmbient(s,n);
 s.U=copyOf(preset.U);s.coeff=s.U.map(()=>key==='restricted'?.7:1);s.spanPreset=key;
}
function setCandidate(s,key) {
 s.candidate=key;
 if(key==='matrix')resizeAmbient(s,4);
 if(['circle','parabola','quadrant','complex','union'].includes(key))resizeAmbient(s,2);
 if(key==='polynomial')resizeAmbient(s,3);
 if(key==='shifted') {
  resizeAmbient(s,3);
  Object.assign(s,{C:[[0,0,1]],d:[1],U:[[2,0,1],[0,2,1]],alpha:1,beta:1});
 } else if(key==='homogeneous') {
  resizeAmbient(s,3);
  Object.assign(s,{C:[[0,0,1]],d:[0],U:[[2,0,0],[0,2,0]],alpha:1,beta:1});
 } else if(key==='quadrant')Object.assign(s,{U:[[1,0],[0,1]],alpha:-1,beta:0});
 else if(key==='union')Object.assign(s,{U:[[1,0],[0,1]],alpha:1,beta:1});
 else if(key==='circle')Object.assign(s,{U:[[1,0],[0,1]],alpha:1,beta:1});
 else if(key==='parabola')Object.assign(s,{U:[[1,1],[0,0]],alpha:2,beta:0});
 else if(key==='zero')s.U=[zero(s.dim),zero(s.dim)];
 s.coeff=s.U.map(()=>1);
}
function presetsMenu(id,label,presets,current) {
 return '<label class="f-select">'+label+'<select data-f-control="'+id+'">'+option('custom','Custom',current)+Object.entries(presets).map(([key,v])=>option(key,v.label,current)).join('')+'</select></label>';
}
const select=(id,label,values,current)=>'<label class="f-select">'+label+'<select data-f-control="'+id+'">'+options(values,current)+'</select></label>';
const toggle=(id,label,on)=>'<label class="f-check"><input type="checkbox" data-f-control="'+id+'"'+(on?' checked':'')+'>'+label+'</label>';
const slider=(id,label,value,min,max,step)=>'<label class="f-slider"><span>'+label+' <output data-f-read="'+id+'">'+fmt(value)+'</output></span><input aria-label="'+label+'" type="range" data-f-control="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
function input(key,i,j,value,label) {
 return '<input type="text" autocomplete="off" inputmode="decimal" data-f-edit="'+key+'" data-f-i="'+i+'" data-f-j="'+j+'"'+(key==='A'?' data-studio-focus="col:'+j+'"':'')+' aria-label="'+label+'" title="'+label+'" value="'+esc(value)+'">';
}
function editableVector(key,id,v,name) {
 return '<div class="f-input-vector"><strong>'+name+'</strong><div class="f-entries">'+v.map((x,i)=>input(key,id,i,x,name+' component '+(i+1))).join('')+'</div></div>';
}
function generatorsEditor(s,key,label) {
 const prefix=key.toLowerCase();
 const vectors=s[key].map((v,i)=>editableVector(key,i,v,prefix+(i+1))+ (s[key].length>0?'<div class="f-delete">'+button('remove-vector','Remove '+prefix+(i+1),key+':'+i)+'</div>':'')).join('');
 return '<section class="f-control-block"><h3>'+label+'</h3>'+vectors+(vectors?'':'<p class="helper">An empty set generates {0}.</p>')+
 (s[key].length<8?button('add-vector','Add generator',key):'<p class="helper">Eight generator slots in this workspace.</p>')+'</section>';
}
function matrixEditor(key,a) {
 return '<div class="f-input-matrix" role="group" aria-label="Matrix '+key+'"><div class="f-matrix-cells" style="grid-template-columns:repeat('+a[0].length+',minmax(40px,1fr))">'+
 a.flatMap((row,i)=>row.map((x,j)=>input(key,i,j,x,key+' row '+(i+1)+' column '+(j+1)))).join('')+'</div></div>';
}
function vectorControls(route,s) {
 const spaces=route==='spaces'||route==='subspace',algebra=route==='subspace-algebra';
 let main=select('dim','Ambient dimension',Object.fromEntries(range(8).map(i=>[i+1,'ℝ^'+(i+1)])),s.dim);
 if(!spaces&&!algebra)main+=presetsMenu('spanPreset','Generator preset',spanPresets,s.spanPreset);
 if(route==='vectors')main+=select('vectorMode','Operation',{sum:'Addition',difference:'Subtraction',triple:'Three-vector addition',scale:'Scalar multiplication',normalize:'Normalization',dot:'Dot product and angle',zero:'Zero vector',free:'Free vector'},s.vectorMode)+
  (s.vectorMode==='dot'&&s.dim>=2?slider('rotation','Rotate v₂ in x–y',s.rotation,-180,180,1):'')+toggle('parallelogram','Show parallelogram',s.parallelogram)+select('normBall','Unit ball',{off:'Off',l1:'L₁',l2:'L₂',linf:'L∞'},s.normBall);
 if(spaces)main+=select('candidate','Candidate set',{homogeneous:'Plane through the origin',shifted:'Shifted plane',constraints:'Custom linear constraints',zero:'Zero space',full:'All real vectors',quadrant:'First quadrant',union:'Union of coordinate hyperplanes',circle:'Unit circle',parabola:'Parabola y = x²',polynomial:'Polynomial coefficients',matrix:'2 × 2 matrices',complex:'Complex numbers over ℝ'},s.candidate)+
  (route==='spaces'?select('axiom','Vector space axiom',Object.fromEntries(axioms.map((a,i)=>[i,a])),s.axiom):'')+
  slider('alpha','Scalar a',s.alpha,-4,4,.25)+slider('beta','Scalar b',s.beta,-4,4,.25)+button('candidate-sample','Use points inside the set');
 if(algebra)main+=select('setMode','Set operation',{union:'Union',intersection:'Intersection',sum:'Sum'},s.setMode);
 if(route==='dimension')main+=toggle('dimensionBuild','Reveal generators on the timeline',s.dimensionBuild)+button('dimension-demo','Load line → plane → redundant → full');
 if(route==='span'||route==='dimension'||algebra)main+=slider('spanWindow','Span window',s.spanWindow,.18,1,.01);
 main+=generatorsEditor(s,'U',algebra?'Subspace U':'Generators / sample vectors');
 if(algebra)main+=generatorsEditor(s,'V','Subspace V');
 if(spaces&&['homogeneous','constraints','shifted'].includes(s.candidate)){
  main+='<div class="f-control-block"><h3>Constraints Cx = d</h3>'+
   select('constraintRows','Number of constraints',Object.fromEntries(range(6).map(i=>[i+1,i+1])),s.C.length)+matrixEditor('C',s.C)+editableVector('d',0,s.d,'d')+'</div>';
 }
 if(['vectors','combinations','span','independence','basis','dimension'].includes(route)){
  const scalars=route==='vectors'?s.coeff.slice(0,1):s.coeff;
  main+='<div class="f-control-block"><h3>Coefficients</h3>'+scalars.map((x,i)=>slider('coeff:'+i,'c'+(i+1),x,s.spanPreset==='restricted'?0:-8,s.spanPreset==='restricted'?1:8,.05)+input('coeff',0,i,x,'Exact coefficient '+(i+1))).join('')+'</div>';
 }
 if(['vectors','combinations','span','independence','basis','dimension','orthogonality'].includes(route)){
  main+='<div class="f-control-block"><h3>'+(route==='orthogonality'?'Projection target':'Target / free-vector tail')+'</h3>'+editableVector('target',0,s.target,'Target')+
   (['span','combinations','basis'].includes(route)?button('solve-target','Use one solution for c'):'')+'</div>';
 }
 if(route==='basis')main+=toggle('basisExtended','Show basis extension',s.basisExtended)+button('replace-with-basis','Keep only a basis');
 if(route==='orthogonality')main+=toggle('showComplement','Show orthogonal complement',s.showComplement)+toggle('gramSchmidt','Animate Gram–Schmidt',s.gramSchmidt);
 return main;
}
function matrixControls(route,s) {
 const dims=Object.fromEntries(range(8).map(i=>[i+1,i+1]));
 let main=presetsMenu('matrixPreset','Matrix preset',matrixPresets,s.matrixPreset)+'<div class="f-two-controls">'+select('rows','Rows m',dims,s.A.length)+select('cols','Columns n',dims,s.A[0].length)+'</div>'+
  matrixEditor('A',s.A)+toggle('transposed','Inspect Aᵀ',s.transposed);
 if(route==='matrices') {
  main+=select('matrixMode','Operation',{apply:'Apply to x',transpose:'Transpose',sum:'A + B',difference:'A − B',scale:'Scalar times A',product:'AB',reverse:'BA'},s.matrixMode);
  if(['product','reverse','sum','difference'].includes(s.matrixMode))main+='<div class="f-control-block"><h3>Matrix B</h3><div class="f-two-controls">'+select('bRows','Rows of B',dims,s.B.length)+select('bCols','Columns of B',dims,s.B[0].length)+'</div>'+matrixEditor('B',s.B)+'</div>';
  if(s.matrixMode==='scale')main+=slider('alpha','Scalar a',s.alpha,-5,5,.25);
 }
 if(route==='elimination')main+=toggle('exactMode','Exact fractions (up to 5 × 5)',s.exactMode)+toggle('augmented','Show augmented matrix [A | b]',s.augmented);
 const x=s.transposed?'transInput':'x',b=s.transposed?'transTarget':'b';
 main+='<div class="f-control-block"><h3>Inputs and outputs</h3>'+editableVector(x,0,s[x],'Input x')+editableVector(b,0,s[b],'Target b')+
  (['systems','elimination'].includes(route)?button('homogeneous','Set b = 0'):'')+'</div>';
 if(route==='systems')main+=select('systemMode','System picture',{row:'Row picture',column:'Column picture',map:'Transformation picture'},s.systemMode)+slider('parameter','Free parameter',s.parameter,-5,5,.1);
 if(route==='svd')main+=slider('svdRank','Retained singular terms',Math.min(s.svdRank,s.A.length,s.A[0].length),0,Math.min(s.A.length,s.A[0].length),1)+
  '<p class="helper">Choose a singular value bar to match the input and output directions.</p>';
 if(route==='fundamental')main+=select('selectedSpace','Inspect space',{row:'Row space',kernel:'Null space',column:'Column space',left:'Left null space'},s.selectedSpace);
 if(route==='rank')main+=slider('rankDial','Controlled rank',s.rankDial,0,Math.min(s.A.length,s.A[0].length),1)+'<p class="helper">Moving this dial builds a matrix with the requested number of independent directions.</p>';
 if(route==='transform'){
  main+=select('nonlinear','Map type',{linear:'Linear matrix map',compose:'Composition A ∘ B',square:'Nonlinear square',shift:'Nonlinear translation'},s.nonlinear);
  if(s.nonlinear==='compose')main+='<div class="f-control-block"><h3>Matrix B, applied first</h3>'+
   '<div class="f-two-controls">'+select('bRows','Rows of B',dims,s.B.length)+select('bCols','Columns of B',dims,s.B[0].length)+'</div>'+matrixEditor('B',s.B)+
   editableVector('compositionProbe',0,resizeVector(s.compositionProbe,s.B[0].length),'Composition x')+'</div>';
 }
 return main;
}

function advancedControls(route,s) {
 const sizes={'2':'2 × 2','3':'3 × 3','4':'4 × 4','5':'5 × 5'};
 let result='<p class="helper">This square-matrix workspace is shared by the advanced labs.</p>'+presetsMenu('squarePreset','Square matrix preset',advancedPresets,s.squarePreset)+
  select('squareSize','Square matrix size',sizes,s.square.length)+matrixEditor('square',s.square);
 if(route==='quadratic')result+=select('quadView','Plot view',{both:'Contours and surface',contour:'Contours only',surface:'Surface only'},s.quadView)+
   (s.square.length>2?select('squareSlice','Coordinate slice',{xy:'x1 with x2',xz:'x1 with x3',yz:'x2 with x3'},s.squareSlice):'')+
   '<p class="helper">The plot is a two-coordinate slice. Other coordinates are held at zero there. The numeric readout uses every probe component.</p>';
 if(route==='lu')result+=editableVector('squareRhs',0,s.squareRhs,'b');
 if(['eigen','quadratic','special'].includes(route))result+=editableVector('squareProbe',0,s.squareProbe,'Probe x');
 if(route==='determinant')result+=button('square-swap','Swap the first two rows');
 if(route==='special')result+=select('specialView','Matrix view',{properties:'Projection and structure',blocks:'Partitioned blocks'},s.specialView)+
  (s.specialView==='blocks'?slider('blockSplit','First block size',Math.min(s.blockSplit,s.square.length-1),1,s.square.length-1,1):'');
 return result+'<div class="btnrow">'+button('square-from-map','Bring in matrix A')+button('square-use-map','Use in Linear Transformations')+button('square-use-svd','Use in SVD')+'</div>';
}
function readSavedState(value) {
 const d=newState(), numbers=a=>Array.isArray(a)&&a.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1e6);
 const matrixOk=(a,m,n)=>Array.isArray(a)&&a.length===m&&a.every(row=>numbers(row)&&row.length===n);
 const dOk=n=>Number.isInteger(n)&&n>=1&&n<=8;
 const dim=value?.dim, rows=value?.A?.length, cols=value?.A?.[0]?.length, constraintRows=value?.C?.length;
 if(![dim,rows,cols,constraintRows,value?.B?.length,value?.B?.[0]?.length].every(dOk))throw new Error('Use dimensions between 1 and 8.');
 if(!matrixOk(value.A,rows,cols)||!matrixOk(value.B,value.B.length,value.B[0].length)||!matrixOk(value.C,constraintRows,dim)||
    !['U','V'].every(key=>Array.isArray(value[key])&&value[key].length<=8&&matrixOk(value[key],value[key].length,dim)))throw new Error('The matrix and generator shapes must match their dimensions.');
 const lengths={b:rows,x:cols,d:constraintRows,target:dim,transInput:rows,transTarget:cols,coeff:value.U.length};
 for(const [key,size] of Object.entries(lengths))if(!numbers(value[key])||value[key].length!==size)throw new Error('The saved '+key+' field has incompatible entries.');
 for(const [key,original] of Object.entries(d)) {
  const item=value[key];
  if(['square','squareProbe','squareRhs','compositionProbe'].includes(key))continue;
  if(Array.isArray(original)||key==='dim'){d[key]=item;continue;}
  if(typeof original==='boolean'&&typeof item==='boolean')d[key]=item;
  if(typeof original==='number'&&Number.isFinite(item)&&Math.abs(item)<=1e6)d[key]=item;
 }
 if(value.square!==undefined){
  const m=value.square?.length;
  if(!Number.isInteger(m)||m<2||m>5||!matrixOk(value.square,m,m)||!numbers(value.squareProbe)||!numbers(value.squareRhs)||value.squareProbe.length!==m||value.squareRhs.length!==m)throw Error('The advanced matrix and vectors must have a matching size from 2 to 5.');
  d.square=value.square;d.squareProbe=value.squareProbe;d.squareRhs=value.squareRhs;
 }
 if(value.compositionProbe!==undefined&&numbers(value.compositionProbe)&&value.compositionProbe.length<=8)d.compositionProbe=value.compositionProbe;
 const domains={squarePreset:['custom',...Object.keys(advancedPresets)],quadView:['both','contour','surface'],squareSlice:['xy','xz','yz'],specialView:['properties','blocks'],matrixPreset:['custom',...Object.keys(matrixPresets)],spanPreset:['custom',...Object.keys(spanPresets)],vectorMode:['sum','difference','triple','scale','normalize','dot','zero','free'],normBall:['off','l1','l2','linf'],
  candidate:['homogeneous','shifted','constraints','zero','full','quadrant','union','circle','parabola','polynomial','matrix','complex'],setMode:['union','intersection','sum'],
  matrixMode:['apply','transpose','sum','difference','scale','product','reverse'],systemMode:['row','column','map'],selectedSpace:['row','kernel','column','left'],
  nonlinear:['linear','compose','square','shift'],display:['components','parallel','slice']};
 for(const [key,allowed] of Object.entries(domains))if(allowed.includes(value[key]))d[key]=value[key];
 d.axes=Array.isArray(value.axes)&&value.axes.length===2&&value.axes.every(x=>Number.isInteger(x)&&x>=0&&x<8)?value.axes:[0,1];
 d.step=Math.max(0,Math.min(100,Math.trunc(d.step)));d.axiom=Math.max(0,Math.min(9,Math.trunc(d.axiom)));
 d.spanWindow=Math.max(.18,Math.min(1,d.spanWindow));
 return d;
}

const questions=[
 {route:'vectors',type:'NAT',text:'What is (3, −1) · (2, 4)?',answer:2,solution:'Multiply matching components and add: 3·2 + (−1)·4 = 2.'},
 {route:'combinations',type:'MCQ',text:'Which combination reaches (4, 0) using u = (3, 1) and v = (2, 2)?',choices:['u + v','2u − v','v − 2u','2v − u'],answer:1,solution:'2u = (6, 2). Subtracting v gives (4, 0).'},
 {route:'span',type:'MCQ',text:'What is the span of {(1, 0, 1), (2, 0, 2)}?',choices:['A single point','A line in ℝ³','A plane in ℝ³','All of ℝ³'],answer:1,solution:'The second generator is twice the first. Every combination is a scalar multiple of (1, 0, 1).'},
 {route:'subspace',type:'MSQ',text:'Which sets are subspaces of ℝ²?',choices:['x + y = 0','x + y = 1','{(0, 0)}','The union of the axes'],answer:[0,2],solution:'A homogeneous constraint and the zero space both satisfy the closure test. The shifted line excludes zero and the union of axes fails addition.'},
 {route:'elimination',type:'MCQ',text:'Which columns give a column-space basis after finding pivots?',choices:['Pivot columns of RREF','Original columns with pivot indices','All nonzero original columns','Columns at free-variable indices'],answer:1,solution:'Row operations preserve column relations and pivot indices but can change the column space itself.'},
 {route:'fundamental',type:'NAT',text:'A 4 × 5 matrix has rank 2. What is the dimension of its left null space?',answer:2,dimensionTask:{kind:'left',m:4,n:5,rank:2},solution:'The left null space is inside ℝ⁴ and is orthogonal to the column space. Its dimension is 4 − 2 = 2.'},
 {route:'rank',type:'NAT',text:'A 4 × 5 matrix has rank 2. How many independent vectors can be orthogonal to its entire null space?',answer:2,dimensionTask:{kind:'complement',m:4,n:5,rank:2},solution:'Nullity is 5 − 2 = 3. Its orthogonal complement has dimension 5 − 3 = 2.'},
 {route:'systems',type:'MCQ',text:'A consistent system has a free variable over ℝ. How many solutions does it have?',choices:['Zero','One','Infinitely many'],answer:2,solution:'Add any multiple of a nonzero null direction to a particular solution.'},
 {route:'transform',type:'MSQ',text:'For T(x,y,z) = (x,y), which facts hold?',choices:['Injective','Surjective onto ℝ²','Kernel dimension 1','Image dimension 3'],answer:[1,2],solution:'All output pairs are reached. The z-axis is a one-dimensional kernel, so the map is not injective.'},
 {route:'orthogonality',type:'NAT',text:'Project (3, 2) onto the x-axis. What is the second component of the residual?',answer:2,solution:'The projection is (3, 0). The residual is (0, 2).'},
 {route:'quadratic',preset:'saddle',type:'MCQ',text:'What kind of quadratic form is q(x₁,x₂) = x₁² − 2x₂²?',choices:['Positive definite','Negative definite','Positive semidefinite','Indefinite'],answer:3,solution:'q(1,0) is positive and q(0,1) is negative. Both signs occur.'},
 {route:'svd',A:[[-3,0],[0,2]],type:'NAT',text:'What is the largest singular value of the diagonal matrix diag(−3, 2)?',answer:3,solution:'The singular values are the square roots of the eigenvalues of AᵀA, so they are 3 and 2.'},
 {route:'eigen',preset:'rotation',type:'MCQ',text:'Which 2D map has no real eigendirection?',choices:['Identity','Projection onto the x-axis','Rotation by 90°','Reflection across the x-axis'],answer:2,solution:'A quarter-turn sends every nonzero real vector to a perpendicular one.'},
 {route:'determinant',preset:'reflection',type:'NAT',text:'A square matrix has determinant 3. What is the determinant after swapping two rows?',answer:-3,solution:'One row swap multiplies the determinant by −1.'},
 {route:'lu',preset:'pivot',type:'MCQ',text:'For PA = LU, which equation starts the triangular solve of Ax = b?',choices:['Uy = b','Ly = Pb','Lx = Pb','Py = Lb'],answer:1,solution:'Permute b by P, solve Ly = Pb forward, then solve Ux = y backward.'},
 {route:'special',preset:'orthoproject',type:'MSQ',text:'Which properties hold for every real orthogonal projection matrix?',choices:['Symmetric','Idempotent','Invertible','AᵀA equals I'],answer:[0,1],solution:'Orthogonal projections are symmetric and idempotent. A proper projection has a nontrivial null space.'},
 ...theorems.map(q=>({route:q.route,type:'True / false',text:q.claim,choices:['True','False'],answer:q.truth?0:1,solution:q.explanation}))
];
const challenges=[
 {route:'independence',name:'Create a nontrivial dependence',prompt:'Add or edit at least two nonzero generators until a nontrivial dependence is possible.',check:s=>s.U.length>=2&&s.U.every(v=>norm(v)>0)&&basisOf(s.U,s.dim).length<s.U.length},
 {route:'basis',name:'Construct a basis of ℝ²',prompt:'Set ambient dimension to two and enter two independent generators.',check:s=>s.dim===2&&s.U.length===2&&basisOf(s.U,2).length===2},
 {route:'combinations',name:'Generate the selected target',prompt:'Move the coefficient sliders so that the resultant equals the target.',check:s=>s.U.length>0&&norm(sub(apply(columnMatrix(s.U,s.dim),s.coeff),s.target))<1e-6},
 {route:'transform',name:'Make a rank-one transformation',prompt:'Edit A until exactly one independent direction survives.',check:s=>reduce(s.A,undefined,false).rank===1},
 {route:'null',name:'Produce a nonzero kernel vector',prompt:'Choose a nonzero input x whose image is zero. You may edit the components directly.',check:s=>{const A=s.transposed?transpose(s.A):s.A,x=s.transposed?s.transInput:s.x;return norm(x)>1e-9&&norm(apply(A,x))<1e-8;}},
 {route:'subspace',name:'Show that a shifted plane fails closure',prompt:'Construct a consistent custom system Cx = d with d nonzero. Choose two input points in the set and scalars that produce a point outside.',check:s=>{const u=s.U[0],v=s.U[1]; if(!u||!v||!['shifted','constraints'].includes(s.candidate))return false;
  return [u,v].every(x=>norm(sub(apply(s.C,x),s.d))<1e-8)&&norm(sub(apply(s.C,add(scale(u,s.alpha),scale(v,s.beta))),s.d))>1e-6;}}
];

export function mountFoundations({openLegacy,meetBasis,legacyScore}) {
 const root=document.getElementById('foundations');
 const prior=document.getElementById('basis-legacy');
 let legacyTheme=document.body.dataset.theme;
 const anchor=document.getElementById('foundations-link');
 if(!root||!prior)return ()=>{};
 let s=newState(),active=null,anim=1,playing=false,frame=0,sceneData,drag=null,dragFrame=0,lastDrag,routeHistory=[];
 let manual={key:'',index:0,frames:[]};
 let guidedStep=0,fitStep=0,tau=0,mobilePanel='plot',selectedObject='',hoveredObject='',exactTokens={},exactCache=null,rankEvent='';
 const labRoute=()=>active==='journey'?journeySteps[guidedStep].route:active;
 const eliminationActive=()=>labRoute()==='elimination';
 let cameras=[],challenge=null,challengeResult='',quizIndex=0,quizGenerated=null,quizAnswers={},review={},startTime=0,finished=false,mock=false,quizHint=false,quizFilter='all',theoremIndex=0,theoremAnswer=null,notesMode='quick';
 const progress=load('progress',{}),saved=load('saved',[]);
 const $=id=>document.getElementById(id);
 const getProgress=id=>progress[id]??={visits:0,studied:false,attempts:0,correct:0,missed:0};
 function rating(id) {
  const item=progress[id];
  if(!item)return 'Available';
  if(item.attempts>=5&&item.correct/item.attempts>=.8)return 'Mastered';
  if(item.attempts)return 'Practiced';
  return item.studied?'Studied':item.visits?'In progress':'Available';
 }
 function record(id,correct) {
  const item=getProgress(id);item.attempts++;item.correct+=+correct;item.missed+=+!correct;store('progress',progress);
 }
 function alert(text) {
  const element=$('foundation-toast');
  if(element){element.textContent=text;element.hidden=false;}
 }
 function go(route) {if(location.hash===href(route))navigate();else location.hash=href(route);}
 function show(route) {
  if(active===route)return;
  active=route;mobilePanel='plot';hoveredObject='';selectedObject='';rankEvent='';
  cameras=[];playing=false;cancelAnimationFrame(frame);anim=1;
  routeHistory=[route,...routeHistory.filter(id=>id!==route)].slice(0,10);
  if(byId[route]){const p=getProgress(route);p.visits++;p.date=Date.now();store('progress',progress);}
  if(byId[route]&&progress[route].visits===1){
   if(route==='vectors'&&s.U.length===1)s.vectorMode='scale';
   if(route==='subspace'&&s.C.length===1&&s.d[0]===0&&s.C[0].every(x=>x===1))setCandidate(s,'homogeneous');
  }
  render();
 }
 function navigate() {
  const hash=location.hash|| (document.body.dataset.landing==='foundations'?href('dashboard'):'');
  if(!hash.startsWith('#foundation/')){
   if(!root.hidden)document.body.dataset.theme=legacyTheme??'light';
   active=null;playing=false;cancelAnimationFrame(frame);root.hidden=true;prior.hidden=false;
   delete document.body.dataset.foundationActive;anchor?.removeAttribute('aria-current');
   return false;
  }
  const [id,query]=hash.slice(12).split('?'),route=id||'dashboard';
  if(route==='change'){leave();return true;}
  if(!byId[route]&&!links.some(([key])=>key===route)){go('dashboard');return true;}
  if(query){
   try {
    const encoded=new URLSearchParams(query).get('state');
    if(encoded){s=readSavedState(JSON.parse(encoded));exactTokens={};}
   } catch(error){alert(error.message);}
  }
  if(root.hidden){legacyTheme=document.body.dataset.theme;document.body.dataset.theme=load('theme',legacyTheme)||'light';}
  root.hidden=false;prior.hidden=true;document.body.dataset.foundationActive='true';anchor?.setAttribute('aria-current','page');
  if(active===route&&query)render();else show(route);
  return true;
 }
 function leave() {
  if(!root.hidden)document.body.dataset.theme=legacyTheme??'light';
   active=null;playing=false;cancelAnimationFrame(frame);root.hidden=true;prior.hidden=false;
  delete document.body.dataset.foundationActive;anchor?.removeAttribute('aria-current');openLegacy('visualizer');
 }
 function rail() {
  return '<aside class="f-rail" aria-label="Curriculum navigation"><button type="button" class="f-mobile-toggle" data-f-action="mobile-nav" aria-expanded="false">Browse laboratories ▾</button><div class="f-rail-head"><span class="f-mark">∑</span><div><strong>Linear Algebra Lab</strong><small>GATE DA foundations</small></div></div>'+
   '<div class="f-rail-top">'+links.slice(0,3).map(([id,title])=>link(id,title)).join('')+'</div>'+
   groups.map(group=>'<details '+(byId[active]?.group===group?'open':'')+'><summary>'+group+'</summary>'+
    curriculum.filter(c=>c.group===group).map(c=>c.id==='change'?button('legacy','Change of basis'):link(c.id)).join('')+'</details>').join('')+
   '<div class="f-rail-bottom">'+links.slice(3).map(([id,title])=>link(id,title)).join('')+'</div></aside>';
 }
 function dependencyMap() {
  const nodes=[
   ['vectors','Vectors',0,1],['combinations','Combinations',1,1],['span','Span',2,1],
   ['spaces','Vector spaces',2,0],['subspace','Subspaces',3,0],['independence','Independence',3,1],
   ['basis','Basis',4,1],['dimension','Dimension',5,0],['matrices','Matrices',2,2],['elimination','Elimination',3,2],
   ['fundamental','Four spaces',5,2],['rank','Rank & nullity',6,1],['transform','Transformations',7,1],['orthogonality','Orthogonality',7,2]
  ].map(([id,name,col,row])=>({id,name,x:8+col*128,y:8+row*55}));
  const index=Object.fromEntries(nodes.map(node=>[node.id,node]));
  const edges=nodes.flatMap(node=>byId[node.id].prerequisites.filter(id=>index[id]&&index[id].x<node.x).map(id=>{
   const upstream=index[id],sx=upstream.x+113,sy=upstream.y+16,tx=node.x,ty=node.y+16;
   return '<path d="M '+sx+' '+sy+' C '+(sx+24)+' '+sy+', '+(tx-24)+' '+ty+', '+tx+' '+ty+'" marker-end="url(#foundation-arrow)"/>';
  })).join('');
  return '<section class="f-dependency-map"><h2>Prerequisite map</h2><svg viewBox="0 0 1034 151" aria-label="Linked prerequisite graph"><defs><marker id="foundation-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 9 5 L 0 10"/></marker></defs>'+edges+
   nodes.map(({id,name,x,y})=>'<a href="'+href(id)+'" aria-label="'+esc(byId[id].title)+'" tabindex="0"><rect x="'+x+'" y="'+y+'" width="113" height="32" rx="4"/><text x="'+(x+56)+'" y="'+(y+20)+'" text-anchor="middle">'+esc(name)+'</text></a>').join('')+'</svg></section>';
 }
 function dashboard(connections=false) {
  const read=Object.values(progress),attempts=read.reduce((n,item)=>n+item.attempts,0),correct=read.reduce((n,item)=>n+item.correct,0);
  const old=legacyScore?.()??{attempted:0,correct:0};
  const recent=Object.keys(progress).filter(id=>byId[id]).sort((a,b)=>progress[b].date-progress[a].date).slice(0,4);
  const weak=Object.keys(progress).filter(id=>byId[id]&&progress[id].missed).sort((a,b)=>progress[b].missed-progress[a].missed).slice(0,4);
  const graph=groups.map((group,i)=>'<section class="f-path"><h2><span>'+String(i+1).padStart(2,'0')+'</span>'+group+'</h2><div class="f-node-grid">'+
   curriculum.filter(c=>c.group===group).map(c=>'<article class="f-node"><div class="f-node-top"><span>'+esc(c.id==='orthogonality'?'Projections listed':c.official?'Syllabus topic':'Supporting concept')+'</span><span>'+rating(c.id)+'</span></div>'+
    '<h3>'+(c.id==='change'?button('legacy','Change of basis'):link(c.id))+'</h3><p>'+c.definition+'</p>'+
    (connections&&c.prerequisites.length?'<div class="f-prereqs">Builds on '+c.prerequisites.map(id=>link(id)).join(' ↗ ')+'</div>':'')+'</article>').join('')+'</div></section>').join('');
  return (connections?'<p class="f-intro">Follow the prerequisite links on each concept. Matrix spaces build on both elimination and basis. Orthogonality builds on vectors, basis, and those spaces.</p>'+dependencyMap():
   '<section class="f-opening"><div><h2>From vectors to subspaces</h2><p>Build a line, turn it into a plane, and test which new arrows add a dimension. Then carry the same ideas into matrices and transformations.</p><div class="f-start-links">'+link('journey','Start the guided matrix journey')+link('transform','Linear Transformations')+link('svd','SVD')+link('quadratic','Quadratic Forms')+'</div></div>'+
    '<div class="f-opening-graphic" aria-hidden="true"><svg viewBox="0 0 340 195"><path d="M38 112 214 39 318 82 140 156Z" fill="#2a796d" fill-opacity=".25" stroke="#56bcaa"/><path d="M45 108 221 147M106 143 234 55M144 155 275 67M85 94 185 136M129 70 235 116M179 49 282 94" stroke="#427c86" stroke-opacity=".55"/><path d="M139 129 273 81M139 129 93 72M139 129 139 23" stroke="#6591ad" stroke-dasharray="3 4"/><path d="M139 129 228 96m-10-2 10 2-7 7" fill="none" stroke="#77e9ba" stroke-width="3"/><path d="M139 129 90 88m2 11-2-11 11 2" fill="none" stroke="#ffb78d" stroke-width="3"/><path d="M139 129 205 47m-11 5 11-5-2 12" fill="none" stroke="#77bdff" stroke-width="3"/><circle cx="139" cy="129" r="4" fill="#f2f6ff"/><text x="146" y="146" fill="#e3eafb">O</text><text x="232" y="101" fill="#77e9ba">u</text><text x="78" y="86" fill="#ffb78d">v</text><text x="211" y="44" fill="#77bdff">w</text></svg></div></section>'+
   '<div class="f-dashboard-meta"><section><h3>Study progress</h3><p>'+read.filter(x=>x.studied).length+' marked studied · '+read.filter(x=>x.attempts>=5&&x.correct/x.attempts>=.8).length+' mastered</p><p>'+correct+' / '+attempts+' correct here · '+old.correct+' / '+old.attempted+' in Change of Basis practice</p></section>'+
   '<section><h3>Recently visited</h3><p>'+(recent.map(id=>link(id)).join(' · ')||'Your recently opened labs will appear here.')+'</p></section>'+
   '<section><h3>Review and saved work</h3><p>'+(weak.length?weak.map(id=>link(id)).join(' · '):'Missed practice topics will appear here.')+'</p><p>'+link('saved',saved.length+' saved experiment'+(saved.length===1?'':'s'))+'</p></section></div>')+
   graph+'<section class="article f-planned">'+(planned.length?'<h2>Planned expansions</h2><p>'+planned.join(' · ')+'</p>':'<h2>Study progress and syllabus</h2>')+'<p>Mastered means at least five graded attempts at 80% or better for a concept. Opening a page changes its status to In progress.</p><a href="'+syllabus+'" target="_blank" rel="noreferrer">Official GATE 2027 DA syllabus, section 2</a></section>';
 }
 function workspace(route,guided=false) {
  const isFit=route==='fit', isAdvanced=advancedRoutes.includes(route), prompt=advancedPrompts[route];
  const current=journeySteps[guidedStep];
  const doc=guided?'<section class="studio-guide"><div class="studio-guide-text"><div class="studio-kicker">Guided lesson · '+(guidedStep+1)+' of '+journeySteps.length+'</div><h2>'+current.question+'</h2><p>'+current.action+'</p><div class="btnrow">'+
   (guidedStep?button('guided-step','Previous lesson step',guidedStep-1):'')+(guidedStep<journeySteps.length-1?button('guided-step','Next lesson step',guidedStep+1):link('fit','Continue to least squares and SVD'))+
   button('guided-workbench','Open in Workbench')+button('guided-reset','Load the 3 × 4 example')+'</div></div><div class="studio-steps">'+journeySteps.map((step,i)=>'<button type="button" data-f-action="guided-step" data-f-value="'+i+'" '+(i===guidedStep?'aria-current="step"':'')+'><span>'+(i+1)+'</span>'+step.title+'</button>').join('')+'</div></section>':
   isFit?'<section class="studio-guide"><div class="studio-guide-text"><h2>What if Ax = b has no solution?</h2><p>Use the same matrix to find a reachable projection, the best-fit input, and the directions behind the fit.</p>'+button('fit-unreachable','Move b outside the image')+'</div><div class="studio-steps">'+['Projection','Least squares','SVD directions'].map((label,i)=>'<button type="button" data-f-action="fit-step" data-f-value="'+i+'" '+(i===fitStep?'aria-current="step"':'')+'><span>'+(i+1)+'</span>'+label+'</button>').join('')+'</div></section>':prompt?'<section class="studio-guide advanced-prompt"><div class="studio-guide-text"><h2>'+prompt[0]+'</h2><p>'+prompt[1]+'</p></div><div class="btnrow">'+
   (route==='svd'?link('fit','Projection and least squares')+link('transform','Linear Transformations'):route==='transform'?link('svd','SVD and low rank')+link('quadratic','Quadratic forms'):link('transform','Linear Transformations')+link('svd','SVD and low rank'))+'</div></section>':'';
 
  const isMatrix=matrixRoutes.includes(route);
  const related=byId[route].prerequisites.concat(isAdvanced?['svd','eigen','quadratic','determinant','lu','special']:isMatrix?['elimination','fundamental','systems','transform','rank','fit','svd']:['span','independence','basis','dimension']).filter((id,i,a)=>id!==route&&a.indexOf(id)===i);
  const handle=challenge!=null&&challenges[challenge]?.route===route;
  const styles=load('preferences',{labelSize:12});
  return doc+'<div class="studio-mobile" role="group" aria-label="Workspace panel">'+['plot','controls','explanation'].map(id=>'<button type="button" data-f-action="studio-panel" data-f-value="'+id+'" aria-pressed="'+(id===mobilePanel)+'">'+id[0].toUpperCase()+id.slice(1)+'</button>').join('')+'</div>'+
   '<div class="f-workspace'+(guided?' studio-guided':'')+'" data-studio-panel="'+mobilePanel+'"><aside class="panel f-controls"><details open><summary>Workspace controls</summary><div id="foundation-control-fields">'+
   (guided?'':isAdvanced?advancedControls(route,s):isMatrix?matrixControls(route,s):vectorControls(route,s))+'</div></details></aside>'+
   '<div class="f-center"><div class="f-figure-head"><span>Interactive figure</span><div class="btnrow">'+button('camera','Reset view')+button('top','Top')+button('front','Front')+button('projection','Perspective / orthographic')+button('zoom-in','Zoom +')+button('zoom-out','Zoom −')+button('figure-full','Full screen')+'</div></div>'+
   '<div class="f-figure-options">'+select('display','Higher-dimensional display',{components:'Component bars',parallel:'Parallel coordinates',slice:'Coordinate projection'},s.display)+
   (s.display==='slice'?select('axis0','Horizontal component',Object.fromEntries(range(8).map(i=>[i,'x'+(i+1)])),s.axes[0])+select('axis1','Vertical component',Object.fromEntries(range(8).map(i=>[i,'x'+(i+1)])),s.axes[1]):'')+
   slider('labelSize','Label size',styles.labelSize??12,10,18,1)+'</div>'+
   (guided?'<div class="studio-inline" id="studio-inline">'+journeyControls()+'</div>':'')+'<p class="studio-rank-change" id="studio-rank-change" role="status" hidden></p><div id="studio-links"></div><div id="foundation-scenes" class="f-scenes"></div><div id="foundation-elimination"></div>'+(route==='elimination'&&!guided?manualPanel():'')+
   '<div class="f-timeline"><div class="f-play-row"><div class="btnrow">'+button('restart','Restart')+button('previous','Previous')+
   '<button type="button" data-f-action="play" id="foundation-play">Play</button>'+button('next','Next')+'</div><label>Speed <select id="foundation-speed"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>'+
   '<input type="range" id="foundation-timeline" aria-label="Lesson timeline" min="0" max="1" step=".01" value="'+anim+'"><p id="foundation-step"></p></div></div>'+
   '<aside class="panel f-explanation"><details open><summary>Live mathematics</summary><div id="foundation-results"></div></details></aside></div>'+
   (handle?'<div class="article f-challenge"><h2>'+challenges[challenge].name+'</h2><p>'+challenges[challenge].prompt+'</p>'+button('check-challenge','Check construction')+'<p id="foundation-challenge-result" role="status">'+esc(challengeResult)+'</p></div>':'')+
   '<div class="f-context"><span>Continue with</span>'+(isMatrix&&!guided?link('journey','Guided Lesson'):'')+related.map(id=>link(id)).join('')+(isAdvanced?'':button('send-change','Send to Change of Basis')+button('send-vectors',matrixRoutes.includes(route)?'Open columns as generators':'Open generators as matrix'))+button('mark-studied','Mark studied')+button('save-current','Save experiment')+'</div>';
 }

 function journeyControls() {
  if(guidedStep===1)return toggle('exactMode','Exact fractions (up to 5 × 5)',s.exactMode)+toggle('augmented','Include target b',s.augmented);
  if(guidedStep===3)return '<label class="f-slider" for="studio-tau"><span>Null coefficient <output id="studio-tau-value">'+fmt(tau)+'</output></span><input id="studio-tau" type="range" min="-4" max="4" step=".25" value="'+tau+'"></label>';
  return '<p class="helper">'+(guidedStep===0?'A maps one input axis to each displayed column.':'Compare the components. In Workbench you can change the input x.')+'</p>';
 }
 function exactInput() {
  function token(k,i,j,x){const entry=exactTokens[k+':'+i+':'+j];return entry?.value===x?entry.text:String(x);}
  const a=s.A.map((r,i)=>r.map((x,j)=>token('A',i,j,x)));
  const rhsKey=s.transposed?'transTarget':'b';
  const rhs=s.augmented?s[rhsKey].map((x,i)=>token(rhsKey,0,i,x)):undefined;
  return {rows:s.transposed?transpose(a):a,rhs};
 }
 function readExact() {
  const {rows,rhs}=exactInput();
  const key=JSON.stringify([rows,rhs]);
  if(exactCache?.key!==key)exactCache={key,info:exactReduce(rows,rhs)};
  return exactCache.info;
 }
 function showRankChange(previous){
  const a=s.transposed?transpose(s.A):s.A;
  const current=fundamental(a);
  rankEvent=previous.rank===current.rank?'':'Numerical rank '+previous.rank+' → '+current.rank+' · input nullity '+previous.kernel.length+' → '+current.kernel.length+'.';
  if(current.rank<previous.rank){
   const direction=current.kernel.findIndex(k=>norm(project(k,previous.kernel).residual)>1e-8*norm(k));
   if(direction>=0){
    rankEvent+=' An independent direction now maps to zero.';
    if(['fundamental','elimination','null','rank'].includes(labRoute()))selectedObject='null:'+direction;
   }
  }
 }
 function applyHighlight() {
  const highlight=hoveredObject||selectedObject;
  const board=$('foundation-scenes');
  board?.classList.toggle('studio-highlighting',!!highlight);
  root.querySelectorAll('[data-studio-object]').forEach(el=>el.classList.toggle('studio-linked',el.dataset.studioObject===highlight));
  root.querySelectorAll('[data-studio-focus]').forEach(el=>{
   const on=el.dataset.studioFocus===highlight;
   el.classList.toggle('studio-linked',on);
   if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',String(el.dataset.studioFocus===selectedObject));
  });
 }
 function setMobilePanel(){
  const panel=root.querySelector('.f-workspace');
  if(panel)panel.dataset.studioPanel=mobilePanel;
  root.querySelectorAll('[data-f-action=studio-panel]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.fValue===mobilePanel)));
  requestAnimationFrame(draw);
 }
 function makeUnreachable(){
  const A=s.transposed?transpose(s.A):s.A;
  const {left}=fundamental(A);
  if(!left.length){alert('This map reaches its whole output space. Use the 3 × 4 example or choose a rank-deficient matrix to make a target unreachable.');return;}
  const b=s.transposed?'transTarget':'b';
  const {projection}=project(s[b],fundamental(A).column);
  s[b]=add(projection,scale(left[0],2/(norm(left[0])||1)));
  renderMath({refreshControls:true});
 }
 function manualPanel() {
  const count=s.transposed?s.A[0].length:s.A.length;
  const rowChoices=range(count).map(i=>option(i,'Row '+(i+1),null)).join('');
  return '<details id="foundation-manual" class="f-manual"><summary>Manual elementary row operations</summary><p>Work on a separate copy. Pivot-column indices still refer to the original matrix.</p>'+
   '<form id="foundation-manual-form"><label>Operation <select name="operation" aria-label="Elementary operation">'+options({swap:'Swap rows',scale:'Scale target row',add:'Add a multiple of source to target'},'swap')+'</select></label>'+
   '<label>Target <select name="target">'+rowChoices+'</select></label><label>Source <select name="source">'+rowChoices+'</select></label>'+
   '<label>Factor <input name="factor" aria-label="Operation factor" value="1" inputmode="decimal"></label><button class="primary">Apply operation</button></form>'+
   '<div class="btnrow">'+button('manual-undo','Undo row operation')+button('manual-redo','Redo row operation')+button('manual-reset','Start over')+'</div>'+
   '<div id="foundation-manual-output"></div></details>';
 }
 function loadManual() {
  const a=s.transposed?transpose(s.A):s.A;
  const rhs=s.transposed?s.transTarget:s.b;
  const exact=s.exactMode&&a.length<=5&&a[0].length<=5?exactInput():null;
  const rows=exact?exact.rows.map((row,i)=>exact.rhs?[...row,exact.rhs[i]]:row.slice()):a.map((row,i)=>s.augmented?[...row,rhs[i]]:row.slice());
  const key=JSON.stringify([!!exact,rows]);
  if(manual.key!==key)manual={key,index:0,frames:[rows],exact:!!exact};
 }
 function manualOutput() {
  if(!$('foundation-manual-output'))return;
  loadManual();
  const {index,frames}=manual;
  const form=$('foundation-manual-form');
  for(const field of [form.elements.target,form.elements.source]) {
   if(field.options.length!==frames[0].length) {
    const current=Math.min(Number(field.value),frames[0].length-1);
    field.innerHTML=range(frames[0].length).map(i=>option(i,'Row '+(i+1),current)).join('');
   }
  }
  const table=(a,title)=>'<table class="f-reduction"><caption>'+title+'</caption><tbody>'+a.map(row=>'<tr>'+row.map(x=>'<td>'+esc(typeof x==='string'?x:fmt(x))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  $('foundation-manual-output').innerHTML=table(frames[Math.max(0,index-1)],'Before')+table(frames[index],'After');
  root.querySelector('[data-f-action=manual-undo]').disabled=index===0;
  root.querySelector('[data-f-action=manual-redo]').disabled=index===frames.length-1;
 }
 function quizList() {return quizGenerated?[quizGenerated]:questions.filter(q=>quizFilter==='all'||q.route===quizFilter);}
 function quiz() {
  const entries=quizList(),item=entries[quizIndex]??entries[0], answer=quizAnswers[quizIndex];
  if(!item)return '<p>Choose a topic to begin.</p>';
  const tested=Object.values(quizAnswers),score=tested.filter(a=>a.correct).length;
  const choices=item.type==='NAT'?'<label>Answer <input name="answer" inputmode="decimal" aria-label="Numerical answer"></label>':
   item.choices.map((c,i)=>'<label class="f-quiz-option"><input name="answer" type="'+(item.type==='MSQ'?'checkbox':'radio')+'" value="'+i+'" '+(answer?.response?.includes(String(i))?'checked':'')+'>'+esc(c)+'</label>').join('');
  const summary=finished?'<div class="f-quiz-summary"><h2>Session results</h2><p>'+score+' correct · '+(tested.length-score)+' incorrect · '+(entries.length-tested.length)+' skipped · '+Math.round((Date.now()-startTime)/1000)+' seconds</p><div class="f-review-list">'+entries.map((q,i)=>'<details '+(quizAnswers[i]?.correct===false?'open':'')+'><summary>'+(i+1)+'. '+esc(q.text)+' · '+(!quizAnswers[i]?'Skipped':quizAnswers[i].correct?'Correct':'Review')+'</summary><p>'+esc(q.solution)+'</p>'+button('quiz-visual','Open visual explanation',i)+'</details>').join('')+'</div></div>':'';
  const mistake=answer&&!answer.correct&&!mock&&item.dimensionTask?diagnoseDimension(item.dimensionTask,Number(answer.response[0])):null;
  const diagnosis=mistake?'<section class="studio-diagnosis"><h3>Trace the mistake</h3><p>'+esc(mistake.reason)+'</p>'+
   '<div class="studio-dimensions"><div><span>Input · n = '+item.dimensionTask.n+'</span><strong>Row '+item.dimensionTask.rank+' + Null '+(item.dimensionTask.n-item.dimensionTask.rank)+'</strong></div>'+
   '<div><span>Output · m = '+item.dimensionTask.m+'</span><strong>Column '+item.dimensionTask.rank+' + Left null '+(item.dimensionTask.m-item.dimensionTask.rank)+'</strong></div></div>'+
   '<p class="f-equation">'+esc(mistake.formula)+'</p>'+button('practice-retry','Try a different matrix')+'</section>':'';
 const status=answer&&(!mock||finished)?'<p class="callout" role="status"><strong>'+(answer.correct?'Correct. ':'Try the visual explanation. ')+'</strong>'+esc(item.solution)+'</p>'+button('quiz-visual','Open visual explanation',quizIndex):'';
  return '<div class="f-resource-grid"><section class="article"><h2>Question session</h2><p>Original questions for GATE DA preparation. Each correct answer earns one practice point.</p><div class="btnrow">'+
   '<label>Topic <select id="foundation-quiz-topic">'+option('all','All topics',quizFilter)+[...new Set(questions.map(q=>q.route))].map(id=>option(id,byId[id].title,quizFilter)).join('')+'</select></label>'+
   button('mock',mock?'Exit mock mode':'Start mock session')+button('generate','Generate NAT')+button('finish','Finish session')+'</div>'+
   '<div class="f-quiz-status">'+(quizIndex+1)+' of '+entries.length+' · '+item.type+(review[quizIndex]?' · marked for review':'')+(mock&&!finished?' · solutions after submission':'')+'</div>'+
   '<h3>'+esc(item.text)+'</h3><form id="foundation-quiz-form">'+choices+'<div class="btnrow"><button class="primary" '+(finished?'disabled':'')+'>Submit answer</button>'+
   button('quiz-back','Previous')+button('quiz-next','Skip / next')+button('quiz-review',review[quizIndex]?'Unmark review':'Mark for review')+(!mock?button('quiz-hint','Hint'):'')+'</div></form>'+
   (quizHint?'<p class="helper">Recall the definition and check the ambient dimensions. Try the matching laboratory before submitting.</p>':'')+status+diagnosis+
   '<div class="f-questions-nav">'+entries.map((q,i)=>button('quiz-jump',String(i+1)+(review[i]?'•':quizAnswers[i]?'✓':''),i)).join('')+'</div>'+summary+'</section>'+
   '<section class="article"><h2>Construction challenges</h2><p>Answers are validated by their mathematical properties, so many valid constructions are accepted.</p>'+challenges.map((c,i)=>'<div class="f-challenge-preview"><h3>'+c.name+'</h3><p>'+c.prompt+'</p>'+button('start-challenge','Open challenge',i)+'</div>').join('')+'</section></div>';
 }
 function misconception() {
  const item=theorems[theoremIndex];
  return '<section class="article"><h2>Predict, then check</h2><label>Statement <select id="foundation-theorem-select">'+theorems.map((q,i)=>option(i,(i+1)+'. '+q.claim,theoremIndex)).join('')+'</select></label>'+
   '<div class="f-theorem"><p>'+esc(item.claim)+'</p><div class="btnrow">'+button('theorem','True','true')+button('theorem','False','false')+button('theorem-next','Next statement')+'</div></div>'+
   (theoremAnswer!==null?'<p class="callout" role="status"><strong>'+(theoremAnswer===item.truth?'Correct. ':'Review the reasoning. ')+(item.truth?'True. ':'False. ')+'</strong>'+item.explanation+'</p>'+
    button('theorem-visual','Open the matching experiment'):'' )+'</section>';
 }
 function notes() {
  const modes={quick:'Sticky notes',formula:'Formula sheet',full:'Full explanation',visual:'Visual summaries',flash:'Flashcards',comparison:'Comparison table'};
  const cards=curriculum.map(c=>{
   const title='<h3>'+c.title+'</h3>';
   const body=notesMode==='formula'?'<p class="f-equation">'+c.formula+'</p>':notesMode==='visual'?'<p>'+c.geometry+'</p>'+link(c.id==='change'?'dashboard':c.id,'Open experiment'):
    notesMode==='flash'?detail('Reveal definition','<p>'+c.definition+'</p><p>'+c.trap+'</p>'):
    notesMode==='full'?'<p>'+c.definition+'</p><p class="f-equation">'+c.formula+'</p><p>'+c.geometry+'</p><p>'+c.trap+'</p><p>'+c.example+'</p>':
    '<p>'+c.definition+'</p><p>'+c.trap+'</p>';
   return '<section class="f-node"><label class="f-check"><input type="checkbox" data-f-note="'+c.id+'" checked>Include in export</label>'+title+body+'</section>';
  });
  return '<section class="article f-notes-actions"><h2>Revision formats</h2><div class="btnrow"><label>Format <select id="foundation-note-mode">'+options(modes,notesMode)+'</select></label>'+
   button('notes-export','Export selected notes')+button('print-notes','Print selected notes')+'</div></section>'+
   (notesMode==='comparison'?'<section class="article"><table class="f-reduction"><thead><tr><th>Concept</th><th>Definition</th><th>Common mistake</th></tr></thead><tbody>'+
    curriculum.map(c=>'<tr><th><label><input type="checkbox" data-f-note="'+c.id+'" checked>'+c.title+'</label></th><td>'+c.definition+'</td><td>'+c.trap+'</td></tr>').join('')+'</tbody></table></section>':'<div class="f-node-grid f-notes-grid">'+cards.join('')+'</div>');
 }
 function builder() {
  return '<section class="article"><h2>Build an experiment</h2><p>Pick an editor, enter mathematical objects, and carry them to related labs. Matrix routes share A, x, and b. Vector routes share the generators, coefficients, and target.</p>'+
   '<div class="f-node-grid">'+[['combinations','Vectors, coefficients and targets'],['subspace','Equations and constraints'],['matrices','Matrix arithmetic and applications'],['elimination','Row operations and free variables'],['fundamental','Four spaces and decompositions'],['orthogonality','Projections and complements']].map(([id,title])=>'<div class="f-node"><h3>'+title+'</h3>'+link(id)+'</div>').join('')+'</div>'+
   '<div class="btnrow f-builder-actions">'+button('save-current','Save this workspace')+button('export-state','Export JSON')+button('share','Copy experiment link')+button('import-state','Import JSON')+
   '<input type="file" id="foundation-import" accept=".json,application/json" hidden></div></section>'+savedMarkup();
 }
 function savedMarkup() {
  return '<section class="article"><h2>Named experiments</h2><div class="f-saved">'+(saved.length?saved.map((item,i)=>'<section class="f-node"><h3>'+esc(item.name)+'</h3><p>'+esc(byId[item.route]?.title??'Workspace')+'</p><div class="btnrow">'+
   button('load-saved','Open',i)+button('duplicate-saved','Duplicate',i)+button('export-saved','Export',i)+'</div></section>').join(''):'<p>Save a lab’s workspace to reopen it here.</p>')+'</div></section>';
 }
 function render() {
  const isWorkspace=(!!byId[active]&&active!=='change')||active==='journey';
  const title=byId[active]?.title??links.find(([id])=>id===active)?.[1]??'Curriculum';
  const content=isWorkspace?workspace(labRoute(),active==='journey'):active==='dashboard'||active==='connections'?dashboard(active==='connections'):
   active==='misconceptions'?misconception():active==='arena'?quiz():active==='notes'?notes():active==='saved'?savedMarkup():builder();
  root.innerHTML=rail()+'<article class="f-main"><header class="f-page-header"><div><div class="f-breadcrumb">'+link('dashboard','Foundations')+' <span>›</span> '+esc(byId[active]?.group??'Study workspace')+
   (routeHistory[1]?' <span>·</span> '+link(routeHistory[1],'Back to '+(byId[routeHistory[1]]?.title??links.find(([id])=>id===routeHistory[1])?.[1]??'previous lab')):'')+'</div>'+
   '<h1>'+title+'</h1><p>'+esc(byId[active]?.geometry??(active==='dashboard'?'A visual study sequence for GATE Data Science and Artificial Intelligence.':''))+'</p></div>'+
   '<div class="f-page-actions">'+(['matrices','elimination','fundamental'].includes(active)?link('journey','Guided Lesson'):'')+button('theme',document.body.dataset.theme==='dark'?'Light theme':'Dark theme')+button('legacy','Change of basis')+'</div></header>'+
   '<p id="foundation-toast" role="status" hidden></p>'+content+'</article>';
  for(const a of root.querySelectorAll('.f-rail a'))if(a.hash===href(active))a.setAttribute('aria-current','page');
  if(isWorkspace)renderMath();
 }
 let plotKey='';
 function renderMath({refreshControls=false}={}) {
  if(!byId[labRoute()]||active==='change'||!$('foundation-scenes'))return;
  const route=labRoute();
  if(refreshControls){
   if(active==='journey')$('studio-inline').innerHTML=journeyControls();
   else $('foundation-control-fields').innerHTML=advancedRoutes.includes(route)?advancedControls(route,s):matrixRoutes.includes(route)?matrixControls(route,s):vectorControls(route,s);
  }
  try{
   sceneData=active==='journey'?guidedModel(s,guidedStep,tau):route==='fit'?fitModel(s,fitStep):route==='svd'?svdModel(s,anim):route==='transform'&&s.nonlinear==='compose'?compositionModel(s,anim):advancedRoutes.includes(route)?advancedModel(route,s,anim):withLinkedObjects(derive(route,s,anim),s,route);
   if(route==='elimination'&&s.exactMode){
    try{
     const info=readExact(), A=s.transposed?transpose(s.A):s.A;
     const numeric=reduce(A,undefined,false);
     const agree=String(numeric.pivots)===String(info.pivots);
     sceneData={...sceneData,...exactFrame(info,s.step),links:columnButtons(transpose(A),info.pivots,agree?info.free:[])};
     if(!agree)sceneData.html+='<p class="callout warn">Exact and numerical pivots differ. Exact rank '+info.rank+' · numerical rank '+numeric.rank+'. The plot uses numerical coordinates. Exact free indices are listed above.</p>';
    } catch(error){sceneData.html+='<p class="callout warn">'+esc(error.message)+' Showing the numerical result.</p>';}
   }
  } catch(error){alert('Could not render this experiment. '+error.message);return;}
  const rankStatus=$('studio-rank-change');
  rankStatus.hidden=!rankEvent;rankStatus.textContent=rankEvent;
  const links=$('studio-links'),newLinks=sceneData.links??'';
  if(links.dataset.markup!==newLinks){links.dataset.markup=newLinks;links.innerHTML=newLinks;}
  const panels=$('foundation-scenes'),key=sceneData.scenes.map(x=>x.title+x.dim).join('|');
  if(panels.dataset.key!==key){
   panels.dataset.key=key;plotKey=key;
   panels.innerHTML=sceneData.scenes.map((sc,i)=>'<div class="f-scene"><svg class="f-svg" data-f-scene="'+i+'" tabindex="0" role="img" aria-label="'+esc(sc.title)+'"></svg><div class="f-scene-key"></div><div class="f-scene-caption"></div></div>').join('');
  }
  draw();
  const results=$('foundation-results'),details=[...results.querySelectorAll('details')].map(d=>d.open);
  results.innerHTML=sceneData.html;
  details.forEach((open,i)=>{const d=results.querySelectorAll('details')[i];if(d)d.open=open;});
  $('foundation-step').textContent=sceneData.description;
  if(route==='lu')$('foundation-elimination').innerHTML='<div class="f-frame-head"><span>'+esc(sceneData.stage)+'</span></div>'+sceneData.table;
  if(eliminationActive())$('foundation-elimination').innerHTML='<div class="f-frame-head"><span>'+esc(sceneData.stage)+'</span><div class="btnrow">'+button('show-ref','Show REF')+button('show-rref','Show RREF')+'</div></div>'+sceneData.table;
  manualOutput();
  const timeline=$('foundation-timeline');
  timeline.value=eliminationActive()?sceneData.step/Math.max(1,sceneData.steps.length-1):anim;
  $('foundation-play').textContent=playing?'Pause':'Play';
 }
 function draw() {
  if(!sceneData||!$('foundation-scenes')||$('foundation-scenes').dataset.key!==plotKey)return;
  for(const svg of root.querySelectorAll('[data-f-scene]')){
   const i=Number(svg.dataset.fScene),plot=sceneData.scenes[i];
   renderScene(svg,plot,cameras[i]??=initialCamera(),s);
   const key=svg.nextElementSibling,caption=key?.nextElementSibling;
   const entries=new Map([...plot.spaces,...plot.vectors].filter(item=>item.label&&!item.optional).map(item=>[item.label,item.color]));
   if(key)key.innerHTML=[...entries].slice(0,9).map(([label,color])=>'<span><i style="--sample:'+color+'"></i>'+esc(label)+'</span>').join('');
   const magnitude=Math.max(0,...plot.vectors.flatMap(v=>v.value.map(Math.abs)));
   if(caption)caption.textContent=(plot.caption??(plot.spaces.length?'Finite viewing window. Linear spans extend past the frame.':'Use the component fields or drag vector tips.'))+(magnitude>1e12?' Extremely large coordinates are clipped in this display.':'');
  }
  applyHighlight();
 }

 function seek(t,stop=true) {
  t=Math.max(0,Math.min(1,t));
  if(stop){playing=false;cancelAnimationFrame(frame);}
  if(eliminationActive())s.step=Math.round(t*(sceneData.steps.length-1));
  else anim=Math.max(0,Math.min(1,t));
  renderMath();
 }
 function play() {
  if(playing){playing=false;cancelAnimationFrame(frame);renderMath();return;}
  const max=eliminationActive()?sceneData.steps.length-1:1;
  const value=eliminationActive()?s.step:anim;
  let fraction=value>=max?0:value/Math.max(1,max);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.reducedMotion==='true'){
   seek(value>=max?0:Math.min(1,(value+1)/Math.max(1,max)));return;
  }
  playing=true;const start=performance.now(),speed=Number($('foundation-speed')?.value??1),duration=eliminationActive()?Math.max(2800,max*850):4200;
  const initial=fraction;
  function tick(now){
   if(!playing)return;
   fraction=Math.min(1,initial+(now-start)*speed/duration);
   if(fraction===1)playing=false;
   seek(fraction,false);
   if(playing)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 function edit(key,i,j,x) {
  if(['U','V','A','B','C','square'].includes(key))s[key][i][j]=x;
  else s[key][j]=x;
  if(key==='U')s.spanPreset='custom';
  if(key==='square')s.squarePreset='custom';
  if(key==='A'){s.matrixPreset='custom';s.step=0;}
 }
 function setDrag(key,value) {
  const [kind,index]=key.split(':');
  if(kind==='quad-probe'){
   const [,i,j]=key.split(':');s.squareProbe[Number(i)]=value[0];s.squareProbe[Number(j)]=value[1];
  } else if(kind==='u') {
   s.U[Number(index)]=value;s.spanPreset='custom';
  } else if(kind==='x'||kind==='b'){
   const attr=kind==='x'?(s.transposed?'transInput':'x'):(s.transposed?'transTarget':'b');
   s[attr]=value;
  } else s[kind]=value;
 }
 function experimentRecord(name,route=active) {return {format:'linear-algebra-foundations',version:1,name,route:byId[route]?route:'matrices',state:copyOf(s),exactInputs:copyOf(exactTokens)};}
 function restoreExact(item){
  exactTokens={};
  for(const [key,entry] of Object.entries(item?.exactInputs??{}))if(/^(?:A|b|transTarget):[0-7]:[0-7]$/.test(key)&&typeof entry?.text==='string'&&entry.text.length<=100&&parseNumber(entry.text)===entry.value&&entry.value!==null)exactTokens[key]=entry;
 }
 function recordSave(item){
  saved.unshift(item);
  if(saved.length>30)saved.length=30;
  if(!store('saved',saved)){alert('Saved for this session. Browser storage is unavailable.');return;}
  alert('Saved “'+item.name+'”.');
 }
 function filename(name){return String(name).replace(/[^a-z0-9 _-]+/gi,'').trim().slice(0,55)||'experiment';}
 function download(name,value,type='text/plain;charset=utf-8'){
  const url=URL.createObjectURL(new Blob([value],{type}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function exportState(item){download(filename(item.name)+'.json',JSON.stringify(item,null,2),'application/json');}
 async function copy(text){
  try{await navigator.clipboard.writeText(text);alert('Experiment link copied.');}
  catch{download('Experiment link.txt',text);alert('Saved the experiment link as text.');}
 }
 function beginSession(){quizIndex=0;quizAnswers={};review={};finished=false;quizHint=false;startTime=Date.now();}
 function revealExperiment(q){
  if(q.route==='change'){leave();return;}
  if(q.preset&&advancedRoutes.includes(q.route))control('squarePreset',q.preset);
  else if(q.A){const a=q.A;resizeA(s,a.length,a[0].length);s.A=copyOf(a);exactTokens={};}
  else if(q.route==='rank'||q.route==='fundamental')setMatrix(s,'exam');
  else if(q.route==='subspace')setCandidate(s,'shifted');
  else if(q.route==='span')setSpan(s,'redundant');
  else if(q.route==='transform')setMatrix(s,'collapse');
  go(q.route);
 }
 function control(id,value) {
  const positive=Number(value);
  if(id==='squarePreset'){
   if(value!=='custom'){
    s.square=copyOf(advancedPresets[value].matrix);
    s.squareProbe=resizeVector(s.squareProbe,s.square.length);s.squareRhs=resizeVector(s.squareRhs,s.square.length);
   }
   s.squarePreset=value;
  }
  else if(id==='squareSize'){
   s.square=resizeMatrix(s.square,positive,positive);
   s.squareProbe=resizeVector(s.squareProbe,positive);s.squareRhs=resizeVector(s.squareRhs,positive);s.squarePreset='custom';
   if(positive===2)s.squareSlice='xy';
  }
  else if(id==='spanPreset'){if(value!=='custom')setSpan(s,value);else s.spanPreset=value;}
  else if(id==='matrixPreset'){if(value!=='custom'){setMatrix(s,value);exactTokens={};rankEvent='';}else s.matrixPreset=value;}
  else if(id==='dim'){
   if(positive===1&&['circle','parabola','quadrant','union','complex'].includes(s.candidate))s.candidate='full';
   resizeAmbient(s,positive);
  }
  else if(id==='rows'||id==='cols')resizeA(s,id==='rows'?positive:s.A.length,id==='cols'?positive:s.A[0].length);
  else if(id==='bRows'||id==='bCols')s.B=resizeMatrix(s.B,id==='bRows'?positive:s.B.length,id==='bCols'?positive:s.B[0].length);
  else if(id==='constraintRows'){s.C=resizeMatrix(s.C,positive,s.dim);s.d=resizeVector(s.d,positive);s.candidate='constraints';}
  else if(id==='candidate')setCandidate(s,value);
  else if(id==='vectorMode'){
   s.vectorMode=value;
   const required=value==='triple'?3:['sum','difference','dot'].includes(value)?2:1;
   while(s.U.length<required){s.U.push(identity(s.dim)[s.U.length%s.dim]);s.coeff.push(1);}
   if(value==='zero')s.U[0]??=zero(s.dim);
  } else if(id==='axis0'||id==='axis1'){
   const i=Number(id.at(-1)),old=s.axes[i];s.axes[i]=positive;if(s.axes[1-i]===positive)s.axes[1-i]=old;
  } else if(id==='rankDial'){
   const previous=fundamental(s.transposed?transpose(s.A):s.A);
   s.rankDial=positive;s.A=s.A.map((row,i)=>row.map((_,j)=>+(i===j&&i<positive)));s.matrixPreset='custom';s.step=0;showRankChange(previous);
   const editor=root.querySelector('[aria-label="Matrix A"]');if(editor)editor.outerHTML=matrixEditor('A',s.A);
  } else if(id==='rotation'&&s.U[1]?.length>=2){
   const dy=(positive-s.rotation)*Math.PI/180,[x,y]=s.U[1];
   s.U[1][0]=x*Math.cos(dy)-y*Math.sin(dy);s.U[1][1]=x*Math.sin(dy)+y*Math.cos(dy);s.rotation=positive;s.spanPreset='custom';
   for(const field of root.querySelectorAll('[data-f-edit="U"][data-f-i="1"]'))field.value=Number(s.U[1][Number(field.dataset.fJ)].toPrecision(8));
  } else if(id==='labelSize'){
   root.style.setProperty('--f-graph-size',value+'px');store('preferences',{labelSize:positive});
  } else if(id.startsWith('coeff:'))s.coeff[Number(id.split(':')[1])]=positive;
  else s[id]=typeof s[id]==='number'?positive:value;
 }
 root.addEventListener('change',e=>{
  const field=e.target;
  if(field.dataset.fEdit) {
   const x=parseNumber(field.value);
   if(x===null){alert('Enter a number or a fraction with magnitude at most 1,000,000.');field.setAttribute('aria-invalid','true');return;}
   const key=field.dataset.fEdit,i=Number(field.dataset.fI),j=Number(field.dataset.fJ);
   field.removeAttribute('aria-invalid');
   const previous=key==='A'?fundamental(s.transposed?transpose(s.A):s.A):null;
   edit(key,i,j,x);
   if(previous)showRankChange(previous);
   if(['A','b','transTarget'].includes(key))exactTokens[key+':'+i+':'+j]={value:x,text:field.value};
   if(key==='d')s.candidate='constraints';
   if(key==='coeff')renderMath({refreshControls:true});else renderMath();
   return;
  }
  const id=field.dataset.fControl;
  if(id&&field.type!=='range'){
   control(id,field.type==='checkbox'?field.checked:field.value);
   if(id==='display'){render();return;}
   renderMath({refreshControls:true});return;
  }
  if(field.id==='foundation-quiz-topic'){quizFilter=field.value;quizGenerated=null;beginSession();render();}
  if(field.id==='foundation-theorem-select'){theoremIndex=Number(field.value);theoremAnswer=null;render();}
  if(field.id==='foundation-note-mode'){notesMode=field.value;render();}
  if(field.id==='foundation-import'&&field.files[0]){
   field.files[0].text().then(raw=>{
    const value=JSON.parse(raw);
    if(value.format!=='linear-algebra-foundations'||value.version!==1)throw new Error('Use a version 1 Foundations experiment file.');
    s=readSavedState(value.state);restoreExact(value);
    go(byId[value.route]?value.route:'matrices');
   }).catch(error=>alert(error.message));
  }
 });
 root.addEventListener('input',e=>{
  const field=e.target,id=field.dataset.fControl;
  if(field.id==='studio-tau'){tau=Number(field.value);$('studio-tau-value').textContent=fmt(tau);renderMath();return;}
  if(field.id==='foundation-timeline'){seek(Number(field.value));return;}
  if(!id||field.type!=='range')return;
  control(id,field.value);
  const out=field.parentElement.querySelector('output');
  if(out)out.textContent=fmt(Number(field.value));
  if(id.startsWith('coeff:')){
   const index=Number(id.split(':')[1]),exact=root.querySelector('[data-f-edit="coeff"][data-f-j="'+index+'"]');
   if(exact)exact.value=field.value;
  }
  anim=1;renderMath();
 });
 root.addEventListener('submit',e=>{
  if(e.target.id==='foundation-save-form'){
   e.preventDefault();
   const name=new FormData(e.target).get('name').trim();
   if(name){recordSave(experimentRecord(name,byId[active]?active:routeHistory.find(id=>byId[id])??'matrices'));e.target.remove();}
   return;
  }
  if(e.target.id==='foundation-manual-form'){
   e.preventDefault();loadManual();
   const data=new FormData(e.target),op=data.get('operation'),target=Number(data.get('target')),source=Number(data.get('source')),factor=parseNumber(data.get('factor'));
   if(factor===null&&op!=='swap')return alert('Enter a finite factor of magnitude at most one million.');
   try{
    const current=manual.frames[manual.index];
    const rows=manual.exact?exactRowOperation(current,op,target,source,op==='swap'?'1':data.get('factor')):rowOperation(current,op,target,source,factor??1);
    manual.frames.splice(manual.index+1,Infinity,rows);manual.index++;
    manualOutput();
   } catch(error){alert(error.message);}
   return;
  }
  if(e.target.id!=='foundation-quiz-form')return;
  e.preventDefault();
  if(finished)return;
  const item=quizList()[quizIndex],response=new FormData(e.target).getAll('answer');
  if(!response.length)return alert('Enter or select an answer.');
  const value=item.type==='NAT'?parseNumber(response[0]):Number(response[0]);
  if(value===null)return alert('Enter a finite numerical answer.');
  const correct=item.type==='MSQ'?String(response.map(Number).sort((a,b)=>a-b))===String(item.answer):
   Math.abs(value-item.answer)<1e-8*Math.max(1,Math.abs(item.answer));
  if(!startTime)startTime=Date.now();
  const priorAnswer=quizAnswers[quizIndex];
  quizAnswers[quizIndex]={correct,response};
  if(!mock&&!priorAnswer)record(item.route,correct);
  render();
 });
 for(const type of ['pointerover','focusin','pointerout','focusout'])root.addEventListener(type,e=>{
  const focused=e.target.closest('[data-studio-focus]');
  if(!focused||focused.contains(e.relatedTarget))return;
  hoveredObject=type==='pointerover'||type==='focusin'?focused.dataset.studioFocus:'';
  applyHighlight();
 });
 root.addEventListener('click',e=>{
  const linked=e.target.closest('button[data-studio-focus]');
  if(linked){selectedObject=selectedObject===linked.dataset.studioFocus?'':linked.dataset.studioFocus;applyHighlight();}
  const action=e.target.closest('[data-f-action]');
  if(!action)return;
  const key=action.dataset.fAction,val=action.dataset.fValue,i=Number(val);
  switch(key){
  case 'mobile-nav':{const rail=action.closest('.f-rail');const open=rail.toggleAttribute('data-mobile-open');action.setAttribute('aria-expanded',String(open));break;}
  case 'guided-step':guidedStep=i;s.step=0;selectedObject='';hoveredObject='';playing=false;cancelAnimationFrame(frame);mobilePanel='plot';render();break;
  case 'guided-workbench':go(labRoute());break;
  case 'guided-reset':setMatrix(s,'primary');exactTokens={};tau=0;guidedStep=0;render();break;
  case 'studio-panel':mobilePanel=val;setMobilePanel();break;
  case 'square-swap':[s.square[0],s.square[1]]=[s.square[1],s.square[0]];s.squarePreset='custom';renderMath({refreshControls:true});break;
  case 'square-from-map':{
   const a=s.transposed?transpose(s.A):s.A,n=a.length;
   if(n<2||n>5||a[0].length!==n)return alert('Use a square transformation matrix between 2 × 2 and 5 × 5.');
   s.square=copyOf(a);
   s.squareProbe=(s.transposed?s.transInput:s.x).slice();s.squareRhs=(s.transposed?s.transTarget:s.b).slice();s.squarePreset='custom';
   renderMath({refreshControls:true});break;
  }
  case 'square-use-map':case 'square-use-svd':{
   const n=s.square.length;resizeA(s,n,n);
   s.A=copyOf(s.square);s.x=s.squareProbe.slice();s.b=s.squareRhs.slice();s.transposed=false;s.nonlinear='linear';s.svdRank=n;exactTokens={};
   go(key==='square-use-svd'?'svd':'transform');break;
  }
  case 'fit-step':fitStep=i;selectedObject='';hoveredObject='';render();break;
  case 'fit-direction':s.fitDirection=i;renderMath();break;
  case 'fit-unreachable':makeUnreachable();break;
  case 'legacy':leave();break;
  case 'theme':{
   const next=document.body.dataset.theme==='dark'?'light':'dark';
   document.body.dataset.theme=next;
   store('theme',next);render();break;
  }
  case 'add-vector':{
   const next=identity(s.dim).find(v=>coordinates(s[val],v).status==='inconsistent')??zero(s.dim);
   s[val].push(next);
   if(val==='U'){s.coeff.push(1);s.spanPreset='custom';}
   renderMath({refreshControls:true});break;
  }
  case 'remove-vector':{
   const [k,index]=val.split(':');s[k].splice(Number(index),1);
   if(k==='U'){s.coeff.splice(Number(index),1);s.spanPreset='custom';}
   renderMath({refreshControls:true});break;
  }
  case 'dimension-demo':
   setSpan(s,'redundant');s.U.push([0,0,1]);s.coeff.push(1);s.spanPreset='custom';s.dimensionBuild=true;seek(0);renderMath({refreshControls:true});break;
  case 'replace-with-basis':s.U=basisOf(s.U,s.dim);s.coeff=s.U.map(()=>1);s.spanPreset='custom';renderMath({refreshControls:true});break;
  case 'solve-target':{
   const info=coordinates(s.U,s.target);
   if(!info.particular)return alert('The target lies outside the span.');
   if(s.spanPreset==='restricted')return alert('Switch to unrestricted coefficients to use this particular solution.');
   s.coeff=info.particular;anim=1;renderMath({refreshControls:true});break;
  }
  case 'candidate-sample':{
   if(['homogeneous','shifted','constraints'].includes(s.candidate)){
    const b=s.candidate==='homogeneous'?zero(s.C.length):s.d, info=reduce(s.C,b,false);
    if(!info.particular)return alert('The equations are inconsistent. There are no points inside.');
    s.U=[add(info.particular,info.kernel[0]??zero(s.dim)),add(info.particular,info.kernel[1]??zero(s.dim))];s.coeff=[1,1];
   } else setCandidate(s,s.candidate);
   renderMath({refreshControls:true});break;
  }
  case 'homogeneous':s[s.transposed?'transTarget':'b'].fill(0);s.step=0;renderMath({refreshControls:true});break;
  case 'send-vectors':
   if(matrixRoutes.includes(active)){
    const vectors=transpose(s.transposed?transpose(s.A):s.A);
    resizeAmbient(s,vectors[0].length);s.U=vectors;s.coeff=vectors.map(()=>1);s.spanPreset='custom';go('span');
   } else {
    if(!s.U.length)return alert('Add a generator before building a matrix.');
    resizeA(s,s.dim,s.U.length);s.A=columnMatrix(s.U,s.dim);s.b=s.target.slice();s.x=s.coeff.slice();s.transposed=false;go('matrices');
   }
   break;
  case 'send-change':{
   const n=s.dim;
   if(n!==2&&n!==3)return alert('Change of Basis accepts two or three dimensions.');
   const d=basisOf(s.U,n);
   if(d.length!==n)return alert('Choose generators that span the ambient space before sending a basis.');
   active=null;document.body.dataset.theme=legacyTheme??'light';root.hidden=true;prior.hidden=false;delete document.body.dataset.foundationActive;anchor?.removeAttribute('aria-current');
   meetBasis({B:identity(n),D:columnMatrix(d,n),v:s.target.slice()});break;
  }
  case 'mark-studied':getProgress(active).studied=true;store('progress',progress);alert('Marked studied. Mastery comes from graded practice.');break;
  case 'camera':cameras=[];draw();break;
  case 'top':cameras.forEach(c=>{c.yaw=0;c.pitch=0;});draw();break;
  case 'front':cameras.forEach(c=>{c.yaw=0;c.pitch=Math.PI/2;});draw();break;
  case 'zoom-in':case 'zoom-out':cameras.forEach(c=>{c.zoom=Math.max(.12,Math.min(10,c.zoom*(key==='zoom-in'?1.2:1/1.2)));});draw();break;
  case 'projection':cameras.forEach(c=>c.perspective=!c.perspective);draw();break;
  case 'figure-full':{
   const figure=$('foundation-scenes');
   if(document.fullscreenElement)document.exitFullscreen();
   else figure.requestFullscreen?.().catch(()=>alert('This browser window cannot open full screen.'));
   break;
  }
  case 'play':play();break;
  case 'restart':seek(0);break;
  case 'previous':case 'next':{
   const difference=key==='next'?1:-1;
   if(eliminationActive())seek((s.step+difference)/Math.max(1,sceneData.steps.length-1));
   else seek(anim+difference*.25);
   break;
  }
  case 'manual-undo':manual.index--;manualOutput();break;
  case 'manual-redo':manual.index++;manualOutput();break;
  case 'manual-reset':manual.key='';manualOutput();break;
  case 'show-ref':seek(sceneData.steps.findIndex(step=>step.stage==='REF')/(sceneData.steps.length-1));break;
  case 'show-rref':seek(1);break;
  case 'start-challenge':challenge=i;challengeResult='';go(challenges[i].route);break;
  case 'check-challenge':{
   const ok=challenges[challenge].check(s);
   challengeResult=ok?'Valid construction.':'The current values do not yet satisfy the stated conditions.';
   $('foundation-challenge-result').textContent=challengeResult;if(ok){record(active,true);challenge=null;}break;
  }
  case 'mock':mock=!mock;quizGenerated=null;beginSession();render();break;
  case 'generate':quizGenerated=dimensionQuestion(Math.random()<.5?'left':'nullity');beginSession();render();break;
  case 'practice-retry':{const task=quizList()[quizIndex].dimensionTask;quizGenerated=dimensionQuestion(task?.kind,task);beginSession();render();break;}
  case 'finish':
   if(finished)break;
   if(!startTime)startTime=Date.now();
   if(mock)for(const [index,response] of Object.entries(quizAnswers))record(quizList()[Number(index)].route,response.correct);
   finished=true;render();break;
  case 'quiz-back':case 'quiz-next':case 'quiz-jump':
   quizIndex=Math.max(0,Math.min(quizList().length-1,key==='quiz-jump'?i:quizIndex+(key==='quiz-next'?1:-1)));
   quizHint=false;render();break;
  case 'quiz-review':review[quizIndex]=!review[quizIndex];render();break;
  case 'quiz-hint':quizHint=true;render();break;
  case 'quiz-visual':revealExperiment(quizList()[i]);break;
  case 'theorem':theoremAnswer=val==='true';record(theorems[theoremIndex].route,theoremAnswer===theorems[theoremIndex].truth);render();break;
  case 'theorem-next':theoremIndex=(theoremIndex+1)%theorems.length;theoremAnswer=null;render();break;
  case 'theorem-visual':revealExperiment(theorems[theoremIndex]);break;
  case 'save-current':
   if(!$('foundation-save-form'))action.insertAdjacentHTML('afterend','<form id="foundation-save-form"><label>Name <input name="name" required maxlength="60"></label><button>Save</button></form>');
   $('foundation-save-form').elements.name.focus();break;
  case 'load-saved':try{s=readSavedState(saved[i].state);restoreExact(saved[i]);go(saved[i].route);}catch(error){alert(error.message);}break;
  case 'duplicate-saved':recordSave({...copyOf(saved[i]),name:saved[i].name+' copy'});render();break;
  case 'export-saved':exportState(saved[i]);break;
  case 'export-state':exportState(experimentRecord('Linear Algebra Experiment',routeHistory.find(id=>byId[id])));break;
  case 'import-state':$('foundation-import')?.click();break;
  case 'share':{
   const route=routeHistory.find(id=>byId[id])??'matrices',url=new URL(location.href);
   url.hash=href(route).slice(1)+'?state='+encodeURIComponent(JSON.stringify(s));copy(url.href);break;
  }
  case 'notes-export':{
   const chosen=[...root.querySelectorAll('[data-f-note]:checked')].map(el=>byId[el.dataset.fNote]);
   download('Linear algebra revision.md','# GATE DA linear algebra revision\n\n'+chosen.map(c=>'## '+c.title+'\n\n'+[c.definition,c.formula,c.geometry,c.trap,c.example].join('\n\n')).join('\n\n'),'text/markdown;charset=utf-8');break;
  }
  case 'print-notes':
   root.querySelectorAll('[data-f-note]').forEach(el=>el.closest('.f-node,tr')?.classList.toggle('f-print-hide',!el.checked));window.print();break;
  }
 });

 function eventPoint(event,svg){
  const rect=svg.getBoundingClientRect(),box=svg.viewBox.baseVal;
  return [(event.clientX-rect.left)*box.width/rect.width,(event.clientY-rect.top)*box.height/rect.height];
 }
 root.addEventListener('pointerdown',e=>{
  const svg=e.target.closest('[data-f-scene]'),projection=svg?.foundationProjection;
  if(!projection||e.button!==0)return;
  let edit=e.target.closest('[data-foundation-drag]');
  if(e.altKey) edit=document.elementsFromPoint(e.clientX,e.clientY).find(el=>el.dataset?.foundationDrag&&!el.dataset.foundationDrag.startsWith('u:')&&el.ownerSVGElement===svg)??edit;
  const i=Number(svg.dataset.fScene);
  drag={svg,projection,handle:edit?.dataset.foundationDrag,start:edit?JSON.parse(edit.dataset.world):null,i,x:e.clientX,y:e.clientY,
   initial:{...cameras[i]},shift:e.shiftKey,pointer:e.pointerId};
  svg.setPointerCapture(e.pointerId);
 });
 function moveDrag(e){
  if(!drag||e.pointerId!==drag.pointer)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)<2)return;
  const {svg,projection,handle,start,i,initial}=drag;
  if(handle){
   const v=projection.inputPoint(eventPoint(e,svg),start).map(x=>Math.max(-1e6,Math.min(1e6,Math.round(x*20)/20)));
   setDrag(handle,v);drag.changed=true;anim=1;playing=false;renderMath();
  } else {
   const c=cameras[i];
   if(projection.is3&&!drag.shift){c.yaw=initial.yaw+dx*.01;c.pitch=Math.max(-1.57,Math.min(1.57,initial.pitch+dy*.01));}
   else{c.x=initial.x+dx;c.y=initial.y+dy;}
   draw();
  }
 }
 root.addEventListener('pointermove',e=>{
  if(!drag)return;lastDrag=e;
  if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;moveDrag(lastDrag);});
 });
 function finishDrag(e){
  if(!drag||e.pointerId!==drag.pointer)return;
  cancelAnimationFrame(dragFrame);dragFrame=0;
  if(e.type!=='pointercancel')moveDrag(e);
  if(drag.changed)renderMath({refreshControls:true});
  drag=null;
 }
 root.addEventListener('pointerup',finishDrag);
 root.addEventListener('pointercancel',finishDrag);
 root.addEventListener('wheel',e=>{
  const svg=e.target.closest('[data-f-scene]');
  if(!svg?.foundationProjection||!e.ctrlKey)return;
  e.preventDefault();const camera=cameras[Number(svg.dataset.fScene)];
  camera.zoom=Math.max(.12,Math.min(10,camera.zoom*Math.exp(-e.deltaY*.002)));draw();
 },{passive:false});
 root.addEventListener('keydown',e=>{
  if(e.target.dataset.fEdit&&e.key==='Enter'){e.target.blur();return;}
  const svg=e.target.closest('[data-f-scene]');
  if(!svg?.foundationProjection)return;
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!delta)return;
  e.preventDefault();const c=cameras[Number(svg.dataset.fScene)];
  if(svg.foundationProjection.is3&&!e.shiftKey){c.yaw+=delta[0]*.12;c.pitch=Math.min(1.57,Math.max(-1.57,c.pitch+delta[1]*.12));}
  else{c.x+=delta[0]*12;c.y+=delta[1]*12;}
  draw();
 });
 document.addEventListener('fullscreenchange',()=>requestAnimationFrame(draw));
 window.addEventListener('resize',()=>requestAnimationFrame(draw));
 window.addEventListener('hashchange',navigate);
 if(load('preferences',{}).labelSize)root.style.setProperty('--f-graph-size',load('preferences',{}).labelSize+'px');
 navigate();
 return navigate;
}

