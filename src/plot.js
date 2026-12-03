import {identity,transpose,apply,solve,add,sub,scale,norm,trace,angle} from './math.js';

export const colors = {v:'#60adff', b:'#a4b2c9', d:['#4ee0aa','#ffad76','#c7a4ff']};
const zero=[0,0,0];
const as3=v=>[v[0],v[1],v[2]??0];
const mix=(a,b,t)=>add(a,scale(sub(b,a),t));
const palette={grid:'#8394b6', alternate:'#63d2b0'};
const bounded=(v,limit)=>v.map(x=>Math.max(-limit,Math.min(limit,x)));

export function cameraProjection(camera, width, height, is3) {
  const unit=Math.min(width/26,height/14)*camera.zoom;
  const cos=Math.cos(camera.yaw), sin=Math.sin(camera.yaw);
  const pitchCos=Math.cos(camera.pitch), pitchSin=Math.sin(camera.pitch);
  const center=[width*.5+camera.x,height*.52+camera.y];
  function project(v) {
    const [x,y,z]=as3(v);
    if(!is3) return [center[0]+unit*(x-camera.cx),center[1]-unit*(y-camera.cy)];
    const u=cos*x-sin*y, w=sin*x+cos*y;
    const depth=-pitchSin*w+pitchCos*z;
    const factor=camera.perspective ? 32/Math.max(3,32-depth) : 1;
    return [center[0]+unit*u*factor,center[1]-unit*(pitchCos*w+pitchSin*z)*factor];
  }
  function world(x,y) {
    return [(x-center[0])/unit+camera.cx,(center[1]-y)/unit+camera.cy];
  }
  return {project,world,unit};
}

const clean=x=>Number.isFinite(x)?x.toFixed(2):0;
const xy=p=>p.map(clean).join(',');
const label=(p,text,fill='#c8d5e9',attrs='')=>'<text x="'+clean(p[0])+'" y="'+clean(p[1])+'" fill="'+fill+'" '+attrs+'>'+text+'</text>';
const line=(a,b,stroke,width=1,attrs='')=>'<line x1="'+clean(a[0])+'" y1="'+clean(a[1])+'" x2="'+clean(b[0])+'" y2="'+clean(b[1])+'" stroke="'+stroke+'" stroke-width="'+width+'" '+attrs+'/>';
const poly=(points,fill,stroke,attrs='')=>'<polygon points="'+points.map(xy).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" '+attrs+'/>';
const point=(p,r,fill,attrs='')=>'<circle cx="'+clean(p[0])+'" cy="'+clean(p[1])+'" r="'+r+'" fill="'+fill+'" '+attrs+(attrs.endsWith('</circle>')?'':'/>');
function arrow(a,b,color,width,attrs='') {
  const delta=sub(b,a), length=norm(delta);
  if(length<1) return '';
  const dir=scale(delta,1/length), side=[-dir[1],dir[0]], size=Math.min(8+width,length*.42);
  const base=sub(b,scale(dir,size));
  return '<g '+attrs+'>'+line(a,base,color,width,'stroke-linecap="round"')+
    poly([b,add(base,scale(side,size*.45)),sub(base,scale(side,size*.45))],color,'none')+'</g>';
}

function nice(value) {
  if(value<=1) return 1;
  const power=10**Math.floor(Math.log10(value));
  return ([1,2,5,10].find(f=>power*f>=value)||10)*power;
}

function grid(project,basis,extent,settings,alternate,shift,is3,style) {
  const n=basis.length, cols=transpose(basis).map(as3);
  const color=alternate?palette.alternate:palette.grid;
  const out=[];
  const limits=extent.map(([lo,hi])=>[Math.max(-1e12,lo),Math.min(1e12,hi)]);
  const mins=limits.map(([lo])=>lo), maxs=limits.map(([,hi])=>hi);
  const layers=n===3?[[0,1],[0,2],[1,2]]:[[0,1]];
  for(const [i,j] of layers) {
    for(const [constant,variable] of [[i,j],[j,i]]) {
      const [low,high]=limits[constant];
      const spacing=nice((high-low)/(settings.density*(n===3?1:2)));
      const first=Math.ceil(low/spacing), last=Math.floor(high/spacing);
      for(let tick=first;tick<=last && tick<first+70;tick++) {
        if(!tick) continue;
        const start=add(shift,scale(cols[constant],tick*spacing));
        const a=add(start,scale(cols[variable],mins[variable]));
        const b=add(start,scale(cols[variable],maxs[variable]));
        out.push(line(project(a),project(b),color,.85,'opacity="'+settings.opacity*(alternate?.72:.85)+'" '+(alternate?'stroke-dasharray="3 3"':'')));
        if (settings.ticks && (!is3 || i===0&&j===1) && (tick%2===0 || alternate&&Math.abs(tick)<=2)) {
          const p=project(start);
          out.push(label(add(p,[5,constant===0?13:-5]),String(Number((tick*spacing).toPrecision(3))),color,'class="tick" opacity=".78"'));
        }
      }
    }
  }
  if(settings.axes) cols.forEach((col,i)=>{
    const a=project(add(shift,scale(col,Math.min(-1,mins[i]))));
    const b=project(add(shift,scale(col,Math.max(1,maxs[i]))));
    const axis=alternate?colors.d[i]:palette.grid;
    out.push(line(a,b,axis,1.25,'opacity=".65" '+(alternate?'stroke-dasharray="6 4"':'')));
    if(settings.axisLabels) {
      const positive=project(add(shift,scale(col,1)));
      const origin=project(shift);
      const direction=sub(positive,origin);
      const unit=scale(direction,1/(norm(direction)||1));
      const corner=[style.width-22,style.height-20];
      const distance=Math.min(...unit.map((v,k)=>v>0?(corner[k]-origin[k])/v:v<0?(16-origin[k])/v:1e6));
      out.push(label(add(origin,add(scale(unit,Math.max(0,distance-10)),[5,-4])),alternate?['d₁','d₂','d₃'][i]:['x','y','z'][i],axis,'class="axis-label"'));
    }
  });
  const spacing=limits.map(([lo,hi])=>nice((hi-lo)/(settings.density*(n===3?1:2))));
  return {markup:out.join(''),spacing};
}

function extentFor(basis,projection,width,height,is3,fallback) {
  if(is3) {
    const magnitude=Math.max(1,...transpose(basis).map(norm));
    const radius=Math.max(2,Math.min(12,Math.ceil(11/magnitude)));
    return basis.map(()=>[-radius,radius]);
  }
  const corners=[projection.world(0,0),projection.world(width,0),projection.world(0,height),projection.world(width,height)];
  const samples=corners.map(p=>solve(basis,p));
  if(samples.some(x=>!x)) return basis.map(()=>[-fallback,fallback]);
  return basis.map((_,i)=>[Math.min(...samples.map(x=>x[i]))-1,Math.max(...samples.map(x=>x[i]))+1]);
}

export function plot(svg, model, options={}) {
  const {v,B,D,cb,cd,settings,camera}=model;
  const width=Math.max(280,svg.clientWidth||700),height=Math.max(235,svg.clientHeight||490);
  const is3=options.mode==='3d', coefficient=options.mode==='coefficient';
  const viewCamera=coefficient?{...camera,cx:options.equations?(cd?.[0]??0):3,cy:options.equations?(cd?.[1]??0):0}:camera;
  const projection=cameraProjection(viewCamera,width,height,is3);
  const {project}=projection;
  const base=identity(is3?v.length:2);
  const standard=options.mode!=='alternate';
  const alternate=!coefficient && options.mode!=='standard';
  const round=model.format;
  const ptext=p=>'('+p.map(round).join(', ')+')';
  const origin=project(zero);
  const out=['<title>'+ (coefficient?'Coefficient space':'Change of basis geometric plot')+'</title>',
    '<desc>Blue vector with a shared endpoint. Green and orange show alternate basis directions.</desc>',
    '<rect width="100%" height="100%" fill="'+(settings.paper?'#202c3c':'#131d2e')+'"/>'];
  const separate=is3&&settings.explode&&v.length===2?[0,0,3]:zero;
  const gridSettings={...settings,opacity:settings.opacity*(options.progress!=null?Math.max(.05,Math.min(1,options.progress-4)):1)};
  const gridStyle={width,height};
  if(standard&&(settings.standard||coefficient)) {
    const gridBasis=options.mode==='standard'&&!options.vector&&!options.mapMatrix?B:base;
    out.push(grid(project,gridBasis,extentFor(gridBasis,projection,width,height,is3,10),settings,false,zero,is3,gridStyle).markup);
  }
  let spacing;
  if(alternate&&settings.alternate&&(options.progress==null||options.progress>=4)) {
    const data=grid(project,D,extentFor(D,projection,width,height,is3,8),gridSettings,true,separate,is3,gridStyle);
    out.push(data.markup);
    spacing=data.spacing;
  }
  if(options.mapMatrix) {
    const mapped=options.mapMatrix;
    const vertices=[[0,0],[1,0],[1,1],[0,1]].map(p=>project(apply(mapped,p)));
    out.push(grid(project,mapped,mapped.map(()=>[-10,10]),settings,true,zero,false,gridStyle).markup,
      poly(vertices,'#4ee0aa33',colors.d[0],'stroke-width="2"'),
      poly(Array.from({length:80},(_,i)=>i*Math.PI/40).map(t=>project(apply(mapped,[3*Math.cos(t),3*Math.sin(t)]))),'#c7a4ff0d',colors.d[2],'stroke-width="2"'),
      poly([[3,-1],[4,-1],[4.5,0],[3,0]].map(p=>project(apply(mapped,p))),'#ffad7633',colors.d[1],'stroke-width="2"'),
      ...[[2,2],[-2,1],[1,-2]].map(p=>point(project(apply(mapped,p)),3,colors.v)));
  }

  function decomposition(matrix,coords,progress,hues,interactive=false,showPath=true) {
    if(!coords || !settings.components) return;
    const segments=trace(matrix,coords,progress);
    for(const [i,segment] of segments.entries()) {
      const {start,end,value,amount,column}=segment;
      if(amount<=0) continue;
      const p=project(start), q=project(end), color=hues[i%hues.length];
      if(showPath) out.push(line(p,q,color,settings.thickness,'stroke-dasharray="7 4" opacity=".85"'),
        ...(options.progress!=null||options.mode==='alternate'?[arrow(mix(p,q,.75),q,color,settings.thickness*.75)]:[]),
        point(q,3,color),
        interactive&&i===0&&amount===1&&Math.abs(value)>1&&options.progress!=null?label(add(q,[-96,-13]),ptext(end),color,'class="component-label"'):'', label(add(mix(p,q,.53),[3,-9]),round(value*amount)+(interactive?['d₁','d₂','d₃'][i]:['b₁','b₂','b₃'][i]),color,'class="component-label"'));
      if(settings.steps&&interactive&&showPath) {
        const count=Math.floor(Math.abs(value)*amount+1e-8);
        const every=nice(count/36);
        for(let j=every;j<=count;j+=every) {
          const step=project(add(start,scale(column,j*Math.sign(value))));
          out.push(point(step,2.7,color,'data-unit-step="'+i+'" stroke="#131d2e" stroke-width="1"'));
        }
      }
      if(settings.parallelogram && i>0 && showPath && progress>=1) {
        const vector=sub(end,start);
        out.push(line(origin,project(vector),color,1.5,'stroke-dasharray="2 4"'),line(project(vector),q,color,1.5,'stroke-dasharray="2 4"'));
      }
    }
  }

  function basisArrows(cols,isD,shift=zero) {
    for(const [i,col] of cols.entries()) {
      if(isD && options.progress!=null && options.progress<2+i) continue;
      const color=isD?colors.d[i]:colors.b;
      const start=project(shift), end=project(add(as3(col),shift));
      const near=isD&&i===0?[9,17]:[8,-9];
      const name=(isD?['d₁','d₂','d₃']:['b₁','b₂','b₃'])[i];
      const drag=isD&&!is3?'data-drag="d'+i+'"':'';
      out.push(arrow(start,end,color,settings.thickness-.25),point(end,Math.max(3,settings.thickness+1),color),
        settings.labels?label(add(end,near),name,color,'class="vector-label"'):'',
        point(end,12,'transparent',drag+' class="'+(drag?'drag-handle':'inspect-handle')+'" data-inspect="'+ptext(col)+'"><title>'+name+' = '+ptext(col)+'</title></circle'));
    }
  }

  const box=settings.unit && !coefficient && !options.mapMatrix;
  if(box && alternate) {
    const cols=transpose(D).map(as3), count=2**cols.length;
    const vertices=Array.from({length:count},(_,mask)=>cols.reduce((p,c,i)=>mask&(1<<i)?add(p,c):p,separate));
    out.push(poly([0,1,3,2].map(i=>project(vertices[i])),'#4ee0aa21',colors.d[0],'stroke-opacity=".6"'));
    for(let i=0;i<count;i++) for(let j=0;j<cols.length;j++) if(!(i&(1<<j))) out.push(line(project(vertices[i]),project(vertices[i|(1<<j)]),colors.d[j],1,'opacity=".55"'));
  }
  if(!coefficient&&!options.mapMatrix) {
    const reveal=options.progress;
    if(settings.projections && !is3) for(const p of [[v[0],0],[0,v[1]]]) out.push(line(project(v),project(p),colors.v,1,'opacity=".6" stroke-dasharray="3 5"'));
    const showB=standard && (options.mode==='standard'||(reveal!=null&&reveal<2));
    if(showB) decomposition(B,cb,reveal!=null?Math.max(0,Math.min(1,reveal/2)):1,['#9aacc5','#c8d5e9'],false,settings.trail||reveal==null);
    if(alternate) decomposition(D,cd,reveal!=null?Math.max(0,Math.min(1,(reveal-5)/v.length)):1,colors.d,true,settings.trail||reveal==null);
    if(standard&&settings.basisB) basisArrows(transpose(B),false);
    if(alternate&&settings.basisD) basisArrows(transpose(D),true,separate);
    if(alternate&&model.stats?.rank===1&&options.progress==null) {
      const column=transpose(D).find(col=>norm(col)>0);
      const direction=scale(as3(column),24/(norm(column)||1));
      out.push(line(project(scale(direction,-1)),project(direction),'#ffce91',2,'stroke-dasharray="2 5" opacity=".8"'),label(add(origin,[18,30]),'Remaining span','#ffce91','class="component-label"'));
    }
    if(settings.angle&&alternate) {
      const [a,b]=transpose(D), degrees=angle(a,b);
      if(degrees!==null) {
        const u=scale(as3(a),1/norm(a)), w=scale(as3(b),1/norm(b));
        const theta=degrees*Math.PI/180, sin=Math.sin(theta);
        const radius=Math.max(.45,Math.min(2.4,norm(a)*.78,norm(b)*.78));
        if(Math.abs(sin)>1e-8) {
          const arc=Array.from({length:25},(_,i)=>{
            const t=i/24;
            return project(scale(add(scale(u,Math.sin((1-t)*theta)),scale(w,Math.sin(t*theta))),radius/sin));
          });
          out.push('<polyline points="'+arc.map(xy).join(' ')+'" fill="none" stroke="#91ebd3" stroke-width="1.5"/>',
            label(add(arc[12],[9,-12]),round(degrees)+'°',colors.d[0],'class="component-label"'));
        } else out.push(label(add(project(scale(u,radius)),[9,-12]),round(degrees)+'°',colors.d[0],'class="component-label"'));
      }
    }
  }
  if(coefficient && options.equations) {
    D.forEach((row,i)=>{
      if(row.length!==2 || !norm(row)) return;
      const closest=scale(row,v[i]/norm(row)**2), direction=scale([-row[1],row[0]],55/norm(row));
      out.push(line(project(sub(closest,direction)),project(add(closest,direction)),colors.d[i],2));
    });
  }
  const vector=coefficient?cd:options.mapMatrix?apply(options.mapMatrix,[1,1]):options.vector??v;
  if(settings.vector&&vector&&!(options.progress!=null&&options.progress<1)) {
    const end=project(bounded(vector,1e8));
    out.push(arrow(origin,end,colors.v,settings.thickness+1.5),
      point(end,9,'#60adff33'),point(end,4.8,colors.v,'stroke="#d9ebff" stroke-width="1.4"'),
      point(end,14,'transparent',(!coefficient&&!is3&&!options.vector&&!options.mapMatrix?'data-drag="v" class="drag-handle" ':'class="inspect-handle" ')+'data-inspect="'+ptext(vector)+'"><title>v = '+ptext(vector)+'</title></circle'));
    if(settings.coordinates&&end[0]>0&&end[0]<width&&end[1]>0&&end[1]<height) {
      const primary=coefficient?'[v]D = '+ptext(cd):'v = '+ptext(vector);
      const secondary=(!coefficient&&alternate&&cd&&(options.progress==null||options.progress>=5+v.length))?'[v]D = '+ptext(cd):'';
      const basisLabel=!coefficient&&!options.vector&&!options.mapMatrix&&cb&&cb.some((x,i)=>Math.abs(x-v[i])>1e-8)?'[v]B = '+ptext(cb):'';
      const height=25+17*Number(!!secondary)+17*Number(!!basisLabel);
      const boxWidth=Math.max(primary.length,secondary.length,basisLabel.length)*7.25+18;
      const corner=[Math.max(6,Math.min(width-boxWidth-6,end[0]+14)),Math.max(6,end[1]-height-11)];
      out.push('<rect x="'+clean(corner[0])+'" y="'+clean(corner[1])+'" width="'+boxWidth+'" height="'+height+'" rx="4" fill="#1a2a41" stroke="#486080"/>',
        label(add(corner,[9,17]),primary,'#9dcbff','class="endpoint-label"'),
        secondary?label(add(corner,[9,34]),secondary,'#86eec9','class="endpoint-label"'):'',
        basisLabel?label(add(corner,[9,secondary?51:34]),basisLabel,'#d3dcea','class="endpoint-label"'):'');
    }
  }
  out.push(point(origin,3,'#a6b8d3'),label(add(origin,[-15,17]),'O','#b6c5dc','class="tick"'));
  if(options.inspected) {
    const position=project(options.inspected);
    out.push(point(position,6,'none','stroke="white" stroke-width="1.5"'),label(add(position,[8,15]),ptext(options.inspected),'white','class="component-label"'));
  }
  if(spacing) out.push(label([13,height-13],'D grid step '+spacing.map(round).join(' / '),'#9eb9bb','class="scale-label"'));
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  svg.innerHTML=out.join('');
  return projection;
}

