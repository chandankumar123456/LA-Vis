import {test,expect} from '@playwright/test';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
async function edit(page,id,value) {await page.locator(id).fill(value);await page.locator(id).press('Enter');}
async function drag(page,selector,dx,dy) {
 const b=await page.locator(selector).boundingBox();
 const x=b.x+b.width/2,y=b.y+b.height/2;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:10});await page.mouse.up();
}
test('Rendered default, basis dragging, identity and vector dragging',async({page})=>{
 await page.goto('/');
 await expect(page.locator('#coords-d')).toHaveText('(9, −2)');
 const end=page.locator('[data-drag="v"]'),before=await end.getAttribute('cx');
 await drag(page,'[data-drag="d0"]',30,-25);
 await expect(page.locator('#coords-d')).not.toHaveText('(9, −2)');
 await expect(end).toHaveAttribute('cx',before);
 await page.getByRole('button',{name:'Use identity',exact:true}).click();
 await expect(page.locator('#coords-d')).toHaveText('(8, 3)');
 await page.locator('#interaction').selectOption('free');
 await drag(page,'[data-drag="v"]',-35,10);
 await expect(page.locator('#v-0')).not.toHaveValue('8');
});
test('Numeric edits, grid visibility, animation and singular recovery',async({page})=>{
 await page.goto('/');
 await edit(page,'#D-1','4');await edit(page,'#D-3','2');
 await expect(page.getByText('Singular basis D.')).toBeVisible();
 await expect(page.getByText(/system has no solution/)).toBeVisible();
 await edit(page,'#v-0','6');
 await expect(page.getByText(/infinitely many solutions/)).toBeVisible();
 await page.getByRole('button',{name:'Reset workspace'}).click();
 const count=await page.locator('svg.graph line').count();
 await page.getByRole('checkbox',{name:'Basis D grid'}).uncheck();
 expect(await page.locator('svg.graph line').count()).toBeLessThan(count);
 await page.getByRole('checkbox',{name:'Basis D grid'}).check();
 await page.getByRole('button',{name:'Play lesson'}).click();
 await expect.poll(async()=>Number(await page.locator('#progress').inputValue())).toBeGreaterThan(.1);
 await page.getByRole('button',{name:'Pause'}).click();
 await page.locator('#progress').evaluate(e=>{e.value='7';e.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(page.locator('svg.graph')).toContainText('[v]D = (9, −2)');
});
test('Fixed D coordinates and arbitrary conversion',async({page})=>{
 await page.goto('/');
 await page.locator('#interaction').selectOption('coordinates');await edit(page,'#D-0','3');
 await expect(page.locator('#coords-d')).toHaveText('(9, −2)');
 await expect(page.locator('#v-0')).toHaveValue('17');
 await page.getByRole('button',{name:'Compare',exact:true}).click();
 await page.getByRole('checkbox',{name:'Coefficient-space panel'}).check();
 await expect(page.locator('#plots svg.graph')).toHaveCount(3);
 await page.locator('#experiment').selectOption('9');
 await expect(page.locator('#coords-b')).toHaveText('(3, 2)');
 await expect(page.locator('#coords-d')).toHaveText('(−1, 7)');
 await page.getByRole('button',{name:'Conversion',exact:true}).click();
 await expect(page.getByText('Round trip B → D → B')).toBeVisible();
});
test('Planar 3D rotates and resets, true R³ calculates its coordinates',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'3D view'}).click();
 const chart=page.locator('#graph-3d'),initial=await chart.innerHTML();
 await drag(page,'#graph-3d',90,-45);
 await expect.poll(()=>chart.innerHTML()).not.toBe(initial);
 await page.getByRole('button',{name:'Reset camera'}).click();
 await expect.poll(()=>chart.innerHTML()).toBe(initial);
 await page.getByRole('button',{name:'Perspective',exact:true}).click();
 await expect(page.getByRole('button',{name:'Orthographic',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'3D',exact:true}).click();
 await expect(page.locator('#coords-d')).toHaveText('(2, 1, 3)');
});
test('Matrix operations, practice submissions and score persistence',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Matrix Laboratory'}).click();
 await page.getByRole('button',{name:'Gaussian elimination'}).click();
 await page.getByRole('button',{name:'Next operation'}).click();
 await expect(page.locator('.article .btnrow span')).toHaveText(/^2 \/ \d+$/);
 await page.getByRole('button',{name:'Coefficient geometry'}).click();
 await expect(page.locator('#matrix-plot')).toContainText('[v]D = (9, −2)');
 await page.getByRole('button',{name:'Practice',exact:true}).click();
 await page.getByRole('button',{name:'Show next hint'}).click();
 await expect(page.getByText(/Hint 1/)).toBeVisible();
 await page.getByRole('radio',{name:'(9, −2)',exact:true}).check();
 await page.getByRole('button',{name:'Submit answer'}).click();
 await expect(page.getByRole('heading',{name:'Correct',exact:true})).toBeVisible();
 await expect(page.locator('#score')).toHaveText('1 / 1');
 await page.reload();await expect(page.locator('#score')).toHaveText('1 / 1');
});
test('Narrow workspace renders without horizontal overflow',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await expect(page.locator('#graph-combined')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 await page.screenshot({path:'test-results/mobile.png',fullPage:true});
});
test('Offline build works and exports SVG and PNG',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(resolve('dist/Change of Basis Laboratory.html')).href);
 await expect(page.locator('#coords-d')).toHaveText('(9, −2)');
 await page.screenshot({path:'test-results/desktop.png',fullPage:true});
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 for(const type of ['SVG','PNG']){
  const [d]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export '+type}).click()]);
  expect(d.suggestedFilename()).toBe('basis-plot.'+type.toLowerCase());
 }
 expect(errors).toEqual([]);
});

test('Guided path counts nine positive and two negative unit steps',async({page})=>{
 await page.goto('/');
 await page.getByRole('checkbox',{name:'Integer steps'}).check();
 await page.locator('#progress').evaluate(e=>{e.value='6';e.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(page.locator('[data-unit-step="0"]')).toHaveCount(9);
 await expect(page.locator('[data-unit-step="1"]')).toHaveCount(0);
 await page.locator('#progress').evaluate(e=>{e.value='7';e.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(page.locator('[data-unit-step="1"]')).toHaveCount(2);
 const final=page.locator('[data-unit-step="1"]').last(), vector=page.locator('[data-drag="v"]');
 expect(Number(await final.getAttribute('cx'))).toBeCloseTo(Number(await vector.getAttribute('cx')),2);
 expect(Number(await final.getAttribute('cy'))).toBeCloseTo(Number(await vector.getAttribute('cy')),2);
});
test('Active and passive lessons separate the two endpoints',async({page})=>{
 await page.goto('/#learn');
 await page.getByRole('button',{name:'Active and passive',exact:true}).click();
 await expect(page.locator('#graph-passive')).toContainText('v = (8, 3)');
 await expect(page.locator('#graph-active')).toContainText('v = (31, 17)');
 await page.locator('#progress').evaluate(e=>{e.value='0';e.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(page.locator('#graph-active')).toContainText('v = (8, 3)');
});
test('JSON import validates before replacing the workspace',async({page})=>{
 await page.goto('/#settings');
 const upload=async data=>page.locator('#import').setInputFiles({name:'example.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 await upload({v:[2,3],B:[[1,0],[0,1]],D:[[1,0],[0,1]]});
 await expect(page.locator('#coords-d')).toHaveText('(2, 3)');
 await page.getByRole('button',{name:'Settings'}).click();
 await upload({v:[4],B:[[1]],D:[[1]]});
 await expect(page.getByText('Use a JSON workspace with matching 2D or 3D matrices and vector.')).toBeVisible();
 await page.getByRole('button',{name:'Visualizer'}).click();
 await expect(page.locator('#coords-d')).toHaveText('(2, 3)');
});

test('Nearly parallel grids stay bounded during repeated edits',async({page})=>{
 await page.goto('/');
 await page.locator('#experiment').selectOption('5');
 const metrics=await page.evaluate(async()=>{
  const costs=[];
  let maximum=0;
  for(let i=0;i<45;i++){
   await new Promise(resolve=>requestAnimationFrame(resolve));
   const before=performance.now();
   const field=document.querySelector('#D-3');
   field.value=String(1+(i+1)*1e-7);
   field.dispatchEvent(new Event('change',{bubbles:true}));
   document.querySelector('.graph').getBoundingClientRect();
   costs.push(performance.now()-before);
   maximum=Math.max(maximum,document.querySelectorAll('.graph line').length);
  }
  costs.sort((a,b)=>a-b);
  return {medianMs:costs[22],p95Ms:costs[42],maximum};
 });
 console.log('Near-singular edit render sample',metrics);
 expect(metrics.maximum).toBeLessThan(250);
 expect(metrics.p95Ms).toBeLessThan(55);
 await expect(page.locator('#coords-d')).not.toContainText(/Infinity|NaN/);
});

