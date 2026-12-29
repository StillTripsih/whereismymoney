// Requires an existing Playwright + WebKit installation. No production URL accepted.
// Build old and new into separate clean directories with VITE_BASE_PATH=/whereismymoney/.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { webkit } from 'playwright';
const [oldDir,newDir]=process.argv.slice(2).map(s=>resolve(s));
assert(oldDir&&newDir&&oldDir!==newDir);
let root=oldDir,offlineMode=false,last;
const prefix='/whereismymoney/';
const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
  try{
    if(offlineMode)return req.socket.destroy();const path=new URL(req.url,'http://localhost').pathname;
    assert(path.startsWith(prefix));
    const file=resolve(root,path.slice(prefix.length)||'index.html');
    assert(file.startsWith(root+sep));
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(body);
  }catch{res.writeHead(404);res.end()}
});
const browser=await webkit.launch();
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port+prefix;
const fixture={"schema":1,"revision":17,"categories":[{"id":"cat-0","name":"Продукты в магазинах","icon":0,"archived":false},{"id":"cat-1","name":"Кафе и рестораны","icon":1,"archived":false},{"id":"cat-2","name":"Аренда жилья","icon":2,"archived":false},{"id":"cat-3","name":"Коммунальные платежи","icon":3,"archived":false},{"id":"cat-4","name":"Мотобайк","icon":4,"archived":false},{"id":"cat-5","name":"Бензин","icon":5,"archived":false},{"id":"cat-6","name":"Виза","icon":6,"archived":false},{"id":"cat-7","name":"Медицина","icon":7,"archived":false},{"id":"cat-8","name":"Уход за собой","icon":8,"archived":false},{"id":"cat-9","name":"Подарки","icon":9,"archived":false},{"id":"cat-10","name":"Связь и интернет","icon":10,"archived":false},{"id":"cat-11","name":"Спорт и хобби","icon":11,"archived":false},{"id":"cat-12","name":"Одежда","icon":12,"archived":false},{"id":"cat-13","name":"Свидания","icon":13,"archived":false},{"id":"cat-14","name":"Путешествия и приключения","icon":14,"archived":false},{"id":"cat-15","name":"Разное","icon":15,"archived":false},{"id":"cat-16","name":"Алкоголь","icon":16,"archived":false},{"id":"cat-17","name":"Товары для дома","icon":17,"archived":false},{"id":"cat-fun","name":"Развлечения","icon":16,"archived":false},{"id":"cat-unknown","name":"Неопознано","icon":15,"archived":false}],"entries":[{"date":"2026-01-12","category":"cat-0","kind":"expense","rates":{"THB":1,"USD":34,"UAH":0.8,"source":"manual","date":"2026-01-12"},"note":"test","group":"one","created":"2026-01-12T01:10:00.000Z","id":"pre-wallet","amount":46,"currency":"THB"},{"date":"2026-01-12","category":"cat-0","kind":"expense","rates":{"THB":1,"USD":34,"UAH":0.8,"source":"manual","date":"2026-01-12"},"note":"test","group":"two","created":"2026-01-12T01:10:00.000Z","id":"fx","amount":4.25,"currency":"USD","budgetId":"travel"},{"date":"2026-01-11","category":"cat-0","kind":"expense","rates":{"THB":1,"USD":34,"UAH":0.8,"source":"manual","date":"2026-01-12"},"note":"test","group":"three","created":"2026-01-11T03:42:00.000Z","id":"y","amount":85,"currency":"UAH","budgetId":"travel"},{"date":"2026-01-12","category":"cat-0","kind":"income","rates":{"THB":1,"USD":34,"UAH":0.8,"source":"manual","date":"2026-01-12"},"note":"test","group":"four","created":"2026-01-12T01:10:00.000Z","id":"adj","amount":10,"budgetTopUp":true,"budgetDelta":-10,"budgetAdjustment":"subtract","currency":"USD","budgetId":"travel"},{"date":"2026-01-12","category":"cat-0","kind":"income","rates":{"THB":1,"USD":34,"UAH":0.8,"source":"manual","date":"2026-01-12"},"note":"test","group":"five","created":"2026-01-12T01:10:00.000Z","id":"credit","amount":32,"currency":"THB"}],"rates":{"THB":1,"USD":34,"UAH":0.8,"source":"manual","date":"2026-01-12"},"savings":{"THB":3400,"USD":90,"UAH":510},"savingsDate":"","display":"THB","rateProvider":"manual","language":"ru","savingsCheckpoint":"2026-01-12T00:00:00.000Z","budget":{"start":"2026-01-12","end":"2026-01-18","amount":2100,"policy":"spread","currency":"THB","quick":[]},"categoryBudgets":[{"start":"2026-01-12","end":"2026-01-18","amount":300,"policy":"spread","currency":"USD","quick":[],"id":"travel","name":"Travel","categories":[]}],"rateHistory":[{"rates":{"THB":1,"USD":34,"UAH":0.8,"source":"manual","date":"2026-01-12"},"updated":"2026-01-12T01:10:00.000Z"}],"budgetHistory":[{"id":"init","budgetId":"travel","currency":"USD","name":"Travel","amount":300,"created":"2026-01-12T01:10:00.000Z","rates":{"THB":1,"USD":34,"UAH":0.8,"source":"manual","date":"2026-01-12"}}],"dailyBudgetPlans":[{"budgetId":"main","amount":300,"date":"2026-01-12","currency":"THB"},{"budgetId":"travel","amount":42.85,"date":"2026-01-12","currency":"USD"}]};
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date());
const shift=n=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const seed=JSON.parse(JSON.stringify(fixture).replaceAll('2026-01-18','@end@').replaceAll('2026-01-11','@prev@').replaceAll('2026-01-12',day).replaceAll('@end@',shift(6)).replaceAll('@prev@',shift(-1)));
const read=(page,key='state')=>page.evaluate(key=>new Promise((ok,fail)=>{
 const req=indexedDB.open('where-is-my-money',1);
 req.onerror=()=>fail(req.error);
 req.onsuccess=()=>{
   const db=req.result,r=db.transaction('ledger').objectStore('ledger').get(key);
   r.onsuccess=()=>{db.close();ok(r.result)}; r.onerror=()=>fail(r.error)
 };
}),key);
async function tapKey(scope,key){
 const button=scope.locator('[data-key="'+key+'"]');
 await button.scrollIntoViewIfNeeded();
 const ok=await button.evaluate(b=>{
   const r=b.getBoundingClientRect();
   return r.width>=44&&r.height>=44&&[.25,.5,.75].every(x=>[.25,.5,.75].every(y=>
     b.contains(document.elementFromPoint(r.left+x*r.width,r.top+y*r.height))));
 });
 assert(ok,'Occlusion or small hit target '+key);
 await button.tap();
}
async function checkKeys(scope,decimal){
 const input=scope.locator('[data-money-edit]');
 for(const key of '0123456789÷×−+⌫='+(decimal?'.':'')){
   await input.fill('24');
   await input.evaluate(el=>el.setSelectionRange(1,1));
   await tapKey(scope,key);
   const expected=key==='='?'24':key==='⌫'?'4':'2'+({'÷':'/','×':'*','−':'-'}[key]||key)+'4';
   assert.equal(await input.inputValue(),expected);
   assert.equal(await input.evaluate(el=>el.selectionStart),key==='⌫'?0:2);
 }
 await input.fill('12345');
 await input.evaluate(el=>el.setSelectionRange(1,4));
 await tapKey(scope,'8');assert.equal(await input.inputValue(),'185');
 await input.tap({position:{x:6,y:20}});
 await tapKey(scope,'7');assert.equal(await input.inputValue(),'7185');
 if(decimal){await input.fill('1 234,55');assert.equal(await input.inputValue(),'1234.55')}
}
try{
 for(const [width,height,dpr] of [[320,568,2],[390,844,3],[430,932,3],[844,390,3]]){
   root=oldDir;
   const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,
     deviceScaleFactor:dpr,locale:'ru-RU',timezoneId:'Asia/Bangkok',reducedMotion:width===320?'reduce':'no-preference'});
   const page=last=await context.newPage();
   page.setDefaultTimeout(10000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);
   await page.locator('.quick-expense').waitFor();
   // Localhost auto-registration is disabled in WIMM. Enable only in this ephemeral origin.
   await page.evaluate(async state=>{
     await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
     await navigator.serviceWorker.ready;
     await new Promise((ok,fail)=>{
       const req=indexedDB.open('where-is-my-money',1);
       req.onerror=()=>fail(req.error);
       req.onsuccess=()=>{
         const db=req.result,tx=db.transaction('ledger','readwrite');
         tx.objectStore('ledger').put(state,'state');
         tx.oncomplete=()=>{db.close();ok()};tx.onabort=()=>fail(tx.error);
       };
     });
   },seed);
   await page.reload();
   await page.locator('.budget-number').waitFor();
   assert.deepEqual(await read(page),seed);
   const cache=()=>page.evaluate(async()=> (await caches.keys()).filter(k=>k.startsWith('wimm-')));
   const before=await cache();assert.equal(before.length,1);
   const nav=name=>page.locator('nav.bottom-nav').getByRole('button',{name,exact:true}).tap();
   await nav('Ещё');
   root=newDir;
   await page.locator('.update-section button').tap();
   await page.waitForURL(/app_update=/);
   await page.locator('.quick-expense .wimm-pad').waitFor();
   assert.deepEqual((await read(page,'backup:before-update')).state,seed);
   assert.notDeepEqual(await cache(),before);
   for(const offline of [true,false]){
     offlineMode=offline;await page.reload();console.log(width,'server offline',offline);
     await page.locator('.quick-expense .wimm-pad').waitFor();
     assert.deepEqual(await read(page),seed);
   }
   await nav('Ещё');await page.locator('.setting-data').tap();
   const download=page.waitForEvent('download');
   await page.getByLabel('Экспорт JSON',{exact:true}).tap();
   const bytes=await readFile(await (await download).path());
   assert.deepEqual(JSON.parse(bytes),seed);
   await page.locator('.page-screen .back-button').tap();
   await nav('Сбережения');
   await page.locator('.account-wallet-row').filter({hasText:'Travel'}).locator('button').first().tap();
   const trigger=page.locator('.balance-centered .budget-amount-display').first();
   await trigger.tap();
   const modal=page.locator('dialog.money-dialog');
   await modal.screenshot({path:'work/modal-'+width+'.png',scale:'css'});await checkKeys(modal,false);console.log('modal ok');
   await modal.locator('header button').tap();
   assert.deepEqual(await read(page),seed);
   await trigger.tap();await modal.locator('input').fill('310');
   await modal.locator('.save-circle').tap();
   assert.match(await trigger.innerText(),/310/);
   await page.locator('.budget-screen .back-button').tap();
   assert.deepEqual(await read(page),seed);
   await nav('Главная');
   await page.locator('.home-top .budget-picker-trigger').first().tap();
   await page.locator('.budget-select-options button').filter({hasText:'Travel'}).tap();
   const quick=page.locator('.quick-expense');
   await page.locator('.home-budget-name').filter({hasText:'Travel'}).waitFor();await page.screenshot({path:'work/quick-'+width+'.png',scale:'css'});await checkKeys(quick,true);console.log('quick ok');
   await quick.locator('input[data-money-edit]').fill('7,25');
   await quick.locator('.save-circle').tap();
   await page.waitForFunction(()=>document.querySelector('.quick-expense [data-money-edit]')?.value==='');
   const changed=await read(page);
   assert.deepEqual(changed.entries.slice(0,-1),seed.entries);
   assert.equal(changed.entries.at(-1).amount,7.25);
   assert.equal(changed.entries.at(-1).budgetId,'travel');
   await nav('Ещё');await page.locator('.setting-data').tap();
   const picker=page.waitForEvent('filechooser');await page.getByLabel('Импорт данных',{exact:true}).tap();
   await (await picker).setFiles({name:'test.json',mimeType:'application/json',buffer:bytes});
   await page.locator('.app-dialog .save-circle').tap();
   await page.locator('.app-dialog').waitFor({state:'hidden'});
   const restored=await read(page);
   assert.deepEqual(restored,{...seed,revision:changed.revision+1});
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,dpr);await context.close();
 }
}catch(e){console.error(e);await last?.screenshot({path:'work/failed-webkit.png'});process.exitCode=1}finally{server.closeAllConnections();server.close();await browser.close()}
