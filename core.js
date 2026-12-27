// 共用：資料、數學式、題目顯示、計分
const MODE=document.body.dataset.mode;
const UNITS={高一:['數與式','直線與圓','多項式函數','數列與級數','排列組合','機率','數據分析','三角比'],
 高二:['三角函數','指數與對數函數','平面向量','空間向量','空間中的平面與直線','圓錐截痕','矩陣'],
 高三:['數列極限與無窮級數','函數與極限','微分','積分','離散型隨機變數','二次曲線','複數','線性規劃']};
const ALLU=Object.values(UNITS).flat();
const TYPES={single:'單選',multi:'多選',fill:'選填',essay:'非選'};
const STATUS={live:'已上架',pending:'已下架'};
const Q=new Map(),G=new Map();           // 題目、題組
// 題目有增刪改時才重新排序
let qv=0,av=-1,sorted=[];for(const m of['set','delete','clear']){const f=Q[m];Q[m]=function(...a){qv++;return f.apply(this,a)}}
// meta.js（標籤、提示）與 draw.js（手寫）不擋畫面，載入完成時會送出事件
const ready=(has,ev)=>new Promise(r=>{if(has())return r();addEventListener(ev,r,{once:true});setTimeout(r,20000)});
const metaReady=ready(()=>typeof META==='object','qmeta'),drawReady=ready(()=>!!window.DRAW,'qdraw');
const S={view:'',loaded:false,err:''};
// 題目的附加資料（標籤、提示、素養、第二解法、動態圖、答對率）：meta.js 為整批整理的結果，題目自己的 meta 欄位優先
const _mc=new WeakMap(),metaOf=q=>{let m=_mc.get(q);if(!m){m={...(typeof META==='object'&&META[q.id]||{}),...(q.meta||{})};_mc.set(q,m)}return m};
const $=id=>document.getElementById(id);
function h(tag,at,...kids){const e=document.createElement(tag);
 for(const k in at||{}){const v=at[k];if(v==null||v===false)continue;
  if(k==='on')for(const n in v)e.addEventListener(n,v[n]);else if(k==='value')e.value=v;else if(k in e&&typeof v==='boolean')e[k]=v;else e.setAttribute(k==='cls'?'class':k,v)}
 e.append(...kids.flat(9).filter(x=>x!=null&&x!==false));return e}
const btn=(t,fn,cls,at)=>h('button',{type:'button',cls:'btn '+(cls||''),on:{click:fn},...at},t);
const chip=(t,on,fn,n)=>h('button',{type:'button',cls:'chip','data-k':t,'aria-pressed':String(!!on),on:{click:fn}},t,n!=null&&h('small',null,n));
const field=(t,el)=>h('label',{cls:'f'},t,el);
const sel=(id,opts,val,fn)=>{const e=h('select',{id,on:{change:()=>fn(e.value)}},opts.map(([v,t])=>Array.isArray(t)?h('optgroup',{label:v},t.map(([a,b])=>h('option',{value:a},b))):h('option',{value:v},t)));e.value=val;return e};
function tex(s,spoken){const f=document.createDocumentFragment();
 for(const p of String(s??'').split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/)){if(!p)continue;
  const d=p.startsWith('$$')&&p.length>4,i=!d&&p.length>2&&p[0]==='$'&&p.at(-1)==='$';
  if(d||i){const e=document.createElement('span');const src=segFix(p.slice(d?2:1,d?-2:-1)).replace(/\\(?:my)?vec(?![a-zA-Z])|\\overrightarrow(?![a-zA-Z])/g,'\\overrightharpoon');
   try{katex.render(src,e,{displayMode:d,throwOnError:false,strict:'ignore'});if(spoken)e.querySelector('math')?.setAttribute('aria-label',say(p.replace(/^\$+|\$+$/g,'')))}catch{e.textContent=p}f.append(e)}
  else p.split('\n').forEach((t,k)=>{if(k)f.append(document.createElement('br'));for(const s of t.split(/(＿{2,})/))if(s)f.append(s[0]==='＿'&&s[1]?h('span',{style:'white-space:nowrap'},s):s)})} // 空格不要斷成兩行，才不會看成兩個空格
 return f}
// 按鈕裡的公式，瀏覽器不會自動念給報讀軟體聽，換成簡短的中文念法
const SAYW={le:'小於等於',leq:'小於等於',ge:'大於等於',geq:'大於等於',ne:'不等於',neq:'不等於',times:'乘',cdot:'乘',div:'除以',pm:'正負',pi:'π',theta:'θ',alpha:'α',beta:'β',gamma:'γ',lambda:'λ',mu:'μ',sigma:'σ',omega:'ω',infty:'無限大',angle:'角',triangle:'三角形',parallel:'平行',perp:'垂直',in:'屬於',cap:'交集',cup:'聯集',circ:'度',approx:'約等於',to:'趨近',lim:'極限',sum:'總和',int:'積分',sin:'sin ',cos:'cos ',tan:'tan ',cot:'cot ',sec:'sec ',csc:'csc ',log:'log ',ln:'ln ',det:'det ',Gamma:'Γ',Omega:'Ω',Lambda:'Λ',Delta:'Δ',delta:'δ',phi:'φ',varphi:'φ',ell:'ℓ',cdots:'…',ldots:'…',dots:'…',prime:'′',hat:'估計',sim:'相似',deg:'次數',mid:'整除',notin:'不屬於',subset:'包含於',subseteq:'包含於',emptyset:'空集合',varnothing:'空集合',Rightarrow:'推得',rightarrow:'趨近','%':'%'};
function say(t){let i=0;
 const arg=()=>{while(t[i]===' ')i++;if(t[i]==='{'){i++;const r=run('}');i++;return r}return t[i]==='\\'?cmd():t[i++]||''};
 const cmd=()=>{const m=/^\\([a-zA-Z]+|[^])/.exec(t.slice(i));if(!m){i++;return''}i+=m[0].length;const n=m[1];
  if(/^[dt]?frac$/.test(n)){const a=arg(),b=arg();return` ${b}分之${a} `}
  if(n==='sqrt'){let r='';if(t[i]==='['){const e=t.indexOf(']',i);r=t.slice(i+1,e)+'次';i=e+1}return` ${r}根號${arg()} `}
  if(n==='vec'||n.startsWith('overright'))return` 向量${arg()} `;
  if(n==='bar'||n==='overline'||n==='overleftrightarrow'){const a=arg().trim();return n==='overleftrightarrow'?` 直線${a} `:/^[zwαβ]/.test(a)?` ${a}的共軛 `:/^\d+$/.test(a)?`循環${a} `:n==='bar'||/^[a-z]/.test(a)?` 平均${a} `:` 線段${a} `}
  if(n==='begin'||n==='end'){arg();return' '}
  if(n==='int'||n==='sum'){if(t.startsWith('\\limits',i))i+=7;let a='',b='';for(let z;(z=t[i])==='_'||z==='^';){i++;z==='_'?a=arg():b=arg()}return` ${SAYW[n]}${a||b?`從${a}到${b}`:''} `}
  return SAYW[n]??(n==='-'?'':' ')};
 const run=end=>{let o='';while(i<t.length&&t[i]!==end){const c=t[i],m=/^([CP])(?:\^(\{[^{}]*\}|\w)_(\{[^{}]*\}|\w)|_(\{[^{}]*\}|\w)\^(\{[^{}]*\}|\w))/.exec(t.slice(i)); // C^5_2：C5取2
  if(m){i+=m[0].length;const f=x=>x.replace(/[{}]/g,'');o+=` ${m[1]}${f(m[2]||m[5])}取${f(m[3]||m[4])} `;continue}
  if(c==='\\')o+=cmd();else if(c==='{')o+=arg();
  else if(c==='^'){i++;const e=arg().trim();o+=e==='度'||e==='′'?e:e==='2'?'平方':e==='3'?'立方':`的${e}次方`}
  else if(c==='_'){i++;o+=arg()}
  else{o+=c==='-'?(/[\w)方度 ]$/.test(o.trimEnd())&&o.trim()?'減':'負'):c==='&'?' ':c;i++}}return o};
 return run().replace(/\s+/g,' ').trim()}
// 附圖有三種：直接存在題目裡（svg、src、asset），或放在「圖包」裡（p：圖包位置、k：圖的代號、w、h：尺寸），用到時才載入
const PK=new Map();let pkOn=0;const pkQ=[];
const pkNext=()=>{while(pkOn<4&&pkQ.length){pkOn++;pkQ.shift()().finally(()=>{pkOn--;pkNext()})}};
async function pkGet(p){if(typeof db==='undefined'||!db){const r=await fetch(p+'.json?v='+(window.QV||''));if(!r.ok)throw 0;return(await r.json()).m}
 for(let i=0;;i++)try{const s=await db.doc(p).get();if(!s.exists)throw{code:'none'};return s.data().m}catch(e){if(i>3||!['resource_exhausted','unavailable'].includes(e?.code))throw e;await new Promise(r=>setTimeout(r,500*2**i+Math.random()*300))}}
function pack(p){let x=PK.get(p);if(!x){x={m:null};x.t=new Promise((ok,no)=>{pkQ.push(()=>pkGet(p).then(m=>{x.m=m;ok(m)},e=>{PK.delete(p);no(e)}))});PK.set(p,x);pkNext()}return x}
// 題目附圖先在背景整批載入，隨機出題時不用等
async function warmFigs(){try{(await db.collection('figq').get()).docs.forEach(d=>{const p='figq/'+d.id,m=d.data().m,x=PK.get(p);if(x)x.m??=m;else PK.set(p,{m,t:Promise.resolve(m)})})}catch{}}
const svgUrl=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
// 深色模式的題目圖：SVG 裡的顏色逐一換成深底上看得清楚的顏色，色相不變（題目說的「紅線」還是紅線）；白色（文字外框、空心點、表格底）換成考卷的底色
const FIGC={'#16181d':'#e9ecf5','#8a91a3':'#a3adc4','#5a6070':'#b9c2d6','#7f8799':'#929db6','#9aa0ae':'#4f5669','#b9c0d0':'#4f5462','#8f96a6':'#a3adc4','#555b6b':'#b9c2d6',
 '#2146c7':'#93b0ff','#5a77c9':'#93b0ff','#9bb0e8':'#6d86cc','#c2371f':'#ff9d8b','#e0a99f':'#b8776b','#0f7a55':'#6fd6a3','#2f8f57':'#6fd6a3','#1a7f43':'#6fd6a3','#1f7a4d':'#6fd6a3',
 '#d99a00':'#f3c15f','#9a5b00':'#f3c15f','#f0a030':'#f3c15f','#e6edfd':'#2c3c6e','#e6ecfd':'#2c3c6e','#dbe5fb':'#2c3c6e','#dfe6f7':'#2c3c6e','#cfdcff':'#3c5190','#b9cdf5':'#3c5190','#9cc4ee':'#5d8fc4',
 '#fdf0dd':'#54431f','#fdeedd':'#54431f','#ffeed8':'#54431f','#ffe0b8':'#6a5222','#fff3b8':'#7d6f20','#fff6d8':'#665b1f','#ffd76a':'#cfa93c','#cdebd6':'#25543f','#b9836b':'#b9836b','#c8a27a':'#b18b62'};
// 靠黑、白、深淺出題的圖（黑白地磚、黑棋、粗黑線…）換了顏色就和題目對不上，維持原色、墊白底
const FIGW=new Set('gsat-m-95-18 gsat-m-88-18 ast-a-115-01 gsat-b-111-g18 mock-111-tp-2-g18 mock-112-bbj-4b-10 mock-114-nani-1234a-18 q3-03/mock-115-cq-3b-03 s1-02/gsat-b-111-02 s1-05/gsat-m-85-09 s3-05/mock-113-bbj-3a-16 s3-11/mock-115-cq-3a-04'.split(' '));
const rgbOf=c=>(c.length<6?[1,2,3].map(i=>c[i]+c[i]):[1,3,5].map(i=>c.slice(i,i+2))).map(x=>parseInt(x,16));
const blend=(a,b,t)=>'#'+a.map((x,i)=>Math.round(x+(b[i]-x)*t).toString(16).padStart(2,'0')).join('');
function darkFig(svg){const paper=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
 // 表上沒有的顏色：淺底變成同色相的深底，其他的提亮
 const map=c=>c==='#fff'||c==='#ffffff'?paper:FIGC[c]??=(v=>Math.min(...v)+Math.max(...v)>398?blend(rgbOf(paper),v,.3):blend(v,[255,255,255],.5))(rgbOf(c));
 return svg.replace(/\b(fill|stroke)="(#[0-9a-fA-F]{3,6})"/g,(_,k,c)=>`${k}="${map(c.toLowerCase())}"`)}
const showFig=(im,svg)=>{im._svg=svg;im.src=svgUrl(LOOK.dark&&!im.dataset.plate?darkFig(svg):svg)};
addEventListener('look',()=>{for(const im of document.images)if(im._svg)showFig(im,im._svg)});
function figure(fig){if(!fig||!(fig.svg||fig.asset||fig.src||fig.p))return null;
 const wh=/^<svg[^>]*? width="([\d.]+)" height="([\d.]+)"/.exec(fig.svg||'')||(fig.p&&[0,fig.w,fig.h]);
 const im=h('img',{cls:'fig'+(wh&&wh[2]/wh[1]>1.25?' tall':''),alt:fig.alt||'題目附圖',...(wh?{width:wh[1],height:wh[2]}:{}),'data-plate':FIGW.has(fig.k)||FIGW.has(String(fig.p).split('/').pop()+'/'+fig.k)?'1':null});
 if(fig.svg)showFig(im,fig.svg);else if(!fig.p)im.src=fig.asset?'/_blob/'+encodeURIComponent(fig.asset):fig.src;
 else{const box=t=>`<svg xmlns="http://www.w3.org/2000/svg" width="${+fig.w||300}" height="${+fig.h||200}">${t?`<text x="50%" y="50%" fill="#5a6070" font-size="15" text-anchor="middle" font-family="sans-serif">${t}</text>`:''}</svg>`;
  const go=()=>{const x=pack(fig.p),put=m=>{if(m[fig.k]){showFig(im,m[fig.k]);im.onclick=null}else showFig(im,box('找不到這張圖'))};if(x.m)return put(x.m);showFig(im,box(''));x.t.then(put,()=>{showFig(im,box('圖沒有載入，點這裡再試'));im.onclick=go})};go()}
 return im}
const srcName=q=>`${q.year?q.year+(q.exam&&isMock(q)?'':' '):''}${q.exam||'未填來源'}`;
// 試卷四大類，依考試名稱自動判斷：有模擬、全模、全國、北北基、新北基、新竹、中區等字樣是模擬考；其中有「分科」或以甲、乙結尾的是分科模擬，其餘是學測模擬
const KINDS=['學測試題','指考分科','學測模擬','分科模擬'];
const kindOf=q=>{const s=String(q.exam||''),adv=/分科|指考|指定科目/.test(s);
 if(/模|全國|公私立|北北基|新北基|新竹|[縣市]|[北中南東]區|聯合|聯考/.test(s))return KINDS[adv||/[甲乙]\s*$/.test(s)?3:2];
 return adv?KINDS[1]:/學測|學科能力/.test(s)?KINDS[0]:KINDS[/[甲乙]\s*$/.test(s)?3:2]};
const isMock=q=>KINDS.indexOf(kindOf(q))>1;
// 依類別分組的試卷：[[類別,[[試卷,題數],…]],…]
const srcKinds=qs=>{const m=new Map(KINDS.map(k=>[k,new Map()]));for(const q of qs){const g=m.get(kindOf(q)),s=srcName(q);g.set(s,(g.get(s)||0)+1)}return[...m].map(([k,g])=>[k,[...g]])};
const label=q=>`${srcName(q)}${q.no?' 第 '+q.no+' 題':''}`;
const exKey=q=>String(q.exam||'').replace(/甲/g,'1').replace(/乙/g,'2');
const cmp=(a,b)=>KINDS.indexOf(kindOf(a))-KINDS.indexOf(kindOf(b))||String(b.year||'').localeCompare(String(a.year||''),'en',{numeric:true})||exKey(a).localeCompare(exKey(b))||(+a.order||9999)-(+b.order||9999)||a.id.localeCompare(b.id);
const all=()=>{if(av!==qv){sorted=[...Q.values()].sort(cmp);av=qv}return sorted.slice()};
// 計分：依學測規則。多選答錯 k 個選項得 (n-2k)/n，選填須全對
function score(q,a){const p=+q.points||0;
 if(q.type==='essay')return Math.min(p,Math.max(0,+a||0));
 if(!a||!a.length)return 0;
 if(q.type==='fill')return q.answer.length===a.length&&q.answer.every((x,i)=>String(x)===String(a[i]))?p:0;
 const A=new Set(q.answer.map(Number)),B=new Set(a.map(Number));let k=0;for(let i=1;i<=q.options.length;i++)if(A.has(i)!==B.has(i))k++;
 if(q.type==='single')return k?0:p;
 const n=q.options.length;return Math.max(0,(n-2*k)/n*p)}
const full=(q,a)=>q.type==='essay'?(+a||0)>=(+q.points||0)&&(+q.points||0)>0:score(q,a)>0&&Math.abs(score(q,a)-(+q.points||0))<1e-9;
const blank=(q,a)=>q.type==='fill'?!a||!a.length||a.some(x=>x==null||x===''):q.type==='essay'?false:!a||!a.length;
const num=x=>String(Math.round(x*10)/10);
function fillTex(q,vals,show){let i=0;const t=(q.fillTpl||q.answer.map((_,k)=>'#'+(k+1)).join('\\;'));
 return '$'+t.replace(/#(\d+)/g,(_,k)=>{const v=vals?.[k-1];return v?(show?v:`\\boxed{${v}}`):`\\boxed{\\scriptsize ${k}}`})+'$'}
const ansText=q=>q.type==='essay'?q.answer:q.type==='fill'?fillTex(q,q.answer,true):q.answer.map(x=>`(${x})`).join('');
// 難度與答對率：預設隱藏，按鈕一按全部題目一起顯示或隱藏；重新開啟網頁會回到隱藏
const drOn=()=>document.body.classList.contains('drs');
function drSync(){document.querySelectorAll('.drb').forEach(b=>{b.setAttribute('aria-pressed',String(drOn()))})}
function drToggle(){document.body.classList.toggle('drs');drSync()}
// 估計一段文字排出來大約幾個字寬，用來決定選項一列放幾個
function widthOf(s){if(s.includes('\\begin'))return 99;let w=0;
 for(const p of String(s).split(/(\$[^$]+\$)/)){if(p[0]!=='$'){for(const c of p)w+=c>'\u2e7f'?1:.55;continue}
  let t=p.slice(1,-1);for(let k;(k=t.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/,(_,a,b)=>a.length>b.length?a:b))!==t;)t=k;
  w+=.4+t.replace(/\\(?:left|right|displaystyle|mathrm|mathbf|text|over\w+|vec|limits|[,;:! ])/g,'').replace(/\\[a-zA-Z]+/g,'xx').replace(/[\^_{} ]/g,'').length*.62}
 return w}
// 題目卡。mode：do 作答、show 題目＋答案、rev 作答後檢討、read 只有題目（reveal：在選項或空格上直接顯示答案）、mark 評分後在原處標出對錯（tap：選填的按鍵點了才展開）。
// fav：題號那一排最後面放收藏按鈕；hl：題號是第幾層標題；split：詳解獨立一欄，寬螢幕檢討時放在題目右邊；extra：放在選項和詳解之間
// 回傳的元素有 key(按鍵)：用鍵盤作答
function card(q,{mode='show',a=null,onA,head=true,grp=true,src=true,reveal=false,tap=false,fav=true,extra,hl='h3',split=false}={}){
 const g=q.group&&G.get(q.group),box=h('div',{cls:'q t-'+q.type}),solved=(mode==='show'||mode==='rev')&&!!q.solution,out=split?h('div',{cls:'qa'}):box,m=metaOf(q);
 if(split){box.append(out);if(solved)box.classList.add('has')}
 if(head)out.append(h('div',{cls:'head'},h(hl,{cls:'no','aria-label':`第 ${q.no||'?'} 題`},q.no||'·'),h('div',{cls:'hi'},h('b',null,TYPES[q.type]),h('span',null,`${num(+q.points||0)} 分`),h('span',null,(q.units||[]).join('、')),src&&h('span',null,srcName(q)),h('span',{cls:'dr'},'難度 '+q.diff),m.r!=null&&h('span',{cls:'dr',title:m.rs?'全國數字，取自御藍教育整理的大考中心資料':'大考中心公布的全國數字'},`${m.rk?'得分率':'答對率'} ${Math.round(m.r*100)}%`)),fav&&typeof favBtn==='function'&&favBtn(q)));
 if(g&&grp)out.append(h('div',{cls:'grp'},h('div',{cls:'sub'},'題組：'+(g.label||'')),tex(g.stem),figure(g.fig)));
 out.append(h('div',{cls:'stem'},tex(q.stem)));
 const one=q.type==='single',pick=one||q.type==='multi',f=figure(q.fig),wide=pick?Math.max(...(q.options||[]).map(widthOf)):99,
  beside=f&&pick&&wide<=14&&!(q.fig.w/q.fig.h>1.9),body=h('div',{cls:'qb'+(beside?' fg':'')},f);
 const A=new Set(pick?(q.answer||[]).map(Number):[]),had=()=>new Set((a||[]).map(Number));
 if(pick){const tag=mode==='rev'||mode==='show',list=h('div',{cls:'opts'+(beside?'':wide<=3.6&&!tag?' o5':wide<=8.5?' o3':''),role:mode!=='do'?'list':one?'radiogroup':'group','aria-label':`第 ${q.no||'?'} 題選項${one?'':'，可複選'}`});
  if(mode==='do'){
   const mark=()=>{const B=had();E.forEach((e,i)=>{const on=B.has(i+1);e.setAttribute('aria-checked',String(on));e.firstChild.className='oc'+(on?' on':'');if(one)e.tabIndex=on||!B.size&&!i?0:-1})};
   const press=n=>{const B=had();a=one?[n]:B.has(n)?[...B].filter(x=>x!==n):[...B,n].sort();onA(a);mark()};
   const E=(q.options||[]).map((t,i)=>h('button',{type:'button',cls:'opt',role:one?'radio':'checkbox',on:{click:()=>press(i+1)}},h('span',{cls:'oc'},i+1),h('span',null,tex(t,true))));
   mark();list.append(...E);
   // 用 Tab 移到選項時，方向鍵才換選項；用滑鼠或數字鍵選完之後，方向鍵是上下題或捲動，不會動到答案
   if(one)list.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key],i=E.indexOf(e.target);if(!d||i<0||!byTab||ST.keys?.[e.key]||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();e.stopPropagation();const n=(i+d+E.length)%E.length;press(n+1);E[n].focus()});
   box.key=k=>{const n=+k;if(!(n>=1&&n<=E.length))return false;press(n);E[n-1].focus({preventScroll:true});return true}}
  else{const B=had();list.append(...(q.options||[]).map((t,i)=>{const n=i+1,on=B.has(n)&&(mode==='mark'||mode==='rev'),r=(mode!=='read'||reveal)&&A.has(n),miss=r&&!on&&(mode==='mark'||mode==='rev'),w=on&&!r;
   return h('div',{cls:'opt'+(r?' r':w?' w':''),role:'listitem'},h('span',{cls:'oc'+(miss?' miss':r?' ok':w?' no':''),role:'img','aria-label':n+(tag?'':miss?'，正解，你沒選':r?(on?'，你選對了':'，正解'):w?'，你選錯了':'')},n),h('span',null,tex(t)),(r||w)&&tag&&h('em',null,r?(miss?'正解，你沒選':on?'你選對了':'正解'):'你選的'))}))}
  body.append(list)}
 if(q.type==='fill'){const w=h('div',{cls:'fill'+(reveal?' lit':mode==='mark'?full(q,a)?' lit':' bad':'')}),no=String(q.no||'').replace(/[^\w-]/g,''),tpl=q.fillTpl||q.answer.map((_,k)=>'#'+(k+1)).join('\\;');
  // 還沒填的格子印題號（13-1），寫上的答案才是大字，不會把格子的編號看成已經填好的數字
  const boxes=f=>tex('$'+tpl.replace(/#(\d+)/g,(_,k)=>f(k-1)||`\\boxed{\\scriptsize\\text{${no&&no+'-'}${k}}}`)+'$'),mine=v=>boxes(i=>v?.[i]&&`\\boxed{\\textcolor{royalblue}{${v[i]}}}`);
  if(mode==='do'){let cur=0,open=!tap;const val=()=>q.answer.map((_,i)=>(a||[])[i]||''),show=h('div');
   const C=q.answer.map((_,i)=>h('button',{type:'button',cls:'cell',on:{click:()=>{cur=i;paint()}}},h('small',null,`${no&&no+'-'}${i+1}`),h('span')));
   const paint=()=>{const v=val();show.replaceChildren(mine(v));C.forEach((c,i)=>{const on=i===cur;c.lastChild.textContent=v[i]==='-'?'−':v[i]||'\u3000';c.classList.toggle('cur',on);c.setAttribute('aria-label',`第 ${i+1} 格，${v[i]==='-'?'負號':v[i]||'空白'}`);on?c.setAttribute('aria-current','true'):c.removeAttribute('aria-current')})};
   const save=z=>{a=z;onA(z);paint()},put=x=>{const z=val();z[cur]=x;if(x&&cur<z.length-1)cur++;save(z)},undo=()=>{const z=val();if(!z[cur]&&cur)cur--;z[cur]='';save(z)};
   const k=(t,fn,cls,at)=>h('button',{type:'button',cls,on:{click:fn},...at},t);
   const pad=h('div',{cls:'pad',role:'group','aria-label':'數字鍵盤'},[...'1234567890'].concat('-','±').map(x=>k(x==='-'?'−':x,()=>put(x))),k(ic('back'),undo,'',{'aria-label':'退一格',title:'退一格'}),k('清除',()=>put(''),'t t2'));
   const flip=()=>{open=!open;lay();if(open){w.querySelector('.cell.cur')?.focus({preventScroll:true});w.scrollIntoView({block:'nearest'})}else w.querySelector('.tapf')?.focus({preventScroll:true})};
   const lay=()=>{paint();if(open)w.replaceChildren(show,h('div',{cls:'cells'},C),pad,...(tap?[h('button',{type:'button',cls:'btn quiet',on:{click:flip}},'收起')]:[]));
    else{const v=val();w.replaceChildren(h('button',{type:'button',cls:'tapf','aria-expanded':'false',on:{click:flip}},mine(v),h('small',null,v.some(x=>x)?'點這裡修改答案':'點這裡填答案')))}};
   lay();
   box.key=x=>{if(!open)return false;if(/^[0-9-]$/.test(x))put(x);else if(x==='+'||x==='±')put('±');else if(x==='Backspace')undo();else if(x==='Delete')put('');else if(x==='ArrowLeft'||x==='ArrowRight'){cur=Math.max(0,Math.min(C.length-1,cur+(x==='ArrowLeft'?-1:1)));paint();C[cur].focus({preventScroll:true})}else return false;return true};
   // 焦點停在哪一格，數字就填進哪一格；填完焦點跟著移到下一格
   w.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const i=C.indexOf(e.target),was=cur;if(i>=0)cur=i;if(box.key(e.key)){if(i>=0)C[cur].focus({preventScroll:true});e.preventDefault();e.stopPropagation()}else cur=was})}
  else if(mode==='read')w.append(h('div',null,boxes(i=>reveal&&`\\boxed{\\textcolor{darkgreen}{${q.answer[i]??''}}}`)));
  else w.append(...[mode!=='show'&&h('div',null,h('span',{cls:'sub'},'你的答案 '),mine(a)),h('div',null,h('span',{cls:'sub'},'正解 '),tex(fillTex(q,q.answer,true)))].filter(Boolean));
  body.append(w)}
 if(body.firstChild)out.append(body);
 if(q.type==='essay'&&mode==='do')out.append(h('p',{cls:'note',style:'margin-top:12px;font-family:var(--ui)'},'請在紙上寫出計算過程，再對照詳解自己給分。'));
 if(q.type==='essay'&&(mode==='show'||mode==='rev'))out.append(h('div',{cls:'ans'},h('b',{cls:'sub'},'參考答案 '),tex(q.answer)));
 if(extra)out.append(...[extra].flat().filter(Boolean));
 if(solved)box.append(h('div',{cls:'sol'},h('h3',null,'詳解'),solution(q)));
 return box}
function solution(q){return h('div',null,figure(q.solFig),h('ol',null,q.solution.split('\n').filter(x=>x.trim()).map(x=>h('li',null,tex(x)))),typeof tagRow==='function'&&tagRow(q))}
let toastT;const hush=()=>{if($('toast').dataset.k){clearTimeout(toastT);$('toast').replaceChildren()}}; // 開始新的作答時，收掉「回到練習」這類已經過時的通知
// 通知放在畫面底部。底部有選單或按鈕列時放在它上面；按鈕列沒有貼底、下面還放得下，就放在下面，才不會蓋住選項
const overDock=()=>{let y=innerHeight-12;for(const r of[...document.querySelectorAll('#nav,.dock,.askc')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>Math.min(innerWidth/2,400)&&r.top>innerHeight/2&&r.top<innerHeight).sort((a,b)=>b.bottom-a.bottom))if(y-r.bottom<80)y=Math.min(y,r.top);$('toast').style.bottom=innerHeight-y+12+'px'};
function toast(t,undo,label='復原',k=''){overDock();$('toast').dataset.k=k;clearTimeout(toastT);const off=()=>$('toast').replaceChildren(),wait=()=>{clearTimeout(toastT);toastT=setTimeout(off,undo?9000:3600)};
 $('toast').replaceChildren(h('div',{cls:'toast',on:{pointerenter:()=>clearTimeout(toastT),pointerleave:wait,focusin:()=>clearTimeout(toastT),focusout:wait}},h('span',null,t),undo&&h('button',{type:'button',on:{click:()=>{off();undo()}}},label)));wait()}
// 瀏覽器不讓網站存資料（無痕、空間滿了）時先放在記憶體，關掉分頁前都還在
// kept：這一頁最後讀進來或存下的樣子，和 raw 不同就是另一個分頁存過
const mem=new Map(),kept={},raw=k=>{try{return localStorage.getItem('qbank.'+MODE+'.'+k)}catch{return null}},store={get(k){if(mem.has(k))return JSON.parse(mem.get(k));try{return JSON.parse(localStorage.getItem('qbank.'+MODE+'.'+k))}catch{return null}},
 set(k,v){mem.delete(k);try{v==null?localStorage.removeItem('qbank.'+MODE+'.'+k):localStorage.setItem('qbank.'+MODE+'.'+k,JSON.stringify(v))}catch{mem.set(k,JSON.stringify(v??null))}kept[k]=raw(k)}};
function ago(t){const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`}
/* 線段 AB 上方的橫線與字母留一點距離（和公式小書相同）；純數字的循環小數不變 */
function segFix(t){let out='',i=0,k;while((k=t.indexOf('\\overline{',i))>=0){const a=k+10;let d=1,j=a;while(j<t.length&&d){if(t[j]==='{')d++;else if(t[j]==='}')d--;j++}const inner=t.slice(a,j-1);out+=t.slice(i,a)+(/[A-Za-z]/.test(inner.replace(/\\[A-Za-z]+/g,''))?'\\rule{0pt}{0.82em}':'')+segFix(inner)+'}';i=j}return out+t.slice(i)}
