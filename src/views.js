import {transpose, apply, multiply, gram, norm, angle, analyze, inverse} from './math.js';
import {examples, concepts} from './content.js';
export const esc = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export const mathFormat = (x,precision=4,fractions=false) => {
  if(x===null||!Number.isFinite(x)) return '—';
  if(x===0) return '0';
  const nearest=Math.round(x);
  if(nearest && Math.abs(x-nearest)<=1e-12*Math.abs(x)) return String(nearest).replace('-', '−');
  if(fractions&&Math.abs(x)<1e4) {
    for(let q=2;q<=96;q++) {
      const p=Math.round(x*q);
      if(p&&Math.abs(x-p/q)<1e-11) return (p+'/'+q).replace('-', '−');
    }
  }
  if(Math.abs(x)<10**(-precision)||Math.abs(x)>=1e6) return x.toExponential(Math.min(precision,4)).replaceAll('-','−');
  return String(Number(x.toFixed(precision))).replace('-', '−');
};
export const pair=(v,f)=>v?'('+v.map(f).join(', ')+')':'—';
export const matrix=(a,f,colored=false)=>a?'<span class="matrix" style="grid-template-columns:repeat('+a[0].length+',auto)">'+a.flatMap((row,i)=>row.map((value,j)=>'<span '+(colored?'class="d'+(j+1)+'" ':'')+'title="Row '+(i+1)+', column '+(j+1)+'">'+esc(f(value))+'</span>')).join('')+'</span>':'—';
export const detail=(title,body,open=false)=>'<details'+(open?' open':'')+'><summary>'+title+'</summary>'+body+'</details>';
const block=body=>'<div class="block">'+body+'</div>';
const line=(expr)=>'<div class="equation">'+expr+'</div>';
const tabs=(group,labels,current)=>'<div class="tabs">'+Object.entries(labels).map(([id,label])=>'<button data-'+group+'="'+id+'" class="'+(id===current?'active':'')+'">'+label+'</button>').join('')+'</div>';
const stat=(key,value)=>'<dt>'+key+'</dt><dd>'+value+'</dd>';
export function pathFormula(b,c,f,letter) {
  return c?c.map((x,i)=>'<span class="'+(letter==='d'?'d'+(i+1):'')+'">'+(i===0?'':x<0?' − ':' + ')+f(i===0?x:Math.abs(x))+letter+'<sub>'+(i+1)+'</sub></span>').join('')+' = '+pair(apply(b,c),f):'Unique decomposition unavailable.';
}
export function readout(m,tab,open) {
 const f=m.format, {B,D,v,cb,cd,stats,bStats}=m;
 const columns=transpose(D);
 const warning=stats.rank<D.length?'<p class="callout warn" role="alert"><strong>Singular basis D.</strong> '+(stats.status==='none'?'The vector lies outside the span. The system has no solution.':'The vector lies in the remaining span. The system has infinitely many solutions.')+'</p>':
 stats.condition>100?'<p class="callout">Small edits can change these coefficients substantially. Compare the axes in the Independence tab.</p>':'';
 const basisWarning=bStats.rank<B.length?'<p class="callout warn" role="alert"><strong>Singular basis B.</strong> '+(bStats.status==='none'?'There is no B representation.':'There are infinitely many B representations.')+'</p>':'';
 const conversion=m.dFromB, reverse=m.bFromD;
 let content='';
 if(tab==='metric') {
   const G=gram(D), metric=cd?norm(apply(D,cd)):null;
   content=block('<h3>Lengths and angle</h3><dl class="data">'+columns.map((col,i)=>stat('Length of d'+(i+1),f(norm(col)))).join('')+
     stat('Angle d₁ to d₂',angle(columns[0],columns[1])===null?'Undefined':f(angle(columns[0],columns[1]))+'°')+stat('World length',f(norm(v)))+stat('D coordinate norm',cd?f(norm(cd)):'—')+'</dl>')+
     block('<h3>Gram matrix</h3>'+line('G = PᴅᵀPᴅ = '+matrix(G,f))+line('√(cᵀGc) = '+f(metric))+'<p class="helper">The diagonal stores squared basis lengths. Off-diagonal entries are dot products. An orthonormal basis has G = I. The readout evaluates √(cᵀGc) using the equivalent ‖Pᴅc‖ for numerical stability.</p>');
 } else if(tab==='rank') {
   content=block('<h3>Basis independence</h3><dl class="data">'+stat('Rank of B',bStats.rank)+stat('Rank of D',stats.rank)+stat('Basis angle',angle(columns[0],columns[1])===null?'Undefined':f(angle(columns[0],columns[1]))+'°')+
    stat('Determinant',f(stats.determinant))+stat(D.length===2?'Unit area':'Unit volume',f(Math.abs(stats.determinant)))+stat('Condition number',stats.condition===null?'Unbounded':f(stats.condition))+
    stat('Orientation',stats.rank<D.length?'Collapsed':stats.determinant<0?'Reversed':'Preserved')+'</dl><p class="helper">Condition number compares the largest and smallest singular values. Uniform scaling can change the determinant without changing conditioning.</p>')+
    block('<h3>Singular values</h3>'+line(pair(stats.singularValues,f))+'<p class="helper">A vanishing singular value marks a lost direction. Use the unit-cell toggle to see the collapse.</p>');
 } else if(tab==='convert') {
   content=block('<h3>B → World → D</h3>'+line(pair(cb,f)+' → '+pair(v,f)+' → '+pair(cd,f))+line('Pᴅ⁻¹Pʙ = '+matrix(conversion,f))+'<p class="helper">Reconstruct v using Pʙ, then solve in D.</p>')+
    block('<h3>D → World → B</h3>'+line(pair(cd,f)+' → '+pair(v,f)+' → '+pair(cb,f))+line('Pʙ⁻¹Pᴅ = '+matrix(reverse,f)))+
    block('<h3>Round trip B → D → B</h3>'+line(matrix(reverse&&conversion?multiply(reverse,conversion):null,f)));
 } else {
   content=block('<div class="read-pair"><output aria-label="Coordinates in B">Basis B <b id="coords-b">'+pair(cb,f)+'</b></output><output aria-label="Coordinates in D">Basis D <b id="coords-d">'+pair(cd,f)+'</b></output></div>')+
     block('<h3><span>Basis matrix P<sub>D</sub></span></h3>'+line(matrix(D,f,true))+'<dl class="data">'+stat('det(Pᴅ)',f(stats.determinant))+stat('Condition number',stats.condition===null?'Unbounded':f(stats.condition))+'</dl>')+
     block('<h3>Coordinate calculation</h3>'+line('Pᴅ⁻¹ = '+matrix(m.invD,f))+line('[v]ᴅ = Pᴅ⁻¹v = <strong>'+pair(cd,f)+'</strong>'))+
     block('<h3>Reconstruct the vector</h3>'+line(pathFormula(D,cd,f,'d'))+'<p class="helper">The coefficients weight the columns of Pᴅ.</p>')+
     '<p class="callout"><strong>One endpoint, two descriptions.</strong> The blue arrow stays at '+pair(v,f)+' in fixed vector mode.</p>';
 }
 return '<details '+(open?'open':'')+' id="readout-collapse"><summary>Live calculation</summary>'+tabs('read',{overview:'Overview',convert:'Conversion',metric:'Metric',rank:'Independence'},tab)+
  warning+basisWarning+'<div class="read-inner">'+content+'</div></details>';
}

export function matrixPage(m,method,step) {
 const {D,B,v,cd,format:f}=m;
 const calculation=analyze(D,v,true);
 const equations=D.map((row,i)=>'<div class="equation">'+row.map((x,j)=>(j?x<0?' − ':' + ':'')+f(j?Math.abs(x):x)+'c<sub>'+(j+1)+'</sub>').join('')+' = '+f(v[i])+'</div>').join('');
 const index=Math.min(calculation.steps.length-1,step);
 const record=calculation.steps[index];
 const explanations={
  inverse:line('c = Pᴅ⁻¹v = '+matrix(inverse(D),f)+' '+matrix(v.map(x=>[x]),f)+' = '+matrix(cd?.map(x=>[x]),f))+'<p>Each output entry is the dot product of an inverse row and v. The inverse undoes the operation of assembling the columns.</p>',
  equations:equations+'<p>Each row equates one world component of c₁d₁ + c₂d₂'+(D.length===3?' + c₃d₃':'')+' with the matching component of v. Eliminate one coefficient at a time by subtracting appropriate multiples of equations.</p><p>Solution: '+pair(cd,f)+'</p>',
  elimination:'<div class="btnrow"><button data-row="-1" '+(index===0?'disabled':'')+'>Previous operation</button><button data-row="1" '+(index===calculation.steps.length-1?'disabled':'')+'>Next operation</button><span>'+(index+1)+' / '+calculation.steps.length+'</span></div><p class="helper">'+esc(record.label)+'</p>'+matrix(record.rows,f)+'<p>The last column is the right-hand side. Row operations preserve the set of solutions.</p>',
  geometric:D.length===2?'<svg class="graph" id="matrix-plot" role="img" aria-label="System of equations in coefficient space"></svg><p>Each line represents one world-component equation. Their intersection gives the D coefficients. Parallel distinct lines give no solution. Coincident lines give infinitely many.</p>':'<p>In ℝ³, each independent row equation describes a plane in coefficient space. Three independent planes meet at a single point. The 3D visualizer shows the world-space reconstruction.</p>'
 };
 return '<section class="article"><h2>Solving for the coordinates</h2><p>In Ax = b, A contains the D basis vectors as columns, x is the unknown D coordinate column, and b is the vector in world coordinates.</p>'+
 line(matrix(D,f,true)+' '+matrix(v.map((_,i)=>['c'+(i+1)]),x=>x)+' = '+matrix(v.map(x=>[x]),f))+
 tabs('method',{inverse:'Inverse',equations:'Equations',elimination:'Gaussian elimination',geometric:'Coefficient geometry'},method)+'<div class="block">'+explanations[method]+'</div>'+
 (cd?'':'<p class="callout warn">'+(calculation.status==='none'?'The equations are inconsistent.':'There are infinitely many solutions.')+'</p>')+
 detail('Conversion between arbitrary bases',line('Pʙ = '+matrix(B,f)+' &nbsp; Pᴅ = '+matrix(D,f))+line('P<sub>D←B</sub> = Pᴅ⁻¹Pʙ = '+matrix(m.dFromB,f))+line('P<sub>B←D</sub> = Pʙ⁻¹Pᴅ = '+matrix(m.bFromD,f))+'<p>Read the arrow from input to output. The B column first becomes a world vector through Pʙ. Then Pᴅ⁻¹ expresses it in D. The maps compose to the identity when both bases are invertible.</p>')+'</section>';
}

export function learnPage() {
 return '<div class="lesson-grid"><section class="article"><h2>Concept questions</h2>'+concepts.map(([title,body,example,target])=>detail(title,'<p>'+body+'</p><button data-try="'+example+'" data-target="'+(target||'')+'">Try in the laboratory</button>')).join('')+
 '</section><div><section class="article"><h2>Interactive lessons</h2><div class="btnrow"><button data-lesson="active">Active and passive</button><button data-lesson="mapping">Map a grid</button><button data-try="0" data-target="metric">Lengths and angles</button><button data-try="6" data-target="rank">Linear independence</button></div></section><section class="article"><h2>Experiments</h2>'+
 examples.map(([name,,, ,description,observation,question],i)=>detail(name,'<p>'+description+'</p><p><strong>Expected:</strong> '+observation+'</p><p>'+question+'</p><button data-try="'+i+'">Load experiment</button>')).join('')+'</section></div></div>';
}

