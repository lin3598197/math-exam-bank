// 統計模組：trendView(rec)、freqView({onPick})
// 需要 core.js（h、chip、btn、Q、kindOf、toast）與 tags.js（CHAPS、TAGC）；metaOf 由 core.js 提供
(()=>{
document.head.append(h('style',null,`
.pl-root{display:grid;gap:18px;align-content:start;grid-template-columns:minmax(0,1fr)}
.pl-root button.chip,.pl-root button.btn{min-height:40px}
.pl-root h3{margin-bottom:6px}
.pl-ctl{display:flex;flex-wrap:wrap;gap:6px}
.pl-box{background:var(--card,#fff);border:1px solid var(--line);border-radius:12px;padding:12px}
.pl-empty{background:var(--soft);border-radius:10px;padding:22px 16px;color:var(--sub)}
.pl-empty b{display:block;color:var(--ink);margin-bottom:2px}
.pl-scroll{overflow-x:auto;overflow-y:hidden}
.pl-scroll svg{cursor:pointer;display:block}
.pl-top{display:flex;gap:10px;align-items:center;justify-content:space-between}
.pl-top select{flex:0 1 230px;min-width:0;width:auto;min-height:40px;padding:6px 10px;font-size:16px}
.pl-rg{display:flex;flex:none;background:var(--blue2);border-radius:9px;padding:3px}
.pl-rg button{border:0;background:none;border-radius:7px;min-height:34px;padding:2px 11px}
.pl-rg button[aria-pressed=true]{background:var(--card,#fff);color:var(--blue);font-weight:700}
.pl-read{display:flex;align-items:baseline;gap:10px;font-variant-numeric:tabular-nums}.pl-read b{font-size:20px}
.pl-li{display:grid;grid-template-columns:minmax(0,1fr) auto 3em;gap:14px;align-items:baseline;padding:8px 0;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}.pl-li b{text-align:right}
.pl-up{color:var(--ok)}.pl-down{color:var(--no)}

.pl-fields{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}
.pl-prog{display:block;width:100%;height:10px}
.pl-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto}.pl-acts>.btn{flex:1}
.pl-root details>summary{list-style:none}
.pl-bars{display:grid;gap:4px}
.pl-bar{display:grid;grid-template-columns:minmax(0,10.5em) minmax(0,1fr) 4.2em;gap:8px;align-items:center;width:100%;min-height:40px;border:1.5px solid transparent;border-radius:10px;background:none;text-align:left;padding:2px 6px;font-size:15px;line-height:1.3}
.pl-bar:hover{background:var(--soft)}.pl-bar[aria-pressed=true]{border-color:var(--blue);background:var(--blue2)}
.pl-bar svg{display:block;width:100%;height:12px}
.pl-bar>span:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:700}
.pl-table{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--card,#fff);max-width:100%}
.pl-table table{border-collapse:separate;border-spacing:0;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
.pl-table th,.pl-table td{border-bottom:1px solid var(--line);border-right:1px solid var(--line);padding:3px 6px;text-align:center;min-width:56px;line-height:1.25}
.pl-table thead th{background:var(--soft);min-height:40px;padding-block:8px}
.pl-table tr>:first-child{position:sticky;left:0;z-index:1;background:var(--card,#fff);text-align:left;width:9.5em;min-width:9.5em;max-width:9.5em}
.pl-table thead tr>:first-child{background:var(--soft)}
.pl-table th button{border:0;background:none;width:100%;min-height:40px;text-align:left;padding:0;font-weight:700;color:var(--blue)}
.pl-table td small{display:block;font-size:13px;color:var(--sub)}
.pl-tag{border-top:1px solid var(--line);padding:8px 0;display:grid;gap:6px}
`));

const DAY=864e5,WEEK=7;
const day0=d=>{const x=new Date(d);return new Date(x.getFullYear(),x.getMonth(),x.getDate())};
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const monday=d=>addDays(day0(d),-((new Date(d).getDay()+6)%7));
const diffDays=(a,b)=>Math.round((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/DAY);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const md=d=>`${d.getMonth()+1}/${d.getDate()}`;
const pc=x=>Math.round(x*100)+'%';
const f1=x=>String(Math.round(x*10)/10);
const unitsOf=id=>Q.get(id)?.units||[];
const meta=q=>(typeof metaOf==='function'&&metaOf(q))||{};
const empty=(t,d)=>h('div',{cls:'pl-empty'},h('b',null,t),d);
const NS='http://www.w3.org/2000/svg';
function s(tag,at,...kids){const e=document.createElementNS(NS,tag);for(const k in at||{})if(at[k]!=null)e.setAttribute(k,at[k]);e.append(...kids);return e}

/* ---------- 作答紀錄整理 ---------- */
// 回傳 [{t毫秒,units,r得分率,n題數,all,ex舊模考}]。有逐題紀錄的模擬考只算 h，避免重複
const NEAR=15000;
function events(rec){const out=[],H=(rec?.h||[]).filter(x=>Array.isArray(x)&&+x[0]>0),ts=H.map(x=>x[0]*1000).sort((a,b)=>a-b);
 for(const [t,id,r] of H)out.push({t:t*1000,id,units:unitsOf(id),r:Math.max(0,Math.min(1,+r||0)),n:1,all:true});
 const near=t=>{let a=0,b=ts.length;while(a<b){const m=a+b>>1;ts[m]<t-NEAR?a=m+1:b=m}return a<ts.length&&ts[a]<=t+NEAR};
 for(const e of rec?.exams||[]){if(!e||!(+e.t>0)||near(+e.t))continue;
  // 舊紀錄只有配分，題數以每題約 5 分換算
  const cnt=f=>Math.max(1,Math.round(f/5));
  if(+e.f>0&&e.u&&Object.keys(e.u).length){
   const graded=Object.values(e.u).reduce((a,v)=>a+(+v[1]||0),0);
   if(graded>0)out.push({t:+e.t,units:[],r:Math.max(0,Math.min(1,(+e.s||0)/Math.max(1,+e.f))),n:cnt(+e.f),all:true,ex:true});
   for(const [u,v] of Object.entries(e.u))if(+v[1]>0)out.push({t:+e.t,units:[u],r:Math.max(0,Math.min(1,v[0]/v[1])),n:cnt(+v[1]),all:false,ex:true})}
  else if(+e.f>0)out.push({t:+e.t,units:[],r:Math.max(0,Math.min(1,(+e.s||0)/e.f)),n:cnt(+e.f),all:true,ex:true})}
 return out.sort((a,b)=>a.t-b.t)}
const sum=L=>{let n=0,x=0;for(const e of L){n+=e.n;x+=e.r*e.n}return{n,r:n?x/n:null}};
const pick=(E,u)=>u?E.filter(e=>e.units.includes(u)):E.filter(e=>e.all);
function weekly(E,first,count){const W=Array.from({length:count},(_,i)=>({from:addDays(first,i*WEEK),L:[]}));
 for(const e of E){const i=Math.floor(diffDays(first,new Date(e.t))/WEEK);if(i>=0&&i<count)W[i].L.push(e)}
 return W.map(w=>({from:w.from,...sum(w.L)}))}
// 兩段時間比較：[now-2L,now-L) 與 [now-L,now]
function changes(E,len,now){const end=addDays(day0(now),1),mid=addDays(end,-len),start=addDays(mid,-len);
 const units=[...new Set(E.flatMap(e=>e.units))];
 return units.map(u=>{const L=pick(E,u),a=sum(L.filter(e=>e.t>=+start&&e.t<+mid)),b=sum(L.filter(e=>e.t>=+mid&&e.t<+end));return{u,a,b,d:b.r-a.r}}).filter(x=>x.a.n>=3&&x.b.n>=3)}

/* ---------- 1. 進步曲線 ---------- */
// 每週得分率的折線；點圖選一週，上方那一行顯示數字
function chart(W,width,onSel,sel){const L=42,R=14,T=12,PH=150,H=T+PH+26,w=Math.max(width,L+R+W.length*18),step=(w-L-R)/W.length,x=i=>L+step*(i+.5),y=r=>T+PH*(1-r);
 const g=s('svg',{width:w,height:H,viewBox:`0 0 ${w} ${H}`,role:'img','aria-label':'每週得分率：'+W.filter(v=>v.n).map(v=>`${md(v.from)} ${pc(v.r)}`).join('、')});
 const text=(tx,ty,t,a)=>s('text',{x:tx,y:ty,'text-anchor':a||'middle','font-size':12,fill:'#6b6353'},t);
 for(const v of [0,.5,1])g.append(s('line',{x1:L,x2:w-R,y1:y(v),y2:y(v),stroke:'#e2d8c0'}),text(L-6,y(v)+4,v*100+'%','end'));
 if(sel!=null)g.append(s('line',{x1:x(sel),x2:x(sel),y1:T,y2:T+PH,stroke:'#2f5d50','stroke-opacity':.35,'stroke-dasharray':'3 4'}));
 const every=Math.max(1,Math.ceil(44/step));W.forEach((v,i)=>{if((W.length-1-i)%every===0)g.append(text(x(i),H-6,md(v.from)))});
 let prev=null;W.forEach((v,i)=>{if(!v.n)return;if(prev!=null)g.append(s('line',{x1:x(prev),y1:y(W[prev].r),x2:x(i),y2:y(v.r),stroke:'#2f5d50','stroke-width':2.5,'stroke-linecap':'round'}));prev=i});
 W.forEach((v,i)=>{if(v.n)g.append(s('circle',{cx:x(i),cy:y(v.r),r:i===sel?6:4,fill:'#2f5d50',stroke:'#fbf6ea','stroke-width':2}))});
 g.addEventListener('click',ev=>{const i=Math.floor((ev.clientX-g.getBoundingClientRect().left-L)/step);if(i>=0&&i<W.length)onSel(i)});
 return g}

window.trendView=function(rec){const root=h('div',{cls:'pl-root'}),st=ST.o.tr??={u:'',range:'4'};let ro;
 const E=events(rec);
 const draw=()=>{ro?.disconnect();const now=new Date();
  if(!E.length){const old=Object.keys(rec?.q||{}).length;
   return root.replaceChildren(empty(old?'還沒有附時間的作答紀錄':'還沒有作答紀錄',old?'從下一次作答開始會自動記錄。':'做幾題或寫一份試卷，這裡就會出現每週的得分率。'))}
  const units=ALLU.filter(u=>E.some(e=>e.units.includes(u)));if(st.u&&!units.includes(st.u))st.u='';
  const thisMon=monday(now),first=st.range==='4'?addDays(thisMon,-3*WEEK):st.range==='13'?addDays(thisMon,-12*WEEK):monday(new Date(E[0].t));
  const count=Math.max(1,Math.floor(diffDays(first,thisMon)/WEEK)+1),W=weekly(pick(E,st.u),first,count);
  const ctl=h('div',{cls:'pl-top'},sel('tr-u',[['','全部單元'],...units.map(u=>[u,u])],st.u,v=>{st.u=v;draw();$('tr-u')?.focus()}),
   h('div',{cls:'pl-rg',role:'group','aria-label':'時間範圍'},[['4','4 週'],['13','3 個月'],['all','全部']].map(([k,t])=>h('button',{type:'button','aria-pressed':String(st.range===k),on:{click:()=>{st.range=k;draw()}}},t))));
  ctl.firstChild.setAttribute('aria-label','單元');
  let body;
  if(!W.some(v=>v.n))body=empty('這段時間沒有作答紀錄','換一個單元，或改看「全部」。');
  else{const sc=h('div',{cls:'pl-scroll'}),read=h('p',{cls:'pl-read',role:'status'});let at=W.map(v=>!!v.n).lastIndexOf(true),width=0;
   const paint=()=>{if(!width)return;const keep=sc.scrollLeft,v=W[at];sc.replaceChildren(chart(W,width,i=>{at=i;paint()},at));sc.scrollLeft=keep;
    read.replaceChildren(h('span',null,'得分率'),h('b',null,v.n?pc(v.r):'—'),h('span',{cls:'sub'},`${md(v.from)}–${md(addDays(v.from,6))}　${v.n?`${v.n} 題${v.n<3?'，資料少僅供參考':''}`:'沒有作答'}`))};
   ro=new ResizeObserver(()=>{const c=sc.clientWidth;if(c&&c!==width){width=c;paint();sc.scrollLeft=sc.scrollWidth}});ro.observe(sc);body=h('div',null,read,sc,h('p',{cls:'sub'},'得分率是那一週平均每題拿到幾成分數：全對算 100%，全錯算 0%，多選部分正確按比例算。例如 80%，就是平均每題拿到八成的分數。'))}
  // 和前一段時間相比：只列變化明顯的單元，進步在前
  const len=st.range==='4'?14:st.range==='13'?45:Math.max(7,Math.ceil((diffDays(new Date(E[0].t),now)+1)/2)),C=changes(E,len,now).filter(x=>Math.abs(x.d)>=.05).sort((a,b)=>b.d-a.d),D=[...C.filter(x=>x.d>0).slice(0,3),...C.filter(x=>x.d<0).slice(-3)];
  root.replaceChildren(ctl,body,h('div',null,h('h2',null,'單元變化'),h('p',{cls:'sub',style:'margin-bottom:4px'},`最近 ${len} 天的得分率，和再往前 ${len} 天相比。右邊是增減幾個百分點。`),
   D.length?D.map(x=>h('div',{cls:'pl-li'},h('span',null,x.u),h('span',{cls:'sub'},`${pc(x.a.r)} → ${pc(x.b.r)}`),h('b',{cls:x.d>0?'pl-up':'pl-down'},(x.d>0?'+':'−')+Math.abs(Math.round(x.d*100))))):h('p',null,'目前沒有明顯變化。兩段時間各做滿 3 題的單元才會比較。')))};
 draw();return root};

/* ---------- 3. 考點統計 ---------- */
const questions=()=>typeof pool==='function'?pool():[...Q.values()];
const chapOfUnit=u=>CHAPS.find(c=>c.u===u);
// 一題的章節配分比例（依標籤平均分攤；沒有標籤時依單元）與主要章節
function parts(q){const tags=(meta(q).g||[]).filter(t=>TAGC.has(t));
 const L=tags.length?tags.map(t=>TAGC.get(t)):(q.units||[]).map(chapOfUnit).filter(Boolean);
 return{tags,share:L.map(c=>[c,1/L.length]),main:L[0]}}
const isAdv=k=>k==='指考分科';
function papersOf({kind='學測試題',cur='108',ab='all'}={}){return questions().filter(q=>kindOf(q)===kind&&(isAdv(kind)||((cur!=='108'||+q.year>=111)&&(ab==='all'||new RegExp(ab+'\\s*$','i').test(String(q.exam||''))))))}
const paperKey=q=>q.year+' '+q.exam;
function stats(qs){const papers=new Map(),C=new Map();
 for(const q of qs){const y=String(q.year||'未填');papers.has(y)||papers.set(y,new Set());papers.get(y).add(paperKey(q));
  const p=parts(q);if(!p.main)continue;
  const get=c=>{let x=C.get(c.k);if(!x)C.set(c.k,x={c,pts:0,n:0,y:{},qs:new Set()});x.y[y]??={pts:0,n:0};return x};
  for(const [c,w] of p.share){const x=get(c),v=(+q.points||0)*w;x.pts+=v;x.y[y].pts+=v;x.qs.add(q)}
  const m=get(p.main);m.n++;m.y[y].n++}
 const total=[...papers.values()].reduce((a,b)=>a+b.size,0),years=[...papers.keys()].sort((a,b)=>(+b||0)-(+a||0));
 return{total,years,papers,list:[...C.values()].sort((a,b)=>b.pts-a.pts||CHAPS.indexOf(a.c)-CHAPS.indexOf(b.c))}}
const paperName=q=>`${q.year} ${String(q.exam||'').replace(/^學測\s*([AB])$/,'數$1').replace(/^分科(?:測驗)?(?:數學)?\s*([甲乙])$/,'數$1').replace(/^學測(數學)?$/,'學測')}`;
const byNew=(a,b)=>(+b.year||0)-(+a.year||0)||String(a.exam).localeCompare(String(b.exam))||(parseInt(a.no)||0)-(parseInt(b.no)||0);
function bar(v,max){const g=s('svg',{viewBox:'0 0 100 12',preserveAspectRatio:'none','aria-hidden':'true'});g.append(s('rect',{x:0,y:0,width:100,height:12,fill:'#ece2cb'}),s('rect',{x:0,y:0,width:max?100*v/max:0,height:12,fill:'#2f5d50'}));return g}

window.freqView=function({onPick}={}){const root=h('div',{cls:'pl-root'}),st=ST.o.fq??={kind:'學測試題',cur:'108',ab:'all',k:null,tb:false,no:{}};
 const choose=(ids,title)=>onPick?.({ids,title});
 const draw=()=>{const old=root.querySelector('.pl-table')?.scrollLeft||0;
  const group=(label,key,opts)=>h('div',{cls:'pl-ctl',role:'group','aria-label':label},opts.map(([v,t])=>chip(t,st[key]===v,()=>{st[key]=v;draw()})));
  const ctl=h('div',{cls:'col',style:'gap:6px'},group('考試','kind',[['學測試題','學測'],['指考分科','指考分科']]),
   !isAdv(st.kind)&&group('課綱','cur',[['108','108課綱（111 年度起）'],['all','全部年度']]),
   !isAdv(st.kind)&&group('卷別','ab',[['A','數A'],['B','數B'],['all','全部']]));
  const S=stats(papersOf(st));
  if(!S.total||!S.list.length)return root.replaceChildren(h('h2',null,'考點統計'),ctl,empty('題庫裡沒有符合的歷屆試題','換一個考試、課綱或卷別看看。'));
  if(!S.list.some(x=>x.c.k===st.k))st.k=S.list[0].c.k;
  const set=k=>{st.k=k;draw();const d=root.querySelector('.pl-detail');d.scrollIntoView({block:'nearest'})};
  const max=S.list[0].pts/S.total;
  const bars=h('div',{cls:'pl-box'},h('h3',null,'各章節平均每份考卷的配分'),h('div',{cls:'pl-bars'},S.list.map(x=>h('button',{type:'button',cls:'pl-bar','aria-pressed':String(st.k===x.c.k),on:{click:()=>set(x.c.k)}},h('span',null,x.c.n),bar(x.pts/S.total,max),h('span',null,f1(x.pts/S.total)+' 分')))));
  const cellMax=Math.max(...S.list.flatMap(x=>S.years.map(y=>(x.y[y]?.pts||0)/S.papers.get(y).size)));
  const table=h('div',{cls:'pl-table',tabindex:'0',role:'region','aria-label':'章節與年度配分表'},h('table',null,
   h('thead',null,h('tr',null,h('th',null,'章節'),S.years.map(y=>h('th',{scope:'col'},y,h('small',{cls:'sub',style:'display:block;font-weight:400'},S.papers.get(y).size+' 份'))))),
   h('tbody',null,S.list.map(x=>h('tr',null,h('th',{scope:'row'},h('button',{type:'button',on:{click:()=>set(x.c.k)}},x.c.n)),S.years.map(y=>{const v=x.y[y],m=S.papers.get(y).size,p=v?v.pts/m:0;
    return h('td',{style:p?`background:rgba(78,128,235,${(.08+.34*p/cellMax).toFixed(2)})`:null},p?f1(p):'–',v?.n>0&&h('small',null,f1(v.n/m)+' 題'))}))))));
  const x=S.list.find(v=>v.c.k===st.k),qs=[...x.qs].sort(byNew),T=new Map();
  for(const q of qs){const tg=parts(q).tags.filter(t=>TAGC.get(t)===x.c);for(const t of tg.length?new Set(tg):['未標觀念'])T.has(t)?T.get(t).push(q):T.set(t,[q])}
  const tags=[...T].sort((a,b)=>b[1].length-a[1].length);
  const detail=h('div',{cls:'pl-box pl-detail'},h('h3',null,`${x.c.n}：常考觀念`),h('p',{cls:'sub',style:'margin-bottom:6px'},'點觀念，列出它的全部題目。'),
   tags.map(([t,L])=>h('div',{cls:'pl-tag'},h('div',{cls:'row'},btn(`${t}（${L.length} 題）`,()=>choose(L.map(q=>q.id),`${x.c.n}：${t}`),'pri'),h('span',{cls:'sp'}),h('button',{type:'button',cls:'clr','aria-expanded':String(!!st.no[t]),on:{click:()=>{st.no[t]=!st.no[t];draw()}}},st.no[t]?'收起題號':'看題號')),
    st.no[t]&&h('div',{cls:'pl-ctl'},L.map(q=>chip(`${paperName(q)} 第 ${q.no||'?'} 題`,false,()=>choose([q.id],`${paperName(q)} 第 ${q.no||'?'} 題`)))))));
  const mix=new Map();for(const set of S.papers.values())for(const k of set){const n=k.slice(k.indexOf(' ')+1);mix.set(n,(mix.get(n)||0)+1)}
  root.replaceChildren(h('h2',null,'考點統計'),ctl,
   h('p',{cls:'sub'},`共 ${S.total} 份考卷（${[...mix].map(([n,c])=>`${n} ${c} 份`).join('、')}），每份滿分 100。配分是「每份考卷」的平均；一題有多個觀念時配分平均分攤，題數算在主要觀念。`,
    !isAdv(st.kind)&&st.cur==='all'&&st.ab!=='all'&&' 110 年度以前的學測不分數A、數B，這裡不列入。'),
   bars,detail,h('details',{cls:'pl-box',open:st.tb,on:{toggle:e=>{st.tb=e.currentTarget.open}}},h('summary',null,'各年度配分'),h('p',{cls:'sub',style:'margin-bottom:6px'},'大字是每份平均配分，小字是題數。表格可以左右滑動。'),table));
  table.scrollLeft=old};
 draw();return root};
})();
