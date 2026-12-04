import assert from 'node:assert/strict';
import type {Page} from 'playwright-core';

async function decodeScene(page:Page,selector:string) {
  const images=page.locator(selector+' img[src]');
  assert.ok(await images.count()>0,'Expected images in '+selector);
  await images.evaluateAll(async nodes=>{
    await Promise.all(nodes.map(async image=>{
      if(!(image instanceof HTMLImageElement))throw new Error('Expected scene image');
      image.loading='eager';
      await image.decode();
      if(!image.naturalWidth)throw new Error('Undecoded scene image: '+image.src);
    }));
  });
}

export async function checkSeasonPlant(page:Page) {
  await page.waitForFunction(()=>{
    const saved:unknown=JSON.parse(localStorage.getItem('pokebonk.local.profile.v1')??'null');
    if(!saved||typeof saved!=='object'||!('daycare' in saved))return false;
    const daycare=saved.daycare;
    return daycare!==null&&typeof daycare==='object'&&'plots' in daycare&&Array.isArray(daycare.plots)
      &&daycare.plots.some((p:unknown)=>p!==null&&typeof p==='object'&&'b' in p&&p.b==='zreza');
  },null,{timeout:10000});
}

export async function checkSeasonScreens(page:Page) {
  await page.locator('.mm-item').filter({hasText:'賽季通行證'}).click();
  await page.locator('.bp-head').waitFor();
  await decodeScene(page,'.bpass-body');
  await page.locator('.bp-head button').first().click();
  await page.locator('.bp-head').waitFor({state:'hidden'});
  await page.locator('.mm-item').filter({hasText:'培育屋'}).click();
  await page.locator('.dc-head').waitFor();
  await decodeScene(page,'.daycare');
  const guests=page.locator('.dc-sheet[data-title="住客"]:not(.hidden)');
  await guests.locator('header button').click();
  await guests.waitFor({state:'hidden'});
  await page.locator('.dc-dock').getByRole('button',{name:'樹果園',exact:true}).click();
  await page.locator('.dc-plot.empty').first().click();
  await checkSeasonPlant(page);
  await page.locator('.dc-head button').first().click();
  await page.locator('.dc-head').waitFor({state:'hidden'});
}
