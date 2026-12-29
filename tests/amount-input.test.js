import test from 'node:test';
import assert from 'node:assert/strict';
import {pressMoney,readMoney,moneyController} from '../lib/amount-input';
function checkInput(eq) {
  let count=0;
  const same=(x,y)=>{eq(JSON.stringify(x),JSON.stringify(y));count++};
  for(const [currency,decimal] of [['USD',true],['THB',false]]) {
    const state=moneyController();
    const el={value:'1234',selectionStart:0,selectionEnd:0,
      ownerDocument:{activeElement:null},
      focus(){this.ownerDocument.activeElement=this},
      setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}};
    let committed='';
    function send(key){state.press(el,key,currency,decimal,false,s=>{committed=s})}
    state.sync(el.value);
    send('5');same(committed,'12345');
    el.setSelectionRange(2,4);state.capture(el);el.ownerDocument.activeElement=null;
    send('7');same([committed,el.selectionStart],['1275',3]);
    send('⌫');same([committed,el.selectionEnd],['125',2]);
    el.value='2 000'+(decimal?',45':'');el.selectionStart=el.value.length;
    state.native(el,decimal,s=>{committed=s});
    same([committed,el.selectionEnd],decimal?['2000.45',7]:['2000',4]);
    for(const key of '0123456789÷×−+')for(let start=0;start<=4;start++)for(let end=start;end<=4;end++){
      const expected='1234'.slice(0,start)+({'÷':'/','×':'*','−':'-'}[key]||key)+'1234'.slice(end);
      same(pressMoney('1234',key,start,end,currency,decimal,false),{value:expected,caret:start+1});
    }
    for(let start=0;start<=4;start++)for(let end=start;end<=4;end++){
      const caret=end===start?Math.max(0,start-1):start;
      same(pressMoney('1234','⌫',start,end,currency,decimal,false),{value:'1234'.slice(0,caret)+'1234'.slice(end),caret});
    }
    same(pressMoney('12/5','=',4,4,currency,decimal,false).value,decimal?'2.4':'2');
  }
  same(pressMoney('3/16','=',4,4,'THB',true,true).value,'0.1875');
  same(pressMoney('25','.',1,1,'USD',true,false).value,'2.5');
  same(readMoney('1 234,05×2−1÷4',true),'1234.05*2-1/4');
  for(const bad of ['2..4','15abc','1'.repeat(151),'1,2,3']) {
    let failed=false;try{readMoney(bad,true)}catch{failed=true}same(failed,true);
  }
  let failed=false;try{readMoney('1.2',false)}catch{failed=true}same(failed,true);
  return count;
}
test('editor handles native edits, blur and every keypad key',()=>checkInput(assert.equal));
