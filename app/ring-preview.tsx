import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {RadialExpenses,ringColor} from './radial-expenses';
import {money} from '@/lib/finance';
import './ring-preview.css';

const categories=['Продукты','Кафе','Техника','Развлечения','Одежда'];
const days=Array.from({length:30},(_,i)=>{
  const date='2026-12-'+String(i+1).padStart(2,'0');
  const amounts=categories.map((_,category)=>(i+category)%6===0&&i%5!==0 ? 90+(i*41+category*77)%840 : 0);
  return {date,amounts,total:amounts.reduce((a,b)=>a+b,0),missing:0};
});
function Preview(){
  const [period,setPeriod]=useState(30),[selectedDay,setDay]=useState(''),[category,setCategory]=useState('all');
  const shown=days.slice(-period);
  const selected=shown.find(day=>day.date===selectedDay);
  const rows=categories.map((name,i)=>({id:String(i),name,total:(selected?[selected]:shown).reduce((sum,day)=>sum+day.amounts[i],0)})).filter(row=>row.total>0).sort((a,b)=>b.total-a.total);
  const total=rows.reduce((sum,row)=>sum+row.total,0);
  const plan=(selected?1:period)*420;
  const choose=(id:string)=>setCategory(old=>old===id?'all':id);
  return <main><header><h1>Статистика WIMM</h1><p>Демо с вымышленными расходами</p></header>
    <nav aria-label="Период">{[1,7,30].map(value=><button key={value} aria-pressed={period===value} onClick={()=>{setPeriod(value);if(!days.slice(-value).some(d=>d.date===selectedDay))setDay('')}}>{value} д.</button>)}</nav>
    <RadialExpenses rows={rows} days={shown} currency="THB" selectedDay={selectedDay} category={category} balance={plan-total} onDay={date=>{setDay(old=>old===date?'':date);setCategory('all')}} onCategory={choose}/>
    {selected&&<button onClick={()=>{setDay('');setCategory('all')}}>Все дни периода</button>}
    <p>План {money(plan,'THB')} · Потрачено {money(total,'THB')}</p>
    <ul>{rows.map((row,index)=><li key={row.id}><button aria-pressed={category===row.id} onClick={()=>choose(row.id)}><i style={{background:ringColor(index)}}/>{row.name}<strong>{money(row.total,'THB')}</strong></button></li>)}</ul>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Preview/>);
