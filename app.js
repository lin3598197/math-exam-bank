// GitHub 版的開機程式：只有做題功能。題目全部在 data 資料夾，更新題庫只要換掉那個資料夾
const db=null;
function render(){document.body.classList.add('stu');
 if(S.err)$('nav').hidden=true;
 if(S.err)return $('main').replaceChildren(h('div',{cls:'empty'},h('h2',null,'讀不到題庫'),h('p',null,S.err),h('p',null,h('button',{type:'button',cls:'btn pri',on:{click:()=>location.reload()}},'重新整理'))));
 if(S.loaded)studentView()}
async function boot(){S.view='student';const t=location.hash.slice(1);if(isTab(t))ST.tab=t;navSync();
 try{const r=await fetch('data/index.json',{cache:'no-cache'});if(!r.ok)throw 0;const ix=await r.json();window.QV=ix.v;const M={};
  await Promise.all(ix.files.map(async f=>{const r=await fetch(`data/${f}?v=${ix.v}`);if(r.status===404)return;if(!r.ok)throw 0;const j=await r.json();j.questions.forEach(q=>Q.set(q.id,q));j.groups.forEach(g=>G.set(g.id,g));Object.assign(M,j.meta)}));
  if(!Q.size)throw 0;window.META=M;dispatchEvent(new Event('qmeta'));S.loaded=true}
 catch{S.err=location.protocol==='file:'?'這個網頁要放到網站上才能讀題目，直接點開檔案不會顯示。':'題目檔案沒有載入，請檢查網路後重新整理。'}
 if(S.loaded)ST.m.done=oldDone();render();if(S.loaded&&!navigator.connection?.saveData)(window.requestIdleCallback||(f=>setTimeout(f,1500)))(()=>{for(const p of new Set([...Q.values(),...G.values()].map(q=>q.fig?.p).filter(Boolean)))pack(p).t.catch(()=>{})})}
