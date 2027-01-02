// 投影作答：present(ids, start=0, title='')。需要 core.js 的全域；metaOf、exploreFor、explore 有才用。
(()=>{
'use strict';
let P=null,LAST=null; // LAST：還沒打成績就離開時的作答，再投影同一份會接著用（只留到關閉網頁）

const CSS=`
.pj{position:fixed;inset:0;height:100%;height:100dvh;z-index:1000;background:#fff;color:var(--ink);display:flex;flex-direction:column;font:16px/1.5 "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;text-align:left}
.pj *{box-sizing:border-box;min-width:0}
.pj-top{display:flex;gap:4px 12px;align-items:center;padding:4px 8px 4px clamp(12px,1.6vw,28px);border-bottom:1px solid var(--line);background:var(--soft);flex:none}
.pj-meta{flex:1 1 0;display:flex;flex-wrap:wrap;gap:0 14px;font-size:clamp(14px,1.05vw,20px);line-height:1.35;color:var(--sub)}
.pj .pj-meta .dr{display:inline}.pj .pj-meta .p5.dr{display:flex;flex:1 0 100%;margin:1px 0 0;font-size:13px;gap:3px;flex-wrap:nowrap}.pj .pj-meta .p5>span{padding:0 4px;gap:3px;white-space:nowrap}
.pj-side{flex:1 1 0}
.pj-meta b{color:var(--ink)}
.pj-clock{display:flex;gap:8px;align-items:center;flex:none;position:sticky;right:0;z-index:1;border-radius:8px;padding:0 0 0 10px;background:#fff;border:1.5px solid var(--line)}
.pj-clock output{font-size:clamp(24px,1.9vw,36px);font-weight:900;line-height:1.1;white-space:nowrap;font-variant-numeric:tabular-nums}
.pj-clock.up{background:var(--no);border-color:var(--no);color:#fff}
.pj-clock .pj-btn{margin:-1.5px;align-self:stretch}
.pj:has(.pj-pop.time) .toast{top:auto;bottom:90px}
.pj-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;position:relative;scrollbar-width:none}
.pj-scroll::-webkit-scrollbar{display:none}
/* 自己畫的滑條：浮在右邊，不佔版面寬度 */
.pj-sb{position:absolute;top:4px;bottom:4px;right:0;width:18px;z-index:3;touch-action:none;cursor:default}
.pj-sb[hidden],#tv.bd .pj-sb{display:none}
.pj-sb i{position:absolute;right:3px;width:9px;border-radius:5px;background:#9aa6c4}
.pj-sb:hover i,.pj-sb.on i{background:var(--blue)}
@media(max-width:700px){.pj-sb{width:14px}.pj-sb i{right:2px;width:6px}}
@media(pointer:coarse){.pj-sb{width:28px}.pj-sb i{width:14px}}
@media(pointer:coarse) and (max-width:700px){.pj-sb{width:20px}.pj-sb i{width:9px}}
.pj-stage{position:relative;min-height:100%;padding:clamp(12px,1.8vw,30px) calc(clamp(12px,2.5vw,40px) * var(--pjz,1)) 40px;isolation:isolate}
.pj .pj-q{font-size:calc(clamp(20px,1.9vw,32px) * var(--pjk,1) * var(--pjz,1));line-height:1.7}
.pj-main{display:grid;grid-template-columns:minmax(0,1fr);grid-template-areas:"a" "f" "b";gap:6px 32px}
.pj-main:not(:has(>.pj-f)){row-gap:0}.pj-main.side{row-gap:2px}
.pj-a{grid-area:a}.pj-f{grid-area:f;display:grid;gap:12px;align-content:start;justify-items:center}.pj-b2{grid-area:b}
@media(min-width:900px){.pj-main.side{grid-template-columns:minmax(0,11fr) minmax(0,9fr);grid-template-areas:"a f" "b f";grid-template-rows:auto 1fr}.pj-main.side .pj-f{position:sticky;top:12px;align-self:start}}
.pj .pj-fig{display:block;height:auto;max-width:100%;max-height:none;margin:0 auto;object-fit:contain}
.pj .pj-grp{background:#fff8e5;border-radius:10px;padding:8px 14px;margin-bottom:12px}
.pj-grph .pj-btn{position:relative;z-index:3}
.pj-grph{display:flex;gap:10px;align-items:center;justify-content:space-between;font:700 16px "Noto Sans TC",sans-serif;color:var(--sub)}
.pj .opts{gap:0;margin-top:0;grid-auto-rows:1fr}.pj-ne .opts{grid-auto-rows:auto}
.pj .opt{grid-template-columns:1.6em minmax(0,1fr);gap:.4em;padding:0 8px;min-height:0;border-width:1px;line-height:1.5}
.pj .opt .bub{width:1.6em;height:1.6em;font-size:.72em;justify-self:center}
.pj .opt>.bub{font-size:.9em;width:1.52em;height:1.52em}
.pj button.opt{cursor:default}.pj button.opt>.bub{position:relative;cursor:pointer}.pj button.opt>.bub::after{content:'';position:absolute;inset:-2px -9px}
.pj .opt.r{background:var(--okb);font-weight:700}
.pj .opts{grid-template-columns:minmax(0,1fr)}
.pj .opt.w{background:var(--nob)}
.pj .opts>.opt{padding-block:.195em}
.pj .opts>.opt:has(.mfrac){padding-block:.22em;line-height:1.75}
/* 選項沒有外框；選取時只有前面的數字變色 */
.pj button.opt,.pj button.opt:hover,.pj button.opt[aria-checked=true]{background:none;border-color:transparent;outline:none;-webkit-tap-highlight-color:transparent}
.pj button.opt:hover .bub{border-color:var(--tc)}.pj button.opt:focus-visible .bub{outline:3px solid #ffb000;outline-offset:2px}
.pj .opt .bub.miss{border-width:3px}
.pj .tapf small{font-size:max(16px,.5em)}.pj .fill .sub{font-size:max(16px,.6em)}
.pj .pad{width:min(100%,560px);font-size:max(20px,.8em)}.pj .pad button{font-size:1.2em;min-height:52px;line-height:1.2}.pj .pad button[style]{font-size:1em}
.pj .cell{min-height:52px}
.pj-vd{display:flex;flex-wrap:wrap;gap:0 16px;margin:12px 0 0;padding:4px 14px;border-radius:10px;background:var(--nob);color:var(--no);font-size:.8em}
.pj-vd.ok{background:var(--okb);color:var(--ok)}
.pj-es{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;font:700 max(16px,.55em) "Noto Sans TC",sans-serif}
.pj-es .pj-btn{font-size:18px}
.pj .fill{margin-top:14px;padding:14px}.pj .fill .katex{font-size:1.25em}
.pj-box{border-radius:10px;padding:8px 14px;margin-top:14px;background:var(--warnb)}
.pj-box.ans{background:var(--okb)}
.pj-lab{display:block;font:700 max(15px,.55em) "Noto Sans TC",sans-serif;color:var(--sub)}
.pj-steps{margin:14px 0 0;padding-left:1.6em;border-top:2px solid var(--line);padding-top:8px}.pj-steps li{margin-bottom:.35em;padding-left:4px}
.pj-steps .katex .base:has(.mfrac){padding-block:.14em}
/* 詳解：步驟在左、詳解圖在右；窄畫面圖在步驟下面 */
.pj-solw{display:grid;grid-template-columns:minmax(0,1fr);gap:0 32px;border-top:2px solid var(--line);margin-top:14px}
.pj-solw .pj-steps{border-top:0;margin-top:0}
.pj-solfig{margin-top:14px}
@media(min-width:900px){.pj-solw:has(.pj-solfig){grid-template-columns:minmax(0,11fr) minmax(0,9fr)}#tv.hb .pj-solw{grid-template-columns:minmax(0,1fr)}.pj-solw .pj-solfig{position:sticky;top:12px;align-self:start}#tv.hb .pj-solw .pj-solfig{position:static}}
.pj-cmp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:18px;align-items:start}
.pj-cmp>section{border:2px solid var(--line);border-radius:10px;padding:8px 14px}
.pj-cmp h3{font:900 max(17px,.75em) "Noto Sans TC",sans-serif;color:var(--blue);margin:0 0 6px}
.pj-cmp ol{margin:0;padding-left:1.5em}
@media(max-width:899px){.pj-cmp{grid-template-columns:minmax(0,1fr)}}
.pj-bar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 8px;border-top:1px solid var(--line);background:var(--soft)}
.pj-bar{padding-bottom:calc(4px + env(safe-area-inset-bottom))}
.pj-mid{flex:0 1 auto;display:flex;gap:14px;overflow-x:auto;justify-content:safe center;padding:3px;scrollbar-width:thin}
.pj-g{display:flex;gap:4px;flex:none;align-items:center}
.pj-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:36px;min-height:36px;padding:2px 9px;border:1.5px solid var(--line);border-radius:8px;background:#fff;color:var(--ink);font:700 14px/1.2 "Noto Sans TC",sans-serif;white-space:nowrap;cursor:pointer}
.pj-btn:hover{border-color:var(--blue)}
.pj-btn[aria-pressed=true],.pj-btn[aria-expanded=true]{background:var(--blue);border-color:var(--blue);color:#fff}
.pj-btn[disabled]{opacity:.35;cursor:default}
.pj-btn i{width:16px;height:16px;border-radius:4px;border:1.5px solid #fff;box-shadow:0 0 0 1px var(--line)}
.pj-bar .pj-ar{font-size:21px;line-height:1;min-width:44px}
.pj-pc{min-width:54px;font-variant-numeric:tabular-nums}
.pj-count{font-variant-numeric:tabular-nums;min-width:62px}
.pj-pop{position:absolute;z-index:5;background:#fff;border:2px solid var(--blue);border-radius:12px;padding:10px;max-height:60%;overflow:auto;box-shadow:0 8px 30px #0003}
.pj-pop.list{left:8px;width:min(440px,calc(100% - 16px));display:grid;grid-template-columns:repeat(auto-fill,minmax(48px,1fr));gap:6px}
.pj-pop.list .pj-btn{padding:0;min-width:0}
.pj-pop.list .did:not([aria-pressed=true]){background:var(--blue2);border-color:var(--blue)}
.pj-pop.list .ok:not([aria-pressed=true]){background:var(--okb);border-color:var(--ok);color:var(--ok)}
.pj-pop.list .no:not([aria-pressed=true]){background:var(--nob);border-color:var(--no);color:var(--no)}
.pj-pop.list>div{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin-top:4px}
.pj-pop.time{display:grid;gap:10px;max-width:calc(100% - 16px)}
.pj-pop.time>div{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:center}
.pj-num{display:flex;align-items:center;justify-content:center;gap:5px;font:700 20px "Noto Sans TC",sans-serif}
.pj-num span{margin:0 6px 0 2px}
.pj-dg{width:50px;height:64px;padding:0;border:2px solid var(--blue);border-radius:10px;background:var(--blue2);color:var(--blue);font:900 38px/1 "Noto Sans TC",sans-serif;font-variant-numeric:tabular-nums;touch-action:manipulation;user-select:none;-webkit-tap-highlight-color:transparent}
.pj-clock output small{font-size:.5em;margin:0 .12em}
@media(max-width:420px){.pj-dg{width:43px;height:58px;font-size:32px}.pj-num{gap:4px}.pj-num span{margin:0 2px 0 0}}
.pj-btn.go{background:var(--blue);border-color:var(--blue);color:#fff;padding-inline:14px}
.pj-pop .pj-btn,.pj-ex .pj-btn{min-height:44px;min-width:44px;font-size:15px}
.pj-ex{position:absolute;inset:0;z-index:70;background:#fff;display:flex;flex-direction:column;padding:10px clamp(10px,2vw,30px);gap:8px}
.pj-ex>.pj-btn{align-self:flex-end}
.pj-exb{flex:1;min-height:0;overflow:auto}
.pj .toast{top:56px;bottom:auto;z-index:80}
.pj-gr{display:grid;gap:clamp(14px,1.6vw,26px);width:min(100%,1200px);margin:0 auto;padding-bottom:30px;font-size:clamp(17px,1.5vw,28px)}
.pj-gr h2{font-size:1.1em;line-height:1.35;margin:0}.pj-gr h3{font-size:1em;margin:0 0 8px}.pj-gr p{margin:0}
.pj-sc{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 28px}
.pj-sc b{font-size:clamp(52px,7vw,120px);font-weight:900;line-height:1.1;color:var(--blue);font-variant-numeric:tabular-nums}.pj-sc small{font-size:.45em;color:var(--sub)}
.pj-gs{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(62px,6.4vw,110px),1fr));gap:8px}
.pj-gs button{border:2px solid var(--line);border-radius:10px;background:#fff;padding:6px 2px;min-height:60px;display:grid;justify-items:center;gap:0;font-weight:900;font-size:1.05em;line-height:1.3}
.pj-gs small{font-size:max(14px,.62em);font-weight:700}
.pj-gs .ok{background:var(--okb);border-color:var(--ok);color:var(--ok)}.pj-gs .no{background:var(--nob);border-color:var(--no);color:var(--no)}.pj-gs .wait{background:var(--warnb);border-color:var(--warn);color:var(--warn)}.pj-gs button:hover{box-shadow:0 0 0 2px var(--blue)}
.pj-gr .bar{font-size:.85em;grid-template-columns:minmax(6em,11em) minmax(0,1fr) 5.5em}
.pj-gr .pj-es{font-size:.9em;margin:0 0 6px}.pj-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pj-ex .pj-btn{font-size:17px;padding-inline:16px}.pj-ex .pj-es .pj-btn{padding-inline:4px}
@media(max-width:1100px){.pj-btn{font-size:14px;padding:2px 7px}.pj-mid{gap:8px}.pj-bar{gap:6px}
.pj-top{flex-wrap:wrap}.pj-meta{flex:1 1 60%}.pj-side{display:none}.pj-mid{order:3;flex:1 0 100%;padding-block:0}}
@media(max-height:500px) and (min-width:640px){.pj-top{flex-wrap:nowrap;padding-block:2px}.pj-meta{flex:1 1 0;max-height:2.7em;overflow:hidden}.pj-mid{order:0;flex:0 1 auto}.pj-clock output{font-size:24px}}
@media(max-width:700px){.pj-meta{flex:1 1 0}.pj-clock output{font-size:24px}.pj-top{padding:4px 8px}.pj-mid{justify-content:safe start}
.pj-bar>.pj-g{gap:3px}.pj-bar>.pj-g>.pj-btn{padding-inline:5px;min-width:36px}.pj-bar .pj-count{min-width:56px}}
`;

const meta=q=>{try{return(typeof metaOf==='function'&&metaOf(q))||{}}catch{return{}}};
const lines=s=>(Array.isArray(s)?s:String(s??'').split('\n')).filter(x=>String(x).trim());
const fresh=()=>({opt:true,hint:0,ans:false,sol:false,cmp:false,grp:true});
const B=(text,label,fn,at)=>h('button',{type:'button',cls:'pj-btn','aria-label':label,title:label,on:{click:fn},...at},text);
const G_=(...k)=>h('div',{cls:'pj-g'},k);
const cur=()=>P.qs[P.i],inPop=e=>!!P?.pop&&(P.pop.el.contains(e.target)||P.pop.by.contains(e.target));

function present(ids,start=0,title=''){
 const qs=(ids||[]).map(id=>Q.get(id)).filter(Boolean);
 if(!qs.length){toast('沒有可投影的題目');return}
 if(!window.DRAW){toast('畫圖工具載入中…');drawReady().then(()=>window.DRAW?present(ids,start,title):toast('畫圖工具沒有載入，請重新整理再試'));return}
 if(P)close();$('toast').replaceChildren();
 if(!document.getElementById('pj-css'))document.head.append(h('style',{id:'pj-css'},CSS));
 const first=Q.get(ids[start]),at=first?qs.indexOf(first):0;
 const key=qs.map(q=>q.id).join(),old=LAST?.key===key?LAST.a:null;
 P={qs,key,ov:{},sh:new Set(),eq:{},fk:1,fkey:'',pg:{...store.get('pj.pg')},a:old||{},g:false,i:Math.max(0,at),title,st:fresh(),k:Math.min(1.1,Math.max(.6,Math.round((+store.get('pj.fs2')||1)*10)/10)),
   back:{x:scrollX,y:scrollY,focus:document.activeElement,o:document.documentElement.style.overflow,bo:document.body.style.overflow},
   nd:true,timer:null,pop:null,ex:null,off:[]};
 build();
 const tst=document.getElementById('toast');if(tst){P.tst={el:tst,mark:document.createComment('toast')};tst.replaceWith(P.tst.mark);P.el.append(tst)} // 提示訊息要在投影（含全螢幕）裡才看得到
 document.documentElement.style.overflow=document.body.style.overflow='hidden';
 P.inert=[...document.body.children].filter(e=>e!==P.el&&!e.inert);P.inert.forEach(e=>e.inert=true);
 const on=(t,n,f,o)=>{t.addEventListener(n,f,o);P.off.push(()=>t.removeEventListener(n,f,o))};
 on(window,'keydown',onKey,true);
 on(P.el,'pointerdown',e=>{if(!P.pop||P.pop.el.contains(e.target)||P.pop.by.contains(e.target))return;closePop();if(e.target.id==='ink'){e.preventDefault();e.stopPropagation()}},true); // 點別處就收起；點在畫布上的這一下不要畫出東西
 on(window,'keyup',e=>{if(e.key===' '&&!P.ex&&!inPop(e))e.preventDefault()},true);
 on(window,'resize',()=>{render()});
 on(document,'fullscreenchange',()=>{if(P)P.full.hidden=!!document.fullscreenElement});
 P.ro=new ResizeObserver(()=>{if(P&&P.fbox!==boxNow()&&!P.content.querySelector('.pad'))render();paintSoon()});P.ro.observe(P.scroll);P.ro.observe(P.content);P.ro2=new ResizeObserver(barPut);P.ro2.observe(P.stage);P.ro2.observe(P.scroll);
 const again=()=>{if(P){P.fkey='';if(P.content.querySelector('.pad')){fit();paintSoon()}else render()}}; // 字型載入後高度會變，重新算一次
 document.fonts?.ready.then(again);if(document.fonts)on(document.fonts,'loadingdone',again);
 goFull();DRAW.load(cur().id);render();P.el.focus({preventScroll:true});
 if(old)toast('已接續剛才的作答，要重來請點題號');
}

function goFull(){try{const r=P.el.requestFullscreen?.({navigationUI:'hide'});r?.catch(()=>{})}catch{}}

function close(){
 if(!P)return;const p=P;LAST=!p.g&&Object.keys(p.a).length?{key:p.key,a:p.a}:null;keepPages();DRAW.unmount();
 clearInterval(p.timer?.iv);p.ro.disconnect();p.ro2.disconnect();p.off.forEach(f=>f());cancelAnimationFrame(p.raf);P=null;
 if(document.fullscreenElement===p.el)document.exitFullscreen().catch(()=>{});
 p.tst?.mark.replaceWith(p.tst.el);
 p.el.remove();p.inert.forEach(e=>e.inert=false);
 document.documentElement.style.overflow=p.back.o;document.body.style.overflow=p.back.bo;
 const restore=()=>{scrollTo({left:p.back.x,top:p.back.y,behavior:'instant'})};
 p.back.focus?.focus?.({preventScroll:true});restore();requestAnimationFrame(restore);
}

function build(){
 const el=h('div',{cls:'pj',role:'dialog','aria-modal':'true','aria-label':'投影作答'+(P.title?'：'+P.title:''),tabindex:'-1'});
 P.el=el;
 P.meta=h('div',{cls:'pj-meta'});
 P.clockOut=h('output',{'aria-label':'剩餘時間'});
 P.clock=h('div',{cls:'pj-clock',hidden:true,role:'timer'},P.clockOut,B('停止','停止計時',stopTimer));
 P.content=h('div',{cls:'pj-content',on:{click:picked}});
 P.content.addEventListener('click',e=>{if(e.detail&&e.target.closest('button.opt')&&!e.target.closest('.bub')){e.preventDefault();e.stopPropagation()}},true); // 選項只有點前面的號碼才算；鍵盤操作不受影響
 P.stage=h('div',{cls:'pj-stage'},P.content);
 P.scroll=h('div',{cls:'pj-scroll'},P.stage);

 const b=P.b={};
 b.prev=B('←','上一題（←）',()=>go(P.i-1));
 b.count=B('','題號清單，跳到指定題目',()=>pop('list'),{'aria-expanded':'false'});b.count.classList.add('pj-count');b.prev.classList.add('pj-ar');
 b.next=B('→','下一題（→）',()=>go(P.i+1));
 b.next.classList.add('pj-ar');
 b.grade=B('打成績','打成績，看得分和對錯',()=>grade());b.grade.classList.add('go');
 b.opt=B('選項','顯示或隱藏選項、作答格',()=>{P.st.opt=!P.st.opt;render();if(P.st.opt)P.content.querySelector('.tapf')?.click()}); // 選填：叫出作答格時直接展開數字鍵
 b.dr=B('','',()=>{P.nd=!P.nd;render()}); // 難度和答對率一起隱藏或顯示；每次開始投影都先隱藏
 b.hint=B('提示','顯示提示（H）',hint);
 b.ans=B('答案','顯示或隱藏答案（A）',answer);
 b.step=B('詳解','顯示或收起整份詳解，含詳解圖（空白鍵）',step);
 b.cmp=B('兩種解法','兩種解法左右對照',()=>{P.st.cmp=!P.st.cmp;render();if(P.st.cmp)reveal('.pj-cmp')});
 b.pc=B('','',nextSize);b.pc.classList.add('pj-pc');
 b.time=B('計時','倒數計時，可選分和秒',()=>pop('time'),{'aria-expanded':'false'});
 P.full=B('全螢幕','進入全螢幕',goFull);P.full.hidden=!!document.fullscreenElement||!el.requestFullscreen;
 b.page=B('加一頁','',addPage);
 b.exit=B('離開','離開投影（Esc）',close);b.exit.classList.add('pj-exit');

 P.top=h('div',{cls:'pj-top'},P.meta,
   h('div',{cls:'pj-mid',role:'toolbar','aria-label':'題目顯示'},G_(b.opt,b.hint,b.ans,b.step,b.cmp),G_(b.dr,b.pc),G_(b.time,b.page,P.full,P.clock)),
   h('div',{cls:'pj-side'}));
 P.bar=h('div',{cls:'pj-bar'},G_(b.prev,b.count,b.next,b.grade),b.exit); // 畫圖工具列由 draw.js 放在中間
 el.append(P.top,P.scroll);
 document.body.append(el);
 DRAW.mount({el,bar:P.bar,scroll:P.scroll,stage:P.stage,content:P.content,name:()=>label(cur()),pages:()=>P?.pg[cur().id]||0,resize:()=>{if(!P)return;if(P.dk!==dockH()&&!P.content.querySelector('.pad'))render();else fit();paintSoon()},
  body:()=>{const q=cur(),g=q.group&&G.get(q.group);return[g?.stem,q.stem,...(P.st.opt?q.options||[]:[]),...(P.st.sol?lines(q.solution):[])].filter(Boolean).join('\n')}});
 bar();
}

/* ── 右邊的滑條 ── */
function bar(){const c=P.scroll,e=P.sb=h('div',{cls:'pj-sb','aria-hidden':'true',hidden:true},h('i')),t=e.firstChild;let grab=null;c.parentElement.append(e);
 const span=()=>e.clientHeight-t.offsetHeight,put=y=>{const m=span();if(m>0)c.scrollTop=(y-e.getBoundingClientRect().top-grab)/m*(c.scrollHeight-c.clientHeight)};
 e.addEventListener('pointerdown',v=>{v.preventDefault();v.stopPropagation();const r=t.getBoundingClientRect(),on=v.clientY>=r.top-12&&v.clientY<=r.bottom+12;if(!on&&v.pointerType==='touch')return; // 手指要拖到滑條本身才動，手掌碰到上下空白處不會跳
  grab=on?v.clientY-r.top:r.height/2;e.classList.add('on');try{e.setPointerCapture(v.pointerId)}catch{}if(!on)put(v.clientY)});
 e.addEventListener('pointermove',v=>{if(grab!=null)put(v.clientY)});
 for(const n of['pointerup','pointercancel'])e.addEventListener(n,()=>{grab=null;e.classList.remove('on')});
 e.addEventListener('wheel',v=>{v.preventDefault();c.scrollTop+=v.deltaY},{passive:false});
 c.addEventListener('scroll',barPut,{passive:true})}
function barPut(){if(!P?.sb)return;const c=P.scroll,e=P.sb,t=e.firstChild,H=c.scrollHeight,v=c.clientHeight;e.hidden=H<=v+2;if(e.hidden)return;
 const L=e.clientHeight,z=Math.max(36,L*v/H);t.style.height=z+'px';t.style.top=(L-z)*Math.min(1,c.scrollTop/(H-v))+'px'}

/* ── 題目畫面 ── */
// 題目加選項一個畫面放不下時，以 10% 為一級自動縮小到放得下（最小 60%、16px）；再小也放不下的維持原本大小。
// 只看題目本身，開提示、答案、詳解都不會改變字級。手動調整字級的那一題以手動的為準（P.ov，題目區寬度改變時重新配）
function render(){
 if(!P)return;
 const q=cur(),c=P.scroll,box0=P.fbox=boxNow(),me=P.oid=q.id+'|'+box0,dk=dockH(),key=[me,P.k,P.ov[me]||'',dk].join();P.dk=dk;
 if(P.fkey!==key){P.fkey=key;P.fk=1;P.ff=0;
  if(!P.ov[me]&&c.clientHeight){const st=P.st;P.el.classList.remove('pj-ne');P.st=fresh();draw();P.st=st;
   const box=P.content.querySelector('.pj-q'),px=parseFloat(getComputedStyle(box).fontSize),cs=getComputedStyle(P.stage),pad=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom)+2,ok=e=>P.content.offsetHeight+pad<=c.clientHeight+(e||0);
   const low=Math.min(1,Math.max(6,Math.ceil(160*P.k/px))/10/P.k),H=[...P.content.querySelectorAll('.opts>.opt')].map(e=>e.offsetHeight);
   const best=()=>{scale(P.k,1);fit();if(ok())return 1;let base=ok(dk)?1:0; // base：沒有選單時的字級；讓位後放不下就維持 base，不會反而變大
    for(let z=Math.round(P.k*10)-1;z/10/P.k>=low-.001;z--){const k=z/10/P.k;scale(P.k*k,k);fit();if(!base&&ok(dk))base=k;if(ok())return k}return base};
   // 選項等行距；選項長短差太多，等行距會讓字多縮一級以上時才照各自的高度
   let a=best(),e=true;if(new Set(H).size>1){P.el.classList.add('pj-ne');const b=best();e=a?a>=b-.11:!b&&Math.max(...H)<=1.6*Math.min(...H);if(!e)a=b}
   P.eq[me]=e;P.fk=a||1;if(!a)P.ff=Math.max(.85,low);if(P.fk<1)P.sh.add(me)}} // 縮到最小還放不下：字恢復原本大小、可以捲動，圖不要跟著變大
 P.el.classList.toggle('pj-ne',P.eq[me]===false);
 draw();
}
// 題目區大小，以畫圖選單讓位前的為準；dockH：選單停在上下時佔的高度
const cssN=(k,d)=>+P.el.style.getPropertyValue(k)||d,dockH=()=>cssN('--pjn',0);
const boxNow=()=>Math.round(P.scroll.clientWidth/cssN('--pjz',1)/4)+'x'+Math.round((P.scroll.clientHeight+dockH())/2);
const scale=(k,f)=>{P.el.style.setProperty('--pjk',k);P.el.style.setProperty('--pjf',f)},sizeNow=()=>P.ov[P.oid]||P.k*P.fk;
function draw(){
 const q=cur(),st=P.st,m=meta(q),g=q.group&&G.get(q.group),b=P.b,sol=lines(q.solution),top=P.scroll.scrollTop;
 scale(sizeNow(),P.ff||Math.min(1,sizeNow()/P.k));
 const r=m.r==null||m.r===''?null:+m.r;
 P.meta.replaceChildren(...[P.title&&P.title!==srcName(q)&&h('b',null,P.title),h('span',null,srcName(q)),q.no&&h('b',null,`第 ${q.no} 題`),h('span',null,TYPES[q.type]||''),
   h('span',null,(q.units||[]).flatMap((u,i)=>[i?'、':'',h('span',{style:'display:inline-block'},u)])),!P.nd&&q.diff&&h('span',{cls:'dr'},'難度 '+q.diff),!P.nd&&r!=null&&!isNaN(r)&&h('b',{cls:'dr'},`${metaOf(q).rs==='北北基'?'北北基':'全國'}${metaOf(q).rk?'得分率':'答對率'} ${Math.round(r<=1?r*100:r)}%`),!P.nd&&typeof five==='function'&&five(q)].filter(Boolean));

 // 選擇、選填可以直接作答；按「答案」就標出對錯；打完成績後不能再改
 const av=P.a[q.id],has=filled(q),es=q.type==='essay';
 const c=card(q,{mode:es?'read':st.ans?(has?'mark':'read'):P.g?'read':'do',head:false,grp:false,reveal:st.ans,tap:true,a:av??null,onA:a=>{P.a[q.id]=a}}),stem=c.firstElementChild,opts=c.querySelector('.opts'),fill=c.querySelector('.fill');
 stem.dataset.a='stem';if(fill){fill.dataset.a='fill';fill.hidden=!st.opt}
 if(opts){marks(opts);opts.hidden=!st.opt}
 const a=h('div',{cls:'pj-a'}),f=h('div',{cls:'pj-f'}),bb=h('div',{cls:'pj-b2'});
 if(g){a.append(h('div',{cls:'pj-grp'},h('div',{cls:'pj-grph'},h('span',null,'題組：'+(g.label||'')),
     B(st.grp?'收起敘述':'展開敘述','展開或收起題組敘述',()=>{st.grp=!st.grp;render()},{'aria-expanded':String(st.grp)})),
   st.grp&&h('div',{'data-a':'grp'},tex(g.stem))));
  if(st.grp)addFig(f,g.fig,'gfig')}
 a.append(stem);addFig(f,q.fig,'fig');
 bb.append(...[opts,fill].filter(Boolean));
 if(st.ans&&!es&&(has||P.g))bb.append(verdict(q));
 if(st.hint&&m.h)bb.append(h('div',{cls:'pj-box','data-a':'hint'},m.h.slice(0,st.hint).map((t,i)=>h('div',null,h('span',{cls:'pj-lab'},i?'關鍵式':'方向'),tex(t)))));
 if(st.ans&&q.type==='essay')bb.append(h('div',{cls:'pj-box ans','data-a':'ans'},h('span',{cls:'pj-lab'},'參考答案'),tex(q.answer)),points(q,'這題給幾分',render));
 const main=h('div',{cls:'pj-main'+(f.childElementCount?' side':'')},a,f.childElementCount?f:null,bb);
 const box=h('div',{cls:'q pj-q t-'+q.type},main);
 if(st.cmp&&m.s2){const col=(t,xs,p)=>h('section',null,h('h3',null,t),h('ol',null,xs.map((x,i)=>h('li',{'data-a':p+i},tex(x)))));
  box.append(h('div',{cls:'pj-cmp'},col(m.s2.m||'解法一',sol,'cl'),col(m.s2.t||'解法二',lines(m.s2.s),'cr')))}
 let sf=null;if((st.sol||st.cmp)&&q.solFig){sf=h('div',{cls:'pj-solfig'});addFig(sf,q.solFig,'solfig');if(!sf.childElementCount)sf=null}
 if(st.sol&&!st.cmp&&sol.length)box.append(h('div',{cls:'pj-solw'},h('ol',{cls:'pj-steps','aria-label':'詳解'},sol.map((x,i)=>h('li',{'data-a':'s'+i},tex(x)))),sf));else if(sf)box.append(sf)
 P.content.replaceChildren(box);

 b.count.textContent=`${P.i+1}／${P.qs.length}`;
 b.prev.disabled=P.i===0;const end=P.i===P.qs.length-1;b.next.hidden=end;b.grade.hidden=!end&&!P.g;b.grade.textContent=P.g?'成績':'打成績';
 const box1=opts||fill;b.opt.disabled=!box1;b.opt.setAttribute('aria-pressed',String(!!box1&&st.opt));
 const pg=P.pg[q.id]||0;const less=pg>1||pg&&P.dn===q.id;b.page.textContent=less?'收一頁':'加一頁';b.page.title=less?'收回最下面一頁空白，寫過的頁會留著':'在題目下方多一頁空白，最多兩頁';b.page.setAttribute('aria-label',b.page.title);
 b.dr.textContent='難度';b.dr.setAttribute('aria-pressed',String(!P.nd));b.dr.title=(P.nd?'顯示':'隱藏')+'難度和答對率';b.dr.setAttribute('aria-label',b.dr.title);
 b.hint.disabled=!m.h?.length;b.hint.setAttribute('aria-pressed',String(st.hint>0));
 b.hint.textContent=st.hint?`提示 ${st.hint}/${Math.min(2,m.h?.length||0)}`:'提示';
 b.ans.setAttribute('aria-pressed',String(st.ans));
 b.step.disabled=!sol.length;b.step.setAttribute('aria-pressed',String(st.sol&&!st.cmp));
 b.cmp.hidden=!m.s2;b.cmp.setAttribute('aria-pressed',String(st.cmp));
 const pct=Math.round(sizeNow()*100)+'%';b.pc.textContent=pct;b.pc.title=`字級 ${pct}，按一下換下一個（60%～110%）`;b.pc.setAttribute('aria-label',b.pc.title);
 fit();P.scroll.scrollTop=top;paintSoon();
}
// 圖：依 SVG 原始比例放大到欄寬，高度不超過畫面；圖裡的字不會比內文大。圖和題目上下排時（窄畫面、半頁白板）另外限制高度，換排法時圖才不會突然變大
function addFig(to,fig,key){const img=figure(fig);if(!img)return;img.className='pj-fig';img.dataset.a=key;
 const tag=/^\s*(?:<\?xml[^>]*>\s*)?<svg[^>]*>/.exec(fig.svg||'')?.[0]||'';
 const v=/viewBox=["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(tag),wh=/ width=["']([\d.]+)["'][^>]*? height=["']([\d.]+)["']/.exec(tag),s=v||wh||(fig.p&&fig.h?[0,fig.w,fig.h]:null);
 if(s&&+s[2]){const ratio=s[1]/s[2],h0=P.scroll.clientHeight||innerHeight,one=innerWidth<900||!!P.el.querySelector('#tv.hb'),H=one?Math.max(200,h0*(key==='solfig'?.6:.36)):Math.max(260,h0-80);img.style.width=`calc(min(100%, ${Math.round(H*ratio)}px * var(--pjz,1), clamp(20px,1.9vw,32px) * ${(Math.max(240,s[1])/16).toFixed(2)} * var(--pjz,1)) * var(--pjf,1))`;img.style.aspectRatio=String(ratio)}
 img.addEventListener('load',()=>paintSoon());to.append(img)}
// 太寬的數學式縮小到欄寬內
function fit(){for(const k of P.content.querySelectorAll('.katex')){if(k.closest('.katex-display'))continue;k.style.fontSize='';
  let p=k.parentElement;while(p&&getComputedStyle(p).display==='inline')p=p.parentElement;if(!p)continue;
  const cs=getComputedStyle(p),max=p.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),w=k.getBoundingClientRect().width;
  if(max>0&&w>max+1){const fs=parseFloat(getComputedStyle(k).fontSize);k.style.fontSize=Math.max(12,fs*max/w*.98)+'px'}}}
function reveal(s){requestAnimationFrame(()=>{const e=P?.content.querySelector(s);if(!e)return;const a=e.getBoundingClientRect(),c=P.scroll.getBoundingClientRect();
  if(a.bottom>c.bottom-12)P.scroll.scrollTop+=Math.min(a.bottom-c.bottom+24,a.top-c.top-12)})}

/* ── 作答與打成績 ── */
const filled=q=>q.type!=='essay'&&!blank(q,P.a[q.id]);
const marks=o=>[...o.children].forEach((x,i)=>x.dataset.a='o'+i); // 選項重畫後要重新標記，筆跡才跟得上
// 點選項或填答案之後：題目卡會自己重畫，這裡補上標記和縮放
function picked(e){const L=e.composedPath(),f=L.some(x=>x.classList?.contains('fill'));if(!f&&!L.some(x=>x.classList?.contains('opts'))||P.g||P.st.ans)return; // 按過的按鈕已被換掉，要看事件經過的路徑
 queueMicrotask(()=>{if(!P)return;const o=P.content.querySelector('.opts');if(o)marks(o);fit();paintSoon();if(f)reveal('.fill')})}
const state=q=>q.type==='essay'?P.a[q.id]==null?'wait':full(q,P.a[q.id])?'ok':'no':full(q,P.a[q.id])?'ok':'no';
function verdict(q){const p=score(q,P.a[q.id]),ok=full(q,P.a[q.id]);
 return h('p',{cls:'pj-vd'+(ok?' ok':'')},h('b',null,ok?'答對了':!filled(q)?'沒作答':p>0?'部分正確':'答錯了'),h('span',null,`${num(p)} / ${num(+q.points||0)} 分`))}
// 非選題由老師給分
function points(q,t,then){return h('div',{cls:'pj-es',role:'group','aria-label':t},h('span',null,t),Array.from({length:Math.floor(+q.points||0)+1},(_,i)=>B(String(i),`${t}：${i} 分`,()=>{P.a[q.id]=i;then()},{'aria-pressed':String(P.a[q.id]===i)})))}
function grade(force){closePop();const un=P.qs.filter(q=>q.type!=='essay'&&!filled(q));if(P.g||force||!un.length){P.g=true;return sheet(report)}sheet(()=>unanswered(un))}
// 蓋住整個畫面的一頁；重畫時留在原來的捲動位置
function sheet(view){$('toast').replaceChildren();const y=P.ex?.lastChild.scrollTop||0;P.ex?.remove();
 P.ex=h('div',{cls:'pj-ex',tabindex:'-1',role:'group','aria-label':'成績'},B('回到題目','回到題目（Esc）',back),h('div',{cls:'pj-exb'},view()));
 for(const e of P.el.children)e.inert=true;P.tst?.el&&(P.tst.el.inert=false);P.el.append(P.ex);P.ex.lastChild.scrollTop=y;P.ex.focus({preventScroll:true})}
function back(){closeExplore();render()}
const one=()=>new Set(P.qs.map(srcName)).size===1,noOf=q=>one()&&q.no||String(P.qs.indexOf(q)+1);
const cells=(L,txt)=>h('div',{cls:'pj-gs'},L.map(q=>h('button',{type:'button',cls:P.g?state(q):null,'aria-label':`看第 ${noOf(q)} 題`,on:{click:()=>{go(P.qs.indexOf(q));if(P.g){P.st.ans=true;render()}}}},noOf(q),h('small',null,txt(q)))));
function unanswered(un){const all=B('直接打成績','沒作答的算 0 分，直接打成績',()=>grade(true));all.classList.add('go');
 return h('div',{cls:'pj-gr'},h('h2',null,`還有 ${un.length} 題沒作答`),h('p',null,'點題號可以回去作答；直接打成績的話，沒作答的算 0 分。'),cells(un,q=>TYPES[q.type]),h('div',{cls:'pj-row'},all))}
function report(){const X=P.qs,E=X.filter(q=>q.type==='essay'),w=E.filter(q=>P.a[q.id]==null).length,sum=f=>num(X.reduce((s,q)=>s+f(q),0)),D=X.filter(q=>state(q)!=='wait');
 const us=rate(D,q=>[score(q,P.a[q.id]),+q.points||0]);
 return h('div',{cls:'pj-gr'},h('h2',null,P.title||'成績'),
  h('div',{cls:'pj-sc'},h('b',null,sum(q=>score(q,P.a[q.id])),h('small',null,` / ${sum(q=>+q.points||0)} 分`)),h('span',null,`全對 ${X.filter(q=>state(q)==='ok').length} / ${X.length} 題`),w>0&&h('span',{style:'color:var(--warn)'},`還有 ${w} 題非選沒給分`)),
  E.length>0&&h('div',null,h('h3',null,'非選題給分'),E.map(q=>points(q,`第 ${noOf(q)} 題`,()=>sheet(report)))),
  h('div',null,h('h3',null,'每題得分（點題號看對錯和答案）'),cells(X,q=>state(q)==='wait'?'給分':q.type!=='essay'&&!filled(q)?'沒作答':`${num(score(q,P.a[q.id]))} / ${num(+q.points||0)}`)),
  us.length>0&&h('div',null,h('h3',null,'各單元得分'),bars(us,x=>`${num(x.s)} / ${num(x.f)}`)),
  h('div',{cls:'pj-row'},again('重新作答')))}
// 按兩次才會清掉
function again(t){let on=0;const b=B(t,'清除這次的作答，從第一題重來',()=>{if(!on){on=1;b.textContent='清除作答，確定？';setTimeout(()=>{on=0;b.textContent=t},4000);return}P.a={};P.g=false;LAST=null;go(0);P.el.focus({preventScroll:true})});return b}

function go(i){if(i<0||i>=P.qs.length)return;keepPages();P.i=i;P.dn=null;P.st=fresh();DRAW.load(cur().id);closePop();closeExplore();P.scroll.scrollTop=0;render();P.scroll.scrollTop=0}
function hint(){const n=Math.min(2,meta(cur()).h?.length||0);if(!n)return;P.st.hint=(P.st.hint+1)%(n+1);render();if(P.st.hint)reveal('.pj-box:not(.ans)')}
function answer(){P.st.ans=!P.st.ans;if(P.st.ans)P.st.opt=true;render();if(P.st.ans)reveal(cur().type==='essay'?'.pj-box.ans':'.opt.r,.fill')}
function step(){if(!lines(cur().solution).length)return;const st=P.st,on=!(st.sol&&!st.cmp);st.sol=on;st.cmp=false;render();if(on)reveal('.pj-solw')} // 整份詳解（含詳解圖）一次顯示
// 題目下方多一頁空白，每題各自最多兩頁；往下捲時題目固定不動，加滿兩頁之後再按就一頁一頁收回（有筆跡的頁會留著）
function addPage(){const id=cur().id,n=P.pg[id]||0;
 if(n>1||n&&P.dn===id){const m=n-1;if(DRAW.pinNeed()>m){toast('這一頁上有筆跡，擦掉後才能收回');P.dn=n>1?id:null}else{P.pg[id]=m;P.dn=m?id:null}}else{P.pg[id]=n+1;P.dn=null}
 render();if(P.pg[id]>n)toast(`第 ${P.pg[id]+1} 頁，往回捲可以看前面寫的`);if(P.pg[id]>n)requestAnimationFrame(()=>requestAnimationFrame(()=>P?.scroll.scrollTo({top:P.scroll.scrollHeight,behavior:'smooth'})))}
// 換題或離開時，記住有筆跡的加頁，下次投影同一題還在
function keepPages(){const id=cur().id;if(!P.pg[id]||!DRAW.loaded)return;const m=store.get('pj.pg')||{},n=Math.min(P.pg[id],DRAW.pinNeed()||0);if(n)m[id]=n;else delete m[id];store.set('pj.pg',Object.keys(m).length?m:null)}
// 字級 60%～110%，按一下加 10%，到 110% 再按回到 60%。自動縮小過的題目，調整只影響這一題
function nextSize(){const id=P.oid;let n=Math.round(sizeNow()*10+1)/10;if(n>1.1)n=.6;P.ov[id]=n;if(!P.sh.has(id)){P.k=n;store.set('pj.fs2',n)}render()}

/* ── 彈出清單、計時、動態圖 ── */
function closePop(){if(!P?.pop)return;P.pop.el.remove();P.pop.by.setAttribute('aria-expanded','false');P.pop=null}
function pop(kind){const was=P.pop?.kind;closePop();if(was===kind)return;
 const by=kind==='list'?P.b.count:P.b.time;
 const el=kind==='list'
  ?h('div',{cls:'pj-pop list',role:'group','aria-label':'題號清單'},P.qs.map((q,i)=>B(String(i+1),`跳到第 ${i+1} 題，${label(q)}`,()=>{go(i);P.el.focus()},{'aria-current':i===P.i?'true':null,'aria-pressed':String(i===P.i),class:'pj-btn '+(P.g?state(q):filled(q)||P.a[q.id]!=null?'did':'')})),
    h('div',null,listGrade(),Object.keys(P.a).length>0&&again('重新作答')))
  :timePop();
 by.setAttribute('aria-expanded','true');P.el.append(el);P.pop={kind,el,by};
 if(kind==='list')el.style.bottom=(P.bar.offsetHeight+6)+'px';
 else{const r=by.getBoundingClientRect(),w=el.offsetWidth;el.style.top=(P.top.offsetHeight+6)+'px';el.style.left=Math.max(8,Math.min(P.el.clientWidth-w-8,r.left+r.width/2-w/2))+'px'}
}
function listGrade(){const X=P.qs.filter(q=>q.type!=='essay'),b=B(P.g?'看成績':`打成績（已答 ${X.filter(filled).length} / ${X.length}）`,'打成績',()=>grade());b.classList.add('go');return b}
// 倒數時間：XXX分XX秒，每個數字點一下加 1，到最大就回到 0；下排是常用時間，按了就開始
function timePop(){
 const last=store.get('pj.tm'),[m,s]=Array.isArray(last)?last:[5,0],d=[...String(m).padStart(3,'0'),...String(s).padStart(2,'0')].map(Number),max=[1,9,9,5,9];
 const go=(a,b)=>{store.set('pj.tm',[a,b]);startTimer(a*60+b);closePop();P.el.focus()};
 const dg=i=>{const nm=['分的百位','分的十位','分的個位','秒的十位','秒的個位'][i],say=()=>`${nm}：${d[i]}，點一下換下一個數字`,
  b=h('button',{type:'button',cls:'pj-dg','aria-label':say(),on:{click:()=>{d[i]=d[i]>=max[i]?0:d[i]+1;b.textContent=d[i];b.setAttribute('aria-label',say())}}},d[i]);return b};
 const start=B('開始','開始倒數',()=>{const a=d[0]*100+d[1]*10+d[2],b=d[3]*10+d[4];if(!a&&!b){toast('請先選擇時間');return}go(a,b)});start.classList.add('go');
 return h('div',{cls:'pj-pop time',role:'group','aria-label':'選擇倒數時間'},h('div',null,h('div',{cls:'pj-num'},dg(0),dg(1),dg(2),h('span',null,'分'),dg(3),dg(4),h('span',null,'秒')),start),
  h('div',null,[100,60,30,10,5].map(a=>B(a+'分',`倒數 ${a} 分`,()=>go(a,0)))));
}
function startTimer(sec){clearInterval(P.timer?.iv);const end=Date.now()+sec*1000;
 const tick=()=>{if(!P)return;const left=Math.max(0,Math.ceil((end-Date.now())/1000));
  P.clockOut.replaceChildren(...(left?[String(Math.floor(left/60)),h('small',null,'分'),String(left%60).padStart(2,'0'),h('small',null,'秒')]:['時間到']));
  P.clock.classList.toggle('up',!left);if(!left)clearInterval(P.timer.iv)};
 P.timer={iv:setInterval(tick,200)};P.clock.hidden=false;tick();const m=P.clock.closest('.pj-mid');m.scrollLeft=m.scrollWidth;paintSoon()}
function stopTimer(){clearInterval(P.timer?.iv);P.timer=null;P.clock.hidden=true;P.clock.classList.remove('up');P.el.focus()}
function closeExplore(){if(!P?.ex)return;P.ex.remove();P.ex=null;for(const e of P.el.children)e.inert=false;P.el.focus({preventScroll:true})}

/* ── 鍵盤 ── */
function onKey(e){
 if(!P)return;
 if(!P.ex&&!(P.pop&&(e.key==='Escape'||inPop(e)))){const r=DRAW.key(e);if(r===null)return;if(r){e.preventDefault();e.stopPropagation();return}}
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(e.repeat)return;if(P.ex)back();else if(P.pop){closePop();P.el.focus()}else close();return}
 if(P.ex)return e.stopPropagation(); // 成績頁：按鈕照常用，不要觸發後面的快速鍵
 if(e.target.closest?.('input,textarea,select'))return;   // 動態圖的滑桿自己處理方向鍵
 e.stopPropagation();
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Tab'||((e.key===' '||e.key==='Enter')&&inPop(e)))return;
 const k=e.key.length===1?e.key.toLowerCase():e.key;
 const act={ArrowLeft:()=>go(P.i-1),PageUp:()=>go(P.i-1),ArrowRight:()=>go(P.i+1),PageDown:()=>go(P.i+1),' ':step,a:answer,h:hint,
   ArrowUp:()=>P.scroll.scrollBy(0,-120),ArrowDown:()=>P.scroll.scrollBy(0,120)}[k];
 if(act){e.preventDefault();if(!(e.repeat&&(k===' '||k==='a'||k==='h')))act()}
}

/* ── 畫圖：引擎在 draw.js（取自公式小書） ── */
function paintSoon(){if(!P||P.raf)return;P.raf=requestAnimationFrame(()=>{if(P){P.raf=0;DRAW.relayout()}})}
window.present=present;
})();
