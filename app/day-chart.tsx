import {useId} from 'react';
import {money,type Currency} from '@/lib/finance';
import {tr} from '@/lib/i18n';
import './day-chart.css';

const tones = ['#d72e42','#713142','#ff9ba7'];
const labels = ['В пределах плана','Не потрачено','Перерасход'];
type Day = {date:string;total:number;missing:number};

export function DayChart({days,currency,selectedDay,onDay,getPlan}:{days:Day[];currency:Currency;selectedDay:string;onDay:(date:string)=>void;getPlan:(date:string)=>number|null}) {
  const gradient=useId();
  if(!days.length)return <p>{tr('Сузьте период для дневной диаграммы')}</p>;
  const rows=days.map(day=>({...day,plan:getPlan(day.date)}));
  const ceiling=rows.reduce((max,row)=>Math.max(max,row.total,row.plan??0),1);
  const step=600/rows.length;
  const width=Math.min(58,step*.64);
  const scale=148/ceiling;
  const tickCount=Math.min(5,rows.length);
  return <div className="daily-expense-chart chart-fitted day-chart">
    <div className="day-chart-scale"><span>{money(ceiling,currency)}</span><span>{rows.length} {tr('дней')}</span></div>
    <svg className="period-chart-svg" viewBox="0 0 600 160" preserveAspectRatio="none" role="group" aria-label={tr('Расходы по дням')}>
      <defs><linearGradient id={gradient} x2="0" y2="1"><stop stopColor="#ff5b66"/><stop offset="1" stopColor={tones[0]}/></linearGradient></defs>
      {[12,49,86,123,159].map(y=><line key={y} x1="0" x2="600" y1={y} y2={y} className="day-grid"/>)}
      {rows.map((row,index)=>{
        const active=row.date===selectedDay;
        const x=index*step+(step-width)/2;
        const within=row.plan===null?row.total:Math.min(row.total,row.plan);
        const spare=Math.max(0,(row.plan??0)-row.total);
        const over=row.total-within;
        const amounts=[within,spare,over];
        const title=row.date+' · '+(row.missing?tr('Не хватает курса'):money(row.total,currency));
        let bottom=159;
        return <g key={row.date} className="day-column" role="button" tabIndex={0} aria-label={title} aria-pressed={active} onClick={()=>onDay(row.date)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onDay(row.date)}}}>
          <title>{title}</title>
          <rect className="day-hit" x={index*step} y="0" width={step} height="160" rx={Math.min(step/5,7)}/>
          {amounts.map((amount,part)=>{
            const height=amount*scale;
            bottom-=height;
            return <rect key={part} className="day-bar" x={x} y={bottom} width={width} height={height} rx={Math.min(width/5,3)} fill={part===0?`url(#${gradient})`:tones[part]}/>;
          })}
          {!amounts.some(Boolean)&&<line className="day-empty" x1={x} x2={x+width} y1="155" y2="155"/>}
        </g>;
      })}
    </svg>
    <div className="day-chart-dates">{Array.from({length:tickCount},(_,index)=>{
      const {date}=rows[Math.round(index*(rows.length-1)/Math.max(1,tickCount-1))];
      return <span key={date}>{date.slice(8)}.{date.slice(5,7)}</span>;
    })}</div>
    <div className="budget-chart-legend">{labels.map((label,index)=><span key={label}><i style={{background:tones[index]}}/>{tr(label)}</span>)}</div>
  </div>;
}
