export const returnKey='wimm-wallet-return-minutes-v1';
export function returnMinutes(raw) {
  return ['0','1','2','5','10'].includes(raw) ? Number(raw) : 2;
}
export function canReturn(minutes, mainExists, id, blocked) {
  return minutes>0 && mainExists && id!=='main' && !blocked;
}
export function dailyExpenses(entries,day) {
  return entries.filter(e=>e.date===day && e.kind==='expense' && !e.budgetTopUp &&
    !e.budgetAdjustment && e.budgetDelta===undefined && !e.transferId && !e.transfer)
    .sort((a,b)=>Date.parse(b.created)-Date.parse(a.created));
}
export function walletName(data,id,mainLabel,snapshot='') {
  if(!id||id==='main')return mainLabel;
  return data.categoryBudgets?.find(b=>b.id===id)?.name || snapshot ||
    data.budgetHistory?.find(b=>b.budgetId===id)?.name || '#'+id;
}
export function walletSignature(data,id) {
  const w=id==='main'?data.budget:data.categoryBudgets?.find(b=>b.id===id);
  return JSON.stringify([id,w?.name,w?.currency,w?true:false]);
}
