import {useId, type KeyboardEvent} from 'react';
import {money,type Currency} from '@/lib/finance';
import {categoryLabel,tr} from '@/lib/i18n';
import './radial-expenses.css';

type Row = {id:string;name:string;total:number};
type Day = {date:string;total:number;missing:number};
const colors = ['#ff343e','#d72632','#b92033','#a84553','#cb6571','#ed8392'];
export const ringColor = (index:number) => colors[index % colors.length];

function point(angle:number,radius:number) {
  return {x:160+Math.sin(angle)*radius,y:160-Math.cos(angle)*radius};
}

function activate(event:KeyboardEvent, action:()=>void) {
  if(event.key==='Enter'||event.key===' ') {
    event.preventDefault();
    action();
  }
}

export function RadialExpenses({rows,days,currency,selectedDay,category,onDay,onCategory,balance}:{rows:Row[];days:Day[];currency:Currency;selectedDay:string;category:string;onDay:(day:string)=>void;onCategory:(id:string)=>void;balance:number|null}) {
  const id=useId();
  const total=rows.reduce((sum,row)=>sum+row.total,0);
  const peak=days.reduce((max,day)=>Math.max(max,day.total),1);
  const stride=Math.max(1,Math.ceil(days.length/60));
  const active=rows.find(row=>row.id===category);
  let offset=0;
  return <div className="radial-expenses">
    <div className="radial-plot">
      <svg viewBox="0 0 320 320" role="group" aria-label={tr('Расходы по категориям')}>
        <defs><radialGradient id={id}><stop stopColor="#d91d32" stopOpacity=".20"/><stop offset="1" stopColor="#d91d32" stopOpacity="0"/></radialGradient></defs>
        <circle cx="160" cy="160" r="155" fill={`url(#${id})`}/>
        <circle cx="160" cy="160" r="98" fill="none" stroke="currentColor" strokeOpacity=".07" strokeWidth="44"/>
        {rows.filter(row=>row.total>0).map(row=>{
          const fraction=row.total/total;
          const start=offset;
          offset+=fraction;
          const label=point((start+fraction/2)*2*Math.PI,98);
          const amount=money(row.total,currency);
          const percent=Math.round(fraction*100)||'<1';
          const description=`${categoryLabel(row)} · ${amount} · ${percent}%`;
          return <g key={row.id} tabIndex={0} role="button" aria-label={description} aria-pressed={category===row.id} onClick={()=>onCategory(row.id)} onKeyDown={e=>activate(e,()=>onCategory(row.id))} className="radial-segment" opacity={!active||active.id===row.id?1:.35}>
            <title>{description}</title>
            <circle cx="160" cy="160" r="98" pathLength="100" fill="none" stroke={ringColor(rows.indexOf(row))} strokeWidth="44" strokeLinecap="butt" transform="rotate(-90 160 160)" strokeDasharray={`${Math.max(.02,fraction*100-Math.min(1.1,fraction*35))} 100`} strokeDashoffset={-start*100}/>
            {fraction>=.045&&<text x={label.x} y={label.y} dy=".36em" textAnchor="middle">{percent}%</text>}
          </g>;
        })}
        {days.filter((day,index)=>index%stride===0||day.date===selectedDay).map(day=>{
          const index=days.indexOf(day);
          const angle=index/days.length*2*Math.PI;
          const from=point(angle,130);
          const to=point(angle,day.date===selectedDay?155:135+18*Math.sqrt(day.total/peak));
          const hit=point(angle,142);
          const description=`${day.date} · ${day.missing?tr('Не хватает курса'):money(day.total,currency)}`;
          return <g key={day.date} className="radial-day" tabIndex={0} role="button" aria-label={description} aria-pressed={day.date===selectedDay} onClick={()=>onDay(day.date)} onKeyDown={e=>activate(e,()=>onDay(day.date))}>
            <title>{description}</title>
            <circle cx={hit.x} cy={hit.y} r={Math.min(18,390/Math.ceil(days.length/stride))} fill="transparent"/>
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} opacity={day.total||day.date===selectedDay?1:.35}/>
          </g>;
        })}
      </svg>
      <div className="radial-center" aria-live="polite">
        <small>{active?categoryLabel(active):tr('Остаток бюджета')}</small>
        <strong>{money(active?active.total:balance,currency)}</strong>
        <span>{total>0?`${tr('Всего')} · ${money(total,currency)}`:days.some(day=>day.missing)?tr('Не хватает курса'):tr('Нет трат')}</span>
      </div>
    </div>
    {days.length>1&&<label className="radial-date">{tr('День')}<input type="date" min={days[0].date} max={days[days.length-1].date} value={selectedDay} onChange={e=>{const date=e.currentTarget.value;if(!date||(date>=days[0].date&&date<=days[days.length-1].date))onDay(date)}}/></label>}
  </div>;
}
