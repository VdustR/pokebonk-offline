import assert from 'node:assert/strict';
import type {Page} from 'playwright-core';

export async function checkOfflineFriends(page:Page):Promise<void> {
  // Returning to the main menu increments the upstream Ideas-button badge
  // display counter; verify every other storage entry stays unchanged.
  const readStorage=()=>page.evaluate(()=>{
    const entries=Object.entries({...localStorage}).filter(([key])=>key!=='pb.ideas.shown'&&key!=='pb.ideas.seen').sort(([a],[b])=>a.localeCompare(b));
    return JSON.stringify(entries);
  });
  const storage=await readStorage();
  await page.getByRole('button',{name:'好友',exact:true}).click();
  await page.getByRole('heading',{name:'好友功能僅適用線上版',exact:true}).waitFor();
  assert.match(await page.locator('body').innerText(),/你的遊戲進度仍保留在此裝置/);
  assert.doesNotMatch(await page.locator('body').innerText(),/undefined/);
  assert.equal(await page.locator('.fr-list,.fr-add,.bd-search').count(),0);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'好友',exact:true}).waitFor();
  assert.equal(await readStorage(),storage,'Friends navigation must preserve all local storage');
}
