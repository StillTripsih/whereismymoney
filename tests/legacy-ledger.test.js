import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,shiftDate,validateState,exportText,entryBudgetId} from '../lib/finance';
import {captureDailyPlans} from '../lib/budget-motion';
import {currentBudgetBalance} from '../lib/budget-balance';

function legacy(day) {
  const rates={THB:1,USD:34,UAH:0.8,source:'manual',date:day};
  const budget={start:day,end:shiftDate(day,6),amount:2100,policy:'spread',currency:'THB',quick:[]};
  const other={...budget,id:'travel',name:'Travel',amount:300,currency:'USD',categories:[]};
  const row={date:day,category:'cat-0',kind:'expense',rates,note:'test',group:'one',created:day+'T01:10:00.000Z'};
  return {...initialState(),revision:17,rates,rateProvider:'manual',language:'ru',
    savingsCheckpoint:day+'T00:00:00.000Z',savings:{THB:3400,USD:90,UAH:510},
    budget,categoryBudgets:[other],rateHistory:[{rates,updated:row.created}],
    budgetHistory:[{id:'init',budgetId:'travel',currency:'USD',name:'Travel',amount:300,created:row.created,rates}],
    dailyBudgetPlans:[{budgetId:'main',amount:300,date:day,currency:'THB'},
      {budgetId:'travel',amount:42.85,date:day,currency:'USD'}],
    entries:[
      {...row,id:'pre-wallet',amount:46,currency:'THB'},
      {...row,id:'fx',amount:4.25,currency:'USD',budgetId:'travel',group:'two'},
      {...row,id:'y',amount:85,currency:'UAH',budgetId:'travel',group:'three',date:shiftDate(day,-1),created:shiftDate(day,-1)+'T03:42:00.000Z'},
      {...row,id:'adj',amount:10,kind:'income',budgetTopUp:true,budgetDelta:-10,budgetAdjustment:'subtract',currency:'USD',budgetId:'travel',group:'four'},
      {...row,id:'credit',amount:32,kind:'income',currency:'THB',group:'five'}
    ]};
}
function verifyLegacy(day,eq) {
  const original=legacy(day);
  const raw=JSON.stringify(original,null,2);
  const compare=(state)=>{
    eq(JSON.stringify(state,null,2),raw);
    eq(currentBudgetBalance(state,state.budget,'main',day),2054);
    eq(currentBudgetBalance(state,state.categoryBudgets[0],'travel',day),285.75);
    eq(entryBudgetId(state.entries[0]),'main');
  };
  let state=validateState(JSON.parse(raw));
  compare(state);
  for(let i=0;i<3;i++){
    const restored=JSON.parse(exportText(state).split('ИСХОДНЫЕ ДАННЫЕ JSON — все поля для анализа и восстановления\n')[1]);
    state=captureDailyPlans(validateState(restored),day);
    compare(state);
  }
  return state;
}
test('schema 1 survives repeated JSON and text round trips',()=>verifyLegacy('2026-01-12',assert.equal));
