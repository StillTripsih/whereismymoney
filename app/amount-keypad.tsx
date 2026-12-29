import {tr} from '@/lib/i18n';
import type {Currency} from '@/lib/finance';
export function AmountKeypad({currency,onKey,decimal=currency!=='THB',disabled=false}:{
  currency:Currency;onKey:(key:string)=>void;signed?:boolean;decimal?:boolean;disabled?:boolean
}){
  const keys=['7','8','9','÷','4','5','6','×','1','2','3','−','0','⌫','=','+'];
  if(decimal) keys.push('.');
  return <div className="wimm-pad">
    {keys.map(key=><button type="button" data-direct-action="true" data-key={key}
      key={key} disabled={disabled}
      aria-label={key==='⌫'?tr('Удалить цифру'):key==='.'?tr('Десятичный разделитель'):key}
      onMouseDown={e=>e.preventDefault()} onClick={()=>onKey(key)}>{key}</button>)}
  </div>
}
