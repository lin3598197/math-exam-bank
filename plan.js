// 統計與計畫模組：trendView(rec)、planView(rec,{onStart})、freqView({onPick})、examWeight()
// 需要 core.js（h、chip、btn、Q、kindOf、toast）與 tags.js（CHAPS、TAGC）；metaOf 由 core.js 提供
(()=>{
document.head.append(h('style',null,`
.pl-root{display:grid;gap:20px;align-content:start;grid-template-columns:minmax(0,1fr)}
.pl-root h2{margin:0}.pl-root h3{margin-bottom:8px}
.pl-ctl{display:flex;flex-wrap:wrap;gap:8px}
.pl-row{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}
.pl-row label.f{grid-template-columns:auto minmax(150px,1fr);align-items:center;gap:10px}
.pl-box{background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:16px}
.pl-empty{background:var(--soft);border-radius:10px;padding:24px 18px;color:var(--sub)}
.pl-empty b{display:block;color:var(--ink);margin-bottom:2px}
.pl-scroll{overflow-x:auto;overflow-y:hidden}
.pl-plot{display:grid;grid-template-columns:38px minmax(0,1fr)}
.pl-plot svg{display:block}
.pl-scroll svg{cursor:pointer}
.pl-plot text{font-size:12px;fill:var(--sub)}
.pl-grid{stroke:var(--line)}.pl-sel{fill:var(--soft)}
.pl-n{fill:var(--bars)}.pl-n.on{fill:var(--soon)}
.pl-line{stroke:var(--act);stroke-width:2.5;fill:none}
.pl-dot{fill:var(--act);stroke:var(--act);stroke-width:2}.pl-dot.few{fill:var(--paper)}
.pl-track{fill:var(--track)}.pl-fill{fill:var(--act)}.pl-fill.done{fill:var(--ok)}
.pl-read{display:flex;align-items:center;gap:4px;margin-top:8px;font-size:15px;font-variant-numeric:tabular-nums}
.pl-read p{flex:1;text-align:center}
.pl-legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:var(--sub);margin-bottom:8px;align-items:center}
.pl-legend span{display:inline-flex;gap:6px;align-items:center}
.pl-two{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}
.pl-li{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line);font-size:15px}
.pl-li small{display:block;color:var(--sub);font-size:13px}
.pl-up{color:var(--ok);font-weight:700;white-space:nowrap}.pl-down{color:var(--no);font-weight:700;white-space:nowrap}
.pl-count{font:700 clamp(26px,6vw,40px)/1.25 var(--hand);margin:0;color:var(--act)}
.pl-count b{font:700 .84em/1.25 var(--ui)}
.pl-count em{font-style:normal;font-size:1.7em;padding:0 .1em;font-variant-numeric:tabular-nums}
.pl-form{display:grid;gap:16px;padding-top:6px}
.pl-fields{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}
.pl-weeks{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));align-items:stretch}
.pl-week{background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:10px}
.pl-week.now{border:2px solid var(--act);background:var(--blue2);grid-column:1/-1}
.pl-week.now .pl-units span{background:var(--paper)}.pl-week.now .pl-track{fill:var(--paper)}
.pl-week .pl-h{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;justify-content:space-between}
.pl-units{display:flex;flex-wrap:wrap;gap:6px}
.pl-units span{background:var(--soft);border-radius:6px;padding:3px 9px;font-size:14px}
.pl-prog{display:block;width:100%;height:10px;border-radius:3px;margin-top:4px}
.pl-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto}.pl-acts>.btn{flex:1}
.pl-week.now .pl-acts>.btn{flex:0 1 220px}
.pl-bars{display:grid;gap:2px}
.pl-bar{display:grid;grid-template-columns:minmax(0,10.5em) minmax(0,1fr) 4.4em;gap:10px;align-items:center;width:100%;min-height:44px;border:1px solid transparent;border-radius:8px;background:none;text-align:left;padding:3px 8px;font-size:15px;line-height:1.3}
.pl-bar[aria-pressed=true]{border-color:var(--act);background:var(--blue2);font-weight:700}
@media (hover:hover){.pl-bar:not([aria-pressed=true]):hover{background:var(--soft)}}
.pl-bar svg{display:block;width:100%;height:12px;border-radius:3px}
@media (max-width:480px){.pl-bar{grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;padding-block:6px}.pl-bar>svg{grid-column:1/-1;grid-row:2}}
.pl-bar>span:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:700}
.pl-split{display:grid;gap:20px;align-items:start;grid-template-columns:minmax(0,1fr)}
@media (min-width:1060px){.pl-split{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.pl-split>.pl-detail{position:sticky;top:26px;max-height:calc(100vh - 52px);overflow:auto;scrollbar-width:thin}}
.pl-detail{scroll-margin-top:12px}
.pl-table{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--paper);max-width:100%}
.pl-table table{border-collapse:separate;border-spacing:0;width:100%;font-size:15px;font-variant-numeric:tabular-nums}
.pl-table th,.pl-table td{border-bottom:1px solid var(--line);border-right:1px solid var(--line);padding:4px 6px;text-align:center;min-width:58px;line-height:1.3}
.pl-table thead th{background:var(--soft);padding-block:9px}
.pl-table tr>:first-child{position:sticky;left:0;z-index:1;background:var(--paper);text-align:left;width:9.5em;min-width:9.5em;max-width:9.5em}
.pl-table thead tr>:first-child{background:var(--soft)}
.pl-table th button{border:0;background:none;width:100%;min-height:44px;text-align:left;padding:0;font-weight:700;color:var(--act)}
.pl-table td{background:rgb(var(--heat)/var(--h,0))}
.pl-table td small{display:block;font-size:13px}
.pl-tag{border-top:1px solid var(--line);padding:12px 0;display:grid;gap:8px}
.pl-tag .chip{font-size:14px}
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
const grp=(label,...k)=>h('div',{cls:'pl-ctl',role:'group','aria-label':label},...k);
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
function chart(W,width,onSel,sel){const L=6,R=16,T=10,PH=170,GAP=26,BH=46,H=T+PH+GAP+BH+22;
 const w=Math.max(width,L+R+W.length*18),step=(w-L-R)/W.length,x=i=>L+step*(i+.5),y=r=>T+PH*(1-r),base=T+PH+GAP+BH;
 const max=Math.max(1,...W.map(v=>v.n)),g=s('svg',{width:w,height:H,viewBox:`0 0 ${w} ${H}`,role:'img','aria-label':'每週得分率折線與作答題數長條'});
 const text=(tx,ty,t,a)=>s('text',{x:tx,y:ty,'text-anchor':a||'middle'},t);
 const AX=38,axis=s('svg',{width:AX,height:H,viewBox:`0 0 ${AX} ${H}`,'aria-hidden':'true'});
 if(sel!=null)g.append(s('rect',{x:x(sel)-step/2,y:T,width:step,height:base-T,class:'pl-sel'}));
 for(const v of [0,.25,.5,.75,1]){g.append(s('line',{x1:0,x2:w-R+8,y1:y(v),y2:y(v),class:'pl-grid'}));axis.append(text(AX-5,y(v)+4,v*100+'%','end'))}
 axis.append(text(AX-5,base-BH+10,max,'end'),text(AX-5,base,'0','end'));
 g.append(text(2,T+PH+17,'每週題數','start'),s('line',{x1:0,x2:w-R+8,y1:base,y2:base,class:'pl-grid'}));
 const bw=Math.min(28,step*.62),every=Math.max(1,Math.ceil(40/step));
 W.forEach((v,i)=>{if(v.n){const bh=Math.max(2,BH*v.n/max);g.append(s('rect',{x:x(i)-bw/2,y:base-bh,width:bw,height:bh,rx:2,class:'pl-n'+(i===sel?' on':'')}))}
  if((W.length-1-i)%every===0)g.append(text(Math.min(w-18,Math.max(18,x(i))),base+17,md(v.from)))});
 let prev=null;W.forEach((v,i)=>{if(!v.n)return;if(prev!=null)g.append(s('line',{x1:x(prev),y1:y(W[prev].r),x2:x(i),y2:y(v.r),class:'pl-line','stroke-dasharray':i-prev>1?'4 5':null}));prev=i});
 W.forEach((v,i)=>{if(v.n)g.append(s('circle',{cx:x(i),cy:y(v.r),r:v.n<3?4.5:5,class:'pl-dot'+(v.n<3?' few':'')}))});
 g.addEventListener('click',ev=>{const i=Math.floor((ev.clientX-g.getBoundingClientRect().left-L)/step);if(i>=0&&i<W.length)onSel(i)});
 return[axis,g]}
const mark=(kind)=>{const g=s('svg',{width:12,height:12,viewBox:'0 0 12 12','aria-hidden':'true'});g.append(kind==='bar'?s('rect',{x:1,y:1,width:10,height:10,rx:2,class:'pl-n'}):s('circle',{cx:6,cy:6,r:4.5,class:'pl-dot'+(kind==='hollow'?' few':'')}));return g};

window.trendView=function(rec){const root=h('div',{cls:'pl-root'}),st=ST.o.tr??={u:'',range:'4'};let ro;
 const E=events(rec);
 const draw=()=>keepFocus(root,draw_),draw_=()=>{ro?.disconnect();const now=new Date();
  if(!E.length){const old=Object.keys(rec?.q||{}).length;
   return root.replaceChildren(empty(old?'還沒有附時間的作答紀錄':'還沒有作答紀錄',old?'舊的練習紀錄沒有逐次時間，畫不出曲線。從下一次作答開始會自動記錄。':'做幾題練習或一份模擬考，這裡就會出現每週的得分率。'))}
  const units=(typeof ALLU!=='undefined'?ALLU:[...new Set(E.flatMap(e=>e.units))]).filter(u=>E.some(e=>e.units.includes(u)));
  if(st.u&&!units.includes(st.u))st.u='';
  const thisMon=monday(now),first=st.range==='4'?addDays(thisMon,-3*WEEK):st.range==='13'?addDays(thisMon,-12*WEEK):monday(new Date(E[0].t));
  const count=Math.max(1,Math.floor(diffDays(first,thisMon)/WEEK)+1),mine=pick(E,st.u),W=weekly(mine,first,count),has=W.some(v=>v.n);
  const ctl=h('div',{cls:'pl-row'},segs([['4','近 4 週'],['13','近 3 個月'],['all','全部']],st.range,k=>{st.range=k;draw()},{label:'時間範圍',solid:true,key:'range'}),h('label',{cls:'f'},'單元',sel('tr-u',[['','全部單元'],...units.map(u=>[u,u])],st.u,u=>{st.u=u;draw()})));
  let body;
  if(!has)body=empty('這段時間沒有作答紀錄','改選「全部」可以看更早的紀錄。');
  else{const sc=h('div',{cls:'pl-scroll'}),ax=h('div'),read=h('p',{role:'status'}),step=d=>{sel=Math.max(0,Math.min(W.length-1,sel+d));paint()},nav=h('div',{cls:'pl-read'},h('button',{type:'button',cls:'x','aria-label':'前一週',on:{click:()=>step(-1)}},ic('left')),read,h('button',{type:'button',cls:'x','aria-label':'後一週',on:{click:()=>step(1)}},ic('right')));let sel=W.map(v=>!!v.n).lastIndexOf(true),width=0;
   const paint=()=>{if(!width)return;const keep=sc.scrollLeft,v=W[sel],[axis,g]=chart(W,width,i=>{sel=i;paint()},sel);ax.replaceChildren(axis);sc.replaceChildren(g);sc.scrollLeft=keep;
    read.textContent=`${md(v.from)}–${md(addDays(v.from,6))}${sel===W.length-1?'（本週）':''}：`+(v.n?`得分率 ${pc(v.r)}，${v.n} 題${v.n<3?'（資料少，僅供參考）':''}`:'沒有作答')};
   ro=new ResizeObserver(()=>{const c=sc.clientWidth;if(c&&c!==width){width=c;paint();sc.scrollLeft=sc.scrollWidth}});ro.observe(sc);
   body=h('div',{cls:'pl-box'},h('div',{cls:'pl-legend'},h('span',null,mark('dot'),'每週得分率'),h('span',null,mark('hollow'),'少於 3 題'),h('span',null,mark('bar'),'作答題數'),h('span',null,'點圖看數字')),h('div',{cls:'pl-plot'},ax,sc),nav,
    mine.some(e=>e.ex)&&h('p',{cls:'sub'},'較早的模擬考沒有逐題紀錄，題數依配分約略換算。'))}
  const len=st.range==='4'?14:st.range==='13'?45:Math.max(7,Math.ceil((diffDays(new Date(E[0].t),now)+1)/2));
  const C=changes(E,len,now),up=C.filter(x=>x.d>=.05).sort((a,b)=>b.d-a.d).slice(0,3),down=C.filter(x=>x.d<=-.05).sort((a,b)=>a.d-b.d).slice(0,3);
  const list=(t,L,cls,none)=>h('div',{cls:'pl-box'},h('h3',null,t),L.length?L.map(x=>h('div',{cls:'pl-li'},h('span',null,x.u,h('small',null,`${pc(x.a.r)}（${x.a.n} 題）→ ${pc(x.b.r)}（${x.b.n} 題）`)),h('span',{cls},(x.d>0?'+':'−')+Math.abs(Math.round(x.d*100))+' 個百分點'))):h('p',{cls:'sub'},none));
  const none=C.length?'沒有明顯變化的單元。':'兩段時間都滿 3 題的單元才會比較，目前還不夠。';
  root.replaceChildren(ctl,body,h('p',{cls:'sub'},`下面比較最近 ${len} 天和再往前 ${len} 天的得分率。`),h('div',{cls:'pl-two'},list('進步最多',up,'pl-up',none),list('退步',down,'pl-down',none)))};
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
window.examWeight=function(){const S=stats(papersOf()),o={};
 for(const x of S.list)o[x.c.u]=(o[x.c.u]||0)+x.pts/S.total;return o};
const paperName=q=>`${q.year} ${String(q.exam||'').replace(/^學測\s*([AB])$/,'數$1').replace(/^分科(?:測驗)?(?:數學)?\s*([甲乙])$/,'數$1').replace(/^學測(數學)?$/,'學測')}`;
const byNew=(a,b)=>(+b.year||0)-(+a.year||0)||String(a.exam).localeCompare(String(b.exam))||(parseInt(a.no)||0)-(parseInt(b.no)||0);
function bar(v,max){const g=s('svg',{viewBox:'0 0 100 12',preserveAspectRatio:'none','aria-hidden':'true'});g.append(s('rect',{x:0,y:0,width:100,height:12,class:'pl-track'}),s('rect',{x:0,y:0,width:max?100*v/max:0,height:12,class:'pl-fill'}));return g}

window.freqView=function({onPick}={}){const root=h('div',{cls:'pl-root'}),st=ST.fq.kind?ST.fq:Object.assign(ST.fq,{kind:'學測試題',cur:'108',ab:'all',k:null});
 const choose=(ids,title)=>onPick?.({ids,title});
 const draw=()=>keepFocus(root,draw_),draw_=()=>{const old=root.querySelector('.pl-table')?.scrollLeft||0;
  const group=(label,key,opts)=>segs(opts,st[key],v=>{st[key]=v;draw()},{label,solid:true,key});
  const ctl=h('div',{cls:'pl-row'},group('考試','kind',[['學測試題','學測'],['指考分科','指考分科']]),
   !isAdv(st.kind)&&group('課綱','cur',[['108','108 課綱','111 年度起'],['all','全部年度','含舊課綱']]),
   !isAdv(st.kind)&&group('卷別','ab',[['A','數A'],['B','數B'],['all','全部']]));
  const S=stats(papersOf(st));
  if(!S.total||!S.list.length)return root.replaceChildren(ctl,empty('題庫裡沒有符合的歷屆試題','換一個考試、課綱或卷別看看。'));
  if(!S.list.some(x=>x.c.k===st.k))st.k=S.list[0].c.k;
  const set=k=>{st.k=k;draw();const d=root.querySelector('.pl-detail'),r=d.getBoundingClientRect();if(innerWidth<1060||r.bottom<160||r.top>innerHeight-160)d.scrollIntoView({block:'start'})}; // 在下面的表格點章節時，觀念那一欄可能不在畫面上
  const max=S.list[0].pts/S.total;
  const bars=h('div',{cls:'pl-box'},h('h3',null,'各章節在每份試卷的平均配分'),h('div',{cls:'pl-bars'},S.list.map(x=>h('button',{type:'button',cls:'pl-bar','data-k':'bar:'+x.c.k,'aria-pressed':String(st.k===x.c.k),on:{click:()=>set(x.c.k)}},h('span',null,x.c.n),bar(x.pts/S.total,max),h('span',null,f1(x.pts/S.total)+' 分')))));
  const cellMax=Math.max(...S.list.flatMap(x=>S.years.map(y=>(x.y[y]?.pts||0)/S.papers.get(y).size)));
  const table=h('div',{cls:'pl-table',tabindex:'0',role:'region','aria-label':'章節與年度配分表'},h('table',null,
   h('thead',null,h('tr',null,h('th',null,'章節'),S.years.map(y=>h('th',{scope:'col'},y,h('small',{cls:'sub',style:'display:block;font-weight:400'},S.papers.get(y).size+' 份'))))),
   h('tbody',null,S.list.map(x=>h('tr',null,h('th',{scope:'row'},h('button',{type:'button',on:{click:()=>set(x.c.k)}},x.c.n)),S.years.map(y=>{const v=x.y[y],m=S.papers.get(y).size,p=v?v.pts/m:0;
    return h('td',{style:p?`--h:${(.08+.34*p/cellMax).toFixed(2)}`:null},p?f1(p):'–',v?.n>0&&h('small',null,f1(v.n/m)+' 題'))}))))));
  const x=S.list.find(v=>v.c.k===st.k),qs=[...x.qs].sort(byNew),T=new Map();
  for(const q of qs){const tg=parts(q).tags.filter(t=>TAGC.get(t)===x.c);for(const t of tg.length?new Set(tg):['未標觀念'])T.has(t)?T.get(t).push(q):T.set(t,[q])}
  const tags=[...T].sort((a,b)=>b[1].length-a[1].length);
  const detail=h('div',{cls:'pl-box pl-detail'},h('h3',null,`${x.c.n}：常考觀念`),h('p',{cls:'sub',style:'margin-bottom:6px'},'點觀念，列出它的全部題目，可以練習或投影；點題號只看那一題。'),
   tags.map(([t,L])=>h('div',{cls:'pl-tag'},h('div',null,btn(`${t}（${L.length} 題）`,()=>choose(L.map(q=>q.id),`${x.c.n}：${t}`),'pri')),
    h('div',{cls:'pl-ctl'},L.map(q=>chip(`${paperName(q)} 第 ${q.no||'?'} 題`,false,()=>choose([q.id],`${paperName(q)} 第 ${q.no||'?'} 題`)))))));
  const mix=new Map();for(const set of S.papers.values())for(const k of set){const n=k.slice(k.indexOf(' ')+1);mix.set(n,(mix.get(n)||0)+1)}
  root.replaceChildren(ctl,
   h('div',null,h('p',{cls:'sub'},`共 ${S.total} 份試卷（${[...mix].map(([n,c])=>`${n} ${c} 份`).join('、')}），每份滿分 100 分。`,!isAdv(st.kind)&&st.cur==='all'&&st.ab!=='all'&&'110 年度以前的學測不分數A、數B，這裡不列入。'),
    h('details',null,h('summary',null,'怎麼算的'),h('p',{cls:'sub'},'配分是「每份試卷」的平均；一題有多個觀念時配分平均分攤，題數算在主要觀念。'))),
   h('div',{cls:'pl-split'},bars,detail),h('div',null,h('h3',null,'各年度配分'),h('p',{cls:'sub',style:'margin-bottom:8px'},'大字是每份平均配分，小字是題數，底色越濃配分越高。表格可以左右滑動。'),table));
  table.scrollLeft=old};
 draw();return root};

/* ---------- 2. 考前倒數計畫 ---------- */
function unitScores(rec,units){const acc={};for(const [id,v] of Object.entries(rec?.q||{}))for(const u of unitsOf(id)){const x=acc[u]??=[0,0];x[0]+=+v.ok||0;x[1]+=+v.n||0}
 const W=examWeight(),vals=units.map(u=>W[u]||0),mean=vals.reduce((a,b)=>a+b,0)/(vals.length||1);
 return Object.fromEntries(units.map(u=>{const [ok,n]=acc[u]||[0,0];
  const weak=1-(ok+2.5)/(n+5)+.2*Math.max(0,1-n/10);   // 答錯多、或做得少，都算待加強
  return[u,(.3+weak)*(.4+(mean?(W[u]||0)/mean:1))]}))}
const rangeUnits=hi=>[...new Set(CHAPS.filter(c=>c.b<=(hi?5:4)).map(c=>c.u))];
// 依分數排單元：每個單元先輪一次（弱且重要的在前），多出的週次再分給分數高的
function arrange(units,score,sizes){const S=sizes.length,order=[...units].sort((a,b)=>score[b]-score[a]);if(!S)return[];
 const per=Math.min(5,Math.max(Math.min(2,order.length),Math.ceil(order.length/S))),slots=S*per,cnt=Object.fromEntries(order.map((u,i)=>[u,i<slots?1:0]));
 for(let left=slots-order.length;left>0;left--){const c=order.filter(u=>cnt[u]<S);if(!c.length)break;const u=c.reduce((a,b)=>score[b]/(cnt[b]+1)>score[a]/(cnt[a]+1)?b:a);cnt[u]++}
 const seq=[];for(let r=1;seq.length<Object.values(cnt).reduce((a,b)=>a+b,0);r++)seq.push(...order.filter(u=>cnt[u]>=r));
 return Array.from({length:S},()=>{const w=[];for(let i=0;w.length<per&&i<seq.length;)if(w.includes(seq[i]))i++;else w.push(...seq.splice(i,1));return w})}
function build(rec,cfg,today,prev){const exam=parse(cfg.date),lastDay=addDays(exam,-1),thisMon=monday(today);
 const past=(prev?.weeks||[]).filter(w=>parse(w.mon)<thisMon);
 const cur=(prev?.weeks||[]).find(w=>w.mon===iso(thisMon));
 const frames=[];for(let m=thisMon;m<=lastDay;m=addDays(m,WEEK)){const from=m<today?today:m,end=addDays(m,6),to=end>lastDay?lastDay:end;
  // 本週的完成度從週一（或原計畫起日）算起
  const start=m<today?(cur&&parse(cur.from)<from?parse(cur.from):from):from;
  frames.push({mon:iso(m),from:iso(start),to:iso(to),target:Math.min(cfg.days,diffDays(from,to)+1)*cfg.n,done:0})}
 const N=frames.length,F=diffDays(today,exam)<WEEK?N:N>=6?2:N>=2?1:0,S=N?Math.max(0,N-F):0;
 const units=rangeUnits(cfg.hi),score=unitScores(rec,units),top=[...units].sort((a,b)=>score[b]-score[a]);
 // 本週已經開始做就保留內容，下週起套用新設定
 const keep=cur&&S>0&&weekDone(rec,cur).done>0;
 const plan=arrange(units,score,frames.slice(keep?1:0,S));
 frames.forEach((w,i)=>{if(i>=S){w.final=true;w.mock=true;w.units=top.slice(0,4)}else{w.units=plan[i-(keep?1:0)]||[];w.mock=i%4===3}
  if(keep&&i===0){w.units=cur.units;w.mock=cur.mock;w.final=cur.final;w.done=cur.done||0;w.mocked=cur.mocked}});
 const covered=new Set([...past,...frames].flatMap(w=>w.units));
 return{...cfg,made:Date.now(),kept:!!keep,skip:units.filter(u=>!covered.has(u)),weeks:[...past,...frames]}}
// 依實際作答算完成題數；模擬考完成：該週有一份 60 分以上滿分的評分紀錄
function weekDone(rec,w){const a=+parse(w.from),b=+addDays(parse(w.to),1),U=new Set(w.units);let n=0;
 for(const x of rec?.h||[]){const t=x[0]*1000;if(t>=a&&t<b&&(w.final||unitsOf(x[1]).some(u=>U.has(u))))n++}
 const mocked=(rec?.exams||[]).some(e=>e.t>=a&&e.t<b&&+e.f>=60);
 return{done:Math.max(n,w.done||0),mocked:mocked||!!w.mocked}}

window.planView=function(rec,{onStart}={}){const root=h('div',{cls:'pl-root'});let open=false,later=false,before=false,draft=null;
 const save=()=>saveRec();
 const draw=()=>keepFocus(root,draw_),draw_=()=>{const today=day0(new Date()),P=rec.plan,exam=parse(P?.date),left=exam?diffDays(today,exam):null,name=P?.name||'學測';
  // 記下各週完成度，之後紀錄被清掉或重排也保留
  if(P?.weeks){let changed=false;for(const w of P.weeks){if(parse(w.from)>today)continue;const d=weekDone(rec,w);if(d.done!==(w.done||0)||d.mocked!==!!w.mocked){w.done=d.done;w.mocked=d.mocked;changed=true}}if(changed)save()}
  const f=draft??={date:P?.date||'',name,days:P?.days||3,n:P?.n||10,hi:!!P?.hi};
  const choose=(key,label,opts)=>h('div',null,h('p',{cls:'sub b',style:'margin-bottom:6px'},label),grp(label,opts.map(([v,t])=>chip(t,f[key]===v,()=>{f[key]=v;draw()}))));
  const make=()=>{const d=parse(f.date),n=d?diffDays(today,d):null;
   if(!d||iso(d)!==f.date)return toast('請先填考試日期');
   if(n<1)return toast('考試日期要在今天之後');
   if(n>366)return toast('考試日期請設在一年以內');
   rec.plan=build(rec,{date:f.date,name:f.name.trim()||'學測',days:f.days,n:f.n,hi:f.hi},today,rec.plan);save();open=false;draft=null;draw();toast(rec.plan.kept?'已排好，本週內容保留':'已排好計畫')};
  const form=h('div',{cls:'pl-form'},h('div',{cls:'pl-fields'},
     h('label',{cls:'f'},'考試名稱',h('input',{type:'text',maxlength:12,value:f.name,on:{input:e=>{f.name=e.target.value}}})),
     h('label',{cls:'f'},'考試日期',h('input',{type:'date',min:iso(addDays(today,1)),max:iso(addDays(today,366)),value:f.date,on:{input:e=>{f.date=e.target.value}}}))),
    choose('days','每週可以練習幾天',[1,2,3,4,5,6,7].map(d=>[d,d+' 天'])),
    choose('n','每次幾題',[10,15,20].map(d=>[d,d+' 題'])),
    choose('hi','複習範圍',[[false,'第一～四冊'],[true,'含高三']]),
    h('div',null,btn(P?'依新設定重新排程':'排出每週計畫',make,'pri')));
  if(!exam)return root.replaceChildren(h('p',{cls:'sub'},'填好考試日期，會依你的弱點和考點比重排出每週進度。'),h('div',{cls:'pl-box'},form));
  const settings=h('details',{cls:'pl-box',open,on:{toggle:e=>{open=e.target.open}}},h('summary',null,'修改設定或重新排程'),form);
  const head=left>0?h('p',{cls:'pl-count',role:'heading','aria-level':'2'},'距離',h('b',null,name),'還有 ',h('em',null,left),' 天'):h('p',{cls:'pl-count'},...(left===0?['今天是',h('b',null,name),'考試日']:[h('b',null,name),'的日期已過']));
  const weeks=P.weeks||[],thisMon=iso(monday(today));
  const card=(w,i)=>{const a=parse(w.from),b=parse(w.to),now=w.mon===thisMon&&left>0,future=a>today,done=w.done||0,r=w.target?Math.min(1,done/w.target):0;
   const g=s('svg',{class:'pl-prog',viewBox:'0 0 100 10',preserveAspectRatio:'none','aria-hidden':'true'});g.append(s('rect',{width:100,height:10,class:'pl-track'}),s('rect',{width:100*r,height:10,class:'pl-fill'+(r>=1?' done':'')}));
   const start=mock=>onStart?.({units:mock?rangeUnits(P.hi):[...w.units],n:P.n,mock});
   return h('div',{cls:'pl-week'+(now?' now':''),'aria-current':now?'date':null},
    h('div',{cls:'pl-h'},h('b',null,now?'本週':`第 ${i+1} 週`,'　',a.getTime()===b.getTime()?md(a):`${md(a)}–${md(b)}`),h('span',{cls:'sub'},w.final?'模擬考與錯題複習':w.mock?'含一份模擬考':'')),
    h('div',{cls:'pl-units'},w.units.map(u=>h('span',null,u))),
    h('div',null,h('p',{cls:'sub'},future?`建議 ${w.target} 題`:`完成 ${done} / ${w.target} 題`,w.mock&&!future?`，模擬考${w.mocked?'已完成':'未完成'}`:''),!future&&g),
    left>0&&parse(w.to)>=today&&h('div',{cls:'pl-acts'},btn(w.final?'複習弱點':'開始練習',()=>start(false),now?'pri':''),w.mock&&btn('整份模擬考',()=>start(true))))};
  const all=weeks.map((w,i)=>[w,i]),past=all.filter(([w])=>w.mon<thisMon||parse(w.to)<today),rest=all.filter(x=>!past.includes(x)),shown=rest.slice(0,6),more=rest.slice(6);
  const grid=L=>h('div',{cls:'pl-weeks'},L.map(([w,i])=>card(w,i)));
  const fold=(t,L,on,set)=>L.length>0&&h('details',{open:on,on:{toggle:e=>set(e.target.open)}},h('summary',null,t),grid(L));
  root.replaceChildren(...[head,
   left<=0?h('p',{cls:'note warn'},left<0?'到下方填新的考試日期，就能排下一個計畫。過去的完成紀錄會保留。':'帶好證件和文具，放輕鬆作答。'):left>366?h('p',{cls:'note warn'},'考試日期超過一年，請確認日期。'):left<WEEK?h('p',{cls:'note warn'},'不到一週了，以模擬考和錯題複習為主，不再排新進度。'):h('p',{cls:'sub'},`每週 ${P.days} 天、每次 ${P.n} 題，${P.hi?'含高三':'第一～四冊'}。進度依實際作答自動計算。`),
   left>0&&P.skip?.length>0&&h('p',{cls:'note'},`時間有限，先排最需要的單元。沒排到：${P.skip.join('、')}。`),
   left>0&&h('div',null,grid(shown)),
   left>0&&fold(`之後的 ${more.length} 週`,more,later,v=>{later=v}),
   fold(`已過的週（${past.length}）`,past,before,v=>{before=v}),
   left<0?h('div',{cls:'pl-box'},form):settings].filter(Boolean))};
 draw();return root};
})();
