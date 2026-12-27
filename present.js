// 上課投影：present(ids, start=0, title='')。需要 core.js 的全域；metaOf、exploreFor、explore 有才用。
(()=>{
'use strict';
let P=null;

const CSS=`
.pj{position:fixed;inset:0;height:100%;height:100dvh;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left);z-index:1000;background:var(--paper);color:var(--ink);display:flex;flex-direction:column;font:16px/1.5 var(--ui);text-align:left}
.pj *{box-sizing:border-box;min-width:0}
.pj-top{display:flex;gap:8px 16px;align-items:center;padding:6px clamp(12px,2.5vw,40px);padding-top:max(6px,env(safe-area-inset-top));border-bottom:1px solid var(--line);flex:none;min-height:48px}
.pj-meta{flex:1;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 16px;font-size:clamp(14px,1.15vw,22px);color:var(--sub)}
.pj-meta b{color:var(--ink)}
.pj-meta .no{font:700 clamp(19px,1.9vw,36px)/1.3 var(--print);color:var(--ink)}
.pj-clock{display:flex;gap:8px;align-items:center;flex:none;border-radius:10px;padding:2px 4px 2px 14px;background:var(--soft)}
.pj-clock output{font:700 clamp(30px,3.4vw,60px)/1.1 var(--hand);font-variant-numeric:tabular-nums}
.pj-clock.up{background:var(--no);color:var(--paper)}
.pj-scroll{flex:1;min-height:0;overflow:auto;scrollbar-gutter:stable;overscroll-behavior:contain;position:relative}
/* place() 算好的尺寸：--fs 題目字級、--x 題目裡的 1px、--pt --pl 題目離邊緣多遠、--cw 題目寬度。
   題目裡的間距都用 --x、框線都不佔寬度（瀏覽器會把框線取成整數），整題才能等比例放大縮小而不會重新換行 */
.pj-stage{position:relative;min-height:100%;padding:var(--pt) var(--pl) 40px;isolation:isolate;overflow-y:clip}
.pj-content{width:var(--cw)}
.pj .pj-q{font-size:var(--fs);line-height:1.65;text-rendering:geometricPrecision}
.pj-main>*+*,.pj-l>*+*,.pj-r>*+*{margin-top:calc(8*var(--x))}
.pj-f{display:grid;gap:calc(12*var(--x));justify-items:center}
/* 看詳解時題目要一直看得到：有圖的（side）詳解接在右欄的圖下面；沒有圖的（split）題目收到左半邊、詳解在右半邊，左邊都釘住。
   已經寫過字的題目版面不能變：選項短的（half）詳解放在選項右邊，其他的接在下面 */
.pj-main.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 calc(40*var(--x));align-items:start}
.pj-main.side{grid-template-columns:minmax(0,11fr) minmax(0,9fr)}
.pj-main.two>*{margin-top:0}
.half>.pj-a{grid-column:1/-1}.pj-main.half>:not(.pj-a){margin-top:calc(8*var(--x))}
.pj-l.pin{position:sticky;top:12px}
/* 選項下面、右欄的空白：寫在這裡的字跟著這一塊走。高度等於寫了多高，後面的詳解、詳解圖就不會印在字上；裡面的 i 是接住新筆跡的範圍 */
.pj .pj-pad{position:relative;margin:0;pointer-events:none}.pj-pad>i{position:absolute;left:0;right:0;top:0}
.pj .pj-fig{display:block;height:auto;max-width:100%;max-height:none;margin:0 auto;object-fit:contain}
.pj .pj-grp{background:var(--cream);border-radius:10px;padding:calc(8*var(--x)) calc(16*var(--x));margin-bottom:calc(14*var(--x))}
.pj-grph .pj-btn{position:relative;z-index:3}
.pj-grph{display:flex;gap:10px;align-items:center;justify-content:space-between;font:700 calc(16*var(--x)) var(--ui);color:var(--sub)}
.pj .opts{gap:calc(6*var(--x));margin:calc(14*var(--x)) 0 0;grid-template-columns:minmax(0,1fr)}
.pj .opt{gap:.5em;padding:calc(6*var(--x)) calc(14*var(--x)) calc(6*var(--x)) calc(8*var(--x));min-height:1.9em;border:0}
.pj .oc{width:2.1em;height:1.45em;border-radius:1em;border-width:2px;font-size:.72em}
.pj .opt.r{box-shadow:inset 0 0 0 2px var(--ok);background:var(--okb);-webkit-text-stroke:.03em currentColor}.pj .opt.r :is(.katex,.oc){-webkit-text-stroke:0}
.pj .fill{margin:calc(14*var(--x)) 0 0;padding:calc(14*var(--x)) calc(20*var(--x));justify-items:start}.pj .fill .katex{font-size:1.2em}
.pj-box{border-radius:10px;padding:calc(8*var(--x)) calc(18*var(--x));margin-top:calc(14*var(--x));background:var(--warnb)}
.pj-box.ans{background:var(--okb)}
.pj-lab{display:block;font:700 max(15*var(--x),.55em) var(--ui);color:var(--sub)}
.pj .pj-steps{margin:calc(20*var(--x)) 0 0;padding:calc(8*var(--x)) 0 0 1.5em;border-top:2px solid var(--line)}.pj .pj-steps li{margin-bottom:.4em;padding-left:calc(4*var(--x))}
.pj :is(.half,.split) .pj-steps{margin-top:0;border-top:0;box-shadow:inset 2px 0 var(--line);padding:calc(4*var(--x)) 0 calc(4*var(--x)) 1.95em}
.pj-steps li:last-child:not(:first-child)::marker{color:var(--act)}
.pj-solfig{margin-top:calc(16*var(--x))}
.pj-cmp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:calc(16*var(--x));margin-top:calc(18*var(--x));align-items:start}
.pj-cmp>section{box-shadow:inset 0 0 0 2px var(--line);border-radius:10px;padding:calc(10*var(--x)) calc(20*var(--x))}.pj .pj-cmp li{padding-left:calc(2*var(--x));margin-bottom:calc(4*var(--x))}
.pj-cmp h3{font:700 max(17*var(--x),.75em) var(--ui);color:var(--act);margin:0 0 calc(6*var(--x))}
.pj-cmp ol{margin:0;padding-left:1.5em}
.nar .pj-cmp{grid-template-columns:minmax(0,1fr)}
/* 原本的網站寫過字的題目：整題照原本的版面排，字才對得上 */
.pj .pjo{line-height:1.7;text-rendering:auto}.pjo [style*=nowrap]{white-space:inherit!important}
.pjo .pj-main{display:grid;grid-template-columns:minmax(0,1fr);grid-template-areas:"a" "f" "b";gap:8px 32px}.pjo .pj-main>*{margin-top:0}
.pjo .pj-a{grid-area:a}.pjo .pj-f{grid-area:f;align-content:start}.pjo .pj-b2{grid-area:b}
.pjo .pj-main.side{grid-template-columns:minmax(0,11fr) minmax(0,9fr);grid-template-areas:"a f" "b f";grid-template-rows:auto 1fr}
.pjo .pj-grp{padding:8px 14px;margin-bottom:12px}.pjo .pj-grph .pj-btn{min-height:44px}
.pj .pjo .opts{gap:8px}
.pj .pjo .opt{grid-template-columns:1.6em minmax(0,1fr);padding:6px 12px}.pjo .oc{justify-self:center}
.pj .pjo .fill{padding:14px;justify-items:center}.pj .pjo .fill .katex{font-size:1.25em}
.pjo .pj-box{padding:8px 14px}
.pj .pjo .pj-steps{margin-top:14px;padding-left:1.6em}.pj .pjo .pj-steps li{margin-bottom:.35em}
.pjo .pj-cmp>section{padding:10px 16px}.pj .pjo .pj-cmp li{padding-left:0;margin-bottom:0}
.pj-bar{flex:none;display:flex;align-items:center;gap:12px;padding:7px 10px;padding-bottom:calc(7px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--soft)}
.pj-mid{flex:1;display:flex;flex-wrap:wrap;gap:6px 18px;justify-content:center}
.pj-g{display:flex;gap:6px;flex:none;align-items:center}
.pj-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:46px;min-height:46px;padding:4px 12px;border:1.5px solid var(--edge);border-radius:8px;background:var(--paper);color:var(--ink);font:500 15px/1.2 var(--ui);white-space:nowrap;cursor:pointer;touch-action:manipulation}
.pj-btn .i{width:19px;height:19px}
@media(hover:hover){.pj-btn:hover{border-color:var(--act)}}
.pj-btn[aria-pressed=true],.pj-btn[aria-expanded=true]{background:var(--blue);border-color:var(--blue);color:#fff;font-weight:700}
.pj-btn.main{border-color:var(--act);border-width:2px;font-weight:700}
.pj-btn[disabled]{opacity:.4;cursor:default}
.pj-btn i{width:16px;height:16px;border-radius:4px;border:1.5px solid var(--paper);box-shadow:0 0 0 1px var(--edge)}
.pj-count{font-variant-numeric:tabular-nums;min-width:78px}
.pj-nx .i{order:1}
/* 按下去會多出「1/2」的兩個按鈕先留好寬度，旁邊的按鈕才不會移位 */
.pj-step{min-width:112px}.pj-hint{min-width:110px}
.pj-pop{position:absolute;z-index:5;background:var(--paper);border:2px solid var(--act);border-radius:12px;padding:12px;max-height:60%;overflow:auto;bottom:66px;box-shadow:var(--lift)}
.pj-pop.list{left:calc(8px + env(safe-area-inset-left));width:min(480px,calc(100% - 16px - env(safe-area-inset-left) - env(safe-area-inset-right)));display:grid;grid-template-columns:repeat(auto-fill,minmax(50px,1fr));gap:6px}
.pj-pop.list p{grid-column:1/-1;margin:4px 0 0;font-weight:700;font-size:14px;color:var(--sub)}
.pj-pop.list .pj-btn{padding:0;min-width:0}
.pj-pop.time{right:calc(8px + env(safe-area-inset-right));display:flex;gap:6px}
.pj-ex{position:absolute;inset:0 env(safe-area-inset-right) 0 env(safe-area-inset-left);z-index:6;background:var(--paper);display:flex;flex-direction:column;padding:10px clamp(10px,2vw,30px);gap:8px}
.pj-ex>.pj-btn{align-self:flex-end}
.pj-exb{flex:1;min-height:0;overflow:auto}
.pj #toast{inset:64px 0 auto!important}
/* 切換點照最長的一排量：寬鬆的樣子要 1598px，緊湊的要 1257px */
@media(max-width:1599px){.pj-btn{font-size:14px;padding:4px 9px;gap:5px}.pj-step{min-width:84px}.pj-hint{min-width:76px}.pj-mid{gap:6px 12px}.pj-mid .i{display:none}.pj-bar{gap:8px;padding-inline:8px}.pj-g{gap:5px}}
/* 放不下一排時，「上一題、下一題」固定在最下面那一排，上面幾排的按鈕多或少都不會讓它移位 */
@media(max-width:1260px){.pj-bar{flex-wrap:wrap;justify-content:space-between}.pj-mid{order:-1;flex:1 0 100%}}
@media(min-width:700px) and (max-width:860px){.pj-mid .pj-btn{padding-inline:5px}}
@media(max-width:699px){
 .pj-bar{gap:6px;padding:6px 8px;padding-bottom:calc(6px + env(safe-area-inset-bottom))}
 .pj-mid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.pj-mid .pj-g{display:contents}
 .pj-mid .pj-btn{min-width:0;padding:2px;font-size:12.5px;min-height:44px;white-space:normal;text-align:center}.pj-mid .pj-btn .i{display:none}
 .pj-top{min-height:42px}
 .pj.dw-on .pj-mid{display:flex;flex-wrap:nowrap;overflow-x:auto;justify-content:start}.pj.dw-on .pj-mid .pj-btn{padding-inline:10px}
}
@media(max-width:374px){.pj-bar>.pj-g .pj-btn,.pj-exit{padding-inline:7px}.pj-bar>.pj-g .i{display:none}.pj-count{min-width:58px}}
@media(max-height:500px){.pj-top{min-height:34px;padding-block:2px}.pj-bar{flex-wrap:nowrap;overflow-x:auto;padding-top:4px;padding-bottom:calc(4px + env(safe-area-inset-bottom))}.pj-mid{order:0;display:flex;flex:1 0 auto;flex-wrap:nowrap}.pj-mid .pj-btn{padding-inline:9px;white-space:nowrap}.pj-btn{min-height:40px}.pj-exit{position:sticky;right:0;z-index:1;box-shadow:-10px 0 8px var(--soft)}}
/* 手寫工具（draw.js）的面板跟著換色 */
.pj .tvw,.pj .tvo,.pj .tvhint,.pj .tvo .ipt{background-color:var(--paper)}
.pj .tvw.gr{background-image:linear-gradient(to right,var(--line) 1px,transparent 1px),linear-gradient(to bottom,var(--line) 1px,transparent 1px)}
.pj .tvo,.pj .tvhint{border-color:var(--edge);box-shadow:var(--lift);font-family:var(--ui)}
.pj .tvo button{background:var(--paper);border-color:var(--edge)}
.pj .tvo button[aria-pressed=true]{background:var(--blue2);border-color:var(--act);box-shadow:inset 0 0 0 1px var(--act)}
.pj .ips s,.pj .tvbk s{background:var(--edge)}
:root[data-theme=dark] .tvo input[type=range]{accent-color:var(--act)}
:root[data-theme=dark] .dw i[style*="#15202b"]{background:#e9ecf5!important}
:root[data-theme=dark] .dw i[style*="#2352c8"]{background:#93b0ff!important}
:root[data-theme=dark] .dw i[style*="#d0342c"]{background:#ff9d8b!important}
:root[data-theme=dark] .dw i[style*="#16803c"]{background:#6fd6a3!important}
:root[data-theme=dark] .dw i[style*="#d9670b"]{background:#f7b26b!important}
`;

// 手寫的筆跡存的是第幾號顏色，不是顏色本身，所以同一份筆跡在兩種外觀下都看得清楚。
// 只換畫面上那兩張畫布的筆色；「存成圖片」另外開一張畫布，維持白底與原來的顏色
const INKD={'#15202b':'#e9ecf5','#2352c8':'#93b0ff','#d0342c':'#ff9d8b','#16803c':'#6fd6a3','#d9670b':'#f7b26b','#a9b6c6':'#5b6885','#c3cdd8':'#48546f','#5a6a79':'#aab3ca','rgba(35, 82, 200, 0.08)':'rgba(147,176,255,.14)'};
const CSS_=window.CSS;
const inkOf=v=>!LOOK.dark||typeof v!=='string'?v:v==='#fff'?getComputedStyle(document.documentElement).getPropertyValue('--paper').trim():INKD[v]||(/^rgba\(.*, 0\.42\)$/.test(v)?v.replace('0.42','0.32'):v);
function inkWrap(cv){const g=cv.getContext('2d');if(g.hasOwnProperty('fillStyle'))return;for(const k of['fillStyle','strokeStyle']){const d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,k);Object.defineProperty(g,k,{configurable:true,get(){return d.get.call(g)},set(v){d.set.call(g,inkOf(v))}})}}
function inkLook(){const{INK,H}=DRAW._;if(!INK||!H)return;const b=document.createElement('canvas');inkWrap(b);INK.base=b;inkWrap(H.cv);DRAW.relayout()}
// 存成圖片：在按下的當下先放開釘住的題目（圖片裡沒有捲動，筆跡要在題目原本的位置）、把題目圖換回淺色原圖，複製完再換回來
addEventListener('click',e=>{if(!P||!e.target.closest?.('[data-t=shot]'))return;
 const pin=P.content.querySelector('.pj-l.pin'),L=LOOK.dark?[...P.content.querySelectorAll('img')].filter(i=>i._svg):[];
 if(pin){pin.classList.remove('pin');DRAW.relayout()}for(const i of L)i.src=svgUrl(i._svg);
 setTimeout(()=>{for(const i of L)showFig(i,i._svg);if(pin?.isConnected){pin.classList.add('pin');DRAW.relayout()}})},true);
const meta=q=>{try{return(typeof metaOf==='function'&&metaOf(q))||{}}catch{return{}}};
const lines=s=>(Array.isArray(s)?s:String(s??'').split('\n')).filter(x=>String(x).trim());
const fresh=()=>({opt:true,hint:0,ans:false,step:0,solfig:false,cmp:false,grp:true});
const B=(text,label,fn,at,icon)=>h('button',{type:'button',cls:'pj-btn','aria-label':label,title:label,on:{click:fn},...at},icon&&ic(icon),h('span',null,text));
const txt=(b,t)=>{b.lastChild.textContent=t};
const G_=(...k)=>h('div',{cls:'pj-g'},k);
const cur=()=>P.qs[P.i];

function present(ids,start=0,title=''){
 const qs=(ids||[]).map(id=>Q.get(id)).filter(Boolean);
 if(!qs.length){toast('沒有可投影的題目');return}
 if(!window.DRAW){toast('投影畫面準備中…');drawReady.then(()=>window.DRAW?present(ids,start,title):toast('投影功能沒有載入，請重新整理再試'));return}
 if(P)close();hush();
 if(!document.getElementById('pj-css'))document.head.append(h('style',{id:'pj-css'},CSS));
 const first=Q.get(ids[start]),at=first?qs.indexOf(first):0;
 P={qs,i:Math.max(0,at),title,st:fresh(),hand:false,k:+store.get('pj.fs')||1,lay:store.get('pj.lay')||{},
   back:{x:scrollX,y:scrollY,focus:document.activeElement,o:document.documentElement.style.overflow,bo:document.body.style.overflow},
   timer:null,pop:null,ex:null,off:[],new:true,f:1,sk:0};
 build();
 const tst=document.getElementById('toast');if(tst){P.tst={el:tst,mark:document.createComment('toast')};tst.replaceWith(P.tst.mark);P.el.append(tst)} // 提示訊息要在投影（含全螢幕）裡才看得到
 document.documentElement.style.overflow=document.body.style.overflow='hidden';
 P.inert=[...document.body.children].filter(e=>e!==P.el&&!e.inert);P.inert.forEach(e=>e.inert=true);
 const on=(t,n,f,o)=>{t.addEventListener(n,f,o);P.off.push(()=>t.removeEventListener(n,f,o))};
 on(window,'pointerdown',()=>{P.tab=false},true); // P.tab：焦點是用 Tab 移過去的
 on(window,'keydown',onKey,true);
 on(window,'keyup',e=>{if(e.key===' '&&!P.ex&&!onBtn(e))e.preventDefault()},true);
 on(window,'resize',()=>{keepLay();P.new=!P.st.step&&!P.sized;P.sk=0;render()}); // P.sized：這一題按過字小或字大，之後不再自動調整
 for(const n of['pointerup','click'])on(P.el,n,()=>setTimeout(keepLay)); // 一寫字就把版面記下來，突然關機也不會對不上
 on(document,'fullscreenchange',()=>{if(P)P.full.hidden=!!document.fullscreenElement});
 on(window,'look',()=>{lookBtn();inkLook()});
 on(P.scroll,'scroll',()=>{if(P.pin)paintSoon()}); // 題目釘住時，筆跡要跟著它
 P.ro=new ResizeObserver(()=>paintSoon());P.ro.observe(P.scroll);P.ro.observe(P.content);
 if(document.fonts)on(document.fonts,'loadingdone',()=>{P.new=!P.st.step&&!P.sized&&!hasInk();render()}); // 這一題才用到的字型剛載入：字寬變了，重新排一次
 goFull();open();render();P.el.focus({preventScroll:true});NAV.sync();
}

function goFull(){try{const r=P.el.requestFullscreen?.({navigationUI:'hide'});r?.catch(()=>{})}catch{}}

function close(){
 if(!P)return;keepLay(1);const p=P;DRAW.unmount();
 clearInterval(p.timer?.iv);p.ro.disconnect();p.off.forEach(f=>f());cancelAnimationFrame(p.raf);P=null;
 if(document.fullscreenElement===p.el)document.exitFullscreen().catch(()=>{});
 p.tst?.mark.replaceWith(p.tst.el);
 p.el.remove();p.inert.forEach(e=>e.inert=false);
 document.documentElement.style.overflow=p.back.o;document.body.style.overflow=p.back.bo;
 const restore=()=>{scrollTo({left:p.back.x,top:p.back.y,behavior:'instant'})};
 p.back.focus?.focus?.({preventScroll:true});restore();requestAnimationFrame(restore);NAV.sync();
}

function build(){
 const el=h('div',{cls:'pj',role:'dialog','aria-modal':'true','aria-label':'投影上課'+(P.title?'：'+P.title:''),tabindex:'-1'});
 P.el=el;
 P.meta=h('div',{cls:'pj-meta'});
 P.clockOut=h('output',{'aria-label':'剩餘時間'});
 P.clock=h('div',{cls:'pj-clock',hidden:true,role:'timer'},P.clockOut,B('停止','停止計時',stopTimer));
 P.content=h('div',{cls:'pj-content'});
 P.stage=h('div',{cls:'pj-stage'},P.content);
 P.scroll=h('div',{cls:'pj-scroll',on:{pointerdown:()=>closePop()}},P.stage);

 const b=P.b={};
 b.prev=B('上一題','上一題（←）',()=>go(P.i-1),{},'left');
 b.count=B('','題號清單，跳到指定題目',()=>pop('list'),{'aria-expanded':'false'});b.count.classList.add('pj-count');
 b.next=B('下一題','下一題（→）',()=>go(P.i+1),{},'right');b.next.classList.add('pj-nx');
 b.hint=B('提示','顯示提示（H）',hint,{},'bulb');b.hint.classList.add('pj-hint');
 b.ans=B('答案','顯示或隱藏答案（A）',answer,{},'eye');
 b.step=B('詳解','顯示詳解下一步（空白鍵）',step,{},'table');b.step.classList.add('main','pj-step');
 b.all=B('全部顯示','詳解全部顯示或收起',()=>{const n=lines(cur().solution).length;P.st.step=P.st.step>=n&&!P.st.cmp?0:n;P.st.cmp=false;render();if(P.st.step)reveal('.pj-steps')});
 b.solfig=B('詳解圖','顯示或隱藏詳解圖',()=>{P.st.solfig=!P.st.solfig;render();if(P.st.solfig)reveal('.pj-solfig')});
 b.cmp=B('兩種解法','兩種解法左右對照',()=>{P.st.cmp=!P.st.cmp;render();if(P.st.cmp)reveal('.pj-cmp')});
 b.opt=B('選項','顯示或隱藏選項',()=>{P.st.opt=!P.st.opt;render()});
 b.hand=B('手寫','開關手寫模式（D）',hand,{},'pencil');
 b.time=B('計時','倒數計時',()=>pop('time'),{'aria-expanded':'false'},'timer');
 b.dr=B('答對率','顯示或隱藏難度與答對率',drToggle,{'aria-pressed':String(drOn())});b.dr.classList.add('drb');
 b.small=B('字小','縮小字級',()=>size(-.1));
 b.big=B('字大','放大字級',()=>size(.1));
 b.look=B('','切換深色或淺色',()=>relook(LOOK.dark?'light':'dark'),{},'moon');
 P.full=B('全螢幕','進入全螢幕',goFull);P.full.hidden=!!document.fullscreenElement||!el.requestFullscreen;
 b.exit=B('離開','離開投影（Esc）',close);b.exit.classList.add('pj-exit');lookBtn();

 P.tools=h('div',{cls:'dw',hidden:true});
 P.bar=h('div',{cls:'pj-bar',role:'toolbar','aria-label':'投影控制'},
   G_(b.prev,b.count,b.next),
   h('div',{cls:'pj-mid'},G_(b.hint,b.ans,b.step,b.all,b.solfig,b.cmp),G_(b.opt,b.hand,b.time),G_(b.dr,b.small,b.big,b.look,P.full)),
   b.exit);
 el.append(h('div',{cls:'pj-top'},P.meta,P.clock),P.scroll,P.tools,P.bar);
 document.body.append(el);
 DRAW.mount({el,scroll:P.scroll,stage:P.stage,content:P.content,tools:P.tools,name:()=>label(cur())});
}

/* ── 版面與筆跡 ──
   筆跡記的是「在哪一塊的哪個位置」，那一塊的字級、寬度、換行一變，字就對不上。所以第一次寫字時把版面記下來，
   之後不管視窗多大，都把同一個版面整個等比例放大縮小。
   P.lay[題目]：v 視窗寬、w 題目區寬、h 可用高度、k 字級、f 整頁縮放、s 左右分開時左邊的縮放（0＝沒有分開）、b 每一塊在第幾個字換行；o 是原本的網站寫的字，照原本的版面排 */
const hasInk=()=>{const I=DRAW._.INK;return!!I?.d?.q?.length||!DRAW.board&&I?.pend?.p?.length>=6}; // 畫到一半的多邊形，換題時會自動收成一筆，也要先記版面
const mid=(a,x,b)=>Math.min(b,Math.max(a,x));
const unit=w=>w/mid(1500,Math.round(w/.2),4800); // 一個畫布單位是幾 px，和 draw.js 的 UW 一致
// 照哪一個視窗排：沒寫過字的照現在的；寫過字的照當時的，z 是放大幾倍。視窗比當時窄、放不下時也照現在的排
function frame(){const w=P.stage.clientWidth,L=P.lay[cur().id],now={v:innerWidth,w,h:P.scroll.clientHeight+P.tools.offsetHeight,k:L?.k||P.k,z:1};
 if(!L?.v)return now;const z=unit(w)/unit(L.w);return L.w*z<w+2?{...L,z}:now}
function place(){P.old=!!P.lay[cur().id]?.o;P.scroll.style.scrollbarGutter=P.old?'auto':''; // 平常先留好捲軸的寬度，捲軸出現或消失時才不會重新換行；原本的版面沒有留
 const F=P.fr=frame(),x=mid(12,.025*F.v,40);P.base=mid(P.old?24:22,.024*F.v,40)*F.k*F.z;
 for(const[k,n]of[['x',F.z],['pl',x*F.z],['pt',mid(12,.018*F.v,30)*F.z]])P.el.style.setProperty('--'+k,n+'px');
 P.el.style.setProperty('--cw',F.z===1&&F.v===innerWidth?'auto':(F.w-2*x)*F.z+'px')}
function keepLay(leave){if(!P?.fr||!DRAW._.INK?.loaded)return;const id=cur().id,I=DRAW._.INK,L=P.lay[id];
 if(hasInk()||leave===1&&!DRAW.board&&I.cur?.o){if(L?.v||L?.o)return;const{v,w,h,k}=P.fr;P.lay[id]={v,w,h,k,f:P.f,s:P.split?P.sk||.85:0,b:{}};rewrap()}
 else if(!L||leave!==1&&(I.u.q?.length||I.r.q?.length))return;else delete P.lay[id]; // 剛清掉的筆跡還可以復原，換題時才忘記
 store.set('pj.lay',P.lay)}
// 換到一題：讀入筆跡。沒有版面紀錄、也沒寫在空白處那兩塊的，是原本的網站留下來的筆跡
function open(){const id=cur().id;DRAW.load(id);inkLook();const I=DRAW._.INK;
 I.ready.then(()=>{if(!P||DRAW._.INK!==I)return;const L=P.lay[id];if(!hasInk())return L&&(keepLay(1),P.new=true,render());
  if(!L?.v&&!L?.o){if(I.u.q?.[0]==='[]'||I.d.q.some(o=>/^padr?$/.test(o.ah?.[0])))delete P.lay[id],keepLay();else{P.lay[id]={o:1};store.set('pj.lay',P.lay)}}
  P.new=true;render()})}
// 一塊文字裡的每個字；公式裡不能斷開的一小段（.base）算一個字
function*atoms(e){const w=document.createTreeWalker(e,5,n=>n.nodeType===3?1:n.matches('.base')?1:n.matches('.oc,.katex-mathml')?2:3);
 for(let n;n=w.nextNode();){if(n.nodeType===1)yield[n,-1];else if(!n.parentElement.closest('.katex'))for(let k=0;k<n.length;k++)yield[n,k]}}
// 在第幾個字換行
function breaks(e){const r=document.createRange();let i=0,was=-1e9,s='';
 for(const[n,k]of atoms(e)){if(k>=0){r.setStart(n,k);r.setEnd(n,k+1)}const x=(k<0?n:r).getBoundingClientRect().x;if(x<was)s+=i+' ';was=x;i++}return s}
// 等比例縮放後，剛好在行尾的字可能差不到 1px 就換了行。那一塊先放寬一點點，再從第一行開始，直接在當時換行的字前面換行；結果不對就復原
function rebreak(e,b,z){const t=e.matches('.opt')?e.lastElementChild:e,had=[];t.style.marginRight=-2*z+'px';
 for(const i of b.split(' '))if(i&&!breaks(e).split(' ').includes(i)){const[n,k]=[...atoms(e)][i]||[];if(!n)break;const br=h('br');(k>0?n.splitText(k):n).before(br);had.push(br)}
 if(breaks(e)!==b){had.forEach(x=>x.remove());t.style.marginRight=''}}
function rewrap(){const L=P.lay[cur().id],F=P.fr;if(!L?.b||F.v!==L.v||F.w!==L.w||document.fonts?.status==='loading')return;let add=false;
 for(const e of P.content.querySelectorAll('[data-a]:not(img,i)')){const k=e.dataset.a;if(!e.getClientRects().length)continue;const b=breaks(e);
  if(L.b[k]==null){L.b[k]=b;add=true}else if(b!==L.b[k])rebreak(e,L.b[k],F.z)}
 if(add)store.set('pj.lay',P.lay)}
// 左欄有沒跟著任何一塊的筆跡：題目就不釘住，整頁一起捲
const loose=l=>{const s=P.stage.getBoundingClientRect(),w=(l.getBoundingClientRect().right-s.left)*DRAW._.UW()/s.width;return(DRAW._.INK?.d?.q||[]).some(o=>!o.ah?.[0]&&o.k!=='mz'&&o.p[0]<w)};
const pad=k=>h('div',{cls:'pj-pad'},h('i',{'data-a':k}));
// 空白處寫了多高，那一塊就留多高
function pads(){const D=DRAW._,u=D.UW()/P.stage.clientWidth;
 for(const e of P.content.querySelectorAll('.pj-pad')){const k=e.firstChild.dataset.a,f=parseFloat(getComputedStyle(e).fontSize)*u;let b=0;
  for(const o of D.INK?.d?.q||[])if(o.ah?.[0]===k&&!/^(line|ray|mz)$/.test(o.k))b=Math.max(b,D.iBox(o)[3]-o.ah[4]+o.ah[2]*f);
  e.style.height=b>0?b/u+16*P.fr.z+'px':'0'}}
// 空白處接住新筆跡的範圍：到下一個東西為止，後面沒有東西就一路往下
const deep=()=>innerHeight*(CSS_.supports('overflow','clip')?3:1);
function reach(){const m=P.content.querySelector('.pj-main'),two=m?.classList.contains('two'),top=e=>e.getBoundingClientRect().top;if(!m)return;
 const next=e=>{for(let x=e;x!==m&&!(two&&x.parentNode===m);x=x.parentNode)for(let n=x.nextElementSibling;n;n=n.nextElementSibling)if(n.offsetHeight)return top(n);return m.nextElementSibling?m.getBoundingClientRect().bottom:Infinity};
 for(const e of m.querySelectorAll('.pj-pad')){const H=e.offsetHeight,end=next(e)-top(e);e.firstChild.style.height=(e.firstChild.dataset.a==='padr'&&!two?H:Math.max(H,Math.min(end,deep())))+'px'}}
// 深淺切換：按鈕寫的是按下去會變成的樣子
function lookBtn(){const b=P?.b.look;if(!b)return;b.firstChild.replaceWith(ic(LOOK.dark?'sun':'moon'));txt(b,LOOK.dark?'淺色':'深色')}

/* ── 題目畫面 ── */
function render(){
 if(!P)return;keepLay();place();
 const q=cur(),st=P.st,m=meta(q),g=q.group&&G.get(q.group),b=P.b,sol=lines(q.solution),top=P.scroll.scrollTop,F=P.fr,L=P.lay[q.id],old=P.old;
 const r=m.r==null||m.r===''?null:+m.r;
 P.meta.replaceChildren(...[q.no&&h('h2',{cls:'no'},`第 ${q.no} 題`),P.title&&P.title!==srcName(q)&&h('b',null,P.title),h('span',null,srcName(q)),h('b',null,TYPES[q.type]||''),h('span',null,`${num(+q.points||0)} 分`),
   h('span',null,(q.units||[]).join('、')),q.diff&&h('span',{cls:'dr'},'難度 '+q.diff),r!=null&&!isNaN(r)&&h('b',{cls:'dr'},`全國${metaOf(q).rk?'得分率':'答對率'} ${Math.round(r<=1?r*100:r)}%`)].filter(Boolean));

 const c=card(q,{mode:'read',head:false,grp:false,reveal:st.ans}),stem=c.firstElementChild,opts=c.querySelector('.opts'),fill=c.querySelector('.fill');
 stem.dataset.a='stem';if(fill)fill.dataset.a='fill';
 if(opts){[...opts.children].forEach((o,i)=>o.dataset.a='o'+i);opts.hidden=!st.opt}
 const a=h('div',{cls:'pj-a'}),f=h('div',{cls:'pj-f'}),bb=h('div',{cls:'pj-b2'});
 if(g){a.append(h('div',{cls:'pj-grp'},h('div',{cls:'pj-grph'},h('span',null,'題組：'+(g.label||'')),
     B(st.grp?'收起敘述':'展開敘述','展開或收起題組敘述',()=>{st.grp=!st.grp;render()},{'aria-expanded':String(st.grp)})),
   st.grp&&h('div',{'data-a':'grp'},tex(g.stem))));
  if(st.grp)addFig(f,g.fig,'gfig')}
 a.append(stem);addFig(f,q.fig,'fig');
 bb.append(...[opts,fill].filter(Boolean));
 if(st.hint&&m.h)bb.append(h('div',{cls:'pj-box','data-a':'hint'},m.h.slice(0,st.hint).map((t,i)=>h('div',null,h('span',{cls:'pj-lab'},i?'關鍵式':'方向'),tex(t)))));
 if(st.ans&&q.type==='essay')bb.append(h('div',{cls:'pj-box ans','data-a':'ans'},h('span',{cls:'pj-lab'},'參考答案'),tex(q.answer)));
 const ol=st.step&&!st.cmp&&sol.length?h('ol',{cls:'pj-steps','aria-label':'詳解'},sol.slice(0,st.step).map((x,i)=>h('li',{'data-a':'s'+i},tex(x)))):null;
 const fig=f.childElementCount>0,wide=F.v>=900,side=fig&&wide,split=!old&&!fig&&wide&&(L?L.s>0:st.step>0&&!st.cmp&&!hasInk()),half=!old&&!fig&&!split&&wide&&(fill||opts&&Math.max(...q.options.map(widthOf))<=17);
 let main,left=null;
 if(old){bb.append(...[ol].filter(Boolean));main=h('div',{cls:'pj-main'+(side?' side':'')},a,fig&&f,bb)}
 else{bb.append(pad('pad'));const r=pad('padr');
  main=side||split?h('div',{cls:'pj-main two '+(side?'side':'split')},left=h('div',{cls:'pj-l'},a,bb),h('div',{cls:'pj-r'},side&&f,r,ol))
   :half?h('div',{cls:'pj-main two half'},a,bb,h('div',{cls:'pj-r'},r,ol)):h('div',{cls:'pj-main'},a,fig&&[f,r],bb,!fig&&r,ol)}
 const box=h('div',{cls:'q pj-q t-'+q.type+(old?' pjo':'')+(wide?'':' nar')},main);
 if(st.cmp&&m.s2){const col=(t,xs,p)=>h('section',null,h('h3',null,t),h('ol',null,xs.map((x,i)=>h('li',{'data-a':p+i},tex(x)))));
  box.append(h('div',{cls:'pj-cmp'},col(m.s2.m||'解法一',sol,'cl'),col(m.s2.t||'解法二',lines(m.s2.s),'cr')))}
 if(st.solfig&&q.solFig){const w=h('div',{cls:'pj-solfig'});addFig(w,q.solFig,'solfig');box.append(w)}
 P.content.replaceChildren(box);

 txt(b.count,`${P.i+1}／${P.qs.length}`);
 b.prev.disabled=P.i===0;b.next.disabled=P.i===P.qs.length-1;
 b.opt.disabled=!opts;b.opt.setAttribute('aria-pressed',String(!!opts&&st.opt));
 b.hint.disabled=!m.h?.length;b.hint.setAttribute('aria-pressed',String(st.hint>0));
 txt(b.hint,st.hint?`提示 ${st.hint}/${Math.min(2,m.h?.length||0)}`:'提示');
 b.ans.setAttribute('aria-pressed',String(st.ans));
 b.step.disabled=!sol.length||(!st.cmp&&st.step>=sol.length);
 txt(b.step,st.step&&!st.cmp?`詳解 ${Math.min(st.step,sol.length)}/${sol.length}`:'詳解');
 b.all.disabled=!sol.length;txt(b.all,st.step>=sol.length&&sol.length&&!st.cmp?'收起詳解':'全部顯示');
 b.solfig.hidden=!q.solFig?.svg&&!q.solFig?.asset&&!q.solFig?.src&&!q.solFig?.p;b.solfig.setAttribute('aria-pressed',String(st.solfig));
 b.cmp.hidden=!m.s2;b.cmp.setAttribute('aria-pressed',String(st.cmp));
 b.small.disabled=F.k<=.7;b.big.disabled=F.k>=1.8;
 // 開著白板時題目是藏起來的，量不到大小：先放出來量，量完再藏回去
 const bd=P.el.classList.contains('dw-board');P.el.classList.remove('dw-board');
 if(P.new||L){P.new=false;autofit()}else setF(P.f);if(split)shrink(main,left);P.split=split;if(!old){rewrap();pads()}
 P.pin=!!left&&left.offsetHeight>0&&left.offsetHeight<=P.scroll.clientHeight-24&&!loose(left);left?.classList.toggle('pin',P.pin);
 P.el.classList.toggle('dw-board',bd);P.scroll.scrollTop=top;reach();paintSoon();
}
// 圖：依 SVG 原始比例放大到欄寬，高度不超過畫面
function addFig(to,fig,key){const img=figure(fig);if(!img)return;img.className='pj-fig';img.removeAttribute('width');img.removeAttribute('height');img.dataset.a=key;
 const tag=/^\s*(?:<\?xml[^>]*>\s*)?<svg[^>]*>/.exec(fig.svg||'')?.[0]||'';
 const v=/viewBox=["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(tag),wh=/ width=["']([\d.]+)["'][^>]*? height=["']([\d.]+)["']/.exec(tag),s=v||wh||(fig.p&&fig.h?[0,fig.w,fig.h]:null);
 if(s&&+s[2]){const ratio=s[1]/s[2],F=P.fr,H=Math.max(260,P.old?innerHeight-169:F.h*(key==='solfig'?.86:.72))*F.z;img.style.width=`min(100%, ${Math.round(H*ratio)}px)`;img.style.aspectRatio=String(ratio)}
 img.addEventListener('load',()=>paintSoon());to.append(img)}
// 太寬的數學式縮小到欄寬內
function fit(){for(const k of P.content.querySelectorAll('.katex')){if(k.closest('.katex-display'))continue;k.style.fontSize='';
  let p=k.parentElement;while(p&&getComputedStyle(p).display==='inline')p=p.parentElement;if(!p)continue;
  const cs=getComputedStyle(p),max=p.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),w=k.getBoundingClientRect().width;
  if(max>0&&w>max+P.fr.z){const fs=parseFloat(getComputedStyle(k).fontSize);k.style.fontSize=Math.max(12*P.fr.z,fs*max/w*.98)+'px'}}}
// 手寫工具列打開後還看得到的高度：字級先照這個高度抓，按下「手寫」時字才不會變大變小，題目也還釘得住
const view=()=>P.scroll.clientHeight+P.tools.offsetHeight-62;
// 題目比畫面高一點點時，把字縮小到剛好一頁（最多縮到八成）；差太多就不縮，照常捲動。老師自己放大過字就不動
const setF=f=>{P.f=f;P.el.style.setProperty('--fs',P.base*f+'px');fit()};
// 打開著的提示、參考答案不算進去，否則字型晚一點載入時，整題會突然縮小
function autofit(){const L=P.lay[cur().id],H=view();if(L)return setF(L.f||1);if(P.fr.k>1)return setF(1);
 const X=[...P.content.querySelectorAll('.pj-box')],f=(X.forEach(e=>e.hidden=true),[H-4,H+58].flatMap(room=>[1,.94,.87,.8].map(f=>[room,f])).find(([room,f])=>{setF(f);return P.content.offsetTop+P.content.offsetHeight<=room})?.[1]);
 X.forEach(e=>e.hidden=false);setF(f||1)}
// 左右分開時，讓左邊的題目整個放得進畫面才釘得住；同一題只算一次，字級才不會跳來跳去
function shrink(main,left){const set=k=>{main.style.fontSize=k+'em';fit()},had=P.lay[cur().id]?.s||P.sk;if(had)return set(had);
 for(const k of[.92,.85,.78,.72]){set(P.sk=k);if(left.offsetHeight<=view()-24)return}set(P.sk=.85)}
function reveal(s){requestAnimationFrame(()=>{const e=P?.content.querySelector(s);if(!e)return;const t=e.matches('ol.pj-steps')?e.lastElementChild:e;
  const a=t.getBoundingClientRect(),c=P.scroll.getBoundingClientRect();
  if(a.bottom>c.bottom-12)P.scroll.scrollTop+=Math.min(a.bottom-c.bottom+24,a.top-c.top-12)})}

function go(i){if(i<0||i>=P.qs.length)return;keepLay(1);P.split=false;P.new=true;P.sized=false;P.sk=0;P.i=i;P.st=fresh();open();closePop();closeExplore();P.scroll.scrollTop=0;render();P.scroll.scrollTop=0}
function hint(){const n=Math.min(2,meta(cur()).h?.length||0);if(!n)return;P.st.hint=(P.st.hint+1)%(n+1);render();if(P.st.hint)reveal('.pj-box:not(.ans)')}
function answer(){P.st.ans=!P.st.ans;if(P.st.ans)P.st.opt=true;render();if(P.st.ans)reveal(cur().type==='essay'?'.pj-box.ans':'.opt.r,.fill')}
function step(){const n=lines(cur().solution).length;if(!n)return;if(P.st.cmp){P.st.cmp=false;P.st.step=0}if(P.st.step>=n)return;P.st.step++;render();reveal('.pj-steps')}
// 寫過字的題目有自己的字級，在這一題按放大縮小才會變。自動縮小的比例留著不重算，否則按「字小」字反而會變大
function size(d){const L=P.lay[cur().id],z=k=>mid(.7,Math.round((k+d)*10)/10,1.8);P.k=z(P.k);store.set('pj.fs',P.k);if(L?.v){L.k=z(P.fr.k);L.b={};store.set('pj.lay',P.lay)}P.sized=true;render()}

/* ── 彈出清單、計時、動態圖 ── */
function closePop(){if(!P?.pop)return;P.pop.el.remove();P.pop.by.setAttribute('aria-expanded','false');P.pop=null}
function pop(kind){const was=P.pop?.kind;closePop();if(was===kind)return;
 const by=kind==='list'?P.b.count:P.b.time,many=new Set(P.qs.map(srcName)).size>1;
 const el=kind==='list'
  ?h('div',{cls:'pj-pop list',role:'group','aria-label':'題號清單'},P.qs.map((q,i)=>[many&&srcName(q)!==srcName(P.qs[i-1]||{})&&h('p',null,srcName(q)),B(many?q.no||'·':String(i+1),`跳到第 ${i+1} 題，${label(q)}`,()=>{go(i);P.el.focus()},{'aria-current':i===P.i?'true':null,'aria-pressed':String(i===P.i)})]))
  :h('div',{cls:'pj-pop time',role:'group','aria-label':'選擇倒數時間'},[1,3,5].map(n=>B(n+' 分',`倒數 ${n} 分鐘`,()=>{startTimer(n*60);closePop();P.el.focus()})));
 by.setAttribute('aria-expanded','true');P.el.append(el);P.pop={kind,el,by};el.style.bottom=(P.bar.offsetHeight+P.tools.offsetHeight+6)+'px';(el.querySelector('[aria-current]')||el.querySelector('button'))?.scrollIntoView({block:'nearest'});
}
function startTimer(sec){clearInterval(P.timer?.iv);const end=Date.now()+sec*1000;
 const tick=()=>{if(!P)return;const left=Math.max(0,Math.ceil((end-Date.now())/1000));
  P.clockOut.textContent=left?`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`:'時間到';
  P.clock.classList.toggle('up',!left);if(!left)clearInterval(P.timer.iv)};
 P.timer={iv:setInterval(tick,200)};P.clock.hidden=false;tick();paintSoon()}
function stopTimer(){clearInterval(P.timer?.iv);P.timer=null;P.clock.hidden=true;P.clock.classList.remove('up');P.el.focus()}
function closeExplore(){if(!P?.ex)return;P.ex.remove();P.ex=null;P.el.focus({preventScroll:true})}

/* ── 鍵盤 ── */
// 空白鍵固定是下一步詳解；只有用 Tab 移到按鈕上時，才當作按下那個按鈕
const onBtn=e=>P.tab&&e.target.closest?.('button');
function onKey(e){
 if(!P)return;if(e.key==='Tab')P.tab=true;
 if(P.hand&&!P.ex&&!(P.pop&&e.key==='Escape')&&!e.target.closest?.('input:not([type=range]),textarea,select')&&DRAW.key(e)){e.preventDefault();e.stopPropagation();return}
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(e.repeat)return;if(P.ex)closeExplore();else if(P.pop){closePop();P.el.focus()}else if(P.hand)hand();else close();return}
 if(P.ex||e.target.closest?.('input,textarea,select'))return;   // 動態圖的滑桿自己處理方向鍵
 e.stopPropagation();
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Tab'||e.key===' '&&onBtn(e))return;
 const k=e.key.length===1?e.key.toLowerCase():e.key;
 const act={ArrowLeft:()=>go(P.i-1),PageUp:()=>go(P.i-1),ArrowRight:()=>go(P.i+1),PageDown:()=>go(P.i+1),' ':step,a:answer,h:hint,d:hand,
   ArrowUp:()=>P.scroll.scrollBy(0,-120),ArrowDown:()=>P.scroll.scrollBy(0,120)}[k];
 if(act){e.preventDefault();if(!(e.repeat&&(k===' '||k==='a'||k==='h'||k==='d')))act()}
}

/* ── 手寫：引擎在 draw.js ── */
function hand(){P.hand=!P.hand;closePop();P.b.hand.setAttribute('aria-pressed',String(P.hand));DRAW.show(P.hand);render();if(P.hand)P.b.hand.scrollIntoView({block:'nearest',inline:'center'})}
function paintSoon(){if(!P||P.raf)return;P.raf=requestAnimationFrame(()=>{if(P){P.raf=0;reach();DRAW.relayout()}})}
window.present=present;window.closePresent=close;
})();
