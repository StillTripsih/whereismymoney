import {useLayoutEffect,useRef} from 'react';
import {groupMoney} from '@/lib/money-edit';
import {moneyController} from '@/lib/amount-input';
import type {Currency} from '@/lib/finance';
import {tr} from '@/lib/i18n';

export function useMoneyField(value:string, currency:Currency, change:(s:string)=>void,
  error:(s:string)=>void, decimal=currency!=='THB', fractional=false) {
  const ref=useRef<HTMLInputElement>(null);
  const state=useRef<ReturnType<typeof moneyController>|null>(null);
  const controller=state.current??(state.current=moneyController());
  useLayoutEffect(()=>controller.sync(value),[value,controller]);
  const commit=(s:string)=>{error('');change(s)};
  const onKey=(key:string)=>{
    const el=ref.current;
    if(!el||el.disabled)return;
    try {controller.press(el,key,currency,decimal,fractional,commit)}
    catch(e){error(tr((e as Error).message))}
  };
  function input(el:HTMLInputElement){
    try {controller.native(el,decimal,commit)}
    catch(e){el.value=value;controller.sync(value);error(tr((e as Error).message))}
  }
  return {ref,onKey,input,capture:controller.capture};
}

export function AmountDisplay({text,currency,field,disabled=false}:{
  text:string;currency:Currency;field:ReturnType<typeof useMoneyField>;disabled?:boolean
}){
  return <div className="wimm-value">
    <input type="text" ref={field.ref} data-money-edit="" dir="ltr" disabled={disabled}
      inputMode="none" autoComplete="off" spellCheck={false} placeholder="0"
      aria-label={tr('Редактировать сумму')} aria-description={groupMoney(text)+' '+currency}
      value={text} onChange={e=>field.input(e.currentTarget)}
      onSelect={e=>field.capture(e.currentTarget)} onBlur={e=>field.capture(e.currentTarget)}/>
    <small>{currency}</small>
  </div>
}
