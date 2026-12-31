import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyExpenses,returnMinutes,canReturn,walletName,walletSignature} from '../lib/wallet-policy';
import {appendEntries,loadState} from '../lib/storage';

test('feed uses original units across wallets and ignores corrections and transfers',()=>{
  const a={id:'legacy',kind:'expense',date:'2026-02-10',amount:3.04,currency:'USD',created:'2026-02-10T00:00:00Z'};
  const b={...a,id:'other',budgetId:'travel',currency:'UAH',amount:10,created:'2026-02-10T02:22:00Z'};
  const records=[a,b,{...b,transferId:'pair'},{...a,kind:'income'},{...a,budgetAdjustment:'subtract'},
    {...a,budgetTopUp:true},{...b,date:'2026-02-09'}];
  const original=JSON.stringify(records);
  assert.deepEqual(dailyExpenses(records,a.date),[b,a]);
  assert.equal(JSON.stringify(records),original);
  assert.equal(walletName({},undefined,'Main'),'Main');
  assert.equal(walletName({},'old','Main','Archive'),'Archive');
  assert.equal(walletName({},'unknown','Main'),'#unknown');
});
test('wallet changes must never fall back to main during blocked or disabled states',()=>{
  assert.deepEqual([null,'0','1','2','5','10','bad'].map(returnMinutes),[2,0,1,2,5,10,2]);
  for(const args of [[2,false,'travel',false],[2,true,'main',false],[0,true,'travel',false],[2,true,'travel',true]]){
    assert.equal(canReturn(...args),false);
  }
  assert.equal(canReturn(2,true,'travel',false),true);
  const example={categoryBudgets:[{id:'a',name:'Checking',currency:'USD'}]};
  assert.notEqual(walletSignature(example,'a'),walletSignature({},'a'));
  assert.notEqual(walletSignature(example,'a'),walletSignature({categoryBudgets:[{id:'a',name:'Checking',currency:'EUR'}]},'a'));
});
test('a stale wallet check aborts before any ledger write',async()=>{
  const first=await loadState();
  await assert.rejects(appendEntries([],()=>{throw new Error('changed wallet')}),/changed wallet/);
  assert.deepEqual(await loadState(),first);
});
