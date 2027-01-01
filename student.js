// 學生端：刷題目、錯題本、成果
const ST={tab:'practice',rec:null,p:{run:null},r:{src:null,unit:[],diffs:[],types:[],only:false,n:20,ans:false,way:'list'},o:{}};
const ST0=structuredClone({r:ST.r});
const STABS={practice:'刷題目',wrong:'錯題本',prog:'學習成果',freq:'考點統計'};
// q 每題紀錄、exams 評分紀錄、h 逐次作答、f 收藏、m 筆記、lv 闖關、k 卡在哪裡（c 錯因、plan 讀書計畫已不再使用，舊資料保留）
function rec(){if(!ST.rec){const r=ST.rec=store.get('rec')||{q:{},exams:[]};r.h??=[];for(const k of['c','f','m','lv','k'])r[k]??={}}return ST.rec}
function saveRec(){store.set('rec',ST.rec)}
function log(q,a,{sure=0,sec=0}={}){const r=rec(),x=r.q[q.id]??={n:0,ok:0,last:0},P=+q.points||0;x.n++;const f=full(q,a);if(f)x.ok++;x.last=f?1:0;x.t=Date.now();if(f&&sure===1)x.g=1;else delete x.g;if(f)delete r.c[q.id];
 r.h.push([Math.round(x.t/1000),q.id,P?Math.round(100*score(q,a)/P)/100:0,sure,Math.round(Math.min(sec,1800))]);if(r.h.length>3000)r.h.splice(0,r.h.length-3000);saveRec();return f}
const pool=()=>all().filter(q=>MODE==='student'||q.status==='live');
// 課綱：108 課綱從 111 年度的考試開始。右上的「108課綱」按鈕預設開啟，試卷、單元、題目都只看 111 年度以後；關掉的選擇會記在這個瀏覽器
// 110 學年度的模擬考考的是 111 學測，也是新課綱
const isNew=q=>+q.year>=(isMock(q)?110:111);
const both=()=>{if(Z!=='exam')return false;const L=pool();return L.some(isNew)&&!L.every(isNew)};
const only108=()=>(ST.cur??=store.get('all')?'all':'108')==='108'&&both();
const spool=()=>only108()?pool().filter(isNew):pool();
function setCur(v){if(ST.cur===v)return;ST.cur=v;store.set('all',v==='all'?1:null);
 for(const k in ST.o)if(KINDS.some(g=>k.endsWith('f'+g)))delete ST.o[k];
 if(ST.r.src?.length){keep(ST.r.src,spool().map(srcName));if(!ST.r.src.length)ST.r.src=null}
 studentView()}
const curTabs=(on,set)=>both()&&h('div',{cls:'ktabs cur',role:'group','aria-label':'課綱'},[['108','108課綱','111 年度起'],['all','全部','所有年度']].map(([k,t,d])=>h('button',{type:'button','aria-pressed':String((on?'108':'all')===k),on:{click:()=>set(k)}},t,h('small',null,d))));
const curBtn=()=>{if(!both())return null;const e=chip('108課綱',only108(),()=>setCur(only108()?'all':'108'));e.title='只出 111 年度以後的試題；取消就會列出所有年度';return e};
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const blocks=qs=>{const m=new Map();for(const q of qs){const k=q.group||q.id;m.has(k)?m.get(k).push(q):m.set(k,[q])}return[...m.values()]};
function studentView(){
 const m=$('main');if(!STABS[ST.tab]||ST.tab==='freq'&&Z!=='exam')ST.tab='practice';
 if(ST.p.run)return m.replaceChildren(practiceRun());
 const body={practice:practiceSetup,wrong:wrongView,prog:progView,freq:freqTab}[ST.tab]();
 m.replaceChildren(h('div',{cls:'col'},
  h('div',{cls:'tabs',style:Z==='exam'?null:'grid-template-columns:repeat(3,minmax(0,1fr))',role:'group','aria-label':'練習方式'},Object.entries(STABS).filter(([k])=>Z==='exam'||k!=='freq').map(([k,t])=>h('button',{type:'button','aria-pressed':String(ST.tab===k),on:{click:()=>{ST.tab=k;studentView()}}},t))),body))}
const tog=(arr,x)=>{const i=arr.indexOf(x);i<0?arr.push(x):arr.splice(i,1)};
// 可複選的下拉選單。groups：[[組名,[[值,題數],…]],…]；arr 空的代表全部。one 有值時只能選一份：{pick:選到時,on:只看108課綱,set:切換課綱}
function picker(id,name,unit,groups,arr,re,must,one,top,note){const v=arr.length,ch=()=>{arr.auto=false;re()};
 if(Z==='exam'&&groups[0]?.[2])return paperPick(id,name,unit,groups,arr,re,must,one);
 const tabs=kindTabs(id,groups,arr,re);
 const d=h('details',{cls:'pickr',id,open:!!ST.o[id],on:{toggle:()=>{ST.o[id]=d.open}}},h('summary',null,h('span',{cls:'cut'},!v?(must==='sel'?'選'+name:must?'請選'+name:'全部'+name):v===1?arr[0]:`${name}：已選 ${v} ${unit}`,note)),
  h('div',{cls:'panel',on:{scroll:e=>{ST.o[id+'y']=e.target.scrollTop}}},one&&curTabs(one.on,one.set),!groups[0]?.[2]&&h('div',{cls:'row'},chip('全部'+name,!v,()=>{arr.length=0;ch()}),h('span',{cls:'sub'},'可以複選'),h('span',{cls:'sp'}),h('button',{type:'button',cls:'done',on:{click:()=>{ST.o[id]=false;re()}}},'完成')),
   top,tabs,groups.filter(x=>!x[2]||x[0]===ST.o[id+'k']).map(([g,L,kind])=>{const f=kind?ST.o[id+'f'+g]??={y:[],r:[]}:null,V=f?L.filter(([x])=>fits(f,x)):L,own=()=>{if(arr.auto&&!V.some(([x])=>x===arr[0]))arr.length=0};
    return h('div',null,f&&L.length>1&&quick(f,g,L,re),kind?kindHead(g,V,arr,ch,V.length<L.length,own,one):g&&h('p',{cls:'sub b'},g),h('div',kind?{cls:'seg same',style:`--w:${boxW(L)}px`}:{cls:'seg'},V.map(([x,n])=>chip(x,arr.includes(x),()=>{if(one)return one.pick(x);own();tog(arr,x);ch()},n))))})));
 const y=ST.o[id+'y'];if(y&&ST.o[id])queueMicrotask(()=>{d.lastChild.scrollTop=y});
 return d}
// 大考的試卷選單：模擬考先選年份，再看「地區 × 範圍」的對照表；大考試題是「卷別 × 年份」。
// 名稱的寫法認不出來的試卷列在最下面的「其他」，不會漏掉
const REG=['公私立','北北基','全模'];
function mockName(x){const s=x.replace(/^\d{2,3}(?!\d)\s*/,''),m=/^(.+?)(?:(\d{1,2})-)?([1-6][ABab]?)$/.exec(s)||/^(.+?)(?:分科)?()([甲乙])$/.exec(s);return m&&{r:m[1],no:m[2]||'',c:m[3].toUpperCase()}}
store.set('rcnt',null);
function paperPick(id,name,unit,groups,arr,re,must,one){
 groups=[['大考試題',[...groups[0][1],...groups[1][1]],true],...groups.slice(2)]; // 學測試題與指考分科在選單裡合成一類
 const O=ST.o,v=arr.length,has=x=>arr.includes(x),every=X=>X.length>0&&X.every(has),N=new Map(groups.flatMap(g=>g[1])),all=[...N.keys()];
 const pick=x=>{if(one)return one.pick(x);if(arr.auto)arr.length=0;arr.auto=false;tog(arr,x);re()};
 const many=X=>{const on=every(X);if(arr.auto)arr.length=0;arr.auto=false;for(const x of X){const i=arr.indexOf(x);if(on)i>=0&&arr.splice(i,1);else if(i<0)arr.push(x)}re()};
 const cell=(t,x,sub)=>h('button',{type:'button',cls:'pc','aria-pressed':String(has(x)),'aria-label':`${x}，${N.get(x)} 題`,on:{click:()=>pick(x)}},t,sub&&h('small',null,sub));
 const head=(t,X,cls,say)=>one?h('span',{cls:'ph '+cls},t):h('button',{type:'button',cls:'ph '+cls,'aria-pressed':String(every(X)),'aria-label':say,on:{click:()=>many(X)}},t);
 const tabs=kindTabs(id,groups,arr,re),k=O[id+'k'],L=groups.find(g=>g[0]===k)[1],mock=KINDS.indexOf(k)>1;
 const others=X=>X.length>0&&h('div',null,h('p',{cls:'sub b'},'其他'),h('div',{cls:'seg same',style:`--w:${boxW(X.map(x=>[x,N.get(x)]))}px`},X.map(x=>chip(x,has(x),()=>pick(x),N.get(x)))));
 const body=()=>{
  if(!L.length)return[h('p',{cls:'sub b'},`${k}還沒有試卷，上傳後會自動出現在這裡。`)];
  if(!mock){const m=new Map(),rest=[];for(const [x] of L){const y=yearOf(x),n=x.replace(/^\d{2,3}(?!\d)\s*/,'');if(y==='未填'||!n){rest.push(x);continue}if(!m.has(n))m.set(n,[]);m.get(n).push([y,x])}
   return[h('div',{cls:'pyr'},[...m].map(([n,X])=>[head(/.補考$/.test(n)?[n.slice(0,-2),h('wbr'),'補考']:n,X.map(z=>z[1]),'rn',`${n}，全部 ${X.length} 個年度`),h('div',{cls:'pyc'},X.map(([y,x])=>cell(y,x)))])),others(rest)]}
  const yrs=[...new Set(L.map(([x])=>yearOf(x)))].sort((a,b)=>(+b||0)-(+a||0));
  if(!yrs.includes(O[id+'yr'])){const p=arr.find(x=>N.has(x)&&L.some(z=>z[0]===x));O[id+'yr']=p?yearOf(p):yrs[0]}
  const Y=O[id+'yr'],P=L.map(([x])=>({x,y:yearOf(x),...mockName(x)})),cols=[...new Set(P.filter(p=>p.c).map(p=>p.c))].sort(),cnt={};for(const p of P)if(p.r)cnt[p.r]=(cnt[p.r]||0)+1;
  const W=P.filter(p=>p.y===Y),rest=W.filter(p=>!p.r).map(p=>p.x),rows=new Map(),ser=new Map();
  for(const p of W)if(p.r){if(p.no){if(!ser.has(p.r))ser.set(p.r,[]);ser.get(p.r).push(p);continue}
   if(!rows.has(p.r))rows.set(p.r,{});const R=rows.get(p.r);if(R[p.c])rest.push(p.x);else R[p.c]=p.x}
  const rk=r=>(REG.indexOf(r)+1)||9,by=(a,b)=>rk(a)-rk(b)||cnt[b]-cnt[a]||a.localeCompare(b,'zh-Hant');
  const T=[one?h('span'):head('全選',W.map(p=>p.x),'cn',`${Y} 年全部 ${W.length} 份`),...cols.map(c=>{const X=W.filter(p=>p.c===c&&!p.no).map(p=>p.x);return X.length?head(c,X,'cn',`${Y} 年範圍 ${c}，共 ${X.length} 份`):h('span',{cls:'ph cn no'},c)})];
  for(const r of [...rows.keys()].sort(by)){const R=rows.get(r);T.push(head(r,Object.values(R),'rn',`${Y} 年${r}，全部 ${Object.keys(R).length} 份`),...cols.map(c=>R[c]?cell(c,R[c],N.get(R[c])<15&&N.get(R[c])+' 題'):h('span',{cls:'pn','aria-hidden':'true'},'·')))}
  for(const [r,X] of ser){const key=id+'s'+r,on=!!O[key],n=X.filter(p=>has(p.x)).length,cs=[...new Set(X.map(p=>p.c))];X.sort((a,b)=>+a.no-+b.no);
   T.push(head(r,X.map(p=>p.x),'rn',`${Y} 年${r}，全部 ${X.length} 份`),h('button',{type:'button',cls:'pc own','aria-expanded':String(on),on:{click:()=>{O[key]=!on;re()}}},`${cs.join('、')}　共 ${X.length} 回${n&&!one?`，已選 ${n}`:''}`,h('b',null,on?'收起':'展開')));
   if(on)T.push(h('div',{cls:'pse'},X.map(p=>cell(cs.length>1?p.no+' '+p.c:p.no,p.x))))}
  return[h('div',{cls:'pys',role:'group','aria-label':'年份'},yrs.map(y=>{const n=one?0:L.filter(([x])=>yearOf(x)===y&&has(x)).length;return h('button',{type:'button','aria-pressed':String(y===Y),on:{click:()=>{O[id+'yr']=y;re()}}},y,n>0&&h('small',null,'選 '+n))})),
   h('div',{cls:'pmx',style:`--n:${cols.length}`},T),others(rest),
   h('p',{cls:'sub'},(k===KINDS[2]?'範圍的數字是考到第幾冊，A、B 是數學 A、數學 B。':'')+(one?'':'點地區或範圍，可以整排一起選。'))]};
 const d=h('details',{cls:'pickr papers',id,open:!!O[id],on:{toggle:()=>{O[id]=d.open}}},h('summary',null,h('span',{cls:'cut'},!v?(must==='sel'?'選'+name:must?'請選'+name:'全部'+name):v===1?arr[0]:`${name}：已選 ${v} ${unit}`)),
  h('div',{cls:'panel'},one&&curTabs(one.on,one.set),
   tabs,...body().filter(Boolean),
   !one&&h('div',{cls:'pft'},h('span',null,v?`已選 ${v} 份，${arr.reduce((s,x)=>s+(N.get(x)||0),0)} 題`:'可以複選，換年份或類別時會保留'),v>0&&h('button',{type:'button',cls:'clr',on:{click:()=>{arr.length=0;re()}}},'清除'),h('button',{type:'button',cls:'done',on:{click:()=>{O[id]=false;re()}}},'完成'))));
 return d}
// 同一類試卷的方框一樣寬：依這一類最長的名稱決定，篩選時也不變
const boxW=L=>Math.max(...L.map(([x,n])=>[...x].reduce((a,c)=>a+(c>'\u2e7f'?14:8.6),0)+String(n).length*7.5),0)+32|0;
// 試卷的年份與考試範圍（只有學測模擬、分科模擬分範圍：1、2、3A…，取名稱最後的冊次）
const yearOf=s=>/^(\d{2,3})(?!\d)/.exec(s)?.[1]||'未填';
const rangeOf=s=>{const m=/([1-6])\s*([ABab]?)\s*冊?$/.exec(s.replace(/^\d{2,3}(?!\d)/,''));return m?m[1]+m[2].toUpperCase():'其他'};
const fits=(f,x)=>(!f.y.length||f.y.includes(yearOf(x)))&&(!f.r.length||f.r.includes(rangeOf(x)));
// 年份、範圍只用來縮小下面列出的試卷，不會自動選取；要選哪幾份由使用者自己按
function quick(f,g,L,re){
 const go=(k,x)=>{tog(f[k],x);if(!L.some(([s])=>fits(f,s))){tog(f[k],x);return toast('沒有符合這個年份和範圍的試卷')}
  re()};
 const line=(k,t,of,sort)=>{const o=[...new Set(L.map(([s])=>of(s)))].sort(sort);return o.length>0&&!(k==='r'&&o.every(x=>x==='其他'))&&h('div',{cls:'qk',role:'group','aria-label':t},h('span',{cls:'sub b'},t),h('div',{cls:'seg'},o.map(x=>chip(x,f[k].includes(x),()=>go(k,x)))))};
 return h('div',{cls:'qks'},line('y','年份',yearOf,(a,b)=>(+b||0)-(+a||0)),Z==='exam'&&KINDS.indexOf(g)>1&&line('r','範圍',rangeOf,(a,b)=>a.localeCompare(b)),Z==='exam'&&g===KINDS[2]&&L.length>0&&h('p',{cls:'sub'},'範圍的數字是考到第幾冊，A、B 是數學 A、數學 B。'))}
const srcG=qs=>srcKinds(qs).map(([k,L])=>[k,L,true]);
// 四大類切換：一次只看一類，其他類已選的試卷會保留
function kindTabs(id,groups,arr,re){if(!groups[0]?.[2])return null;const k=id+'k',on=g=>g[1].filter(([x])=>arr.includes(x)).length;
 if(!groups.some(g=>g[0]===ST.o[k]))ST.o[k]=(groups.find(on)||groups[0])[0];
 return h('div',{cls:'ktabs',style:groups.length===4?null:`grid-template-columns:repeat(${groups.length>4?3:groups.length},minmax(0,1fr))`,role:'group','aria-label':'試卷類別'},groups.map(g=>{const n=on(g);return h('button',{type:'button','aria-pressed':String(ST.o[k]===g[0]),on:{click:()=>{ST.o[k]=g[0];ST.o[id+'y']=0;re()}}},g[0],h('small',null,n?`已選 ${n}`:g[1].length?`${g[1].length} 份`:'還沒有'))}))}
// 類別標題：可以一次選整類
function kindHead(g,L,arr,re,part,own,one){const on=L.length>0&&L.every(([x])=>arr.includes(x));
 return h('div',{cls:'row kh'},h('span',{cls:'sub b'},L.length?part?`符合的試卷 ${L.length} 份`:`${g}共 ${L.length} 份`:`${g}還沒有試卷，上傳後會自動出現在這裡。`),h('span',{cls:'sp'}),!one&&L.length>0&&h('button',{type:'button',cls:'done','aria-pressed':String(on),'aria-label':part?null:(on?'取消整類':'選整類')+g,on:{click:()=>{own?.();for(const [x] of L){const i=arr.indexOf(x);if(on)arr.splice(i,1);else if(i<0)arr.push(x)}re()}}},part?(on?'全部取消':'全部選取'):on?'取消整類':'選整類'))}
const unitG=qs=>Object.entries(UNITS).map(([g,us])=>[g,us.map(u=>[u,qs.filter(q=>q.units.includes(u)).length]).filter(x=>x[1])]).filter(x=>x[1].length);
const keep=(arr,ok)=>{for(let i=arr.length-1;i>=0;i--)if(!ok.includes(arr[i]))arr.splice(i,1)};
const none=()=>h('div',{cls:'empty'},h('h2',null,`${ZONES[Z].n}目前沒有題目`),h('p',null,Z!=='exam'?'題目匯入後會出現在這裡。':MODE==='admin'?'請先新增題目，或重新上架已下架的題目。':'老師還沒有放題目上來。'));
/* 刷題目 */
function practiceSetup(){if(!spool().length)return none();const qs=spool();
 return h('div',{cls:'col'},h('div',{cls:'wayrow'},wayTabs(),curBtn()),ST.r.way==='lv'?lvSetup(qs):listView(qs))}
function startP(qs,n,t,keep){const B=keep?blocks(qs):mix(blocks(qs)),X=[];let c=0;for(const b of B)if(c+b.length<=n){X.push(b);c+=b.length}if(!X.length&&B.length)X.push(B[0]);const ids=X.flat().map(q=>q.id);ST.p.run={ids,i:0,a:{},done:{},title:t||'刷題目'};studentView();scrollTo(0,0)}
const ap=(e,...k)=>e.append(...k.filter(x=>x));
function practiceRun(){const R=ST.p.run,lv=R.mode==='lv',q=Q.get(R.ids[R.i]);
 const quit=()=>{ST.p.run=null;studentView();scrollTo(0,0)};
 if(R.i>=R.ids.length||R.end){const did=R.ids.filter(i=>R.done[i]),ok=did.filter(i=>R.done[i]==='ok').length,ids=R.ids.filter(i=>R.done[i]&&R.done[i]!=='ok');
  return h('div',{cls:'runner col'},h('h2',null,lv?R.title:'練習完成'),h('p',{cls:'big'},`${ok} / ${lv?did.length:R.ids.length}`),R.msg&&lv&&h('p',{cls:'note'},R.msg),h('p',null,ids.length?'沒全對的題目已放進錯題本。':ok?'做過的題目全部答對。':'這次沒有作答。'),h('div',{cls:'sheet'},(lv?did:R.ids).map((i,k)=>h('span',{cls:'bub '+(R.done[i]==='ok'?'ok':R.done[i]?'no':'')},k+1))),
   h('div',{cls:'row'},ids.length&&btn('重練沒全對的題目',()=>startP(ids.map(i=>Q.get(i)).filter(Boolean),99,'重練'),'pri'),btn(lv?'回到闖關':'返回',quit)))}
 if(!q){R.i++;return practiceRun()}
 const d=R.done[q.id],wrap=h('div',{cls:'runner'});
 if(R.on!==q.id){R.on=q.id;R.t1=Date.now()}
 const next=()=>{R.i++;R.msg='';studentView();scrollTo(0,0)};
 const finish=a=>{R.a[q.id]=a;const f=log(q,a,{sec:(Date.now()-R.t1)/1000});R.done[q.id]=f?'ok':'no';if(lv)lvStep(R,f);studentView();scrollTo(0,0)};
 const [s0]=lv?lvState(R.unit):[];
 ap(wrap,h('div',{cls:'runbar row'},h('b',null,lv?`${R.unit}　難度 ${s0.l}`:`第 ${R.i+1} / ${R.ids.length} 題`),h('span',{cls:'sp'}),btn('結束',()=>{if(Object.keys(R.done).length){R.end=1;studentView();scrollTo(0,0)}else quit()})));
 // re：答錯後再做一次（1 作答中、ok、no），不計分；so：已按「看詳解」；w：選的卡關原因
 const re=R.re?.[q.id],set=(k,v)=>{(R[k]??={})[q.id]=v},up=()=>{studentView();scrollTo(0,0)};
 if(d&&re===1){const go=btn('送出',()=>{const f=full(q,R.b[q.id]);set('re',f?'ok':'no');if(f)set('so',1);up()},'pri',{disabled:blank(q,R.b?.[q.id])});
  ap(wrap,h('p',{cls:'note',style:'margin-bottom:10px'},'再做一次，這次不計分。'),card(q,{mode:'do',a:R.b?.[q.id],onA:a=>{set('b',a);go.disabled=blank(q,a)}}),h('div',{cls:'acts'},go,btn('看詳解',()=>{set('re',0);set('so',1);up()})))}
 else if(d){const s=score(q,R.a[q.id]),ok=d==='ok',es=q.type==='essay',hold=!ok&&!es&&!R.so?.[q.id],a=re&&R.b?.[q.id]||R.a[q.id],nx=btn(R.i+1<R.ids.length?'下一題':'看結果',next,hold?'':'pri');
  ap(wrap,re?h('p',{cls:'note '+(re==='ok'?'':'bad'),style:'margin-bottom:10px;'+(re==='ok'?'background:var(--okb);color:var(--ok)':'')},h('b',null,re==='ok'?'這次答對了':'還是不對'),re==='ok'?'，題目會留在錯題本，過幾天再練一次。':'，換一個原因看看，或直接看詳解。'):h('p',{cls:'note '+(ok?'':'bad'),style:'margin-bottom:10px;'+(ok?'background:var(--okb);color:var(--ok)':'')},h('b',null,ok?'答對了':s>0?'部分正確':'答錯了'),`，得 ${num(s)} / ${num(+q.points)} 分`),
   lv&&R.msg&&h('p',{cls:'note',style:'margin-bottom:10px'},R.msg),
   card(q,{mode:hold?'hold':'rev',a}),
   !ok&&re!=='ok'&&stuck(q,{cur:R.w?.[q.id],pick:k=>set('w',k)}),
   h('div',{cls:'acts'},hold&&btn('再做一次',()=>{set('re',1);set('b',null);up()},'pri'),hold&&btn('看詳解',()=>{set('so',1);up()}),nx))}
 else if(R.peek===q.id)ap(wrap,card(q,{mode:'rev'}),h('div',{cls:'acts'},h('span',{cls:'b'},'對照詳解，你寫得如何？'),btn('全對',()=>finish(+q.points),'pri'),btn('部分正確',()=>finish(+q.points/2)),btn('不會',()=>finish(0))));
 else{const H=hints(q,R.hn?.[q.id],k=>(R.hn??={})[q.id]=k),es=q.type==='essay';
  const go=es?[btn('寫完了，看詳解',()=>{R.peek=q.id;studentView();scrollTo(0,0)},'pri')]:[btn('送出',()=>finish(R.a[q.id]),'pri',{disabled:blank(q,R.a[q.id])})];
  ap(wrap,card(q,{mode:'do',a:R.a[q.id],onA:a=>{R.a[q.id]=a;if(!es)go.forEach(b=>b.disabled=blank(q,a))}}),H?.box||'',h('div',{cls:'acts'},...go,H?.b,btn('跳過',()=>{if(lv){const z=lvNext(R.unit,R.ids);if(z)R.ids.push(z.id)}next()})))}
 return wrap}
// 題型、難度、只看還沒答對的：放在單元選單的最上面
const nCond=()=>{const r=ST.r;return r.types.length+r.diffs.length+(r.only?1:0)};
function clearCond(all=true){const r=ST.r;if(all)r.unit=[];r.diffs=[];r.types=[];r.only=false}
function condBox(re){const r=ST.r,line=(t,k,L)=>h('div',{cls:'cl'},h('span',{cls:'sub b'},t),h('div',{cls:'seg'},L.map(([v,x])=>{const e=chip(x,r[k].includes(v),()=>{tog(r[k],v);re()});if(/^\d$/.test(x))e.style.fontSize='17px';return e})));
 return h('div',{cls:'cond'},line('題型','types',Object.entries(TYPES)),line('難度','diffs',[1,2,3,4,5].map(x=>[x,x])),
  h('div',{cls:'cl'},h('span',{cls:'sub b'},'紀錄'),h('div',{cls:'seg'},chip('只看還沒答對的',r.only,()=>{r.only=!r.only;re()}),nCond()>0&&h('button',{type:'button',cls:'clr',on:{click:()=>{clearCond(false);re()}}},'清除條件'))))}
function listView(qs){const r=ST.r;
 const srcs=[...new Set(qs.map(srcName))];r.src??=[];keep(r.src,srcs);
 const inS=q=>!r.src.length||r.src.includes(srcName(q)),base=qs.filter(inS);
 keep(r.unit,ALLU.filter(u=>base.some(q=>q.units.includes(u))));
 const inU=q=>!r.unit.length||q.units.some(u=>r.unit.includes(u));
 const R=rec().q,hit=q=>inS(q)&&inU(q)&&(!r.diffs.length||r.diffs.includes(+q.diff))&&(!r.types.length||r.types.includes(q.type))&&(!r.only||!R[q.id]?.ok||r.fresh?.includes(q.id));
 const L=r.src.length||r.unit.length||nCond()?qs.filter(hit):[],V=L.slice(0,r.n),shown=[...new Set(L.map(srcName))],many=shown.length>1;
 // r.fresh：剛評分的題目，就算選了「只看還沒答對的」也先留著看結果
 const re=()=>{r.n=20;r.fresh=null;studentView()};
 // 試卷和單元都還沒選：先不列題目
 const idle=!r.src.length&&!r.unit.length&&!nCond();
 const jump=q=>{if(!$('r-'+q.id)){r.n=L.length;studentView()}$('r-'+q.id)?.scrollIntoView({block:'start'})};
 const short=q=>h('span',{cls:'q'},tex(ansText(q).replace(/\\frac/g,'\\dfrac')));
 // 作答後整份一起評分。a：答案；g：評分時間（也是成績紀錄的編號）；都留在這支裝置
 if(r.v!==2){const o=r.a?{a:r.a}:store.get('read')||{};r.a=o.a||{};r.g=o.v===2?o.g||{}:{};if(o.v!==2)for(const k in r.a)if(!Array.isArray(r.a[k]))delete r.a[k];r.v=2}
 const keepA=()=>store.set('read',{v:2,a:r.a,g:r.g}),filled=q=>q.type!=='essay'&&!blank(q,r.a[q.id]),dots={};
 const wait=q=>q.type==='essay'&&r.a[q.id]==null,done=()=>L.filter(q=>r.g[q.id]),todo=()=>L.filter(q=>!r.g[q.id]);
 const bar=h('div',{cls:'gbar',role:'status'}),sum=h('div',{id:'r-sum'});
 const total=X=>`${num(X.reduce((s,q)=>s+score(q,r.a[q.id]),0))} / ${num(X.reduce((s,q)=>s+(+q.points||0),0))}`;
 const grade=()=>{const X=todo().filter(q=>L.length<=100||filled(q)),t=Date.now(),N=[...new Set(X.map(srcName))];r.fresh=L.map(q=>q.id);for(const q of X){r.g[q.id]=t;if(q.type==='essay')delete r.a[q.id];else log(q,r.a[q.id])}
  addExam({t,title:(N.length>2?`${N[0]} 等 ${N.length} 份`:N.join('＋'))+(r.unit.length?`（${r.unit.length>1?r.unit.length+' 個單元':r.unit[0]}）`:''),...result(X,q=>r.a[q.id])});keepA();studentView();$('r-sum')?.scrollIntoView({block:'start'})};
 const again=()=>{const old={a:{...r.a},g:{...r.g}};for(const q of L){delete r.a[q.id];delete r.g[q.id]}keepA();studentView();scrollTo(0,0);toast('可以重新作答了',()=>{r.a=old.a;r.g=old.g;keepA();if(ST.tab==='practice')studentView()})};
 const paint=()=>{for(const id in dots){const q=Q.get(id);if(q)dots[id].className='bub t-'+q.type+(r.g[id]?wait(q)?' doubt':full(q,r.a[id])?' ok':' no':filled(q)?' on':'')}
  const X=done(),T=todo(),w=T.filter(filled).length,left=T.filter(q=>q.type!=='essay'&&!filled(q)).length,big=L.length>100;
  bar.hidden=!w&&!X.length;
  if(!bar.hidden)bar.replaceChildren(h('b',null,T.length&&(w||!X.length)?`已作答 ${w} / ${T.length} 題`:`得分 ${total(X)}`),h('span',{cls:'sp'}),
   T.length&&(w||!X.length)?big?btn(`評分已作答的 ${w} 題`,grade,'pri',{disabled:!w}):left?sure('整份評分',`${left} 題沒寫，確定？`,grade,'pri'):btn('整份評分',grade,'pri'):btn('看成績',()=>sum.scrollIntoView({block:'start'})));
  if(!X.length)return sum.replaceChildren();
  const E=X.filter(wait),bad=X.filter(q=>!wait(q)&&!full(q,r.a[q.id])),us=rate(X.filter(q=>!wait(q)),q=>[score(q,r.a[q.id]),+q.points]);
  sum.replaceChildren(h('div',{cls:'read rs'},h('p',null,h('b',{style:'font-size:20px'},`得分 ${total(X)}`),h('span',{cls:'sub'},`　共 ${X.length} 題`)),
   E.length>0&&h('div',{cls:'note warn row'},h('span',null,`還有 ${E.length} 題非選要自己給分：`),E.map(q=>h('button',{type:'button',cls:'ic',style:'min-width:36px;min-height:36px','aria-label':'到第 '+q.no+' 題給分',on:{click:()=>jump(q)}},h('span',{cls:'bub doubt'},q.no||'·')))),
   bad.length?h('div',null,h('p',{cls:'sub b'},`錯題 ${bad.length} 題（已放進錯題本）`),h('div',{cls:'sheet jump'},bad.map(q=>h('button',{type:'button','aria-label':'看第 '+q.no+' 題',on:{click:()=>jump(q)}},h('span',{cls:'bub no'},q.no||'·'))))):!E.length&&h('p',null,'全部答對。'),
   us.length>0&&h('div',null,h('p',{cls:'sub b'},'各單元得分'),bars(us.map(x=>({...x,k:bad.filter(q=>q.units.includes(x.u)).length})),x=>`${num(x.s)} / ${num(x.f)}`)),
   h('div',{cls:'row'},bad.length>0&&btn('重練錯題',()=>startP(bad,bad.length,'錯題重練'),'pri'),sure('再寫一次','清除作答，確定？',again))))};
 const verdict=q=>{const a=r.a[q.id],p=score(q,a),ok=full(q,a),L1=x=>x.map(n=>`(${n})`).join(''),b=(a||[]),no=q.type!=='essay'&&(!a||!a.some(x=>x));
  const more=ok||q.type==='essay'?'':q.type==='single'||no&&q.type==='multi'?`正解 ${L1(q.answer)}`:q.type==='multi'?[[q.answer.filter(n=>!b.includes(n)),'漏選'],[b.filter(n=>!q.answer.includes(n)),'選錯']].filter(x=>x[0].length).map(x=>x[1]+' '+L1(x[0])).join('，'):'';
  return h('p',{cls:'res '+(ok?'ok':'no')},h('b',null,q.type==='essay'?'自己評分':ok?'答對了':no?'未作答':p>0?'部分正確':'答錯了'),h('span',null,`${num(p)} / ${num(+q.points)} 分`),more&&h('span',null,more))};
 // 非選題自己給分，並更新那次的成績紀錄
 const self=(q,i)=>{const old=r.a[q.id],P=+q.points||0,e=rec().exams.find(x=>x.t===r.g[q.id]);r.a[q.id]=i;
  if(old==null)log(q,i);else{const x=rec().q[q.id];if(x){x.last=i>=P?1:0;x.ok=Math.max(x.ok,x.last)}}
  if(e){e.s+=i-(old||0);if(old==null)e.p=Math.max(0,(e.p||0)-1);for(const u of q.units){const z=(e.u??={})[u]??=[0,0];z[0]+=i-(old||0);if(old==null)z[1]+=P}e.w=(e.w||[]).filter(x=>x!==q.id);if(i<P)e.w.push(q.id)}saveRec();keepA()};
 let g='';
 const one=q=>{const same=q.group&&q.group===g;g=q.group;const es=q.type==='essay';let on=r.ans,c=null;
  const box=h('article',{id:'r-'+q.id,cls:'read t-'+q.type}),res=h('div',{cls:'vd'}),pa=es?h('div',{cls:'ans'},short(q)):null,sf=es?h('div',{cls:'row self'}):null,ps=h('div',{cls:'full q',hidden:true}),sx=h('div',{hidden:true}),sb=h('button',{type:'button','aria-expanded':'false',on:{click:()=>{const o=sx.hidden;if(o&&!sx.firstChild)sx.append(stuck(q));sx.hidden=!o;sb.setAttribute('aria-expanded',String(o))}}},'卡在哪裡');
  // 選擇題、選填在原處作答和亮出答案；整份評分後在原處標出對錯
  const draw=()=>{const G1=!!r.g[q.id],n=card(q,{mode:es?'read':G1?'mark':on?'read':'do',grp:!same,src:many,reveal:on&&!G1,tap:true,a:r.a[q.id]??null,onA:a=>{r.a[q.id]=a;keepA();paint()}});
   if(c)c.replaceWith(n);else box.append(n);c=n;sb.hidden=!G1||wait(q)||full(q,r.a[q.id]);if(sb.hidden)sx.hidden=true;res.replaceChildren(...(G1&&!wait(q)?[verdict(q)]:[]));key.setAttribute('aria-pressed',String(on));if(on&&!ps.firstChild&&q.solution)ps.append(solution(q));ps.hidden=!on||!q.solution;
   if(es){pa.hidden=!on&&!G1;sf.replaceChildren(...(G1?[h('b',null,'自己給分'),...Array.from({length:Math.floor(+q.points||0)+1},(_,i)=>chip(i,r.a[q.id]===i,()=>{self(q,i);draw();paint()}))]:[h('span',{cls:'sub'},'寫在紙上，整份評分後再對照答案給分。')]))}};
  const key=h('button',{type:'button',on:{click:()=>{on=!on;draw()}}},'答案'),H=hints(q);if(H){H.b.className='';H.b.style.cssText=''}
  draw();box.append(res,H?.box||'',h('div',{cls:'peek'},key,H?.b,sb),sx,pa||'',sf||'',ps);return box};
 const view=h('div',{cls:'runner col',style:'width:100%'},
  h('div',{cls:'picks'},picker('r-src','試卷','份',srcG(qs),r.src,re,idle&&'sel'),picker('r-unit','單元','個',unitG(base),r.unit,re,idle&&'sel',null,condBox(re),nCond()?`・${nCond()} 個條件`:'')),
  !idle&&h('div',{cls:'rtool'},chip('顯示答案',r.ans,()=>{r.ans=!r.ans;studentView()}),h('button',{type:'button',cls:'chip drb','aria-pressed':String(drOn()),title:'顯示每題的難度',on:{click:drToggle}},'顯示難度'),L.length>0&&typeof present==='function'&&h('button',{type:'button',cls:'chip pjb',on:{click:()=>present(L.map(q=>q.id),0,shown.length>2?`${shown[0]} 等 ${shown.length} 份`:shown.join('＋'))}},'投影作答')),
  idle&&h('p',{cls:'note'},'先選試卷或單元，題目就會列在這裡。'),
  !idle&&!L.length&&h('div',{cls:'note row'},h('span',null,'沒有符合的題目。'),h('span',{cls:'sp'}),btn('清除條件',()=>{if(r.unit.length||nCond())clearCond();else r.src=[];re()})),
  L.length>0&&(shown.length>4||L.length>100)&&h('p',{cls:'sub'},`共 ${L.length} 題，來自 ${shown.length} 份試卷`),
  shown.length<=4&&L.length<=100&&shown.map(s=>h('div',null,many&&h('p',{cls:'sub b'},s),h('div',{cls:'sheet jump'},L.filter(q=>srcName(q)===s).map(q=>h('button',{type:'button','aria-label':'跳到第 '+q.no+' 題',on:{click:()=>jump(q)}},dots[q.id]=h('span',{cls:'bub t-'+q.type},q.no||'·')))))),
  sum,h('div',null,V.map(one)),
  V.length<L.length&&btn(`再顯示 20 題（還有 ${L.length-V.length} 題）`,()=>{const y=scrollY;r.n+=20;studentView();scrollTo(0,y)}),
  bar,!idle&&h('details',{id:'r-key',cls:'key'},h('summary',null,`答案總表（${L.length} 題）`),h('div',{cls:'keys'},L.map(q=>h('button',{type:'button',cls:q.type==='essay'?'wide':null,'aria-label':'回到第 '+q.no+' 題',on:{click:()=>jump(q)}},h('span',{cls:'bub t-'+q.type},q.no||'·'),h('span',null,many&&h('span',{cls:'sub',style:'display:block'},srcName(q)),short(q)))))));paint();return view}
const rate=(L,get)=>{const m={};for(const q of L)for(const u of q.units){const x=m[u]??=[0,0];const[s,f]=get(q);x[0]+=s;x[1]+=f}return Object.entries(m).map(([u,[s,f]])=>({u,s,f,r:f?s/f:0})).sort((a,b)=>a.r-b.r)};
const bars=(rs,txt)=>rs.map(x=>h('div',{cls:'bar'+(x.r<.6?' low':'')},h('span',null,x.u,x.k>0&&h('span',{cls:'sub',style:'display:inline-block;margin-left:6px;color:var(--no)'},`錯 ${x.k} 題`)),h('i',null,h('b',{style:`width:${x.r*100}%`})),h('span',null,txt(x))));
// 一次評分的結果：得分、錯題、各單元得分；還沒給分的非選題先不算進單元
function result(L,av){const o={s:0,f:0,w:[],u:{},p:0};for(const q of L){const P=+q.points||0,a=av(q);o.f+=P;if(q.type==='essay'&&a==null){o.p++;continue}const s=score(q,a);o.s+=s;if(!full(q,a))o.w.push(q.id);for(const u of q.units){const x=o.u[u]??=[0,0];x[0]+=s;x[1]+=P}}return o}
function addExam(e){const X=rec().exams;X.push(e);if(X.length>60)X.shift();saveRec()}
/* 錯題本 */
function wrongView(){const r=rec(),P=pool(),X={bad:P.filter(q=>r.q[q.id]&&!r.q[q.id].last),fav:P.filter(q=>r.f[q.id]||r.m[q.id])},wm=ST.o.wm==='fav'?'fav':'bad',W=X[wm];
 const top=h('div',{cls:'utabs',role:'group','aria-label':'錯題本分類'},[['bad','錯題'],['fav','收藏與筆記']].map(([k,t])=>h('button',{type:'button','aria-pressed':String(wm===k),on:{click:()=>{ST.o.wm=k;ST.o.wu='';studentView()}}},t,h('small',null,`${X[k].length} 題`))));
 if(!W.length)return h('div',{cls:'col'},top,h('div',{cls:'empty'},h('h2',null,{bad:'錯題本是空的',fav:'還沒有收藏或筆記'}[wm]),h('p',null,{bad:'沒有全對的題目會自動收進來，重練答對後就會移除。',fav:'在題目右上角按「收藏」或「筆記」，題目就會出現在這裡。'}[wm])));
 const us=ALLU.map(u=>[u,W.filter(q=>q.units.includes(u)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);if(!us.some(x=>x[0]===ST.o.wu))ST.o.wu='';
 const u=ST.o.wu,L=W.filter(q=>!u||q.units.includes(u)),go=L=>startP(L,L.length,wm==='fav'?'收藏練習':'錯題重練');
 return h('div',{cls:'col'},top,h('div',{cls:'row'},h('h2',null,(u?u+'：':'')+`${L.length} 題`),h('span',{cls:'sp'}),L.length>0&&btn(L.length<W.length?'練這些題目':'全部練習',()=>go(L),'pri')),
  h('div',null,h('p',{cls:'sub b',style:'margin-bottom:4px'},'單元'),h('div',{cls:'seg'},chip('全部',!u,()=>{ST.o.wu='';studentView()},W.length),us.map(([x,n])=>chip(x,x===u,()=>{ST.o.wu=x;studentView()},n)))),
  h('div',{cls:'list'},L.map(q=>h('button',{type:'button',cls:'item',on:{click:()=>go([q])}},h('span',{cls:'bub '+(wm==='bad'?'no':'t-'+q.type),style:'display:grid'},q.no||'·'),h('span',null,h('b',null,tagsOf(q).join('、')||q.concepts||'未填觀念'),h('span',{cls:'sub'},srcName(q),h('span',{cls:'dr'},'・難度 '+q.diff)),r.m[q.id]&&h('span',{cls:'nt'},r.m[q.id])),r.q[q.id]&&h('span',{cls:'sub'},`練過 ${r.q[q.id].n} 次`)))))}
// 每次評分的紀錄：展開看錯題和單元
function examLog(X){return X.slice().reverse().map(e=>{const w=(e.w||[]).map(i=>Q.get(i)).filter(Boolean),us=Object.entries(e.u||{}).map(([u,[s,f]])=>({u,s,f,r:f?s/f:0,k:w.filter(q=>q.units.includes(u)).length})).sort((a,b)=>a.r-b.r);
 const d=h('details',{cls:'rev',on:{toggle:()=>{if(d.open&&!d.dataset.f){d.dataset.f=1;d.append(h('div',{cls:'col',style:'padding:2px 0 14px'},!e.w?h('p',{cls:'sub'},'這次沒有錯題明細。'):[e.p>0&&h('p',{cls:'sub'},`有 ${e.p} 題非選還沒給分。`),
   w.length?h('div',null,h('p',{cls:'sub b'},`錯題 ${w.length} 題`),h('div',{cls:'sheet jump'},w.map(q=>h('button',{type:'button','aria-label':'重練 '+label(q),title:label(q),on:{click:()=>startP([q],1,'錯題重練')}},h('span',{cls:'bub no'},q.no||'·'))))):h('p',null,'沒有錯題。'),
   us.length>0&&h('div',null,h('p',{cls:'sub b'},'各單元得分'),bars(us,x=>`${num(x.s)} / ${num(x.f)}`)),w.length>0&&h('div',null,btn('重練這份的錯題',()=>startP(w,w.length,'錯題重練')))]))}}}},
  h('summary',null,h('span',{cls:'sp'},e.title,h('span',{cls:'sub',style:'display:block;font-weight:400'},ago(e.t)+(w.length?`・錯 ${w.length} 題`:''))),h('span',{style:'white-space:nowrap'},`${num(e.s)} / ${num(e.f)}`)));return d})}
/* 成果 */
const enc=o=>'QB1.'+btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)),c=>String.fromCharCode(c)).join('')),dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.trim().replace(/^QB1\./,'')),c=>c.charCodeAt(0))));
function progView(){const v=ST.o.pv==='plan'?'sum':ST.o.pv||'sum',T=[['sum','答題成果'],['log','評分紀錄'],['trend','進步曲線'],['bk','備份紀錄']];
 return h('div',{cls:'col'},h('div',{cls:'utabs',role:'group','aria-label':'學習成果'},T.map(([k,t])=>h('button',{type:'button','aria-pressed':String(v===k),on:{click:()=>{ST.o.pv=k;studentView()}}},t))),
  v==='log'?logView():v==='trend'?trendView(rec()):v==='bk'?bkView():sumView())}
/* 考點統計：點考點後列出題目，可以練習或投影 */
function freqTab(){const k=ST.pick,L=k?k.ids.map(i=>Q.get(i)).filter(Boolean):[];
 return h('div',{cls:'col'},k&&h('div',{id:'pk',cls:'read rs'},h('div',{cls:'row'},h('h3',null,`${k.title}（${L.length} 題）`),h('span',{cls:'sp'}),btn('關閉',()=>{ST.pick=null;studentView()})),h('div',{cls:'row'},btn('練習這些題目',()=>startP(L,L.length,k.title,true),'pri'),typeof present==='function'&&btn('投影作答',()=>present(L.map(q=>q.id),0,k.title),'pjb')),h('div',{cls:'list',style:'max-height:300px;overflow:auto'},L.map((q,i)=>h('button',{type:'button',cls:'item',on:{click:()=>startP([q],1,k.title)}},h('span',{cls:'bub t-'+q.type,style:'display:grid'},q.no||'·'),h('span',null,h('b',null,tagsOf(q).join('、')||q.concepts),h('span',{cls:'sub'},srcName(q),h('span',{cls:'dr'},'・難度 '+q.diff))))))),
  freqView({onPick:x=>{ST.pick=x;studentView();$('pk')?.scrollIntoView({block:'start'})}}))}
/* 評分紀錄：每次整份評分的結果，與各單元答對率 */
function logView(){const r=rec(),us=rate(pool().filter(q=>r.q[q.id]),q=>[r.q[q.id].ok,r.q[q.id].n]);
 return h('div',{cls:'two'},h('div',null,h('h2',{style:'margin-bottom:8px'},'每次評分'),r.exams.length?examLog(r.exams):h('p',{cls:'sub'},'還沒有評分紀錄。寫完一份試卷按「整份評分」，成績就會留在這裡。')),
  h('div',null,h('h2',{style:'margin-bottom:8px'},'各單元答對率'),us.length?bars(us,x=>`${x.s} / ${x.f} 次`):h('p',{cls:'sub'},'練習之後，最弱的單元會排在最上面。'),whyView()))}
/* 答題成果的清單：大考試題展開就列出全部試卷；模擬考先選冊數，再列出那一冊的全部試卷。先收起，展開才產生內容 */
const RNG={1:'第 1 冊',2:'第 1～2 冊',3:'第 1～3 冊',4:'第 1～4 冊'};
const rngName=c=>c==='其他'?c:`${RNG[c[0]]||'範圍'}${/[AB]$/.test(c)?'　數學'+c.slice(-1):/[甲乙]$/.test(c)?'數學'+c:''}`;
function gotList(qs,r){const M=new Map();for(const q of qs){const s=srcName(q);let x=M.get(s);if(!x)M.set(s,x={s,L:[],ok:0,n:0});x.L.push(q);const z=r.q[q.id];if(z)x.n++;if(z?.ok)x.ok++}
 const fold=(key,t,note,P,build,cls)=>{const k='sf'+key,ok=P.reduce((a,x)=>a+x.ok,0),n=P.reduce((a,x)=>a+x.L.length,0);let made=0;
  const d=h('details',{cls:'fd '+cls,on:{toggle:()=>{ST.o[k]=d.open;fill()}}},h('summary',null,h('span',{cls:'sp'},t,note&&h('small',null,note)),h('span',{cls:'fn'+(ok?' has':'')},`${ok} / ${n}`))),
  fill=()=>{if(d.open&&!made){made=1;d.append(h('div',{cls:'fb'},build()))}};if(ST.o[k]){d.open=true;fill()}return d};
 // 寫過的試卷排在前面，其餘依年度
 const papers=P=>h('div',{cls:'gps'},[...P.filter(x=>x.n),...P.filter(x=>!x.n)].map(x=>h('div',null,h('p',{cls:'gpn'},h('span',{cls:'sp'},x.s),h('span',{cls:'fn'+(x.ok?' has':'')},`${x.ok} / ${x.L.length}`)),h('div',{cls:'sheet'},x.L.map(q=>{const z=r.q[q.id];return h('span',{cls:'bub t-'+q.type+(z?.ok?' on':z?' no':''),title:label(q)},q.no||'·')})))));
 let K=srcKinds(qs);if(Z==='exam')K=[['大考試題',[...K[0][1],...K[1][1]]],...K.slice(2)];
 const out=K.filter(g=>g[1].length).map(([k,L],i)=>{const P=L.map(([s])=>M.get(s)),mock=Z==='exam'&&i>0;
  return fold('k'+k,k,`${P.length} 份`,P,()=>{if(!mock)return papers(P);
   const m=new Map();for(const x of P){const c=mockName(x.s)?.c||'其他';m.has(c)?m.get(c).push(x):m.set(c,[x])}
   return[...m].sort((a,b)=>(a[0]==='其他')-(b[0]==='其他')||a[0].localeCompare(b[0])).map(([c,X])=>fold('g'+k+c,rngName(c),`${X.length} 份`,X,()=>papers(X),'f2'))},'f1')});
 return h('div',{cls:'fds'},out,h('p',{cls:'sub',style:'margin-top:8px'},'數字是答對過的題數。題號實色是答對過，紅色是練過還沒答對，淡色是還沒練。'))}
function sumView(){const r=rec(),qs=spool(),got=qs.filter(q=>r.q[q.id]?.ok);if(!qs.length)return none();
 return h('div',null,h('div',{cls:'row',style:'justify-content:space-between'},h('h2',null,'答對過的題目'),curBtn()),h('p',{cls:'got'},got.length,h('small',null,` / ${qs.length} 題`)),
   gotList(qs,r))}
/* 備份紀錄：換裝置時用 */
function bkView(){const r=rec();
 const ta=h('textarea',{id:'bk-in',placeholder:'貼上備份碼','aria-label':'備份碼'}),out=h('textarea',{id:'bk-out',readonly:'',rows:2,'aria-label':'我的備份碼'});out.value=enc({...r,h:r.h.slice(-600)});
 return h('div',{id:'bk',cls:'col',style:'gap:26px'},h('div',{cls:'col'},h('h2',null,'備份'),h('p',{cls:'sub'},'紀錄只存在這台裝置。換裝置前，先複製備份碼。'),out,btn('複製備份碼',async()=>{try{await navigator.clipboard.writeText(out.value);toast('已複製備份碼')}catch{out.focus();out.select();toast('請長按選取後複製')}},'',{style:'justify-self:start'})),
  h('div',{cls:'col'},h('h2',null,'還原'),h('p',{cls:'sub'},'在新裝置貼上備份碼，再按還原。原有的紀錄會保留並合併。'),ta,
    h('div',{cls:'row'},btn('還原',()=>{try{const o=dec(ta.value);if(!o||typeof o.q!=='object'||!Array.isArray(o.exams))throw 0;for(const k in o.q){const x=o.q[k],y=r.q[k];if(!y||(x.t||0)>(y.t||0))r.q[k]={n:+x.n||0,ok:+x.ok||0,last:x.last?1:0,t:+x.t||0,...(x.g?{g:1}:{})}}
      const hs=new Set(r.h.map(x=>x[0]+x[1]));if(Array.isArray(o.h))for(const x of o.h)if(Array.isArray(x)&&!hs.has(x[0]+x[1]))r.h.push([+x[0]||0,String(x[1]),+x[2]||0,+x[3]||0,+x[4]||0]);r.h.sort((a,b)=>a[0]-b[0]);
      for(const k in o.c||{})r.c[k]??=+o.c[k]||0;for(const k in o.f||{})r.f[k]=1;for(const k in o.k||{})if(WHY[o.k[k]])r.k[k]??=o.k[k];for(const k in o.m||{})r.m[k]??=String(o.m[k]);for(const k in o.lv||{})r.lv[k]??={l:+o.lv[k].l||1,s:0,x:0,...(o.lv[k].d?{d:1}:{})};if(o.plan&&!r.plan)r.plan=o.plan;
      const have=new Set(r.exams.map(e=>e.t));for(const e of o.exams)if(!have.has(e.t))r.exams.push({t:+e.t||0,title:String(e.title),s:+e.s||0,f:+e.f||0,p:+e.p||0,...(Array.isArray(e.w)?{w:e.w.map(String),u:Object.fromEntries(Object.entries(e.u||{}).map(([k,v])=>[k,[+v?.[0]||0,+v?.[1]||0]]))}:{})});r.exams.sort((a,b)=>a.t-b.t);saveRec();studentView();toast('已還原紀錄')}catch{toast('備份碼不完整，請重新複製整段')}}),
     h('span',{cls:'sp'}),sure('清除全部紀錄','確定清除？',()=>{const old=ST.rec;ST.rec={q:{},exams:[],h:[],c:{},f:{},m:{},lv:{},k:{}};saveRec();studentView();toast('已清除紀錄',()=>{ST.rec=old;saveRec();studentView()})},'bad'))))}
