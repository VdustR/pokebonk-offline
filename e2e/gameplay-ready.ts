import type {Page} from 'playwright-core';

export async function waitForGameplay(page:Page,seconds=3,timeout=90000) {
  const deadline=Date.now()+timeout;
  for(const allowCoach of [true,false]) {
    const handle=await page.waitForFunction(({minimum,allowCoach})=>{
      const run=window.__pokebonkLocalApp?.run;
      if(!run)return null;
      const coach=allowCoach&&run.state==='play'&&document.querySelector('.tour.coach .tour-skip')?.textContent==='跳過教學';
      if(!coach&&run.state!=='paused'&&run.time<=minimum)return null;
      return {coach,ready:run.time>minimum&&run.state!=='paused',state:run.state,time:run.time,biome:run.biome?.id,focused:document.hasFocus(),visibility:document.visibilityState,pointerLocked:Boolean(document.pointerLockElement)};
    },{minimum:seconds,allowCoach},{timeout:Math.max(1,deadline-Date.now())});
    try {
      const result=await handle.jsonValue();
      if(result?.coach) {
        const tutorial=page.locator('.tour.coach');
        await tutorial.getByRole('button',{name:'跳過教學',exact:true}).click();
        await tutorial.getByRole('button',{name:'確定嗎？再點一次',exact:true}).click();
        await tutorial.waitFor({state:'hidden'});
      } else if(result?.ready)return;
      else throw new Error(`Unexpected gameplay pause: ${JSON.stringify(result)}`);
    } finally {await handle.dispose();}
  }
}
