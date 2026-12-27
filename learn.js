/* 學習輔助：觀念標籤、提示、把握度、錯因、類題、闖關、混合練習、筆記 */
const CAUSE=['觀念不懂','不會下手','計算錯誤','看錯題目','時間不夠'];
const SURE=[[3,'很確定'],[2,'不太確定'],[1,'用猜的']];
const LIT=['生活','跨科','閱讀'];
const tagsOf=q=>metaOf(q).g||[];
const chapOf=q=>{const m=metaOf(q);if(m._c)return m._c;const g=tagsOf(q).map(t=>TAGC.get(t)?.k).filter(Boolean);return m._c=g.length?[...new Set(g)]:q.units.map(u=>CHAPS.find(c=>c.u===u)?.k).filter(Boolean)};
/* 不出舊課綱：現行學測不考的題目整個不出 */
store.set('prog',null);
const noOut=()=>ST.no===undefined?(ST.no=!!store.get('noout')):ST.no;
const scope=qs=>noOut()?qs.filter(q=>(metaOf(q).o?.[0]||'ok')==='ok'):qs;
function outBtn(){return swBtn('不出舊課綱',noOut(),()=>{ST.no=!noOut();store.set('noout',ST.no||null);studentView()},{title:'不出現行學測不考、或改到高三才學的舊題目'})}
/* 標籤列：顯示在詳解附近 */
const tagRow=q=>{const g=tagsOf(q),m=metaOf(q);return g.length||m.o?h('div',{cls:'tgs'},g.map(t=>h('span',null,t)),m.o&&m.o[0]!=='ok'&&h('span',{cls:'old',title:m.o[1]},m.o[0]==='out'?'現行課綱不考':'高三才學')):null};
/* 分層提示 */
function hints(q,n=0,on){const H=metaOf(q).h;if(!H?.length)return null;let k=n;const box=h('div',{cls:'hint',hidden:!k});
 const t=h('span'),b=h('button',{type:'button',cls:'btn quiet','data-k':'hint',on:{click:()=>{k=Math.min(H.length,k+1);draw();on?.(k)}}},ic('bulb'),t);
 const draw=()=>{box.hidden=!k;box.replaceChildren(...H.slice(0,k).map((t,i)=>h('p',null,h('b',null,i?'關鍵式':'方向'),h('span',null,tex(t)))));b.hidden=k>=H.length;t.textContent=k?'再提示':'提示'};draw();return{box,b}}
/* 錯因 */
function causeRow(q,re){const r=rec(),box=h('div',{cls:'cz'});const draw=()=>keepFocus(box,()=>box.replaceChildren(h('span',{cls:'sub b'},'錯在哪裡？'),h('div',{cls:'seg',role:'group','aria-label':'錯在哪裡'},CAUSE.map((t,i)=>chip(t,r.c[q.id]===i,()=>{if(r.c[q.id]===i)delete r.c[q.id];else r.c[q.id]=i;saveRec();draw();re?.()})))));draw();return box}
/* 「承上題」的題目單獨出沒有意義，只在整組出題時出現 */
const solo=q=>!q.group||!all().some(z=>z.group===q.group&&(+z.order||0)<(+q.order||0));
/* 類題：同主要觀念、難度相近、還沒答對的優先 */
function similar(q,n=1,skip=[]){const g=tagsOf(q),r=rec(),S=new Set([q.id,...skip]);
 const C=scope(spool()).filter(z=>!S.has(z.id)&&(!z.group||z.group!==q.group)&&z.type!=='essay'&&solo(z)).map(z=>{const y=tagsOf(z);let s=g.length&&y.length?(y[0]===g[0]?4:0)+(g.slice(1).filter(t=>y.includes(t)).length)*1.5+(y.includes(g[0])&&y[0]!==g[0]?2.5:0)+(g.includes(y[0])&&y[0]!==g[0]?1:0):z.units[0]===q.units[0]?1:0;
  if(s<1)return null;s-=Math.abs(z.diff-q.diff)*.7;if(z.type===q.type)s+=.4;const x=r.q[z.id];if(x?.last)s-=2;else if(x)s-=.3;return[s+Math.random()*.5,z]}).filter(Boolean).sort((a,b)=>b[0]-a[0]);
 return C.slice(0,n).map(x=>x[1])}
/* 收藏：放在題號那一排的最後面 */
function favBtn(q){const r=rec(),b=h('button',{type:'button',cls:'favb','data-k':'fav',on:{click:()=>{if(r.f[q.id])delete r.f[q.id];else r.f[q.id]=1;saveRec();draw();toast(r.f[q.id]?'已收藏，可以在錯題本找到':'已取消收藏')}}},ic('star')),draw=()=>{const on=!!r.f[q.id];b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'已收藏':'收藏');b.title=on?'已收藏':'收藏'};draw();return b}
/* 工具列：筆記、類題、另一種解法 */
function tools(q,{onSim,sim=true,split=false}={}){const r=rec(),m=metaOf(q),pn=h('div',{cls:'tp',hidden:true}),row=split?h('span',{style:'display:contents'}):h('div',{cls:'tl'});let cur='',T;
 const show=(k,mk)=>{if(cur===k){cur='';pn.hidden=true}else{cur=k;pn.replaceChildren(mk());pn.hidden=false}draw()};
 const b=(t,k,fn,i)=>h('button',{type:'button',cls:split?null:'btn','data-k':'t:'+t,'aria-expanded':k?String(cur===k):null,on:{click:fn}},ic(i),t);
 const draw=()=>keepFocus(row,()=>row.replaceChildren(...[
  b('筆記','n',()=>show('n',()=>h('textarea',{'aria-label':'筆記',placeholder:'用一句話記下這題的重點',value:r.m[q.id]||'',on:{input:e=>{const v=e.target.value.trim();if(v)r.m[q.id]=v;else delete r.m[q.id];clearTimeout(T);T=setTimeout(saveRec,300)},blur:()=>{saveRec()}}})),'note'),
  sim&&b('類題','',()=>{if(onSim)return onSim();const L=similar(q,3);L.length?startP(L,L.length,'類題練習',true):toast('沒有相近的題目')},'same'),
  m.s2&&b('另解','s',()=>show('s',()=>two2(q)),'two')].filter(Boolean)));
 draw();return split?{row,pn}:h('div',{cls:'tw'},row,pn)}
const stepsOf=s=>h('ol',null,s.split('\n').filter(x=>x.trim()).map(x=>h('li',null,tex(x))));
function two2(q){const s=metaOf(q).s2;return h('div',{cls:'s2'},h('div',null,h('h4',null,s.m||'解法一'),stepsOf(q.solution)),h('div',null,h('h4',null,s.t),stepsOf(s.s)))}
/* 刷題目的三種方式 */
const WAYS={list:'選題',lv:'闖關',mix:'混合'};
const wayTabs=()=>segs(Object.entries(WAYS),ST.r.way||'list',k=>{ST.r.way=k;studentView();scrollTo(0,0)},{label:'出題方式',key:'way'});
/* 觀念選單的內容：依章節分組，附題數 */
function tagG(qs){const ct=new Map();for(const q of qs)for(const t of tagsOf(q))ct.set(t,(ct.get(t)||0)+1);
 return CHAPS.map(c=>[c.n,c.t.filter(t=>ct.has(t)).map(t=>[t,ct.get(t)])]).filter(x=>x[1].length)}
/* 分級闖關：連對 3 題升級，連錯 2 題降級 */
const lvPool=u=>scope(spool()).filter(q=>q.units[0]===u&&q.type!=='essay'&&solo(q));
const lvOf=L=>[1,2,3,4,5].filter(d=>L.some(q=>+q.diff===d));
function lvState(u){const r=rec(),ls=lvOf(lvPool(u)),s=r.lv[u]??={l:ls[0]||1,s:0,x:0};if(ls.length&&!ls.includes(s.l))s.l=ls.find(d=>d>=s.l)||ls.at(-1);return[s,ls]}
function lvNext(u,skip){const[s]=lvState(u),r=rec();const L=mix(lvPool(u).filter(q=>+q.diff===s.l&&!skip.includes(q.id)));return L.sort((a,b)=>(r.q[a.id]?.ok?1:0)-(r.q[b.id]?.ok?1:0)||(r.q[a.id]?.t||0)-(r.q[b.id]?.t||0))[0]}
function lvSetup(qs){const has=u=>qs.some(q=>q.units[0]===u&&q.type!=='essay');
 return h('div',{cls:'col',style:'gap:20px'},runCard(1),h('p',{cls:'sub'},'選一個單元，從目前的難度開始：連對 3 題升級，連錯 2 題降一級，最高難度連對 3 題就通關。'),
  Object.entries(UNITS).map(([g,us])=>{const U=us.filter(has);return U.length>0&&h('section',{'aria-label':g},h('h2',{style:'font-size:17px;margin-bottom:8px'},g),h('div',{cls:'lvs'},U.map(u=>{const[s,ls]=lvState(u);return h('button',{type:'button',cls:s.d?'dn':'','data-k':'lv:'+u,on:{click:()=>{const q=lvNext(u,[]);if(!q)return toast('這個單元目前沒有題目');begin({mode:'lv',unit:u,ids:[q.id],i:0,a:{},done:{},title:'闖關：'+u})}}},h('b',null,u),h('span',{cls:'lvb','aria-hidden':'true'},[1,2,3,4,5].map(d=>h('i',{cls:!ls.includes(d)?'na':s.d||d<s.l?'on':d===s.l?'cur':''}))),h('small',null,s.d?'已通關':`難度 ${s.l}${s.s?`・連對 ${s.s}`:''}`))})))}))}
function lvStep(R,ok){const[s,ls]=lvState(R.unit),i=ls.indexOf(s.l);R.msg='';
 if(ok){s.s++;s.x=0;if(s.s>=3){s.s=0;if(i>=ls.length-1){s.d=1;R.msg=`「${R.unit}」通關，最高難度已連對 3 題。`}else{s.l=ls[i+1];R.msg=`連對 3 題，升到難度 ${s.l}。`}}else R.msg=`再連對 ${3-s.s} 題${i>=ls.length-1?'就通關':'升級'}。`}
 else{s.x++;s.s=0;if(s.x>=2&&i>0){s.l=ls[i-1];s.x=0;R.msg=`先回到難度 ${s.l} 把基礎補穩。`}else R.msg='連對重新計算，看完詳解再試一題。'}
 saveRec();const q=lvNext(R.unit,R.ids);if(q)R.ids.push(q.id)}
/* 混合判斷：先選該用哪個觀念，再作答 */
const MIX=[['排列、組合、分組怎麼分',['直線排列','相同物排列','重複排列','相鄰與不相鄰','組合','分組與分配','重複組合','取捨原理']],['古典、條件、獨立機率',['古典機率','餘事件與機率性質','條件機率','獨立事件','貝氏定理','重複試驗','期望值']],['正弦、餘弦、面積公式',['正弦定理','餘弦定理','三角形面積','三角測量','三角比定義與特別角','廣義角']],['平面向量工具',['向量的線性組合','三點共線','向量內積','正射影','二階行列式與面積','平面柯西不等式','向量夾角與垂直']],['直線與圓的距離問題',['點到直線的距離','圓與直線的關係','圓的切線','弦長與弦心距','兩圓的關係','對稱點與最短距離']],['多項式的除法與圖形',['除法原理','餘式與因式定理','二次函數與極值','三次函數與對稱中心','一次近似','多項式不等式','多項式方程式的根']],['指數與對數',['指數律','常用對數與估計','科學記號與位數','對數律','指對數方程式','指對數大小比較','指數成長與衰退']],['三角函數公式',['和差角公式','倍角與半角公式','正餘弦疊合','三角圖形的平移伸縮','週期與振幅','三角方程式與不等式']],['空間的距離與夾角',['平面方程式','點到平面的距離','兩平面的關係','兩面角','空間直線方程式','直線與平面的關係','歪斜線','外積','三垂線定理']],['矩陣與變換',['矩陣的運算','反方陣','線性方程組','平面線性變換','旋轉與鏡射','轉移矩陣']],['數列與級數',['等差數列與級數','等比數列與級數','遞迴數列','級數求和公式','複利與成長','觀察規律']],['數據統計量',['平均數與中位數','標準差與變異數','資料的線性變換','標準化','散布圖與相關係數','迴歸直線','百分位數']]];
function mixSetup(qs){return h('div',{cls:'col'},runCard(1),h('p',{cls:'sub'},'每題先判斷該用哪個觀念，再作答。適合練容易搞混的觀念，每次最多 10 題。'),
 h('div',{cls:'lvs'},MIX.map(([n,T])=>{const L=qs.filter(q=>T.includes(tagsOf(q)[0]));return L.length<4?null:h('button',{type:'button','data-k':'mix:'+n,on:{click:()=>{const by=T.map(t=>mix(L.filter(q=>tagsOf(q)[0]===t))),ids=[];while(ids.length<10&&by.some(x=>x.length))for(const x of mix([...by]))if(x.length&&ids.length<10)ids.push(x.pop().id);begin({mode:'mix',set:T,ids:mix(ids),i:0,a:{},done:{},k:{},title:n})}}},h('b',null,n),h('small',null,`${L.length} 題，每次出 ${Math.min(10,L.length)} 題`))})))}
function mixAsk(R,q){const g=tagsOf(q),op=R.op??={};op[q.id]??=mix([g[0],...mix(R.set.filter(t=>!g.includes(t))).slice(0,3)]);
 return h('div',null,h('div',{on:{click:e=>{if(e.target.closest('.opt,.fill'))toast('先判斷用哪個觀念，再作答')}}},card(q,{mode:'read',hl:'h2'})),h('div',{cls:'askc'},h('b',null,'先判斷：這題主要用哪個觀念？'),h('div',{cls:'aks'},op[q.id].map(t=>btn(t,once(()=>{R.k[q.id]=t;studentView('#run-h');scrollTo(0,0)}))))))}
/* 錯因統計 */
function causeStat(){const r=rec(),n=CAUSE.map((_,i)=>Object.values(r.c).filter(x=>x===i).length),s=n.reduce((a,b)=>a+b,0);if(!s)return null;const tip=['先回到觀念，再做同觀念的簡單題。','練習時先看「方向」提示，再自己往下寫。','計算過程寫完整，每一步檢查正負號。','圈出題目問什麼，以及關鍵條件。','做模擬考時打開配速提醒。'],k=n.indexOf(Math.max(...n));
 return h('div',null,h('h2',{style:'margin-bottom:8px'},'錯誤原因'),n.map((x,i)=>[CAUSE[i],x]).sort((a,b)=>b[1]-a[1]).map(([t,x])=>h('div',{cls:'bar'},h('span',null,t),h('i',null,h('b',{style:`width:${100*x/s}%`})),h('span',null,`${x} 題`))),h('p',{cls:'note',style:'margin-top:8px'},`最常見的是「${CAUSE[k]}」。${tip[k]}`))}
/* 模擬考配速 */
const PW={single:3,multi:4.5,fill:5,essay:6};
function pace(R){const L=R.ids.map(i=>Q.get(i)),w=L.map(q=>PW[q?.type]||4),S=w.reduce((a,b)=>a+b,0),use=R.min*60*.9;let c=0;const cum=w.map(x=>c+=x/S*use);
 return{at:s=>{const i=cum.findIndex(x=>x>s);return i<0?L.length:i},one:i=>w[i]/S*use}}
function spend(R,id){const now=Date.now();R.sec??={};if(R.on&&R.t1)R.sec[R.on]=(R.sec[R.on]||0)+Math.min(900,(now-R.t1)/1000);R.on=id;R.t1=now}
const mmss=s=>`${s/60|0} 分${Math.round(s%60)?` ${Math.round(s%60)} 秒`:''}`;
