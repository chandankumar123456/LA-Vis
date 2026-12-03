import {test,expect} from '@playwright/test';

async function edit(field,value){await field.fill(value);await field.press('Enter');}
test('Guide links column and null directions and keeps Ax fixed while the input moves',async({page})=>{
 await page.goto('/#foundation/journey');
 await expect(page.getByRole('heading',{name:/How many directions/})).toBeVisible();
 await page.getByRole('button',{name:'a1',exact:true}).focus();
 await expect(page.locator('[data-studio-object="col:0"]')).toHaveClass(/studio-linked/);
 await page.getByRole('button',{name:'Next lesson step'}).click();
 await page.getByRole('button',{name:'Show RREF'}).click();
 await page.getByRole('button',{name:'x2 · free',exact:true}).focus();
 await expect(page.locator('[data-studio-object="null:0"]')).toHaveClass(/studio-linked/);
 await page.getByRole('button',{name:'Next lesson step'}).click();
 await page.getByRole('button',{name:'Next lesson step'}).click();
 const output=await page.locator('#journey-output').textContent();
 const before=await page.locator('#foundation-results').textContent();
 await page.getByRole('slider',{name:'Null coefficient'}).fill('3');
 await expect(page.locator('#journey-output')).toHaveText(output);
 await expect(page.locator('#foundation-results')).not.toHaveText(before);
 await page.screenshot({path:'test-results/studio-guided.png'});
 await page.getByRole('button',{name:'Open in Workbench'}).click();
 await expect(page.getByLabel('A row 1 column 2')).toHaveValue('2');
 await page.screenshot({path:'test-results/studio-workbench.png'});
});
test('Exact mode uses entered fractions and reports exact pivots below numerical tolerance',async({page})=>{
 await page.goto('/#foundation/elimination');
 await page.getByLabel('Matrix preset').selectOption('shear');
 await edit(page.getByLabel('A row 1 column 1'),'1/3');
 await page.getByRole('checkbox',{name:/Exact fractions/}).check();
 await expect(page.getByRole('table',{name:'Current elimination frame'})).toContainText('1/3');
 await page.getByRole('button',{name:'Show RREF'}).click();
 await expect(page.getByText(/RREF · exact fractions/)).toBeVisible();
 await page.getByRole('checkbox',{name:/Exact fractions/}).uncheck();
 await expect(page.getByText(/RREF · exact fractions/)).toHaveCount(0);
 await edit(page.getByLabel('A row 1 column 1'),'1');
 await edit(page.getByLabel('A row 2 column 1'),'1');
 await edit(page.getByLabel('A row 2 column 2'),'1.0000000000000001');
 await expect(page.locator('#foundation-results')).toContainText('Numerical rank1');
 await page.getByRole('checkbox',{name:/Exact fractions/}).check();
 await expect(page.locator('#foundation-results')).toContainText('Exact rank2');
 await expect(page.locator('#foundation-results')).toContainText('Exact and numerical pivots differ');
 await expect(page.getByRole('button',{name:'x2 · free',exact:true})).toHaveCount(0);
});
test('Least squares and SVD reuse the same matrix and reveal an unreachable residual',async({page})=>{
 await page.goto('/#foundation/fit');
 await page.getByRole('button',{name:'Move b outside the image'}).click();
 await expect(page.locator('#foundation-results')).toContainText('Residual length2');
 await page.getByRole('button',{name:'Least squares',exact:false}).click();
 await expect(page.locator('#foundation-results')).toContainText('Minimum-norm');
 await page.getByRole('button',{name:'SVD directions',exact:false}).click();
 await expect(page.locator('#foundation-results')).toContainText('Positive singular values');
 await page.getByRole('button',{name:'Direction 2',exact:true}).click();
 await expect(page.locator('[data-studio-object="sv:1"].studio-linked')).toHaveCount(2);
});
test('Practice diagnoses a dimension mistake and asks a fresh question',async({page})=>{
 await page.goto('/#foundation/arena');
 await page.locator('#foundation-quiz-topic').selectOption('fundamental');
 await page.getByLabel('Numerical answer').fill('3');
 await page.getByRole('button',{name:'Submit answer'}).click();
 await expect(page.getByText('You subtracted rank from the other ambient dimension.',{exact:false})).toBeVisible();
 await expect(page.locator('.studio-dimensions')).toContainText('Output · m = 4');
 await page.getByRole('button',{name:'Try a different matrix'}).click();
 await expect(page.getByText(/Find the left nullity/)).toBeVisible();
 await expect(page.locator('.studio-diagnosis')).toHaveCount(0);
});
test('Small screens switch panels without resetting the matrix',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/#foundation/matrices');
 const scene=page.locator('#foundation-scenes');
 await expect(scene).toBeVisible();
 const tabs=page.getByRole('group',{name:'Workspace panel'});
 await tabs.getByRole('button',{name:'Controls'}).click();
 await expect(scene).toBeHidden();
 await edit(page.getByLabel('A row 1 column 1'),'3');
 await tabs.getByRole('button',{name:'Explanation'}).click();
 await expect(page.locator('#foundation-results')).toBeVisible();
 await tabs.getByRole('button',{name:'Controls'}).click();
 await expect(page.getByLabel('A row 1 column 1')).toHaveValue('3');
 await page.goto('/#foundation/journey');
 await expect(page.getByRole('heading',{name:/How many directions/})).toBeVisible();
 await page.screenshot({path:'test-results/studio-mobile.png'});
});
test('A rank drop reveals a newly lost direction',async({page})=>{
 await page.goto('/#foundation/rank');
 await page.getByRole('slider',{name:'Controlled rank'}).fill('1');
 await expect(page.locator('#studio-rank-change')).toContainText('Numerical rank 2 → 1');
 await expect(page.locator('#studio-rank-change')).toContainText('now maps to zero');
 await expect(page.locator('[data-studio-object^="null:"].studio-linked')).toHaveCount(1);
});

test('Exact manual mode preserves rational operands and quoted values survive saving',async({page})=>{
 await page.goto('/#foundation/elimination');
 await page.getByLabel('Matrix preset').selectOption('shear');
 await edit(page.getByLabel('A row 1 column 1'),'1/3');
 await page.getByRole('checkbox',{name:/Exact fractions/}).check();
 await page.locator('#foundation-manual summary').click();
 await page.getByLabel('Elementary operation').selectOption('scale');
 await page.getByLabel('Operation factor').fill('1/3');
 await page.getByRole('button',{name:'Apply operation'}).click();
 await expect(page.getByRole('table',{name:'After'})).toContainText('1/9');
 await page.getByRole('button',{name:'Save experiment',exact:true}).click();
 await page.locator('#foundation-save-form input').fill('Exact fraction experiment');
 await page.locator('#foundation-save-form button').click();
 await page.getByRole('link',{name:'Saved experiments',exact:true}).click();
 await page.getByRole('button',{name:'Open',exact:true}).first().click();
 await expect(page.getByRole('table',{name:'Current elimination frame'})).toContainText('1/3');
});

