// 上課投影：present(ids, start=0, title='')。需要 core.js 的全域；metaOf、exploreFor、explore 有才用。
(()=>{
'use strict';
let P=null;

const CSS=`
.pj{position:fixed;inset:0;height:100%;height:100dvh;z-index:1000;background:#fff;color:var(--ink);display:flex;flex-direction:column;font:16px/1.5 "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;text-align:left}
.pj *{box-sizing:border-box;min-width:0}
.pj-top{display:flex;gap:8px 16px;align-items:center;padding:6px clamp(12px,2.5vw,40px);border-bottom:1px solid var(--line);flex:none;min-height:46px}
.pj-meta{flex:1;display:flex;flex-wrap:wrap;gap:0 14px;font-size:clamp(14px,1.15vw,20px);color:var(--sub)}
.pj-meta b{color:var(--ink)}
.pj-clock{display:flex;gap:8px;align-items:center;flex:none;border-radius:10px;padding:2px 4px 2px 12px;background:var(--soft)}
.pj-clock output{font-size:clamp(30px,3.4vw,60px);font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}
.pj-clock.up{background:var(--no);color:#fff}
.pj-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;position:relative}
.pj-stage{position:relative;min-height:100%;padding:clamp(12px,1.8vw,30px) clamp(12px,2.5vw,40px) 40px;isolation:isolate}
.pj .pj-q{font-size:calc(clamp(24px,2.4vw,40px) * var(--pjk,1));line-height:1.7}
.pj-main{display:grid;grid-template-columns:minmax(0,1fr);grid-template-areas:"a" "f" "b";gap:8px 32px}
.pj-a{grid-area:a}.pj-f{grid-area:f;display:grid;gap:12px;align-content:start;justify-items:center}.pj-b2{grid-area:b}
@media(min-width:900px){.pj-main.side{grid-template-columns:minmax(0,11fr) minmax(0,9fr);grid-template-areas:"a f" "b f";grid-template-rows:auto 1fr}}
.pj .pj-fig{display:block;height:auto;max-width:100%;max-height:none;margin:0 auto;object-fit:contain}
.pj .pj-grp{background:#fff8e5;border-radius:10px;padding:8px 14px;margin-bottom:12px}
.pj-grph .pj-btn{position:relative;z-index:3}
.pj-grph{display:flex;gap:10px;align-items:center;justify-content:space-between;font:700 16px "Noto Sans TC",sans-serif;color:var(--sub)}
.pj .opts{gap:8px 14px;margin-top:14px}
.pj .opt{grid-template-columns:1.6em minmax(0,1fr);gap:.5em;padding:4px 10px;min-height:1.9em;border-width:2px}
.pj .opt .bub{width:1.6em;height:1.6em;font-size:.72em;justify-self:center}
.pj .opt>.bub{width:2.1em;height:2.1em}
.pj .opt.r{border-color:var(--ok);background:var(--okb);font-weight:700}
.pj .opts{grid-template-columns:minmax(0,1fr)}
.pj .fill{margin-top:14px;padding:14px}.pj .fill .katex{font-size:1.25em}
.pj-box{border-radius:10px;padding:8px 14px;margin-top:14px;background:var(--warnb)}
.pj-box.ans{background:var(--okb)}
.pj-lab{display:block;font:700 max(15px,.55em) "Noto Sans TC",sans-serif;color:var(--sub)}
.pj-steps{margin:14px 0 0;padding-left:1.6em;border-top:2px solid var(--line);padding-top:8px}.pj-steps li{margin-bottom:.35em;padding-left:4px}
.pj-solfig{margin-top:16px}
.pj-cmp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:18px;align-items:start}
.pj-cmp>section{border:2px solid var(--line);border-radius:10px;padding:8px 14px}
.pj-cmp h3{font:900 max(17px,.75em) "Noto Sans TC",sans-serif;color:var(--blue);margin:0 0 6px}
.pj-cmp ol{margin:0;padding-left:1.5em}
@media(max-width:899px){.pj-cmp{grid-template-columns:minmax(0,1fr)}}
.pj-bar{flex:none;display:flex;align-items:center;gap:10px;padding:6px 8px;border-top:1px solid var(--line);background:var(--soft)}
.pj-bar{padding-bottom:calc(6px + env(safe-area-inset-bottom))}
.pj-mid{flex:1;display:flex;gap:14px;overflow-x:auto;justify-content:safe center;padding:3px;scrollbar-width:thin}
.pj-g{display:flex;gap:4px;flex:none;align-items:center}
.pj-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px;min-height:44px;padding:4px 11px;border:1.5px solid var(--line);border-radius:10px;background:#fff;color:var(--ink);font:700 15px/1.2 "Noto Sans TC",sans-serif;white-space:nowrap;cursor:pointer}
.pj-btn:hover{border-color:var(--blue)}
.pj-btn[aria-pressed=true],.pj-btn[aria-expanded=true]{background:var(--blue);border-color:var(--blue);color:#fff}
.pj-btn[disabled]{opacity:.35;cursor:default}
.pj-btn i{width:16px;height:16px;border-radius:4px;border:1.5px solid #fff;box-shadow:0 0 0 1px var(--line)}
.pj-count{font-variant-numeric:tabular-nums;min-width:74px}
.pj-pop{position:absolute;z-index:5;background:#fff;border:2px solid var(--blue);border-radius:12px;padding:10px;max-height:60%;overflow:auto;bottom:66px;box-shadow:0 8px 30px #0003}
.pj-pop.list{left:8px;width:min(440px,calc(100% - 16px));display:grid;grid-template-columns:repeat(auto-fill,minmax(48px,1fr));gap:6px}
.pj-pop.list .pj-btn{padding:0;min-width:0}
.pj-pop.time{right:8px;display:flex;gap:6px}
.pj-ex{position:absolute;inset:0;z-index:6;background:#fff;display:flex;flex-direction:column;padding:10px clamp(10px,2vw,30px);gap:8px}
.pj-ex>.pj-btn{align-self:flex-end}
.pj-exb{flex:1;min-height:0;overflow:auto}
.pj .toast{top:56px;bottom:auto;z-index:20}
@media(max-width:1100px){.pj-btn{font-size:14px;padding:4px 8px}.pj-mid{gap:8px}.pj-bar{gap:6px}}
@media(min-width:701px) and (max-width:1024px){.pj.dw-on .pj-bar{flex-wrap:wrap}.pj.dw-on .pj-mid{order:3;flex:1 0 100%}.pj.dw-on .pj-exit{margin-left:auto}}
@media(max-width:700px){.pj.dw-on .pj-bar{padding-top:4px;gap:4px 6px}.pj.dw-on .pj-mid{padding:0}.pj-bar{flex-wrap:wrap}.pj-mid{order:3;flex:1 0 100%}.pj-exit{margin-left:auto}.pj-pop{bottom:118px}.pj-top{padding-block:4px}}
`;

const meta=q=>{try{return(typeof metaOf==='function'&&metaOf(q))||{}}catch{return{}}};
const lines=s=>(Array.isArray(s)?s:String(s??'').split('\n')).filter(x=>String(x).trim());
const fresh=()=>({opt:true,hint:0,ans:false,step:0,solfig:false,cmp:false,grp:true});
const B=(text,label,fn,at)=>h('button',{type:'button',cls:'pj-btn','aria-label':label,title:label,on:{click:fn},...at},text);
const G_=(...k)=>h('div',{cls:'pj-g'},k);
const cur=()=>P.qs[P.i];

function present(ids,start=0,title=''){
 const qs=(ids||[]).map(id=>Q.get(id)).filter(Boolean);
 if(!qs.length){toast('沒有可投影的題目');return}
 if(!window.DRAW){toast('手寫工具載入中…');drawReady.then(()=>window.DRAW?present(ids,start,title):toast('手寫工具沒有載入，請重新整理再試'));return}
 if(P)close();
 if(!document.getElementById('pj-css'))document.head.append(h('style',{id:'pj-css'},CSS));
 const first=Q.get(ids[start]),at=first?qs.indexOf(first):0;
 P={qs,i:Math.max(0,at),title,st:fresh(),hand:false,k:+store.get('pj.fs')||1,
   back:{x:scrollX,y:scrollY,focus:document.activeElement,o:document.documentElement.style.overflow,bo:document.body.style.overflow},
   timer:null,pop:null,ex:null,off:[]};
 build();
 const tst=document.getElementById('toast');if(tst){P.tst={el:tst,mark:document.createComment('toast')};tst.replaceWith(P.tst.mark);P.el.append(tst)} // 提示訊息要在投影（含全螢幕）裡才看得到
 document.documentElement.style.overflow=document.body.style.overflow='hidden';
 P.inert=[...document.body.children].filter(e=>e!==P.el&&!e.inert);P.inert.forEach(e=>e.inert=true);
 const on=(t,n,f,o)=>{t.addEventListener(n,f,o);P.off.push(()=>t.removeEventListener(n,f,o))};
 on(window,'keydown',onKey,true);
 on(window,'keyup',e=>{if(e.key===' '&&!P.ex)e.preventDefault()},true);
 on(window,'resize',()=>{render()});
 on(document,'fullscreenchange',()=>{if(P)P.full.hidden=!!document.fullscreenElement});
 P.ro=new ResizeObserver(()=>paintSoon());P.ro.observe(P.scroll);P.ro.observe(P.content);
 document.fonts?.ready.then(()=>{if(P){fit();paintSoon()}});
 goFull();DRAW.load(cur().id);render();P.el.focus({preventScroll:true});
}

function goFull(){try{const r=P.el.requestFullscreen?.({navigationUI:'hide'});r?.catch(()=>{})}catch{}}

function close(){
 if(!P)return;const p=P;DRAW.unmount();
 clearInterval(p.timer?.iv);p.ro.disconnect();p.off.forEach(f=>f());cancelAnimationFrame(p.raf);P=null;
 if(document.fullscreenElement===p.el)document.exitFullscreen().catch(()=>{});
 p.tst?.mark.replaceWith(p.tst.el);
 p.el.remove();p.inert.forEach(e=>e.inert=false);
 document.documentElement.style.overflow=p.back.o;document.body.style.overflow=p.back.bo;
 const restore=()=>{scrollTo({left:p.back.x,top:p.back.y,behavior:'instant'})};
 p.back.focus?.focus?.({preventScroll:true});restore();requestAnimationFrame(restore);
}

function build(){
 const el=h('div',{cls:'pj',role:'dialog','aria-modal':'true','aria-label':'上課投影'+(P.title?'：'+P.title:''),tabindex:'-1'});
 P.el=el;
 P.meta=h('div',{cls:'pj-meta'});
 P.clockOut=h('output',{'aria-label':'剩餘時間'});
 P.clock=h('div',{cls:'pj-clock',hidden:true,role:'timer'},P.clockOut,B('停止','停止計時',stopTimer));
 P.content=h('div',{cls:'pj-content'});
 P.stage=h('div',{cls:'pj-stage'},P.content);
 P.scroll=h('div',{cls:'pj-scroll',on:{pointerdown:()=>closePop()}},P.stage);

 const b=P.b={};
 b.prev=B('上一題','上一題（←）',()=>go(P.i-1));
 b.count=B('','題號清單，跳到指定題目',()=>pop('list'),{'aria-expanded':'false'});b.count.classList.add('pj-count');
 b.next=B('下一題','下一題（→）',()=>go(P.i+1));
 b.opt=B('選項','顯示或隱藏選項',()=>{P.st.opt=!P.st.opt;render()});
 b.hint=B('提示','顯示提示（H）',hint);
 b.ans=B('答案','顯示或隱藏答案（A）',answer);
 b.step=B('詳解','顯示詳解下一步（空白鍵）',step);
 b.all=B('全部顯示','詳解全部顯示或收起',()=>{const n=lines(cur().solution).length;P.st.step=P.st.step>=n&&!P.st.cmp?0:n;P.st.cmp=false;render();if(P.st.step)reveal('.pj-steps')});
 b.solfig=B('詳解圖','顯示或隱藏詳解圖',()=>{P.st.solfig=!P.st.solfig;render();if(P.st.solfig)reveal('.pj-solfig')});
 b.cmp=B('兩種解法','兩種解法左右對照',()=>{P.st.cmp=!P.st.cmp;render();if(P.st.cmp)reveal('.pj-cmp')});
 b.small=B('字小','縮小字級',()=>size(-.1));
 b.big=B('字大','放大字級',()=>size(.1));
 b.dr=B('答對率','顯示或隱藏難度與答對率',drToggle,{'aria-pressed':String(drOn())});b.dr.classList.add('drb');
 b.hand=B('手寫','開關手寫模式（D）',hand);
 b.time=B('計時','倒數計時',()=>pop('time'),{'aria-expanded':'false'});
 P.full=B('全螢幕','進入全螢幕',goFull);P.full.hidden=!!document.fullscreenElement||!el.requestFullscreen;
 b.exit=B('離開','離開投影（Esc）',close);b.exit.classList.add('pj-exit');

 P.tools=h('div',{cls:'dw',hidden:true});
 P.bar=h('div',{cls:'pj-bar',role:'toolbar','aria-label':'投影控制'},
   G_(b.prev,b.count,b.next),
   h('div',{cls:'pj-mid'},G_(b.opt,b.hint,b.ans),G_(b.step,b.all,b.solfig,b.cmp),G_(b.dr,b.small,b.big,b.hand,b.time,P.full)),
   b.exit);
 el.append(h('div',{cls:'pj-top'},P.meta,P.clock),P.scroll,P.tools,P.bar);
 document.body.append(el);
 DRAW.mount({el,scroll:P.scroll,stage:P.stage,content:P.content,tools:P.tools,name:()=>label(cur())});
}

/* ── 題目畫面 ── */
function render(){
 if(!P)return;
 const q=cur(),st=P.st,m=meta(q),g=q.group&&G.get(q.group),b=P.b,sol=lines(q.solution),top=P.scroll.scrollTop;
 P.el.style.setProperty('--pjk',P.k);
 const r=m.r==null||m.r===''?null:+m.r;
 P.meta.replaceChildren(...[P.title&&P.title!==srcName(q)&&h('b',null,P.title),h('span',null,srcName(q)),q.no&&h('b',null,`第 ${q.no} 題`),h('span',null,TYPES[q.type]||''),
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
 if(st.step&&!st.cmp&&sol.length)bb.append(h('ol',{cls:'pj-steps','aria-label':'詳解'},sol.slice(0,st.step).map((x,i)=>h('li',{'data-a':'s'+i},tex(x)))));
 const main=h('div',{cls:'pj-main'+(f.childElementCount?' side':'')},a,f.childElementCount?f:null,bb);
 const box=h('div',{cls:'q pj-q t-'+q.type},main);
 if(st.cmp&&m.s2){const col=(t,xs,p)=>h('section',null,h('h3',null,t),h('ol',null,xs.map((x,i)=>h('li',{'data-a':p+i},tex(x)))));
  box.append(h('div',{cls:'pj-cmp'},col(m.s2.m||'解法一',sol,'cl'),col(m.s2.t||'解法二',lines(m.s2.s),'cr')))}
 if(st.solfig&&q.solFig){const w=h('div',{cls:'pj-solfig'});addFig(w,q.solFig,'solfig');box.append(w)}
 P.content.replaceChildren(box);

 b.count.textContent=`${P.i+1}／${P.qs.length}`;
 b.prev.disabled=P.i===0;b.next.disabled=P.i===P.qs.length-1;
 b.opt.disabled=!opts;b.opt.setAttribute('aria-pressed',String(!!opts&&st.opt));
 b.hint.disabled=!m.h?.length;b.hint.setAttribute('aria-pressed',String(st.hint>0));
 b.hint.textContent=st.hint?`提示 ${st.hint}/${Math.min(2,m.h?.length||0)}`:'提示';
 b.ans.setAttribute('aria-pressed',String(st.ans));
 b.step.disabled=!sol.length||(!st.cmp&&st.step>=sol.length);
 b.step.textContent=st.step&&!st.cmp?`詳解 ${Math.min(st.step,sol.length)}/${sol.length}`:'詳解';
 b.all.disabled=!sol.length;b.all.textContent=st.step>=sol.length&&sol.length&&!st.cmp?'收起詳解':'全部顯示';
 b.solfig.hidden=!q.solFig?.svg&&!q.solFig?.asset&&!q.solFig?.src&&!q.solFig?.p;b.solfig.setAttribute('aria-pressed',String(st.solfig));
 b.cmp.hidden=!m.s2;b.cmp.setAttribute('aria-pressed',String(st.cmp));
 b.small.disabled=P.k<=.7;b.big.disabled=P.k>=1.8;
 fit();P.scroll.scrollTop=top;paintSoon();
}
// 圖：依 SVG 原始比例放大到欄寬，高度不超過畫面
function addFig(to,fig,key){const img=figure(fig);if(!img)return;img.className='pj-fig';img.dataset.a=key;
 const tag=/^\s*(?:<\?xml[^>]*>\s*)?<svg[^>]*>/.exec(fig.svg||'')?.[0]||'';
 const v=/viewBox=["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(tag),wh=/ width=["']([\d.]+)["'][^>]*? height=["']([\d.]+)["']/.exec(tag),s=v||wh||(fig.p&&fig.h?[0,fig.w,fig.h]:null);
 if(s&&+s[2]){const ratio=s[1]/s[2],H=Math.max(260,(P.scroll.clientHeight||innerHeight)-60);img.style.width=`min(100%, ${Math.round(H*ratio)}px)`;img.style.aspectRatio=String(ratio)}
 img.addEventListener('load',()=>paintSoon());to.append(img)}
// 太寬的數學式縮小到欄寬內
function fit(){for(const k of P.content.querySelectorAll('.katex')){if(k.closest('.katex-display'))continue;k.style.fontSize='';
  let p=k.parentElement;while(p&&getComputedStyle(p).display==='inline')p=p.parentElement;if(!p)continue;
  const cs=getComputedStyle(p),max=p.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),w=k.getBoundingClientRect().width;
  if(max>0&&w>max+1){const fs=parseFloat(getComputedStyle(k).fontSize);k.style.fontSize=Math.max(12,fs*max/w*.98)+'px'}}}
function reveal(s){requestAnimationFrame(()=>{const e=P?.content.querySelector(s);if(!e)return;const t=e.matches('ol.pj-steps')?e.lastElementChild:e;
  const a=t.getBoundingClientRect(),c=P.scroll.getBoundingClientRect();
  if(a.bottom>c.bottom-12)P.scroll.scrollTop+=Math.min(a.bottom-c.bottom+24,a.top-c.top-12)})}

function go(i){if(i<0||i>=P.qs.length)return;P.i=i;P.st=fresh();DRAW.load(cur().id);closePop();closeExplore();P.scroll.scrollTop=0;render();P.scroll.scrollTop=0}
function hint(){const n=Math.min(2,meta(cur()).h?.length||0);if(!n)return;P.st.hint=(P.st.hint+1)%(n+1);render();if(P.st.hint)reveal('.pj-box:not(.ans)')}
function answer(){P.st.ans=!P.st.ans;if(P.st.ans)P.st.opt=true;render();if(P.st.ans)reveal(cur().type==='essay'?'.pj-box.ans':'.opt.r,.fill')}
function step(){const n=lines(cur().solution).length;if(!n)return;if(P.st.cmp){P.st.cmp=false;P.st.step=0}if(P.st.step>=n)return;P.st.step++;render();reveal('.pj-steps')}
function size(d){P.k=Math.min(1.8,Math.max(.7,Math.round((P.k+d)*10)/10));store.set('pj.fs',P.k);render()}

/* ── 彈出清單、計時、動態圖 ── */
function closePop(){if(!P?.pop)return;P.pop.el.remove();P.pop.by.setAttribute('aria-expanded','false');P.pop=null}
function pop(kind){const was=P.pop?.kind;closePop();if(was===kind)return;
 const by=kind==='list'?P.b.count:P.b.time;
 const el=kind==='list'
  ?h('div',{cls:'pj-pop list',role:'group','aria-label':'題號清單'},P.qs.map((q,i)=>B(String(i+1),`跳到第 ${i+1} 題，${label(q)}`,()=>{go(i);P.el.focus()},{'aria-current':i===P.i?'true':null,'aria-pressed':String(i===P.i)})))
  :h('div',{cls:'pj-pop time',role:'group','aria-label':'選擇倒數時間'},[1,3,5].map(n=>B(n+' 分',`倒數 ${n} 分鐘`,()=>{startTimer(n*60);closePop();P.el.focus()})));
 by.setAttribute('aria-expanded','true');P.el.append(el);P.pop={kind,el,by};el.style.bottom=(P.bar.offsetHeight+6)+'px';
}
function startTimer(sec){clearInterval(P.timer?.iv);const end=Date.now()+sec*1000;
 const tick=()=>{if(!P)return;const left=Math.max(0,Math.ceil((end-Date.now())/1000));
  P.clockOut.textContent=left?`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`:'時間到';
  P.clock.classList.toggle('up',!left);if(!left)clearInterval(P.timer.iv)};
 P.timer={iv:setInterval(tick,200)};P.clock.hidden=false;tick();paintSoon()}
function stopTimer(){clearInterval(P.timer?.iv);P.timer=null;P.clock.hidden=true;P.clock.classList.remove('up');P.el.focus()}
function closeExplore(){if(!P?.ex)return;P.ex.remove();P.ex=null;P.el.focus({preventScroll:true})}

/* ── 鍵盤 ── */
function onKey(e){
 if(!P)return;
 if(P.hand&&!P.ex&&!(P.pop&&e.key==='Escape')&&!e.target.closest?.('input:not([type=range]),textarea,select')&&DRAW.key(e)){e.preventDefault();e.stopPropagation();return}
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(e.repeat)return;if(P.ex)closeExplore();else if(P.pop){closePop();P.el.focus()}else if(P.hand)hand();else close();return}
 if(P.ex||e.target.closest?.('input,textarea,select'))return;   // 動態圖的滑桿自己處理方向鍵
 e.stopPropagation();
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Tab')return;
 const k=e.key.length===1?e.key.toLowerCase():e.key;
 const act={ArrowLeft:()=>go(P.i-1),PageUp:()=>go(P.i-1),ArrowRight:()=>go(P.i+1),PageDown:()=>go(P.i+1),' ':step,a:answer,h:hint,d:hand,
   ArrowUp:()=>P.scroll.scrollBy(0,-120),ArrowDown:()=>P.scroll.scrollBy(0,120)}[k];
 if(act){e.preventDefault();if(!(e.repeat&&(k===' '||k==='a'||k==='h'||k==='d')))act()}
}

/* ── 手寫：引擎在 draw.js ── */
function hand(){P.hand=!P.hand;closePop();P.b.hand.setAttribute('aria-pressed',String(P.hand));DRAW.show(P.hand)}
function paintSoon(){if(!P||P.raf)return;P.raf=requestAnimationFrame(()=>{if(P){P.raf=0;DRAW.relayout()}})}
window.present=present;
})();
