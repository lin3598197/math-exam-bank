/* 學習輔助：觀念標籤、提示、把握度、錯因、類題、闖關、筆記 */
const CAUSE=['觀念不懂','不會下手','計算錯誤','看錯題目','時間不夠'];
const SURE=[[3,'很確定'],[2,'不太確定'],[1,'用猜的']];
const LIT=['生活','跨科','閱讀'];
const tagsOf=q=>metaOf(q).g||[];
const chapOf=q=>{const m=metaOf(q);if(m._c)return m._c;const g=tagsOf(q).map(t=>TAGC.get(t)?.k).filter(Boolean);return m._c=g.length?[...new Set(g)]:q.units.map(u=>CHAPS.find(c=>c.u===u)?.k).filter(Boolean)};
store.set('prog',null);
/* 標籤列：顯示在詳解附近 */
const tagRow=q=>{const g=tagsOf(q),m=metaOf(q);return g.length||m.o?h('div',{cls:'tgs'},g.map(t=>h('span',null,t)),m.o&&m.o[0]!=='ok'&&h('span',{cls:'old',title:m.o[1]},m.o[0]==='out'?'現行課綱不考':'高三才學')):null};
/* 分層提示 */
function hints(q,n=0,on){const H=metaOf(q).h;if(!H?.length)return null;let k=n;const box=h('div',{cls:'hint',hidden:!k});
 const b=h('button',{type:'button',cls:'btn hb',on:{click:()=>{k=Math.min(H.length,k+1);on?.(k);draw()}}});
 const draw=()=>{box.hidden=!k;box.replaceChildren(...H.slice(0,k).map((t,i)=>h('p',null,h('b',null,i?'關鍵式':'方向'),h('span',null,tex(t)))));b.hidden=k>=H.length;b.textContent=k?'再提示':'提示'};draw();return{box,b}}
/* 錯因 */
function causeRow(q,re){const r=rec(),box=h('div',{cls:'cz'});const draw=()=>box.replaceChildren(h('span',{cls:'sub b'},'錯在哪裡？'),h('div',{cls:'seg'},CAUSE.map((t,i)=>chip(t,r.c[q.id]===i,()=>{if(r.c[q.id]===i)delete r.c[q.id];else r.c[q.id]=i;saveRec();draw();re?.()}))));draw();return box}
/* 「承上題」的題目單獨出沒有意義，只在整組出題時出現 */
const solo=q=>!q.group||!all().some(z=>z.group===q.group&&(+z.order||0)<(+q.order||0));
/* 類題：同主要觀念、難度相近、還沒答對的優先 */
function similar(q,n=1,skip=[]){const g=tagsOf(q),r=rec(),S=new Set([q.id,...skip]);
 const C=spool().filter(z=>!S.has(z.id)&&(!z.group||z.group!==q.group)&&z.type!=='essay'&&solo(z)).map(z=>{const y=tagsOf(z);let s=g.length&&y.length?(y[0]===g[0]?4:0)+(g.slice(1).filter(t=>y.includes(t)).length)*1.5+(y.includes(g[0])&&y[0]!==g[0]?2.5:0)+(g.includes(y[0])&&y[0]!==g[0]?1:0):z.units[0]===q.units[0]?1:0;
  if(s<1)return null;s-=Math.abs(z.diff-q.diff)*.7;if(z.type===q.type)s+=.4;const x=r.q[z.id];if(x?.last)s-=2;else if(x)s-=.3;return[s+Math.random()*.5,z]}).filter(Boolean).sort((a,b)=>b[0]-a[0]);
 return C.slice(0,n).map(x=>x[1])}
/* 收藏：放在題號那一排的最後面 */
function favBtn(q){const r=rec(),b=h('button',{type:'button',cls:'favb',on:{click:()=>{if(r.f[q.id])delete r.f[q.id];else r.f[q.id]=1;saveRec();draw()}}}),draw=()=>{const on=!!r.f[q.id];b.setAttribute('aria-pressed',String(on));b.textContent=on?'已收藏':'收藏'};draw();return b}
/* 工具列：筆記、類題、另一種解法 */
function tools(q,{onSim,sim=true,split=false}={}){const r=rec(),m=metaOf(q),pn=h('div',{cls:'tp',hidden:true}),row=split?h('span',{style:'display:contents'}):h('div',{cls:'tl'});let cur='',T;
 const show=(k,mk)=>{if(cur===k){cur='';pn.hidden=true}else{cur=k;pn.replaceChildren(mk());pn.hidden=false}draw()};
 const b=(t,k,fn,on)=>h('button',{type:'button','aria-pressed':String(!!on),'aria-expanded':k?String(cur===k):null,on:{click:fn}},t);
 const draw=()=>row.replaceChildren(...[
  b('筆記','n',()=>show('n',()=>h('textarea',{'aria-label':'筆記',placeholder:'用一句話記下這題的重點',value:r.m[q.id]||'',on:{input:e=>{const v=e.target.value.trim();if(v)r.m[q.id]=v;else delete r.m[q.id];clearTimeout(T);T=setTimeout(saveRec,300)},blur:()=>{saveRec()}}})),cur==='n'),
  sim&&b('類題','',()=>{if(onSim)return onSim();const L=similar(q,3);L.length?startP(L,L.length,'類題練習',true):toast('沒有相近的題目')}),
  m.s2&&b('另解','s',()=>show('s',()=>two2(q)),cur==='s')].filter(Boolean));
 draw();return split?{row,pn}:h('div',{cls:'tw'},row,pn)}
const stepsOf=s=>h('ol',null,s.split('\n').filter(x=>x.trim()).map(x=>h('li',null,tex(x))));
function two2(q){const s=metaOf(q).s2;return h('div',{cls:'s2'},h('div',null,h('h4',null,s.m||'解法一'),stepsOf(q.solution)),h('div',null,h('h4',null,s.t),stepsOf(s.s)))}
/* 刷題目的兩種方式 */
const WAYS={list:'選題',lv:'闖關'};
const wayTabs=()=>h('div',{cls:'ktabs way',role:'group','aria-label':'出題方式'},Object.entries(WAYS).map(([k,t])=>h('button',{type:'button','aria-pressed':String((ST.r.way==='lv'?'lv':'list')===k),on:{click:()=>{ST.r.way=k;studentView();scrollTo(0,0)}}},t)));
/* 分級闖關：連對 3 題升級，連錯 2 題降級 */
const lvPool=u=>spool().filter(q=>q.units[0]===u&&q.type!=='essay'&&solo(q));
const lvOf=L=>[1,2,3,4,5].filter(d=>L.some(q=>+q.diff===d));
function lvState(u){const r=rec(),ls=lvOf(lvPool(u)),s=r.lv[u]??={l:ls[0]||1,s:0,x:0};if(ls.length&&!ls.includes(s.l))s.l=ls.find(d=>d>=s.l)||ls.at(-1);return[s,ls]}
function lvNext(u,skip){const[s]=lvState(u),r=rec();const L=mix(lvPool(u).filter(q=>+q.diff===s.l&&!skip.includes(q.id)));return L.sort((a,b)=>(r.q[a.id]?.ok?1:0)-(r.q[b.id]?.ok?1:0)||(r.q[a.id]?.t||0)-(r.q[b.id]?.t||0))[0]}
function lvSetup(qs){const us=ALLU.filter(u=>qs.some(q=>q.units[0]===u&&q.type!=='essay'));
 return h('div',{cls:'col'},
  h('div',{cls:'lvs'},us.map(u=>{const[s,ls]=lvState(u);return h('button',{type:'button',cls:s.d?'dn':'',on:{click:()=>{const q=lvNext(u,[]);if(!q)return toast('這個單元目前沒有題目');ST.p.run={mode:'lv',unit:u,ids:[q.id],i:0,a:{},done:{},title:'闖關：'+u};studentView();scrollTo(0,0)}}},h('b',null,u),h('span',{cls:'lvb'},[1,2,3,4,5].map(d=>h('i',{cls:!ls.includes(d)?'na':s.d||d<s.l?'on':d===s.l?'cur':''}))),h('small',null,s.d?'已通關':`難度 ${s.l}${s.s?`・連對 ${s.s}`:''}`))})))}
function lvStep(R,ok){const[s,ls]=lvState(R.unit),i=ls.indexOf(s.l);R.msg='';
 if(ok){s.s++;s.x=0;if(s.s>=3){s.s=0;if(i>=ls.length-1){s.d=1;R.msg=`「${R.unit}」通關，最高難度已連對 3 題。`}else{s.l=ls[i+1];R.msg=`連對 3 題，升到難度 ${s.l}。`}}else R.msg=`再連對 ${3-s.s} 題${i>=ls.length-1?'就通關':'升級'}。`}
 else{s.x++;s.s=0;if(s.x>=2&&i>0){s.l=ls[i-1];s.x=0;R.msg=`先回到難度 ${s.l} 把基礎補穩。`}else R.msg='連對重新計算，看完詳解再試一題。'}
 saveRec();const q=lvNext(R.unit,R.ids);if(q)R.ids.push(q.id)}
/* 錯因統計 */
function causeStat(){const r=rec(),n=CAUSE.map((_,i)=>Object.values(r.c).filter(x=>x===i).length),s=n.reduce((a,b)=>a+b,0);if(!s)return null;const tip=['先回到觀念，再做同觀念的簡單題。','練習時先看「方向」提示，再自己往下寫。','計算過程寫完整，每一步檢查正負號。','圈出題目問什麼，以及關鍵條件。','先寫有把握的題目，卡住的先跳過，最後再回來。'],k=n.indexOf(Math.max(...n));
 return h('div',null,h('h2',{style:'margin-bottom:8px'},'錯誤原因'),n.map((x,i)=>[CAUSE[i],x]).sort((a,b)=>b[1]-a[1]).map(([t,x])=>h('div',{cls:'bar'},h('span',null,t),h('i',null,h('b',{style:`width:${100*x/s}%`})),h('span',null,`${x} 題`))),h('p',{cls:'note',style:'margin-top:8px'},`最常見的是「${CAUSE[k]}」。${tip[k]}`))}
