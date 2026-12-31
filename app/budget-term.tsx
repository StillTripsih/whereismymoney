import {tr} from '@/lib/i18n';
import {useState,type ReactNode} from 'react';
export function BudgetTerm({value,onChange,children}:{value:boolean;onChange:(v:boolean)=>void;children:ReactNode}){return <div className="budget-term"><div className="budget-term-tabs" role="group" aria-label={tr('Срок бюджета')}><button aria-pressed={value} onClick={()=>onChange(true)}>{tr('Без срока')}</button><button aria-pressed={!value} onClick={()=>onChange(false)}>{tr('На период')}</button></div><div className={'budget-term-details '+(value?'':'is-open')} inert={value}><div>{children}</div></div></div>}
