import {test,expect} from '@playwright/test';

async function edit(field,value){
 await field.fill(String(value));
 await field.press('Enter');
}
test('Foundations routes preserve the old visualizer and build an R³ span incrementally',async({page})=>{
 await page.goto('/#foundation/span');
 await expect(page.getByRole('heading',{name:'Span',exact:true})).toBeVisible();
 const result=page.locator('#foundation-results');
 await page.getByLabel('Generator preset').selectOption('line');
 await expect(result).toContainText('Span dimension1');
 await page.getByLabel('Generator preset').selectOption('plane');
 await expect(result).toContainText('Span dimension2');
 await page.getByLabel('Generator preset').selectOption('redundant');
 await expect(result).toContainText('Span dimension2');
 await page.getByLabel('Generator preset').selectOption('full');
 await expect(result).toContainText('Span dimension3');
 await page.getByRole('link',{name:'Basis extraction and extension',exact:true}).first().click();
 await expect(result).toContainText('Basis of the ambient space');
 await page.getByRole('button',{name:'Change of basis',exact:true}).first().click();
 await expect(page.locator('#coords-d')).toHaveText('(9, −2)');
});
test('Rectangular matrix transfers across elimination, fundamental subspaces, transformation',async({page})=>{
 await page.goto('/#foundation/matrices');
 await expect(page.locator('#foundation-results')).toContainText('3 × 4');
 await page.getByLabel('Matrix preset').selectOption('exam');
 await page.getByRole('link',{name:'Gaussian elimination and RREF',exact:true}).first().click();
 await expect(page.locator('#foundation-results')).toContainText('4 × 5');
 await page.getByRole('button',{name:'Show RREF',exact:true}).click();
 await expect(page.getByRole('table',{name:'Current elimination frame'})).toBeVisible();
 await page.getByRole('link',{name:'Four fundamental subspaces',exact:true}).first().click();
 await expect(page.locator('#foundation-results')).toContainText('Right nullity3');
 await expect(page.locator('#foundation-results')).toContainText('Left nullity2');
 await expect(page.locator('#foundation-scenes')).toContainText('Component bars');
 await page.getByRole('link',{name:'Linear transformations',exact:true}).first().click();
 await expect(page.locator('#foundation-results')).toContainText('Injective?No');
});
test('Subspace closure and matrix edits use active state',async({page})=>{
 await page.goto('/#foundation/subspace');
 await page.locator('select[data-f-control=candidate]').selectOption('shifted');
 await expect(page.locator('#foundation-results')).toContainText('Zero belongs?No');
 await expect(page.locator('#foundation-results')).toContainText('counterexample to closure');
 await page.goto('/#foundation/transform');
 await page.getByLabel('Matrix preset').selectOption('collapse');
 await edit(page.getByLabel('A row 2 column 2'),1);
 await expect(page.locator('#foundation-results')).toContainText('Surjective?Yes');
});

test('All foundation labs open, and linked examples remain editable',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/#foundation/dashboard');
 await expect(page.getByRole('heading',{name:'Curriculum',exact:true})).toBeVisible();
 await page.screenshot({path:'test-results/foundations-dashboard.png',fullPage:true});
 for(const route of ['vectors','combinations','span','spaces','subspace','subspace-algebra','independence','basis','dimension','matrices','elimination','fundamental','row','column','null','left','rank','systems','transform','orthogonality']){
  await page.evaluate(id=>location.hash='#foundation/'+id,route);
  await expect(page.locator('#foundation-scenes .f-svg').first()).toBeVisible();
  await expect(page.locator('#foundation-toast')).toBeHidden();
 }
 expect(errors).toEqual([]);
 await page.goto('/#foundation/fundamental');
 await expect(page.locator('#foundation-results')).toContainText('Right nullity2');
 await page.screenshot({path:'test-results/foundations-worlds.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 await page.screenshot({path:'test-results/foundations-mobile.png',fullPage:true});
});
test('Save, duplicate and reopen a workspace across sections',async({page})=>{
 await page.goto('/#foundation/transform');
 await page.getByLabel('Matrix preset').selectOption('rotation');
 await page.getByRole('button',{name:'Save experiment',exact:true}).click();
 await page.locator('#foundation-save-form input').fill('Rotation study');
 await page.locator('#foundation-save-form button').click();
 await page.getByRole('link',{name:'Saved experiments',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Rotation study',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Duplicate',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Rotation study copy',exact:true})).toBeVisible();
 await page.reload();
 await page.getByRole('button',{name:'Open',exact:true}).first().click();
 await expect(page.getByLabel('A row 1 column 2')).toHaveValue('-1');
});
test('Practice, construction, notes export and theme operate in the foundations shell',async({page})=>{
 await page.goto('/#foundation/arena');
 await page.getByLabel('Numerical answer').fill('2');
 await page.getByRole('button',{name:'Submit answer',exact:true}).click();
 await expect(page.getByText(/Correct. Multiply matching components/)).toBeVisible();
 await page.getByRole('button',{name:'Open challenge',exact:true}).first().click();
 await page.getByLabel('Generator preset').selectOption('redundant');
 await page.getByRole('button',{name:'Check construction',exact:true}).click();
 await expect(page.getByText('Valid construction.')).toBeVisible();
 await page.getByRole('link',{name:'Revision notes',exact:true}).click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export selected notes'}).click()]);
 expect(download.suggestedFilename()).toMatch(/\.md$/);
 await page.getByRole('button',{name:'Dark theme',exact:true}).click();
 await expect(page.locator('body')).toHaveAttribute('data-theme','dark');
 await page.getByRole('button',{name:'Change of basis',exact:true}).first().click();
 await expect(page.locator('#coords-d')).toHaveText('(9, −2)');
 await expect(page.locator('body')).toHaveAttribute('data-theme','light');
});
test('Generator arrow drag, coefficient slider and invalid-number feedback',async({page})=>{
 await page.goto('/#foundation/combinations');
 await page.getByLabel('Generator preset').selectOption('independent');
 const tip=page.locator('[data-foundation-drag="u:0"]').first();
 const box=await tip.boundingBox();
 const x=box.x+box.width/2,y=box.y+box.height/2;
 const field=page.getByLabel('u1 component 1');
 await page.mouse.move(x,y);await page.mouse.down();
 await page.mouse.move(x+50,y-20,{steps:8});await page.mouse.up();
 await expect(field).not.toHaveValue('2');
 await page.getByRole('slider',{name:'c1',exact:true}).fill('3');
 await expect(page.getByLabel('Exact coefficient 1')).toHaveValue('3');
 await edit(field,'bad');
 await expect(page.locator('#foundation-toast')).toContainText('Enter a number');
});

test('Expanded offline entry opens the curriculum and offers the unchanged legacy route',async({page})=>{
 const {resolve}=await import('node:path');
 const {pathToFileURL}=await import('node:url');
 await page.goto(pathToFileURL(resolve('dist/Linear Algebra Laboratory.html')).href);
 await expect(page.getByRole('heading',{name:'Curriculum',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Change of basis',exact:true}).first().click();
 await expect(page.locator('#coords-d')).toHaveText('(9, −2)');
});
test('Rank controls, transpose and elimination navigation update the mathematical state',async({page})=>{
 await page.goto('/#foundation/rank');
 await page.getByLabel('Matrix preset').selectOption('exam');
 await page.getByRole('slider',{name:'Controlled rank'}).fill('3');
 await expect(page.locator('#foundation-results')).toContainText('Numerical rank3');
 await expect(page.locator('#foundation-results')).toContainText('Right nullity2');
 await page.getByRole('checkbox',{name:'Inspect Aᵀ'}).check();
 await expect(page.locator('#foundation-results')).toContainText('Right nullity1');
 await page.getByRole('link',{name:'Gaussian elimination and RREF',exact:true}).first().click();
 await page.getByRole('button',{name:'Previous',exact:true}).click();
 await expect(page.getByRole('table',{name:'Current elimination frame'})).toBeVisible();
 await expect(page.locator('#foundation-toast')).toBeHidden();
});

test('Manual row operations display before and after, with undo and redo',async({page})=>{
 await page.goto('/#foundation/elimination');
 await page.locator('#foundation-manual summary').click();
 await page.getByLabel('Elementary operation').selectOption('scale');
 await page.getByLabel('Operation factor').fill('2');
 await page.getByRole('button',{name:'Apply operation',exact:true}).click();
 const result=page.locator('#foundation-manual-output');
 await expect(result.getByRole('table',{name:'Before'}).locator('tbody tr').first()).toContainText('1');
 await expect(result.getByRole('table',{name:'After'}).locator('tbody tr').first()).toContainText('4');
 await page.getByRole('button',{name:'Undo row operation'}).click();
 await expect(result.getByRole('table',{name:'After'}).locator('tbody tr').first()).not.toContainText('4');
 await page.getByRole('button',{name:'Redo row operation'}).click();
 await expect(result.getByRole('table',{name:'After'}).locator('tbody tr').first()).toContainText('4');
 await expect(page.getByLabel('A row 1 column 1')).toHaveValue('1');
});

test('Foundation editing stays bounded in an eight-dimensional paired view',async({page})=>{
 await page.goto('/#foundation/fundamental');
 await page.getByLabel('Rows m').selectOption('8');
 await page.getByLabel('Columns n').selectOption('8');
 const measured=await page.evaluate(async()=>{
  const updateTimes=[];let lines=0;
  for(let i=0;i<24;i++){
   await new Promise(resolve=>requestAnimationFrame(resolve));
   const start=performance.now(),input=document.querySelector('[aria-label="A row 8 column 8"]');
   input.value=String(i%2);input.dispatchEvent(new Event('change',{bubbles:true}));
   document.querySelector('#foundation-scenes').getBoundingClientRect();
   updateTimes.push(performance.now()-start);
   lines=Math.max(lines,document.querySelectorAll('#foundation-scenes line').length);
  }
  updateTimes.sort((a,b)=>a-b);
  return {medianMs:updateTimes[12],p95Ms:updateTimes[22],lines};
 });
 console.log('Foundation 8×8 update sample',measured);
 expect(measured.lines).toBeLessThan(400);
 expect(measured.p95Ms).toBeLessThan(100);
});

