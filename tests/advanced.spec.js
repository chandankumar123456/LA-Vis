import {test,expect} from '@playwright/test';
async function edit(field,value){await field.fill(value);await field.press('Enter');}
const results=page=>page.locator('#foundation-results');
const preset=page=>page.getByLabel('Square matrix preset');

test('Quadratic forms show a bowl, a sampled saddle and a zero skew form',async({page})=>{
 await page.goto('/#foundation/quadratic');
 await expect(page.locator('#form-class')).toHaveText('Positive definite');
 await expect(page.getByRole('img',{name:'Surface of the slice'})).toBeVisible();
 await preset(page).selectOption('saddle');
 await expect(page.locator('#form-class')).toHaveText('Indefinite');
 expect(await page.getByRole('img',{name:'Level curves'}).locator('line').count()).toBeGreaterThan(50);
 await page.screenshot({path:'test-results/advanced-quadratic.png'});
 await preset(page).selectOption('skew');
 await expect(page.locator('#form-class')).toHaveText('Zero form');
 await expect(page.locator('#form-value')).toHaveText('0');
 await page.getByLabel('Plot view').selectOption('surface');
 await expect(page.getByRole('img',{name:'Level curves'})).toHaveCount(0);
});
test('Transformations and SVD share a transferred matrix and show rank-one error',async({page})=>{
 await page.goto('/#foundation/quadratic');
 await preset(page).selectOption('reflection');
 await page.getByRole('button',{name:'Use in Linear Transformations'}).click();
 await expect(page.getByRole('heading',{name:'Linear transformations',exact:true})).toBeVisible();
 await expect(page.getByLabel('A row 2 column 2')).toHaveValue('-1');
 await page.locator('.f-context').getByRole('link',{name:'Singular value decomposition',exact:true}).click();
 await expect(results(page)).toContainText('Singular values(1, 1)');
 await page.getByRole('slider',{name:'Retained singular terms'}).fill('1');
 await expect(results(page)).toContainText('Retained terms1');
 await expect(results(page)).toContainText('‖A − Aₖ‖F1');
 await page.locator('.singular-spectrum button').first().click();
 await expect(page.locator('[data-studio-object="sv:0"].studio-linked')).toHaveCount(2);
 await page.screenshot({path:'test-results/advanced-svd.png'});
});
test('Eigenvalue experiment reveals defective and complex cases',async({page})=>{
 await page.goto('/#foundation/eigen');
 await preset(page).selectOption('shear');
 await expect(results(page)).toContainText('Eigenspace dimension: 1');
 await expect(results(page)).toContainText('Real eigenbasis?No');
 await preset(page).selectOption('rotation');
 await expect(results(page)).toContainText('λ = 0 ± 1i');
 await preset(page).selectOption('symmetric3');
 await expect(results(page)).toContainText('Real eigenbasis?Yes');
});
test('Determinant swaps sign, preserves the magnitude and shares a pivot example with LU',async({page})=>{
 await page.goto('/#foundation/determinant');
 await preset(page).selectOption('reflection');
 await expect(page.locator('#determinant-value')).toHaveText('−1');
 await page.getByRole('button',{name:'Swap the first two rows'}).click();
 await expect(page.locator('#determinant-value')).toHaveText('1');
 await preset(page).selectOption('pivot');
 await page.locator('.f-context').getByRole('link',{name:'LU factorization'}).click();
 await expect(preset(page)).toHaveValue('pivot');
 await expect(results(page)).toContainText('‖PA − LU‖ max entry0');
 const before=await results(page).textContent();
 await edit(page.getByLabel('b component 1'),'5');
 await expect(results(page)).not.toHaveText(before);
 await page.getByRole('slider',{name:'Lesson timeline'}).fill('0');
 await expect(results(page)).toContainText('Start with P = I');
});
test('Special matrices distinguish an oblique projection and show block multiplication',async({page})=>{
 await page.goto('/#foundation/special');
 await preset(page).selectOption('oblique');
 await expect(page.locator('#matrix-kind')).toHaveText('Oblique projection');
 await expect(results(page)).toContainText('Idempotent?Yes');
 await preset(page).selectOption('orthoproject');
 await expect(page.locator('#matrix-kind')).toHaveText('Orthogonal projection');
 await preset(page).selectOption('blocks');
 await page.getByLabel('Matrix view').selectOption('blocks');
 await page.getByRole('slider',{name:'First block size'}).fill('2');
 await expect(results(page)).toContainText('A₂₁x₁ + A₂₂x₂');
});
test('Quadratic controls save and reload without altering the original transform matrix',async({page})=>{
 await page.goto('/#foundation/quadratic');
 await preset(page).selectOption('saddle');
 await edit(page.getByLabel('Probe x component 1'),'2');
 await page.getByRole('button',{name:'Save experiment',exact:true}).click();
 await page.locator('#foundation-save-form input').fill('Rotated saddle');
 await page.locator('#foundation-save-form button').click();
 await page.getByRole('link',{name:'Saved experiments',exact:true}).click();
 await page.getByRole('button',{name:'Open',exact:true}).first().click();
 await expect(preset(page)).toHaveValue('saddle');
 await expect(page.getByLabel('Probe x component 1')).toHaveValue('2');
 await page.goto('/#foundation/transform');
 await expect(page.getByLabel('Columns n')).toHaveValue('4');
});

test('Composition follows B then A and reports incompatible shapes',async({page})=>{
 await page.goto('/#foundation/transform');
 await page.getByLabel('Matrix preset').selectOption('shear');
 await page.getByLabel('Map type').selectOption('compose');
 await edit(page.getByLabel('B row 1 column 1'),'2');
 await expect(results(page)).toContainText('Bx(2, 2)');
 await expect(results(page)).toContainText('A(Bx)(4, 2)');
 await expect(results(page)).toContainText('(AB)x(4, 2)');
 await page.getByLabel('Rows of B').selectOption('3');
 await expect(results(page)).toContainText('Composition requires 2 rows in B');
});
test('Advanced controls and plots are reachable on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/#foundation/quadratic');
 await expect(page.getByRole('img',{name:'Level curves'})).toBeVisible();
 const tabs=page.getByRole('group',{name:'Workspace panel'});
 await tabs.getByRole('button',{name:'Controls'}).click();
 await preset(page).selectOption('saddle');
 await tabs.getByRole('button',{name:'Explanation'}).click();
 await expect(page.locator('#form-class')).toHaveText('Indefinite');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});

