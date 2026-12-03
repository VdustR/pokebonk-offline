import type {Page} from 'playwright-core';
import assert from 'node:assert/strict';

export async function checkAppearanceAssets(page:Page) {
  await page.locator('.mm-item').filter({hasText:'排行榜'}).click();
  await page.locator('.bd-me-av').click();
  const appearanceTabs=page.locator('.cc-card .cc-rail .cc-ri');
  await appearanceTabs.first().waitFor({state:'visible'});
  assert.equal(await appearanceTabs.count(),9);
  for(let index=0;index<9;index++) {
    await appearanceTabs.nth(index).click();
    if(index===1) {
      // The pinned research catalog exposes 17 type frames, 2 mon frames and top100.
      const uniqueFrames=(selector:string)=>page.locator(selector).evaluateAll(images=>new Set(images.map(image=>image instanceof HTMLImageElement?image.src:'')).size);
      assert.equal(await uniqueFrames('.cc-card .cc-main .av-frame[src*="/type-"]'),17);
      assert.equal(await uniqueFrames('.cc-card .cc-main .av-frame[src*="/mon-"]'),2);
      assert.equal(await uniqueFrames('.cc-card .cc-main .av-frame[src*="/top100.png"]'),1);
    }
    await decodeAppearanceImages(page);
    await page.locator('.cc-card .lk-bg-pic').evaluateAll(async backgrounds=>{
      await Promise.all(backgrounds.map(async element=>{
        const background=getComputedStyle(element).backgroundImage;
        for(const match of background.matchAll(/url\(["']?(.*?)["']?\)/g)) {
          const url=match[1];if(!url)throw new Error('Empty appearance background URL');
          const image=new Image();image.src=url;await image.decode();
          if(!image.naturalWidth)throw new Error('Undecoded appearance background: '+url);
        }
      }));
    });
    if(index===1)await page.screenshot({path:'evidence/electron-appearance-frames.png'});
  }
  await page.locator('.cc-card').getByRole('button',{name:'取消',exact:true}).click();
  await page.getByRole('button',{name:'Esc 返回',exact:true}).click();
}

export async function decodeAppearanceImages(page:Page) {
  // Palette-generated portraits start hidden without src. decode() rejects that
  // valid pending state, so wait for the producer to assign its image first.
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.cc-card img, .lk-card img')).every(image=>
    image instanceof HTMLImageElement && Boolean(image.getAttribute('src')) && getComputedStyle(image).visibility!=='hidden'
  ),null,{timeout:30000});
  // The picker contains clipped lazy layers that scrolling cannot reveal.
  // Request every rendered image explicitly in the smoke test.
  await page.locator('.cc-card img, .lk-card img').evaluateAll(async images=>{
    await Promise.all(images.map(async image=>{
      if(!(image instanceof HTMLImageElement))throw new Error('Invalid appearance image');
      if(!image.complete)image.loading='eager';
      let timer:number|undefined;
      try {
        await Promise.race([
          image.decode(),
          new Promise<never>((_,reject)=>{timer=window.setTimeout(()=>reject(new Error('Image decode deadline exceeded')),30000);})
        ]);
      } catch(error){throw new Error('Undecoded appearance image: '+image.src,{cause:error});}
      finally {window.clearTimeout(timer);}
      if(!image.naturalWidth)throw new Error('Undecoded appearance image: '+image.src);
    }));
  });
}
