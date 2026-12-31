import {groupMoney} from '@/lib/money-edit';
import {amountEntryValue} from '@/lib/amount-entry';
import {useState,type CSSProperties} from 'react';import {Check} from 'lucide-react';import {MoneyDialog} from './money-dialog';import {AmountDisplay,useMoneyField} from './amount-display';import {AmountKeypad} from './amount-keypad';import type {Currency} from '@/lib/finance';
import {tr} from '@/lib/i18n';
export function BudgetAmount({value,currency,onChange,allowNegative=true,allowZero=false,fractional=false,label=tr('Сумма'),compact=false,trigger,integer=false}:{integer?:boolean;trigger?:import('react').ReactNode;value:string;currency:Currency;onChange:(value:string)=>void;allowNegative?:boolean;allowZero?:boolean;fractional?:boolean;label?:string;compact?:boolean}){
const [open,setOpen]=useState(false),[draft,setDraft]=useState(value),[error,setError]=useState('');
const decimal=!integer&&(fractional||currency!=='THB');
const field=useMoneyField(draft,currency,setDraft,setError,decimal,fractional);
function confirm(){try{const parsed=amountEntryValue(draft,currency,{fractional,allowNegative,allowZero});const n=integer?Math.round(parsed):parsed;onChange(String(n));setOpen(false)}catch(e:any){setError(tr(e.message))}}
return <><button type="button" data-direct-action="true" className={"budget-amount-display"+(compact?" amount-field":"")} aria-label={label} aria-haspopup={trigger?"dialog":undefined} aria-expanded={trigger?open:undefined} onClick={()=>{setDraft(integer?String(Math.round(Number(value)||0)):value);setError('');setOpen(true)}}>{trigger||<span style={{'--amount-label-size':'clamp(14px, '+Math.min(14,76/Math.max(1,(value||'0').length))+'vw, 60px)',fontSize:'var(--amount-label-size)'} as CSSProperties}>{groupMoney(integer?String(Math.round(Number(value)||0)):value||'0')}</span>}</button>{open&&<MoneyDialog title={label} back={()=>setOpen(false)}>
 <div className="money-line">
   <AmountDisplay text={draft} currency={currency} field={field}/>
   <button type="button" data-direct-action="true" className="primary save-circle" aria-label={tr('Подтвердить выбор')} onClick={confirm}><Check/></button>
 </div>
 <AmountKeypad currency={currency} decimal={decimal} onKey={field.onKey}/>
 {error&&<p className="error" role="alert">{error}</p>}
</MoneyDialog>}</>
}
