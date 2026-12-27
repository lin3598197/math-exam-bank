// 學生端：刷題目、模擬考、錯題本、成果
const ST={tab:'practice',rec:null,p:{run:null},r:{src:null,unit:[],tag:[],diffs:[],types:[],lit:[],only:false,n:20,ans:false,way:'list'},o:{},m:{way:'paper',paper:null,src:[],min:100,auto:true,cnt:{single:6,multi:6,fill:5,essay:0,group:1},units:[],run:null,done:null},fq:{},F:{},cards:[],keys:{}};
const STABS={practice:'刷題目',mock:'模擬考',wrong:'錯題本',prog:'學習成果',freq:'考點統計'};
// q 每題紀錄、exams 評分紀錄、h 逐次作答、c 錯因、f 收藏、m 筆記、lv 闖關、plan 讀書計畫
function rec(){if(!ST.rec){kept.rec=raw('rec');const r=ST.rec=store.get('rec')||{q:{},exams:[]};r.h??=[];for(const k of['c','f','m','lv'])r[k]??={}}return ST.rec}
function saveRec(){store.set('rec',ST.rec)}
/* 同一個網站開了兩個分頁（例如又點了一次連結）：回到這一頁時先讀進另一頁存的紀錄，才不會用舊的整份蓋掉。
   只換內容、不換物件，畫面上的按鈕拿著的還是同一份 */
function pull(){const o=ST.rec,r=ST.r,R=ST.m.run;let n=0;
 if(o&&raw('rec')!==kept.rec){ST.rec=null;const x=rec();for(const k in o)delete o[k];ST.rec=Object.assign(o,x);n=1}
 if(r.v===2&&raw('read')!==kept.read){const x=store.get('read')||{};kept.read=raw('read');r.a=x.a||{};r.g=x.v===2?x.g||{}:{};n=1}
 // 同一份模擬考在另一頁接著寫：換成那一頁的進度；那一頁已經交卷或放棄，這一頁就不再交一次
 if(R&&raw('mock')!==kept.mock){const M=store.get('mock');kept.mock=raw('mock');n=1;if(M?.t0===R.t0){for(const k in R)delete R[k];Object.assign(R,M,{on:''})}else{clearInterval(tick);ST.m.run=null}}
 return n}
{const back=()=>{const R=ST.m.run;if(document.hidden||!S.loaded||!pull())return;
  if(R&&!ST.m.run){document.querySelector('.askbox')?.shut();if(SH.o)shutSheet()}
  else if(ST.p.run||document.querySelector('.pj,dialog[open]')||document.activeElement?.matches('textarea,input:not([type=radio])'))return; // 正在做的事不打斷，紀錄已經讀進來了
  const y=scrollY;studentView();scrollTo(0,y)};
 document.addEventListener('visibilitychange',back);for(const n of['focus','pageshow'])addEventListener(n,back)}
function log(q,a,{sure=0,sec=0}={}){const r=rec(),x=r.q[q.id]??={n:0,ok:0,last:0},P=+q.points||0;x.n++;const f=full(q,a);if(f)x.ok++;x.last=f?1:0;x.t=Date.now();if(f&&sure===1)x.g=1;else delete x.g;if(f)delete r.c[q.id];
 r.h.push([Math.round(x.t/1000),q.id,P?Math.round(100*score(q,a)/P)/100:0,sure,Math.round(Math.min(sec,1800))]);if(r.h.length>3000)r.h.splice(0,r.h.length-3000);saveRec();return f}
const pool=()=>all().filter(q=>MODE==='student'||q.status==='live');
// 課綱：108 課綱從 111 年度的考試開始。選「108課綱」時，試卷、單元、題目都只看 111 年度以後；選擇會記在這個瀏覽器
const isNew=q=>+q.year>=111;
const both=()=>{const L=pool();return L.some(isNew)&&!L.every(isNew)};
const only108=()=>(ST.cur??=store.get('cur')||'all')==='108'&&both();
const spool=()=>only108()?pool().filter(isNew):pool();
function setCur(v){if(ST.cur===v)return;ST.cur=v;store.set('cur',v);
 for(const k in ST.o)if(KINDS.some(g=>k.endsWith('f'+g)))delete ST.o[k];
 const ok=spool().map(srcName),us=ALLU.filter(u=>spool().some(q=>q.units.includes(u)));keep(ST.m.src,ok);keep(ST.m.units,us);
 for(const o of [[ST.r,'src'],[ST.m,'paper']]){const a=o[0][o[1]];if(a?.length){keep(a,ok);if(!a.length)o[0][o[1]]=null}}
 studentView()}
// 分段切換：L 是 [[值,文字,小字],…]
const segs=(L,v,fn,{label,wide=false,solid=false,key='seg'}={})=>h('div',{cls:'tabs'+(wide?' wide':'')+(solid?' solid':''),role:'group','aria-label':label},L.map(([k,t,d])=>h('button',{type:'button','data-k':key+':'+k,'aria-pressed':String(v===k),on:{click:()=>fn(k)}},t,d!=null&&h('small',null,d))));
const curTabs=(on=only108(),set=setCur)=>both()&&segs([['108','108 課綱','111 年度起'],['all','全部','所有年度']],on?'108':'all',set,{label:'課綱',wide:true,solid:true,key:'cur'});
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const blocks=qs=>{const m=new Map();for(const q of qs){const k=q.group||q.id;m.has(k)?m.get(k).push(q):m.set(k,[q])}return[...m.values()]};
const nf=n=>Number(n).toLocaleString('en');
const top_=(t,...k)=>h('div',{cls:'top'},h('h1',null,t),...k);
// 重畫整個畫面。to：畫完後把焦點移到哪裡（換題、看成績時用）
function studentView(to){const m=$('main'),a=document.activeElement,had=a&&a!==m&&m.contains(a);if(ST.tab==='read')ST.tab='practice';ST.keys={};ST.cards=[];
 const body=ST.p.run?practiceRun():ST.m.run?mockRun():{practice:practiceSetup,mock:ST.m.done?mockDone:mockSetup,wrong:wrongView,prog:progView,freq:freqTab}[ST.tab](),run=ST.p.run||ST.m.run;
 document.body.classList.toggle('run',!!run);keepFocus(m,()=>m.replaceChildren(body));if(to)focusOn(to);else if(had&&!m.contains(document.activeElement))focusOn(m.querySelector('h1')||m); // 按鈕已經不在新的畫面上：焦點移到標題
 document.title=(run?run.title:STABS[ST.tab])+'｜高中數學題庫';navSync();
 if(SH.o)run&&!SH.o.run?shutSheet():drawSheet();overDock();NAV.sync()}
const tog=(arr,x)=>{const i=arr.indexOf(x);i<0?arr.push(x):arr.splice(i,1)};

/* ═══ 篩選：一排按鈕共用一個面板。手機從底部拉出，寬螢幕貼著按鈕展開，下面的題目不會被推走 ═══
   F：[{id,name,unit,n:已選幾項,text:按鈕文字,all:清掉這一項,body}]；ST.F 每次重畫都換成最新的，面板跟著更新 */
function facetBar(F,{idle,clear,foot}={}){ST.F={L:F,foot};
 return h('div',{cls:'facets',role:'group','aria-label':'篩選'},F.map(f=>h('button',{type:'button',id:f.id,cls:'facet'+(f.n?' on':''),'aria-haspopup':'dialog','aria-expanded':String(SH.o?.k===f.id),'aria-label':idle&&!f.n?'選'+(f.none||f.name):f.name+'：'+(f.n?f.text:f.none||'全部'),on:{click:()=>openFacet(f.id)}},h('span',null,f.n?f.text:f.none||f.name),ic('down'))),clear&&btn([ic('x'),h('span',null,'全部清除')],clear,'quiet clr',{'aria-label':'全部清除'}))}
function openFacet(id){if(SH.o?.k===id)return closeSheet();
 openSheet({id:'facet',tall:true,k:id,by:'.facet',at:'.facets',kind:'pop',label:'篩選',draw(){const L=ST.F.L,f=L.find(x=>x.id===SH.o.k)||L[0];
  return{head:L.length>1?segs(L.map(x=>[x.id,x.name,x.n||null]),f.id,k=>{SH.o.k=k;drawSheet();SH.el.querySelector('.sh-b').scrollTop=0;syncBy()},{label:'篩選項目',wide:true,key:'facet'}):h('h2',null,'選'+f.name),body:f.body(),
   foot:[f.n>0&&f.all&&btn('清除',f.all,'quiet'),...(ST.F.foot?.()||[btn('完成',closeSheet,'pri')])].filter(Boolean)}}})}
const facetText=(name,unit,arr)=>arr.length===1?arr[0]:`${name}：${arr.length} ${unit}`;
// 單元：全部、可以複選、依年級分組
function plainBody(name,groups,arr,re){return h('div',{cls:'col'},h('div',{cls:'row'},chip('全部'+name,!arr.length,()=>{arr.length=0;re()}),h('span',{cls:'sub'},'可以複選')),
 groups.map(([g,L])=>h('div',null,h('p',{cls:'sub b',style:'margin-bottom:6px'},g),h('div',{cls:'seg same',style:'--w:148px'},L.map(([x,n])=>chip(x,arr.includes(x),()=>{tog(arr,x);re()},n))))))}
// 觀念：一百多個，加上搜尋
function tagBody(groups,arr,re){const none=h('p',{cls:'sub',hidden:true},'找不到這個觀念，換個說法試試。'),B=groups.map(([g,L])=>h('div',{'data-n':g},h('p',{cls:'sub b',style:'margin-bottom:6px'},g),h('div',{cls:'seg'},L.map(([x,n])=>chip(x,arr.includes(x),()=>{tog(arr,x);re()},n)))));
 const go=()=>{const t=(ST.o.tq||'').trim();for(const b of B){let any=false;for(const c of b.querySelectorAll('.chip')){const hit=!t||b.dataset.n.includes(t)||c.dataset.k.includes(t);c.hidden=!hit;any||=hit}b.hidden=!any}none.hidden=B.some(b=>!b.hidden)};
 const inp=h('input',{type:'search','data-k':'tq','aria-label':'找觀念',placeholder:'找觀念，例如：餘弦',value:ST.o.tq||'',on:{input:e=>{ST.o.tq=e.target.value;if(!e.isComposing)go()},compositionend:e=>{ST.o.tq=e.target.value;go()}}});go();
 return h('div',{cls:'col'},inp,h('div',{cls:'row'},chip('全部觀念',!arr.length,()=>{arr.length=0;re()}),h('span',{cls:'sub'},'可以複選')),none,B)}
// 試卷：課綱、四大類、年份與範圍、整類選取。arr.auto：先幫忙選好的那一份；它不在目前列出的試卷裡時，第一次自己選就換掉
function paperBody(id,groups,arr,re){const tabs=kindTabs(id,groups,arr,re),[g,L]=groups.find(x=>x[0]===ST.o[id+'k']),f=ST.o[id+'f'+g]??={y:[],r:[]},V=L.filter(([x])=>fits(f,x)),own=()=>{if(arr.auto&&!V.some(([x])=>x===arr[0]))arr.length=0},ch=()=>{arr.auto=false;re()};
 return h('div',{cls:'col'},curTabs(),tabs,L.length>1&&quick(id,f,g,L,re),kindHead(g,V,arr,ch,V.length<L.length,own),h('div',{cls:'seg same',style:`--w:${boxW(L)}px`},V.map(([x,n])=>chip(x,arr.includes(x),()=>{own();tog(arr,x);ch()},n))))}
// 同一類試卷的方框一樣寬：依這一類最長的名稱決定，篩選時也不變
const boxW=L=>Math.max(...L.map(([x,n])=>[...x].reduce((a,c)=>a+(c>'\u2e7f'?15:9),0)+String(n).length*8),0)+42|0;
// 試卷的年份與考試範圍（只有學測模擬、分科模擬分範圍：1、2、3A…，取名稱最後的冊次）
const yearOf=s=>/^(\d{2,3})(?!\d)/.exec(s)?.[1]||'未填';
const rangeOf=s=>{const m=/([1-6])\s*([ABab]?)\s*冊?$/.exec(s.replace(/^\d{2,3}(?!\d)/,''));return m?m[1]+m[2].toUpperCase():'其他'};
const fits=(f,x)=>(!f.y.length||f.y.includes(yearOf(x)))&&(!f.r.length||f.r.includes(rangeOf(x)));
// 年份、範圍只用來縮小下面列出的試卷，不會自動選取；要選哪幾份由使用者自己按。年份太多時先列新課綱的，其他收在「更早」
function quick(id,f,g,L,re){
 const msg=h('p',{cls:'none',role:'status'}),go=(k,x)=>{tog(f[k],x);if(!L.some(([s])=>fits(f,s))){const t=[...f.y,...f.r].join('、');tog(f[k],x);msg.textContent=`沒有同時符合「${t}」的試卷。`;msg.scrollIntoView({block:'nearest'});return}re()};
 const line=(k,t,of,sort)=>{const o=[...new Set(L.map(([s])=>of(s)))].sort(sort);if(!o.length||k==='r'&&o.every(x=>x==='其他'))return null;
  const fold=k==='y'&&o.length>12,old=ST.o[id+'e'],S=fold&&!old?o.filter(x=>+x>=111||f.y.includes(x)):o;
  return h('div',{cls:'qk',role:'group','aria-label':t},h('span',{cls:'sub b'},t),h('div',{cls:'seg'},S.map(x=>chip(x,f[k].includes(x),()=>go(k,x))),fold&&h('button',{type:'button',cls:'btn quiet','aria-expanded':String(!!old),on:{click:()=>{ST.o[id+'e']=!old;drawSheet()}}},old?'收起':'更早的年度')))};
 return h('div',{cls:'qks'},line('y','年份',yearOf,(a,b)=>(+b||0)-(+a||0)),KINDS.indexOf(g)>1&&line('r','範圍',rangeOf,(a,b)=>a.localeCompare(b)),g===KINDS[2]&&L.length>0&&h('p',{cls:'sub'},'範圍的數字是考到第幾冊，A、B 是數學 A、數學 B。'),msg)}
const srcG=qs=>srcKinds(qs).map(([k,L])=>[k,L,true]);
// 四大類切換：一次只看一類，其他類已選的試卷會保留
function kindTabs(id,groups,arr,re){const k=id+'k',on=g=>g[1].filter(([x])=>arr.includes(x)).length;
 if(!groups.some(g=>g[0]===ST.o[k]))ST.o[k]=(groups.find(on)||groups[0])[0];
 return segs(groups.map(g=>{const n=on(g);return[g[0],g[0],n?`已選 ${n}`:g[1].length?`${g[1].length} 份`:'還沒有']}),ST.o[k],v=>{ST.o[k]=v;re()},{label:'試卷類別',wide:true,key:'kind'})}
// 類別標題：可以一次選整類
function kindHead(g,L,arr,re,part,own){const on=L.length>0&&L.every(([x])=>arr.includes(x));
 return h('div',{cls:'row',style:'justify-content:space-between'},h('span',{cls:'sub b'},L.length?part?`符合的試卷 ${L.length} 份`:`${g}共 ${L.length} 份`:`${g}還沒有試卷。`),L.length>0&&btn(part?(on?'全部取消':'全部選取'):on?'取消整類':'選整類',()=>{own?.();for(const [x] of L){const i=arr.indexOf(x);if(on)i>=0&&arr.splice(i,1);else if(i<0)arr.push(x)}re()},'whole',{'data-k':'whole','aria-pressed':String(on),'aria-label':part?null:(on?'取消整類':'選整類')+g}))}
const unitG=qs=>Object.entries(UNITS).map(([g,us])=>[g,us.map(u=>[u,qs.filter(q=>q.units.includes(u)).length]).filter(x=>x[1])]).filter(x=>x[1].length);
const keep=(arr,ok)=>{for(let i=arr.length-1;i>=0;i--)if(!ok.includes(arr[i]))arr.splice(i,1)};
const none=()=>h('div',{cls:'empty'},h('h2',null,'目前沒有題目'),h('p',null,MODE==='admin'?'請先新增題目，或重新上架已下架的題目。':'題庫裡還沒有題目。'));

/* ═══ 答案卡：每題一列，格子可以直接劃記，和題目同步；評分後變成批改過的卡 ═══
   o：a(q) 作答、g(q) 評過分了嗎、set(q,a) 劃記、jump(q) 跳到題目、no(q,i) 題號、flag(q) 標記、cur(q) 目前題 */
function omr(L,o,foot){const rows=new Map(),many=!o.no&&new Set(L.map(srcName)).size>1,box=h('div',{cls:'obox'});let ty='',sr='';
 L.forEach((q,i)=>{const s=srcName(q);if(many&&s!==sr){box.append(h('p',{cls:'os'},s));sr=s;ty=''}if(q.type!==ty){box.append(h('p',{cls:'ot'},TYPES[q.type]));ty=q.type}const r=h('div',{cls:'or t-'+q.type});rows.set(q.id,()=>row(r,q,i));box.append(r)});
 const row=(r,q,i)=>{const a=o.a(q),G=!!o.g?.(q),no=o.no?o.no(q,i):q.no||'·',es=q.type==='essay',done=!es&&!blank(q,a),flag=o.flag?.(q),cur=!!o.cur?.(q);
  const say=G?es?a==null?'，待給分':`，${num(+a)} 分`:full(q,a)?'，答對':done?'，沒有全對':'，沒作答':es?'':done?'，已作答':'，還沒作答';
  r.classList.toggle('cur',cur);const n=h('button',{type:'button',cls:'n','data-k':'or:'+q.id,'aria-label':`第 ${no} 題${say}${flag?'，已標記':''}`,'aria-current':cur?'true':null,on:{click:()=>o.jump(q)}},no);if(flag){const f=ic('flag');f.classList.add('fl');n.append(f)}
  const go=(cls,...k)=>h('button',{type:'button',cls:'f'+cls,tabindex:-1,'aria-label':`到第 ${no} 題`,on:{click:()=>o.jump(q)}},...k);let c;
  if(es)c=go('',G?a==null?'待給分':`${num(+a)} / ${num(+q.points)} 分`:'寫在紙上');
  else if(q.type==='fill')c=go(G?full(q,a)?' ok':' no':'',q.answer.map((_,k)=>h('span',null,a?.[k]==='-'?'−':a?.[k]||'')));
  else{const A=new Set(q.answer.map(Number)),B=new Set((a||[]).map(Number));c=h('div',null,q.options.map((_,k)=>{const n=k+1,on=B.has(n);
   if(G)return h('span',{cls:'oc'+(A.has(n)?on?' ok':' miss':on?' no':''),'aria-hidden':'true'},n);
   return h('button',{type:'button',cls:'oc'+(on?' on':''),tabindex:-1,'aria-pressed':String(on),'aria-label':`第 ${no} 題選 ${n}`,on:{click:()=>o.set(q,on?[...B].filter(x=>x!==n):q.type==='single'?[n]:[...B,n].sort())}},n)}))}
  r.replaceChildren(n,c)};
 const paint=id=>{if(id)rows.get(id)?.();else for(const f of rows.values())f()};paint();ST.cards.push(paint);
 // 換題後答案卡會重畫：捲到現在這一題
 if(o.cur)requestAnimationFrame(()=>{const c=box.querySelector('.or.cur'),b=box.closest('.sheet')?box.closest('.sh-b'):box;if(!c||!b)return;const r=c.getBoundingClientRect(),R=b.getBoundingClientRect();if(r.top<R.top||r.bottom>R.bottom)b.scrollTop+=r.top-R.top-(R.height-r.height)/2});
 return h('section',{cls:'omr','aria-label':'答案卡'},h('header',null,h('h2',null,'答案卡'),o.pj&&h('button',{type:'button',cls:'x',title:'從畫面上這一題開始投影','aria-label':'從畫面上這一題開始投影',on:{click:o.pj}},ic('screen'))),box,foot&&h('div',{cls:'ofoot'},foot))}
const paintCards=id=>ST.cards.forEach(f=>f(id));
// 小螢幕：答案卡放在面板裡
const openCard=(make,foot,run)=>openSheet({id:'omr',by:'.ocb',kind:'side',run,label:'答案卡',draw:()=>({head:h('h2',{cls:'hand'},'答案卡'),body:make(),foot:foot?.()})});

/* ═══ 刷題目 ═══ */
function practiceSetup(){if(!spool().length)return none();const qs=scope(spool()),w=ST.r.way||'list',t=top_('刷題目',wayTabs(),outBtn());t.classList.add('way');
 return h('div',{cls:'col'},t,w==='list'?listView(qs):!qs.length?h('p',{cls:'note warn'},'沒有可出的題目，請關掉「不出舊課綱」。'):w==='lv'?lvSetup(qs):mixSetup(qs))}
// 開始一題一題作答。y：離開時回到原本捲到的地方
function begin(R){hush();R.y=ST.p.run?.y??scrollY;R.tab=ST.tab;if(SH.o)shutSheet();ST.p.run=R;studentView('#run-h');scrollTo(0,0)}
function startP(qs,n,t,keep){const B=keep?blocks(qs):mix(blocks(qs)),X=[];let c=0;for(const b of B)if(c+b.length<=n){X.push(b);c+=b.length}if(!X.length&&B.length)X.push(B[0]);begin({ids:X.flat().map(q=>q.id),i:0,a:{},done:{},title:t||'刷題目'})}
// 手機上連點兩下「很確定」時，第二下會落在同一位置剛出現的「下一題」：畫面剛換的 0.4 秒內不收點擊（鍵盤不受影響）
let seen='',seenT=0;
const once=fn=>e=>{if(e?.detail&&performance.now()-seenT<400)return;fn()};
const saveRun=()=>{const R=ST.p.run;store.set('run',R&&!R.end&&R.i<R.ids.length?R:null)};
// 上次沒做完的練習：題目還在題庫裡才算
const oldRun=()=>{const R=store.get('run');return R&&Array.isArray(R.ids)&&R.ids.some(i=>Q.has(i))&&R.i<R.ids.length?R:null};
// 按返回鍵或切換分頁離開作答：練習可以回來接著做；模擬考已經存好，但計時不會停
function leaveRun(){const R=ST.p.run,M=ST.m.run;
 if(R){ST.p.run=null;const live=!R.end&&R.i<R.ids.length;if(!live)store.set('run',null);studentView();scrollTo(0,R.y||0);if(live)toast('已離開練習，做過的題目都有紀錄',()=>{ST.p.run=R;ST.tab=R.tab||ST.tab;studentView('#run-h');scrollTo(0,0)},'回到練習','run')}
 if(M){clearInterval(tick);spend(M,'');store.set('mock',M);ST.m.run=null;studentView();scrollTo(0,0);toast('考卷已保存，計時會繼續跑')}}
// 還沒交卷的模擬考
function mockCard(){const M=store.get('mock'),left=M&&Math.ceil((M.end-Date.now())/6e4);
 return M&&h('div',{cls:'note row more'},h('span',null,h('b',null,`「${M.title}」還沒交卷。`),left>0?`計時還在跑，剩 ${left} 分鐘。`:'時間已經到了，打開就會交卷。'),btn(left>0?'繼續作答':'看成績',()=>{const M=store.get('mock');if(!M)return studentView();kept.mock=raw('mock');hush();M.on='';ST.tab='mock';noDone();ST.m.run=M;studentView('#run-h');scrollTo(0,0)},'pri'),btn('放棄',()=>{store.set('mock',null);studentView();toast('已放棄這份模擬考',()=>{store.set('mock',M);studentView()},'復原','run')}))}
// 還沒做完的練習：選題的開頭，和當初開始練習的那一頁都看得到
function runCard(here){const R=oldRun();if(!R||here&&(R.tab||'practice')!==ST.tab)return null;
 return h('div',{cls:'note row more'},h('span',null,h('b',null,'上次的練習還沒做完。'),`${R.title}，做到第 ${R.i+1} / ${R.ids.length} 題。`),btn('接著做',()=>{hush();ST.p.run=R;R.y=0;studentView('#run-h');scrollTo(0,0)},'pri'),btn('不用了',()=>{store.set('run',null);studentView()}))}
// 在考卷上寫到一半、還沒評分的那一份（作答本來就都存著，這裡只是帶回原來的篩選和位置）
function listCard(){const f=store.get('read')?.f;if(!f?.w||!Array.isArray(f.src)||!spool().some(q=>q.id===f.q))return null; // 只看 108 課綱時，舊考卷先不提
 return h('div',{cls:'note row more'},h('span',null,h('b',null,`「${f.t}」寫到一半。`),`已作答 ${f.w} / ${f.n} 題，還沒評分。`),btn('繼續寫',()=>{const r=ST.r;for(const k of LISTK)r[k]=[...(f[k]||[])];Object.assign(r,{only:!!f.only,way:'list',n:Math.max(20,(+f.i||0)+1),fresh:null});studentView();$('r-'+f.q)?.scrollIntoView({block:'start'})},'pri'),btn('不用了',()=>{const o=store.get('read');delete o.f;store.set('read',o);studentView()}))}
const LISTK=['src','unit','tag','types','diffs','lit'];
/* 返回鍵：闖關、混合退回選題；列出來的題目退回一開始的選題畫面；考點統計列出的題目收起來 */
function pageBack(){const r=ST.r;if(ST.tab==='freq'&&ST.pick)return()=>{ST.pick=null;studentView()};
 if(ST.tab!=='practice')return 0;if((r.way||'list')!=='list')return()=>{r.way='list';studentView();scrollTo(0,0)};
 return r.src?.length||r.unit.length||r.tag.length||nCond()?()=>{const y=r.y0||0;clearCond();Object.assign(r,{src:[],n:20,fresh:null});studentView();scrollTo(0,y)}:0}
function practiceRun(){const R=ST.p.run,lv=R.mode==='lv',q=Q.get(R.ids[R.i]);
 const quit=()=>{ST.p.run=null;store.set('run',null);if(lv)ST.r.way='lv';studentView();scrollTo(0,R.y||0)};
 if(R.i>=R.ids.length||R.end)return runEnd(R,quit);
 if(!q){R.i++;return practiceRun()}
 const d=R.done[q.id],at=q.id+(d?'r':R.peek===q.id?'p':R.k?.[q.id]?'k':'');if(seen!==at){seen=at;seenT=performance.now()}if(R.on!==q.id){R.on=q.id;R.t1=Date.now()}saveRun();
 const next=()=>{R.i++;R.msg='';studentView('#run-h');scrollTo(0,0)};
 // 送出後題目留在原處，選項直接標出對錯；寬螢幕的詳解在右邊，從頭看起
 const show=()=>{studentView('#vd');innerWidth>=1100?scrollTo(0,0):$('vd')?.scrollIntoView({block:'nearest'})};
 const finish=(a,sure)=>{R.a[q.id]=a;const f=log(q,a,{sure,sec:(Date.now()-R.t1)/1000});R.done[q.id]=f?'ok':'no';(R.sr??={})[q.id]=sure;if(lv)lvStep(R,f);show()};
 const sim=()=>{const z=similar(q,1,R.ids)[0];if(!z)return toast('沒有相近的題目');R.ids.splice(R.i+1,0,z.id);(R.sm??={})[z.id]=1;next()};
 const stop=()=>{if(Object.keys(R.done).length){R.end=1;studentView('#run-h');scrollTo(0,0)}else if(Object.values(R.a).some(a=>a?.length))leaveRun();else quit()};
 const [s0]=lv?lvState(R.unit):[],N=R.ids.length;
 const bar=h('div',{cls:'runbar'},h('div',{cls:'row'},h('h1',{id:'run-h',cls:lv?'cut':null},lv?`${R.unit}　難度 ${s0.l}`:`第 ${R.i+1} / ${N} 題`),!lv&&R.title!=='刷題目'&&h('span',{cls:'sub cut'},R.title),R.sm?.[q.id]&&h('span',{cls:'tag'},'類題'),h('span',{cls:'sp'}),btn('結束',stop)),
  !lv&&N>1&&h('div',{cls:'steps','aria-hidden':'true'},N<=30?R.ids.map((id,k)=>h('i',{cls:R.done[id]||(k===R.i?'cur':'')})):[h('i',{cls:'cur',style:`flex:${R.i+1}`}),h('i',{style:`flex:${N-R.i-1}`})]));
 const wrap=(rv,c,dock,hint)=>h('div',{cls:'runner'+(rv?' rv':'')},bar,h('div',{cls:'paper sheetq'},c),dock&&h('div',{cls:'dock'},dock),hint&&h('p',{cls:'sub keys-hint'},hint));
 if(R.mode==='mix'&&!R.k[q.id])return wrap(0,mixAsk(R,q));
 if(d){const s=score(q,R.a[q.id]),g=R.sr?.[q.id],ok=d==='ok';ST.keys.Enter=ST.keys.ArrowRight=next;
  const note=[h('div',{id:'vd',cls:'verdict'+(ok?'':' no')},h('b',null,ok?'答對了':s>0?'部分正確':'答錯了'),h('span',null,`得 ${num(s)} / ${num(+q.points)} 分`),ok&&g===1?h('span',null,'這題是猜的，會留在錯題本的「猜對的」，請看一次詳解。'):!ok&&g===3?h('span',null,'你很有把握卻寫錯，這種觀念最需要弄清楚。'):null),
   lv&&R.msg&&h('p',{cls:'note',style:'font-family:var(--ui)'},R.msg),
   R.k&&h('p',{cls:'note',style:'margin-top:8px;font-family:var(--ui)'},R.k[q.id]===tagsOf(q)[0]?'觀念判斷正確：':'觀念判斷：你選「'+R.k[q.id]+'」，主要觀念是',h('b',null,tagsOf(q)[0])),
   !ok&&causeRow(q),tools(q,{onSim:sim})];
  return wrap(1,card(q,{mode:'rev',a:R.a[q.id],split:true,extra:note,hl:'h2'}),[!ok&&!lv&&btn('再做一題類題',once(sim)),btn([R.i+1<N?'下一題':'看結果',ic('right')],once(next),'pri')].filter(Boolean),[h('kbd',null,'Enter'),' 下一題'])}
 if(R.peek===q.id)return wrap(1,card(q,{mode:'rev',split:true,hl:'h2'}),[h('p',{cls:'b'},'對照詳解，你寫得如何？'),h('div',{cls:'sure'},btn('全對',once(()=>finish(+q.points)),'pri'),btn('部分正確',once(()=>finish(+q.points/2))),btn('不會',once(()=>finish(0))))]);
 const H=hints(q,R.hn?.[q.id],k=>{(R.hn??={})[q.id]=k;saveRun();requestAnimationFrame(()=>H.box.scrollIntoView({block:'nearest'}))}),es=q.type==='essay',lead=h('span',{cls:'sub b lead'});
 const go=es?[btn('寫完了，看詳解',once(()=>{R.peek=q.id;studentView('#run-h');scrollTo(0,0)}),'pri')]:SURE.map(([v,t],i)=>btn(t,()=>finish(R.a[q.id],v),i?'':'pri'));
 const able=()=>{const no=blank(q,R.a[q.id]);if(!es){go.forEach(b=>b.disabled=no);lead.textContent=no?'作答後，選把握程度送出':'送出，這題我'}};able();
 const c=card(q,{mode:'do',a:R.a[q.id],hl:'h2',extra:H?.box,onA:a=>{R.a[q.id]=a;saveRun();able()}}),skip=()=>{if(lv){const z=lvNext(R.unit,R.ids);if(z)R.ids.push(z.id)}next()};
 if(c.key)for(const k of[...'1234567890-','Backspace'])ST.keys[k]=()=>c.key(k);ST.keys.Enter=()=>go[0].disabled?toast('先作答再送出'):go[0].click();if(H)ST.keys.h=()=>H.b.click();
 return wrap(0,c,h('div',{cls:'act'},h('div',{cls:'row'},!es&&lead,h('span',{cls:'sp'}),H?.b,btn('跳過',once(skip),'quiet')),h('div',{cls:'sure'+(es?' one':'')},go)),[q.type==='fill'?[h('kbd',null,'0'),'–',h('kbd',null,'9'),' 填數字　']:es?'':[h('kbd',null,'1'),'–',h('kbd',null,'5'),' 選答案　'],h('kbd',null,'Enter'),es?' 看詳解　':' 送出（很確定）　',H&&[h('kbd',null,'H'),' 提示']])}
function runEnd(R,quit){const lv=R.mode==='lv',did=R.ids.filter(i=>R.done[i]),ok=did.filter(i=>R.done[i]==='ok').length,ids=did.filter(i=>R.done[i]!=='ok'),jd=R.k&&Object.keys(R.k).length,jo=R.k&&Object.entries(R.k).filter(([i,t])=>Q.has(i)&&tagsOf(Q.get(i))[0]===t).length,rest=R.ids.length-R.i-(R.done[R.ids[R.i]]?1:0);store.set('run',null);
 return h('div',{cls:'runner'},h('div',{cls:'runbar'},h('div',{cls:'row',style:'min-height:44px'},h('h1',{id:'run-h'},lv?R.title:'練習完成'),!lv&&R.title!=='刷題目'&&h('span',{cls:'sub cut'},R.title))),h('div',{cls:'paper sheetq end col',style:'padding-block:24px'},
  h('p',null,h('span',{cls:'score'},ok),h('span',{cls:'of'},`/ ${lv?did.length:R.ids.length} 題`)),R.msg&&lv&&h('p',{cls:'note'},R.msg),jd>0&&h('p',null,`觀念判斷正確 ${jo} / ${jd} 題。`),h('p',null,ids.length?'沒全對的題目已放進錯題本。':ok?'做過的題目全部答對。':'這次沒有作答。'),
  h('div',{cls:'nums','aria-hidden':'true'},(lv?did:R.ids).map((i,k)=>h('span',{cls:'oc '+(R.done[i]==='ok'?'ok':R.done[i]?'no':'')},k+1))),
  h('div',{cls:'row'},ids.length>0&&btn('重練沒全對的題目',()=>startP(ids.map(i=>Q.get(i)).filter(Boolean),99,'重練'),'pri'),!lv&&R.end&&rest>0&&btn(`繼續剩下的 ${rest} 題`,()=>{delete R.end;if(R.done[R.ids[R.i]])R.i++;studentView('#run-h');scrollTo(0,0)}),btn(lv?'回到闖關':'返回',quit))))}
// 已選的條件數（單元、觀念另外算）
const nCond=()=>{const r=ST.r;return r.types.length+r.diffs.length+r.lit.length+(r.only?1:0)};
function clearCond(){const r=ST.r;for(const k of['unit','tag','diffs','types','lit'])r[k]=[];r.only=false}
function condBody(re){const r=ST.r,line=(t,k,L)=>h('div',{role:'group','aria-label':t},h('p',{cls:'sub b',style:'margin-bottom:6px'},t),h('div',{cls:'seg'},L.map(([v,x])=>chip(x,r[k].includes(v),()=>{tog(r[k],v);re()}))));
 return h('div',{cls:'col'},h('div',{cls:'row'},chip('全部條件',!nCond(),()=>{r.types=[];r.diffs=[];r.lit=[];r.only=false;re()}),h('span',{cls:'sub'},'可以複選')),
  line('題型','types',Object.entries(TYPES)),line('難度（5 最難）','diffs',[1,2,3,4,5].map(x=>[x,x])),h('div',null,chip('只看還沒答對的',r.only,()=>{r.only=!r.only;re()})))}
const condText=()=>{const r=ST.r,L=[...r.types.map(t=>TYPES[t]),...r.diffs.map(d=>'難度 '+d),...(r.only?['還沒答對的']:[])];return L.length===1?L[0]:`條件：${L.length||nCond()} 項`};
// 隨機練習：從這些題目隨機出幾題
const RND=[5,10,20];
const rndBtns=(X,fn)=>[...RND.filter(n=>n<X.length||n===5).map(n=>btn(`${n} 題`,()=>fn(n))),btn(['全部',h('span',{cls:'hidesm'},` ${nf(X.length)} 題`)],()=>fn(X.length),'',{'aria-label':`全部 ${nf(X.length)} 題`})];
// 每份試卷答對過幾題
const doneBySrc=qs=>{const m=new Map(),R=rec().q;for(const q of qs){const s=srcName(q),x=m.get(s)||m.set(s,[0,0]).get(s);x[1]++;if(R[q.id]?.ok)x[0]++}return m};
/* 還沒選條件時：接著做、隨機練習、從試卷或單元開始 */
function startPage(qs,re){const r=ST.r,G=srcG(qs),D=doneBySrc(qs),tabs=kindTabs('s',G,[],studentView),[g,L]=G.find(x=>x[0]===ST.o.sk),pick=s=>{r.y0=scrollY;r.src=[s];re();scrollTo(0,0)};
 const pp=([s,n],t)=>{const [ok]=D.get(s)||[0];return h('button',{type:'button',cls:'pp','data-k':'pp:'+s,'aria-label':s+(ok?`，答對過 ${ok} / ${n} 題`:`，${n} 題`),on:{click:()=>pick(s)}},t,h('small',null,ok?`${ok} / ${n}`:`${n} 題`),ok>0&&h('i',{style:`width:${100*ok/n}%`}))};
 const Y=new Map();for(const x of L){const y=yearOf(x[0]);(Y.get(y)||Y.set(y,[]).get(y)).push(x)}const now=[...Y].filter(([y])=>+y>=111),old=[...Y].filter(([y])=>!(+y>=111)).flatMap(x=>x[1]);
 return[mockCard(),runCard(),listCard(),
  h('div',{cls:'rnd',role:'group','aria-label':'隨機練習'},h('h2',null,'隨機練習'),rndBtns(qs,n=>startP(qs,n)),h('p',{cls:'sub'},`從${only108()?' 111 年度以後的 ':'全部 '}${nf(qs.length)} 題出題，每題都有提示和詳解。`)),
  h('div',{cls:'panel2 l'},h('section',{cls:'shelf','aria-labelledby':'sh-p'},h('h2',{id:'sh-p'},'選一份試卷'),curTabs(),tabs,
    !L.length&&h('p',{cls:'sub'},`${g}還沒有試卷。`),now.length>0&&h('div',{cls:'years'},now.map(([y,P])=>h('div',{cls:'year'},h('b',null,y),h('div',null,P.map(x=>pp(x,x[0].replace(/^\d+\s*/,''))))))),
    old.length>0&&h('details',{open:!!ST.o.sold||!now.length,on:{toggle:e=>{ST.o.sold=e.target.open}}},h('summary',null,`更早的試卷（${old.length} 份，舊課綱）`),h('div',{cls:'old'},old.map(x=>pp(x,x[0]))))),
   h('section',{cls:'shelf','aria-labelledby':'sh-u'},h('h2',{id:'sh-u'},'選一個單元'),unitG(qs).map(([g,U])=>h('div',null,h('p',{cls:'sub b',style:'margin-bottom:6px'},g),h('div',{cls:'seg'},U.map(([u,n])=>h('button',{type:'button',cls:'chip','data-k':'su:'+u,'aria-label':`${u}，${n} 題`,on:{click:()=>{r.y0=scrollY;r.unit=[u];re();scrollTo(0,0)}}},u,h('small',null,n)))))))),
  h('p',{cls:'sub'},'也可以用上面的「觀念」「條件」找題目，選好就會列出來。紀錄只存在這台裝置的瀏覽器。')].filter(Boolean)}
/* 題目清單：像一張考卷，在原處作答，整份一起評分 */
const SEC={single:'單選題',multi:'多選題',fill:'選填題',essay:'非選擇題',mix:'混合題'},CN='一二三四五六七八九';
// 題組裡混了不同題型就是混合題
const groupTypes=()=>{const m=new Map();for(const q of all())if(q.group)(m.get(q.group)||m.set(q.group,new Set()).get(q.group)).add(q.type);return m};
// 一份試卷分成幾大題：[{t,qs}]
function sections(qs,GT){const X=[];for(const q of qs){const t=q.group&&GT.get(q.group)?.size>1?'mix':q.type;X.at(-1)?.t===t?X.at(-1).qs.push(q):X.push({t,qs:[q]})}return X}
function listView(qs){const r=ST.r,every=spool(),srcs=[...new Set(every.map(srcName))];r.src??=[];keep(r.src,srcs);
 const inS=q=>!r.src.length||r.src.includes(srcName(q)),base=qs.filter(inS);
 keep(r.unit,ALLU.filter(u=>base.some(q=>q.units.includes(u))));
 const inU=q=>!r.unit.length||q.units.some(u=>r.unit.includes(u)),inUnit=base.filter(inU);keep(r.tag,inUnit.flatMap(tagsOf));
 const R=rec().q,hit=q=>inS(q)&&inU(q)&&(!r.tag.length||tagsOf(q).some(t=>r.tag.includes(t)))&&(!r.diffs.length||r.diffs.includes(+q.diff))&&(!r.types.length||r.types.includes(q.type))&&(!r.lit.length||metaOf(q).l?.some(x=>r.lit.includes(x)))&&(!r.only||!R[q.id]?.ok||r.fresh?.includes(q.id));
 // 四個選單都還沒選：先不列題目
 const idle=!r.src.length&&!r.unit.length&&!r.tag.length&&!nCond();
 const L=idle?[]:qs.filter(hit),V=L.slice(0,r.n),shown=[...new Set(L.map(srcName))],many=shown.length>1,out=noOut()?every.filter(hit).length-L.length:0,big=L.length>100,map=!big&&shown.length<=4;
 // r.fresh：剛評分的題目，就算選了「只看還沒答對的」也先留著看結果
 const re=()=>{r.n=20;r.fresh=null;studentView()};
 const F=[{id:'r-src',name:'試卷',none:only108()&&'108 課綱試卷',n:r.src.length,text:facetText('試卷','份',r.src),all:()=>{r.src.length=0;re()},body:()=>paperBody('r-src',srcG(qs),r.src,re)},
  {id:'r-unit',name:'單元',n:r.unit.length,text:facetText('單元','個',r.unit),all:()=>{r.unit.length=0;re()},body:()=>plainBody('單元',unitG(base),r.unit,re)},
  {id:'r-tag',name:'觀念',n:r.tag.length,text:facetText('觀念','個',r.tag),all:()=>{r.tag.length=0;re()},body:()=>tagBody(tagG(inUnit),r.tag,re)},
  {id:'r-cond',name:'條件',n:nCond(),text:condText(),all:()=>{r.types=[];r.diffs=[];r.lit=[];r.only=false;re()},body:()=>condBody(re)}];
 const reset=()=>{clearCond();r.src=[];re();scrollTo(0,0)},facets=facetBar(F,{idle,clear:!idle&&reset,foot:()=>idle?[h('span',{cls:'sp'}),btn('完成',closeSheet,'pri')]:[L.length>10&&btn('隨機 10 題',()=>startP(L,10)),btn(L.length?`看 ${nf(L.length)} 題`:'沒有符合的題目',()=>{closeSheet();scrollTo(0,0)},'pri')]});
 if(idle){r.y0=0;return h('div',{cls:'col',style:'gap:22px'},facets,startPage(qs,re))} // y0：從這一頁的哪裡點進去的，按返回時捲回來
 const hid=out>0&&h('p',{cls:'sub'},`已隱藏 ${out} 題舊課綱`);
 if(!L.length)return h('div',{cls:'col'},facets,hid,h('div',{cls:'empty'},h('h2',null,'沒有符合的題目。'),h('p',null,'放寬條件，或換一份試卷看看。'),btn('清除條件',()=>{if(r.unit.length||r.tag.length||nCond())clearCond();else r.src=[];re()},'pri')));
 const jump=q=>{if(SH.modal)closeSheet();if(!$('r-'+q.id)){r.n=L.length;studentView()}const e=$('r-'+q.id);e?.scrollIntoView({block:'start'});focusOn(e)};
 const short=q=>h('span',{cls:'q'},tex(ansText(q).replace(/\\frac/g,'\\dfrac')));
 // 作答後整份一起評分。a：答案；g：評分時間（也是成績紀錄的編號）；都留在這台裝置
 if(r.v!==2){const o=r.a?{a:r.a}:store.get('read')||{};r.a=o.a||{};r.g=o.v===2?o.g||{}:{};if(o.v!==2)for(const k in r.a)if(!Array.isArray(r.a[k]))delete r.a[k];r.v=2;kept.read=raw('read')}
 // f：最近作答的那一份（篩選、進度、寫到哪一題），全部評分後就不用記了
 const keepA=id=>{const X=L.filter(q=>q.type!=='essay'),w=X.filter(q=>!r.g[q.id]&&!blank(q,r.a[q.id])).length,old=store.get('read')?.f;
  const f=id?w&&{...Object.fromEntries(LISTK.map(k=>[k,r[k]])),only:r.only,t:title,w,n:X.length,i:L.findIndex(q=>q.id===id),q:id}:old&&L.some(q=>q.id===old.q)?w&&{...old,w}:old;
  store.set('read',{v:2,a:r.a,g:r.g,...(f?{f}:{})})},filled=q=>q.type!=='essay'&&!blank(q,r.a[q.id]),live={};
 const wait=q=>q.type==='essay'&&r.a[q.id]==null,done=()=>L.filter(q=>r.g[q.id]),todo=()=>L.filter(q=>!r.g[q.id]);
 const sum=h('div',{id:'r-sum'}),foots=[];
 const total=X=>`${num(X.reduce((s,q)=>s+score(q,r.a[q.id]),0))} / ${num(X.reduce((s,q)=>s+(+q.points||0),0))}`;
 const grade=()=>{const X=todo().filter(q=>!big||filled(q)),t=Date.now(),N=[...new Set(X.map(srcName))];r.fresh=L.map(q=>q.id);for(const q of X){r.g[q.id]=t;if(q.type==='essay')delete r.a[q.id];else log(q,r.a[q.id])}
  addExam({t,title:(N.length>2?`${N[0]} 等 ${N.length} 份`:N.join('＋'))+(r.unit.length?`（${r.unit.length>1?r.unit.length+' 個單元':r.unit[0]}）`:''),...result(X,q=>r.a[q.id])});keepA();studentView('#r-sum');$('r-sum')?.scrollIntoView({block:'start'})};
 const left=()=>todo().filter(q=>q.type!=='essay'&&!filled(q)).length;
 const askGrade=()=>{if(SH.modal)closeSheet();const n=left();if(big||!n)return grade();ask({title:`還有 ${n} 題沒寫，確定要評分嗎？`,body:h('p',null,'沒寫的題目會算錯，並放進錯題本。'),yes:'確定評分',no:'繼續作答'}).then(ok=>ok&&grade())};
 const again=()=>ask({title:'清除這些題目的作答，重新寫一次？',body:h('p',{cls:'sub'},'成績紀錄和錯題本會留著。'),yes:'清除作答'}).then(ok=>{if(!ok)return;const old={a:{...r.a},g:{...r.g}};for(const q of L){delete r.a[q.id];delete r.g[q.id]}keepA();studentView();scrollTo(0,0);toast('可以重新作答了',()=>{r.a=old.a;r.g=old.g;keepA();if(ST.tab==='practice')studentView()})});
 // 評分列：桌機在答案卡下方，小螢幕貼在底部。只有非選題時也能打開答案自己給分
 const foot=(w=todo().filter(filled).length)=>{const X=done(),T=todo(),only=T.length>0&&T.every(q=>q.type==='essay'),on=T.length>0&&(w||!X.length||only);
  return{text:on?only?`${T.length} 題非選寫在紙上`:`已作答 ${w} / ${T.length} 題`:`得分 ${total(X)}`,b:on?big?btn(`評分已作答的 ${w} 題`,askGrade,'pri',{disabled:!w}):only?btn('對照答案，自己給分',grade,'pri'):btn('整份評分',askGrade,w?'pri':''):btn('看成績',()=>{if(SH.modal)closeSheet();sum.scrollIntoView({block:'start'})})}};
 const paint=id=>{paintCards(id);const f=foot();for(const x of foots)x(f);if(!id)drawSum()};
 const drawSum=()=>{const X=done();if(!X.length)return sum.replaceChildren();
  const E=X.filter(wait),bad=X.filter(q=>!wait(q)&&!full(q,r.a[q.id])),us=rate(X.filter(q=>!wait(q)),q=>[score(q,r.a[q.id]),+q.points]),[s,f]=total(X).split(' / ');
  const nums=(X,cls,say)=>h('div',{cls:'nums'},X.map(q=>h('button',{type:'button','aria-label':`${say} ${label(q)}`,on:{click:()=>jump(q)}},h('span',{cls:'oc'+cls},q.no||'·'))));
  sum.replaceChildren(h('div',{cls:'col sum'},h('div',null,h('p',{cls:'sub'},'得分'),h('p',null,h('span',{cls:'score'},s),h('span',{cls:'of'},`/ ${f} 分`),h('span',{cls:'sub',style:'margin-left:12px'},`共 ${X.length} 題`))),
   E.length>0&&h('div',{cls:'note warn'},h('p',null,`還有 ${E.length} 題非選要自己給分：`),nums(E,' doubt','給分：')),
   bad.length?h('div',null,h('p',{cls:'sub b'},`錯題 ${bad.length} 題（已放進錯題本）`),nums(bad,' no','看錯題：')):!E.length&&h('p',null,'全部答對。'),
   us.length>0&&h('div',null,h('p',{cls:'sub b'},'各單元得分'),bars(us.map(x=>({...x,k:bad.filter(q=>q.units.includes(x.u)).length})),x=>`${num(x.s)} / ${num(x.f)}`)),
   h('div',{cls:'row'},bad.length>0&&btn('重練錯題',()=>startP(bad,bad.length,'錯題重練'),'pri'),btn('再寫一次',again))))};
 const verdict=q=>{const a=r.a[q.id],p=score(q,a),ok=full(q,a),L1=x=>x.map(n=>`(${n})`).join(''),b=(a||[]),no=q.type!=='essay'&&(!a||!a.some(x=>x));
  const more=ok||q.type==='essay'?'':q.type==='single'||no&&q.type==='multi'?`正解 ${L1(q.answer)}`:q.type==='multi'?[[q.answer.filter(n=>!b.includes(n)),'漏選'],[b.filter(n=>!q.answer.includes(n)),'選錯']].filter(x=>x[0].length).map(x=>x[1]+' '+L1(x[0])).join('，'):'';
  return h('div',{cls:'verdict'+(ok?'':' no')},h('b',null,q.type==='essay'?'自己評分':ok?'答對了':no?'未作答':p>0?'部分正確':'答錯了'),h('span',null,`${num(p)} / ${num(+q.points)} 分`),more&&h('span',null,more))};
 // 非選題自己給分，並更新那次的成績紀錄
 const self=(q,i)=>{const old=r.a[q.id],P=+q.points||0,e=rec().exams.find(x=>x.t===r.g[q.id]);r.a[q.id]=i;
  if(old==null)log(q,i);else{const x=rec().q[q.id];if(x){x.last=i>=P?1:0;x.ok=Math.max(x.ok,x.last)}}
  if(e){e.s+=i-(old||0);if(old==null)e.p=Math.max(0,(e.p||0)-1);for(const u of q.units){const z=(e.u??={})[u]??=[0,0];z[0]+=i-(old||0);if(old==null)z[1]+=P}e.w=(e.w||[]).filter(x=>x!==q.id);if(i<P)e.w.push(q.id)}saveRec();keepA()};
 let g0='';
 const one=q=>{const same=q.group&&q.group===g0;g0=q.group;const es=q.type==='essay';let on=r.ans,c=null;
  const box=h('article',{id:'r-'+q.id,cls:'read','aria-label':label(q)}),res=h('div'),pa=es?h('div',{cls:'ans'},h('span',{cls:'sub'},'參考答案 '),short(q)):null,sf=es?h('div',{cls:'row self'}):null,ps=h('div',{cls:'full q',hidden:true});
  // 選擇題、選填在原處作答和亮出答案；整份評分後在原處標出對錯
  const draw=()=>{const G1=!!r.g[q.id],n=card(q,{mode:es?'read':G1?'mark':on?'read':'do',grp:!same,src:many,reveal:on&&!G1,tap:true,a:r.a[q.id]??null,hl:'h4',onA:a=>{r.a[q.id]=a;keepA(q.id);paint(q.id)}});
   if(c)c.replaceWith(n);else box.append(n);c=n;res.replaceChildren(...(G1&&!wait(q)?[verdict(q),!full(q,r.a[q.id])&&causeRow(q)].filter(Boolean):[]));key.setAttribute('aria-pressed',String(on));if(on&&!ps.firstChild&&q.solution)ps.append(solution(q));ps.hidden=!on||!q.solution;
   if(es){pa.hidden=!on&&!G1;sf.replaceChildren(...(G1?[h('b',null,'自己給分'),...Array.from({length:Math.floor(+q.points||0)+1},(_,i)=>chip(i,r.a[q.id]===i,()=>{self(q,i);keepFocus(sf,draw);paint(q.id);drawSum()}))]:[h('span',{cls:'sub'},'先寫在紙上，評分後再對照答案給分。')]))}};
  const key=h('button',{type:'button',title:'看這一題的答案和詳解',on:{click:()=>{on=!on;draw()}}},ic('eye'),'答案詳解'),H=hints(q),T=tools(q,{split:true});if(H)H.b.className='';
  live[q.id]=draw;draw();box.append(res,H?.box||'',h('div',{cls:'peek'},key,H?.b,T.row),pa||'',sf||'',T.pn,ps);return box};
 // 考卷的抬頭、各大題的標題
 const whole=!r.unit.length&&!r.tag.length&&!nCond(),pts=X=>num(X.reduce((s,q)=>s+(+q.points||0),0)),GT=whole?groupTypes():null,title=shown.length===1?shown[0]:r.src.length>1&&whole?`${shown[0]} 等 ${shown.length} 份`:r.tag.length===1?r.tag[0]:r.unit.length===1?r.unit[0]:'符合條件的題目';
 const heads=new Map();if(map)for(const s of shown){const X=L.filter(q=>srcName(q)===s),put=(q,e)=>heads.set(q.id,[...(heads.get(q.id)||[]),e]);if(many)put(X[0],h('div',{cls:'sec src'},h('h3',null,s)));
  if(whole)sections(X,GT).forEach((x,i)=>{const A=x.qs,p=new Set(A.map(q=>+q.points)),a=A[0].no,z=A.at(-1).no;put(A[0],h('div',{cls:'sec'},h('h3',null,`${CN[i]||''}、${SEC[x.t]}（占 ${pts(A)} 分）`),h('p',null,A.length>1?`第 ${a} 題到第 ${z} 題`+(p.size===1?`，每題 ${num([...p][0])} 分`:''):`第 ${a} 題`)))})}
 const pj=(at=0)=>present(L.map(q=>q.id),at,shown.length>2?`${shown[0]} 等 ${shown.length} 份`:shown.join('＋')),here=()=>pj(Math.max(0,L.findIndex(q=>$('r-'+q.id)?.getBoundingClientRect().bottom>innerHeight*.3)));
 const rndPop=()=>SH.o?.id==='rnd'?closeSheet():openSheet({id:'rnd',by:'#t-rnd',kind:'pop',w:380,label:'隨機練習',draw:()=>({head:h('h2',null,'隨機練習'),body:[h('p',{cls:'sub'},`從這 ${nf(L.length)} 題隨機出題，一題一題作答。`),h('div',{cls:'rnd'},rndBtns(L,n=>startP(L,n)))]})});
 const keyPop=()=>openSheet({id:'key',by:'#t-key',kind:'side',label:'答案總表',draw:()=>({head:h('h2',null,`答案總表（${nf(L.length)} 題）`),body:h('div',{cls:'keys'+(many?' many':'')},L.map(q=>h('button',{type:'button',cls:q.type==='essay'?'wide':null,'aria-label':'回到'+label(q),on:{click:()=>jump(q)}},h('span',{cls:'oc t-'+q.type},q.no||'·'),h('span',null,many&&h('span',{cls:'sub',style:'display:block'},srcName(q)),short(q)))))})});
 const tool=(i,t,fn,at)=>btn([ic(i),t],fn,'',at);
 const tools_=h('div',{cls:'ptools',role:'group','aria-label':'整份試卷的工具'},tool('mix','隨機練習',rndPop,{id:'t-rnd','aria-haspopup':'dialog'}),tool('eye','顯示答案',()=>{r.ans=!r.ans;studentView()},{'aria-pressed':String(!!r.ans),title:'每一題都顯示答案和詳解'}),
  tool('level','顯示難度',drToggle,{'aria-pressed':String(drOn()),title:'顯示每題的難度（5 最難），有官方數據的也顯示全國答對率'}),tool('table','答案總表',keyPop,{id:'t-key','aria-haspopup':'dialog'}),typeof present==='function'&&tool('screen','投影上課',()=>pj()));tools_.children[2].classList.add('drb');tools_.children[4]?.classList.add('pjb');
 const paper=h('div',{cls:'paper'},h('header',{cls:'ph'},h('div',null,h('h2',{cls:whole?'pt':null},title),h('p',{cls:'sub'},map?`${L.length} 題，滿分 ${pts(L)} 分`:`共 ${L.length} 題，來自 ${shown.length} 份試卷`)),btn('清除篩選',reset,'quiet onlysm'),tools_,!whole&&h('div',{cls:'rnd',role:'group','aria-label':'隨機練習'},h('span',{cls:'b'},'隨機練習'),rndBtns(L,n=>startP(L,n)))),
  sum,V.map(q=>heads.has(q.id)?h('div',{cls:'lead1'},heads.get(q.id),one(q)):one(q)),V.length<L.length&&h('div',{cls:'read',style:'padding-block:18px'},btn(`再顯示 20 題（還有 ${nf(L.length-V.length)} 題）`,()=>{const y=scrollY,k=r.n;r.n+=20;studentView();focusOn('#r-'+CSS.escape(L[k].id));scrollTo(0,y)})));
 const sheetOf=f=>omr(L,{a:q=>r.a[q.id],g:q=>r.g[q.id],set:(q,a)=>{r.a[q.id]=a;keepA(q.id);live[q.id]?.();paint(q.id)},jump,pj:typeof present==='function'&&here},f);
 const line=()=>{const t=h('p',{cls:'sub',role:'status'}),b=h('div');foots.push(f=>{t.textContent=f.text;keepFocus(b,()=>b.replaceChildren(f.b))});return[t,b]};
 const side=h('aside',{cls:'side'},map?sheetOf(line()):h('section',{cls:'omr'},h('header',null,h('h2',null,'答案卡')),h('p',{cls:'sub'},'題目比較多，答案卡先收起來；作答一樣會記錄，也可以評分。'),h('div',{cls:'ofoot'},line())));
 const nb=h('div',{style:'display:contents'}),card_=map?h('button',{type:'button',cls:'btn ocb','aria-haspopup':'dialog','aria-expanded':'false',on:{click:()=>openCard(()=>sheetOf(),()=>[h('p',{cls:'sub sp',style:'align-self:center'},foot().text),foot().b])}},ic('card'),h('span')):h('p',{cls:'sub sp'});
 foots.push(f=>{const w=todo().filter(filled).length,T=todo().length;map?card_.lastChild.textContent=T&&(w||!done().length)?`答案卡 ${w} / ${T}`:'答案卡':card_.textContent=f.text;keepFocus(nb,()=>nb.replaceChildren(foot().b))});
 // 手機上拉開答案卡劃記時，面板下方的字也要跟著更新
 foots.push(()=>{if(SH.o?.id==='omr'){const f=foot(),e=SH.el.querySelector('.sh-f');if(e)keepFocus(e,()=>e.replaceChildren(h('p',{cls:'sub sp',style:'align-self:center'},f.text),f.b))}});
 paint();
 return h('div',{cls:'col'},facets,runCard(1),hid,h('div',{cls:'work two'},h('div',null,paper,h('div',{cls:'dock nar'},card_,nb)),side))}

/* ═══ 模擬考 ═══ */
function mockSetup(){const m=ST.m,qs=spool();if(!qs.length)return none();
 const papers=[...new Set(qs.map(srcName))];if(!Array.isArray(m.paper)){m.paper=[papers[0]];m.paper.auto=true}keep(m.paper,papers);keep(m.src,papers);if(m.auto)m.min=m.way==='paper'?Math.min(300,m.paper.reduce((s,x)=>s+(KINDS.indexOf(kindOf({exam:x}))%2?80:100),0)||100):100;
 const inP=q=>m.paper.includes(srcName(q)),base=qs.filter(q=>!m.src.length||m.src.includes(srcName(q)));
 const bl=blocks((m.way==='mix'?scope(base):base).filter(q=>!m.units.length||q.units.some(u=>m.units.includes(u)))),gr=bl.filter(b=>b[0].group),sg=bl.filter(b=>!b[0].group).flat();
 const av=k=>k==='group'?gr.length:sg.filter(q=>q.type===k).length;
 const pick=()=>{if(m.way==='paper')return qs.filter(inP);
  return[...['single','multi','fill','essay'].flatMap(k=>mix(sg.filter(q=>q.type===k)).slice(0,m.cnt[k])),...mix(gr.slice()).slice(0,m.cnt.group).flat()]};
 const total=()=>m.way==='paper'?qs.filter(inP).length:['single','multi','fill','essay','group'].reduce((s,k)=>s+Math.min(m.cnt[k],av(k)),0);
 const re=()=>studentView(),r=rec(),F=m.way==='paper'?[{id:'m-paper',name:'試卷',n:m.paper.length,text:facetText('試卷','份',m.paper),all:()=>{m.paper.length=0;re()},body:()=>paperBody('m-paper',srcG(qs),m.paper,re)}]
  :[{id:'m-src',name:'試卷',none:only108()&&'108 課綱試卷',n:m.src.length,text:facetText('試卷','份',m.src),all:()=>{m.src.length=0;re()},body:()=>paperBody('m-src',srcG(qs),m.src,re)},{id:'m-unit',name:'單元',n:m.units.length,text:facetText('單元','個',m.units),all:()=>{m.units.length=0;re()},body:()=>plainBody('單元',unitG(base),m.units,re)}];
 const start=()=>{hush();const L=pick();noDone();ST.m.run={title:m.way!=='paper'?'自動組卷':m.paper.length>2?`${m.paper[0]} 等 ${m.paper.length} 份`:m.paper.join('＋'),ids:L.map(q=>q.id),i:0,a:{},flag:{},t0:Date.now(),end:Date.now()+m.min*6e4,min:m.min,pace:m.pace!==false};store.set('mock',ST.m.run);studentView('#run-h');scrollTo(0,0)};
 const go=()=>{const old=store.get('mock');if(!old)return start();ask({title:`「${old.title}」還沒交卷`,body:h('p',null,'開始新的一份，原本的作答會被取代。'),yes:'放棄舊的，開始新的',no:'先不要',bad:true}).then(ok=>ok&&start())};
 const gob=btn('',go,'pri',{style:'width:min(100%,360px);min-height:50px'}),upd=()=>{const n=total();gob.disabled=!n;gob.textContent=n?`開始計時作答（${n} 題）`:m.way==='paper'&&!m.paper.length?'請先選試卷':'沒有題目'};upd();
 return h('div',{cls:'col'},top_('模擬考'),mockCard(),h('div',{cls:'panel2'},h('div',{cls:'col'},h('h2',null,'開始一份模擬考'),
   h('div',null,segs([['paper','整份試卷'],['mix','自動組卷']],m.way,k=>{m.way=k;re()},{label:'出題方式',solid:true,key:'way'})),
   facetBar(F,{idle:true}),
   m.way==='mix'&&[h('div',{cls:'grid'},[['single','單選','題'],['multi','多選','題'],['fill','選填','題'],['essay','非選','題'],['group','題組','組']].map(([k,t,u])=>field(`${t}（有 ${av(k)} ${u}）`,h('input',{type:'number',id:'m-'+k,min:0,max:99,inputmode:'numeric',value:m.cnt[k],on:{input:e=>{m.cnt[k]=Math.max(0,+e.target.value||0);upd()},change:e=>{m.cnt[k]=Math.max(0,+e.target.value||0);e.target.value=m.cnt[k];upd()}}})))),av('essay')?null:h('p',{cls:'sub'},'非選題都在題組裡。'),h('div',null,outBtn())],
   field('作答時間（分鐘）',h('input',{type:'number',id:'m-min',min:1,max:300,inputmode:'numeric',style:'max-width:180px',value:m.min,on:{change:e=>{m.auto=false;m.min=Math.max(1,+e.target.value||100)}}})),
   h('p',{cls:'sub'},'學測一份 100 分鐘，分科一份 80 分鐘；選幾份試卷，時間會自動加成，也可以自己改。多選依學測規則給部分分數，選填要全對才給分。'),
   h('div',null,swBtn('配速提醒',m.pace!==false,()=>{m.pace=m.pace===false;re()}),h('p',{cls:'sub'},'作答時提醒你進度有沒有落後、有沒有在同一題卡太久。')),
   h('div',null,gob)),
  h('div',{cls:'col'},h('h2',null,'過去的成績'),r.exams.length?h('div',null,r.exams.slice().reverse().slice(0,12).map(e=>h('div',{cls:'bar'},h('span',null,e.title,h('span',{cls:'sub',style:'display:block'},ago(e.t))),h('i',null,h('b',{style:`width:${100*e.s/(e.f||1)}%`})),h('span',null,`${num(e.s)} / ${num(e.f)}`)))):h('p',{cls:'sub'},'交卷後，成績會記在這台裝置。'))))}
const swBtn=(t,on,fn,at)=>h('button',{type:'button',cls:'sw',role:'switch','data-k':'sw:'+t,'aria-checked':String(!!on),on:{click:fn},...at},h('i'),t);
let tick;
function mockRun(){const R=ST.m.run,q=Q.get(R.ids[R.i]),save=()=>store.set('mock',R),N=R.ids.length;clearInterval(tick);
 if(R.on!==R.ids[R.i])spend(R,R.ids[R.i]);const pc=R.pace?h('p',{cls:'pc'}):null,PC=R.pace&&pace(R);
 // 非選題寫在紙上：停留超過 40 秒就當作寫過了
 const wrote=i=>{const z=Q.get(i);return z&&(z.type==='essay'?(R.sec?.[i]||0)>40:!blank(z,R.a[i]))},empty=()=>R.ids.map((id,k)=>[Q.get(id),k]).filter(([z])=>z&&z.type!=='essay'&&blank(z,R.a[z.id])),marked=()=>R.ids.map((id,k)=>[id,k]).filter(([id])=>R.flag[id]);
 const ck=h('span',{cls:'clock',role:'timer','aria-label':'剩餘時間'}),say=h('span',{cls:'vh',role:'status'}),upd=()=>{const s=Math.max(0,Math.round((R.end-Date.now())/1000));
  if(pc){const ex=PC.at(R.min*60-s),dn=R.ids.filter(wrote).length,lag=ex-dn,me=(R.sec?.[R.on]||0)+(Date.now()-R.t1)/1000,li=PC.one(R.i);pc.className='pc'+(lag>=3?' lag':'');pc.textContent=(lag>=3?`比建議進度慢 ${lag} 題，卡住的先標記跳過`:`建議寫完 ${ex} 題，已寫 ${dn} 題`)+`・本題 ${me/60|0}:${String(me%60|0).padStart(2,'0')}`+(me>li*1.8?'，已經太久':'')}
  ck.textContent=`${s/60|0}:${String(s%60).padStart(2,'0')}`;ck.classList.toggle('low',s<300);if(s===600||s===300||s===60)say.textContent=`剩 ${s/60} 分鐘`;
  if(!s&&ST.m.run===R){clearInterval(tick);document.querySelector('.askbox')?.shut();pull();if(!ST.m.run)return studentView();submitMock();toast('時間到，已自動交卷')}};
 tick=setInterval(upd,1000);setTimeout(upd);
 const to=k=>{if(SH.modal)closeSheet();R.i=k;save();studentView('#run-h');scrollTo(0,0)},mark=()=>{R.flag[q.id]=!R.flag[q.id];save();studentView()};
 const submit=()=>{if(SH.modal)closeSheet();const E=empty(),M=marked(),row=(t,X,cls)=>X.length>0&&h('div',null,h('p',null,t),h('div',{cls:'nums'},X.map(([z,k])=>h('button',{type:'button','aria-label':`到第 ${k+1} 題`,on:{click:()=>{document.querySelector('.askbox')?.shut();to(k)}}},h('span',{cls:'oc '+cls(z)},k+1)))));
  ask({title:E.length?`還有 ${E.length} 題空白，確定交卷？`:'確定交卷？',body:[row('空白的題目：',E,z=>'t-'+z.type),row('標記過的題目：',M,()=>'doubt'),!E.length&&h('p',{cls:'sub'},'每一題都寫了。交卷後就不能再改答案。')],yes:'確定交卷',no:'繼續作答'}).then(ok=>ok&&ST.m.run===R&&submitMock())};
 const live=()=>c?.replaceWith(c=make()),card_=()=>omr(R.ids.map(i=>Q.get(i)).filter(Boolean),{a:z=>R.a[z.id],no:z=>R.ids.indexOf(z.id)+1,flag:z=>R.flag[z.id],cur:z=>z===q,jump:z=>to(R.ids.indexOf(z.id)),set:(z,a)=>{R.a[z.id]=a;save();if(z===q)live();mine(z.id)}});
 const cnt=h('span'),mine=id=>{paintCards(id);cnt.textContent=`答案卡 ${R.ids.filter(wrote).length} / ${N}`};
 const make=()=>card(q,{mode:'do',a:R.a[q.id],hl:'h2',onA:a=>{R.a[q.id]=a;save();mine(q.id)}});let c=q&&make();
 const last=R.i>=N-1,prev=()=>R.i&&to(R.i-1),next=()=>last?submit():to(R.i+1);
 Object.assign(ST.keys,{ArrowLeft:prev,ArrowRight:()=>last||next(),m:()=>q&&mark()});if(q)for(const k of[...'1234567890-','Backspace'])ST.keys[k]=()=>c.key?.(k);
 const el=h('div',null,h('div',{cls:'runbar'},h('div',{cls:'row'},btn('暫時離開',()=>leaveRun()),ck,say,h('span',{cls:'sub cut hidesm'},R.title),h('span',{cls:'sp'}),btn('交卷',submit,last?'':'pri')),h('div',{cls:'row where'},h('h1',{id:'run-h'},`第 ${R.i+1} / ${N} 題`),pc)),
  h('div',{cls:'work two'},h('div',null,h('div',{cls:'paper sheetq'},q?c:h('p',null,'這題已從題庫移除。')),
   h('div',{cls:'dock mk'},btn([ic('left'),'上一題'],prev,'',{disabled:!R.i}),q&&btn([ic('flag'),R.flag[q.id]?'取消標記':'標記'],mark,'warn',{'data-k':'flag','aria-pressed':String(!!R.flag[q.id]),'aria-label':R.flag[q.id]?'取消標記':'標記，等等再看'}),
    h('button',{type:'button',cls:'btn ocb nar','aria-haspopup':'dialog','aria-expanded':'false',on:{click:()=>openCard(card_,()=>[h('span',{cls:'sp'}),btn('交卷',submit,'pri')],true)}},ic('card'),cnt),btn(last?'交卷':['下一題',ic('right')],next,'pri')),
   h('p',{cls:'sub keys-hint'},h('kbd',null,'←'),' ',h('kbd',null,'→'),' 上下題　',h('kbd',null,'1'),'–',h('kbd',null,'5'),' 選答案　',h('kbd',null,'M'),' 標記')),h('aside',{cls:'side'},card_())));mine();return el}
// 剛交的那一份成績：留到回到模擬考或開始下一份為止，半天內重新整理也還在
const keepDone=()=>store.set('done',ST.m.done),noDone=()=>{ST.m.done=null;store.set('done',null)};
const oldDone=()=>{const D=store.get('done');return D&&Array.isArray(D.ids)&&Date.now()-D.et<432e5&&rec().exams.some(e=>e.t===D.et)?{open:[],self:{},a:{},...D}:null};
function submitMock(){clearInterval(tick);const R=ST.m.run;if(!R)return;if(SH.o)shutSheet();spend(R,'');const L=R.ids.map(i=>Q.get(i)).filter(Boolean),r=rec();
 for(const q of L)if(q.type!=='essay')log(q,R.a[q.id],{sec:R.sec?.[q.id]||0});
 const e={t:Date.now(),title:R.title,s:0,f:L.reduce((s,q)=>s+(+q.points||0),0)};r.exams.push(e);if(r.exams.length>60)r.exams.shift();
 ST.m.done={...R,used:Math.min(R.min*60,Math.round((Date.now()-R.t0)/1000)),et:e.t,self:{},open:[]};ST.m.run=null;store.set('mock',null);ST.tab='mock';tally();keepDone();studentView('#run-h');scrollTo(0,0)}
function tally(){const D=ST.m.done,L=D.ids.map(i=>Q.get(i)).filter(Boolean);D.s=L.reduce((s,q)=>s+score(q,q.type==='essay'?D.self[q.id]:D.a[q.id]),0);D.f=L.reduce((s,q)=>s+(+q.points||0),0);const e=rec().exams.find(x=>x.t===D.et);if(e){Object.assign(e,result(L,q=>q.type==='essay'?D.self[q.id]:D.a[q.id]));saveRec()}}
const rate=(L,get)=>{const m={};for(const q of L)for(const u of q.units){const x=m[u]??=[0,0];const[s,f]=get(q);x[0]+=s;x[1]+=f}return Object.entries(m).map(([u,[s,f]])=>({u,s,f,r:f?s/f:0})).sort((a,b)=>a.r-b.r)};
const bars=(rs,txt)=>rs.map(x=>h('div',{cls:'bar'+(x.r<.6?' low':'')},h('span',null,x.u,x.k>0&&h('span',{cls:'sub',style:'display:inline-block;margin-left:6px;color:var(--no)'},`錯 ${x.k} 題`)),h('i',null,h('b',{style:`width:${x.r*100}%`})),h('span',null,txt(x))));
// 一次評分的結果：得分、錯題、各單元得分；還沒給分的非選題先不算進單元
function result(L,av){const o={s:0,f:0,w:[],u:{},p:0};for(const q of L){const P=+q.points||0,a=av(q);o.f+=P;if(q.type==='essay'&&a==null){o.p++;continue}const s=score(q,a);o.s+=s;if(!full(q,a))o.w.push(q.id);for(const u of q.units){const x=o.u[u]??=[0,0];x[0]+=s;x[1]+=P}}return o}
function addExam(e){const X=rec().exams;X.push(e);if(X.length>60)X.shift();saveRec()}
function mockDone(){const D=ST.m.done,L=D.ids.map(i=>Q.get(i)).filter(Boolean),av=q=>q.type==='essay'?D.self[q.id]:D.a[q.id];D.open??=[];
 const graded=L.filter(q=>q.type!=='essay'||D.self[q.id]!=null),us=rate(graded,q=>[score(q,av(q)),+q.points]),weak=us.filter(x=>x.r<.6).slice(0,3),wait=L.length-graded.length;
 return h('div',{cls:'col',style:'gap:28px'},h('div',{cls:'panel2'},h('div',{cls:'col'},h('div',{cls:'top'},h('h1',{id:'run-h'},D.title+'　成績')),h('p',null,h('span',{cls:'score'},num(D.s)),h('span',{cls:'of'},`/ ${num(D.f)} 分`)),h('p',{cls:'sub'},`作答時間 ${D.used/60|0} 分 ${D.used%60} 秒`),wait?h('p',{cls:'note warn'},`還有 ${wait} 題非選題要自己給分，請展開下方題目。`):null,
   weak.length?h('p',null,'先補強：',h('b',null,weak.map(x=>x.u).join('、'))):h('p',null,'各單元得分率都在六成以上。'),
   h('div',{cls:'row'},weak.length?btn('練習弱點單元',()=>{clearCond();Object.assign(ST.r,{src:[],unit:weak.map(x=>x.u),way:'list',n:20,fresh:null});ST.tab='practice';studentView();scrollTo(0,0)},'pri'):null,btn('回到模擬考',()=>{noDone();studentView();scrollTo(0,0)}))),
   h('div',{cls:'col'},h('div',null,h('h2',{style:'margin-bottom:8px'},'各單元得分率'),bars(us,x=>`${num(x.s)} / ${num(x.f)}`)),slow(D,L))),
  h('div',null,h('h2',{style:'margin-bottom:10px'},'逐題檢討'),L.map((q,k)=>{const a=av(q),u=q.type==='essay'&&D.self[q.id]==null,ok=!u&&full(q,a);
   const body=()=>h('div',null,!ok&&!u&&causeRow(q),card(q,{mode:'rev',a,extra:[q.type==='essay'&&h('div',{cls:'row',style:'margin-top:12px;font-family:var(--ui)'},h('b',null,'自己給分'),Array.from({length:+q.points+1},(_,i)=>chip(i,D.self[q.id]===i,()=>{const first=D.self[q.id]==null;D.self[q.id]=i;if(first)log(q,i);else{const x=rec().q[q.id];if(x){x.last=i>=+q.points?1:0;x.ok=Math.max(x.ok,x.last)}}tally();keepDone();const y=scrollY;studentView();scrollTo(0,y)})))]}),tools(q));
   // 展開的題目在重畫後保持展開，給分時才不會被收起來
   const d=h('details',{cls:'rev',open:D.open.includes(q.id),on:{toggle:()=>{const i=D.open.indexOf(q.id);if(d.open&&i<0)D.open.push(q.id);if(!d.open&&i>=0)D.open.splice(i,1);keepDone();if(d.open&&!d.lastChild.matches('div'))d.append(body())}}},
    h('summary',{'data-k':'rev:'+q.id},h('span',{cls:'oc '+(u?'':ok?'ok':'no')},k+1),h('span',{cls:'sp'},q.concepts||q.units.join('、')),h('span',{cls:'sub'},D.sec?.[q.id]>=1&&`${mmss(D.sec[q.id])}　`,u?'待給分':`${num(score(q,a))} / ${num(+q.points)}`)));if(D.open.includes(q.id))d.append(body());return d})))}
// 花最多時間卻沒全對的題目
function slow(D,L){const P=D.sec&&pace(D),S=L.map((q,i)=>[q,D.sec?.[q.id]||0,P?P.one(i):0]).filter(x=>x[1]>x[2]*1.5&&x[1]>90).sort((a,b)=>b[1]-a[1]).slice(0,5);return S.length?h('div',null,h('h2',{style:'margin-bottom:8px'},'花太多時間的題目'),S.map(([q,s,o])=>h('p',null,h('b',null,`第 ${D.ids.indexOf(q.id)+1} 題`),`　${mmss(s)}（建議 ${mmss(o)}以內）${full(q,q.type==='essay'?D.self[q.id]:D.a[q.id])?'':'，而且沒有全對'}`))):null}

/* ═══ 錯題本 ═══ */
function wrongView(){const r=rec(),P=pool(),X={bad:P.filter(q=>r.q[q.id]&&!r.q[q.id].last),luck:P.filter(q=>r.q[q.id]?.last&&r.q[q.id].g),fav:P.filter(q=>r.f[q.id]||r.m[q.id])},wm=ST.o.wm||'bad',W=X[wm];
 const top=[top_('錯題本'),segs([['bad','錯題'],['luck','猜對的'],['fav','收藏與筆記']].map(([k,t])=>[k,t,`${X[k].length} 題`]),wm,k=>{ST.o.wm=k;ST.o.wu='';ST.o.wc=null;ST.o.wn=0;studentView()},{label:'錯題本分類',wide:true,key:'wm'})];top[1].style.maxWidth='620px';
 if(!W.length)return h('div',{cls:'col'},top,h('div',{cls:'empty'},h('h2',null,{bad:'錯題本是空的',luck:'沒有猜對的題目',fav:'還沒有收藏或筆記'}[wm]),h('p',null,{bad:'沒有全對的題目會自動收進來，重練答對後就會移除。',luck:'作答時選「用猜的」而且答對，題目會放在這裡；下次不靠猜就答對，會自動移除。',fav:'看題目時按星星收藏，或寫下筆記，題目就會出現在這裡。'}[wm])));
 const us=ALLU.map(u=>[u,W.filter(q=>q.units.includes(u)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);if(!us.some(x=>x[0]===ST.o.wu))ST.o.wu='';
 const cs=CAUSE.map((t,i)=>[t,i,W.filter(q=>r.c[q.id]===i).length]).filter(x=>x[2]);if(!cs.some(x=>x[1]===ST.o.wc))ST.o.wc=null;
 const u=ST.o.wu,c=ST.o.wc,L=W.filter(q=>(!u||q.units.includes(u))&&(c==null||r.c[q.id]===c)),go=L=>startP(L,L.length,wm==='fav'?'收藏練習':'錯題重練'),n=ST.o.wn||40,re=()=>{const y=document.querySelector('.filt')?.scrollTop||0;ST.o.wn=0;studentView();const f=document.querySelector('.filt');if(f)f.scrollTop=y};
 const uf=()=>h('div',{cls:'seg wu',role:'group','aria-label':'單元'},chip('全部',!u,()=>{ST.o.wu='';re()},W.length),us.map(([x,n])=>chip(x,x===u,()=>{ST.o.wu=x;re()},n))),cf=()=>h('div',{cls:'seg wu',role:'group','aria-label':'錯誤原因'},chip('全部',c==null,()=>{ST.o.wc=null;re()}),cs.map(([t,i,n])=>chip(t,c===i,()=>{ST.o.wc=i;re()},n)));
 const F=[{id:'w-unit',name:'單元',n:u?1:0,text:u,all:()=>{ST.o.wu='';re()},body:uf},cs.length>0&&{id:'w-cause',name:'錯誤原因',n:c!=null?1:0,text:c!=null?CAUSE[c]:'',all:()=>{ST.o.wc=null;re()},body:cf}].filter(Boolean);
 const all_=L.length<W.length?`練這 ${L.length} 題`:'全部練習',pj=typeof present==='function'&&(()=>present(L.map(q=>q.id),0,wm==='fav'?'收藏的題目':'錯題'));
 return h('div',{cls:'col'},top,runCard(1),h('div',{cls:'work left'},h('aside',{cls:'filt'},cs.length>0&&h('div',null,h('p',{cls:'sub b'},'錯誤原因'),cf()),h('div',null,h('p',{cls:'sub b'},'單元'),uf())),
  h('div',{cls:'col'},h('div',{cls:'narrow'},facetBar(F)),h('div',{cls:'row'},h('h2',null,(u||c!=null?[u,c!=null&&CAUSE[c]].filter(Boolean).join('・')+'：':'')+`${L.length} 題`),h('span',{cls:'sp'}),L.length>0&&pj&&btn([ic('screen'),'投影上課'],pj,'pjb'),L.length>0&&btn(all_,()=>go(L),'pri')),h('p',{cls:'sub'},'點一題可以單獨重練。'),
  h('div',{cls:'list'},L.slice(0,n).map(q=>h('button',{type:'button',cls:'item','data-k':'w:'+q.id,on:{click:()=>go([q])}},h('span',{cls:'oc '+(wm==='bad'?'no':'t-'+q.type)},q.no||'·'),h('span',null,h('b',null,tagsOf(q).join('、')||q.concepts||'未填觀念'),h('span',{cls:'sub'},srcName(q),'・',TYPES[q.type],h('span',{cls:'dr'},'・難度 '+q.diff),r.c[q.id]!=null&&'・'+CAUSE[r.c[q.id]]),r.m[q.id]&&h('span',{cls:'nt'},r.m[q.id])),r.q[q.id]&&h('span',{cls:'sub'},`練過 ${r.q[q.id].n} 次`)))),
  L.length>n&&h('div',null,btn(`再顯示 40 題（還有 ${L.length-n} 題）`,()=>{const y=scrollY;ST.o.wn=n+40;studentView();$('main').querySelectorAll('.list>.item')[n]?.focus({preventScroll:true});scrollTo(0,y)})))))}
// 每次評分的紀錄：展開看錯題和單元
function examLog(X){return X.slice().reverse().map(e=>{const w=(e.w||[]).map(i=>Q.get(i)).filter(Boolean),us=Object.entries(e.u||{}).map(([u,[s,f]])=>({u,s,f,r:f?s/f:0,k:w.filter(q=>q.units.includes(u)).length})).sort((a,b)=>a.r-b.r);
 const d=h('details',{cls:'rev',on:{toggle:()=>{if(d.open&&!d.dataset.f){d.dataset.f=1;d.append(h('div',{cls:'col'},!e.w?h('p',{cls:'sub'},'這次沒有錯題明細。'):[e.p>0&&h('p',{cls:'sub'},`有 ${e.p} 題非選還沒給分。`),
   w.length?h('div',null,h('p',{cls:'sub b'},`錯題 ${w.length} 題`),h('div',{cls:'nums'},w.map(q=>h('button',{type:'button','aria-label':'重練 '+label(q),title:label(q),on:{click:()=>startP([q],1,'錯題重練')}},h('span',{cls:'oc no'},q.no||'·'))))):h('p',null,'沒有錯題。'),
   us.length>0&&h('div',null,h('p',{cls:'sub b'},'各單元得分'),bars(us,x=>`${num(x.s)} / ${num(x.f)}`)),w.length>0&&h('div',null,btn('重練這份的錯題',()=>startP(w,w.length,'錯題重練')))]))}}}},
  h('summary',null,h('span',{cls:'sp'},e.title,h('span',{cls:'sub',style:'display:block;font-weight:400'},ago(e.t)+(w.length?`・錯 ${w.length} 題`:''))),h('span',{style:'white-space:nowrap'},`${num(e.s)} / ${num(e.f)}`)));return d})}

/* ═══ 學習成果 ═══ */
const enc=o=>'QB1.'+btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)),c=>String.fromCharCode(c)).join('')),dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.trim().replace(/^QB1\./,'')),c=>c.charCodeAt(0))));
function progView(){const v=ST.o.pv||'sum',t=top_('學習成果',segs([['sum','成果'],['trend','進步曲線'],['plan','讀書計畫']],v,k=>{ST.o.pv=k;studentView();scrollTo(0,0)},{label:'學習成果',key:'pv'}));
 return h('div',{cls:'col'},t,runCard(1),
  v==='trend'?trendView(rec()):v==='plan'?planView(rec(),{onStart:({units,n,mock})=>{if(mock){ST.tab='mock';ST.m.way='paper';noDone();studentView();return scrollTo(0,0)}const L=scope(spool()).filter(q=>q.units.some(u=>units.includes(u))),R=rec(),F=L.filter(q=>!R.q[q.id]?.last);startP(F.length>=n?F:L,n,'讀書計畫：'+(units.length>2?units[0]+' 等':units.join('、')))}}):sumView())}
/* 考點統計：點考點後列出題目，可以練習或投影 */
function freqTab(){const k=ST.pick,L=k?k.ids.map(i=>Q.get(i)).filter(Boolean):[];
 return h('div',{cls:'col'},top_('考點統計'),runCard(1),k&&h('div',{id:'pk',cls:'box col',style:'scroll-margin-top:12px'},h('div',{cls:'row keep',style:'flex-wrap:nowrap'},h('h2',{style:'font-size:18px'},`${k.title}（${L.length} 題）`),h('span',{cls:'sp'}),btn('關閉',()=>{ST.pick=null;studentView()})),h('div',{cls:'row'},btn('練習這些題目',()=>startP(L,L.length,k.title,true),'pri'),typeof present==='function'&&btn([ic('screen'),'投影上課'],()=>present(L.map(q=>q.id),0,k.title),'pjb')),h('div',{cls:'list',style:'max-height:320px;overflow:auto'},L.map((q,i)=>h('button',{type:'button',cls:'item',on:{click:()=>startP([q],1,k.title)}},h('span',{cls:'oc t-'+q.type},q.no||'·'),h('span',null,h('b',null,tagsOf(q).join('、')||q.concepts),h('span',{cls:'sub'},srcName(q),h('span',{cls:'dr'},'・難度 '+q.diff))))))),
  freqView({onPick:x=>{ST.pick=x;studentView('#pk');$('pk')?.scrollIntoView({block:'start'})}}))}
function sumView(){const r=rec(),qs=pool(),got=qs.filter(q=>r.q[q.id]?.ok),done=qs.filter(q=>r.q[q.id]);if(!qs.length)return none();
 const us=rate(done,q=>[r.q[q.id].ok,r.q[q.id].n]),ta=h('textarea',{id:'bk-in',cls:'code',placeholder:'貼上備份碼','aria-label':'備份碼'}),out=h('textarea',{id:'bk-out',cls:'code',readonly:'',rows:2,'aria-label':'我的備份碼'});out.value=enc({...r,h:r.h.slice(-600)});
 // 各試卷：先列總數，展開才畫出每一題
 const D=doneBySrc(qs),papers=srcKinds(qs).filter(g=>g[1].length).map(([k,P])=>{const ids=new Set(P.map(x=>x[0])),X=qs.filter(q=>ids.has(srcName(q))),ok=X.filter(q=>r.q[q.id]?.ok).length;
  const fill=()=>{if(d.dataset.f)return;d.dataset.f=1;d.append(h('div',{cls:'papers'},P.map(([s])=>{const [a,b]=D.get(s);return h('div',null,h('p',{cls:'sub b'},s,h('span',{style:'font-weight:400'},`　答對過 ${a} / ${b}`)),h('div',{cls:'nums'},X.filter(q=>srcName(q)===s).map(q=>{const x=r.q[q.id],st=x?.ok?'答對過':x?'還沒答對':'還沒練';return h('button',{type:'button','aria-label':`${label(q)}，${st}`,title:label(q),on:{click:()=>startP([q],1,'單題練習')}},h('span',{cls:'oc t-'+q.type+(x?.ok?' on':x?' no':'')},q.no||'·'))})))})))},
   d=h('details',{cls:'rev',open:!!ST.o['sum'+k],on:{toggle:()=>{ST.o['sum'+k]=d.open;if(d.open)fill()}}},h('summary',null,h('span',{cls:'sp'},k),h('span',{cls:'sub'},`答對過 ${ok} / ${X.length} 題`)));if(d.open)fill();return d}); // 本來就展開的先畫好，做完一題回來時才捲得到原來的地方
 const restore=()=>{try{const o=dec(ta.value);if(!o||typeof o.q!=='object'||!Array.isArray(o.exams))throw 0;const z=JSON.parse(JSON.stringify(r)); // 先在副本上合併，中途出錯就整份不採用
   const newer=k=>{const x=o.q[k],y=r.q[k];return x&&(!y||(x.t||0)>(y.t||0))}; // 同一題兩邊都有時，以比較晚作答的那一邊為準，錯誤原因也跟著那一邊
   for(const k in o.q)if(newer(k)){const x=o.q[k];z.q[k]={n:+x.n||0,ok:+x.ok||0,last:x.last?1:0,t:+x.t||0,...(x.g?{g:1}:{})};if(x.last||o.c?.[k]!=null)delete z.c[k]}
   const hs=new Set(z.h.map(x=>x[0]+x[1]));if(Array.isArray(o.h))for(const x of o.h)if(Array.isArray(x)&&!hs.has(x[0]+x[1]))z.h.push([+x[0]||0,String(x[1]),+x[2]||0,+x[3]||0,+x[4]||0]);z.h.sort((a,b)=>a[0]-b[0]);
   for(const k in o.c||{})if(newer(k)||!r.q[k]?.last)z.c[k]??=+o.c[k]||0;for(const k in o.f||{})z.f[k]=1;for(const k in o.m||{})z.m[k]??=String(o.m[k]);for(const k in o.lv||{})z.lv[k]??={l:+o.lv[k].l||1,s:0,x:0,...(o.lv[k].d?{d:1}:{})};if(o.plan&&!z.plan)z.plan=o.plan;
   const have=new Set(z.exams.map(e=>e.t));for(const e of o.exams)if(!have.has(e.t))z.exams.push({t:+e.t||0,title:String(e.title),s:+e.s||0,f:+e.f||0,p:+e.p||0,...(Array.isArray(e.w)?{w:e.w.map(String),u:Object.fromEntries(Object.entries(e.u||{}).map(([k,v])=>[k,[+v?.[0]||0,+v?.[1]||0]]))}:{})});z.exams.sort((a,b)=>a.t-b.t);ST.rec=z;saveRec();studentView();toast('已還原紀錄')}catch{toast('備份碼不完整，請重新複製整段')}};
 const wipe=()=>ask({title:'清除這台裝置上的全部紀錄？',body:h('p',null,'錯題本、成績、收藏、筆記、闖關進度、讀書計畫，還有沒寫完的考卷、練習和模擬考，都會清掉。'),yes:'確定清除',bad:true}).then(ok=>{if(!ok)return;const old=ST.rec,R=ST.r,a=R.a,g=R.g,rd=store.get('read'),md=ST.m.done,run=store.get('run'),mk=store.get('mock');noDone();ST.rec={q:{},exams:[],h:[],c:{},f:{},m:{},lv:{}};saveRec();R.a={};R.g={};for(const k of['read','run','mock'])store.set(k,null);studentView();toast('已清除紀錄',()=>{ST.rec=old;saveRec();R.a=a;R.g=g;if(!a)R.v=0;store.set('read',rd);store.set('run',run);store.set('mock',mk);ST.m.done=md;keepDone();studentView()})});
 return h('div',{cls:'col',style:'gap:30px'},h('div',{cls:'panel2'},h('div',{cls:'col',style:'gap:26px'},h('div',null,h('h2',null,'答對過的題目'),h('p',{style:'margin-top:10px'},h('span',{cls:'big'},nf(got.length)),h('span',{cls:'of'},`/ ${nf(qs.length)} 題`))),
    h('div',null,h('h2',{style:'margin-bottom:8px'},'各單元答對率'),us.length?bars(us,x=>`${x.s} / ${x.f} 次`):h('p',{cls:'sub'},'練習之後，最弱的單元會排在最上面。'))),
   h('div',{cls:'col',style:'gap:26px'},causeStat(),r.exams.length>0&&h('div',{cls:'xl'},h('h2',{style:'margin-bottom:10px'},'評分紀錄'),examLog(r.exams.slice(ST.o.xl?0:-6)),r.exams.length>6&&!ST.o.xl&&btn(`看全部 ${r.exams.length} 次`,()=>{ST.o.xl=1;studentView();$('main').querySelectorAll('.xl>details>summary')[6]?.focus({preventScroll:true})},'quiet')))),
  h('div',null,h('h2',{style:'margin-bottom:4px'},'各試卷的進度'),h('p',{cls:'sub',style:'margin-bottom:10px'},'展開後：塗滿是答對過，紅色劃掉是練過但還沒答對，淡色是還沒練。點題號可以練那一題。'),papers),
  h('div',{cls:'panel2'},h('div',{cls:'col'},h('h2',null,'備份紀錄'),h('p',{cls:'sub'},'紀錄只存在這台裝置的瀏覽器，清除瀏覽資料就會消失。換裝置前複製備份碼，到新裝置貼上還原，會和那邊原有的紀錄合併。'),out,h('div',null,btn('複製備份碼',async()=>{try{await navigator.clipboard.writeText(out.value);toast('已複製備份碼')}catch{out.focus();out.select();toast('已選取備份碼，請手動複製')}}))),
   h('div',{cls:'col'},h('h2',null,'還原或清除'),ta,h('div',{cls:'row'},btn('還原',restore),h('span',{cls:'sp'}),btn('清除全部紀錄',wipe,'bad')))))}
