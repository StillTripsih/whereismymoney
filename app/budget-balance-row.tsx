import {cloneElement,isValidElement,type ReactNode,type ReactElement} from 'react';
import {Plus} from 'lucide-react';
import {tr} from '@/lib/i18n';
export function BudgetBalanceRow({children,currency,onTopUp,disabled=false}:{children:ReactNode;currency:ReactNode;onTopUp?:()=>void;disabled?:boolean}){
 return <div className="budget-balance-row"><div className="budget-balance-value">{isValidElement(children)?cloneElement(children as ReactElement<{currencyControl?:ReactNode}>,{currencyControl:currency}):children}</div></div>;
}
