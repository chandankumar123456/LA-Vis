import {cameraProjection} from './plot.js';
import {add,sub,scale,norm,apply} from './math.js';
import {basisOf,orthogonalize,zero} from './foundation-math.js';
import {esc,mathFormat} from './views.js';

export const shades={blue:'#6bbcff',green:'#61dfac',orange:'#ffb27c',purple:'#c4a7ff',white:'#d2def1',muted:'#8ca2c0',red:'#ff9595'};
export const generators=[shades.green,shades.orange,shades.purple,shades.blue,shades.white];
export const initialCamera=()=>({x:0,y:0,cx:0,cy:0,yaw:-.5,pitch:.64,zoom:1,perspective:false});
const n=x=>Number.isFinite(x)?Math.max(-1e6,Math.min(1e6,x)).toFixed(2):0;
const pointString=p=>p.map(n).join(',');
const stroke=(p,q,color,w=1,attr='')=>'<line x1="'+n(p[0])+'" y1="'+n(p[1])+'" x2="'+n(q[0])+'" y2="'+n(q[1])+'" stroke="'+color+'" stroke-width="'+w+'" '+attr+'/>';
const label=(p,s,color=shades.white,attr='')=>'<text x="'+n(p[0])+'" y="'+n(p[1])+'" fill="'+color+'" '+attr+'>'+esc(s)+'</text>';
const dot=(p,r,color,attr='',hint='')=>'<circle cx="'+n(p[0])+'" cy="'+n(p[1])+'" r="'+r+'" fill="'+color+'" '+attr+'>'+(hint?'<title>'+esc(hint)+'</title>':'')+'</circle>';
const poly=(p,color,attr='')=>'<polygon points="'+p.map(pointString).join(' ')+'" fill="'+color+'" '+attr+'/>';
function arrow(p,q,color,attr='') {
 const d=sub(q,p),len=norm(d);
 if(len<2)return dot(q,3.5,color,attr);
 const u=scale(d,1/len),short=scale(u,Math.min(10,len*.36));
 const side=scale([-u[1],u[0]],Math.min(4.5,len*.2));
 const end=sub(q,short);
 return stroke(p,end,color,2.4,attr)+poly([q,add(end,side),sub(end,side)],color);
}
const unitAxis=(dim,i)=>zero(dim).map((_,j)=>+(j===i));
const linkStart=item=>item.mark?'<g data-studio-object="'+esc(item.mark)+'"'+(item.optional?' class="studio-optional"':'')+'>':'';
const linkEnd=item=>item.mark?'</g>':'';
const pad=(v,n)=>Array.from({length:n},(_,i)=>v[i]??0);
const blueBackground='#111e30';
export const vector=(value,label,color=shades.blue,edit='',from)=>({value,label,color,edit,from});
export const space=(basis,label,color=shades.blue,offset)=>({basis,label,color,offset});

function componentView(width,height,scene,display) {
 const all=[...scene.vectors,...scene.spaces.flatMap(item=>item.basis.map((v,i)=>vector(v,item.label+' '+(i+1),item.color)))].slice(0,12);
 const left=44,right=width-28, top=44, bottom=height-38, chart=bottom-top;
 const amplitude=Math.max(1,...all.flatMap(item=>item.value.map(Math.abs)));
 const safe=Math.min(1e18,amplitude);
 const out=[label([13,21],display==='parallel'?'Parallel coordinates · one vertical ruler per component':'Component bars · one group per component',shades.white,'class="f-graph-title"')];
 const xCoord=i=>left+(right-left)*i/Math.max(scene.dim-1,1);
 for(let i=0;i<scene.dim;i++) {
  out.push(stroke([xCoord(i),top],[xCoord(i),bottom],shades.muted,1,'opacity=".45"'),
   label([xCoord(i)-5,bottom+16],'x'+(i+1),shades.white,'class="f-tick"'));
 }
 const mid=(top+bottom)/2;
 out.push(stroke([left-10,mid],[right+10,mid],shades.muted,1,'stroke-dasharray="3 4" opacity=".8"'),
  label([5,top],mathFormat(safe,2),shades.muted,'class="f-tick"'),label([5,bottom],mathFormat(-safe,2),shades.muted,'class="f-tick"'));
 all.forEach((item,j)=>{
  const {value,color,label:title}=item;
  out.push(linkStart(item));
  const points=value.map((x,i)=>[xCoord(i),mid-((Math.max(-safe,Math.min(safe,x)))/safe)*chart*.48]);
  if(display==='parallel')out.push('<polyline points="'+points.map(pointString).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2"><title>'+esc(title)+'</title></polyline>');
  else points.forEach(([x,y])=>out.push(stroke([x+(j-(all.length-1)/2)*4,mid],[x+(j-(all.length-1)/2)*4,y],color,3,'opacity=".9"')));
  out.push(linkEnd(item));

 });
 return out.join('');
}

function drawSpace({basis,label:title,color,offset},ctx,parts) {
 const {dim,project,clip,windowSize,shown}=ctx;
 const anchor=pad(offset??zero(dim),dim);
 const localBasis=orthogonalize(basisOf(basis.map(shown),ctx.shownDim)).basis;
 const localOffset=shown(anchor);
 const p=x=>project(x);
 const center=p(localOffset);
 const alpha='stroke="'+color+'" stroke-width="1" stroke-opacity=".45"';
 if(!localBasis.length){parts.push(dot(center,5.5,'none',alpha+' stroke-width="2"',title));return;}
 if(localBasis.length===1){
  const u=scale(localBasis[0],clip*1.55);
  parts.push(stroke(p(sub(localOffset,u)),p(add(localOffset,u)),color,2,'opacity=".65" stroke-dasharray="7 5"'));
  return;
 }
 const axes=localBasis.map(v=>scale(v,clip*(windowSize??.75)));
 const corner=signs=>p(signs.reduce((a,sign,i)=>add(a,scale(axes[i],sign)),localOffset));
 if(axes.length===2) {
  parts.push(poly([[-1,-1],[1,-1],[1,1],[-1,1]].map(corner),color,alpha+' fill-opacity=".13"'));
  for(let i=-3;i<=3;i++) {
   const t=i/4;
   for(const axis of [0,1]) {
    const a=axis?[t,-1]:[-1,t],b=axis?[t,1]:[1,t];
    parts.push(stroke(corner(a),corner(b),color,1,'opacity=".22"'));
   }
  }
 } else {
  for(const k of [0,1,2])for(const sign of [-1,1]){
   const face=[[-1,-1],[1,-1],[1,1],[-1,1]].map(pair=>{const a=pair.slice();a.splice(k,0,sign);return corner(a);});
   parts.push(poly(face,color,alpha+' fill-opacity=".05"'));
  }
 }
}

export function renderScene(svg,scene,camera,options={}) {
 const width=Math.max(240,svg.clientWidth||620),height=Math.max(210,svg.clientHeight||385);
 svg.setAttribute('viewBox','0 0 '+width+' '+height);
 const title='<title>'+esc(scene.title)+'</title>';
 const description='<desc>'+esc(scene.caption??'Interactive coordinate visualization')+'</desc>';
 const bg='<rect width="100%" height="100%" fill="'+blueBackground+'"/>';
 if(scene.dim>3&&options.display!=='slice') {
  svg.innerHTML=title+description+bg+componentView(width,height,scene,options.display);
  svg.foundationProjection=null;
  return;
 }
 const is3=scene.dim===3,dim=scene.dim, shownDim=is3?3:2;
 const axes=dim>3?(options.axes??[0,1]).map((a,i)=>Math.min(dim-1,a??i)):null;
 if(axes&&axes[0]===axes[1])axes[1]=(axes[0]+1)%dim;
 const shown=axes?v=>axes.map(i=>v[i]):v=>pad(v,shownDim);
 const payload=scene.vectors.flatMap(v=>[...v.value,...(v.from??[])]).concat(scene.points?.flatMap(p=>p.value)??[]);
 const extent=Math.min(1e12,Math.max(3,scene.extent??0,...payload.map(Math.abs)));
 const fit=scene.fitRadius?Math.min(14,8.2/scene.fitRadius):Math.min(1.25,9/(extent+1));
 const view={...camera,zoom:camera.zoom*fit};
 const projection=cameraProjection(view,width,height,is3);
 const {project}=projection;
 const toScreen=v=>project(shown(v));
 const range=Math.min(1e12,Math.max(5,Math.ceil(Math.max(width,height)/projection.unit/2)+3));
 const step=10**Math.floor(Math.log10(range/7));
 const tickStep=Math.max(1,step*(range/step>28?5:range/step>13?2:1));
 const parts=[title,description,bg];
 const ctx={dim,project,shown,shownDim,clip:range,windowSize:scene.windowSize};
 for(const fill of scene.fills??[])parts.push(poly(fill.points.map(toScreen),fill.color,'fill-opacity=".19"'));
 for(const item of scene.spaces)drawSpace(item,ctx,parts);
 if(is3&&scene.cell?.length===3) {
  const corners=Array.from({length:8},(_,mask)=>scene.cell.reduce((tail,col,i)=>mask&(1<<i)?add(tail,col):tail,[0,0,0]));
  for(let i=0;i<8;i++)for(let j=0;j<3;j++)if(!(i&(1<<j)))parts.push(stroke(toScreen(corners[i]),toScreen(corners[i|(1<<j)]),shades.purple,1.4,'opacity=".8"'));
 }
 const gridLimit=Math.ceil(range/tickStep)*tickStep;
 const axisColor='#7188aa';
 if(scene.dim!==1)for(let i=-gridLimit;i<=gridLimit;i+=tickStep) {
  if(i===0)continue;
  parts.push(stroke(project([-gridLimit,i,0]),project([gridLimit,i,0]),axisColor,.7,'opacity=".24"'),
   stroke(project([i,-gridLimit,0]),project([i,gridLimit,0]),axisColor,.7,'opacity=".24"'));
  if(!is3&&i/tickStep%2===0){
   parts.push(label(add(project([i,0]),[3,13]),mathFormat(i,1),shades.muted,'class="f-tick"'),
    label(add(project([0,i]),[4,-4]),mathFormat(i,1),shades.muted,'class="f-tick"'));
  }
 }
 for(let i=0;i<(scene.dim===1?1:shownDim);i++) {
  const axis=unitAxis(shownDim,i);
  const distance=(i===0?width*.43:height*.4)/projection.unit;
  parts.push(stroke(project(scale(axis,-range*1.1)),project(scale(axis,range*1.1)),axisColor,1.1),
   label(add(project(scale(axis,distance)),[5,-5]),axes?'x'+(axes[i]+1):(scene.axisNames??['x','y','z'])[i],shades.white,'class="f-axis"'));
 }
 if(scene.gridMap) {
  const {matrix,progress}=scene.gridMap;
  const transform=p=>add(scale(p,1-progress),scale(apply(matrix,p),progress));
  for(let k=-5;k<=5;k++) for(const pair of [[[-5,k],[5,k]],[[k,-5],[k,5]]])
   parts.push(stroke(...pair.map(p=>toScreen(transform(p))),shades.green,k===0?1.8:1,'opacity=".52"'));
  parts.push(poly([[0,0],[1,0],[1,1],[0,1]].map(p=>toScreen(transform(p))),shades.green,'fill-opacity=".2" stroke="'+shades.green+'"'));
 }
 for(const segment of scene.segments??[])parts.push(stroke(toScreen(segment.from),toScreen(segment.value),segment.color,segment.width??1.8,segment.solid?'':'stroke-dasharray="5 4"'));
 for(const item of scene.points??[]) {
  const p=toScreen(item.value);
  parts.push(dot(p,4,item.color,'',item.label),label(add(p,[7,12]),item.label,item.color,'class="f-vector-label"'));
 }
 const origin=toScreen(zero(dim));
 parts.push(dot(origin,3,shades.white),label(add(origin,[-13,15]),'O',shades.white,'class="f-tick"'));
 const labels=[],handles=[],generatorHandles=[];
 scene.vectors.forEach(item=>{
  const {value,label:title,color,edit,from}=item;
  const start=from??zero(dim),end=from?add(from,value):value;
  const a=toScreen(start),b=toScreen(end);
  const offset=title?labels.filter(p=>norm(sub(p,b))<24).length:0;
  if(title)labels.push(b);
  parts.push(linkStart(item),arrow(a,b,color),dot(b,3.7,color),
   title?label([Math.max(6,Math.min(width-75,b[0]+7)),Math.max(29,Math.min(height-23,b[1]-8-14*offset))],title,color,'class="f-vector-label"'):'',linkEnd(item));
  if(edit)(edit.startsWith('u:')?generatorHandles:handles).push(dot(b,13,'transparent','data-foundation-drag="'+esc(edit)+'" class="drag-handle" data-world="'+esc(JSON.stringify(end))+'"',title+' = ('+value.map(x=>mathFormat(x,4)).join(', ')+')'));
 });
 parts.push(...handles,...generatorHandles.reverse(),label([13,21],axes?'Coordinate projection x'+(axes[0]+1)+'–x'+(axes[1]+1)+' · ambient ℝ^'+dim:scene.title,shades.white,'class="f-graph-title"'));
 svg.innerHTML=parts.join('');
 function inputPoint(point,old) {
  if(!is3) {
   const result=projection.world(...point);
   if(axes){const full=old.slice();full[axes[0]]=result[0];full[axes[1]]=result[1];return full;}
   return result.slice(0,dim);
  }
  // Keep the dragged point on the camera-facing plane through its original position.
  const before=project(old),dx=(point[0]-before[0])/projection.unit,dy=(before[1]-point[1])/projection.unit;
  const yaw=view.yaw,pitch=view.pitch;
  const depth=-Math.sin(pitch)*(Math.sin(yaw)*old[0]+Math.cos(yaw)*old[1])+Math.cos(pitch)*old[2];
  const ratio=view.perspective?Math.max(3,32-depth)/32:1;
  return add(old,scale([Math.cos(yaw)*dx+Math.sin(yaw)*Math.cos(pitch)*dy,
   -Math.sin(yaw)*dx+Math.cos(yaw)*Math.cos(pitch)*dy,Math.sin(pitch)*dy],ratio));
 }
 svg.foundationProjection={inputPoint,is3};
}

