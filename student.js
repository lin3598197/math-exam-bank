// 學生端：刷題目、模擬考、錯題本、成果
const ST={tab:'practice',rec:null,p:{run:null},r:{src:null,unit:[],tag:[],diffs:[],types:[],lit:[],only:false,n:20,ans:false,way:'list'},o:{},m:{way:'paper',paper:null,src:[],min:100,auto:true,cnt:{single:6,multi:6,fill:5,essay:0,group:1},units:[],run:null,done:null}};
const STABS={practice:'刷題目',mock:'模擬考',wrong:'錯題本',prog:'學習成果',freq:'考點統計'};
// q 每題紀錄、exams 評分紀錄、h 逐次作答、c 錯因、f 收藏、m 筆記、lv 闖關、plan 讀書計畫
function rec(){if(!ST.rec){const r=ST.rec=store.get('rec')||{q:{},exams:[]};r.h??=[];for(const k of['c','f','m','lv'])r[k]??={}}return ST.rec}
function saveRec(){store.set('rec',ST.rec)}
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
const curTabs=(on=only108(),set=setCur)=>both()&&h('div',{cls:'ktabs cur',role:'group','aria-label':'課綱'},[['108','108課綱','111 年度起'],['all','全部','所有年度']].map(([k,t,d])=>h('button',{type:'button','aria-pressed':String((on?'108':'all')===k),on:{click:()=>set(k)}},t,h('small',null,d))));
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const blocks=qs=>{const m=new Map();for(const q of qs){const k=q.group||q.id;m.has(k)?m.get(k).push(q):m.set(k,[q])}return[...m.values()]};
function studentView(){
 const m=$('main');if(ST.tab==='read')ST.tab='practice';
 if(ST.p.run)return m.replaceChildren(practiceRun());
 if(ST.m.run)return m.replaceChildren(mockRun());
 const body={practice:practiceSetup,mock:ST.m.done?mockDone:mockSetup,wrong:wrongView,prog:progView,freq:freqTab}[ST.tab]();
 m.replaceChildren(h('div',{cls:'col'},
  h('div',{cls:'tabs',role:'group','aria-label':'練習方式'},Object.entries(STABS).map(([k,t])=>h('button',{type:'button','aria-pressed':String(ST.tab===k),on:{click:()=>{ST.tab=k;ST.m.done=null;studentView()}}},t))),body))}
const tog=(arr,x)=>{const i=arr.indexOf(x);i<0?arr.push(x):arr.splice(i,1)};
// 可複選的下拉選單。groups：[[組名,[[值,題數],…]],…]；arr 空的代表全部。one 有值時只能選一份：{pick:選到時,on:只看108課綱,set:切換課綱}
function picker(id,name,unit,groups,arr,re,must,one){const v=arr.length,ch=()=>{arr.auto=false;re()};
 const tabs=kindTabs(id,groups,arr,re);
 const d=h('details',{cls:'pickr',id,open:!!ST.o[id],on:{toggle:()=>{ST.o[id]=d.open}}},h('summary',null,h('span',{cls:'cut'},!v?(must==='sel'?'選'+name:must?'請選'+name:(groups[0]?.[2]&&only108()?'108課綱':'')+'全部'+name):v===1?arr[0]:`${name}：已選 ${v} ${unit}`)),
  h('div',{cls:'panel',on:{scroll:e=>{ST.o[id+'y']=e.target.scrollTop}}},groups[0]?.[2]&&(one?curTabs(one.on,one.set):curTabs()),!groups[0]?.[2]&&h('div',{cls:'row'},chip('全部'+name,!v,()=>{arr.length=0;ch()}),h('span',{cls:'sub'},'可以複選'),h('span',{cls:'sp'}),h('button',{type:'button',cls:'done',on:{click:()=>{ST.o[id]=false;re()}}},'完成')),
   tabs,groups.filter(x=>!x[2]||x[0]===ST.o[id+'k']).map(([g,L,kind])=>{const f=kind?ST.o[id+'f'+g]??={y:[],r:[]}:null,V=f?L.filter(([x])=>fits(f,x)):L,own=()=>{if(arr.auto&&!V.some(([x])=>x===arr[0]))arr.length=0};
    return h('div',null,f&&L.length>1&&quick(f,g,L,re),kind?kindHead(g,V,arr,ch,V.length<L.length,own,one):g&&h('p',{cls:'sub b'},g),h('div',kind?{cls:'seg same',style:`--w:${boxW(L)}px`}:{cls:'seg'},V.map(([x,n])=>chip(x,arr.includes(x),()=>{if(one)return one.pick(x);own();tog(arr,x);ch()},n))))})));
 const y=ST.o[id+'y'];if(y&&ST.o[id])queueMicrotask(()=>{d.lastChild.scrollTop=y});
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
 return h('div',{cls:'qks'},line('y','年份',yearOf,(a,b)=>(+b||0)-(+a||0)),KINDS.indexOf(g)>1&&line('r','範圍',rangeOf,(a,b)=>a.localeCompare(b)),g===KINDS[2]&&L.length>0&&h('p',{cls:'sub'},'範圍的數字是考到第幾冊，A、B 是數學 A、數學 B。'))}
const srcG=qs=>srcKinds(qs).map(([k,L])=>[k,L,true]);
// 四大類切換：一次只看一類，其他類已選的試卷會保留
function kindTabs(id,groups,arr,re){if(!groups[0]?.[2])return null;const k=id+'k',on=g=>g[1].filter(([x])=>arr.includes(x)).length;
 if(!groups.some(g=>g[0]===ST.o[k]))ST.o[k]=(groups.find(on)||groups[0])[0];
 return h('div',{cls:'ktabs',role:'group','aria-label':'試卷類別'},groups.map(g=>{const n=on(g);return h('button',{type:'button','aria-pressed':String(ST.o[k]===g[0]),on:{click:()=>{ST.o[k]=g[0];ST.o[id+'y']=0;re()}}},g[0],h('small',null,n?`已選 ${n}`:g[1].length?`${g[1].length} 份`:'還沒有'))}))}
// 類別標題：可以一次選整類
function kindHead(g,L,arr,re,part,own,one){const on=L.length>0&&L.every(([x])=>arr.includes(x));
 return h('div',{cls:'row kh'},h('span',{cls:'sub b'},L.length?part?`符合的試卷 ${L.length} 份`:`${g}共 ${L.length} 份`:`${g}還沒有試卷，上傳後會自動出現在這裡。`),h('span',{cls:'sp'}),!one&&L.length>0&&h('button',{type:'button',cls:'done','aria-pressed':String(on),'aria-label':part?null:(on?'取消整類':'選整類')+g,on:{click:()=>{own?.();for(const [x] of L){const i=arr.indexOf(x);if(on)arr.splice(i,1);else if(i<0)arr.push(x)}re()}}},part?(on?'全部取消':'全部選取'):on?'取消整類':'選整類'))}
const unitG=qs=>Object.entries(UNITS).map(([g,us])=>[g,us.map(u=>[u,qs.filter(q=>q.units.includes(u)).length]).filter(x=>x[1])]).filter(x=>x[1].length);
const keep=(arr,ok)=>{for(let i=arr.length-1;i>=0;i--)if(!ok.includes(arr[i]))arr.splice(i,1)};
const none=()=>h('div',{cls:'empty'},h('h2',null,'目前沒有題目'),h('p',null,MODE==='admin'?'請先新增題目，或重新上架已下架的題目。':'老師還沒有放題目上來。'));
/* 刷題目 */
function practiceSetup(){if(!spool().length)return none();const qs=scope(spool()),w=ST.r.way||'list',empty=()=>h('p',{cls:'note warn'},'沒有可出的題目，請取消「不出舊課綱」。');
 return h('div',{cls:'col'},h('div',{cls:'wayrow'},wayTabs(),outBtn()),w==='list'?listView(qs):!qs.length?empty():w==='lv'?lvSetup(qs):mixSetup(qs))}
function startP(qs,n,t,keep){const B=keep?blocks(qs):mix(blocks(qs)),X=[];let c=0;for(const b of B)if(c+b.length<=n){X.push(b);c+=b.length}if(!X.length&&B.length)X.push(B[0]);const ids=X.flat().map(q=>q.id);ST.p.run={ids,i:0,a:{},done:{},title:t||'刷題目'};studentView();scrollTo(0,0)}
const ap=(e,...k)=>e.append(...k.filter(x=>x));
function practiceRun(){const R=ST.p.run,lv=R.mode==='lv',q=Q.get(R.ids[R.i]);
 const quit=()=>{ST.p.run=null;studentView();scrollTo(0,0)};
 if(R.i>=R.ids.length||R.end){const did=R.ids.filter(i=>R.done[i]),ok=did.filter(i=>R.done[i]==='ok').length,ids=R.ids.filter(i=>R.done[i]&&R.done[i]!=='ok'),jd=R.k&&Object.keys(R.k).length,jo=R.k&&Object.entries(R.k).filter(([i,t])=>tagsOf(Q.get(i))[0]===t).length;
  return h('div',{cls:'runner col'},h('h2',null,lv?R.title:'練習完成'),h('p',{cls:'big'},`${ok} / ${lv?did.length:R.ids.length}`),R.msg&&lv&&h('p',{cls:'note'},R.msg),jd>0&&h('p',null,`觀念判斷正確 ${jo} / ${jd} 題。`),h('p',null,ids.length?'沒全對的題目已放進錯題本。':ok?'做過的題目全部答對。':'這次沒有作答。'),h('div',{cls:'sheet'},(lv?did:R.ids).map((i,k)=>h('span',{cls:'bub '+(R.done[i]==='ok'?'ok':R.done[i]?'no':'')},k+1))),
   h('div',{cls:'row'},ids.length&&btn('重練沒全對的題目',()=>startP(ids.map(i=>Q.get(i)).filter(Boolean),99,'重練'),'pri'),btn(lv?'回到闖關':'返回',quit)))}
 if(!q){R.i++;return practiceRun()}
 const d=R.done[q.id],wrap=h('div',{cls:'runner'});
 if(R.on!==q.id){R.on=q.id;R.t1=Date.now()}
 const next=()=>{R.i++;R.msg='';studentView();scrollTo(0,0)};
 const finish=(a,sure)=>{R.a[q.id]=a;const f=log(q,a,{sure,sec:(Date.now()-R.t1)/1000});R.done[q.id]=f?'ok':'no';(R.sr??={})[q.id]=sure;if(lv)lvStep(R,f);studentView();scrollTo(0,0)};
 const sim=()=>{const z=similar(q,1,R.ids)[0];if(!z)return toast('沒有相近的題目');R.ids.splice(R.i+1,0,z.id);(R.sm??={})[z.id]=1;next()};
 const [s0]=lv?lvState(R.unit):[];
 ap(wrap,h('div',{cls:'runbar row'},h('b',null,lv?`${R.unit}　難度 ${s0.l}`:`第 ${R.i+1} / ${R.ids.length} 題`),R.sm?.[q.id]&&h('span',{cls:'tag',style:'background:var(--blue2);color:var(--blue)'},'類題'),h('span',{cls:'sp'}),btn('結束',()=>{if(Object.keys(R.done).length){R.end=1;studentView();scrollTo(0,0)}else quit()})));
 if(R.mode==='mix'&&!R.k[q.id]){ap(wrap,mixAsk(R,q));return wrap}
 if(d){const s=score(q,R.a[q.id]),g=R.sr?.[q.id],ok=d==='ok';
  ap(wrap,h('p',{cls:'note '+(ok?'':'bad'),style:'margin-bottom:10px;'+(ok?'background:var(--okb);color:var(--ok)':'')},h('b',null,ok?'答對了':s>0?'部分正確':'答錯了'),`，得 ${num(s)} / ${num(+q.points)} 分`,ok&&g===1?'。這題是猜的，會留在錯題本的「猜對的」，請看一次詳解。':!ok&&g===3?'。你很有把握卻寫錯，這種觀念最需要弄清楚。':''),
   lv&&R.msg&&h('p',{cls:'note',style:'margin-bottom:10px'},R.msg),
   R.k&&h('p',{cls:'note',style:'margin-bottom:10px'},R.k[q.id]===tagsOf(q)[0]?'觀念判斷正確：':'觀念判斷：你選「'+R.k[q.id]+'」，主要觀念是',h('b',null,tagsOf(q)[0])),
   !ok&&causeRow(q),card(q,{mode:'rev',a:R.a[q.id]}),tools(q,{onSim:sim}),
   h('div',{cls:'acts'},!ok&&!lv&&btn('再做一題類題',sim),btn(R.i+1<R.ids.length?'下一題':'看結果',next,'pri')))}
 else if(R.peek===q.id)ap(wrap,card(q,{mode:'rev'}),h('div',{cls:'acts'},h('span',{cls:'b'},'對照詳解，你寫得如何？'),btn('全對',()=>finish(+q.points),'pri'),btn('部分正確',()=>finish(+q.points/2)),btn('不會',()=>finish(0))));
 else{const H=hints(q,R.hn?.[q.id],k=>(R.hn??={})[q.id]=k),es=q.type==='essay';
  const go=es?[btn('寫完了，看詳解',()=>{R.peek=q.id;studentView();scrollTo(0,0)},'pri')]:SURE.map(([v,t],i)=>btn(t,()=>finish(R.a[q.id],v),i?'':'pri',{disabled:blank(q,R.a[q.id])}));
  ap(wrap,card(q,{mode:'do',a:R.a[q.id],onA:a=>{R.a[q.id]=a;if(!es)go.forEach(b=>b.disabled=blank(q,a))}}),H?.box||'',h('div',{cls:'acts sd'},!es&&h('span',{cls:'sub b'},'送出，這題我'),...go),h('div',{cls:'acts',style:'padding-top:0'},H?.b,btn('跳過',()=>{if(lv){const z=lvNext(R.unit,R.ids);if(z)R.ids.push(z.id)}next()})))}
 return wrap}
// 已選的條件數（單元、觀念另外算）
const nCond=()=>{const r=ST.r;return r.types.length+r.diffs.length+r.lit.length+(r.only?1:0)};
function clearCond(){const r=ST.r;for(const k of['unit','tag','diffs','types','lit'])r[k]=[];r.only=false}
function condPick(re,idle){const r=ST.r,id='r-cond',n=nCond(),qs=scope(spool()).filter(q=>!r.src?.length||r.src.includes(srcName(q)));
 const line=(t,k,L)=>h('div',null,h('p',{cls:'sub b'},t),h('div',{cls:'seg'},L.map(([v,x,c])=>chip(x,r[k].includes(v),()=>{tog(r[k],v);re()},c))));
 const d=h('details',{cls:'pickr',id,open:!!ST.o[id],on:{toggle:()=>{ST.o[id]=d.open}}},h('summary',null,h('span',{cls:'cut'},n?`已選 ${n} 個條件`:idle?'選條件':'全部條件')),
  h('div',{cls:'panel',on:{scroll:e=>{ST.o[id+'y']=e.target.scrollTop}}},h('div',{cls:'row'},chip('全部條件',!n,()=>{r.types=[];r.diffs=[];r.lit=[];r.only=false;re()}),h('span',{cls:'sub'},'可以複選'),h('span',{cls:'sp'}),h('button',{type:'button',cls:'done',on:{click:()=>{ST.o[id]=false;re()}}},'完成')),
   line('題型','types',Object.entries(TYPES)),line('難度','diffs',[1,2,3,4,5].map(x=>[x,x])),
   h('div',null,chip('只看還沒答對的',r.only,()=>{r.only=!r.only;re()}))));
 const y=ST.o[id+'y'];if(y&&ST.o[id])queueMicrotask(()=>{d.lastChild.scrollTop=y});
 return d}
function listView(qs){const r=ST.r,all=spool();
 const srcs=[...new Set(all.map(srcName))];r.src??=[];keep(r.src,srcs);
 const inS=q=>!r.src.length||r.src.includes(srcName(q)),base=qs.filter(inS);
 keep(r.unit,ALLU.filter(u=>base.some(q=>q.units.includes(u))));
 const inU=q=>!r.unit.length||q.units.some(u=>r.unit.includes(u)),inUnit=base.filter(inU);keep(r.tag,inUnit.flatMap(tagsOf));
 const R=rec().q,hit=q=>inS(q)&&inU(q)&&(!r.tag.length||tagsOf(q).some(t=>r.tag.includes(t)))&&(!r.diffs.length||r.diffs.includes(+q.diff))&&(!r.types.length||r.types.includes(q.type))&&(!r.lit.length||metaOf(q).l?.some(x=>r.lit.includes(x)))&&(!r.only||!R[q.id]?.ok||r.fresh?.includes(q.id));
 const L=r.src.length||r.unit.length||r.tag.length||nCond()?qs.filter(hit):[],V=L.slice(0,r.n),shown=[...new Set(L.map(srcName))],many=shown.length>1,out=noOut()?all.filter(hit).length-L.length:0;
 // r.fresh：剛評分的題目，就算選了「只看還沒答對的」也先留著看結果
 const re=()=>{r.n=20;r.fresh=null;studentView()};
 // 四個選單都還沒選：先不列題目
 const idle=!r.src.length&&!r.unit.length&&!r.tag.length&&!nCond();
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
  sum.replaceChildren(h('div',{cls:'read rs'},h('p',null,h('b',{style:'font-size:22px'},`得分 ${total(X)}`),h('span',{cls:'sub'},`　共 ${X.length} 題`)),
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
  const box=h('article',{id:'r-'+q.id,cls:'read t-'+q.type}),res=h('div',{cls:'vd'}),pa=es?h('div',{cls:'ans'},short(q)):null,sf=es?h('div',{cls:'row self'}):null,ps=h('div',{cls:'full q',hidden:true});
  // 選擇題、選填在原處作答和亮出答案；整份評分後在原處標出對錯
  const draw=()=>{const G1=!!r.g[q.id],n=card(q,{mode:es?'read':G1?'mark':on?'read':'do',grp:!same,src:many,reveal:on&&!G1,tap:true,a:r.a[q.id]??null,onA:a=>{r.a[q.id]=a;keepA();paint()}});
   if(c)c.replaceWith(n);else box.append(n);c=n;res.replaceChildren(...(G1&&!wait(q)?[verdict(q),!full(q,r.a[q.id])&&causeRow(q)].filter(Boolean):[]));key.setAttribute('aria-pressed',String(on));if(on&&!ps.firstChild&&q.solution)ps.append(solution(q));ps.hidden=!on||!q.solution;
   if(es){pa.hidden=!on&&!G1;sf.replaceChildren(...(G1?[h('b',null,'自己給分'),...Array.from({length:Math.floor(+q.points||0)+1},(_,i)=>chip(i,r.a[q.id]===i,()=>{self(q,i);draw();paint()}))]:[h('span',{cls:'sub'},'寫在紙上，整份評分後再對照答案給分。')]))}};
  const key=h('button',{type:'button',on:{click:()=>{on=!on;draw()}}},'答案'),H=hints(q),T=tools(q,{split:true});if(H){H.b.className='';H.b.style.cssText=''}
  draw();box.append(res,H?.box||'',h('div',{cls:'peek'},key,H?.b,T.row),pa||'',sf||'',T.pn,ps);return box};
 const view=h('div',{cls:'runner col',style:'width:100%'},
  h('div',{cls:'picks'},picker('r-src','試卷','份',srcG(qs),r.src,re,idle&&'sel'),picker('r-unit','單元','個',unitG(base),r.unit,re,idle&&'sel'),picker('r-tag','觀念','個',tagG(inUnit),r.tag,re,idle&&'sel'),condPick(re,idle)),
  !idle&&h('div',{cls:'rtool'},chip('顯示答案',r.ans,()=>{r.ans=!r.ans;studentView()}),h('button',{type:'button',cls:'chip drb','aria-pressed':String(drOn()),title:'顯示每題的難度',on:{click:drToggle}},'顯示難度'),chip('答案總表 ↓',false,()=>{const d=$('r-key');d.open=true;d.scrollIntoView({block:'start'})}),L.length>0&&typeof present==='function'&&h('button',{type:'button',cls:'chip pjb',on:{click:()=>present(L.map(q=>q.id),0,shown.length>2?`${shown[0]} 等 ${shown.length} 份`:shown.join('＋'))}},'投影上課')),
  (idle?qs:L).length>0&&h('div',{cls:'rnd'},h('span',{cls:'sub b'},'隨機練習'),[[5,'5 題'],[10,'10 題'],[20,'20 題'],[0,'全部']].map(([n,t])=>chip(t,false,()=>{const X=idle?qs:L;startP(X,n||X.length)}))),
  out>0&&h('p',{cls:'sub'},`已隱藏 ${out} 題舊課綱`),
  idle&&h('p',{cls:'note'},'先選試卷、單元、觀念或條件，題目就會列在這裡。也可以直接按「隨機練習」，從全部題目出題。'),
  !idle&&!L.length&&h('div',{cls:'note row'},h('span',null,'沒有符合的題目。'),h('span',{cls:'sp'}),btn('清除條件',()=>{if(r.unit.length||r.tag.length||nCond())clearCond();else r.src=[];re()})),
  L.length>0&&(shown.length>4||L.length>100)&&h('p',{cls:'sub'},`共 ${L.length} 題，來自 ${shown.length} 份試卷`),
  shown.length<=4&&L.length<=100&&shown.map(s=>h('div',null,many&&h('p',{cls:'sub b'},s),h('div',{cls:'sheet jump'},L.filter(q=>srcName(q)===s).map(q=>h('button',{type:'button','aria-label':'跳到第 '+q.no+' 題',on:{click:()=>jump(q)}},dots[q.id]=h('span',{cls:'bub t-'+q.type},q.no||'·')))))),
  sum,h('div',null,V.map(one)),
  V.length<L.length&&btn(`再顯示 20 題（還有 ${L.length-V.length} 題）`,()=>{const y=scrollY;r.n+=20;studentView();scrollTo(0,y)}),
  bar,!idle&&h('details',{id:'r-key',cls:'key'},h('summary',null,`答案總表（${L.length} 題）`),h('div',{cls:'keys'},L.map(q=>h('button',{type:'button',cls:q.type==='essay'?'wide':null,'aria-label':'回到第 '+q.no+' 題',on:{click:()=>jump(q)}},h('span',{cls:'bub t-'+q.type},q.no||'·'),h('span',null,many&&h('span',{cls:'sub',style:'display:block'},srcName(q)),short(q)))))));paint();return view}
/* 模擬考 */
function mockSetup(){const m=ST.m,qs=spool();if(!qs.length)return none();
 const papers=[...new Set(qs.map(srcName))];if(!Array.isArray(m.paper)){m.paper=[papers[0]];m.paper.auto=true}keep(m.paper,papers);keep(m.src,papers);if(m.auto)m.min=m.way==='paper'?Math.min(300,m.paper.reduce((s,x)=>s+(KINDS.indexOf(kindOf({exam:x}))%2?80:100),0)||100):100;
 const inP=q=>m.paper.includes(srcName(q)),base=qs.filter(q=>!m.src.length||m.src.includes(srcName(q)));
 const bl=blocks((m.way==='mix'?scope(base):base).filter(q=>!m.units.length||q.units.some(u=>m.units.includes(u)))),gr=bl.filter(b=>b[0].group),sg=bl.filter(b=>!b[0].group).flat();
 const av=k=>k==='group'?gr.length:sg.filter(q=>q.type===k).length;
 const pick=()=>{if(m.way==='paper')return qs.filter(inP);
  return[...['single','multi','fill','essay'].flatMap(k=>mix(sg.filter(q=>q.type===k)).slice(0,m.cnt[k])),...mix(gr.slice()).slice(0,m.cnt.group).flat()]};
 const n=m.way==='paper'?qs.filter(inP).length:['single','multi','fill','essay','group'].reduce((s,k)=>s+Math.min(m.cnt[k],av(k)),0);
 const saved=store.get('mock'),r=rec();
 return h('div',{cls:'two'},h('div',{cls:'col'},h('h2',null,'開始一份模擬考'),
   saved&&h('div',{cls:'note row'},h('span',null,`「${saved.title}」還沒交卷。`),btn('繼續作答',()=>{ST.m.run=saved;studentView()},'pri'),btn('放棄',()=>{store.set('mock',null);studentView()})),
   h('div',{cls:'seg'},chip('整份試卷',m.way==='paper',()=>{m.way='paper';studentView()}),chip('自動組卷',m.way==='mix',()=>{m.way='mix';studentView()})),
   m.way==='paper'?picker('m-paper','試卷','份',srcG(qs),m.paper,studentView,true):
   [h('div',{cls:'picks'},picker('m-src','試卷','份',srcG(qs),m.src,studentView),picker('m-unit','單元','個',unitG(base),m.units,studentView)),h('div',{cls:'grid'},[['single','單選'],['multi','多選'],['fill','選填'],['essay','非選'],['group','題組']].map(([k,t])=>field(`${t}（有 ${av(k)}）`,h('input',{type:'number',id:'m-'+k,min:0,max:99,value:m.cnt[k],on:{change:e=>{m.cnt[k]=Math.max(0,+e.target.value||0);studentView()}}}))))],
   m.way==='mix'&&h('div',null,outBtn()),
   field('作答時間（分鐘）',h('input',{type:'number',id:'m-min',min:1,max:300,value:m.min,on:{change:e=>{m.auto=false;m.min=Math.max(1,+e.target.value||100)}}})),
   h('p',{cls:'sub'},'學測一份 100 分鐘，分科一份 80 分鐘；選幾份試卷，時間會自動加成，也可以自己改。多選依學測規則給部分分數，選填要全對才給分。'),
   chip('配速提醒',m.pace!==false,()=>{m.pace=m.pace===false;studentView()}),
   btn(n?`開始計時作答（${n} 題）`:m.way==='paper'&&!m.paper.length?'請先選試卷':'沒有題目',()=>{const L=pick();ST.m.run={title:m.way!=='paper'?'自動組卷':m.paper.length>2?`${m.paper[0]} 等 ${m.paper.length} 份`:m.paper.join('＋'),ids:L.map(q=>q.id),i:0,a:{},flag:{},t0:Date.now(),end:Date.now()+m.min*6e4,min:m.min,pace:m.pace!==false};store.set('mock',ST.m.run);studentView();scrollTo(0,0)},'pri',{disabled:!n})),
  h('div',{cls:'col'},h('h2',null,'過去的成績'),r.exams.length?r.exams.slice().reverse().slice(0,12).map(e=>h('div',{cls:'bar'},h('span',null,e.title,h('span',{cls:'sub',style:'display:block'},ago(e.t))),h('i',null,h('b',{style:`width:${100*e.s/(e.f||1)}%`})),h('span',null,`${num(e.s)} / ${num(e.f)}`))):h('p',{cls:'sub'},'交卷後，分數會記在這支手機上。')))}
let tick;
function mockRun(){const R=ST.m.run,q=Q.get(R.ids[R.i]),save=()=>store.set('mock',R);clearInterval(tick);
 if(R.on!==R.ids[R.i])spend(R,R.ids[R.i]);const pc=R.pace?h('div',{cls:'pc'}):null,PC=R.pace&&pace(R);
 const ck=h('span',{cls:'clock',role:'timer'}),upd=()=>{const s=Math.max(0,Math.round((R.end-Date.now())/1000));
  if(pc){const ex=PC.at(R.min*60-s),dn=R.ids.filter(i=>{const z=Q.get(i);return z&&(z.type==='essay'?(R.sec?.[i]||0)>40:!blank(z,R.a[i]))}).length,lag=ex-dn,me=(R.sec?.[R.on]||0)+(Date.now()-R.t1)/1000,li=PC.one(R.i);pc.className='pc'+(lag>=3?' lag':'');pc.textContent=(lag>=3?`比建議進度慢 ${lag} 題，卡住的先標記跳過`:`建議寫完 ${ex} 題，已寫 ${dn} 題`)+`・本題 ${me/60|0}:${String(me%60|0).padStart(2,'0')}`+(me>li*1.8?'，已經太久':'')}
  ck.textContent=`${s/60|0}:${String(s%60).padStart(2,'0')}`;ck.classList.toggle('low',s<300);if(!s&&ST.m.run===R){clearInterval(tick);submitMock();toast('時間到，已自動交卷')}};
 tick=setInterval(upd,1000);setTimeout(upd);
 const sheet=h('div',{cls:'sheet'}),paint=()=>sheet.replaceChildren(...R.ids.map((id,k)=>{const z=Q.get(id);return h('button',{type:'button','aria-label':`第 ${k+1} 題`,on:{click:()=>{R.i=k;save();studentView()}}},h('span',{cls:'bub'+(z?' t-'+z.type:'')+(z&&z.type!=='essay'&&!blank(z,R.a[id])?' on':'')+(R.flag[id]?' doubt':'')+(k===R.i?' cur':'')},k+1))}));paint();setTimeout(()=>{const c=sheet.querySelector('.cur');if(c)sheet.scrollLeft=c.offsetLeft-sheet.clientWidth/2});
 const left=()=>R.ids.filter(i=>{const z=Q.get(i);return z&&z.type!=='essay'&&blank(z,R.a[i])}).length;
 return h('div',{cls:'runner'},h('div',{cls:'runbar'},h('div',{cls:'row'},ck,h('span',{cls:'sub'},R.title),h('span',{cls:'sp'}),btn('暫時離開',()=>{clearInterval(tick);spend(R,'');save();ST.m.run=null;studentView()}),sure('交卷',left()?`還有 ${left()} 題空白，確定？`:'確定交卷？',submitMock,'pri')),pc,sheet),
  q?card(q,{mode:'do',a:R.a[q.id],onA:a=>{R.a[q.id]=a;save();paint()}}):h('p',null,'這題已從題庫移除。'),
  h('div',{cls:'acts'},btn('上一題',()=>{R.i--;save();studentView();scrollTo(0,0)},'',{disabled:!R.i}),btn('下一題',()=>{R.i++;save();studentView();scrollTo(0,0)},'pri',{disabled:R.i>=R.ids.length-1}),q&&btn(R.flag[q.id]?'取消標記':'標記，等等再看',()=>{R.flag[q.id]=!R.flag[q.id];save();studentView()},'warn')))}
function submitMock(){clearInterval(tick);const R=ST.m.run;if(!R)return;spend(R,'');const L=R.ids.map(i=>Q.get(i)).filter(Boolean),r=rec();
 for(const q of L)if(q.type!=='essay')log(q,R.a[q.id],{sec:R.sec?.[q.id]||0});
 const e={t:Date.now(),title:R.title,s:0,f:L.reduce((s,q)=>s+(+q.points||0),0)};r.exams.push(e);if(r.exams.length>60)r.exams.shift();
 ST.m.done={...R,used:Math.min(R.min*60,Math.round((Date.now()-R.t0)/1000)),k:r.exams.length-1,self:{}};ST.m.run=null;store.set('mock',null);ST.tab='mock';tally();studentView();scrollTo(0,0)}
function tally(){const D=ST.m.done,L=D.ids.map(i=>Q.get(i)).filter(Boolean);D.s=L.reduce((s,q)=>s+score(q,q.type==='essay'?D.self[q.id]:D.a[q.id]),0);D.f=L.reduce((s,q)=>s+(+q.points||0),0);const e=rec().exams[D.k];if(e){Object.assign(e,result(L,q=>q.type==='essay'?D.self[q.id]:D.a[q.id]));saveRec()}}
const rate=(L,get)=>{const m={};for(const q of L)for(const u of q.units){const x=m[u]??=[0,0];const[s,f]=get(q);x[0]+=s;x[1]+=f}return Object.entries(m).map(([u,[s,f]])=>({u,s,f,r:f?s/f:0})).sort((a,b)=>a.r-b.r)};
const bars=(rs,txt)=>rs.map(x=>h('div',{cls:'bar'+(x.r<.6?' low':'')},h('span',null,x.u,x.k>0&&h('span',{cls:'sub',style:'display:inline-block;margin-left:6px;color:var(--no)'},`錯 ${x.k} 題`)),h('i',null,h('b',{style:`width:${x.r*100}%`})),h('span',null,txt(x))));
// 一次評分的結果：得分、錯題、各單元得分；還沒給分的非選題先不算進單元
function result(L,av){const o={s:0,f:0,w:[],u:{},p:0};for(const q of L){const P=+q.points||0,a=av(q);o.f+=P;if(q.type==='essay'&&a==null){o.p++;continue}const s=score(q,a);o.s+=s;if(!full(q,a))o.w.push(q.id);for(const u of q.units){const x=o.u[u]??=[0,0];x[0]+=s;x[1]+=P}}return o}
function addExam(e){const X=rec().exams;X.push(e);if(X.length>60)X.shift();saveRec()}
function mockDone(){const D=ST.m.done,L=D.ids.map(i=>Q.get(i)).filter(Boolean),av=q=>q.type==='essay'?D.self[q.id]:D.a[q.id];
 const graded=L.filter(q=>q.type!=='essay'||D.self[q.id]!=null),us=rate(graded,q=>[score(q,av(q)),+q.points]),weak=us.filter(x=>x.r<.6).slice(0,3),wait=L.length-graded.length;
 return h('div',{cls:'col',style:'gap:26px'},h('div',{cls:'two'},h('div',{cls:'col'},h('h2',null,D.title+'　成績'),h('p',{cls:'big'},num(D.s),h('span',{style:'font-size:.4em'},` / ${num(D.f)} 分`)),h('p',{cls:'sub'},`作答時間 ${D.used/60|0} 分 ${D.used%60} 秒`),wait?h('p',{cls:'note warn'},`還有 ${wait} 題非選題要自己給分，請展開下方題目。`):null,
   weak.length?h('p',null,'先補強：',h('b',null,weak.map(x=>x.u).join('、'))):h('p',null,'各單元得分率都在六成以上。'),
   h('div',{cls:'row'},weak.length?btn('練習弱點單元',()=>{clearCond();Object.assign(ST.r,{src:[],unit:weak.map(x=>x.u),way:'list',n:20,fresh:null});ST.tab='practice';ST.m.done=null;studentView();scrollTo(0,0)},'pri'):null,btn('回到模擬考',()=>{ST.m.done=null;studentView()}))),
   h('div',null,h('h2',{style:'margin-bottom:8px'},'各單元得分率'),bars(us,x=>`${num(x.s)} / ${num(x.f)}`)),slow(D,L)),
  h('div',null,h('h2',{style:'margin-bottom:8px'},'逐題檢討'),L.map((q,k)=>{const a=av(q),u=q.type==='essay'&&D.self[q.id]==null,ok=!u&&full(q,a);
   const d=h('details',{cls:'rev',on:{toggle:()=>{if(d.open&&!d.dataset.f){d.dataset.f=1;d.append(h('div',{style:'padding:6px 0 18px'},!ok&&!u&&causeRow(q),card(q,{mode:'rev',a,extra:q.type==='essay'&&h('div',{cls:'row',style:'margin-top:12px;font-family:"Noto Sans TC",sans-serif'},h('b',null,'自己給分'),Array.from({length:+q.points+1},(_,i)=>chip(i,D.self[q.id]===i,()=>{const first=D.self[q.id]==null;D.self[q.id]=i;if(first)log(q,i);else{const x=rec().q[q.id];if(x){x.last=i>=+q.points?1:0;x.ok=Math.max(x.ok,x.last)}}tally();studentView()})))}),tools(q)))}}}},
    h('summary',null,h('span',{cls:'bub '+(u?'':ok?'ok':'no')},k+1),h('span',{cls:'sp'},q.concepts||q.units.join('、')),h('span',{cls:'sub'},D.sec?.[q.id]>=1&&`${mmss(D.sec[q.id])}　`,u?'待給分':`${num(score(q,a))} / ${num(+q.points)}`)));return d})))}
// 花最多時間卻沒全對的題目
function slow(D,L){const P=D.sec&&pace(D),S=L.map((q,i)=>[q,D.sec?.[q.id]||0,P?P.one(i):0]).filter(x=>x[1]>x[2]*1.5&&x[1]>90).sort((a,b)=>b[1]-a[1]).slice(0,5);return S.length?h('div',null,h('h2',{style:'margin-bottom:8px'},'花太多時間的題目'),S.map(([q,s,o])=>h('p',null,h('b',null,`第 ${D.ids.indexOf(q.id)+1} 題`),`　${mmss(s)}（建議 ${mmss(o)}以內）${full(q,q.type==='essay'?D.self[q.id]:D.a[q.id])?'':'，而且沒有全對'}`))):null}
/* 錯題本 */
function wrongView(){const r=rec(),P=pool(),X={bad:P.filter(q=>r.q[q.id]&&!r.q[q.id].last),luck:P.filter(q=>r.q[q.id]?.last&&r.q[q.id].g),fav:P.filter(q=>r.f[q.id]||r.m[q.id])},wm=ST.o.wm||'bad',W=X[wm];
 const top=h('div',{cls:'ktabs w3',role:'group','aria-label':'錯題本分類'},[['bad','錯題'],['luck','猜對的'],['fav','收藏與筆記']].map(([k,t])=>h('button',{type:'button','aria-pressed':String(wm===k),on:{click:()=>{ST.o.wm=k;ST.o.wu='';ST.o.wc=null;studentView()}}},t,h('small',null,`${X[k].length} 題`))));
 if(!W.length)return h('div',{cls:'col'},top,h('div',{cls:'empty'},h('h2',null,{bad:'錯題本是空的',luck:'沒有猜對的題目',fav:'還沒有收藏或筆記'}[wm]),h('p',null,{bad:'沒有全對的題目會自動收進來，重練答對後就會移除。',luck:'作答時選「用猜的」而且答對，題目會放在這裡；下次有把握地答對就會移除。',fav:'看詳解時按「收藏」或「寫筆記」，題目就會出現在這裡。'}[wm])));
 const us=ALLU.map(u=>[u,W.filter(q=>q.units.includes(u)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);if(!us.some(x=>x[0]===ST.o.wu))ST.o.wu='';
 const cs=CAUSE.map((t,i)=>[t,i,W.filter(q=>r.c[q.id]===i).length]).filter(x=>x[2]);if(!cs.some(x=>x[1]===ST.o.wc))ST.o.wc=null;
 const u=ST.o.wu,c=ST.o.wc,L=W.filter(q=>(!u||q.units.includes(u))&&(c==null||r.c[q.id]===c)),go=L=>startP(L,L.length,wm==='fav'?'收藏練習':'錯題重練');
 return h('div',{cls:'col'},top,h('div',{cls:'row'},h('h2',null,(u||c!=null?[u,c!=null&&CAUSE[c]].filter(Boolean).join('・')+'：':'')+`${L.length} 題`),h('span',{cls:'sp'}),L.length>0&&btn(L.length<W.length?'練這些題目':'全部練習',()=>go(L),'pri')),
  h('div',null,h('p',{cls:'sub b',style:'margin-bottom:4px'},'單元'),h('div',{cls:'seg'},chip('全部',!u,()=>{ST.o.wu='';studentView()},W.length),us.map(([x,n])=>chip(x,x===u,()=>{ST.o.wu=x;studentView()},n)))),
  cs.length>0&&h('div',null,h('p',{cls:'sub b',style:'margin-bottom:4px'},'錯誤原因'),h('div',{cls:'seg'},chip('全部',c==null,()=>{ST.o.wc=null;studentView()}),cs.map(([t,i,n])=>chip(t,c===i,()=>{ST.o.wc=i;studentView()},n)))),
  h('div',{cls:'list'},L.map(q=>h('button',{type:'button',cls:'item',on:{click:()=>go([q])}},h('span',{cls:'bub '+(wm==='bad'?'no':'t-'+q.type),style:'display:grid'},q.no||'·'),h('span',null,h('b',null,tagsOf(q).join('、')||q.concepts||'未填觀念'),h('span',{cls:'sub'},srcName(q),h('span',{cls:'dr'},'・難度 '+q.diff),r.c[q.id]!=null&&'・'+CAUSE[r.c[q.id]]),r.m[q.id]&&h('span',{cls:'nt'},r.m[q.id])),r.q[q.id]&&h('span',{cls:'sub'},`練過 ${r.q[q.id].n} 次`)))))}
// 每次評分的紀錄：展開看錯題和單元
function examLog(X){return X.slice().reverse().map(e=>{const w=(e.w||[]).map(i=>Q.get(i)).filter(Boolean),us=Object.entries(e.u||{}).map(([u,[s,f]])=>({u,s,f,r:f?s/f:0,k:w.filter(q=>q.units.includes(u)).length})).sort((a,b)=>a.r-b.r);
 const d=h('details',{cls:'rev',on:{toggle:()=>{if(d.open&&!d.dataset.f){d.dataset.f=1;d.append(h('div',{cls:'col',style:'padding:2px 0 14px'},!e.w?h('p',{cls:'sub'},'這次沒有錯題明細。'):[e.p>0&&h('p',{cls:'sub'},`有 ${e.p} 題非選還沒給分。`),
   w.length?h('div',null,h('p',{cls:'sub b'},`錯題 ${w.length} 題`),h('div',{cls:'sheet jump'},w.map(q=>h('button',{type:'button','aria-label':'重練 '+label(q),title:label(q),on:{click:()=>startP([q],1,'錯題重練')}},h('span',{cls:'bub no'},q.no||'·'))))):h('p',null,'沒有錯題。'),
   us.length>0&&h('div',null,h('p',{cls:'sub b'},'各單元得分'),bars(us,x=>`${num(x.s)} / ${num(x.f)}`)),w.length>0&&h('div',null,btn('重練這份的錯題',()=>startP(w,w.length,'錯題重練')))]))}}}},
  h('summary',null,h('span',{cls:'sp'},e.title,h('span',{cls:'sub',style:'display:block;font-weight:400'},ago(e.t)+(w.length?`・錯 ${w.length} 題`:''))),h('span',{style:'white-space:nowrap'},`${num(e.s)} / ${num(e.f)}`)));return d})}
/* 成果 */
const enc=o=>'QB1.'+btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)),c=>String.fromCharCode(c)).join('')),dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.trim().replace(/^QB1\./,'')),c=>c.charCodeAt(0))));
function progView(){const v=ST.o.pv||'sum',T=[['sum','成果'],['trend','進步曲線'],['plan','讀書計畫']];
 return h('div',{cls:'col'},h('div',{cls:'ktabs w3',role:'group','aria-label':'學習成果'},T.map(([k,t])=>h('button',{type:'button','aria-pressed':String(v===k),on:{click:()=>{ST.o.pv=k;studentView()}}},t))),
  v==='trend'?trendView(rec()):v==='plan'?planView(rec(),{onStart:({units,n,mock})=>{if(mock){ST.tab='mock';ST.m.way='paper';studentView();return scrollTo(0,0)}const L=scope(spool()).filter(q=>q.units.some(u=>units.includes(u))),R=rec(),F=L.filter(q=>!R.q[q.id]?.last);startP(F.length>=n?F:L,n,'讀書計畫：'+(units.length>2?units[0]+' 等':units.join('、')))}}):sumView())}
/* 考點統計：點考點後列出題目，可以練習或投影 */
function freqTab(){const k=ST.pick,L=k?k.ids.map(i=>Q.get(i)).filter(Boolean):[];
 return h('div',{cls:'col'},k&&h('div',{id:'pk',cls:'read rs'},h('div',{cls:'row'},h('h3',null,`${k.title}（${L.length} 題）`),h('span',{cls:'sp'}),btn('關閉',()=>{ST.pick=null;studentView()})),h('div',{cls:'row'},btn('練習這些題目',()=>startP(L,L.length,k.title,true),'pri'),typeof present==='function'&&btn('投影上課',()=>present(L.map(q=>q.id),0,k.title),'pjb')),h('div',{cls:'list',style:'max-height:300px;overflow:auto'},L.map((q,i)=>h('button',{type:'button',cls:'item',on:{click:()=>startP([q],1,k.title)}},h('span',{cls:'bub t-'+q.type,style:'display:grid'},q.no||'·'),h('span',null,h('b',null,tagsOf(q).join('、')||q.concepts),h('span',{cls:'sub'},srcName(q),h('span',{cls:'dr'},'・難度 '+q.diff))))))),
  freqView({onPick:x=>{ST.pick=x;studentView();$('pk')?.scrollIntoView({block:'start'})}}))}
function sumView(){const r=rec(),qs=pool(),got=qs.filter(q=>r.q[q.id]?.ok),done=qs.filter(q=>r.q[q.id]);if(!qs.length)return none();
 const us=rate(done,q=>[r.q[q.id].ok,r.q[q.id].n]),ta=h('textarea',{id:'bk-in',placeholder:'貼上備份碼','aria-label':'備份碼'}),out=h('textarea',{id:'bk-out',readonly:'',rows:2,'aria-label':'我的備份碼'});out.value=enc({...r,h:r.h.slice(-600)});
 return h('div',{cls:'col',style:'gap:28px'},h('div',null,h('h2',null,'答對過的題目'),h('p',{cls:'big',style:'margin-block:8px 14px'},got.length,h('span',{style:'font-size:.4em'},` / ${qs.length} 題`)),
   srcKinds(qs).filter(g=>g[1].length).map(([k,P])=>h('div',null,h('h3',null,k),P.map(([s])=>h('div',{style:'margin-bottom:10px'},h('p',{cls:'sub b'},s),h('div',{cls:'sheet',style:'gap:7px'},qs.filter(q=>srcName(q)===s).map(q=>{const x=r.q[q.id];return h('span',{cls:'bub t-'+q.type+(x?.ok?' on':x?' no':''),title:label(q)},q.no||'·')})))))),h('p',{cls:'sub'},'實色：答對過。紅色：練過但還沒答對。淡色：還沒練。')),
  r.exams.length>0&&h('div',null,h('h2',{style:'margin-bottom:8px'},'評分紀錄'),examLog(r.exams)),
  h('div',{cls:'two'},h('div',null,h('h2',{style:'margin-bottom:8px'},'各單元答對率'),us.length?bars(us,x=>`${x.s} / ${x.f} 次`):h('p',{cls:'sub'},'練習之後，最弱的單元會排在最上面。')),
   causeStat(),h('div',{cls:'col'},h('h2',null,'備份紀錄'),h('p',{cls:'sub'},'紀錄只存在這支手機。換手機前複製備份碼，到新手機貼上還原。'),out,btn('複製備份碼',async()=>{try{await navigator.clipboard.writeText(out.value);toast('已複製備份碼')}catch{out.focus();out.select();toast('請長按選取後複製')}}),ta,
    h('div',{cls:'row'},btn('還原',()=>{try{const o=dec(ta.value);if(!o||typeof o.q!=='object'||!Array.isArray(o.exams))throw 0;for(const k in o.q){const x=o.q[k],y=r.q[k];if(!y||(x.t||0)>(y.t||0))r.q[k]={n:+x.n||0,ok:+x.ok||0,last:x.last?1:0,t:+x.t||0,...(x.g?{g:1}:{})}}
      const hs=new Set(r.h.map(x=>x[0]+x[1]));if(Array.isArray(o.h))for(const x of o.h)if(Array.isArray(x)&&!hs.has(x[0]+x[1]))r.h.push([+x[0]||0,String(x[1]),+x[2]||0,+x[3]||0,+x[4]||0]);r.h.sort((a,b)=>a[0]-b[0]);
      for(const k in o.c||{})r.c[k]??=+o.c[k]||0;for(const k in o.f||{})r.f[k]=1;for(const k in o.m||{})r.m[k]??=String(o.m[k]);for(const k in o.lv||{})r.lv[k]??={l:+o.lv[k].l||1,s:0,x:0,...(o.lv[k].d?{d:1}:{})};if(o.plan&&!r.plan)r.plan=o.plan;
      const have=new Set(r.exams.map(e=>e.t));for(const e of o.exams)if(!have.has(e.t))r.exams.push({t:+e.t||0,title:String(e.title),s:+e.s||0,f:+e.f||0,p:+e.p||0,...(Array.isArray(e.w)?{w:e.w.map(String),u:Object.fromEntries(Object.entries(e.u||{}).map(([k,v])=>[k,[+v?.[0]||0,+v?.[1]||0]]))}:{})});r.exams.sort((a,b)=>a.t-b.t);saveRec();studentView();toast('已還原紀錄')}catch{toast('備份碼不完整，請重新複製整段')}}),
     h('span',{cls:'sp'}),sure('清除全部紀錄','確定清除？',()=>{const old=ST.rec;ST.rec={q:{},exams:[],h:[],c:{},f:{},m:{},lv:{}};saveRec();studentView();toast('已清除紀錄',()=>{ST.rec=old;saveRec();studentView()})},'bad')))))}
