import {useEffect,useRef} from 'react';
import {Wallet} from 'lucide-react';
import {getLanguage,tr} from '@/lib/i18n';
import type {State} from '@/lib/finance';
import {canReturn,returnKey,returnMinutes,walletName} from '@/lib/wallet-policy';

const words:Record<string,string[]>={
 ru:['Возврат на основной кошелёк','После записи расхода или бездействия','Выкл.','мин','Завершите или очистите ввод перед сменой кошелька','Все кошельки','Кошелёк изменился. Проверьте выбор.'],
 en:['Return to main wallet','After saving an expense or after inactivity','Off','min','Finish or clear the draft before switching wallets','All wallets','Wallet changed. Check your selection.'],
 uk:['Повернення до основного гаманця','Після запису витрати або бездіяльності','Вимк.','хв','Завершіть або очистьте введення перед зміною гаманця','Усі гаманці','Гаманець змінився. Перевірте вибір.'],
 th:['กลับไปกระเป๋าหลัก','หลังบันทึกรายจ่ายหรือไม่มีการใช้งาน','ปิด','นาที','กรอกให้เสร็จหรือล้างก่อนเปลี่ยนกระเป๋า','ทุกกระเป๋า','กระเป๋าเปลี่ยนไป โปรดตรวจสอบ']
};
export const walletText=(i:number)=>(words[getLanguage()]||words.en)[i];
export function WalletLabel({data,id}:{data:State;id?:string}){
 return <div className="wallet-label" role="status"><Wallet size={17} aria-hidden/>
   <b>{walletName(data,id||'main',tr('Основной бюджет'))}</b></div>
}
export function readInterval(){
 try{return returnMinutes(localStorage.getItem(returnKey))}catch{return 2}
}
export function useWalletReturn(minutes:number,mainExists:boolean,id:string,blocked:boolean,
  saved:number,reset:()=>void){
 const callback=useRef(reset);
 const previous=useRef(saved);
 callback.current=reset;
 useEffect(()=>{
   const completed=previous.current!==saved;
   previous.current=saved;
   if(!canReturn(minutes,mainExists,id,blocked))return;
   let timer:number;
   const touches=new Set<number>();
   const occupied=()=>document.hidden||touches.size>0||
     !!document.querySelector('[data-quick-open=true],.budget-screen,dialog[open],[role="dialog"],[role="alertdialog"],.picker-overlay,.wheel-overlay')||
     !!document.activeElement?.matches('input,textarea,select,[contenteditable=true]');
   function start(){
     window.clearTimeout(timer);
     timer=window.setTimeout(()=>{
       if(occupied())start();else callback.current();
     },minutes*60000);
   }
   if(completed&&!occupied()){callback.current();return}
   function activity(e:Event){
     if(typeof PointerEvent!=='undefined'&&e instanceof PointerEvent){
       if(e.type==='pointerdown')touches.add(e.pointerId);
       else touches.delete(e.pointerId);
     }
     if(e.type==='visibilitychange')touches.clear();
     start();
   }
   const events=['pointerdown','pointerup','pointercancel','keydown','input','scroll','visibilitychange','focusin','focusout','click'];
   events.forEach(e=>document.addEventListener(e,activity,{capture:true,passive:true}));
   start();
   return ()=>{
     window.clearTimeout(timer);
     events.forEach(e=>document.removeEventListener(e,activity,true));
   };
 },[minutes,mainExists,id,blocked,saved]);
}
