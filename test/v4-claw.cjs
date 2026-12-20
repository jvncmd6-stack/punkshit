global.confirm=()=>true;
const fs=require('fs'),vm=require('vm'),assert=require('assert');
global.window=global;global.Image=class{};let cb,frame,peek,now=0;global.requestAnimationFrame=f=>frame=f;
const ctx=new Proxy({createLinearGradient(){return {addColorStop(){}}}},{get:(o,k)=>o[k]||(()=>{})});
function node(){return {dataset:{},style:{},setAttribute(){},getContext(){return ctx}}}
const nodes={},modes=[node(),node()];
const root={live:()=>true,note(){},querySelector:k=>nodes[k]??=node(),querySelectorAll:()=>modes};
global.document={addEventListener:(e,f)=>cb=f};
global.PunkArena={panel:()=>root};
vm.runInThisContext(fs.readFileSync('js/arena/yard36.js','utf8').replace('reset(1);','reset(1);window.peek=()=>({items,turn,phase,x,y,grip,won,score,combo,bestCombo,action,setGoal:(a,b)=>goal={x:a,y:b}});'));
cb({target:{closest:q=>q==='[data-vcap]'}});
function run(t){for(let i=0;i<t*60;i++)frame(now+=1000/60)}
run(1);
assert.equal(window.peek().phase,'aim');
modes[1].onclick();run(1);
const it=window.peek().items[0];
window.peek().setGoal(it.x,it.y);run(1.7);window.peek().action();
assert.equal(window.peek().phase,'depth');
window.peek().setGoal(it.x,it.y);run(1.7);window.peek().action();run(1.6);
assert.equal(window.peek().phase,'carry');
window.peek().setGoal(62,305);run(2.7);window.peek().action();run(1.5);
assert.equal(window.peek().won,1);
assert.equal(window.peek().combo,1);
const second=window.peek().items[0];
window.peek().setGoal(second.x,second.y);run(1.7);window.peek().action();
window.peek().setGoal(second.x,second.y);run(1.7);window.peek().action();run(1.6);
assert.equal(window.peek().phase,'carry');
const before=window.peek().score;
window.peek().setGoal(62,305);run(2.7);window.peek().action();run(1.5);
assert.equal(window.peek().bestCombo,2);assert(window.peek().score-before>=125);

modes[0].onclick();for(let i=0;i<6;i++){window.peek().setGoal(45,167);run(1.6);window.peek().action();run(1.8)}
assert.equal(window.peek().phase,'end');console.log('OK Capit: Duo, out, six attempts')
