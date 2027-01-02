/* 你卡在哪裡：答錯後選一個原因，只給那一種幫忙。
   每題都能用：題目原文、觀念標籤、兩層提示、詳解。題目的 meta.w 有精寫內容時優先使用：
   w={t:[[題目的話,換成算式],…],f:[會用到的公式,…],k:[先想的問題,關鍵一步,第一行],c:[對答案的檢查點,…],m:[容易漏看的,…]}，缺的項目用原本的資料
   紀錄存在 rec().k：{題目 id:原因代號}，同一題只留最後一次 */
const WHY={a:'看不懂題目',b:'忘記公式',c:'想不到方法',d:'算錯了',e:'漏看、粗心'};
const WHYT={a:'先練把題目的話翻成算式，不用急著多做題。',b:'先複習公式，再回來做題。',c:'看詳解時先看第一步，再自己做完。',d:'方法都會，慢一點算，算完再檢查一次。',e:'送出前花 10 秒，再看一次題目問什麼。'};
// 題目拆成一句一句；數學式裡的標點不拆，太短的併到下一句
function sents(s){const out=[];let b='';for(const p of String(s||'').split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/)){if(p[0]==='$'&&p.length>1){b+=p;continue}
  for(const x of p.split(/(?<=[，。；？！])(?![」』）)])|\n+/)){b+=x;if(/[，。；？！]$/.test(x)&&b.replace(/\$[^$]*\$/g,'一二').trim().length>=7){out.push(b.trim());b=''}}}
 if(b.trim())out.push(b.trim());return out}
function steps(L,more){const ol=h('ol',null),b=btn(more,()=>put());let i=0;const put=()=>{ol.append(h('li',null,tex(L[i++])));b.hidden=i>=L.length};put();return[ol,b]}
const wlist=L=>h('ul',null,L.map(x=>h('li',null,tex(x))));
function whyBody(q,k){const m=metaOf(q),w=m.w||{},H=m.h||[],sol=String(q.solution||'').split('\n').filter(x=>x.trim());
 const cap=t=>h('p',{cls:'cap'},t),then=(t,...x)=>{const d=h('div',{hidden:true},x),b=btn(t,()=>{d.hidden=false;b.hidden=true});return[b,d]};
 if(k==='a'){if(w.t?.length)return[cap('把題目的話換成算式：'),w.t.map(([x,y])=>h('div',{cls:'tr'},h('span',null,tex(x)),h('b',null,tex(y))))];
  const g=q.group&&G.get(q.group);return[cap('一次看一句，看到哪一句不懂？'),steps([...(g?sents(g.stem):[]),...sents(q.stem)],'下一句')]}
 if(k==='b'){if(w.f?.length)return[cap('這題會用到：'),wlist(w.f)];const g=tagsOf(q);return[cap('這題的觀念，先複習這幾個：'),h('p',{cls:'tg'},(g.length?g:[q.concepts||q.units.join('、')]).map(t=>h('span',null,t)))]}
 if(k==='c'){if(w.k)return[h('p',{cls:'ask'},tex(w.k[0])),then('想好了，看關鍵一步',h('p',{cls:'ky'},tex(w.k[1])),w.k[2]&&h('p',null,'第一行：',tex(w.k[2])))];
  if(H.length)return[h('p',null,h('b',null,'方向　'),tex(H[0])),H[1]&&then('再提示',h('p',null,h('b',null,'關鍵式　'),tex(H[1])))];return sol.length?[cap('詳解的第一步：'),h('p',null,tex(sol[0]))]:[cap('這題還沒有提示。')]}
 if(k==='d'){if(w.c?.length){const each=/^\(1\)/.test(w.c[0]),msg=h('p',{cls:'b','aria-live':'polite'}),B=w.c.map((x,i)=>h('button',{type:'button',cls:'ln','aria-pressed':'false',on:{click:()=>{B.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));msg.textContent=each?`選項 (${i+1}) 不一樣，只要重算這一個。`:i?`前 ${i} 行都對，錯在第 ${i} 行到第 ${i+1} 行中間。`:'第 1 行就不同，回去看第一個式子怎麼列的。'}}},tex(x)));
   return[cap(each?'每個選項對一次，哪一個不一樣？':'一行一行對，從哪一行開始不一樣？'),B,msg]}
  return sol.length?[cap('詳解一次開一行，看到哪裡和你不一樣？'),steps(sol,'下一行')]:[cap('這題還沒有詳解。')]}
 return[cap('再讀一次題目，特別看這幾個地方：'),wlist(w.m?.length?w.m:['題目最後問的是什麼？','「至少」「相異」「整數」「不」這類的字有沒有漏看？',{single:'選的是題目要的那一個嗎？',multi:'每個選項都判斷過了嗎？',fill:'要化成最簡嗎？正負號和格子數對嗎？',essay:'理由和單位都寫了嗎？'}[q.type]])]}
// cur：已選的原因；pick：選了以後通知外面記住；ft：放在最下面的按鈕
function stuck(q,{cur='',pick,ft}={}){const pn=h('div',{cls:'skp','aria-live':'polite'}),B={};
 const show=k=>{for(const x in B)B[x].setAttribute('aria-pressed',String(x===k));pn.hidden=!k;if(k)pn.replaceChildren(...whyBody(q,k).flat(9).filter(x=>x!=null&&x!==false))};
 for(const k in WHY)B[k]=h('button',{type:'button',on:{click:()=>{rec().k[q.id]=k;saveRec();pick?.(k);show(k)}}},WHY[k]);
 show(cur);return h('div',{cls:'sk'},h('h3',null,'你卡在哪裡？'),h('div',{cls:'skb',role:'group','aria-label':'卡關的原因'},Object.values(B)),pn,ft)}
// 卡關紀錄：放在學習成果的「評分紀錄」
function whyView(){const r=rec(),n={};let all=0;for(const k in WHY)n[k]=[];for(const q of pool()){const k=r.k[q.id];if(n[k]){n[k].push(q);all++}}
 const top=Object.keys(WHY).sort((a,b)=>n[b].length-n[a].length)[0],mx=n[top].length;
 return h('div',null,h('h2',{style:'margin:24px 0 8px'},'最常卡在哪裡'),!all?h('p',{cls:'sub'},'答錯時選一個「你卡在哪裡」，這裡就會統計。'):[
  Object.keys(WHY).map(k=>h('div',{cls:'bar'},h('span',null,WHY[k]),h('i',null,h('b',{style:`width:${n[k].length/mx*100}%`})),h('span',null,n[k].length+' 題'))),
  h('p',{cls:'note',style:'margin:8px 0'},h('b',null,`最常「${WHY[top]}」。`),WHYT[top]),btn(`重練這 ${mx} 題`,()=>startP(n[top],mx,'重練：'+WHY[top]))])}
