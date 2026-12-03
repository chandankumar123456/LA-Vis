import {mountFoundations} from './foundations.js';
import {identity,transpose,apply,solve,inverse,multiply,analyze,add,sub,scale,norm} from './math.js';
import {examples,questions,randomized} from './content.js';
import {plot} from './plot.js';
import {esc,mathFormat,pair,readout,matrixPage,learnPage,detail} from './views.js';
const $=id=>document.getElementById(id);
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('basis-lab-'+key))??fallback;}catch{return fallback;}};
const put=(key,value)=>{try{localStorage.setItem('basis-lab-'+key,JSON.stringify(value));}catch{/* Storage can be disabled. */}};
const flags={standard:'Reference grid',alternate:'Basis D grid',axes:'Axes',axisLabels:'Axis labels',ticks:'Tick labels',labels:'Vector labels',coordinates:'Coordinate values',components:'Component vectors',steps:'Integer steps',parallelogram:'Parallelogram decomposition',unit:'Unit cell and determinant area',angle:'Basis angle',projections:'Projection lines',trail:'Animation trails',paper:'Lighter graph background',basisB:'B basis vectors',basisD:'D basis vectors',vector:'World vector'};
const baseSettings={...Object.fromEntries(Object.keys(flags).map(k=>[k,!['steps','parallelogram','unit','angle','projections','paper'].includes(k)])),explode:false,opacity:.25,density:11,thickness:2.6,precision:4,fractions:false,theme:'light',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
const ranges={opacity:[.05,.85,.01],density:[4,22,1],thickness:[1.5,5,.1],precision:[0,8,1]};
function settings(saved={}) {
 const result={...baseSettings};
 for(const [key,value] of Object.entries(result)) {
  if(typeof value==='boolean'&&typeof saved[key]==='boolean') result[key]=saved[key];
  if(ranges[key]&&Number.isFinite(saved[key])) result[key]=Math.min(ranges[key][1],Math.max(ranges[key][0],key==='precision'?Math.round(saved[key]):saved[key]));
 }
 if(['light','dark','contrast'].includes(saved.theme)) result.theme=saved.theme;
 return result;
}
const newCamera=()=>({x:0,y:0,cx:6.7,cy:3.7,zoom:1,yaw:-.48,pitch:.52,perspective:true});
const S={B:identity(2),D:[[2,5],[1,3]],v:[8,3],settings:settings(get('settings',{})),camera:newCamera(),experiment:0,page:'visualizer',mode:'combined',interaction:'fixed',held:null,progress:8,playing:false,started:false,speed:1,loop:false,read:'overview',method:'inverse',row:0,lesson:null,inspect:null,third:false,mapInverse:false};
const steps=['Read the reference axes.','Follow the B decomposition from the origin.','Introduce the first D basis vector.','Introduce the remaining D directions.','Reveal the oblique grid.','Follow the first signed D coefficient.','Trace the remaining signed D components.','Compare both coordinate labels.','Verify the reconstruction.'];
let M,frame,plotKey='',toastId,drag,level='All levels',exercise,hint=0,feedback=null;
let score=get('score',{attempted:0,correct:0,topics:{}});
const selected=(a,b)=>a===b?' selected':'';
const check=(key,label)=>'<label><input type="checkbox" data-setting="'+key+'" '+(S.settings[key]?'checked':'')+'>'+label+'</label>';
function calculate() {
 const {B,D,v,settings,camera}=S, bStats=analyze(B,v),stats=analyze(D,v),invD=inverse(D),invB=inverse(B);
 M={B,D,v,settings,camera,bStats,stats,cb:bStats.solution,cd:stats.solution,invD,invB,dFromB:invD&&multiply(invD,B),bFromD:invB&&multiply(invB,D),format:x=>mathFormat(x,settings.precision,settings.fractions)};
}
function toast(message) {
 $('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastId);
 toastId=setTimeout(()=>$('toast').hidden=true,3200);
}
function field(group,index,value,name) {
 return '<label class="field"><span>'+name+'</span><input id="'+group+'-'+index+'" inputmode="decimal" autocomplete="off" data-edit="'+group+'" data-index="'+index+'" aria-label="'+name+'" value="'+value+'"></label>';
}
function controls() {
 const {v,B,D,mode,interaction}=S,n=v.length;
 const bases=(a,k)=>transpose(a).map((col,i)=>'<div class="field-row"><strong class="'+(k==='D'?'d'+(i+1):'')+'">'+k.toLowerCase()+'<sub>'+(i+1)+'</sub></strong><div class="label-grid">'+col.map((x,j)=>field(k,j*n+i,x,k.toLowerCase()+(i+1)+' '+['x','y','z'][j])).join('')+'</div></div>').join('');
 const coeff=(c,key)=>'<div class="label-grid">'+v.map((_,i)=>field(key,i,c?Number(c[i].toPrecision(13)):'',key+' '+(i+1))).join('')+'</div>';
 const open=$('control-collapse')?.open??true, more=$('matrix-b')?.open??false;
 $('controls').innerHTML='<details id="control-collapse" '+(open?'open':'')+'><summary>Workspace controls</summary>'+
 '<div class="block"><h3>Dimension <span class="tag">ℝ'+(n===2?'²':'³')+'</span></h3><div class="btnrow"><button data-dim="2" aria-pressed="'+(n===2)+'">2D</button><button data-dim="3" aria-pressed="'+(n===3)+'">3D</button></div></div>'+
 '<div class="block"><h3 class="vector-text">Geometric vector v</h3><div class="label-grid">'+v.map((x,i)=>field('v',i,x,'v '+['x','y','z'][i])).join('')+'</div><label class="helper" for="v-slider">Adjust x component</label><input id="v-slider" class="stretch" type="range" min="-25" max="25" step=".1" value="'+v[0]+'"></div>'+
 '<div class="block"><h3>Alternate basis D <button class="small-button" data-identity="D">Use identity</button></h3>'+bases(D,'D')+'</div>'+
 '<div class="block"><details id="matrix-b" '+(more?'open':'')+'><summary>Basis B and coefficients</summary>'+bases(B,'B')+'<button class="small-button" data-identity="B">Use B identity</button><p class="helper">B coefficients</p>'+coeff(M.cb,'cB')+'<p class="helper">D coefficients</p>'+coeff(M.cd,'cD')+'</details></div>'+
 '<div class="block"><h3><label for="interaction">Interaction mode</label></h3><select class="stretch" id="interaction">'+Object.entries({fixed:'Fixed vector',coordinates:'Fixed D coordinates',free:'Free vector'}).map(([id,label])=>'<option value="'+id+'"'+selected(id,interaction)+'>'+label+'</option>').join('')+'</select><p class="helper">'+({fixed:'Drag the D basis arrow tips. The blue vector stays fixed.',coordinates:'Keep D coefficients fixed as the basis changes.',free:'Drag the blue arrow. Both bases stay fixed.'})[interaction]+'</p></div>'+
 '<div class="block"><h3>Plot layers</h3><div class="checks">'+['standard','alternate','components','steps','unit'].map(k=>check(k,flags[k])).join('')+(mode==='compare'?'<label><input id="third" type="checkbox" '+(S.third?'checked':'')+'>Coefficient-space panel</label>':'')+'</div></div></details>';
 $('experiment').value=String(S.experiment);
}
function resetCamera(fit=false) {
 S.camera=newCamera();M.camera=S.camera;
 if(S.mode==='3d') {S.camera.cx=0;S.camera.cy=0;if(fit) {
  const leg=M.cd?norm(scale(transpose(S.D)[0],M.cd[0])):0;
  S.camera.zoom=Math.max(.18,Math.min(1,11/Math.max(1,norm(S.v),Math.min(60,leg))));
 }}
 else if(fit) {
  const leg=M.cd?scale(transpose(S.D)[0],M.cd[0]):S.v;
  S.camera.cx=S.v[0]/2;S.camera.cy=S.v[1]/2;
  S.camera.zoom=Math.min(1.15,15/Math.max(norm(S.v),Math.min(75,norm(leg)),...transpose(S.D).map(norm),9));
 }
}
function loadExample(index,setup=examples[index]) {
 const [,B,D,v]=setup;
 Object.assign(S,{B:structuredClone(B),D:structuredClone(D),v:v.slice(),experiment:index,mode:v.length===3?'3d':'combined',progress:8,started:false,playing:false,inspect:null,lesson:null,row:0});
 S.settings.unit=index===6||v.length===3;
 calculate();resetCamera(index!==0&&index!==5);
 S.held=S.interaction==='coordinates'?M.cd:null;
 update();
}
function edit(group,index,x) {
 const n=S.v.length;
 if(group==='v') {S.v[index]=x;}
 else if(group==='B'||group==='D') {
  S[group][Math.floor(index/n)][index%n]=x;
  if(group==='D'&&S.interaction==='coordinates'&&S.held) S.v=apply(S.D,S.held);
  return;
 } else {
  const c=(group==='cB'?M.cb:M.cd)?.slice();
  if(!c) return toast('Restore an independent basis before editing its coordinates.');
  c[index]=x;S.v=apply(group==='cB'?S.B:S.D,c);
 }
 if(S.interaction==='coordinates') S.held=solve(S.D,S.v);
}
function draw() {
 if($('workspace').hidden)return;
 const {mode,lesson,started,progress}=S;
 const modes=lesson==='mapping'?['mapped']:lesson==='active'?['passive','active']:mode==='compare'?['standard','alternate',...(S.third?['coefficient']:[])]:[mode];
 const names={standard:'B decomposition',alternate:'D decomposition',coefficient:'Coefficient space',active:'Active transformation',passive:'Passive conversion'};
 const key=modes.join(',');
 if(plotKey!==key) {
  plotKey=key;
  $('plots').innerHTML=modes.map(id=>'<div class="plot-frame"><svg class="graph" xmlns="http://www.w3.org/2000/svg" id="graph-'+id+'" tabindex="0" role="img" aria-label="'+(names[id]||'Interactive basis plot')+'"></svg>'+(modes.length>1?'<span>'+names[id]+'</span>':'')+'</div>').join('');
 }
 for(const id of modes) {
  const svg=$('graph-'+id), options={mode:id,progress:started&&!lesson?progress:null,inspected:S.inspect};
  let model=M;
  if(id==='mapped') {
   const fraction=progress/8, I=identity(2), source=S.mapInverse?M.invD:I, target=S.mapInverse?I:S.D;
   if(source) {
    options.mapMatrix=source.map((row,i)=>row.map((x,j)=>x+(target[i][j]-x)*fraction));
    $('inspection').textContent=analyze(options.mapMatrix,[0,0]).rank<2?'The intermediate map collapses a direction. There is no inverse at this frame.':'Inspect the mapped unit square, sample points, circle and polygon.';
   }
   options.mode='standard';
  }
  if(id==='passive'||id==='active') {
   const result=apply(S.D,S.v);
   const low=[Math.min(0,S.v[0],result[0]),Math.min(0,S.v[1],result[1])];
   const high=[Math.max(0,S.v[0],result[0]),Math.max(0,S.v[1],result[1])];
   model={...M,camera:{...S.camera,cx:(low[0]+high[0])/2,cy:(low[1]+high[1])/2,zoom:Math.min(1,22/Math.max(1,high[0]-low[0]),12/Math.max(1,high[1]-low[1]))*S.camera.zoom}};
   if(id==='active'){options.mode='standard';options.vector=add(S.v,scale(sub(result,S.v),progress/8));}
   else {options.mode='combined';model={...model,settings:{...M.settings,opacity:M.settings.opacity*Math.max(.12,progress/8)}};}
  }
  svg.projection=plot(svg,model,options);
 }
 $('zoom-label').textContent=Math.round(S.camera.zoom*100)+'%';
}
function timeline() {
 const index=Math.floor(S.progress);
 $('progress').value=S.progress;
 $('step-count').textContent=S.started?(index+1)+' / 9':'Ready';
 $('step-description').textContent=S.lesson==='active'?'The right arrow moves while the left arrow keeps its endpoint.':
  S.lesson==='mapping'?'Scrub to follow the images of the grid and sample shapes.':
  S.started?(index>=5+S.v.length?(M.cd?'D coordinates '+pair(M.cd,M.format)+' reconstruct '+pair(S.v,M.format)+'.':'A unique decomposition requires independent directions.'):(index===7&&S.v.length===3?'Trace the third signed D component.':steps[index])):'Follow the two paths to the same endpoint.';
 $('play').textContent=S.playing?'❚❚ Pause':'▶ Play lesson';
}
function seek(value) {
 S.playing=false;cancelAnimationFrame(frame);S.started=true;S.progress=Math.max(0,Math.min(8,value));
 timeline();draw();
}
function play() {
 if(S.playing){S.playing=false;cancelAnimationFrame(frame);timeline();return;}
 if(!S.started||S.progress===8) S.progress=0;
 if(S.settings.reduced){seek(Math.floor(S.progress)+1);return;}
 S.playing=true;S.started=true;
 let last=performance.now();
 function tick(now) {
  if(!S.playing)return;
  S.progress=Math.min(8,S.progress+Math.min(75,now-last)*S.speed/1250);
  last=now;
  if(S.progress===8) {if(S.loop)S.progress=0;else S.playing=false;}
  draw();timeline();
  if(S.playing)frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);timeline();
}
function update(keepControls=false,keepPage=false) {
 calculate();document.body.dataset.theme=S.settings.theme;
 document.body.dataset.reducedMotion=String(S.settings.reduced);
 if(!keepControls) controls();
 $('readout').innerHTML=readout(M,S.read,$('readout-collapse')?.open??true);
 $('plot-title').textContent=S.v.length===2?'ℝ²':'ℝ³';
 $('camera-tools').hidden=S.mode!=='3d'||!!S.lesson;
 $('camera-tools').innerHTML='<div class="btnrow"><button data-camera="top">Top</button><button data-camera="front">Front</button><button data-camera="iso">Isometric</button><button id="perspective-toggle">'+(S.camera.perspective?'Perspective':'Orthographic')+'</button>'+(S.v.length===2?check('explode','Exploded grid display'):'')+'</div>';
 for(const b of document.querySelectorAll('[data-mode]')){
  b.classList.toggle('active',b.dataset.mode===S.mode&&!S.lesson);
  b.setAttribute('aria-pressed',String(b.dataset.mode===S.mode&&!S.lesson));
  b.disabled=S.v.length===3&&b.dataset.mode!=='3d';
 }
 if(!keepPage) renderPage();
 timeline();draw();
}

const pages={visualizer:['Change of basis','Move the basis vectors and watch the coordinates update at the same endpoint.'],learn:['Learn change of basis','Explore the behavior of coordinate systems with guided experiments.'],matrix:['Matrix Laboratory','Follow the calculations behind the geometric construction.'],practice:['GATE DA practice','Original linear algebra questions with hints, explanations, and visual review.'],settings:['Settings','Adjust the display, save examples, and export your working.']};
let refreshFoundations=()=>{};
function changePage(page) {
 S.page=page;
 if(location.hash!=='#'+page) history.replaceState(null,'','#'+page);
 renderPage();refreshFoundations();draw();
}
function settingsPage() {
 return '<section class="article"><h2>Plot and accessibility</h2><div class="switches">'+Object.entries(flags).map(([k,label])=>check(k,label)).join('')+check('fractions','Show common fractions')+check('reduced','Reduced motion')+'</div>'+
 '<div class="block btnrow"><label>Theme <select data-setting="theme">'+['light','dark','contrast'].map(t=>'<option'+selected(t,S.settings.theme)+'>'+t+'</option>').join('')+'</select></label>'+
 Object.entries({opacity:'Grid opacity',density:'Grid density',thickness:'Arrow width',precision:'Precision'}).map(([k,title])=>'<label>'+title+' <input type="number" data-setting="'+k+'" min="'+ranges[k][0]+'" max="'+ranges[k][1]+'" step="'+ranges[k][2]+'" value="'+S.settings[k]+'"></label>').join('')+'</div></section>'+
 '<section class="article"><h2>Workspace and exports</h2><div class="btnrow">'+Object.entries({svg:'Export SVG',png:'Export PNG',solution:'Download solution',latex:'Copy LaTeX',matrix:'Copy matrices',coords:'Copy coordinates',json:'Export JSON'}).map(([k,v])=>'<button data-export="'+k+'">'+v+'</button>').join('')+
 '<button id="import-button">Import JSON</button><button id="print">Print study notes</button><input id="import" type="file" accept=".json,application/json" hidden></div><div class="block"><label>Example name <input id="save-name" maxlength="60"></label> <button id="save-example">Save example</button></div><div class="btnrow">'+get('examples',[]).map((item,i)=>'<button data-restore="'+i+'">'+esc(item.name)+'</button>').join('')+'</div></section>';
}
const bank=()=>questions.filter(q=>level==='All levels'||q.level===level);
function practicePage() {
 exercise??=bank()[0];
 const q=exercise;
 const options=q.type==='NAT'?'<label>Numerical answer <input type="text" inputmode="decimal" name="answer" required></label>':
  q.options.map((s,i)=>'<label><input type="'+(q.type==='MSQ'?'checkbox':'radio')+'" name="answer" value="'+i+'">'+esc(s)+'</label>').join('');
 return '<section class="article"><h2>Question bank</h2><p><strong id="score">'+score.correct+' / '+score.attempted+'</strong> correct across all attempts.</p><div class="btnrow"><label>Difficulty <select id="difficulty">'+['All levels','Beginner','Intermediate','Advanced','GATE-level'].map(l=>'<option'+selected(l,level)+'>'+l+'</option>').join('')+'</select></label><button id="next-question">Next question</button><button id="random-question">Generate numerical question</button></div>'+
 '<div class="block"><p class="muted">'+q.type+' · '+q.level+'</p><h3>'+esc(q.title)+'</h3><form id="answer-form" class="question-form">'+options+
 '<div class="btnrow"><button class="primary" '+(feedback?'disabled':'')+'>Submit answer</button><button type="button" id="hint" '+(hint>=q.hints.length?'disabled':'')+'>Show next hint</button></div></form><div id="hint-list">'+q.hints.slice(0,hint).map((h,i)=>'<p class="callout">Hint '+(i+1)+'. '+esc(h)+'</p>').join('')+'</div><div id="feedback" role="status">'+solutionFeedback()+'</div></div>'+detail('Progress by topic','<div id="topic-scores">'+topicScores()+'</div>')+'</section>';
}
function topicScores() {
 return Object.entries(score.topics).map(([topic,s])=>'<p>'+esc(topic)+' '+s.correct+' / '+s.attempted+'</p>').join('')||'<p>Submit a question to start tracking this topic.</p>';
}
function solutionFeedback() {
 return feedback?'<h3>'+(feedback.correct?'Correct':'Review the solution')+'</h3><p>'+esc(exercise.solution)+'</p>'+
  (feedback.correct?'':'<p>Revision topic: '+esc(exercise.topic)+'. Check the assumptions about the basis and reconstruct the vector to verify each equation.</p>')+'<button id="practice-visual">Open the visual explanation</button>':'';
}
function renderPage() {
 const {page,lesson}=S;
 const [title,subtitle]=pages[page];
 $('heading').textContent=lesson&&page==='visualizer'?(lesson==='active'?'Active and passive':'Map a coordinate grid'):title;
 $('subtitle').textContent=subtitle;
 $('workspace').hidden=$('experiment-wrap').hidden=!['visualizer','matrix'].includes(page);
 for(const b of document.querySelectorAll('[data-page]')) {
  b.classList.toggle('active',b.dataset.page===page);
  if(b.dataset.page===page) b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 }
 let html='';
 if(page==='learn')html=learnPage();
 if(page==='matrix')html=matrixPage(M,S.method,S.row);
 if(page==='practice')html=practicePage();
 if(page==='settings')html=settingsPage();
 if(page==='visualizer'&&lesson) html='<section class="article"><h2>'+(lesson==='active'?'Compare the two operations':'Map coefficient space to the world')+'</h2><p>'+
  (lesson==='active'?'For the original example, the passive panel gives new instructions (9, −2) for reaching (8, 3). The active panel multiplies the world vector by Pᴅ and reaches (31, 17).':
   'Forward mapping multiplies the abstract coordinates by Pᴅ. To reverse, apply Pᴅ⁻¹ to the mapped points. The blue arrow tracks the image of (1, 1).')+'</p><div class="btnrow">'+
  (lesson==='mapping'?'<button id="mapping-direction" '+(!M.invD?'disabled':'')+'>'+(S.mapInverse?'Switch to forward mapping':'Switch to inverse mapping')+'</button>':'')+
  '<button id="close-lesson">Return to main plot</button></div></section>';
 if(page==='visualizer'&&!lesson&&S.experiment>0) {
  const [name,,,,setup,observation,question]=examples[S.experiment];
  html='<section class="article"><h2>'+name+'</h2><p>'+setup+'</p><p><strong>Expected observation</strong> '+observation+'</p>'+detail('Check your understanding','<p>'+question+'</p>')+'</section>';
 }
 $('page-content').hidden=!html;$('page-content').innerHTML=html;
 if($('matrix-plot')) plot($('matrix-plot'),{...M,camera:{...S.camera,x:0,y:0,zoom:Math.min(1,12/(norm(M.cd??[0,0])||1))}},{mode:'coefficient',equations:true});
}
function parse(value) {
 const parts=String(value).trim().replace('−','-').split('/');
 if(parts.length>2||parts.some(p=>!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(p.trim())))return null;
 const x=Number(parts[0])/(parts.length===2?Number(parts[1]):1);
 return Number.isFinite(x)&&Math.abs(x)<=1e6?x:null;
}
function data() {return {version:1,B:S.B,D:S.D,v:S.v,settings:S.settings,mode:S.mode,interaction:S.interaction};}
function restore(value) {
 const n=value?.v?.length, valid=x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1e6;
 if(![2,3].includes(n)||!Array.isArray(value.v)||!value.v.every(valid)||![value.B,value.D].every(a=>Array.isArray(a)&&a.length===n&&a.every(row=>Array.isArray(row)&&row.length===n&&row.every(valid)))) throw Error('Use a JSON workspace with matching 2D or 3D matrices and vector.');
 if(value.settings)S.settings=settings(value.settings);
 loadExample(-1,['Imported example',value.B,value.D,value.v]);
 if(value.settings)S.settings=settings(value.settings);
 if(n===2&&['combined','standard','alternate','compare','3d'].includes(value.mode))S.mode=value.mode;
 S.interaction=['fixed','coordinates','free'].includes(value.interaction)?value.interaction:'fixed';
 S.held=S.interaction==='coordinates'?M.cd:null;
 put('settings',S.settings);changePage('visualizer');update();
}
function download(name,value,type) {
 const url=URL.createObjectURL(new Blob([value],{type}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function copy(value) {
 try{await navigator.clipboard.writeText(value);toast('Copied to clipboard.');}
 catch {
  const field=document.createElement('textarea');field.value=value;document.body.append(field);field.select();
  const copied=document.execCommand('copy');field.remove();
  if(copied)toast('Copied to clipboard.');else download('copied-math.txt',value,'text/plain');
 }
}
async function exportFigure(kind) {
 const old=S.page;changePage('visualizer');
 const source=$('plots').querySelector('svg'), clone=source.cloneNode(true);
 const [,,w,h]=source.getAttribute('viewBox').split(' ').map(Number);
 clone.setAttribute('width',w);clone.setAttribute('height',h);clone.setAttribute('font-family','monospace');clone.setAttribute('font-size','11');
 const svg=new XMLSerializer().serializeToString(clone);changePage(old);
 if(kind==='svg')return download('basis-plot.svg',svg,'image/svg+xml');
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{
  const image=new Image();image.src=url;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=w*2;canvas.height=h*2;canvas.getContext('2d').drawImage(image,0,0,w*2,h*2);
  canvas.toBlob(blob=>{if(blob)download('basis-plot.png',blob,'image/png');});
 }catch{toast('PNG conversion was unavailable. SVG export is available.');}
 finally{URL.revokeObjectURL(url);}
}
function exportValue(type) {
 const f=M.format, bs=String.fromCharCode(92), nl=String.fromCharCode(10);
 const coordinates=['[v]B = '+pair(M.cb,f),'World v = '+pair(S.v,f),'[v]D = '+pair(M.cd,f)].join(nl);
 const matrices=['P_B = '+JSON.stringify(S.B),'P_D = '+JSON.stringify(S.D),'P_D^-1 P_B = '+JSON.stringify(M.dFromB)].join(nl);
 const latex=a=>bs+'begin{bmatrix}'+a.map(row=>row.join(' & ')).join(bs+bs)+bs+'end{bmatrix}';
 if(type==='svg'||type==='png')exportFigure(type);
 if(type==='matrix')copy(matrices);
 if(type==='coords')copy(coordinates);
 if(type==='latex')copy('[v]_D=P_D^{-1}P_B[v]_B,'+bs+'quad P_B='+latex(S.B)+','+bs+'quad P_D='+latex(S.D)+(M.cd?','+bs+'quad [v]_D='+latex(M.cd.map(x=>[x])):''));
 if(type==='json')download('basis-workspace.json',JSON.stringify(data(),null,2),'application/json');
 if(type==='solution')download('basis-solution.txt',[matrices,coordinates,'Solve P_D c = v.','Determinant: '+f(M.stats.determinant),'System: '+M.stats.status,M.cd?'Reconstruction: '+pair(apply(S.D,M.cd),f):''].join(nl+nl),'text/plain;charset=utf-8');
}

function openLesson(name) {
 if(S.v.length===3||name==='active')loadExample(0);
 S.lesson=name;S.mapInverse=false;S.progress=8;S.started=false;S.playing=false;
 changePage('visualizer');update();
}
function zoom(k) {S.camera.zoom=Math.max(.13,Math.min(12,S.camera.zoom*k));draw();}
function nextQuestion(q) {exercise=q;hint=0;feedback=null;renderPage();}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const d=b.dataset;
 if(d.page) {if(d.page!=='visualizer')S.lesson=null;changePage(d.page);return;}
 if(d.mode) {
  const previous=S.mode;S.mode=d.mode;S.lesson=null;S.inspect=null;
  if(previous==='3d'||S.mode==='3d')resetCamera(S.mode==='3d');
  $('inspection').textContent=S.mode==='3d'?'Drag to orbit. Shift-drag to pan. Scroll to zoom.':'Drag a vector tip or click to inspect a grid intersection.';
  update();return;
 }
 if(d.dim) {loadExample(d.dim==='3'?10:0);return;}
 if(d.identity) {
  S[d.identity]=identity(S.v.length);
  if(d.identity==='D'&&S.interaction==='coordinates'&&S.held)S.v=apply(S.D,S.held);
  update();return;
 }
 if(d.camera) {
  [S.camera.yaw,S.camera.pitch]={top:[0,0],front:[0,Math.PI/2-.001],iso:[-Math.PI/4,.615]}[d.camera];draw();return;
 }
 if(d.read) {S.read=d.read;update(true);return;}
 if(d.method) {S.method=d.method;S.row=0;renderPage();return;}
 if(d.row) {S.row+=Number(d.row);renderPage();return;}
 if(d.try!==undefined) {
  loadExample(Number(d.try));
  if(d.target==='mapping')return openLesson('mapping');
  S.read=['metric','rank'].includes(d.target)?d.target:'overview';
  if(d.target==='metric')S.settings.angle=true;
  if(d.target==='rank')S.settings.unit=true;
  if(d.target==='compare'){S.mode='compare';S.third=true;}
  changePage(d.target==='matrix'?'matrix':'visualizer');update();return;
 }
 if(d.lesson)return openLesson(d.lesson);
 if(d.export)return exportValue(d.export);
 if(d.restore!==undefined){try{restore(get('examples',[])[Number(d.restore)].data);}catch(error){toast(error.message);}return;}
 switch(b.id) {
 case 'reset': S.settings={...S.settings,standard:true,alternate:true,basisB:true,basisD:true,components:true,coordinates:true,vector:true};Object.assign(S,{interaction:'fixed',read:'overview',method:'inverse',third:false});loadExample(0);changePage('visualizer');break;
 case 'fullscreen': if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>toast('Full screen is unavailable in this window.'));break;
 case 'zoom-in':zoom(1.2);break;
 case 'zoom-out':zoom(1/1.2);break;
 case 'fit':resetCamera(S.mode==='3d'||S.experiment!==0);S.inspect=null;draw();break;
 case 'perspective-toggle':S.camera.perspective=!S.camera.perspective;update(true);break;
 case 'play':play();break;
 case 'restart':seek(0);break;
 case 'prev':seek(Math.ceil(S.progress)-1);break;
 case 'next':seek(Math.floor(S.progress)+1);break;
 case 'close-lesson':S.lesson=null;seek(8);update();break;
 case 'mapping-direction':S.mapInverse=!S.mapInverse;seek(0);update();break;
 case 'next-question':{const list=bank();nextQuestion(list[(list.indexOf(exercise)+1)%list.length]);break;}
 case 'random-question':nextQuestion(randomized(level==='All levels'?'Intermediate':level));break;
 case 'hint':{
  const p=document.createElement('p');p.className='callout';p.textContent='Hint '+(hint+1)+'. '+exercise.hints[hint++];
  $('hint-list').append(p);b.disabled=hint===exercise.hints.length;break;
 }
 case 'practice-visual':loadExample(exercise.setup?-1:exercise.example,exercise.setup??examples[exercise.example]);changePage('visualizer');break;
 case 'import-button':$('import').click();break;
 case 'print':changePage('visualizer');window.print();break;
 case 'save-example':{
  const name=$('save-name').value.trim();
  if(!name)return toast('Enter a name for this example.');
  const entries=get('examples',[]).filter(item=>item.name!==name);
  put('examples',[{name,data:data()},...entries].slice(0,24));renderPage();toast('Example saved.');break;
 }
 }
});
document.addEventListener('change',async e=>{
 const el=e.target;
 if(el.dataset.edit) {
  const x=parse(el.value);
  if(x===null){toast('Enter a finite number or fraction up to one million.');controls();return;}
  edit(el.dataset.edit,Number(el.dataset.index),x);update(true);
  for(const input of document.querySelectorAll('[data-edit]')){
   const i=Number(input.dataset.index), k=input.dataset.edit;
   const value=k==='v'?S.v[i]:k==='B'||k==='D'?S[k][Math.floor(i/S.v.length)][i%S.v.length]:k==='cB'?M.cb?.[i]:M.cd?.[i];
   input.value=value==null?'':Number(value.toPrecision(13));
  }
  $('v-slider').value=S.v[0];
 }
 if(el.dataset.setting){
  const k=el.dataset.setting, value=el.type==='checkbox'?el.checked:el.type==='number'?Number(el.value):el.value;
  S.settings=settings({...S.settings,[k]:value});put('settings',S.settings);update();
 }
 switch(el.id){
 case 'experiment':loadExample(Number(el.value));break;
 case 'interaction':
  if(el.value==='coordinates'&&!M.cd)toast('Restore a valid D basis before locking coordinates.');
  else{S.interaction=el.value;S.held=el.value==='coordinates'?M.cd.slice():null;}
  update();break;
 case 'third':S.third=el.checked;draw();break;
 case 'speed':S.speed=Number(el.value);break;
 case 'loop':S.loop=el.checked;break;
 case 'difficulty':level=el.value;nextQuestion(bank()[0]);break;
 case 'import':try{if(el.files[0])restore(JSON.parse(await el.files[0].text()));}catch(error){toast(error.message);}el.value='';break;
 }
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='answer-form')return;
 e.preventDefault();if(feedback)return;
 const values=new FormData(e.target).getAll('answer'),q=exercise;
 if(!values.length)return toast('Enter an answer first.');
 let correct;
 if(q.type==='NAT'){
  const a=parse(values[0]);if(a===null)return toast('Enter a finite numerical answer.');
  correct=Math.abs(a-q.answer)<=1e-7*Math.max(1,Math.abs(q.answer));
 } else if(q.type==='MSQ')correct=q.answer.join(',')===values.map(Number).sort((a,b)=>a-b).join(',');
 else correct=Number(values[0])===q.answer;
 feedback={correct};score.attempted++;score.correct+=+correct;
 const topic=score.topics[q.topic]??={attempted:0,correct:0};topic.attempted++;topic.correct+=+correct;
 put('score',score);e.target.querySelector('.primary').disabled=true;
 $('feedback').innerHTML=solutionFeedback();$('score').textContent=score.correct+' / '+score.attempted;$('topic-scores').innerHTML=topicScores();
});
document.addEventListener('keydown',e=>{
 const t=e.target;
 if(t.dataset.edit&&e.key==='Enter'){t.blur();return;}
 if(!t.matches?.('.graph'))return;
 if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?1/1.2:1.2);}
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();
 const [dx,dy]={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
 if(S.mode==='3d'&&!e.shiftKey){S.camera.yaw+=dx*.13;S.camera.pitch=Math.max(-1.55,Math.min(1.57,S.camera.pitch+dy*.13));}
 else{S.camera.x+=dx*18;S.camera.y+=dy*18;}
 draw();
});
$('progress').addEventListener('input',e=>seek(Number(e.target.value)));
$('controls').addEventListener('input',e=>{
 if(e.target.id==='v-slider'){edit('v',0,Number(e.target.value));$('v-0').value=S.v[0];update(true,true);}
});
function position(e,svg){
 const r=svg.getBoundingClientRect(),b=svg.viewBox.baseVal;
 return [(e.clientX-r.left)*b.width/r.width,(e.clientY-r.top)*b.height/r.height];
}
$('plots').addEventListener('pointerdown',e=>{
 const svg=e.target.closest('.graph');
 if(!svg||e.button!==0||!svg.projection)return;
 const h=e.target.closest('[data-drag]')?.dataset.drag;
 const allowed=S.interaction==='free'?h==='v':h?.startsWith('d');
 drag={svg,handle:allowed&&!S.lesson?h:null,x:e.clientX,y:e.clientY,shift:e.shiftKey,pointer:e.pointerId,origin:{...S.camera},inspect:e.target.closest('[data-inspect]')?.dataset.inspect,moved:false};
 svg.setPointerCapture(e.pointerId);
});
let dragFrame=0,lastMove;
function move(e) {
 if(!drag||drag.pointer!==e.pointerId)return;
 const {svg,origin,handle}=drag, dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)<3&&!drag.moved)return;
 drag.moved=true;
 if(handle){
  const values=svg.projection.world(...position(e,svg)).map(x=>Math.max(-1e6,Math.min(1e6,Math.round(x*20)/20)));
  if(handle==='v')S.v=values;
  else values.forEach((x,i)=>edit('D',i*2+Number(handle[1]),x));
  calculate();
  for(const k of ['v','D'])for(const input of document.querySelectorAll('[data-edit="'+k+'"]')){
   const i=Number(input.dataset.index);input.value=k==='v'?S.v[i]:S.D[Math.floor(i/2)][i%2];
  }
  $('readout').innerHTML=readout(M,S.read,$('readout-collapse')?.open??true);
 } else if(S.mode==='3d'&&!drag.shift&&!S.lesson){
  S.camera.yaw=origin.yaw+dx*.008;S.camera.pitch=Math.max(-1.55,Math.min(1.57,origin.pitch+dy*.008));
 } else {S.camera.x=origin.x+dx;S.camera.y=origin.y+dy;}
 draw();
}
$('plots').addEventListener('pointermove',e=>{
 if(!drag)return;lastMove=e;
 if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;move(lastMove);});
});
function end(e){
 if(!drag)return;
 cancelAnimationFrame(dragFrame);dragFrame=0;
 if(e.type!=='pointercancel')move(e);
 const {svg,moved,handle,inspect}=drag;drag=null;
 if(moved){if(handle)update();return;}
 if(inspect){$('inspection').textContent='Point '+inspect;return;}
 if(S.mode==='3d'||S.lesson)return;
 const world=svg.projection.world(...position(e,svg));
 let p=world.map(Math.round);
 if(svg.id==='graph-coefficient')p=apply(S.D,p);
 if(svg.id==='graph-alternate'){
  const c=solve(S.D,world);if(c)p=apply(S.D,c.map(Math.round));
 }
 S.inspect=svg.id==='graph-coefficient'?null:p;
 $('inspection').textContent='World '+pair(p,M.format)+' · B '+pair(solve(S.B,p),M.format)+' · D '+pair(solve(S.D,p),M.format);
 draw();
}
$('plots').addEventListener('pointerup',end);
$('plots').addEventListener('pointercancel',end);
$('plots').addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001));},{passive:false});
new ResizeObserver(draw).observe($('plots'));
window.addEventListener('resize',()=>{if(S.page==='matrix')renderPage();});
window.addEventListener('hashchange',()=>{const name=location.hash.slice(1);if(Object.hasOwn(pages,name))changePage(name);});
$('experiment').innerHTML='<option value="-1" hidden>Custom example</option>'+examples.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('');
const initial=location.hash.slice(1);
if(Object.hasOwn(pages,initial))S.page=initial;
update();

refreshFoundations=mountFoundations({
 openLegacy:changePage,
 meetBasis:({B,D,v})=>{
  loadExample(-1,['Transferred basis',B,D,v]);
  changePage('visualizer');
 },
 legacyScore:()=>score
});
