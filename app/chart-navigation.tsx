import {useRef,type ReactNode,type PointerEvent as ReactPointerEvent} from 'react';
import {daysBetween} from '@/lib/finance';
import {chartViewport,type ChartRange} from '@/lib/chart-viewport';
import {tr} from '@/lib/i18n';
type Point={x:number;y:number};
type Gesture={range:ChartRange;center:Point;distance:number;width:number;left:number;count:number};
export function ChartNavigation({range,limits,onChange,onSelectDay,children}:{range:ChartRange;limits:ChartRange;onChange:(range:ChartRange)=>void;onSelectDay?:(day:string)=>void;children:ReactNode}){
const points=useRef(new Map<number,Point>()),base=useRef<Gesture|null>(null),live=useRef(range),dragged=useRef(false),box=useRef<HTMLDivElement>(null);
live.current=range;
const geometry=()=>{const items=[...points.current.values()];return items.length>1?{center:{x:(items[0].x+items[1].x)/2,y:(items[0].y+items[1].y)/2},distance:Math.hypot(items[1].x-items[0].x,items[1].y-items[0].y)}:{center:items[0],distance:0}};
const reset=()=>{if(!points.current.size){base.current=null;return}const rect=box.current!.getBoundingClientRect();base.current={range:live.current,...geometry(),width:rect.width,left:rect.left,count:points.current.size}};
const down=(e:ReactPointerEvent<HTMLDivElement>)=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(!points.current.size){dragged.current=false;axis.current=null}points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.current.size>1){dragged.current=true;axis.current='x'}e.currentTarget.setPointerCapture(e.pointerId);reset()};
const axis=useRef<'x'|'y'|null>(null);
const move=(e:ReactPointerEvent<HTMLDivElement>)=>{
 const previous=points.current.get(e.pointerId),start=base.current;
 if(!previous||!start)return;
 points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
 const current=geometry(),dx=current.center.x-start.center.x,dy=current.center.y-start.center.y,pinch=points.current.size>1;
 if(!axis.current){
   if(Math.hypot(dx,dy)<9)return;
   axis.current=Math.abs(dy)>Math.abs(dx)?'y':'x';
   dragged.current=true;
 }
 if(axis.current==='y'){
   // The chart stays fixed. Forward a vertical drag to the list below it.
   const list=box.current?.closest('.analysis-page')?.querySelector<HTMLElement>('.analysis-records');
   if(list)list.scrollTop+=previous.y-e.clientY;
   return;
 }
 const span=daysBetween(start.range.start,start.range.end);
 const scale=pinch&&start.distance>0?Math.max(.001,current.distance/start.distance):1;
 const next=chartViewport(start.range,limits,-dx/Math.max(1,start.width)*span,scale,(start.center.x-start.left)/Math.max(1,start.width));
 if(next.start===live.current.start&&next.end===live.current.end)return;
 live.current=next;onChange(next);
};
const up=(e:ReactPointerEvent<HTMLDivElement>)=>{if(points.current.size===1&&!dragged.current){const target=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-cell]");if(target&&box.current?.contains(target))onSelectDay?.(target.getAttribute("data-cell")!)}points.current.delete(e.pointerId);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);reset()};
return <div ref={box} className="chart-navigation" role="group" tabIndex={0} aria-label={tr('Перемещайте диаграмму; двумя пальцами меняйте масштаб')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={e=>{dragged.current=true;up(e)}} onLostPointerCapture={e=>{if(points.current.has(e.pointerId)){points.current.delete(e.pointerId);reset()}}} onClickCapture={e=>{if(e.detail>0){e.preventDefault();e.stopPropagation()}}} onKeyDown={e=>{if(e.target!==e.currentTarget)return;const count=daysBetween(range.start,range.end),step=Math.max(1,Math.round(count/5));let next:ChartRange|undefined;if(e.key==='ArrowLeft')next=chartViewport(range,limits,-step);if(e.key==='ArrowRight')next=chartViewport(range,limits,step);if(e.key==='+'||e.key==='=')next=chartViewport(range,limits,0,1.5);if(e.key==='-')next=chartViewport(range,limits,0,1/1.5);if(next){e.preventDefault();onChange(next)}}}>{children}</div>
}
