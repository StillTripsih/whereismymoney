import {amountKey} from './amount-keypad';import type {Currency} from './finance';
export const ungroup=(value:string)=>value.replace(/[\s\u00a0\u202f]/g,'');
export function groupMoney(value:string){return ungroup(value).replace(/\d+(?:[.,]\d*)?/g,n=>{const [whole,fraction]=n.split(/([.,])/);return whole.replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f')+(fraction?n.slice(whole.length):'')})}
export function editMoney(raw:string,key:string,start:number,end=start,currency:Currency='THB'){
 raw=ungroup(raw);start=Math.max(0,Math.min(start,raw.length));end=Math.max(start,Math.min(end,raw.length));
 if(raw==='0'&&start===end&&end===1&&/^\d$/.test(key))return {value:key,caret:1};
 if(['C','±','='].includes(key)){const value=amountKey(raw,key,currency);return {value,caret:value.length}}
 if(key==='⌫'){const from=start===end?Math.max(0,start-1):start;return {value:raw.slice(0,from)+raw.slice(end),caret:from}}
 const text=({'÷':'/','×':'*','−':'-'} as Record<string,string>)[key]||key;return {value:raw.slice(0,start)+text+raw.slice(end),caret:start+text.length};
}
