// 介面外殼：圖示、外觀切換、主選單、返回鍵、浮動面板、確認視窗、焦點、快速鍵。需要 core.js；畫面內容在 student.js
const ICON={
 pencil:'<path d="M21.2 6.8a1 1 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 21.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5zM15 5l4 4"/>',
 timer:'<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
 book:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20M9.5 7l5 5M14.5 7l-5 5"/>',
 trend:'<path d="M22 7l-8.5 8.5-5-5L2 17M16 7h6v6"/>',
 bars:'<path d="M3 3v16a2 2 0 0 0 2 2h16M8 7h5M8 12h10M8 17h3"/>',
 down:'<path d="M6 9l6 6 6-6"/>',left:'<path d="M15 18l-6-6 6-6"/>',right:'<path d="M9 18l6-6-6-6"/>',
 x:'<path d="M18 6L6 18M6 6l12 12"/>',
 star:'<path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.600 9.400l6.500-.9z"/>',
 flag:'<path d="M4 22V4c2-1.200 4-1.200 7 0s5.500 1.200 9 0v11c-3.500 1.200-6 1.200-9 0s-5-1.200-7 0"/>',
 bulb:'<path d="M15 14c.2-1 .7-1.700 1.500-2.500 1-.9 1.500-2.200 1.500-3.500A6 6 0 0 0 6 8c0 1 .2 2.200 1.500 3.500.7.7 1.300 1.500 1.500 2.500M9 18h6M10 22h4"/>',
 eye:'<path d="M2.100 12.300a1 1 0 0 1 0-.7 10.700 10.700 0 0 1 19.900 0 1 1 0 0 1 0 .7 10.700 10.700 0 0 1-19.900 0"/><circle cx="12" cy="12" r="3"/>',
 level:'<path d="M4 20v-5M9.300 20V11M14.700 20V8M20 20V4"/>',
 table:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 screen:'<path d="M2 3h20M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3M7 21l5-5 5 5"/>',
 mix:'<path d="M2 18h1.400c1.300 0 2.500-.6 3.300-1.700l6.100-8.600c.7-1.100 2-1.700 3.300-1.700H22M18 2l4 4-4 4M2 6h1.900c1.500 0 2.900.9 3.600 2.200M22 18h-5.900c-1.300 0-2.600-.7-3.300-1.800l-.5-.8M18 14l4 4-4 4"/>',
 note:'<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8zM15 3v4a2 2 0 0 0 2 2h4M8 13h8M8 17h5"/>',
 same:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16a2 2 0 0 1-1-1.700V5a2 2 0 0 1 2-2h9.300A2 2 0 0 1 16 4"/>',
 two:'<path d="M12 3v18M3 7h5M3 12h5M3 17h3M16 7h5M16 12h5M16 17h3"/>',
 card:'<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="6.500" y="6.800" width="5" height="3.400" rx="1.700" fill="currentColor"/><rect x="13" y="6.800" width="4.500" height="3.400" rx="1.700"/><rect x="6.500" y="13.800" width="5" height="3.400" rx="1.700"/><rect x="13" y="13.800" width="4.500" height="3.400" rx="1.700" fill="currentColor"/>',
 back:'<path d="M10 5a2 2 0 0 0-1.300.5l-6.400 5.800a1 1 0 0 0 0 1.400l6.400 5.800a2 2 0 0 0 1.300.5h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zM12 9l6 6M18 9l-6 6"/>',
 skip:'<path d="M5 4l10 8-10 8zM19 5v14"/>',
 moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M6.300 17.700l-1.400 1.400M19.100 4.900l-1.400 1.400"/>'};
const ic=n=>{const t=document.createElement('template');t.innerHTML=`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;return t.content.firstChild};
const wideUI=matchMedia('(min-width:700px)'),popUI=matchMedia('(min-width:700px) and (min-height:600px)');

/* ── 外觀：選項在 index.html，記錄與套用在開頭的 LOOK ── */
// 換色時先關掉每個元件自己的漸變，整個畫面一次換好，不會一塊一塊跳。不做整頁淡入：淡入的時候按什麼都沒有反應
const relook=v=>{const r=document.documentElement;r.classList.add('flip');LOOK.set(v);r.offsetWidth;r.classList.remove('flip')};
{const box=$('look'),sync=()=>{box.querySelector(`[value=${LOOK.mode}]`).checked=true};
 box.addEventListener('change',e=>relook(e.target.value));addEventListener('look',sync);sync()}
// 列印一律用淺色
addEventListener('beforeprint',()=>{LOOK.print=true;LOOK.apply()});
addEventListener('afterprint',()=>{LOOK.print=false;LOOK.apply()});

/* ── 重畫後把焦點放回同一個控制項：用鍵盤或報讀軟體時才不會每按一次就回到最上面 ── */
const nameOf=e=>e.dataset.k||e.id||(e.getAttribute('aria-label')||e.textContent||'').trim();
function keepFocus(box,fn){const a=document.activeElement,was=a&&a!==box&&box.contains(a)?[a.tagName,nameOf(a)]:null;
 const same=()=>[...box.querySelectorAll(was[0])].filter(e=>nameOf(e)===was[1]),n=was?same().indexOf(a):0;
 fn();if(was&&!box.contains(document.activeElement)){const L=same();(L[n]||L[0])?.focus({preventScroll:true})}}
// 換到新的內容（下一題、成績）時，焦點移到那裡的標題
const focusOn=s=>{const e=typeof s==='string'?document.querySelector(s):s;if(e){if(!e.hasAttribute('tabindex'))e.tabIndex=-1;e.focus({preventScroll:true})}};

/* ── 浮動面板：手機從底部拉出；平板以上，pop 貼著按鈕展開、side 從右側滑出。
   draw() 回傳 {head,body,foot}，每次重畫都會重新呼叫，捲動位置與焦點會保留 ── */
const SH={el:null,o:null,get modal(){return!!SH.el?.open&&!SH.el.classList.contains('pop')}};
function openSheet(o){if(SH.o)shutSheet();
 const d=SH.el??=sheetEl(),pop=popUI.matches&&o.kind==='pop';SH.o=o; // 高度不夠（手機橫放）時不用 pop，改從右側滑出，底部按鈕才不會掉到畫面外
 d.className='sheet'+(pop?' pop':wideUI.matches?' side':o.tall?' tall':'');d.setAttribute('aria-label',o.label);d.style.cssText='';
 drawSheet();if(pop){d.show();d.querySelector('.sh-b button')?.focus({preventScroll:true})}else d.showModal(); // 展開的面板：焦點放在第一個按鈕，不要停在整塊可捲動的內容上
 d.querySelector('.sh-b').scrollTop=0;placeSheet();syncBy();NAV.sync()}
function drawSheet(){const d=SH.el,o=SH.o;if(!o)return;const b=d.querySelector('.sh-b'),y=b?.scrollTop||0,{head,body,foot}=o.draw();
 keepFocus(d,()=>d.replaceChildren(...[h('div',{cls:'sh-h'},head,h('button',{type:'button',cls:'x','aria-label':'關閉',on:{click:closeSheet}},ic('x'))),h('div',{cls:'sh-b'},body),foot&&h('div',{cls:'sh-f'},foot)].filter(Boolean)));
 d.querySelector('.sh-b').scrollTop=y;placeSheet()}
// pop：放在按鈕列的正下方，寬度不超過那一列
function placeSheet(){const d=SH.el,o=SH.o;if(!o||!d.classList.contains('pop'))return;const a=document.querySelector(o.at||o.by)?.getBoundingClientRect();if(!a)return closeSheet();
 const w=Math.min(o.w||720,Math.max(a.width,320),innerWidth-24),room=innerHeight-a.bottom-24;
 Object.assign(d.style,{width:w+'px',left:Math.max(12,Math.min(a.left,innerWidth-w-12))+scrollX+'px',top:a.bottom+8+scrollY+'px',maxHeight:Math.max(300,Math.min(room,620))+'px'})}
const syncBy=()=>{if(SH.o?.by)document.querySelectorAll(SH.o.by).forEach(e=>e.setAttribute('aria-expanded',String(!SH.o.k||e.id===SH.o.k)))};
function shutSheet(){const o=SH.o;if(!o)return;SH.o=null;if(o.by)document.querySelectorAll(o.by).forEach(e=>e.setAttribute('aria-expanded','false'));if(SH.el.open)SH.el.close()}
function closeSheet(){const o=SH.o,a=document.activeElement,inside=SH.el?.contains(a)||a===document.body; // 選過東西、按鈕重畫後，關掉面板時焦點會掉到 body
 shutSheet();if(inside&&o)(o.k?$(o.k):document.querySelector(o.by))?.focus({preventScroll:true});NAV.sync()}
function sheetEl(){const d=h('dialog',{cls:'sheet'});document.body.append(d);
 d.addEventListener('close',()=>{if(SH.o&&!d.open)closeSheet()}); // 直接換開另一個面板時，前一次的 close 事件會晚到，不能把新的關掉
 d.addEventListener('click',e=>{if(e.target!==d||!SH.modal)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet()});
 document.addEventListener('pointerdown',e=>{if(SH.o&&!SH.modal&&!d.contains(e.target)&&!(SH.o.by&&e.target.closest?.(SH.o.by)))closeSheet()});
 // 手機：抓住面板上緣往下拉就關掉
 let y0=null;d.addEventListener('pointerdown',e=>{if(!wideUI.matches&&e.target.closest('.sh-h')&&!e.target.closest('button')){y0=e.clientY;d.setPointerCapture(e.pointerId)}});
 d.addEventListener('pointermove',e=>{if(y0!=null)d.style.transform=`translateY(${Math.max(0,e.clientY-y0)}px)`});
 const end=e=>{if(y0==null)return;const far=e.clientY-y0>90;y0=null;d.style.transform='';if(far)closeSheet()};d.addEventListener('pointerup',end);d.addEventListener('pointercancel',end);
 addEventListener('resize',()=>{if(SH.o)placeSheet()});for(const m of[wideUI,popUI])m.addEventListener('change',()=>{if(SH.o)closeSheet()});
 return d}

/* ── 確認視窗：回傳 Promise，按下確定才是 true ── */
function ask({title,body,yes,no='取消',bad=false}){return new Promise(ok=>{const back=document.activeElement,
  end=r=>{if(!d.isConnected)return;d.remove();if(back?.isConnected)back.focus({preventScroll:true});NAV.sync();ok(r)},
  d=h('dialog',{cls:'askbox','aria-labelledby':'ask-t',on:{close:()=>end(false)}},h('h2',{id:'ask-t'},title),body&&h('div',{cls:'col',style:'gap:8px'},body),
   h('div',{cls:'row'},h('button',{type:'button',cls:'btn',autofocus:'',on:{click:()=>end(false)}},no),h('button',{type:'button',cls:'btn '+(bad?'bad':'pri'),on:{click:()=>end(true)}},yes)));
 d.shut=()=>end(false);document.body.append(d);d.showModal();NAV.sync()})}

/* ── 返回鍵：分頁用網址的 #；作答、面板、確認視窗、投影各佔一格歷史紀錄。
   按返回會先關掉最上面那一層，不會直接離開網站 ── */
const NAV={t:0,w:0,skip:0,
 layers:()=>[pageBack(),ST.p.run||ST.m.run?leaveRun:0,document.querySelector('.pj')?()=>closePresent():0,SH.modal?closeSheet:0,document.querySelector('.askbox')?.shut].filter(Boolean),
 sync(){clearTimeout(NAV.t);NAV.t=setTimeout(NAV.now)},
 // 退回歷史紀錄是非同步的：上一次還沒退完之前不再退第二次，否則連續操作時會多退一格、離開網站
 // 換了分頁、網址還停在舊的那一頁時，先退到底再換成這一頁，否則按返回會跳到別的分頁
 now(){if(NAV.skip)return;const have=history.state?.d||0,at=location.hash.slice(1)||'practice',want=have&&at!==ST.tab?0:NAV.layers().length;try{
  if(at!==ST.tab&&!have)history[isTab(at)?'pushState':'replaceState']({d:0},'','#'+ST.tab);
  if(want>have)for(let i=have+1;i<=want;i++)history.pushState({d:i},'');
  else if(want<have){NAV.skip=1;NAV.w=setTimeout(()=>{NAV.skip=0;NAV.sync()},1500);history.go(want-have)}}catch{NAV.skip=0}}};
history.scrollRestoration='manual';
addEventListener('popstate',e=>{if(NAV.skip){NAV.skip=0;clearTimeout(NAV.w);return NAV.sync()}if(!S.loaded)return;
 if(SH.o&&!SH.modal){closeSheet();return NAV.sync()} // 平板：先收起展開的面板，剛勾的試卷還在
 for(let L;(L=NAV.layers()).length>(e.state?.d||0);){const n=L.length;L.at(-1)();if(NAV.layers().length>=n)break}
 const t=location.hash.slice(1)||'practice';if(isTab(t)&&t!==ST.tab)openTab(t);NAV.sync()});
const isTab=t=>STABS.hasOwnProperty(t);
// 「跳到主要內容」只移動焦點，不改網址，也就不會被當成返回鍵
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();focusOn('#main')});

/* ── 主選單 ── */
const TABI={practice:'pencil',mock:'timer',wrong:'book',prog:'trend',freq:'bars'};
function navSync(){const n=$('nav');
 if(!n.firstChild)n.append(...Object.entries(STABS).map(([k,t])=>h('a',{href:'#'+k,on:{click:e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();if(S.loaded)openTab(k);else{ST.tab=k;navSync()}}} // 題庫還在載入時先記下來，載入完就開這一頁
  },ic(TABI[k]),t)));
 for(const a of n.children)a.hash==='#'+ST.tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')}
// 切換分頁；已經在這一頁就回到它的開頭
function openTab(k){if(SH.o)shutSheet();if(ST.p.run||ST.m.run)leaveRun();if(k==='mock'&&ST.tab===k)noDone();ST.tab=k;studentView();scrollTo(0,0)}

/* ── 快速鍵：打字、投影、面板開著時不作用 ── */
let byTab=false; // 焦點是用 Tab 移過來的
addEventListener('pointerdown',()=>{byTab=false},true);
addEventListener('keydown',e=>{if(e.key==='Tab')byTab=true;else if(/^\d$/.test(e.key))byTab=false},true);
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&SH.o&&!SH.modal){e.preventDefault();return closeSheet()}
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||document.querySelector('.pj,.askbox')||SH.modal||e.target.closest?.('input,textarea,select'))return;
 const act=ST.keys?.[e.key.length===1?e.key.toLowerCase():e.key];if(!act)return;
 // Enter 在按鈕上時照原本的意思按下那個按鈕；停在選項、選填的格子上才當作送出，但用 Tab 移到還沒選的選項時，Enter 是選它
 if(e.key==='Enter'&&(e.target.closest?.('button:not(.opt,.cell),a,summary')||byTab&&e.target.closest?.('.opt[aria-checked=false]')))return;
 e.preventDefault();if(!e.repeat)act()});
