/* 學習輔助：觀念標籤、提示、收藏與筆記、闖關 */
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
/* 「承上題」的題目單獨出沒有意義，只在整組出題時出現 */
const solo=q=>!q.group||!all().some(z=>z.group===q.group&&(+z.order||0)<(+q.order||0));
/* 收藏與筆記：放在題號那一排的最後面；筆記欄在題號下方展開，重畫題目時保持開著 */
const noteOn=new Set();let noteT;
function favRow(q){const r=rec(),b=(t,on,fn,more)=>h('button',{type:'button',cls:'favb','aria-pressed':String(on),...more,on:{click:fn}},t),btns=h('span',{cls:'favs'}),pn=h('div',{cls:'nbox',hidden:true});
 const draw=()=>{const f=!!r.f[q.id],o=noteOn.has(q.id);
  btns.replaceChildren(b('筆記',!!r.m[q.id],()=>{o?noteOn.delete(q.id):noteOn.add(q.id);draw();if(!o)pn.firstChild.focus()},{'aria-expanded':String(o)}),b(f?'已收藏':'收藏',f,()=>{if(r.f[q.id])delete r.f[q.id];else r.f[q.id]=1;saveRec();draw()}));
  if(o&&!pn.firstChild)pn.append(h('textarea',{'aria-label':'筆記',rows:2,placeholder:'用一句話記下這題的重點',value:r.m[q.id]||'',on:{input:e=>{const v=e.target.value.trim();if(v)r.m[q.id]=v;else delete r.m[q.id];btns.firstChild.setAttribute('aria-pressed',String(!!v));clearTimeout(noteT);noteT=setTimeout(saveRec,300)},blur:()=>saveRec()}}));
  pn.hidden=!o};
 draw();return{btns,pn}}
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
