import { test, expect } from '@playwright/test';
async function fixture(page, { signedIn = true, hasProfile = true, failSave = false } = {}) {
  let profile = hasProfile ? {id:7,player:'Test Player',score:5} : null;
  const writes=[];
  await page.addInitScript(({ signedIn }) => {
    if (signedIn) localStorage.setItem('strapi_jwt','browser-fixture-only');
    const client={
      initialize:async()=>({sessionMode:'shared',authMethods:['google']}),
      restore:async()=>localStorage.getItem('strapi_jwt')?{id:42,username:'test-account'}:null,
      headers:async()=>localStorage.getItem('strapi_jwt')?{Authorization:'Bearer '+localStorage.getItem('strapi_jwt')}:{},
      storageKey:()=>'strapi_jwt',
      logout:async()=>localStorage.removeItem('strapi_jwt'),
      completeGoogle:async()=>{throw new Error('Sign-in expired. Please start again.');}
    };
    window.SharedAccounts={create:()=>client,mount:element=>{const button=document.createElement('button');button.type='button';button.textContent='Continue with Google';element.replaceChildren(button);return {destroy:()=>button.remove()};}};
  }, { signedIn });
  await page.route('https://api.jaimegonzalezjr.com/simongames**', async route => {
    const request=route.request();
    if (request.method()==='GET') return route.fulfill({json:request.url().includes('portfolioUserId')?(profile?[profile]:[]):[...(profile?[profile]:[]),{id:8,player:'Second Player',score:3}]});
    if (request.method()==='POST') {profile={id:7,player:request.postDataJSON().player,score:0};return route.fulfill({status:201,json:profile});}
    const body=request.postDataJSON();writes.push(body);
    if(failSave)return route.fulfill({status:503,json:{error:'Unavailable'}});
    profile={...profile,score:Math.max(profile.score,body.score)};
    return route.fulfill({json:profile});
  });
  return writes;
}
async function completeFirstRound(page) {
  await page.evaluate(()=>{window.lit=[];new MutationObserver(records=>{if(document.body.dataset.phase!=='watching')return;for(const record of records)if(record.target.classList.contains('is-lit')&&!record.oldValue.includes('is-lit'))window.lit.push(record.target.dataset.pad);}).observe(document.getElementById('board'),{subtree:true,attributes:true,attributeFilter:['class'],attributeOldValue:true});});
  await page.getByRole('button',{name:'Start a game',exact:true}).click();
  await expect(page.locator('body')).toHaveAttribute('data-phase','input');
  const pad=await page.evaluate(()=>window.lit[0]);
  await page.keyboard.press(String(['green','red','yellow','blue'].indexOf(pad)+1));
  await expect(page.locator('#score')).toHaveText('01');
}
test('restores the shared session, saves rounds and shows leaderboard without another login',async({page})=>{
  const writes=await fixture(page);await page.goto('/');
  await expect(page.getByRole('button',{name:'Test Player',exact:true})).toBeVisible();
  await expect(page.locator('#saved-score')).toHaveText('Your saved best: 5 completed rounds.');
  await completeFirstRound(page);
  await expect.poll(()=>writes.length).toBe(1);expect(writes[0]).toEqual({score:1});
  await expect(page.locator('#saved-score')).toHaveText('Saved best: 5 completed rounds.');
  await page.getByRole('button',{name:'Leaderboard',exact:true}).click();
  await expect(page.getByRole('cell',{name:'Test Player · You'})).toBeVisible();
  await page.getByRole('button',{name:'Close leaderboard'}).click();
  await page.getByRole('button',{name:'Test Player',exact:true}).click();
  await page.getByRole('button',{name:'Sign out',exact:true}).click();
  expect(await page.evaluate(()=>localStorage.getItem('strapi_jwt'))).toBeNull();
  await expect(page.getByRole('button',{name:'Continue with Google'})).toBeVisible();
});
test('guest play makes no score writes and account dialogs do not consume number input',async({page})=>{
  const writes=await fixture(page,{signedIn:false});await page.goto('/');await completeFirstRound(page);expect(writes).toEqual([]);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByRole('button',{name:'Continue with Google'})).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-phase','idle');await page.keyboard.press('1');await expect(page.locator('body')).toHaveAttribute('data-phase','idle');
});
test('new shared-account player chooses a name before starting a scored run',async({page})=>{
  await fixture(page,{hasProfile:false});await page.goto('/');await page.getByRole('button',{name:'Your account',exact:true}).click();
  await page.getByLabel('Leaderboard name').fill('Player 1234');await page.getByRole('button',{name:'Create player',exact:true}).click();
  await expect(page.getByRole('button',{name:'Player 1234',exact:true})).toBeVisible();
  await expect(page.locator('#account-message')).toContainText('Start a new game');
});
test('save failures preserve guest best and offer retry',async({page})=>{
  await fixture(page,{failSave:true});await page.goto('/');await expect(page.getByRole('button',{name:'Test Player',exact:true})).toBeVisible();await completeFirstRound(page);
  await expect(page.getByRole('button',{name:'Retry saving score'})).toBeVisible();await expect(page.locator('#saved-score')).toContainText('Scores are unavailable');await expect(page.locator('#best')).toHaveText('01');
});
test('OAuth errors are shown in the game after clearing sensitive query parameters',async({page})=>{
  await fixture(page,{signedIn:false});await page.goto('/?state=invalid&access_token=browser-fixture-only');
  await expect(page.locator('#account-message')).toContainText('Sign-in expired');expect(new URL(page.url()).search).toBe('');
});
test('the board favicon is served by this project',async({page,request})=>{
  await fixture(page,{signedIn:false});await page.goto('/');const icon=page.locator('link[rel="icon"][type="image/svg+xml"]');await expect(icon).toHaveAttribute('href','favicon.svg?v=1.1.0');const response=await request.get('/favicon.svg');expect(response.status()).toBe(200);expect(await response.text()).toContain('#83f3a4');expect((await request.get('/favicon.ico')).status()).toBe(200);
});

test('a shared-session change replaces a pending restore without mixing account and profile', async ({ page }) => {
  await fixture(page);
  await page.addInitScript(() => {
    const client = window.SharedAccounts.create();
    const key = 'strapi_jwt:simon';
    localStorage.setItem(key, 'account-a');
    client.storageKey = () => key;
    client.headers = async () => ({ Authorization: `Bearer ${localStorage.getItem(key)}` });
    let first = true;
    window.restoreCalls = 0;
    client.restore = async () => {
      window.restoreCalls++;
      const token = localStorage.getItem(key);
      if (first) {
        first = false;
        window.restoreStarted = true;
        await new Promise(resolve => { window.releaseRestore = resolve; });
      }
      return token === 'account-a' ? { id: 1 } : { id: 2 };
    };
  });
  const reads = [];
  await page.route('https://api.jaimegonzalezjr.com/simongames**', async route => {
    reads.push({ url: route.request().url(), authorization: route.request().headers().authorization });
    const id = route.request().headers().authorization === 'Bearer account-a' ? 1 : 2;
    await route.fulfill({ json: [{ id: id * 10, player: `Player ${id}`, score: 0 }] });
  });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => Boolean(window.restoreStarted))).toBe(true);
  await page.evaluate(() => {
    localStorage.setItem('strapi_jwt:simon', 'account-b');
    window.dispatchEvent(new StorageEvent('storage', { key: 'strapi_jwt:simon' }));
  });
  await expect(page.locator('#open-account')).toHaveText('Player 2');
  await page.evaluate(() => window.releaseRestore());
  await expect.poll(() => page.evaluate(() => window.restoreCalls)).toBe(3);
  const owner = await page.evaluate(async () => (await import('/src/accounts-ui.js?v=1.1.0')).accountAtStart());
  expect(owner).toMatchObject({ userId: 2, profileId: 20 });
  expect(reads.length).toBeGreaterThan(0);
  for (const read of reads) {
    expect(read.url).toContain('portfolioUserId=2');
    expect(read.authorization).toBe('Bearer account-b');
  }
});

test('a profile creation response after logout cannot restore the old player', async ({ page }) => {
  await fixture(page, { hasProfile: false });
  let releaseCreate;
  let createStarted = false;
  await page.route('https://api.jaimegonzalezjr.com/simongames', async route => {
    if (route.request().method() !== 'POST') return route.fallback();
    createStarted = true;
    await new Promise(resolve => { releaseCreate = resolve; });
    await route.fulfill({ status: 201, json: { id: 7, player: 'Old Player', score: 0 } });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Your account', exact: true }).click();
  await page.getByLabel('Leaderboard name').fill('Old Player');
  await page.getByRole('button', { name: 'Create player', exact: true }).click();
  await expect.poll(() => createStarted).toBe(true);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.locator('#open-account')).toHaveText('Sign in');
  releaseCreate();
  await expect(page.locator('#create-player button')).toBeEnabled();
  await expect(page.locator('#account-message')).toHaveText('Signed out of the shared game session.');
  expect(await page.evaluate(async () => (await import('/src/accounts-ui.js?v=1.1.0')).accountAtStart())).toBeNull();
  await expect(page.locator('#saved-score')).toContainText('Guest scores');
});
