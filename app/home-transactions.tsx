import {walletText} from './wallet-controls';
import {dailyExpenses} from '@/lib/wallet-policy';
import type {ReactNode} from 'react';
import {today,shiftDate,type Entry,type Category} from '@/lib/finance';
import {tr} from '@/lib/i18n';
export function HomeTransactions({entries,categories,render}:{entries:Entry[];categories:Category[];render:(rows:Entry[])=>ReactNode}){
const day=today(),yesterday=shiftDate(day,-1),sorted=[...dailyExpenses(entries,day),...dailyExpenses(entries,yesterday)];
return <section className="home-transactions">{[day,yesterday].map((date,i)=><section key={date} className={i?'home-day yesterday':'home-day'}><h2>{tr(i?'Вчера':'Сегодня')}<span className="allWallets"> · {walletText(5)}</span></h2>{sorted.some(e=>e.date===date)?render(sorted.filter(e=>e.date===date)):<div className="empty-day">{tr('Нет трат')}</div>}</section>)}</section>;
}