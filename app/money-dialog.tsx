import {useLayoutEffect,useRef,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft} from 'lucide-react';
import {tr} from '@/lib/i18n';
import {usePageScrollLock} from './page-scroll-lock';

export function MoneyDialog({title,back,children,busy=false}:{
  title:string;back:()=>void;children:ReactNode;busy?:boolean
}){
  const ref=useRef<HTMLDialogElement>(null);
  usePageScrollLock(true);
  useLayoutEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return createPortal(
    <dialog ref={ref} className="money-dialog" aria-label={title} aria-modal="true"
      onCancel={e=>{e.preventDefault();if(!busy)back()}}
      onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation()}}
      onTouchStart={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}
      onClick={e=>e.stopPropagation()}>
      <header><button type="button" data-direct-action="true" aria-label={tr('Назад')}
        disabled={busy} onClick={back}><ArrowLeft/></button><strong>{title}</strong></header>
      {children}
    </dialog>,document.body);
}
