/* 題庫的手寫與數學畫圖。引擎（10～50）取自公式小書的投影筆跡，00 與 90 是題庫的銜接。由 draw/build.py 組成 site/draw.js，請勿直接改 site/draw.js */
(() => {
'use strict';
let T = null, INK = null, H = null; // T：工具狀態；INK：這一題的筆跡；H：掛載的畫面 {el, scroll, stage, content, cv, tools, name}
const $ = id => (id === 'ink' ? H && H.cv : id === 'tv' ? H && H.el : document.getElementById(id));
const app = { addEventListener: (t, f) => document.addEventListener(t, f) };
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const toast = m => window.toast ? window.toast(m) : 0;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* 畫面寬 ＝ UW 個單位。電腦與投影是 4800（和公式小書相同）；手機較窄，單位數減少，字和圖才不會太小 */
const UW = () => { const w = H && H.stage ? H.stage.clientWidth : 0; return w ? Math.max(1500, Math.min(4800, Math.round(w / 0.2))) : 4800; };
const VY = () => (H && !(T && T.board) ? Math.round(H.scroll.scrollTop * UW() / (H.stage.clientWidth || 1)) : 0); // 目前捲到哪裡（單位），新圖形放在看得到的地方
const VH = () => (H ? Math.round(H.scroll.clientHeight * UW() / (H.stage.clientWidth || 1)) : 2260);

/* 數學輔助：分數、根式、π 的文字（取自公式小書） */
const DEG = Math.PI / 180;
/* ---------- exact-value helpers: BigInt rationals + simple surds (no decimal approximations in displayed text) ---------- */
const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { const t = a % b; a = b; b = t; } return a; };
const Rt = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return { n: n / g, d: d / g }; };
function Q(v) { // number | bigint | Rat -> Rat (floats from sliders are recovered by continued fractions, tol 1e-9)
  if (typeof v === 'bigint') return Rt(v);
  if (v && typeof v === 'object') return v;
  if (typeof v !== 'number' || !isFinite(v)) throw new Error('Q: bad value ' + v);
  if (Number.isInteger(v)) return Rt(v);
  let x = v, h0 = 0, h1 = 1, k0 = 1, k1 = 0;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(x), h = a * h1 + h0, k = a * k1 + k0;
    if (Math.abs(v - h / k) < 1e-9) return Rt(h, k);
    h0 = h1; h1 = h; k0 = k1; k1 = k;
    const r = x - a; if (r < 1e-12) break; x = 1 / r;
  }
  throw new Error('Q: not rational ' + v);
}
const qa = (a, b) => { a = Q(a); b = Q(b); return Rt(a.n * b.d + b.n * a.d, a.d * b.d); };
const qm = (a, b) => { a = Q(a); b = Q(b); return Rt(a.n * b.n, a.d * b.d); };
const qng = a => { a = Q(a); return { n: -a.n, d: a.d }; };
const qs = (a, b) => qa(a, qng(b));
const qd = (a, b) => { a = Q(a); b = Q(b); return Rt(a.n * b.d, a.d * b.n); };
const qsg = a => { a = Q(a); return a.n > 0n ? 1 : a.n < 0n ? -1 : 0; };
const qc = (a, b) => qsg(qs(a, b));
const qab = a => (qsg(a) < 0 ? qng(a) : Q(a));
const qp = (a, k) => { let r = Rt(1); for (let i = 0; i < k; i++) r = qm(r, a); return r; };
/* frac(v): rational -> LaTeX (or plain text when txt) reduced fraction / integer, sign in front */
function frac(v, txt = false) {
  let r; try { r = Q(v); } catch (e) { return String(v); }
  const neg = r.n < 0n, n = neg ? -r.n : r.n, d = r.d;
  const body = d === 1n ? String(n) : txt ? n + '/' + d : (n < 10n && d < 10n ? `\\tfrac${n}${d}` : `\\tfrac{${n}}{${d}}`);
  return (neg ? (txt ? '−' : '-') : '') + body;
}
/* exact decimal text for slider inputs (finite decimals only; otherwise a fraction) */
function decT(v) {
  const r = Q(v), neg = r.n < 0n, n = neg ? -r.n : r.n; let t = r.d;
  while (t % 2n === 0n) t /= 2n; while (t % 5n === 0n) t /= 5n;
  if (t !== 1n) return frac(r, true);
  let pw = 1n, e = 0; while (pw % r.d !== 0n) { pw *= 10n; e++; }
  let s = String(n * (pw / r.d));
  if (e) { s = s.padStart(e + 1, '0'); s = s.slice(0, -e) + '.' + s.slice(-e); s = s.replace(/0+$/, '').replace(/\.$/, ''); }
  return (neg ? '−' : '') + s;
}
const sgnT = v => (qsg(v) < 0 ? '− ' + decT(qng(v)) : '+ ' + decT(v));
const sgnL = v => (qsg(v) < 0 ? '-' + frac(qng(v)) : '+' + frac(v));
/* [[係數, 文字], …] -> 式子：係數 ±1 省略、0 項不寫、全為 0 寫 0。linS 純文字，linL 給 LaTeX */
const linS = (list, num = decT) => { let o = ''; list.forEach(([c, s]) => { const g = qsg(c); if (!g) return; const a = qab(c), body = (s && qc(a, 1) === 0 ? '' : num(a) + (/^(sin|cos)/.test(s) ? ' ' : '')) + s; o += o ? (g < 0 ? ' − ' : ' + ') + body : (g < 0 ? '−' : '') + body; }); return o || '0'; };
const linL = list => { let o = ''; list.forEach(([c, s]) => { const g = qsg(c); if (!g) return; const a = qab(c); o += (g < 0 ? '-' : o ? '+' : '') + (s && qc(a, 1) === 0 ? '' : frac(a)) + s; }); return o || '0'; };
/* surds: {m: Rat} means sum of c_m * sqrt(m), m squarefree (m = 1 is the rational part) */
const S0 = (m, c) => ({ [m]: Q(c) });
const sad = (a, b) => { const o = {}; [a, b].forEach(S => Object.keys(S).forEach(m => { o[m] = o[m] ? qa(o[m], S[m]) : S[m]; })); return o; };
const smu = (a, b) => { let o = {}; for (const m1 in a) for (const m2 in b) { const x = Number(m1), y = Number(m2), g = Number(bgcd(BigInt(x), BigInt(y))); o = sad(o, S0(x * y / (g * g), qm(qm(a[m1], b[m2]), g))); } return o; };
const ssc = (S, k) => smu(S, S0(1, k));
const sng = S => ssc(S, -1);
const sval = S => Object.keys(S).reduce((t, m) => t + Number(S[m].n) / Number(S[m].d) * Math.sqrt(Number(m)), 0);
function stexA(S, txt = false) { // -> [string, needsParenthesesWhenMultipliedBySymbol]
  const ent = Object.keys(S).map(m => [Number(m), S[m]]).filter(e => e[1].n !== 0n);
  if (!ent.length) return ['0', false];
  if (ent.length === 1 && ent[0][0] === 1) return [frac(ent[0][1], txt), false];
  ent.sort((x, y) => (x[0] === 1 ? -1 : y[0] === 1 ? 1 : y[0] - x[0]));
  let D = 1n; ent.forEach(e => { D = D / bgcd(D, e[1].d) * e[1].d; });
  let nums = ent.map(e => [e[0], e[1].n * (D / e[1].d)]);
  let g = D; nums.forEach(e => { g = bgcd(g, e[1]); });
  D /= g; nums = nums.map(e => [e[0], e[1] / g]);
  const rd = m => (txt ? '√' + m : m < 10 ? '\\sqrt' + m : `\\sqrt{${m}}`), mn = txt ? '−' : '-', pl = txt ? ' + ' : '+', mi = txt ? ' − ' : '-';
  let neg = false;
  if (D > 1n && nums[0][1] < 0n) { neg = true; nums = nums.map(e => [e[0], -e[1]]); }
  let body = '';
  nums.forEach((e, i) => { const n = e[1], a = n < 0n ? -n : n; body += (i === 0 ? (n < 0n ? mn : '') : (n < 0n ? mi : pl)) + (e[0] === 1 ? String(a) : (a === 1n ? '' : String(a)) + rd(e[0])); });
  if (D === 1n) return [body, nums.length > 1];
  const s = txt ? (nums.length > 1 ? '(' + body + ')' : body) + '/' + D : `\\tfrac{${body}}{${D}}`;
  return [(neg ? mn : '') + s, false];
}
const stex = (S, txt) => stexA(S, txt)[0];
function sqf(n) { let s = 1, m = Number(n); for (let i = 2; i * i <= m; i++) while (m % (i * i) === 0) { m /= i * i; s *= i; } return [s, m]; }
function surdQ(q) { q = Q(q); if (q.n < 0n) throw new Error('surdQ: negative'); if (q.n === 0n) return {}; const [s, m] = sqf(q.n * q.d); return S0(m, Rt(s, q.d)); }
/* radQ(q, k): k * sqrt(q) as simplified, denominator-rationalised LaTeX;  rad(n): sqrt(n) */
const radQ = (q, k = 1) => stex(ssc(surdQ(q), k));
const rad = n => radQ(n);
const radExp = n => { if (Number(n) === 0) return '0'; const p = `\\sqrt{${n}}`, r = rad(n); return r === p || r === '\\sqrt' + n ? p : p + '=' + r; };
/* pi(k, n) = k*pi/n ; piDeg(deg) = deg degrees in radians */
function piQ(k) { const r = Q(k); if (r.n === 0n) return '0'; const neg = r.n < 0n, n = neg ? -r.n : r.n, p = n === 1n ? '\\pi' : n + '\\pi'; return (neg ? '-' : '') + (r.d === 1n ? p : `\\tfrac{${p}}{${r.d}}`); }
const pi = (k, n = 1) => piQ(Rt(k, n));
const piDeg = deg => piQ(qd(deg, 180));
function piT(k) { const r = Q(k); if (r.n === 0n) return '0'; const neg = r.n < 0n, n = neg ? -r.n : r.n; return (neg ? '−' : '') + (n === 1n ? 'π' : n + 'π') + (r.d === 1n ? '' : '/' + r.d); }
/* exact trig values at multiples of 15 degrees */
const sinTab = { 0: {}, 15: sad(S0(6, Rt(1, 4)), S0(2, Rt(-1, 4))), 30: S0(1, Rt(1, 2)), 45: S0(2, Rt(1, 2)), 60: S0(3, Rt(1, 2)), 75: sad(S0(6, Rt(1, 4)), S0(2, Rt(1, 4))), 90: S0(1, 1) };
const tanTab = { 0: {}, 15: sad(S0(1, 2), S0(3, -1)), 30: S0(3, Rt(1, 3)), 45: S0(1, 1), 60: S0(3, 1), 75: sad(S0(1, 2), S0(3, 1)) };
function trigS(fn, deg) { // surd, or null when not a special angle, or 'U' when undefined
  if (!Number.isInteger(deg) || deg % 15) return null;
  const a = ((deg % 360) + 360) % 360;
  if (fn === 'tan') { const t = a % 180; if (t === 90) return 'U'; return t < 90 ? tanTab[t] : sng(tanTab[180 - t]); }
  let ref, sg;
  if (fn === 'sin') { if (a <= 90) { ref = a; sg = 1; } else if (a <= 180) { ref = 180 - a; sg = 1; } else if (a <= 270) { ref = a - 180; sg = -1; } else { ref = 360 - a; sg = -1; } return ssc(sinTab[ref], sg); }
  if (a <= 90) { ref = a; sg = 1; } else if (a <= 180) { ref = 180 - a; sg = -1; } else if (a <= 270) { ref = a - 180; sg = -1; } else { ref = 360 - a; sg = 1; }
  return ssc(sinTab[90 - ref], sg);
}
const trigSym = (fn, deg) => { const d = Q(deg), neg = d.n < 0n, t = decT(neg ? qng(d) : d); return neg ? `\\${fn}(-${t}^\\circ)` : `\\${fn} ${t}^\\circ`; };
const trig = (fn, deg) => { const S = trigS(fn, deg); return S === 'U' ? '\\text{不存在}' : S ? stex(S) : trigSym(fn, deg); };
const trigT = (fn, deg) => { const S = trigS(fn, deg); return S && S !== 'U' ? stex(S, true) : fn + ' ' + deg + '°'; };
/* clip an infinite line  A x + B y = C  to a window; returns [x1,y1,x2,y2] or null */
function clipLine(A, B, C, xmin, xmax, ymin, ymax) {
  const pts = [];
  if (Math.abs(B) > 1e-9) { [xmin, xmax].forEach(x => { const y = (C - A * x) / B; if (y >= ymin - 1e-9 && y <= ymax + 1e-9) pts.push([x, y]); }); }
  if (Math.abs(A) > 1e-9) { [ymin, ymax].forEach(y => { const x = (C - B * y) / A; if (x >= xmin - 1e-9 && x <= xmax + 1e-9) pts.push([x, y]); }); }
  if (pts.length < 2) return null;
  let best = [pts[0], pts[1]], bd = -1;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (d > bd) { bd = d; best = [pts[i], pts[j]]; } }
  return [best[0][0], best[0][1], best[1][0], best[1][1]];
}

/* full-width punctuation for demo captions (math inside $..$ untouched) */
const DEMOS = { wave: {
  eq(s) { const x = linS([[s.b, 'x']]), arg = s.c === 0 ? ' ' + x : '(' + x + (s.c < 0 ? ' − ' : ' + ') + piT(qd(Math.abs(s.c), 4)) + ')'; return 'y = ' + linS([[s.a, s.fn + arg], [s.d, '']]); },
} };

/* ===== 投影的筆跡與數學畫圖（ink.js） =====
   座標以畫面寬的 1/4800 為單位（100＝1rem）。INK.d[張] = 物件陣列，存在這台裝置。
   物件：k 種類、c 顏色 0～4、w 粗細 0～2、d 虛線、p 控制點 [x,y,…]；其他欄位見 IGEO */
const IC = ['#15202b', '#2352c8', '#d0342c', '#16803c', '#d9670b'], ICN = ['黑色', '藍色', '紅色', '綠色', '橘色'], IW = [9, 17, 30], IWN = ['細', '中', '粗'], IH = [80, 130, 200], IU = [120, 170, 240];
const ISH = [['seg', '線段'], ['line', '直線'], ['ray', '射線'], ['vec', '向量'], ['pt', '點'], ['tri', '三角形'], ['poly', '多邊形'], ['reg', '正多邊形'], ['rect', '矩形'], ['par4', '平行四邊形'], ['rhom', '菱形'], ['trap', '梯形'], ['circ', '圓'], ['ell', '橢圓'], ['sect', '扇形'], ['ax', '坐標軸'], ['grid', '方格'], ['nl', '數線'], ['fn', '函數'], ['uc', '單位圓'], ['pbl', '拋物線'], ['cel', '橢圓（焦點）'], ['hyp', '雙曲線'], ['sp', '空間坐標'], ['pln', '平面'], ['pl2', '兩平面相交'], ['tet', '正四面體'], ['cube', '正方體'], ['oct', '正八面體'], ['cub', '長方體'], ['ppd', '平行六面體'], ['pr3', '三角柱'], ['pr6', '六角柱'], ['py3', '三角錐'], ['pyr', '四角錐'], ['py6', '六角錐'], ['fr4', '角錐台'], ['cyl', '圓柱'], ['cone', '圓錐'], ['dco', '雙圓錐'], ['fco', '圓台'], ['sph', '球'], ['hem', '半球'], ['venn', '文氏圖'], ['tree', '樹狀圖'], ['norm', '常態分布']];
const ISN = Object.fromEntries(ISH), LINES = { seg: 1, line: 1, ray: 1, vec: 1 }, BOXES = { ell: 1, rect: 1, grid: 1 };
const IB = [[2, '2'], [3, '3'], [10, '10'], [1 / 2, '1/2'], [1 / 3, '1/3']]; // 指數、對數的底
const IFN = { l: ['一次', { a: 1, b: 0 }], q: ['二次', { a: 1, b: 0, c: 0 }], t: ['三次', { a: 1, b: 0, c: 0, d: 0 }], s: ['sin', { a: 1, b: 1, c: 0, d: 0 }], o: ['cos', { a: 1, b: 1, c: 0, d: 0 }], e: ['指數', { a: 1, n: 0, d: 0 }], g: ['對數', { a: 1, n: 0, d: 0 }], b: ['絕對值', { a: 1, h: 0, k: 0 }], r: ['根號', { a: 1, h: 0, k: 0 }], v: ['分式', { a: 1, h: 0, k: 0 }], n: ['tan', { a: 1, b: 1, d: 0 }], k: ['圓', { h: 0, k: 0, r: 2 }] };
const NOD = /^(ax|nl|grid|pt|fn|sp|uc|norm)$/;
let ISET = Object.assign({ c: 0, sw: 18, hc: 0, hsw: 135, er: 0, ersw: 60, bg: 0, dash: 0, sh: 'seg', un: 1, pi: 0, gd: 0 }, store.get('qb-ink-set', {}) || {});
ISET.tb = 0; delete ISET.rc;
const isetSave = () => store.set('qb-ink-set', ISET);
const iL = () => (INK.d[tKey()] = INK.d[tKey()] || []), iHyp = (a, b, c, d) => Math.hypot(a - c, b - d);

/* ---------- 函數 ---------- */
function ifnF(o) { const f = ifnF0(o); return o.dm ? x => (x < o.dm[0] - 1e-9 || x > o.dm[1] + 1e-9 ? NaN : f(x)) : f; }
function ifnF0(o) {
  const v = o.v;
  if (o.f === 'l') return x => v.a * x + v.b; if (o.f === 'q') return x => (v.a * x + v.b) * x + v.c; if (o.f === 't') return x => ((v.a * x + v.b) * x + v.c) * x + v.d;
  if (o.f === 's' || o.f === 'o') { const g = o.f === 's' ? Math.sin : Math.cos; return x => v.a * g(v.b * x + v.c * Math.PI / 4) + v.d; }
  if (o.f === 'b') return x => v.a * Math.abs(x - v.h) + v.k; if (o.f === 'r') return x => (x < v.h - 1e-12 ? NaN : v.a * Math.sqrt(Math.max(0, x - v.h)) + v.k); if (o.f === 'v') return x => (Math.abs(x - v.h) < 1e-12 ? NaN : v.a / (x - v.h) + v.k); if (o.f === 'n') return x => (Math.abs(Math.cos(v.b * x)) < 1e-9 ? NaN : v.a * Math.tan(v.b * x) + v.d); if (o.f === 'k') return () => NaN;
  const b = IB[v.n][0]; return o.f === 'e' ? x => v.a * b ** x + v.d : x => (x <= 0 ? NaN : v.a * Math.log(x) / Math.log(b) + v.d);
}
function ifnEq(o) { // ^{} _{} 為上下標
  const v = o.v, j = l => 'y = ' + linS(l);
  if (o.f === 'l') return j([[v.a, 'x'], [v.b, '']]); if (o.f === 'q') return j([[v.a, 'x^{2}'], [v.b, 'x'], [v.c, '']]); if (o.f === 't') return j([[v.a, 'x^{3}'], [v.b, 'x^{2}'], [v.c, 'x'], [v.d, '']]);
  if (o.f === 's' || o.f === 'o') return DEMOS.wave.eq({ a: v.a, b: v.b, c: v.c, d: v.d, fn: o.f === 's' ? 'sin' : 'cos' });
  if (/[brvnk]/.test(o.f)) {
    const N = q => decT(Math.round(q * 1e4) / 1e4), sh = (s, q) => (q ? `${s} ${q > 0 ? '−' : '+'} ${N(Math.abs(q))}` : s), tail = q => (q ? (q > 0 ? ' + ' : ' − ') + N(Math.abs(q)) : ''), co = v.a === 1 || v.a === undefined ? '' : v.a === -1 ? '−' : N(v.a);
    if (o.f === 'k') { const p = (s, q) => (q ? `(${sh(s, q)})^{2}` : `${s}^{2}`); return `${p('x', v.h)} + ${p('y', v.k)} = ${N(v.r * v.r)}`; } if (!v.a) return 'y = ' + N(o.f === 'n' ? v.d : v.k);
    if (o.f === 'b') return `y = ${co}|${sh('x', v.h)}|${tail(v.k)}`; if (o.f === 'r') return `y = ${co}√${v.h ? `(${sh('x', v.h)})` : 'x'}${tail(v.k)}`; if (o.f === 'v') return `y = ${v.a < 0 ? '−' : ''}${N(Math.abs(v.a))}/${v.h ? `(${sh('x', v.h)})` : 'x'}${tail(v.k)}`; return `y = ${co ? co + ' ' : ''}tan ${v.b === 1 ? 'x' : N(v.b) + 'x'}${tail(v.d)}`;
  }
  const b = IB[v.n][1], t = v.a === 0 ? '' : o.f === 'e' ? (v.a === 1 ? '' : v.a === -1 ? '−' : decT(v.a) + '·') + (b.includes('/') ? '(' + b + ')' : b) + '^{x}' : (v.a === 1 ? '' : v.a === -1 ? '−' : decT(v.a) + ' ') + 'log_{' + b + '} x';
  return 'y = ' + (t || (v.d ? '' : '0')) + (v.d ? (t ? (v.d > 0 ? ' + ' : ' − ') + decT(Math.abs(v.d)) : decT(v.d)) : '');
}

/* ---------- 每種物件的線條與文字：畫圖、點選、擦除共用 ---------- */
const iArc = (cx, cy, rx, ry, a, b, n = 48) => { const p = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; p.push(cx + rx * Math.cos(t), cy + ry * Math.sin(t)); } return p; };
const ZS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100]; // 一格代表多少
function iAx(o) { const u = IU[o.u], zz = ZS[o.z === undefined ? 3 : o.z], zx = o.pi ? Math.max(1, Math.min(2, Math.round(zz))) : zz, [a, b, c, d, ox, oy] = o.p, x0 = Math.min(a, c), x1 = Math.max(a, c), y0 = Math.min(b, d), y1 = Math.max(b, d); return { u: u / zz, tk: u, zy: zz, zx, x0, x1, y0, y1, ox, oy, nx0: -Math.floor((ox - x0 - 50) / u), nx1: Math.floor((x1 - ox - 90) / u), ny0: -Math.floor((y1 - oy - 50) / u), ny1: Math.floor((oy - y0 - 90) / u), kx: o.pi ? u / (Math.PI / 2) / zx : u / zz }; }
const iPiT = k => { const n = Math.abs(k), s = k < 0 ? '−' : ''; return s + (n % 2 ? (n === 1 ? 'π/2' : n + 'π/2') : n === 2 ? 'π' : n / 2 + 'π'); };
function IGEO(o, L) { // -> {l:[{p,d,w,c}], a:[[x,y,角度]], t:[[x,y,字,大小,對齊]], q:[[x,y,半徑]]}
  const G = { l: [], a: [], t: [], q: [] }, p = o.p, [x, y, z, w] = p, add = (q, e) => G.l.push(Object.assign({ p: q }, e));
  if (o.hid || gone(o)) return G; if (IGEO4(o, L, G) || IGEO2(o, L, G) || IGEO3(o, L, G)) return G;
  if (o.k === 'p' || o.k === 'h') add(p);
  else if (LINES[o.k]) {
    const n = iHyp(x, y, z, w) || 1, dx = (z - x) / n, dy = (w - y) / n, E = 20000;
    add([o.k === 'line' ? x - dx * E : x, o.k === 'line' ? y - dy * E : y, o.k === 'line' || o.k === 'ray' ? z + dx * E : z, o.k === 'line' || o.k === 'ray' ? w + dy * E : w]);
    if (o.k === 'vec') G.a.push([z, w, Math.atan2(dy, dx)]);
  } else if (o.k === 'circ') { add(iArc(x, y, iHyp(x, y, z, w), iHyp(x, y, z, w), 0, 2 * Math.PI, 96)); G.q.push([x, y, 14]); }
  else if (o.k === 'poly') add([...p, x, y]);
  else if (BOXES[o.k]) {
    const X0 = Math.min(x, z), X1 = Math.max(x, z), Y0 = Math.min(y, w), Y1 = Math.max(y, w), W = X1 - X0, H = Y1 - Y0;
    if (o.k === 'rect') add([X0, Y0, X1, Y0, X1, Y1, X0, Y1, X0, Y0]);
    else if (o.k === 'grid') { const u = IU[o.u], nx = Math.max(1, Math.round(W / u)), ny = Math.max(1, Math.round(H / u)); for (let i = 0; i <= nx; i++) add([X0 + i * u, Y0, X0 + i * u, Y0 + ny * u], { w: 6, c: '#a9b6c6' }); for (let i = 0; i <= ny; i++) add([X0, Y0 + i * u, X0 + nx * u, Y0 + i * u], { w: 6, c: '#a9b6c6' }); }
  } else if (o.k === 'ax') {
    const A = iAx(o), st = A.tk < 150 ? 2 : 1, D = (n, m) => n % m === 0;
    if (o.g) { for (let i = A.nx0; i <= A.nx1; i++) if (i) add([A.ox + i * A.tk, A.oy - A.ny1 * A.tk, A.ox + i * A.tk, A.oy - A.ny0 * A.tk], { w: 5, c: '#c3cdd8', s: 1 }); for (let i = A.ny0; i <= A.ny1; i++) if (i) add([A.ox + A.nx0 * A.tk, A.oy - i * A.tk, A.ox + A.nx1 * A.tk, A.oy - i * A.tk], { w: 5, c: '#c3cdd8', s: 1 }); }
    add([A.x0, A.oy, A.x1, A.oy], { w: 11 }); add([A.ox, A.y1, A.ox, A.y0], { w: 11 }); G.a.push([A.x1, A.oy, 0, 11], [A.ox, A.y0, -Math.PI / 2, 11]);
    for (let i = A.nx0; i <= A.nx1; i++) if (i) { add([A.ox + i * A.tk, A.oy - 16, A.ox + i * A.tk, A.oy + 16], { w: 8 }); if (D(i, st)) G.t.push([A.ox + i * A.tk, A.oy + 74, o.pi ? iPiT(i * A.zx) : decT(i * A.zx), A.zx * Math.max(-A.nx0, A.nx1) >= 100 ? 50 : 62, 'center']); }
    for (let i = A.ny0; i <= A.ny1; i++) if (i) { add([A.ox - 16, A.oy - i * A.tk, A.ox + 16, A.oy - i * A.tk], { w: 8 }); if (D(i, st)) G.t.push([A.ox - 28, A.oy - i * A.tk + 21, decT(i * A.zy), 62, 'right']); }
    G.t.push([A.x1 - 6, A.oy - 34, 'x', 80, 'right'], [A.ox + 34, A.y0 + 52, 'y', 80, 'left'], [A.ox - 26, A.oy + 74, 'O', 70, 'right']);
  } else if (o.k === 'nl') {
    const u = IU[o.u], X0 = Math.min(x, z), X1 = Math.max(x, z), m = o.p[4], a = -Math.floor((m - X0 - 60) / u), b = Math.floor((X1 - m - 100) / u);
    add([X0, y, X1, y], { w: 11 }); G.a.push([X1, y, 0, 11]); for (let i = a; i <= b; i++) { add([m + i * u, y - 26, m + i * u, y + 26], { w: 9 }); G.t.push([m + i * u, y + 96, decT(i), 66, 'center']); }
  } else if (o.k === 'fn') {
    const X = L.find(q => q.k === 'ax' && q.id === o.ax); if (!X) return G; const A = iAx(X), f = ifnF(o), yt = A.oy - A.ny1 * A.tk - 40, yb = A.oy - A.ny0 * A.tk + 40; let s = [], pv = null;
    const flush = () => { if (s.length > 3) add(s); s = []; };
    const a = A.ox + A.nx0 * A.tk - 30, n = 480, h = (A.nx1 * A.tk + 30 - A.nx0 * A.tk + 30) / n, H = yb - yt, Yv = px => { const v = f((px - A.ox) / A.kx); return isFinite(v) ? A.oy - v * A.u : NaN; }, rim = (p, q) => { for (let i = 0; i < 26; i++) { const m = (p + q) / 2; if (isFinite(Yv(m))) p = m; else q = m; } return p; }; let pd = 0; // rim：定義域的邊
    if (o.f === 'k') add(iArc(A.ox + o.v.h * A.kx, A.oy - o.v.k * A.u, o.v.r * A.kx, o.v.r * A.u, 0, 2 * Math.PI, 120));
    else for (let i = 0; i <= n; i++) {
      const px = a + i * h, py = Yv(px), ok = py >= yt && py <= yb;
      if (pv && isFinite(pv[1]) !== isFinite(py)) { const q = isFinite(py) ? rim(px, pv[0]) : rim(pv[0], px), y = Yv(q); if (y >= yt && y <= yb) s.push(q, y); if (!isFinite(py)) flush(); }
      else if (pv && isFinite(py)) {
        const jump = Math.abs(py - pv[1]) > H * 0.8, nd = Yv(px + h) - py; let q = null;
        if (pv[2] && jump && pd && Math.sign(py - pv[1]) !== Math.sign(pd)) { s.push(pv[0] + h / 2, pd < 0 ? yt : yb); flush(); if (ok) s.push(px - h / 2, nd > 0 ? yt : yb); } // 越過鉛直漸近線
        else if (!pv[2] && ok && jump && nd && Math.sign(py - pv[1]) !== Math.sign(nd)) s.push(px - h / 2, nd > 0 ? yt : yb);
        else if (pv[2] !== ok) { const e = (ok ? pv[1] : py) < yt ? yt : yb, t = (e - pv[1]) / (py - pv[1]); s.push(pv[0] + t * (px - pv[0]), e); if (!ok) flush(); }
        pd = py - pv[1];
      }
      if (ok) s.push(px, py); pv = [px, py, ok];
    }
    flush(); const n0 = L.filter(q => q.k === 'fn' && q.ax === o.ax && !q.m).indexOf(o); // 式子預設排在右下角，拖藍圈可以移開
    o.at = o.m ? o.p : [A.x1 - 30, A.y1 - 30 - 108 * n0]; G.t.push([o.at[0], o.at[1], ifnEq(o), 82, 'right']); iFnX(o, G, L, A, f, X);
  } else if (o.k === 'pt') { G.q.push([x, y, 26]); if (o.co) { const s = (o.t || '') + iCoT(x, y); if (s) G.t.push([z, w + 32, s, 82, z >= x ? 'left' : 'right']); } else if (o.t) G.t.push([z, w + 32, o.t, 100, 'center']); }
  else if (o.k === 'ang' || o.k === 'ra') {
    const [vx, vy, ax, ay, bx, by] = p, a = Math.atan2(ay - vy, ax - vx); let g = Math.atan2(by - vy, bx - vx) - a; while (g <= -Math.PI) g += 2 * Math.PI; while (g > Math.PI) g -= 2 * Math.PI;
    if (o.k === 'ra') { const r = 85, b = a + g; add([vx + r * Math.cos(a), vy + r * Math.sin(a), vx + r * (Math.cos(a) + Math.cos(b)), vy + r * (Math.sin(a) + Math.sin(b)), vx + r * Math.cos(b), vy + r * Math.sin(b)]); }
    else { const r = 150, s = o.t === '度' ? Math.round(Math.abs(g) * 180 / Math.PI) + '°' : o.t, R = r + (o.t === '度' ? 110 : 75) + Math.max(0, 60 - 80 * Math.abs(g)); add(iArc(vx, vy, r, r, a, a + g, 32)); if (s) G.t.push([vx + R * Math.cos(a + g / 2), vy + R * Math.sin(a + g / 2) + 26, s, 84, 'center']); }
  } else if (o.k === 'tk') { const n = iHyp(x, y, z, w) || 1, dx = (z - x) / n, dy = (w - y) / n; for (let i = 0; i < o.n; i++) { const m = (i - (o.n - 1) / 2) * 38, cx = (x + z) / 2 + dx * m, cy = (y + w) / 2 + dy * m; add([cx - dy * 48, cy + dx * 48, cx + dy * 48, cy - dx * 48]); } }
  return G;
}
let IGC = new WeakMap(); const iGeo = o => { let g = IGC.get(o); if (!g) { g = IGEO(o, iL()); IGC.set(o, g); } return g; }; let iStale = () => { IGC = new WeakMap(); };

/* ---------- 畫到畫布 ---------- */
function iText(g, x, y, s, size, al, halo) { // 單一英文字母用斜體，^{} _{} 上下標
  const R = []; String(s).split(/([\^_]\{[^}]*\})/).forEach(b => { const m = /^([\^_])\{(.*)\}$/.exec(b); (m ? m[2] : b).split(/([A-Za-z]+|[α-ωπ])/).forEach(t => { if (t) R.push([t, (/^[A-Za-z]$/.test(t) || /^[α-ω]$/.test(t)) && t !== 'π' && !(m && /log/.test(s) && m[1] === '_') ? 'italic ' : '', m ? size * 0.68 : size, !m ? 0 : m[1] === '^' ? -size * 0.38 : size * 0.2]); }); });
  const F = r => `${r[1]}${r[2]}px ${r[1] ? 'KaTeX_Math' : 'KaTeX_Main'}, "Noto Serif TC", serif`; let W = 0; R.forEach(r => { g.font = F(r); r[4] = g.measureText(r[0]).width; W += r[4]; });
  let X = al === 'center' ? x - W / 2 : al === 'right' ? x - W : x; R.forEach(r => { g.font = F(r); if (halo) { g.strokeStyle = '#fff'; g.lineWidth = 16; g.setLineDash([]); g.strokeText(r[0], X, y + r[3]); } g.fillText(r[0], X, y + r[3]); X += r[4]; }); return W;
}
function iDraw(g, o, top) { // top：最後再補坐標軸的刻度字，才不會被曲線蓋住
  const G = iGeo(o), hi = o.k === 'h', W = o.sw || (hi ? IH[o.w] : IW[o.w] || 17), col = hi ? `rgba(${IHC[o.c || 0]}, ${HA})` : IC[o.c] || IC[0];
  if (o.fl && !top && G.l[0]) { const p = G.l[0].p; g.globalAlpha = 0.16; g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); g.globalAlpha = 1; }
  if (top) { g.fillStyle = col; G.t.forEach(([x, y, s, z, al, c]) => { g.fillStyle = c || col; iText(g, x, y, s, z, al, 1); }); return; }
  G.l.forEach(l => {
    const p = l.p, w = l.w || W, d = l.d || (o.d && !l.w); if (l.f) { g.globalAlpha = l.f > 1 ? 0.2 : 0.1; g.fillStyle = l.c || col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); g.globalAlpha = 1; if (w < 1) return; } g.strokeStyle = l.c || col; g.lineWidth = w; g.setLineDash(d ? [w * 2.2 + 32, w * 1.6 + 30] : []); g.beginPath(); g.moveTo(p[0], p[1]);
    if (p.length < 4) g.lineTo(p[0] + 1, p[1]);
    else if (o.k === 'p' || hi || l.sm) { for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); g.lineTo(p[p.length - 2], p[p.length - 1]); }
    else for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.stroke();
  });
  g.setLineDash([]); g.fillStyle = col;
  G.a.forEach(([x, y, a, w0, c0]) => { g.fillStyle = c0 || col; const s = 62 + (w0 || W) * 2.1, c = Math.cos(a), n = Math.sin(a), e = (w0 || W) * 0.7; g.beginPath(); g.moveTo(x + c * e, y + n * e); g.lineTo(x - s * c + s * 0.38 * n, y - s * n - s * 0.38 * c); g.lineTo(x - s * 0.72 * c, y - s * 0.72 * n); g.lineTo(x - s * c - s * 0.38 * n, y - s * n + s * 0.38 * c); g.closePath(); g.fill(); });
  G.q.forEach(([x, y, r, c]) => { g.fillStyle = c || col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  G.t.forEach(([x, y, s, z, al, c]) => { g.fillStyle = c || col; iText(g, x, y, s, z, al); });
}
function iAll(g) { const L = INK.d[tKey()] || []; L.filter(o => o.k === 'h').forEach(o => iDraw(g, o)); L.filter(o => o.k !== 'h').forEach(o => { if (!(INK.cur && INK.cur.mv && (o === INK.sel || (INK.ms && INK.ms.includes(o))))) iDraw(g, o); }); L.forEach(o => { if (o.k !== 'p' && o.k !== 'pt' && !(INK.cur && INK.cur.mv && (o === INK.sel || (INK.ms && INK.ms.includes(o))))) iDraw(g, o, 1); }); }
function inkPaint(live) {
  const c = $('ink'); if (!c || !T || !INK) return; const r = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(12e6 / (r.width * r.height || 1))), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w) return;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; live = false; }
  const k = w / UW(), set = g => { g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = g.lineJoin = 'round'; };
  if (!live || !INK.base || INK.base.width !== w || INK.base.height !== h) { // 已完成的筆跡先畫在底稿，寫字時只補正在畫的那一筆
    const B = INK.base = INK.base || document.createElement('canvas'); B.width = w; B.height = h; const b = B.getContext('2d'); set(b);
    iAll(b);
  }
  let y0 = 0, y1 = h; // 寫字時只重畫看得到的那一段（頁面很長時才順）；band 記住這一筆期間畫過的範圍，捲動也不留殘影
  if (live) { const v = H.scroll.getBoundingClientRect(), B = INK.band || [h, 0]; y0 = Math.max(0, Math.min(B[0], Math.floor((v.top - r.top) * h / r.height) - 8)); y1 = Math.min(h, Math.max(B[1], Math.ceil((v.bottom - r.top) * h / r.height) + 8)); }
  INK.band = live && (INK.cur || (INK.las && INK.las.length)) ? [y0, y1] : null; const n = Math.max(1, y1 - y0);
  const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(0, y0, w, n); g.clip(); g.clearRect(0, y0, w, n); g.drawImage(INK.base, 0, y0, w, n, 0, y0, w, n); set(g);
  if (INK.cur && INK.cur.mv) { if (INK.sel) iDraw(g, INK.sel); if (INK.ms) INK.ms.forEach(o => iDraw(g, o)); }
  if (INK.cur && INK.cur.o) iDraw(g, INK.cur.o);
  if (INK.pend) { const q = INK.pend.p, o = { ...INK.pend, k: 'p' }; g.strokeStyle = g.fillStyle = IC[o.c]; g.lineWidth = o.sw || 17; g.beginPath(); g.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.stroke(); for (let i = 0; i < q.length; i += 2) { g.beginPath(); g.arc(q[i], q[i + 1], i ? 18 : 30, 0, 7); g.fill(); } }
  if (INK.step) { g.strokeStyle = 'rgba(217, 103, 11, 0.45)'; g.lineWidth = 50; (INK.step.e ? [{ p: INK.step.e }] : INK.step.o ? iGeo(INK.step.o).l : []).forEach(l => { g.beginPath(); for (let i = 0; i < l.p.length; i += 2) g.lineTo(l.p[i], l.p[i + 1]); g.stroke(); }); }
  if (INK.cur && INK.cur.box) { const [a, b, c1, d1] = INK.cur.box; g.fillStyle = 'rgba(35, 82, 200, 0.08)'; g.strokeStyle = IC[1]; g.lineWidth = 7; g.setLineDash([34, 26]); g.fillRect(a, b, c1 - a, d1 - b); g.strokeRect(a, b, c1 - a, d1 - b); g.setLineDash([]); }
  if (INK.ms && T.tool === 'sel') { const b = msBox(); g.strokeStyle = '#5a6a79'; g.lineWidth = 7; g.setLineDash([34, 26]); g.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); g.setLineDash([]); g.beginPath(); g.arc(b[2], b[3], 40, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 10; g.strokeStyle = IC[1]; g.stroke(); }
  if (INK.cur && INK.cur.tool === 'era' && ISET.er) { g.strokeStyle = '#5a6a79'; g.lineWidth = 7; g.beginPath(); g.arc(INK.cur.l[0], INK.cur.l[1], ISET.ersw, 0, 7); g.stroke(); }
  lasPaint(g);
  if (INK.snap) { g.strokeStyle = '#d9670b'; g.lineWidth = 9; g.beginPath(); g.arc(INK.snap[0], INK.snap[1], 48, 0, 7); g.stroke(); }
  if (INK.sel && T.tool === 'sel') { const b = iBox(INK.sel); g.strokeStyle = '#5a6a79'; g.lineWidth = 7; g.setLineDash([34, 26]); g.strokeRect(b[0] - 50, b[1] - 50, b[2] - b[0] + 100, b[3] - b[1] + 100); g.setLineDash([]); iHand(INK.sel).forEach(([x, y, i]) => { const t = i === 'r'; g.beginPath(); g.arc(x, y, t ? 58 : 34, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 10; g.strokeStyle = t || i === 'g' ? IC[4] : IC[1]; g.stroke(); if (t) { g.lineWidth = 8; g.beginPath(); g.arc(x, y, 27, 0.5, 5.4); g.stroke(); g.beginPath(); g.moveTo(x + 32, y - 34); g.lineTo(x + 18, y - 17); g.lineTo(x + 2, y - 34); g.stroke(); } }); }
  g.restore();
}
const iBox = o => { const G = iGeo(o), q = []; if (!G.l.length && !G.t.length && !G.q.length) return [0, 0, 100, 100]; G.l.forEach(l => { if (!LINES[o.k]) for (let i = 0; i < l.p.length; i += 2) q.push([l.p[i], l.p[i + 1]]); }); if (LINES[o.k]) q.push(o.p.slice(0, 2), o.p.slice(2, 4)); G.t.forEach(t => q.push([t[0], t[1] - 60], [t[0], t[1]])); G.q.forEach(t => q.push([t[0], t[1]])); return [Math.min(...q.map(a => a[0])), Math.min(...q.map(a => a[1])), Math.max(...q.map(a => a[0])), Math.max(...q.map(a => a[1]))]; };
const iHand = o => { if (o.k === 'mz') return o.an ? [[o.an[0] + o.p[0], o.an[1] + o.p[1] + 60, 'lb']] : []; if (o.fx) return o.fx.t === 'on' ? [[o.p[0], o.p[1], 0]] : []; if (o.er) return []; if (LINKED[o.k] || o.k === 'tf') return iHand3(o); if (ROT[o.k] || o.k === 'sq' || o.k === 'sect' || o.k === 'uc') return iHand2(o); if (o.k === 'p' || o.k === 'h' || o.k === 'tk' || o.k === 'ang' || o.k === 'ra') return []; if (o.k === 'fn') return o.at ? [[o.at[0] + 45, o.at[1] - 30, 0]] : []; if (o.k === 'nl') return [[o.p[0], o.p[1], 0], [o.p[2], o.p[1], 2], [o.p[4], o.p[1], 4]]; const H = []; for (let i = 0; i < o.p.length; i += 2) if (!(o.k === 'pt' && i && !o.t)) H.push([o.p[i], o.p[i + 1], i]); return H; };

/* ---------- 距離、對齊 ---------- */
const iSegD = (x, y, a, b, c, d) => { const bx = c - a, by = d - b, l = bx * bx + by * by, t = l ? Math.max(0, Math.min(1, ((x - a) * bx + (y - b) * by) / l)) : 0; return iHyp(a + t * bx, b + t * by, x, y); };
function iDist(o, x, y) {
  const G = iGeo(o); let m = Infinity; G.l.forEach(l => { const p = l.p; if (p.length < 4) m = Math.min(m, iHyp(p[0], p[1], x, y)); for (let i = 2; i < p.length; i += 2) m = Math.min(m, iSegD(x, y, p[i - 2], p[i - 1], p[i], p[i + 1])); });
  G.q.forEach(q => { m = Math.min(m, iHyp(q[0], q[1], x, y)); }); if (o.k !== 'ax' && o.k !== 'nl') G.t.forEach(t => { const w = String(t[2]).replace(/[\^_{}]/g, '').length * t[3] * 0.46, x0 = t[4] === 'right' ? t[0] - w : t[4] === 'center' ? t[0] - w / 2 : t[0]; if (x > x0 - 20 && x < x0 + w + 20 && y > t[1] - t[3] && y < t[1] + 25) m = 0; });
  return m - (o.k === 'h' ? (o.sw || IH[o.w]) / 2 : 0) + (o.k === 'hp' ? 40 : 0);
}
function iEdges() { // 所有直的邊
  const E = []; iL().forEach(o => { if (gone(o)) return; if (LINES[o.k]) E.push(iGeo(o).l[0].p); else if (/^(poly|rect|reg|par4|rhom|trap|tree)$/.test(o.k) || PH3[o.k] || FLAT3[o.k]) iGeo(o).l.forEach(l => { if (l.w !== 0.01 && l.p.length < 40) for (let i = 2; i < l.p.length; i += 2) E.push(l.p.slice(i - 2, i + 2)); }); else if (o.k === 'ax') { const A = iAx(o); E.push([A.x0, A.oy, A.x1, A.oy], [A.ox, A.y0, A.ox, A.y1]); } }); return E;
}
function iCross(e, f) { const [a, b, c, d] = e, [p, q, r, s] = f, D = (c - a) * (s - q) - (d - b) * (r - p); if (Math.abs(D) < 1e-6) return null; const t = ((p - a) * (s - q) - (q - b) * (r - p)) / D, u = ((p - a) * (d - b) - (q - b) * (c - a)) / D; return t < -0.001 || t > 1.001 || u < -0.001 || u > 1.001 ? null : [a + t * (c - a), b + t * (d - b)]; }
function iVerts(E) { const V = []; E.forEach(e => V.push(e.slice(0, 2), e.slice(2, 4))); for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length && V.length < 1500; j++) { const c = iCross(E[i], E[j]); if (c) V.push(c); } return V; }
function iSnap(x, y, ex) { // 吸到端點、交點、圓心、點、格子點
  let b = null, m = 62; const t = (a, c, k = 1) => { const d = iHyp(a, c, x, y) * k; if (d < m) { m = d; b = [a, c]; } };
  iVerts(iEdges()).forEach(v => t(v[0], v[1])); iL().forEach(o => { if (o === ex || gone(o)) return; if (CEN[o.k] || o.k === 'pt') { t(o.p[0], o.p[1]); if (o.k === 'uc') iGeo(o).q.forEach(q => t(q[0], q[1])); } else if (o.k === 'sq') iGeo(o).q.forEach(q => t(q[0], q[1])); else if (o.k === 'sph') t((o.p[0] + o.p[2]) / 2, (o.p[1] + o.p[3]) / 2); else if (o.k === 'ax') { const A = iAx(o); if (x > A.x0 && x < A.x1 && y > A.y0 && y < A.y1) t(A.ox + Math.round((x - A.ox) / A.tk) * A.tk, A.oy + Math.round((y - A.oy) / A.tk) * A.tk, 1.15); } else if (o.k === 'grid') { const u = IU[o.u], X = Math.min(o.p[0], o.p[2]), Y = Math.min(o.p[1], o.p[3]); if (x > X - 60 && x < Math.max(o.p[0], o.p[2]) + 60 && y > Y - 60 && y < Math.max(o.p[1], o.p[3]) + 60) t(X + Math.round((x - X) / u) * u, Y + Math.round((y - Y) / u) * u, 1.15); } else if (o.k === 'nl') { const u = IU[o.u]; t(o.p[4] + Math.round((x - o.p[4]) / u) * u, o.p[1]); } });
  if (INK.pend) t(INK.pend.p[0], INK.pend.p[1]); if (T.board && ISET.bg) t(Math.round(x / 160) * 160, Math.round(y / 160) * 160, 1.35);
  INK.snap = b; return b ? b.map(Math.round) : [Math.round(x), Math.round(y)];
}
function iEnd(x0, y0, x, y) { // 線的另一端：先吸點，再貼齊水平、鉛直、45°
  const s = iSnap(x, y); if (INK.snap && iHyp(...INK.snap, x0, y0) > 40) return s; INK.snap = null;
  const r = iHyp(x0, y0, x, y), a = Math.atan2(y - y0, x - x0), q = Math.round(a / (Math.PI / 4)) * Math.PI / 4; return Math.abs(a - q) < 0.06 ? [Math.round(x0 + r * Math.cos(q)), Math.round(y0 + r * Math.sin(q))] : [Math.round(x), Math.round(y)];
}
/* ---------- 變更：每次先留一份，可以復原 ---------- */
function iPush() { const k = tKey(), U = (INK.u[k] = INK.u[k] || []); delete INK.r[k]; U.push(JSON.stringify(INK.d[k] || [])); if (U.length > 60) U.shift(); }
function iDone() { iDoneHook(); iStale(); if (INK.d[tKey()] && !INK.d[tKey()].length) delete INK.d[tKey()]; inkDirty(); inkPaint(); tFoot(); }
function iAdd(o) { iPush(); iBind(o); iL().push(o); iDone(); }
function iUndo(re) {
  const k = tKey(), U = INK.u[k], V = (INK.r[k] = INK.r[k] || []), now = JSON.stringify(INK.d[k] || []); INK.sel = null; msOff(); if (T.pan === 'sel') T.pan = ''; INK.step = null;
  if (re) { if (V.length) { (INK.u[k] = U || []).push(now); INK.d[k] = JSON.parse(V.pop()); } }
  else if (INK.pend) { INK.pend.p.splice(-2); if (!INK.pend.p.length) INK.pend = null; } else if (U && U.length) { V.push(now); INK.d[k] = JSON.parse(U.pop()); } else if (INK.d[k] && INK.d[k].length) { V.push(now); INK.d[k].pop(); }
  iDone(); tPanel();
}
function iClear() { if (INK.d[tKey()]) iPush(); delete INK.d[tKey()]; INK.sel = INK.pend = INK.step = null; msOff(); iDone(); tPanel(); }
function iPick(o) { INK.sel = o; msOff(); if (o) T.pan = 'sel'; else if (T.pan === 'sel') T.pan = ''; tPanel(); inkPaint(); }
function iDel() { if (INK.ms) { msDel(); return; } const o = INK.sel; if (!o) return; iPush(); iKill(new Set([o])); iPick(null); iDone(); }
function iMove(o, dx, dy) { const t = q => { q.p = q.p.map((v, i) => Math.round(v + (i % 2 ? dy : dx))); }; t(o); if (o.k === 'ax') iL().forEach(q => { if (q.ax === o.id && q.m) t(q); }); }
function iCopy() { const o = INK.sel; if (!o) return; iPush(); const n = JSON.parse(JSON.stringify(o)); delete n.uid; delete n.b; delete n.fx; delete n.er; delete n.tr; delete n.ah; if (o.k === 'fn' || o.k === 'sq') { n.m = 0; n.c = (o.c + 1) % 5; delete n.uid; } else iMove(n, 160, 160); if (o.id) { n.id = iId(); iL().filter(q => q.ax === o.id && q.k !== 'hp').forEach(q => iL().push({ ...JSON.parse(JSON.stringify(q)), uid: undefined, ax: n.id, m: 0 })); } iL().push(n); iDone(); iPick(n); }
const iId = () => Date.now() % 1e9 + Math.floor(Math.random() * 1000);
function iFnNew(f) { // 沒有坐標軸就先畫一個
  iPush(); const L = iL(); let A = INK.sel && (INK.sel.k === 'ax' ? INK.sel : INK.sel.k === 'fn' ? L.find(q => q.id === INK.sel.ax) : null) || [...L].reverse().find(q => { if (q.k !== 'ax' || gone(q)) return false; const Y = iAx(q), h = Math.min(Y.y1, VY() + VH()) - Math.max(Y.y0, VY()); return h >= 0.5 * Math.min(Y.y1 - Y.y0, VH()); }); const tr = f === 's' || f === 'o' || f === 'n';
  if (!A) { const W = Math.min(2150, UW() - 120), HH = Math.min(1720, VH() - 120), x = T.board ? Math.min(700, UW() - W - 60) : Math.max(20, UW() - W - 100), y = VY() + 60; A = { k: 'ax', id: iId(), c: 0, w: 1, u: ISET.un, g: ISET.gd, pi: tr ? 1 : 0, p: [x, y, x + W, y + HH, x + Math.round(W * 1040 / 2150), y + Math.round(HH * 890 / 1720)] }; L.push(A); }
  const o = { k: 'fn', ax: A.id, f, v: { ...IFN[f][1] }, c: [1, 2, 3, 4, 0].find(c => !L.some(q => q.k === 'fn' && q.ax === A.id && q.c === c)) ?? 1, w: 1, sw: ISET.sw, d: ISET.dash, m: 0, p: [0, 0] }; if (A.pi && !tr) A.pi = L.some(q => q.k === 'fn' && q.ax === A.id) ? A.pi : 0; L.push(o); iDone(); INK.sel = o; tTool('sel'); iPick(o);
}
function iLabAt(x, y) { // 字母放在頂點外側最空的方向
  const R = []; iEdges().forEach(e => { if (iSegD(x, y, ...e) < 9) [[e[0], e[1]], [e[2], e[3]]].forEach(([a, b]) => { if (iHyp(a, b, x, y) > 60) R.push(Math.atan2(b - y, a - x)); }); }); if (!R.length) return [x + 75, y - 75];
  R.sort((a, b) => a - b); let g = -1, m = 0; R.forEach((a, i) => { const d = (i + 1 < R.length ? R[i + 1] : R[0] + 2 * Math.PI) - a; if (d > g + 0.01) { g = d; m = a + d / 2; } }); return [Math.round(x + 100 * Math.cos(m)), Math.round(y + 100 * Math.sin(m))];
}
const iLetter = () => { const U = new Set(iL().filter(o => o.k === 'pt').map(o => o.t)); return [...'ABCDEFGHIJKLMNPQRSTUVWXYZ'].find(c => !U.has(c)) || 'A'; };

/* ---------- 手繪變整齊：畫完停住不放半秒 ---------- */
function iTidy(p) {
  const n = p.length, [x0, y0] = p, x1 = p[n - 2], y1 = p[n - 1]; let len = 0, dev = 0; for (let i = 2; i < n; i += 2) len += iHyp(p[i], p[i + 1], p[i - 2], p[i - 1]); if (len < 420) return null;
  const D = iHyp(x0, y0, x1, y1), base = { c: ISET.c, w: 1, sw: ISET.sw, d: ISET.dash }; if (D > 0.86 * len) { for (let i = 2; i < n; i += 2) dev = Math.max(dev, iSegD(p[i], p[i + 1], x0, y0, x1, y1)); if (dev < 0.07 * D) return { ...base, k: 'seg', p: [x0, y0, ...iEnd(x0, y0, x1, y1)] }; }
  if (D < 0.2 * len) { let cx = 0, cy = 0, m = 0; for (let i = 0; i < n; i += 2) { const h = i ? iHyp(p[i], p[i + 1], p[i - 2], p[i - 1]) : 0; cx += p[i] * h; cy += p[i + 1] * h; m += h; } cx /= m; cy /= m; let r = 0, e = 0; for (let i = 0; i < n; i += 2) r += iHyp(p[i], p[i + 1], cx, cy); r /= n / 2; for (let i = 0; i < n; i += 2) e = Math.max(e, Math.abs(iHyp(p[i], p[i + 1], cx, cy) - r)); if (e < 0.24 * r) return { ...base, k: 'circ', p: [Math.round(cx), Math.round(cy), Math.round(cx + r), Math.round(cy)] }; }
  return null;
}

/* ---------- 開啟、存檔、指標事件 ---------- */
const iOld = L => (Array.isArray(L) ? L.map(o => (Array.isArray(o) ? (o[0] === 9 ? { k: 'h', w: 1, p: o.slice(1) } : { k: 'p', c: o[0], w: 1, p: o.slice(1) }) : o)).filter(o => o && Array.isArray(o.p)) : []);
function inkOpen(tid, d) {
  const I = { id: tid, d: {}, u: {}, r: {}, las: [], cur: null, sel: null, pend: null, snap: null, t: 0 }, c = $('ink'); if (d && typeof d === 'object' && !Array.isArray(d)) Object.keys(d).forEach(k => { I.d[k] = iOld(d[k]); });
  const at = e => { const r = c.getBoundingClientRect(), k = UW() / r.width; return [Math.round((e.clientX - r.left) * k), Math.round((e.clientY - r.top) * k)]; };
  const palm = e => e.pointerType === 'touch' && T.pen && Date.now() - T.pen < 120000; // 用過觸控筆之後，手掌和手指不會畫出線
  const live = () => { if (!I.raf) I.raf = requestAnimationFrame(() => { I.raf = 0; inkPaint(true); }); };
  const hold = k => { clearTimeout(k.ht); k.ht = setTimeout(() => { if (INK !== I || I.cur !== k || k.tool !== 'pen' || !k.o || k.o.k !== 'p') return; const o = iTidy(k.o.p); if (o) { k.o = o; k.fix = o.k; k.sp = o.p.slice(0, 2); live(); } }, 550); };
  c.addEventListener('pointerdown', e => {
    if (!T || T.tool === 'hand' || I.cur || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); if (e.pointerType === 'pen') T.pen = Date.now();
    const q = at(e), tool = e.pointerType === 'pen' && (e.buttons & 34) ? 'era' : T.tool, /* 32 橡皮端、2 側鍵 */ k = (I.cur = { id: e.pointerId, sx: e.clientX, sy: e.clientY, tm: Date.now(), palm: palm(e), tool, q, l: q });
    try { c.setPointerCapture(e.pointerId); } catch (x) {} if (k.palm) return; if (T.pan && T.pan !== 'sel' && T.pan !== 'ms') { T.pan = ''; tPanel(); }
    if (tool === 'pen') { k.o = { k: 'p', c: ISET.c, w: 1, sw: ISET.sw, p: q.slice() }; if (ISET.dash) k.o.d = 1; hold(k); } else if (tool === 'hi') k.o = { k: 'h', c: ISET.hc, w: 1, sw: ISET.hsw, p: q.slice() }; else if (tool === 'las') { k.la = { t: Date.now(), p: q.slice() }; I.las.push(k.la); }
    else if (tool === 'sel') {
      const R = e.pointerType === 'mouse' ? 60 : 90; if (I.ms) { const b = msBox(); if (iHyp(b[2], b[3], ...q) < R + 20) { k.mg = 's'; k.a = [b[0], b[1]]; k.O = I.ms.map(o => o.p.slice()); return; } if (q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3]) { k.mg = 'm'; return; } msOff(); tPanel(); } if (I.sel) { const h = iHand(I.sel).map(a => [iHyp(a[0], a[1], ...q), a[2]]).sort((a, b) => a[0] - b[0])[0]; if (h && h[0] < R) { k.h = h[1]; return; } }
      let b = null, m = R; iL().slice().reverse().forEach(o => { const d2 = iDist(o, ...q) * (o.k === 'grid' ? 3 : 1) + (o.k === 'grid' ? 20 : 0); if (d2 < m) { m = Math.max(d2, 0) + 4; b = o; } }); if (!b) k.box = [...q, ...q]; iPick(b);
    } else if (tool === 'draw') k.s = iSnap(...q);
  });
  c.addEventListener('pointermove', e => {
    const k = I.cur; if (!k || e.pointerId !== k.id || k.palm) return; if (e.pointerType === 'pen') T.pen = Date.now(); const q = at(e), far = iHyp(...q, ...k.q) > 26;
    if (k.o && (k.o.k === 'p' || k.o.k === 'h')) { const L = e.getCoalescedEvents ? e.getCoalescedEvents() : [], p = k.o.p; let mv = 0; (L.length ? L : [e]).map(at).forEach(a => { const n = p.length; if (iHyp(a[0], a[1], p[n - 2], p[n - 1]) >= 5) p.push(a[0], a[1]); }); mv = iHyp(...q, ...(k.hp || k.q)); if (mv > 16) { k.hp = q; hold(k); } }
    else if (k.fix) { if (k.fix === 'seg') k.o.p = [...k.sp, ...iEnd(...k.sp, ...q)]; else if (far) k.o.p = [...k.sp, q[0], q[1]]; IGC.delete(k.o); }
    else if (k.la) { k.la.p.push(...q); k.la.t = Date.now(); live(); return; }
    else if (k.tool === 'era') { k.l = q; if (ISET.er) { iErase2(...q, k); live(); } else iErase(...q, k); return; }
    else if (k.tool === 'sel') {
      if (k.box) { k.box = [...k.q, ...q]; live(); return; }
      if (k.mg) { if (!k.mv && !far) return; if (!k.mv) { iPush(); k.mv = 1; inkPaint(); } if (k.mg === 'm') { iMoveAll(I.ms, q[0] - k.l[0], q[1] - k.l[1]); iStale(); } else msScale(Math.max(0.15, Math.min(6, Math.max((q[0] - k.a[0]) / (k.q[0] - k.a[0]), (q[1] - k.a[1]) / (k.q[1] - k.a[1])))), k.a, k.O); k.l = q; if (I.ms.some(o => o.id || o.uid || o.b || o.fx)) inkPaint(); else live(); return; }
      const o = I.sel; if (!o || (!k.mv && !far) || (k.h === undefined && (o.k === 'fn' || o.k === 'sq' || !o.p.length))) return; if (!k.mv) { iPush(); k.mv = 1; inkPaint(); if (o.id || o.uid || o.ref || o.b || o.fx || o.k === 'mz') k.mv = 2; }
      if (k.h === undefined) iMoveAll([o], q[0] - k.l[0], q[1] - k.l[1]);
      else if (typeof k.h === 'string') { if (!iTurn3(o, k.h, q)) iTurn(o, k.h, q, k.l); }
      else if (o.k === 'fn') { o.m = 1; o.p = [q[0] - 45, q[1] + 30]; } else { const s = (o.k === 'pt' && k.h) || ROT[o.k] ? q : (o.k === 'sect' || o.k === 'pbl') && k.h ? iEnd(...o.p.slice(0, 2), ...q) : LINES[o.k] && o.p.length === 4 ? iEnd(...o.p.slice(k.h ? 0 : 2, k.h ? 2 : 4), ...q) : iSnap(...q, o); if (o.k === 'nl') o.p[k.h] = q[0]; else { if ((PTK[o.k] || CEN[o.k]) && !(o.k === 'pt' && k.h)) iPutPt(o, k.h, s); else { o.p[k.h] = s[0]; o.p[k.h + 1] = s[1]; } if (o.k === 'uc' && k.h) { o.p[2] = Math.round(o.p[0] + iHyp(...s, o.p[0], o.p[1])); o.p[3] = o.p[1]; } } if (o.k === 'ax') { o.p[4] = Math.max(Math.min(o.p[0], o.p[2]) + 60, Math.min(Math.max(o.p[0], o.p[2]) - 100, o.p[4])); o.p[5] = Math.max(Math.min(o.p[1], o.p[3]) + 100, Math.min(Math.max(o.p[1], o.p[3]) - 60, o.p[5])); I.snap = null; } }
      k.l = q; iStale(); if (k.mv === 2) inkPaint(); else live(); return;
    } else if (k.tool === 'draw' && (far || k.o)) k.o = iShape(k.s, q);
    k.l = q; live();
  });
  const up = e => {
    const k = I.cur; if (!k || e.pointerId !== k.id) return; I.cur = null; I.snap = null; clearTimeout(k.ht); if (e.type === 'pointercancel' && !k.mv) { inkPaint(); return; }
    const tap = Math.hypot(e.clientX - k.sx, e.clientY - k.sy) < 6 && Date.now() - k.tm < 350;
    if (tap && k.tool !== 'era') { c.style.pointerEvents = 'none'; const u = document.elementFromPoint(e.clientX, e.clientY), b = u && u.closest('.pj-content button'); c.style.pointerEvents = ''; if (b && !T.board) { b.click(); inkPaint(); return; } } // 拿著筆也能點開遮住的內容
    if (k.palm) return; if (k.la) { k.la.t = Date.now(); inkPaint(true); return; }
    if (k.tool === 'era') { if (ISET.er) { iErase2(...k.l, k); if (k.er) iDone(); else inkPaint(true); } else iErase(...k.l, k); return; }
    if (k.box) { if (iHyp(...k.box) > 80) msPick(k.box); else inkPaint(); return; } if (k.mg) { if (k.mv) { iDone(); } tPanel(); inkPaint(); return; }
    if (k.tool === 'sel') { if (k.mv) { iDone(); tPanel(); } else inkPaint(); return; }
    if (k.tool === 'draw') { iFinish(k); return; }
    if (k.o) { if (k.o.at) delete k.o.at; iAdd(k.o); }
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); return I;
}
function iShape(s, q) { // 拖曳中的圖形
  const k = ISET.sh, b = { k, c: ISET.c, w: 1, sw: ISET.sw }; if (STEP[k]) return k === 'tr' && INK.step ? { ...b, k: 'vec', d: 1, p: [...s, ...iEnd(...s, ...q)] } : k === 'mi' && INK.step ? { ...b, k: 'line', d: 1, p: [...s, ...iEnd(...s, ...q)] } : k === 'area' ? { ...b, k: 'seg', d: 1, p: [...s, q[0], s[1]] } : null; if (ISET.dash && !NOD.test(k)) b.d = 1;
  const N = iNew2(b, s, ROT[k] || k === 'uc' || k === 'reg' || DEF[k] ? q : iSnap(...q)); if (N) return N;
  if (LINES[k]) return { ...b, p: [...s, ...iEnd(...s, ...q)] }; if (k === 'circ') return { ...b, p: [...s, ...iSnap(...q)] };
  if (k === 'tri' || k === 'poly') return { ...b, k: 'seg', p: [...(INK.pend ? INK.pend.p.slice(-2) : s), ...iEnd(...(INK.pend ? INK.pend.p.slice(-2) : s), ...q)] };
  if (k === 'ax') { const p = [...s, ...q]; INK.snap = null; return { ...b, w: 1, id: iId(), u: ISET.un, g: ISET.gd, pi: ISET.pi, p: [...p, Math.round((p[0] + p[2]) / 2 - 20), Math.round((p[1] + p[3]) / 2 + 20)] }; }
  if (k === 'nl') return { ...b, w: 1, u: ISET.un, p: [s[0], s[1], q[0], s[1], Math.round((s[0] + q[0]) / 2)] }; if (k === 'grid') return { ...b, u: ISET.un, p: [...s, ...q] };
  if (BOXES[k]) return { ...b, p: [...s, ...iSnap(...q)] }; if (k === 'pt') return { ...b, t: ISET.lt ? '' : iLetter(), p: [...s, q[0], q[1]] };
  return null;
}
function iFinish(k) {
  const sh = ISET.sh, b = { k: sh, c: ISET.c, w: 1, sw: ISET.sw }, drag = !!k.o; if (STEP[sh]) { iStep(k, drag); return; }
  if (sh === 'tri' || sh === 'poly') {
    const P = INK.pend || (INK.pend = { ...b, k: 'poly', d: ISET.dash || 0, p: [] }), n = P.p.length, add = q => { const p = P.p; if (p.length >= 6 && iHyp(...q, p[0], p[1]) < 70) return true; if (!p.length || iHyp(...q, ...p.slice(-2)) > 30) p.push(...q); return sh === 'tri' && p.length === 6; };
    let end = false; if (!n) end = add(k.s); if (drag) end = add(k.o.p.slice(2, 4)); else if (n) end = add(iEnd(...P.p.slice(-2), ...k.q)); INK.snap = null; if (end) iClose(); else { inkPaint(); tFoot(); } return;
  }
  if (drag) { const o = k.o; if (iHyp(o.p[0], o.p[1], o.p[2], o.p[3]) < 60 && sh !== 'pt') { inkPaint(); return; } if ((sh === 'ax' && (Math.abs(o.p[0] - o.p[2]) < 500 || Math.abs(o.p[1] - o.p[3]) < 500)) || (sh === 'nl' && Math.abs(o.p[0] - o.p[2]) < 500)) { toast('再拖大一點，才放得下刻度'); inkPaint(); return; } if (sh === 'sp' && Math.min(Math.abs(o.p[0] - o.p[2]), Math.abs(o.p[1] - o.p[3])) < 620) { toast('再拖大一點，才放得下三個坐標軸'); inkPaint(); return; } if (BOXES[sh] || (iNew2(o, [0, 0], [9, 9]) && !CEN[sh])) if (Math.min(Math.abs(o.p[0] - o.p[2]), Math.abs(o.p[1] - (sh === 'par4' ? o.p[5] : o.p[3]))) < 60) { toast('斜斜地拖，拉出一個框'); inkPaint(); return; } iAdd(o); if (AUTO(sh)) iTune(o); return; }
  const [x, y] = k.q; // 只點一下
  if (sh === 'pt') iAdd({ ...b, t: ISET.lt ? '' : iLetter(), p: [...k.s, ...iLabAt(...k.s)] });
  else { toast(sh === 'fn' ? '先在下面選一種函數' : '按住拖一下，就會畫出' + ISN[sh]); inkPaint(); }
}
const iTune = o => { tTool('sel'); iPick(o); }; // 畫好直接調整
function iClose() { const P = INK.pend; INK.pend = null; if (P && P.p.length >= 6) { if (!P.d) delete P.d; iAdd(P); if (P.p.length === 6 && T.tool === 'draw') iTune(P); } else { inkPaint(); tFoot(); } }
function iErase(x, y, k) { const H = iL().filter(o => o.k !== 'hp' && iDist(o, x, y) < (o.k === 'grid' ? 25 : 50)); if (!H.length) return; if (!k.er) { iPush(); k.er = 1; } iKill(new Set(H)); iDone(); }
function inkDirty() { INK.dt = 1; clearTimeout(INK.t); INK.t = setTimeout(inkSave, 500); }
/* 筆跡存 IndexedDB（容量大）；離開頁面時另存一份在 localStorage 的 qb-ink-now 當備援。不能用 IndexedDB 時退回 localStorage */
let IDBP = null;
const inkDb = () => IDBP || (IDBP = new Promise((ok, no) => { try { const r = indexedDB.open('qb-ink', 1); r.onupgradeneeded = () => r.result.createObjectStore('ink'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); setTimeout(() => no(new Error('idb')), 4000); } catch (e) { no(e); } }));
const inkIdb = async (m, k, v) => { const d = await inkDb(); return new Promise((ok, no) => { const t = d.transaction('ink', m === 'get' ? 'readonly' : 'readwrite'), q = m === 'get' ? t.objectStore('ink').get(k) : t.objectStore('ink').put(v, k); if (m === 'get') q.onsuccess = () => ok(q.result); else t.oncomplete = () => ok(1); t.onerror = t.onabort = () => no(t.error); }); };
const SAVING = new Map(); // 還沒寫完的存檔；同一題再讀之前先等它
async function inkLoad(tid) { // -> 這個主題的筆跡；取 IndexedDB、localStorage 兩邊較新的那份
  await SAVING.get(tid); let v = null; try { v = await inkIdb('get', tid); } catch (e) {}
  const f = store.get('qb-ink-' + tid, null); if (f && (!v || (f.t || 0) > v.t)) v = f.d && f.t ? f : { t: 0, d: f };
  const n = store.get('qb-ink-now', null); if (n && n.id === tid && (!v || n.t > v.t)) { if (n.add && v) { const d = { ...v.d }; Object.keys(n.d).forEach(k => { d[k] = [...(d[k] || []), ...n.d[k]]; }); return d; } v = n; }
  return v ? v.d : null;
}
const inkPack = I => { const d = {}; Object.keys(I.d).forEach(k => { if (I.d[k].length) d[k] = I.d[k]; }); return { id: I.id, t: Date.now(), d: JSON.parse(JSON.stringify(d, (k, v) => (k === 'at' ? undefined : v))) }; };
function inkSave(now) {
  if (!INK) return; const I = INK; clearTimeout(I.t); if (!I.dt) return;
  if (now) { try { localStorage.setItem('qb-ink-now', JSON.stringify(I.loaded ? inkPack(I) : { ...inkPack(I), add: 1 })); } catch (e) {} } // add：舊筆跡還沒讀進來，下次要接在後面
  I.dt = 0;
  const put = () => { const v = inkPack(I); return inkIdb('put', v.id, v).then(() => { try { localStorage.removeItem('qb-ink-' + v.id); } catch (e) {} }).catch(() => { try { localStorage.setItem('qb-ink-' + v.id, JSON.stringify({ t: v.t, d: v.d })); } catch (e) { if (!I.w) { I.w = 1; toast('筆跡存不下了；清掉幾頁就能繼續存'); } } }); };
  const p = I.loaded ? put() : I.ready.then(put); SAVING.set(I.id, p); p.then(() => { if (SAVING.get(I.id) === p) SAVING.delete(I.id); }); // 讀入完成才寫，免得蓋掉舊筆跡
}
window.addEventListener('pagehide', () => inkSave(1)); document.addEventListener('visibilitychange', () => { if (document.hidden) inkSave(1); });

/* ---------- 選項列 ---------- */
const ipB = (k, v, n, on, x = '') => `<button type="button" data-t="ip" data-k="${k}" data-v="${v}"${on === undefined ? '' : ` aria-pressed="${!!on}"`}${x}>${n}</button>`;
const ipCol = c => `<span class="ipg">${IC.map((h, i) => ipB('c', i, `<i style="background:${h}"></i>`, c === i, ` class="tdot" aria-label="${ICN[i]}"`)).join('')}</span>`;
const ipDash = d => `<span class="ipg">${ipB('dash', 0, '實線', !d)}${ipB('dash', 1, '虛線', !!d)}</span>`;
function ipOpt(k, o) { // 各工具自己的選項；o 有值時是在改已經畫好的
  if (o && (o.k === 'tf' || o.k === 'ar')) return ipOpt3(o); if (o && (o.k === 'sp' ? k === 'sp' : OPT[k] || k === 'sq' || ROT[k] || (k === 'poly' && o.p.length === 6))) return ipOpt2(o); if (k === 'sp') k = 'nl';
  const g = (n, h) => `<span class="ipg"><em>${n}</em>${h}</span>`, un = o ? o.u : ISET.un;
  if (k === 'ax' || k === 'nl' || k === 'grid') return g('一格', ['小', '中', '大'].map((n, i) => ipB('un', i, n, un === i)).join('')) + (k === 'ax' ? g('底', ipB('gd', o ? 1 - (o.g || 0) : 1 - ISET.gd, '方格', o ? o.g : ISET.gd) + ipB('pi', o ? 1 - (o.pi || 0) : 1 - ISET.pi, 'x 軸用 π', o ? o.pi : ISET.pi)) : '');
  if (k === 'pt') return o ? g('字母', ipB('ltr', -1, '←') + `<b>${o.t || '無'}</b>` + ipB('ltr', 1, '→')) : g('字母', ipB('lt', 0, '自動標', !ISET.lt) + ipB('lt', 1, '不標', !!ISET.lt));
  if (k === 'fn' && !o) return g('選一種', Object.entries(IFN).map(([v, q]) => ipB('fn', v, q[0])).join(''));
  if (k === 'fn') return ipFn(o);
  return '';
}
const ifnHtml = s => esc(s).replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>').replace(/_\{([^}]*)\}/g, '<sub>$1</sub>').replace(/(^|[^A-Za-z<\/&;])([xy])(?![A-Za-z])/g, '$1<i>$2</i>');
function tPanel() {
  const e = T && $('tv').querySelector('.tvo'); if (!e) return; const p = T.pan, o = INK.sel; let h = '';
  if (p === 'pen') h = `<div>${ipCol(ISET.c)}${ipRng('sw', ISET.sw)}${ipDash(ISET.dash)}<small>畫直線或圓，畫完停住半秒會變整齊</small></div>`;
  else if (p === 'hi') h = `<div>${ipHc(ISET.hc)}${ipRng('hsw', ISET.hsw)}</div>`;
  else if (p === 'era') h = `<div><span class="ipg">${ipB('er', 0, '整筆擦', !ISET.er)}${ipB('er', 1, '局部擦', !!ISET.er)}</span>${ISET.er ? ipRng('ersw', ISET.ersw) + '<small>只擦手寫字和螢光筆；圖形用整筆擦</small>' : ''}</div>`;
  else if (p === 'draw') {
    const k = ISET.sh, B = q => ipB('sh', q, ISN[q], k === q), no = /^(grid|fn|ineq|tan|area|tr|ro|mi|sc|va|vs|vp)$/.test(k), thin = /^(mid|pon|int|m[LASK])$/.test(k);
    h = `<div class="ipt">${ITAB.map((t, i) => ipB('tb', i, t[0], ISET.tb === i)).join('')}</div><div class="ips">${ITAB[ISET.tb][1].map(q => (q ? B(q) : '<s></s>')).join('')}</div>` + (ITAB[ISET.tb][1].includes(k) ? `<div>${no ? '' : ipCol(ISET.c)}${no || NOD.test(k) || thin ? '' : ipRng('sw', ISET.sw)}${no || NOD.test(k) || ROT[k] || thin ? '' : ipDash(ISET.dash)}${ipOpt(k)}${STEP[k] ? `<small>${STEP[k].join('，')}</small>` : ''}${k === 'ineq' ? `<span class="ipg">${ipB('nh', 1, '另開一塊區域', !!INK.newHp)}</span>` : ''}</div>` : '');
  }
  else if (p === 'ms' && INK.ms) h = `<div><span class="ipg"><em>選了 ${INK.ms.length} 個</em></span><span class="ipg">${ipB('mc', 0, '複製')}${ipB('md', 0, '刪除')}</span><small>拖裡面移動，拖右下角藍圈縮放</small></div>`;
  else if (p === 'sel' && o) h = `<div>${ipOpt(o.k, o)}${ipLink(o)}${FILLK[o.k] ? `<span class="ipg">${ipB('x', 'fl', '塗色', !!o.fl)}</span>` : ''}${o.k === 'p' || o.k === 'grid' ? '' : o.k === 'h' ? '' : ipCol(o.c)}${o.k === 'h' ? ipRng('hsw', o.sw || IH[o.w]) : /^(ax|nl|grid|pt|sp|sq|hp|ar|norm|mz)$/.test(o.k) ? '' : ipRng('sw', o.sw || IW[o.w] || 18)}<span class="ipg">${LINKED[o.k] ? '' : ipB('copy', 0, '複製')}${ipB('del', 0, '刪除')}</span></div>`;
  e.innerHTML = h; e.hidden = !h; bdBar(); tFoot();
}
function ipAct(k, v) {
  const o = INK.sel, n = Number(v), ed = T.pan === 'sel' && o;
  if (k === 'pl') { if (o) iPlay(o, v); return; } if (k === 'copy') { iCopy(); return; } if (k === 'del') { iDel(); return; } if (k === 'fn') { iFnNew(v); return; } if (k === 'sq') { iSqNew(v); return; } if (k === 'mc') { msCopy(); return; } if (k === 'md') { msDel(); return; } if (k === 'nh') { INK.newHp = INK.newHp ? 0 : 1; tPanel(); return; } if (k === 'tb') { ISET.tb = n; isetSave(); tPanel(); return; }
  if (INK.pl && ed) iPlayOff(); if (ed) {
    iPush(); if (k === 'x') ipAct2(o, v); else if (k === 'c') o.c = n; else if (k === 'un') o.u = n; else if (k === 'gd') o.g = n; else if (k === 'pi') o.pi = n;
    else if (k === 'ltr') { const A = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ', i = (A.indexOf(o.t || ' ') + n + A.length) % A.length; o.t = A[i].trim(); }
    else if (k[0] === 'v') { const c = k[1], s = o.f === 's' || o.f === 'o'; if (c === 'n') o.v.n = (o.v.n + n + IB.length) % IB.length; else { const st = s && c === 'c' ? 1 : 0.5, lo = ((s || o.f === 'n') && c === 'b') || c === 'r' ? 0.5 : -10; o.v[c] = Math.max(lo, Math.min(10, n > 0 ? Math.floor(o.v[c] / st + 1e-6) * st + st : Math.ceil(o.v[c] / st - 1e-6) * st - st)); if (c === 'a' && o.v.a === 0) o.v.a = n * st; } }
    iDone(); tPanel(); return;
  }
  if (k === 'c' || k === 'hc' || k === 'er' || k === 'un' || k === 'gd' || k === 'pi' || k === 'lt') ISET[k] = n; else if (k === 'dash') ISET.dash = n; else if (k === 'sh') { if (INK.pend) iClose(); INK.step = null; ISET.sh = v; const t = ITAB.findIndex(q => q[1].includes(v)); if (t >= 0) ISET.tb = t; }
  if (INK.pend && k === 'c') INK.pend.c = n; isetSave(); tPanel(); inkPaint();
}

/* ===== 參數圖形與立體（shapes.js）：畫好後可在選項列改數字、拖藍圈改大小、拖橘圈轉動 ===== */
const ITAB = [['線與點', ['seg', 'line', 'ray', 'vec', 'pt']], ['平面圖形', ['tri', 'poly', 'reg', 'rect', 'par4', 'rhom', 'trap', 0, 'circ', 'ell', 'sect']], ['坐標與函數', ['ax', 'grid', 'nl', 'fn', 0, 'uc', 0, 'pbl', 'cel', 'hyp']],
  ['空間與立體', ['sp', 'pln', 'pl2', 0, 'tet', 'cube', 'oct', 0, 'cub', 'ppd', 'pr3', 'pr6', 0, 'py3', 'pyr', 'py6', 'fr4', 0, 'cyl', 'cone', 'dco', 'fco', 'sph', 'hem']], ['統計機率', ['venn', 'tree', 'norm']]];
const RND = { cyl: 1, cone: 1, dco: 1, fco: 1, sph: 1, hem: 1 }, PH3 = { tet: 1, cube: 1, oct: 1, cub: 1, ppd: 1, pr3: 1, pr6: 1, py3: 1, pyr: 1, py6: 1, fr4: 1 }, FLAT3 = { pln: 1, pl2: 1 }, ROT = { ...RND, ...PH3, ...FLAT3, sp: 1 }, CEN = { circ: 1, reg: 1, sect: 1, uc: 1, pbl: 1 };
const DEF = { reg: { n: 5 }, sect: { g: 60 }, uc: { g: 60 }, pbl: { fo: 1 }, hyp: { fo: 1 }, venn: { n: 2 }, tree: { m: 2, n: 2 }, norm: { s: 1 }, sp: { nb: 1 }, pln: { nv: 1 }, pl2: { g: 60 } };
/* 選項：['n', 欄位, 名稱, 最小, 最大, 一次加多少, 單位] 為加減；['t', 欄位, 名稱] 為開關 */
const OPT = {
  reg: [['n', 'n', '邊數', 3, 12, 1], ['t', 'oc', '外接圓'], ['t', 'ic', '內切圓'], ['t', 'dg', '對角線']], sect: [['n', 'g', '圓心角', 15, 345, 15, '°'], ['t', 'ch', '弓形']], uc: [['n', 'g', '角度', -360, 720, 15, '°'], ['t', 'tn', 'tan 線段']],
  pbl: [['t', 'fo', '焦點與準線']], ell: [['t', 'fo', '焦點與軸']], hyp: [['t', 'fo', '焦點'], ['t', 'ud', '上下型'], ['t', 'na', '不畫漸近線']], venn: [['n', 'n', '圓', 2, 3, 1]], tree: [['n', 'm', '第一層', 2, 5, 1], ['n', 'n', '第二層', 0, 4, 1]],
  norm: [['n', 's', '塗色 μ±', 0, 3, 1, 'σ']], sp: [['t', 'ng', '負的方向'], ['t', 'nb', '刻度數字']], pln: [['t', 'nv', '法向量']], pl2: [['n', 'g', '夾角', 15, 165, 15, '°']]
};
const TRI3 = [['o', '外接圓'], ['i', '內切圓'], ['g', '重心'], ['h', '垂心']];

/* ---------- 投影：右手系，x 朝左下、y 朝右、z 朝上；r = [方位角, 俯角]（度） ---------- */
const R0 = k => (k === 'pln' ? [28, 24] : k === 'pl2' ? [32, 20] : k === 'sp' ? [28, 18] : RND[k] ? [0, 18] : k === 'pr3' || k === 'py3' || k === 'tet' ? [18, 18] : k === 'oct' ? [28, 16] : [28, 18]);
function iProj([x, y, z], r) { const a = r[0] * DEG, t = r[1] * DEG, q = x * Math.cos(a) + y * Math.sin(a); return [-x * Math.sin(a) + y * Math.cos(a), q * Math.sin(t) - z * Math.cos(t), q * Math.cos(t) + z * Math.sin(t)]; } // [右, 下, 朝看的人]
const v3 = { s: (a, b) => a.map((q, i) => q - b[i]), a: (a, b, k = 1) => a.map((q, i) => q + k * b[i]), x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d: (a, b) => a.reduce((t, q, i) => t + q * b[i], 0) };
const iView = r => { const a = r[0] * DEG, t = r[1] * DEG; return [Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t), Math.sin(t)]; };
const ngon = (n, r, z, o = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos(o + 2 * Math.PI * i / n), r * Math.sin(o + 2 * Math.PI * i / n), z]);
const seqN = (n, o = 0) => Array.from({ length: n }, (_, i) => i + o);
function frus(n, r1, r2, h, o) { const V = [...ngon(n, r1, 0, o), ...(r2 ? ngon(n, r2, h, o) : [[0, 0, h]])]; return { V, F: [seqN(n), ...(r2 ? [seqN(n, n)] : []), ...seqN(n).map(i => (r2 ? [i, (i + 1) % n, n + (i + 1) % n, n + i] : [i, (i + 1) % n, n]))] }; }
const boxF = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
const boxV = (a, b, c) => { const o = [0, 0, 0], q = v3.a, B = [o, a, q(a, b), b]; return { V: [...B, ...B.map(t => q(t, c))], F: boxF }; };
const MOD = { // h：高（底面大小為 1）；沒有用到 h 的是固定比例
  tet: () => frus(3, 1, 0, Math.SQRT2), cube: () => boxV([1, 0, 0], [0, 1, 0], [0, 0, 1]), oct: () => ({ V: [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], F: [0, 1, 2, 3].flatMap(i => [[i, (i + 1) % 4, 4], [i, (i + 1) % 4, 5]]) }),
  cub: h => boxV([0.7, 0, 0], [0, 1, 0], [0, 0, h]), ppd: h => boxV([0.75, 0.1, 0], [0, 1, 0], [0.12, 0.38, h]), pr3: h => frus(3, 1, 1, h), pr6: h => frus(6, 1, 1, h, Math.PI / 6), py3: h => frus(3, 1, 0, h), pyr: h => frus(4, 1, 0, h, Math.PI / 4), py6: h => frus(6, 1, 0, h, Math.PI / 6), fr4: h => frus(4, 1, 0.5, h, Math.PI / 4),
  pln: h => ({ V: [[h, -1, 0], [h, 1, 0], [-h, 1, 0], [-h, -1, 0]], F: [[0, 1, 2, 3]] }), pl2: (h, g) => { const c = Math.cos(g * DEG), s = Math.sin(g * DEG); return { V: [[1, -1, 0], [1, 1, 0], [-1, 1, 0], [-1, -1, 0], [1, -c, -s], [1, c, s], [-1, c, s], [-1, -c, -s]], F: [[0, 1, 2, 3], [4, 5, 6, 7]] }; }
};
function iFit(o) { // 依拖出的框決定大小；轉動時大小不變
  const [x, y, z, w] = o.p, W = Math.abs(z - x), H = Math.abs(w - y), r = R0(o.k), f = MOD[o.k], U = f.length === 0 || o.k === 'pl2';
  const bb = h => { const P = f(h, o.k === 'pl2' ? 60 : 0).V.map(v => iProj(v, r)), X = P.map(p => p[0]), Y = P.map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
  let h = 1, B = bb(1), s;
  if (U) s = Math.min(W / (B[2] - B[0]), H / (B[3] - B[1])); else { let a = 0.08, b = 12; for (let i = 0; i < 34; i++) { h = Math.sqrt(a * b); B = bb(h); if ((B[3] - B[1]) / (B[2] - B[0]) > H / W) b = h; else a = h; } s = W / (B[2] - B[0]); }
  const M = f(h, o.g), C = [0, 1, 2].map(i => { const q = M.V.map(v => v[i]); return o.k === 'pl2' ? 0 : (Math.min(...q) + Math.max(...q)) / 2; }), c = iProj(C, r), ox = (x + z) / 2 + s * (c[0] - (B[0] + B[2]) / 2), oy = (y + w) / 2 + s * (c[1] - (B[1] + B[3]) / 2), R = o.r || r, d = iProj(C, R);
  return { M, s, C, R, P: v => { const p = iProj(v, R); return [ox + s * (p[0] - d[0]), oy + s * (p[1] - d[1])]; } };
}
/* 線段有沒有被平面擋住：逐點檢查，擋住的部分畫虛線 */
function iHid(p, Q, vw, P) { return Q.some(q => { const n = v3.x(v3.s(q[1], q[0]), v3.s(q[2], q[0])), k = v3.d(n, vw); if (Math.abs(k) < 1e-6) return false; if (v3.d(n, v3.s(q[0], p)) / k < 1e-3 * Math.hypot(...v3.s(q[1], q[0]))) return false; const [x, y] = P(p); let c = false; const S = q.map(P); for (let i = 0, j = S.length - 1; i < S.length; j = i++) if ((S[i][1] > y) !== (S[j][1] > y) && x < (S[j][0] - S[i][0]) * (y - S[i][1]) / (S[j][1] - S[i][1]) + S[i][0]) c = !c; return c; }); }
function iSeg3(G, a, b, Q, vw, P, e) { const N = Q.length ? 48 : 1; let i0 = 0, h0 = null; const at = t => v3.a(a, v3.s(b, a), t); for (let i = 0; i <= N; i++) { const h = i < N ? Q.length > 0 && iHid(at((i + 0.5) / N), Q, vw, P) : null; if (h !== h0) { if (h0 !== null) G.l.push({ p: [...P(at(i0 / N)), ...P(at(i / N))], ...e, ...(h0 ? { d: 1 } : {}) }); i0 = i; h0 = h; } } }

/* ---------- 旋轉體 ---------- */
function iRound(o, G) {
  const [x, y, z, w] = o.p, W = Math.abs(z - x), H = Math.abs(w - y), mx = (x + z) / 2, my = (y + w) / 2, t0 = R0(o.k)[1] * DEG, t = (o.r || R0(o.k))[1] * DEG, s = Math.sin(t), c = Math.cos(t), R = W / 2, P = Math.PI, add = (p, d) => G.l.push(d ? { p, d: 1 } : { p });
  if (o.k === 'sph' || o.k === 'hem') { const r = o.k === 'sph' ? Math.min(W, H) / 2 : Math.min(W / 2, H / (1 + Math.sin(t0))), cy = o.k === 'sph' ? my : my + r * (1 - Math.sin(t0)) / 2; add(iArc(mx, cy, r, r, o.k === 'sph' ? 0 : P, 2 * P, 96)); const b = r * s; add(iArc(mx, cy, r, b, 0, P)); add(iArc(mx, cy, r, b, P, 2 * P), !(o.k === 'hem' && s < 0) && Math.abs(s) > 0.01); if (o.k === 'sph') G.q.push([mx, my, 14]); return; }
  const top = o.k === 'cyl' ? 1 : o.k === 'fco' ? 0.5 : 0, D = o.k === 'dco'; // 高度由預設俯角回推
  const h = Math.max(0.12 * W, (H - R * Math.sin(t0) * (D ? 2 : 1 + top)) / Math.cos(t0)), Y = q => my + (h / 2 - q) * c - (D ? 0 : R * Math.sin(t0) * (1 - top) / 2);
  const ring = (q, r, a, full) => { const b = r * s; if (full || Math.abs(a) >= 1) { add(iArc(mx, Y(q), r, b, 0, 2 * P, 72)); return; } const k = Math.asin(a); add(iArc(mx, Y(q), r, b, -k, P + k)); add(iArc(mx, Y(q), r, b, P + k, 2 * P - k), 1); };
  const part = (q0, r0, q1, r1) => { const a = -(r1 - r0) / (q1 - q0) * s / c; if (Math.abs(a) < 1) { const k = Math.asin(a); [-1, 1].forEach(e => add([mx + e * r0 * Math.cos(k), Y(q0) - r0 * s * a, mx + e * r1 * Math.cos(k), Y(q1) - r1 * s * a])); } return a; };
  if (D) { const a = part(0, R, h / 2, 0), b = part(h / 2, 0, h, R); ring(0, R, a, s < 0); ring(h, R, b, s >= 0); G.q.push([mx, Y(h / 2), 16]); return; }
  const a = part(0, R, h, R * top); ring(0, R, a, s < 0); if (top) ring(h, R * top, a, s >= 0); else if (Math.abs(a) >= 1) G.q.push([mx, Y(h), 16]);
}

/* ---------- 空間坐標系 ---------- */
const SU = [180, 260, 360];
function iSp(o) { const [x, y, z, w] = o.p, X = Math.min(x, z), Y = Math.min(y, w), W = Math.abs(z - x), H = Math.abs(w - y), u = SU[o.u], n = Math.max(2, Math.min(9, Math.floor((o.ng ? Math.min(W, H) / 2 - 90 : Math.min(W / 1.5, H / 1.45) - 90) / u))), ox = X + W * (o.ng ? 0.5 : 0.4), oy = Y + H * (o.ng ? 0.5 : 0.68), R = o.r || R0('sp'); return { u, n, R, vw: iView(R), P: v => { const p = iProj(v, R); return [ox + u * p[0], oy + u * p[1]]; } }; }
function iPl3(q, n) { // 平面截距式的頂點；0 表示平行該軸
  const e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], v = [q.v.a, q.v.b, q.v.c], I = [0, 1, 2].filter(i => v[i]), J = [0, 1, 2].filter(i => !v[i]), at = i => e[i].map(t => t * v[i]), m = Math.max(2, n - 1);
  if (I.length === 3) return I.map(at); if (I.length === 2) return [at(I[0]), at(I[1]), v3.a(at(I[1]), e[J[0]], m), v3.a(at(I[0]), e[J[0]], m)]; if (I.length === 1) { const b = at(I[0]); return [b, v3.a(b, e[J[0]], m), v3.a(v3.a(b, e[J[0]], m), e[J[1]], m), v3.a(b, e[J[1]], m)]; } return null;
}
const iOcc = (o, L, S) => L.filter(q => q.k === 'sq' && q.ax === o.id && q.t === 'pl').map(q => iPl3(q, S.n)).filter(Boolean);
const iNum = n => decT(n);
function iPlEq(q) { const V = [['x', q.v.a], ['y', q.v.b], ['z', q.v.c]].filter(t => t[1]); if (V.length === 1) return V[0][0] + ' = ' + decT(V[0][1]); let s = ''; [['x', q.v.a], ['y', q.v.b], ['z', q.v.c]].forEach(([t, v]) => { if (v) s += (v < 0 ? (s ? ' − ' : '−') : s ? ' + ' : '') + t + (Math.abs(v) === 1 ? '' : '/' + Math.abs(v)); }); return s ? s + ' = 1' : ''; }

/* ---------- 圖形的線條；回傳 true 表示已處理 ---------- */
function IGEO2(o, L, G) {
  const p = o.p, [x, y, z, w] = p, P = Math.PI, add = (q, e) => G.l.push(Object.assign({ p: q }, e)), txt = (a, b, s, k = 84, al = 'center', c) => G.t.push([a, b, s, k, al, c]), X0 = Math.min(x, z), X1 = Math.max(x, z), Y0 = Math.min(y, w), Y1 = Math.max(y, w), W = X1 - X0, H = Y1 - Y0, mx = (X0 + X1) / 2, my = (Y0 + Y1) / 2, r = iHyp(x, y, z, w), a0 = Math.atan2(w - y, z - x);
  if (RND[o.k]) { iRound(o, G); return true; }
  if (PH3[o.k]) {
    const T = iFit(o), V = T.M.V, vw = iView(T.R), E = {}, g = [0, 1, 2].map(i => V.reduce((t, v) => t + v[i], 0) / V.length);
    T.M.F.forEach(f => { let n = v3.x(v3.s(V[f[1]], V[f[0]]), v3.s(V[f[2]], V[f[0]])); if (v3.d(n, v3.s(V[f[0]], g)) < 0) n = n.map(q => -q); const on = v3.d(n, vw) / Math.hypot(...n) > 0.004; f.forEach((a, i) => { const b = f[(i + 1) % f.length], k = a < b ? a + ',' + b : b + ',' + a; E[k] = E[k] || on; }); });
    G.ed = Object.keys(E).map(k => { const [a, b] = k.split(',').map(Number); return [...T.P(V[a]), ...T.P(V[b])]; });
    Object.keys(E).sort((a, b) => E[a] - E[b]).forEach(k => { const [a, b] = k.split(',').map(Number); add([...T.P(V[a]), ...T.P(V[b])], E[k] ? {} : { d: 1 }); }); return true;
  }
  if (FLAT3[o.k]) {
    const T = iFit(o), V = T.M.V, vw = iView(T.R), Q = T.M.F.map(f => f.map(i => V[i]));
    Q.forEach((q, i) => { add([...q.flatMap(T.P), ...T.P(q[0])], { f: 1, w: 0.01 }); q.forEach((a, j) => iSeg3(G, a, q[(j + 1) % 4], Q.filter((_, k) => k !== i), vw, T.P)); });
    const lab = (a, b, s) => { const A = T.P(a), B = T.P(b), n = iHyp(...A, ...B) || 1; txt(A[0] + (B[0] - A[0]) / n * 150, A[1] + (B[1] - A[1]) / n * 110 + 28, s, 92); };
    if (o.k === 'pln') { lab(V[1], [0, 0, 0], 'E'); if (o.nv) { const A = T.P([0, 0, 0]), n = v3.d(vw, [0, 0, 1]) < 0, B = T.P([0, 0, 1]); G.q.push([...A, 14]); iSeg3(G, [0, 0, 0], [0, 0, 1], n ? Q : [], vw, T.P); G.a.push([...B, Math.atan2(B[1] - A[1], B[0] - A[0])]); txt(B[0] + 60, B[1] + 50, 'n', 92); } }
    else { iSeg3(G, [1, 0, 0], [-1, 0, 0], [], vw, T.P); lab(V[1], V[3], 'E'); lab(V[5], V[7], 'F'); const g = o.g * DEG, m = []; for (let i = 0; i <= 24; i++) m.push(...T.P([1, 0.34 * Math.cos(g * i / 24), 0.34 * Math.sin(g * i / 24)])); add(m); const c = T.P([1, 0.58 * Math.cos(g / 2), 0.58 * Math.sin(g / 2)]); txt(c[0], c[1] + 26, o.g + '°', 76); }
    return true;
  }
  if (o.k === 'sp') {
    const S = iSp(o), Q = iOcc(o, L, S); ['x', 'y', 'z'].forEach((nm, i) => {
      const e = m => [0, 1, 2].map(j => (j === i ? m : 0)), A = S.P(e(0)), B = S.P(e(S.n + 0.6)), l = iHyp(...A, ...B) || 1, dx = (B[0] - A[0]) / l, dy = (B[1] - A[1]) / l; iSeg3(G, e(0), e(S.n + 0.6), Q, S.vw, S.P, { w: 11 }); if (o.ng) iSeg3(G, e(-S.n), e(0), Q, S.vw, S.P, { w: 11 }); if (l < 60) return; G.a.push([...B, Math.atan2(dy, dx), 11]); txt(B[0] + dx * 70, B[1] + dy * 70 + 28, nm, 92);
      for (let m = o.ng ? -S.n : 1; m <= S.n; m++) if (m) { const T = S.P(e(m)); add([T[0] - dy * 15, T[1] + dx * 15, T[0] + dy * 15, T[1] - dx * 15], { w: 8 }); if (o.nb && l / (S.n + 0.6) > 70) { const s = Math.abs(dy) > 0.8 ? [-50, 20] : dx < 0 ? [-34, -30] : [8, 74]; txt(T[0] + s[0], T[1] + s[1], decT(m), 56); } }
    }); const O = S.P([0, 0, 0]); txt(O[0] - 48, O[1] - 20, 'O', 70); return true;
  }
  if (o.k === 'sq') {
    const X = L.find(q => q.k === 'sp' && q.id === o.ax); if (!X) return true; const S = iSp(X), Q = iOcc(X, L, S), v = o.v, A = [v.a, v.b, v.c], T = S.P(A);
    const lab = (a, b, s, k) => (a + s.length * k * 0.46 > UW() - 20 ? txt(UW() - 20, b, s, k, 'right') : txt(a, b, s, k, 'left')); // 手機畫面窄：標示不超出右緣
    if (o.t === 'pt') { const [a, b, c] = A; [[[a, 0, 0], [a, b, 0]], [[0, b, 0], [a, b, 0]], [[a, b, 0], [a, b, c]], [[0, 0, c], [a, 0, c]], [[0, 0, c], [0, b, c]], [[a, 0, 0], [a, 0, c]], [[0, b, 0], [0, b, c]], [[a, 0, c], [a, b, c]], [[0, b, c], [a, b, c]]].forEach(([q, k]) => { if (q.join() !== k.join()) add([...S.P(q), ...S.P(k)], { d: 1, w: 7 }); }); G.q.push([...T, 28]); lab(T[0] + 44, T[1] - 30, `${o.n}(${A.map(iNum).join(', ')})`, 82); }
    else if (o.t === 'v') { const s = [v.d, v.e, v.f], B = v3.a(s, A), a = S.P(s), b = S.P(B); if (iHyp(...a, ...b) > 5) { iSeg3(G, s, B, Q, S.vw, S.P); G.a.push([...b, Math.atan2(b[1] - a[1], b[0] - a[0])]); } else G.q.push([...a, 22]); lab(b[0] + 40, b[1] - 34, `(${A.map(iNum).join(', ')})`, 78); }
    else { const q = iPl3(o, S.n); if (q) { add([...q.flatMap(S.P), ...S.P(q[0])], { f: 1, w: 0.01 }); q.forEach((a, i) => iSeg3(G, a, q[(i + 1) % q.length], Q.filter(t => t.join() !== q.join()), S.vw, S.P)); const c = q.map(S.P), m = c.reduce((a, b) => (b[0] > a[0] ? b : a)); lab(m[0] + 40, m[1] - 50, iPlEq(o), 80); } }
    return true;
  }
  if (o.k === 'reg') { const n = o.n, V = seqN(n).map(i => [x + r * Math.cos(a0 + 2 * P * i / n), y + r * Math.sin(a0 + 2 * P * i / n)]); add([...V.flat(), ...V[0]]); if (o.dg) V.forEach((a, i) => V.forEach((b, j) => { if (j > i + 1 && !(i === 0 && j === n - 1)) add([...a, ...b], { w: 8 }); })); if (o.oc) add(iArc(x, y, r, r, 0, 2 * P, 96), { d: 1, w: 9 }); if (o.ic) { const q = r * Math.cos(P / n); add(iArc(x, y, q, q, 0, 2 * P, 96), { d: 1, w: 9 }); } if (o.oc || o.ic) G.q.push([x, y, 16]); return true; }
  if (o.k === 'par4') { const c = [z + p[4] - x, w + p[5] - y]; add([x, y, z, w, ...c, p[4], p[5], x, y]); return true; }
  if (o.k === 'rhom') { add([mx, Y0, X1, my, mx, Y1, X0, my, mx, Y0]); return true; }
  if (o.k === 'trap') { const s = 0.22 * W; add([X0 + s, Y0, X1 - s, Y0, X1, Y1, X0, Y1, X0 + s, Y0]); return true; }
  if (o.k === 'sect') { const g = o.g * DEG, q = iArc(x, y, r, r, a0, a0 - g, 72), e = q.slice(-2); if (o.ch) { add([...q, z, w], { f: 1 }); add([z, w, x, y, ...e], { d: 1 }); } else add([x, y, ...q, x, y], { f: 1 }); const k = Math.min(150, 0.3 * r), R = k + 95; add(iArc(x, y, k, k, a0, a0 - g, 32), { w: 9 }); txt(x + R * Math.cos(a0 - g / 2), y + R * Math.sin(a0 - g / 2) + 26, o.g + '°', 78); G.q.push([x, y, 14]); return true; }
  if (o.k === 'uc') {
    const g = o.g * DEG, c = Math.cos(g), s = Math.sin(g), A = [x + r * c, y - r * s], k = 1.32 * r, sp = o.g % 15 === 0, V = (f, v) => { if (f === 'tan' && Math.abs(c) < 1e-9) return '不存在'; return sp ? trigT(f, o.g) : (Math.round(v * 100) / 100 + '').replace('-', '−'); };
    add([x - k, y, x + k, y], { w: 9 }); add([x, y + k, x, y - k], { w: 9 }); G.a.push([x + k, y, 0, 9], [x, y - k, -P / 2, 9]); txt(x + k - 10, y + 80, 'x', 80); txt(x - 50, y - k + 50, 'y', 80); txt(x + r + 34, y + 72, '1', 66); add(iArc(x, y, r, r, 0, 2 * P, 120));
    add([x, y, ...A]); if (Math.abs(c) > 1e-9) add([x, y, A[0], y], { c: IC[1], w: 26 }); if (Math.abs(s) > 1e-9) add([A[0], y, ...A], { c: IC[2], w: 26 }); const q = Math.min(170, 0.26 * r), m = Math.max(-2 * P, Math.min(2 * P, g)); add(iArc(x, y, q, q, 0, -m, 60), { w: 9 }); txt(x + (q + 60) * Math.cos(m / 2), y - (q + 60) * Math.sin(m / 2) + 26, 'θ', 80);
    if (o.tn && Math.abs(c) > 1e-9) { const t = s / c, T = Math.max(-1.5, Math.min(1.5, t)); add([x + r, y - k, x + r, y + k], { w: 6, d: 1 }); add([x + r, y, x + r, y - T * r], { c: IC[3], w: 26 }); add([...(c > 0 ? [x, y] : A), x + r * T / t || x + r, y - T * r].map(Number), { w: 8, d: 1 }); if (Math.abs(t) <= 1.5) G.q.push([x + r, y - t * r, 20]); }
    G.q.push([...A, 26]); txt(A[0] + (c >= 0 ? 46 : -46), A[1] + (s >= 0 ? -34 : 74), 'P', 92); const tx = x + k + 70; txt(tx, y - k + 60, 'θ = ' + decT(o.g) + '°', 88, 'left'); txt(tx, y - k + 190, 'sin θ = ' + V('sin', s), 88, 'left', IC[2]); txt(tx, y - k + 320, 'cos θ = ' + V('cos', c), 88, 'left', IC[1]); if (o.tn) txt(tx, y - k + 450, 'tan θ = ' + V('tan', s / c), 88, 'left', IC[3]); return true;
  }
  if (o.k === 'pbl') { const c = r || 1, ux = (z - x) / c, uy = (w - y) / c, q = [], M = Math.min(5, 1500 / c + 2.2), at = (a, b) => [x + a * ux - b * uy, y + a * uy + b * ux]; for (let i = -60; i <= 60; i++) { const t = i / 60 * M * c; q.push(...at(t * t / 4 / c, t)); } add(q); G.q.push([x, y, 18]); if (o.fo) { G.q.push([z, w, 24]); add([...at(-c, -M * c * 0.85), ...at(-c, M * c * 0.85)], { d: 1, w: 9 }); add([...at(-c - 60, 0), ...at(M * M * c / 4, 0)], { d: 1, w: 6 }); const f = at(c, 0); txt(f[0] + 60 * Math.abs(uy) + 10, f[1] + 90 * Math.abs(ux) + 10, 'F', 88); const l = at(-c, M * c * 0.85); txt(l[0] - ux * 60, l[1] - uy * 50 + 28, 'L', 88); } return true; }
  if (o.k === 'ell') { add(iArc(mx, my, W / 2, H / 2, 0, 2 * P, 96)); if (o.fo) { const h = W >= H, c = Math.sqrt(Math.abs(W * W - H * H)) / 2; add([X0, my, X1, my], { d: 1, w: 7 }); add([mx, Y0, mx, Y1], { d: 1, w: 7 }); G.q.push([mx, my, 16]); if (c > 30) [-1, 1].forEach((e, i) => { const q = h ? [mx + e * c, my] : [mx, my - e * c]; G.q.push([...q, 24]); txt(q[0] + (h ? 0 : 76), q[1] + (h ? 96 : 28), `F_{${i + 1}}`, 86); }); } return true; }
  if (o.k === 'hyp') {
    const a = (o.ud ? H : W) / 2, b = (o.ud ? W : H) / 2, c = Math.hypot(a, b), at = (u, v) => (o.ud ? [mx + v, my - u] : [mx + u, my + v]), M = Math.acosh(Math.max(1.9, Math.min(2.5, 1 + 900 / a)));
    [-1, 1].forEach((e, i) => { const q = []; for (let j = -40; j <= 40; j++) { const t = j / 40 * M; q.push(...at(e * a * Math.cosh(t), b * Math.sinh(t))); } add(q); G.q.push([...at(e * a, 0), 16]); if (o.fo) { const f = at(e * c, 0); G.q.push([...f, 24]); txt(f[0] + (o.ud ? 80 : 0), f[1] + (o.ud ? 28 : 98), `F_{${i + 1}}`, 86); } if (!o.na) { const k = Math.cosh(M); add([...at(-a * k, -e * b * k), ...at(a * k, e * b * k)], { d: 1, w: 8 }); } }); if (!o.na) add([X0, Y0, X1, Y0, X1, Y1, X0, Y1, X0, Y0], { d: 1, w: 6 }); G.q.push([mx, my, 14]); return true;
  }
  if (o.k === 'venn') { add([X0, Y0, X1, Y0, X1, Y1, X0, Y1, X0, Y0]); txt(X0 + 70, Y0 + 100, 'U', 90); const t = o.n === 3, R = t ? Math.min(W * 0.27, H * 0.285) : Math.min(W * 0.29, H * 0.4), d = t ? R * 0.62 : R * 0.62; (t ? [[mx - d, my - R * 0.42, 'A', -1, -1], [mx + d, my - R * 0.42, 'B', 1, -1], [mx, my + R * 0.62, 'C', 1.25, 0.75]] : [[mx - d, my, 'A', -1, -1], [mx + d, my, 'B', 1, -1]]).forEach(([a, b, s, e, f]) => { add(iArc(a, b, R, R, 0, 2 * P, 96)); txt(a + e * R * 0.8, b + f * R * 0.8 + (f < 0 ? 0 : 40), s, 92); }); return true; }
  if (o.k === 'tree') { const m = o.m, n = o.n, xm = n ? X0 + 0.46 * W : X1, q = m * Math.max(1, n), Y = i => (q > 1 ? Y0 + H * i / (q - 1) : my); G.q.push([X0, my, 20]); for (let i = 0; i < m; i++) { const N = Math.max(1, n), yi = (Y(i * N) + Y(i * N + N - 1)) / 2; add([X0, my, xm, yi]); G.q.push([xm, yi, 20]); for (let j = 0; j < n; j++) { const a = xm + 0.1 * W; add([a, yi, X1, Y(i * n + j)]); G.q.push([X1, Y(i * n + j), 20]); } } return true; }
  if (o.k === 'norm') { const s = W / 7.4, b = Y1 - 110, f = t => b - (H - 150) * Math.exp(-t * t / 2), c = (a, e) => { const q = []; for (let i = 0; i <= 80; i++) { const t = a + (e - a) * i / 80; q.push(mx + t * s, f(t)); } return q; }; if (o.s) { add([mx - o.s * s, b, ...c(-o.s, o.s), mx + o.s * s, b, mx - o.s * s, b], { f: 2, w: 8 }); txt(mx, b - (H - 150) * 0.3, ['', '68%', '95%', '99.7%'][o.s], 104); } add([X0, b, X1, b], { w: 10 }); add(c(-3.6, 3.6)); add([mx, b, mx, f(0)], { d: 1, w: 7 }); for (let i = -3; i <= 3; i++) { add([mx + i * s, b - 18, mx + i * s, b + 18], { w: 8 }); if (s > 150 || i % 2 === 0) txt(mx + i * s, b + 92, i ? 'μ' + (i < 0 ? '−' : '+') + (Math.abs(i) === 1 ? '' : Math.abs(i)) + 'σ' : 'μ', s < 260 ? 54 : 68); } return true; }
  if (o.k === 'poly' && o.tc && p.length === 6) { // 三角形的心
    const [A, B, C] = [p.slice(0, 2), p.slice(2, 4), p.slice(4, 6)], a = iHyp(...B, ...C), b = iHyp(...C, ...A), c = iHyp(...A, ...B), D = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])); add([...p, x, y]); if (Math.abs(D) < 2000) return true;
    const q = t => t[0] * t[0] + t[1] * t[1], O = [(q(A) * (B[1] - C[1]) + q(B) * (C[1] - A[1]) + q(C) * (A[1] - B[1])) / D, (q(A) * (C[0] - B[0]) + q(B) * (A[0] - C[0]) + q(C) * (B[0] - A[0])) / D], dot = (t, s, col) => { G.q.push([...t, 24, col]); txt(t[0] + 52, t[1] - 24, s, 84, 'center', col); }, thin = { w: 8, d: 1 };
    if (o.tc.o) { const R = iHyp(...O, ...A); add(iArc(...O, R, R, 0, 2 * P, 120), { c: IC[1], w: 12 }); dot(O, 'O', IC[1]); }
    if (o.tc.i) { const t = a + b + c, I = [(a * A[0] + b * B[0] + c * C[0]) / t, (a * A[1] + b * B[1] + c * C[1]) / t], R = Math.abs(D) / 2 / t; add(iArc(...I, R, R, 0, 2 * P, 96), { c: IC[3], w: 12 }); dot(I, 'I', IC[3]); }
    if (o.tc.g) { [[A, B, C], [B, C, A], [C, A, B]].forEach(([u, v, t]) => add([...u, (v[0] + t[0]) / 2, (v[1] + t[1]) / 2], { ...thin, c: IC[4] })); dot([(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3], 'G', IC[4]); }
    if (o.tc.h) { const h = [A[0] + B[0] + C[0] - 2 * O[0], A[1] + B[1] + C[1] - 2 * O[1]]; [[A, B, C], [B, C, A], [C, A, B]].forEach(([u, v, t]) => { const l = q(v3.s(t, v)), k = ((u[0] - v[0]) * (t[0] - v[0]) + (u[1] - v[1]) * (t[1] - v[1])) / l, f = [v[0] + k * (t[0] - v[0]), v[1] + k * (t[1] - v[1])]; add([...u, ...f], { ...thin, c: IC[2] }); if (iHyp(...h, ...u) > iHyp(...f, ...u) || (h[0] - u[0]) * (f[0] - u[0]) + (h[1] - u[1]) * (f[1] - u[1]) < 0) add([...((h[0] - u[0]) * (f[0] - u[0]) + (h[1] - u[1]) * (f[1] - u[1]) < 0 ? u : f), ...h], { ...thin, c: IC[2] }); if (k < 0 || k > 1) add([...(k < 0 ? v : t), ...f], { ...thin }); }); dot(h, 'H', IC[2]); }
    return true;
  }
  return false;
}

/* ---------- 建立、加入空間物件、控制點 ---------- */
const AUTO = k => ROT[k] || DEF[k] || k === 'cel' || k === 'sp'; // 畫好直接進入調整
function iNew2(b, s, q) { // 拖曳建立；不是這裡的圖形回傳 null
  const k = ISET.sh; if (k === 'cel') return { ...b, k: 'ell', fo: 1, p: [...s, ...q] };
  if (k === 'sp') return { ...b, w: 1, d: 0, id: iId(), u: ISET.un, ...DEF.sp, p: [...s, ...q] };
  if (k === 'par4') { const X0 = Math.min(s[0], q[0]), X1 = Math.max(s[0], q[0]), Y0 = Math.min(s[1], q[1]), Y1 = Math.max(s[1], q[1]), d = Math.round((X1 - X0) * 0.24); return { ...b, p: [X0, Y1, X1 - d, Y1, X0 + d, Y0] }; }
  if (k === 'reg') { const n = 5, r = iHyp(...s, ...q); let a = Math.atan2(q[1] - s[1], q[0] - s[0]); const st = Math.PI / n, a1 = -Math.PI / 2 + Math.round((a + Math.PI / 2) / st) * st; if (Math.abs(a - a1) < 0.14) a = a1; return { ...b, ...DEF.reg, p: [...s, Math.round(s[0] + r * Math.cos(a)), Math.round(s[1] + r * Math.sin(a))] }; }
  if (k === 'sect' || k === 'pbl') return { ...b, ...DEF[k], p: [...s, ...iEnd(...s, ...q)] }; if (k === 'uc') return { ...b, d: 0, ...DEF.uc, p: [...s, Math.round(s[0] + iHyp(...s, ...q)), s[1]] };
  if (ROT[k] || DEF[k] || k === 'rhom' || k === 'trap') return { ...b, ...(DEF[k] || {}), p: [...s, ...q] }; return null;
}
function iSqNew(t) { // 在空間坐標裡加點、向量、平面
  const s = INK.sel, L = iL(), A = s && (s.k === 'sp' ? s : L.find(q => q.k === 'sp' && q.id === s.ax)); if (!A) return; iPush(); const U = new Set(L.filter(q => q.k === 'sq' && q.ax === A.id && q.t === 'pt').map(q => q.n)), c = [1, 2, 3, 4, 0].find(c => !L.some(q => q.ax === A.id && q.c === c)) ?? 1;
  const o = { k: 'sq', ax: A.id, t, c, w: 1, p: [0, 0], v: t === 'pt' ? { a: 2, b: 3, c: 2 } : t === 'v' ? { a: 1, b: 2, c: 2, d: 0, e: 0, f: 0 } : { a: 2, b: 3, c: 2 }, ...(t === 'pt' ? { n: [...'ABCDPQRST'].find(q => !U.has(q)) || 'A' } : {}) }; L.push(o); iDone(); iPick(o);
}
function iHand2(o) { // 控制點：[x, y, 編號]；'r' 轉動、'g' 改角度
  if (o.k === 'sq') return []; const H = []; for (let i = 0; i < o.p.length; i += 2) H.push([o.p[i], o.p[i + 1], i]); const [x, y, z, w] = o.p;
  if (ROT[o.k]) { const b = iBox(o), hx = b[2] + 170 > UW() - 60 ? Math.max(70, b[0] - 170) : b[2] + 170; H.push([hx, Math.max(80, (b[1] + b[3]) / 2), 'r']); }
  if (o.k === 'sect') { const r = iHyp(x, y, z, w), a = Math.atan2(w - y, z - x) - o.g * DEG; H.push([x + r * Math.cos(a), y + r * Math.sin(a), 'g']); } if (o.k === 'uc') { const r = iHyp(x, y, z, w), g = o.g * DEG; H.push([x + r * Math.cos(g), y - r * Math.sin(g), 'g']); } return H;
}
function iTurn(o, h, q, l) { // 拖橘圈或角度
  if (h === 'r') { const r = (o.r || R0(o.k)).slice(); if (!RND[o.k]) r[0] = ((r[0] - (q[0] - l[0]) * 0.07) % 360 + 360) % 360; r[1] = Math.max(-80, Math.min(88, r[1] + (q[1] - l[1]) * 0.05)); o.r = r.map(v => Math.round(v * 100) / 100); return; }
  const [x, y, z, w] = o.p, a = Math.atan2(q[1] - y, q[0] - x), b = o.k === 'uc' ? -a : Math.atan2(w - y, z - x) - a; let g = b / DEG; g -= 360 * Math.round((g - o.g) / 360); const s = Math.round(g / 15) * 15; g = Math.abs(g - s) < 4 ? s : Math.round(g); o.g = o.k === 'uc' ? Math.max(-360, Math.min(720, g)) : Math.max(5, Math.min(355, g));
}
/* ---------- 選項列 ---------- */
function ipOpt2(o) {
  const g = (n, h) => `<span class="ipg">${n ? `<em>${n}</em>` : ''}${h}</span>`, st = (k, n, v) => g(n, ipB('x', k + ':-1', '−') + `<b>${v}</b>` + ipB('x', k + ':1', '＋')), num = v => decT(v); let h = '';
  if (o.k === 'sq') { if (o.t === 'pt') h += g('', '<em>點 ' + o.n + '</em>'); h += ['a', 'b', 'c'].map((k, i) => st('v' + k, (o.t === 'pl' ? '截距 ' : '') + `<i>${'xyz'[i]}</i>`, o.t === 'pl' && !o.v[k] ? '平行' : num(o.v[k]))).join(''); if (o.t === 'v') h += ['d', 'e', 'f'].map((k, i) => st('v' + k, `起點 <i>${'xyz'[i]}</i>`, num(o.v[k]))).join(''); }
  if (o.k === 'sp') h += ipOpt('nl', o); (OPT[o.k] || []).forEach(q => { h += q[0] === 'n' ? st(q[1], q[2], o[q[1]] + (q[6] || '')) : g('', ipB('x', q[1], q[2], !!o[q[1]])); });
  if (o.k === 'poly' && o.p.length === 6) h += g('加上', TRI3.map(([k, n]) => ipB('x', 'tc' + k, n, !!(o.tc && o.tc[k]))).join(''));
  if (o.k === 'sp' || o.k === 'sq') h += g('加入', [['pt', '點'], ['v', '向量'], ['pl', '平面']].map(([k, n]) => ipB('sq', k, n)).join('')); if (ROT[o.k]) h += '<small>拖橘圈轉動</small>'; if (o.r) h += g('', ipB('x', 'r0', '轉回原位')); return h;
}
function ipAct2(o, v) {
  const [k, d] = v.split(':'), n = Number(d); if (ipAct3(o, k, n)) return;
  if (k === 'r0') delete o.r; else if (o.k === 'sq') { const c = k[1]; o.v[c] = Math.max(-9, Math.min(9, o.v[c] + n)); } else if (k.startsWith('tc')) { o.tc = { ...(o.tc || {}) }; o.tc[k[2]] = o.tc[k[2]] ? 0 : 1; }
  else { const q = (OPT[o.k] || []).find(t => t[1] === k); if (!q) return; if (q[0] === 't') o[k] = o[k] ? 0 : 1; else { const s = q[5]; o[k] = Math.max(q[3], Math.min(q[4], n > 0 ? Math.floor(o[k] / s + 1e-9) * s + s : Math.ceil(o[k] / s - 1e-9) * s - s)); } }
}

/* ===== 作圖、變換、向量、區域、切線、面積、框選、雷射筆、存圖（geo.js） ===== */
const IHC = ['255, 214, 10', '110, 215, 95', '255, 120, 180', '90, 180, 255', '255, 160, 50'], IHN = ['黃色', '綠色', '粉紅色', '藍色', '橘色'], HA = 0.42;
const FILLK = { circ: 1, ell: 1, rect: 1, tri: 1, poly: 1, reg: 1, par4: 1, rhom: 1, trap: 1 }, LINKED = { hp: 1, tg: 1, ar: 1, vo: 1, mz: 1 };
const STEP = { mid: ['點一條線段'], pbis: ['點一條線段'], perp: ['先點一條線', '再點要通過的點'], para: ['先點一條線', '再點要通過的點'], abis: ['點在兩條線的夾角裡面'], tang: ['先點一個圓', '再點圓上或圓外的點'],
  tr: ['先點要平移的圖形', '再拖出平移的方向和距離'], ro: ['先點要旋轉的圖形', '再點旋轉中心'], mi: ['先點要鏡射的圖形', '再點對稱軸；或拖一條線當對稱軸'], sc: ['先點要伸縮的圖形', '再點伸縮中心'],
  va: ['先點向量 a', '再點向量 b，畫出 a + b'], vs: ['先點向量 a', '再點向量 b，畫出 a − b'], vp: ['先點向量 a', '再點向量 b，畫出 a 在 b 上的正射影'], ineq: ['點在直線的一側就塗色；再點別條線，只留重疊部分'], tan: ['點函數圖形上的一點'], area: ['點函數圖形；或從左端拖到右端'] };
Object.assign(ISN, { mid: '中點', pbis: '垂直平分線', perp: '垂線', para: '平行線', abis: '角平分線', tang: '圓的切線', tr: '平移', ro: '旋轉', mi: '鏡射', sc: '伸縮', va: '向量相加', vs: '向量相減', vp: '正射影', ineq: '不等式區域', tan: '函數切線', area: '曲線下面積' });
ITAB[2][1].splice(4, 0, 'tan', 'area', 'ineq'); ITAB.splice(1, 0, ['作圖與變換', ['mid', 'pbis', 'perp', 'para', 'abis', 'tang', 0, 'tr', 'ro', 'mi', 'sc', 0, 'va', 'vs', 'vp']]);
const iUid = o => o.uid || (o.uid = iId()), iRef = (L, id) => L.find(q => q.uid === id), r2 = v => (Math.round(v * 100) / 100 + '').replace('-', '−');

/* ---------- 線與夾角 ---------- */
function iLnOf(c, L) { // 限制式的直線 [x1,y1,x2,y2]
  const o = iRef(L, c.ref); if (!o) return null; if (o.k === 'ax') return c.e === 'x' ? [o.p[4], o.p[5], o.p[4] + 100, o.p[5]] : [o.p[4], o.p[5], o.p[4], o.p[5] - 100]; if (LINES[o.k]) return o.p;
  if (o.k === 'fn') { const X = L.find(q => q.k === 'ax' && q.id === o.ax); if (!X) return null; const A = iAx(X), f = ifnF(o); return [A.ox, A.oy - f(0) * A.u, A.ox + A.kx * 2, A.oy - f(2) * A.u]; } return null;
}
const iSide = (l, x, y) => Math.sign((l[2] - l[0]) * (y - l[1]) - (l[3] - l[1]) * (x - l[0]));
function iCut(P, l, s) { // 多邊形留下直線的一側
  const O = [], v = p => s * ((l[2] - l[0]) * (p[1] - l[1]) - (l[3] - l[1]) * (p[0] - l[0])); P.forEach((a, i) => { const b = P[(i + 1) % P.length], u = v(a), w = v(b); if (u >= 0) O.push(a); if ((u > 0 && w < 0) || (u < 0 && w > 0)) { const t = u / (u - w); O.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } }); return O;
}
const iInf = (e, f) => { const [a, b, c, d] = e, [p, q, r, s] = f, D = (c - a) * (s - q) - (d - b) * (r - p); if (Math.abs(D) < 1e-6) return null; const t = ((p - a) * (s - q) - (q - b) * (r - p)) / D; return [a + t * (c - a), b + t * (d - b)]; };
const iAxAt = (x, y) => iL().find(o => { if (o.k !== 'ax') return false; const A = iAx(o); return x > A.x0 && x < A.x1 && y > A.y0 && y < A.y1; });
/* ---------- 線條 ---------- */
function IGEO3(o, L, G) {
  const add = (q, e) => G.l.push(Object.assign({ p: q }, e)), txt = (a, b, s, k = 80, al = 'center', c) => G.t.push([a, b, s, k, al, c]), arw = (a, b, e) => { if (iHyp(...a, ...b) < 6) { G.q.push([...a, 20]); return; } add([...a, ...b], e); G.a.push([...b, Math.atan2(b[1] - a[1], b[0] - a[0]), e && e.w]); };
  if (o.k === 'hp') {
    const X = o.ax && L.find(q => q.id === o.ax), A = X && iAx(X), B = A ? [A.ox + A.nx0 * A.tk - 30, A.oy - A.ny1 * A.tk - 30, A.ox + A.nx1 * A.tk + 40, A.oy - A.ny0 * A.tk + 30] : [0, 0, UW(), 1e6], C = o.cs.map(c => [iLnOf(c, L), c.s]).filter(c => c[0]); let P = [[B[0], B[1]], [B[2], B[1]], [B[2], B[3]], [B[0], B[3]]];
    C.forEach(([l, s]) => { if (P.length) P = iCut(P, l, s); }); if (P.length < 3) return true; add([...P.flat(), ...P[0]], { f: 3, w: 0.01 });
    if (o.vt) { const V = []; C.forEach((a, i) => C.slice(i + 1).forEach(b => { const q = iInf(a[0], b[0]); if (q && P.some(p => iHyp(...p, ...q) < 1.5) && !V.some(v => iHyp(...v, ...q) < 3)) V.push(q); })); V.forEach(q => { G.q.push([...q, 24]); if (A) { const f = v => { for (let d = 1; d <= 12; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-6) return frac(Rt(Math.round(v * d), d), true).replace('-', '−'); return r2(v); }; txt(q[0] + 36, q[1] - 30, `(${f((q[0] - A.ox) / A.kx)}, ${f((A.oy - q[1]) / A.u)})`, 72, 'left'); } }); } return true;
  }
  if (o.k === 'tg' || o.k === 'ar') {
    const F = iRef(L, o.ref), X = F && L.find(q => q.k === 'ax' && q.id === F.ax); if (!X) return true; const A = iAx(X), f = ifnF(F), S = x => [A.ox + x * A.kx, A.oy - f(x) * A.u], bx = [A.ox + A.nx0 * A.tk - 30, A.ox + A.nx1 * A.tk + 40, A.oy - A.ny1 * A.tk - 30, A.oy - A.ny0 * A.tk + 30];
    if (o.k === 'tg') {
      const a = S(o.x); if (!isFinite(a[1])) return true; const h = 1e-5, m = o.sc ? (f(o.x1) - f(o.x)) / (o.x1 - o.x) : (f(o.x + h) - f(o.x - h)) / 2 / h; if (!isFinite(m)) { G.q.push([...a, 26]); return true; } const k = -m * A.u / A.kx, l = clipLine(k, -1, k * a[0] - a[1], ...bx); if (l) add(l);
      G.q.push([...a, 26]); if (o.sc) G.q.push([...S(o.x1), 26]); const up = a[1] > A.y0 + 260; txt(a[0] + (m > 0 ? -40 : 40), a[1] + (up ? -60 : 110), (o.sc ? '割線斜率 ' : '切線斜率 ') + r2(m), 78, m > 0 ? 'right' : 'left'); return true;
    }
    const lo = Math.min(o.a, o.b), hi = Math.max(o.a, o.b), cl = y => Math.max(bx[2], Math.min(bx[3], y)), N = 160, Y = x => { const y = f(x); return isFinite(y) ? cl(A.oy - y * A.u) : A.oy; }; let s = 0;
    if (o.rm) { const d = (hi - lo) / o.n; for (let i = 0; i < o.n; i++) { const x = lo + i * d, v = f(o.m === 1 ? x + d : o.m === 2 ? x + d / 2 : x), y = isFinite(v) ? cl(A.oy - v * A.u) : A.oy, a = A.ox + x * A.kx, b = a + d * A.kx; s += (isFinite(v) ? v : 0) * d; add([a, A.oy, a, y, b, y, b, A.oy, a, A.oy], { f: 1, w: 8 }); } }
    else { const q = [A.ox + lo * A.kx, A.oy]; for (let i = 0; i <= N; i++) { const x = lo + (hi - lo) * i / N; q.push(A.ox + x * A.kx, Y(x)); } q.push(A.ox + hi * A.kx, A.oy, q[0], q[1]); add(q, { f: 3, w: 0.01 }); [lo, hi].forEach(x => add([A.ox + x * A.kx, A.oy, A.ox + x * A.kx, Y(x)], { w: 9 })); }
    const n = 1000, d = (hi - lo) / n; let I = f(lo) + f(hi); for (let i = 1; i < n; i++) I += (i % 2 ? 4 : 2) * f(lo + i * d); I *= d / 3; const at = L.filter(q => q.k === 'ar' && iRef(L, q.ref) && iRef(L, q.ref).ax === F.ax).indexOf(o), x = A.x0 + 20, y = A.y0 + 70 + at * (o.rm ? 210 : 110), e = v => (Math.abs(v - Math.round(v * 100) / 100) < 1e-9 ? '= ' : '≈ ') + r2(v);
    if (o.rm) txt(x, y, '長條和 ' + e(s), 78, 'left'); if (isFinite(I)) txt(x, y + (o.rm ? 104 : 0), '定積分 ' + e(I), 78, 'left'); return true;
  }
  if (o.k === 'tf') {
    const R = iRef(L, o.ref); if (!R) return true; const g = iGeo(R), p = o.p, c = Math.cos(o.g * DEG || 0), s = Math.sin(o.g * DEG || 0); let M;
    if (o.t === 'tr') M = (x, y) => [x + p[2] - p[0], y + p[3] - p[1]]; else if (o.t === 'ro') M = (x, y) => [p[0] + (x - p[0]) * c + (y - p[1]) * s, p[1] - (x - p[0]) * s + (y - p[1]) * c]; else if (o.t === 'sc') M = (x, y) => [p[0] + (x - p[0]) * o.f, p[1] + (y - p[1]) * o.f];
    else { const dx = p[2] - p[0], dy = p[3] - p[1], q = dx * dx + dy * dy || 1; M = (x, y) => { const t = ((x - p[0]) * dx + (y - p[1]) * dy) / q; return [2 * (p[0] + t * dx) - x, 2 * (p[1] + t * dy) - y]; }; }
    g.l.forEach(l => { const q = []; for (let i = 0; i < l.p.length; i += 2) q.push(...M(l.p[i], l.p[i + 1])); G.l.push({ ...l, p: q, sm: R.k === 'p' || R.k === 'h' || l.sm }); }); g.q.forEach(q => G.q.push([...M(q[0], q[1]), q[2], q[3]])); g.a.forEach(q => { const a = M(q[0], q[1]), b = M(q[0] + 100 * Math.cos(q[2]), q[1] + 100 * Math.sin(q[2])); G.a.push([...a, Math.atan2(b[1] - a[1], b[0] - a[0]), q[3], q[4]]); }); g.t.forEach(t => G.t.push([...M(t[0], t[1] - 28).map((v, i) => v + (i ? 28 : 0)), /^[A-Z]′*$/.test(t[2]) ? t[2] + '′' : t[2], ...t.slice(3)]));
    if (o.t === 'tr') arw([p[0], p[1]], [p[2], p[3]], { w: 9, d: 1 }); else if (o.t === 'mi') { const n = iHyp(...p) || 1, dx = (p[2] - p[0]) / n * 300, dy = (p[3] - p[1]) / n * 300; add([p[0] - dx, p[1] - dy, p[2] + dx, p[3] + dy], { w: 9, d: 1 }); } else G.q.push([p[0], p[1], 26]); return true;
  }
  if (o.k === 'vo') {
    const a = iRef(L, o.r1), b = iRef(L, o.r2); if (!a || !b) return true; const A = a.p, B = b.p, u = [A[2] - A[0], A[3] - A[1]], v = [B[2] - B[0], B[3] - B[1]], S = (p, q, k = 1) => [p[0] + k * q[0], p[1] + k * q[1]], O = o.t === 'vp' ? [B[0], B[1]] : [A[0], A[1]], th = { w: 9, d: 1 }, W = { w: (o.sw || 18) + 8 };
    const nm = (p, q, s, f) => { const l = iHyp(...p, ...q) || 1, nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l, k = (ny > 0 ? -1 : 1) * (f ? -1 : 1); const m = s.length > 1 ? 96 : 66; txt((p[0] + q[0]) / 2 + m * nx * k, (p[1] + q[1]) / 2 + m * ny * k + 28, s, 88); }; let r;
    if (o.t !== 'vp') { if (iHyp(B[0], B[1], ...O) > 8) arw(O, S(O, v), th); if (o.t === 'va') { r = [O, S(S(O, u), v)]; add([...S(O, u), ...r[1]], th); add([...S(O, v), ...r[1]], th); } else r = [S(O, v), S(O, u)]; }
    else { if (iHyp(A[0], A[1], ...O) > 8) arw(O, S(O, u), th); const t = (u[0] * v[0] + u[1] * v[1]) / (v[0] * v[0] + v[1] * v[1] || 1); r = [O, S(O, v, t)]; add([...S(O, u), ...r[1]], th); if (t < 0 || t > 1) add([...O, ...r[1]], th); }
    arw(...r, W); if (!o.nn) { nm([A[0], A[1]], [A[2], A[3]], 'a'); nm([B[0], B[1]], [B[2], B[3]], 'b'); nm(...r, { va: 'a + b', vs: 'a − b', vp: 'a 在 b 上的正射影' }[o.t], o.t === 'vp'); } return true;
  }
  return false;
}
/* ---------- 逐步作圖 ---------- */
const iPickAt = (x, y, ok, R = 120) => { let b = null, m = R; iL().slice().reverse().forEach(o => { if (!ok(o)) return; const d = iDist(o, x, y); if (d < m) { m = Math.max(0, d) + 3; b = o; } }); return b; };
const iBase = () => { const b = { c: ISET.c, w: 1, sw: ISET.sw }; if (ISET.dash) b.d = 1; return b; };
function iStep(k, drag) {
  if (iStepL(k, drag)) return;
  const sh = ISET.sh, [x, y] = k.q, s = k.s, S = INK.step, b = iBase(), no = t => { toast(t); inkPaint(); }, done = o => { INK.step = null; iPush(); [].concat(o).forEach(q => iL().push(q)); iDone(); }, next = q => { INK.step = q; inkPaint(); tFoot(); };
  if (sh === 'tr' || sh === 'ro' || sh === 'mi' || sh === 'sc') {
    if (!S) { const o = iPickAt(x, y, q => !/^(ax|grid|nl|sp|sq|fn|h)$/.test(q.k) && !LINKED[q.k]); return o ? next({ o }) : no('請點在要變換的圖形上'); } let p, er;
    if (sh === 'tr') { if (!drag) return no('按住拖一下，拉出平移的方向'); p = k.o.p; } else if (sh === 'mi') { if (drag) p = k.o.p; else { const E = iEdR(x, y, true); if (!E) return no('請點在一條線上，或拖一條線當對稱軸'); er = E.f; p = E.p.slice(); } } else p = s.slice();
    const o = { k: 'tf', t: sh, ref: iUid(S.o), c: S.o.c === ISET.c ? (ISET.c + 2) % 5 : ISET.c, w: 1, sw: S.o.sw || IW[S.o.w], p, ...(sh === 'ro' ? { g: 60 } : sh === 'sc' ? { f: 2 } : {}) }; if (er) o.er = er; else if (sh !== 'mi' && sh !== 'tr') { const c = iCarr(...p, null, 14); if (c) o.b = { 0: c.f }; } INK.step = null; iPush(); S.o.d = 1; iL().push(o); iDone(); iTune(o); return;
  }
  if (sh === 'va' || sh === 'vs' || sh === 'vp') { const o = iPickAt(x, y, q => q.k === 'vec' && !(S && S.o === q)); if (!o) return no(iL().some(q => q.k === 'vec') ? '請點在向量上' : '先用「向量」畫兩個箭頭'); if (!S) return next({ o }); const q = { k: 'vo', t: sh, r1: iUid(S.o), r2: iUid(o), ...b, d: 0, c: [2, 3, 4, 1, 0].find(c => c !== S.o.c && c !== o.c), p: [] }; done(q); iTune(q); return; }
  if (sh === 'ineq') {
    const L = iL(), C = []; L.forEach(o => { if (LINES[o.k] && o.k !== 'vec') C.push({ o }); else if (o.k === 'fn' && o.f === 'l') C.push({ o }); else if (o.k === 'ax') C.push({ o, e: 'x' }, { o, e: 'y' }); }); const X = iAxAt(x, y); let best = null, m = 700;
    C.forEach(c => { const had = c.o.uid, l = iLnOf({ ref: iUid(c.o), e: c.e }, L); if (!had && !l) return; if (c.o.k === 'fn' || c.o.k === 'ax') if (!X || (c.o.k === 'ax' ? c.o.id : c.o.ax) !== X.id) return; const n = iHyp(...l) || 1, d = Math.abs((l[2] - l[0]) * (y - l[1]) - (l[3] - l[1]) * (x - l[0])) / n; if (d < m) { m = d; best = { c, l }; } });
    if (!best) return no('先畫直線（或一次函數），再點它的一側'); const side = iSide(best.l, x, y), ax = X ? X.id : 0; if (!side) return no('請點在直線旁邊，不要點在線上'); iPush(); let o = INK.newHp ? null : L.slice().reverse().find(q => q.k === 'hp' && (q.ax || 0) === ax); if (!o) { o = { k: 'hp', c: [1, 2, 3, 4, 0][L.filter(q => q.k === 'hp').length % 5], w: 1, cs: [], p: [], vt: 1, ...(ax ? { ax } : {}) }; L.unshift(o); INK.newHp = 0; }
    const old = o.cs.find(c => c.ref === best.c.o.uid && c.e === best.c.e); if (old) old.s = side; else o.cs.push({ ref: best.c.o.uid, s: side, ...(best.c.e ? { e: best.c.e } : {}) }); iDone(); if (!iGeo(o).l.length) toast('這些條件沒有共同的區域'); return;
  }
  const F = iPickAt(...(drag ? k.s : k.q), q => q.k === 'fn', drag ? 1e9 : 130); if (!F) return no(iL().some(q => q.k === 'fn') ? '請點在函數圖形上' : '先用「函數」畫一個圖形'); const A = iAx(iL().find(q => q.k === 'ax' && q.id === F.ax)), at = v => Math.round((v - A.ox) / A.tk * 2) / 2 * A.tk / A.kx, g = v => { const h = at(v); return Math.abs(A.ox + h * A.kx - v) < 34 ? h : (v - A.ox) / A.kx; };
  const o = sh === 'tan' ? { k: 'tg', ref: iUid(F), x: g(x), x1: g(x) + A.tk / A.kx, c: (F.c + 1) % 5, w: 1, sw: 15, p: [] } : { k: 'ar', ref: iUid(F), a: drag ? g(k.s[0]) : at(x - A.tk), b: drag ? g(k.l[0]) : at(x + A.tk), n: 6, m: 0, c: (F.c + 2) % 5, w: 1, p: [] }; if (sh === 'area' && Math.abs(o.a - o.b) < 1e-6) o.b = o.a + A.tk / A.kx; done(o); iTune(o);
}
function iHand3(o) { const L = iL(); if (o.k === 'tf') { const p = o.p; return o.t === 'tr' || o.t === 'mi' ? [[p[0], p[1], 0], [p[2], p[3], 2]] : [[p[0], p[1], 0]]; } const F = (o.k === 'tg' || o.k === 'ar') && iRef(L, o.ref); if (!F) return []; const X = L.find(q => q.k === 'ax' && q.id === F.ax), A = iAx(X), f = ifnF(F), P = (x, h) => [A.ox + x * A.kx, h === 'x' || h === 'x1' ? A.oy - f(x) * A.u : A.oy, h]; return o.k === 'tg' ? [P(o.x, 'x'), ...(o.sc ? [P(o.x1, 'x1')] : [])] : [P(o.a, 'a'), P(o.b, 'b')]; }
function iTurn3(o, h, q) { if (o.k === 'mz') { o.p = [q[0] - o.an[0], q[1] - o.an[1] - 60]; return true; } if (o.k !== 'tg' && o.k !== 'ar') return false; const F = iRef(iL(), o.ref), A = iAx(iL().find(t => t.k === 'ax' && t.id === F.ax)); let x = Math.max(A.nx0, Math.min(A.nx1, (q[0] - A.ox) / A.tk)); const s = Math.round(x * 2) / 2; if (Math.abs(s - x) < 0.09) x = s; x = x * A.tk / A.kx; if (o.k === 'tg' && !isFinite(ifnF(F)(x))) return true; if (o.k === 'tg' && o.sc && Math.abs(x - (h === 'x' ? o.x1 : o.x)) < 1e-6) return true; o[h] = x; return true; }
Object.assign(OPT, { tg: [['t', 'sc', '改成割線']], hp: [['t', 'vt', '頂點坐標']], vo: [['t', 'nn', '不標名稱']] });
function ipOpt3(o) { // 變換與面積的選項
  const g = (n, h) => `<span class="ipg">${n ? `<em>${n}</em>` : ''}${h}</span>`, st = (k, n, v) => g(n, ipB('x', k + ':-1', '−') + `<b>${v}</b>` + ipB('x', k + ':1', '＋'));
  if (o.k === 'tf') return o.t === 'ro' ? st('rg', '旋轉', o.g + '°') : o.t === 'sc' ? st('sf', '倍率', decT(o.f)) : `<small>拖藍圈調整${o.t === 'tr' ? '平移的方向和距離' : '對稱軸'}</small>`;
  if (o.k === 'ar') return g('', ipB('x', 'rm0', '塗色', !o.rm) + ipB('x', 'rm1', '長條', !!o.rm)) + (o.rm ? st('rn', '幾條', o.n) + g('高度取', ['左端', '右端', '中點'].map((n, i) => ipB('x', 'md' + i, n, o.m === i)).join('')) : '') + '<small>拖兩個圈改範圍</small>'; return '';
}
function ipAct3(o, k, n) {
  if (ipAct4(o, k, n)) return true;
  if (k === 'fl') { o.fl = o.fl ? 0 : 1; return true; } if (o.k === 'tf') { if (k === 'rg') o.g = Math.max(-360, Math.min(360, o.g + 15 * n)); else if (k === 'sf') { o.f = Math.max(-4, Math.min(4, o.f + 0.5 * n)); if (!o.f) o.f = 0.5 * n; } return true; }
  if (o.k === 'ar') { if (k === 'rm0') o.rm = 0; else if (k === 'rm1') o.rm = 1; else if (k === 'rn') o.n = Math.max(1, Math.min(60, o.n + (n > 0 ? (o.n < 10 ? 1 : 5) : o.n <= 10 ? -1 : -5))); else if (k.startsWith('md')) o.m = Number(k[2]); return true; } return false;
}
/* ---------- 刪除時連帶清掉依附的東西 ---------- */
function iKill(S) { let L = iL().filter(o => !S.has(o)), n; do { n = L.length; const I = new Set(L.filter(o => o.id).map(o => o.id)), U = new Set(L.filter(o => o.uid).map(o => o.uid)); L.forEach(o => { if (o.k === 'hp') o.cs = o.cs.filter(c => U.has(c.ref)); }); L = L.filter(o => !((o.ax && !I.has(o.ax)) || (o.ref && !U.has(o.ref)) || (o.r1 && (!U.has(o.r1) || !U.has(o.r2))) || (o.k === 'hp' && !o.cs.length) || (o.fx && o.fx.a.some(f => !U.has(f.r))) || (o.k === 'mz' && o.a.some(f => !U.has(f.r))))); } while (L.length !== n); INK.d[tKey()] = L; }

/* ---------- 框選 ---------- */
const msBox = () => { const B = INK.ms.map(iBox); return [Math.min(...B.map(b => b[0])) - 50, Math.min(...B.map(b => b[1])) - 50, Math.max(...B.map(b => b[2])) + 50, Math.max(...B.map(b => b[3])) + 50]; };
function msPick([a, b, c, d]) {
  const X0 = Math.min(a, c), X1 = Math.max(a, c), Y0 = Math.min(b, d), Y1 = Math.max(b, d), M = iL().filter(o => { if (LINKED[o.k] || o.k === 'fn' || o.k === 'sq' || o.hid || gone(o)) return false; const G = iGeo(o); if (!G.l.length && !G.t.length && !G.q.length) return false; /* 收起來看不到的不選 */ const q = iBox(o); if (o.k === 'p' || o.k === 'h' || o.k === 'pt') { const x = (q[0] + q[2]) / 2, y = (q[1] + q[3]) / 2; return x > X0 && x < X1 && y > Y0 && y < Y1; } return q[0] > X0 - 30 && q[2] < X1 + 30 && q[1] > Y0 - 30 && q[3] < Y1 + 30; });
  if (M.length < 2) { INK.ms = null; iPick(M[0] || null); return; } INK.sel = null; INK.ms = M; T.pan = 'ms'; tPanel(); inkPaint();
}
function msOff() { INK.ms = null; if (T.pan === 'ms') T.pan = ''; }
function msDel() { iPush(); iKill(new Set(INK.ms)); msOff(); iDone(); tPanel(); }
function msCopy() { iPush(); const S = new Set(INK.ms), L = iL(), I = {}, U = {}, kid = o => (o.ax && I[o.ax]) || (o.ref && U[o.ref]) || (o.r1 && U[o.r1] && U[o.r2]), N = INK.ms.map(o => { const n = JSON.parse(JSON.stringify(o)); if (o.id) n.id = I[o.id] = iId(); if (o.uid) n.uid = U[o.uid] = iId(); return n; }), K = []; L.forEach(o => { if (!S.has(o) && kid(o)) { const n = JSON.parse(JSON.stringify(o)); if (o.uid) n.uid = U[o.uid] = iId(); K.push(n); } }); [...N, ...K].forEach(n => { if (n.ax && I[n.ax]) n.ax = I[n.ax]; ['ref', 'r1', 'r2'].forEach(k => { if (n[k] && U[n[k]]) n[k] = U[n[k]]; }); { const fix = f => (U[f.r] ? { ...f, r: U[f.r] } : null); if (n.b) { Object.keys(n.b).forEach(i => { const f = fix(n.b[i]); if (f) n.b[i] = f; else delete n.b[i]; }); } if (n.fx) { const a = n.fx.a.map(fix); if (a.every(Boolean)) n.fx.a = a; else delete n.fx; } if (n.er) { const f = fix(n.er); if (f) n.er = f; else delete n.er; } if (n.k === 'mz') { const a = n.a.map(fix); if (a.every(Boolean)) n.a = a; } delete n.tr; } if (n.cs) n.cs.forEach(c => { if (U[c.ref]) c.ref = U[c.ref]; }); L.push(n); }); INK.ms = N; iMoveAll(N, 170, 170); N.forEach(n => delete n.ah); iDone(); tPanel(); }
function msScale(f, a, O) { INK.ms.forEach((o, i) => { o.p = O[i].map((v, j) => Math.round(a[j % 2] + (v - a[j % 2]) * f)); }); iStale(); }

/* ---------- 局部擦、雷射筆 ---------- */
function iErase2(x, y, k) { // 只擦手寫與螢光筆碰到的地方
  const R = ISET.ersw, L = iL(); let ch = false; const N = [];
  L.forEach(o => { if ((o.k !== 'p' && o.k !== 'h') || iDist(o, x, y) > R) { N.push(o); return; } const p = o.p, q = [p[0], p[1]]; for (let i = 2; i < p.length; i += 2) { const n = Math.ceil(iHyp(p[i - 2], p[i - 1], p[i], p[i + 1]) / 14); for (let j = 1; j <= n; j++) q.push(Math.round(p[i - 2] + (p[i] - p[i - 2]) * j / n), Math.round(p[i - 1] + (p[i + 1] - p[i - 1]) * j / n)); } const S = [[]]; for (let i = 0; i < q.length; i += 2) { if (iHyp(q[i], q[i + 1], x, y) < R + (o.k === 'h' ? 30 : 0)) { if (S[S.length - 1].length) S.push([]); } else S[S.length - 1].push(q[i], q[i + 1]); } if (S.length === 1 && S[0].length === q.length) { N.push(o); return; } ch = true; S.filter(s => s.length >= 4).forEach(s => N.push({ ...o, uid: undefined, p: s })); });
  if (ch) { if (!k.er) { iPush(); k.er = 1; } INK.d[tKey()] = N; iStale(); inkDirty(); inkPaint(); }
}
function lasPaint(g) { const N = Date.now(); INK.las = (INK.las || []).filter(s => N - s.t < 1600); INK.las.forEach(s => { const a = Math.min(1, (1600 - N + s.t) / 600), p = s.p; [[46, 0.22], [20, 0.95]].forEach(([w, q]) => { g.strokeStyle = `rgba(255, 32, 32, ${a * q})`; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); if (p.length < 4) g.lineTo(p[0] + 1, p[1]); g.stroke(); }); }); if (INK.las.length && !INK.lasR) { const me = INK; INK.lasR = requestAnimationFrame(() => { me.lasR = 0; if (INK === me) inkPaint(true); }); } }

/* ---------- 選項列：滑桿 ---------- */
const RG = { sw: [3, 60, 3, 1], hsw: [15, 300, 15, 0.4], ersw: [15, 300, 15, 0] };
function ipRng(k, v) { const [a, b, s, q] = RG[k]; return `<span class="ipg irg"><em>${k === 'ersw' ? '大小' : '粗細'}</em><input type="range" data-rg="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="粗細"><span class="wl"><i style="height:calc(var(--u) * ${(v / 100).toFixed(2)})${k === 'ersw' ? `;width:calc(var(--u) * ${(v / 50).toFixed(2)});height:calc(var(--u) * ${(v / 50).toFixed(2)});background:#c3cdd8;border-radius:50%` : k === 'hsw' ? `;background:rgba(${IHC[ISET.hc]}, 0.6)` : ''}"></i></span><b>${Math.round(v / s)}</b></span>`; }
app.addEventListener('input', e => { const r = e.target.closest('[data-rg]'); if (!r || !T) return; if (r.dataset.rg.startsWith('cf:')) { cfSlide(r, r.dataset.rg.slice(3), Number(r.value)); return; } const k = r.dataset.rg, v = Number(r.value), w = r.parentNode.querySelector('i'); r.parentNode.querySelector('b').textContent = Math.round(v / RG[k][2]); if (k === 'ersw') { w.style.width = w.style.height = `calc(var(--u) * ${v / 50})`; } else w.style.height = `calc(var(--u) * ${v / 100})`; const o = T.pan === 'sel' && INK.sel; if (o) { if (!INK.rg) { iPush(); INK.rg = 1; } o.sw = v; iStale(); inkDirty(); inkPaint(); } else { ISET[k] = v; isetSave(); if (INK.pend) { INK.pend.sw = v; inkPaint(); } } });
app.addEventListener('change', e => { if (INK && e.target.closest('[data-rg]')) { INK.rg = 0; if (INK.sel && INK.sel.k === 'fn') tPanel(); else tFoot(); } });
const ipHc = c => `<span class="ipg">${IHC.map((h, i) => ipB('hc', i, `<i style="background:rgb(${h})"></i>`, c === i, ` class="tdot" aria-label="${IHN[i]}"`)).join('')}</span>`;

/* ---------- 白板頁 ---------- */
const bdBase = () => 'b';
const bdMax = () => { const b = bdBase(); return Math.max(T.bp, ...Object.keys(INK.d).filter(k => k.startsWith(b) && INK.d[k].length).map(k => Number(k.slice(b.length)) || 1)); };
function bdBar() { // 開白板時，上方的步驟列換成白板頁控制
  $('tv').querySelector('.tvw').classList.toggle('gr', !!ISET.bg); if (!T.board) return; const e = $('tv').querySelector('.tvg'), m = bdMax(), b = (v, n, x = '') => `<button type="button" class="pj-btn" data-t="bd" data-k="${v}"${x}>${n}</button>`; if (!e) return; e.classList.add('tvbk');
  e.innerHTML = `${b('p', '‹', ' aria-label="上一頁白板"')}<span>白板 ${T.bp}／${m}</span>${b('n', '›', ' aria-label="下一頁白板"')}${b('add', '＋ 加一頁')}<s></s>${b('w', '空白', ` aria-pressed="${!ISET.bg}"`)}${b('g', '方格', ` aria-pressed="${!!ISET.bg}"`)}`;
}
function bdAct(k) { if (k === 'w' || k === 'g') { ISET.bg = k === 'g' ? 1 : 0; isetSave(); bdBar(); return; } const m = bdMax(), to = k === 'p' ? T.bp - 1 : k === 'n' ? T.bp + 1 : (INK.d[bdBase() + (m > 1 ? m : '')] || []).length ? m + 1 : m; if (to < 1 || (k === 'n' && to > m)) { toast(to < 1 ? '已經是第一頁白板' : '後面沒有了，可以按「加一頁」'); return; } if (k === 'add' && to === T.bp) { toast('這一頁還是空的'); return; } tClr(); T.bp = to; iStale(); tPanel(); inkPaint(); }

if (!ISN[ISET.sh]) ISET.sh = 'seg'; ISET.tb = Math.max(0, ITAB.findIndex(t => t[1].includes(ISET.sh)));

/* ===== 連動作圖、測量、函數特殊點與播放（link.js） =====
   o.b = {控制點編號: 參照}：這個點黏在別的點上；o.fx = {t 作圖種類, a 參照…}：整個物件由別的物件算出來。
   參照 {r: uid, v: 第幾個點 | g: 第幾個頂點 | e: 第幾邊或 'x'、'y' | q: 立體第幾條稜}。每次變更由 iSync 重算 p。 */
Object.assign(ISN, { segL: '定長線段', pon: '線上的點', int: '交點', ctan: '公切線', c3: '過三點的圓', arc: '圓弧', cirR: '定半徑圓', mL: '量長度', mA: '量角度', mS: '量面積', mK: '量斜率' });
ITAB.length = 0; ITAB.push(['線與點', ['seg', 'line', 'ray', 'vec', 'segL', 0, 'pt', 'pon', 'int']], ['作圖', ['mid', 'pbis', 'perp', 'para', 'abis', 0, 'tang', 'ctan', 0, 'c3', 'arc', 'cirR']], ['變換與測量', ['tr', 'ro', 'mi', 'sc', 0, 'va', 'vs', 'vp', 0, 'mL', 'mA', 'mS', 'mK']], ['平面圖形', ['tri', 'poly', 'reg', 'rect', 'par4', 'rhom', 'trap', 0, 'circ', 'ell', 'sect']],
  ['坐標與函數', ['ax', 'grid', 'nl', 'fn', 'tan', 'area', 'ineq', 0, 'uc', 0, 'pbl', 'cel', 'hyp']], ['空間與立體', ['sp', 'pln', 'pl2', 0, 'tet', 'cube', 'oct', 0, 'cub', 'ppd', 'pr3', 'pr6', 0, 'py3', 'pyr', 'py6', 'fr4', 0, 'cyl', 'cone', 'dco', 'fco', 'sph', 'hem']], ['統計機率', ['venn', 'tree', 'norm']]);
if (!ISN[ISET.sh]) ISET.sh = 'seg'; ISET.tb = Math.max(0, ITAB.findIndex(t => t[1].includes(ISET.sh)));
Object.assign(STEP, { segL: ['點起點，再用數字調長度'], cirR: ['點圓心，再用數字調半徑'], pon: ['點在線、圓或函數圖形上；這個點只能沿著它滑動'], int: ['點兩個圖形相交的地方；或先點第一個圖形', '再點第二個圖形'], ctan: ['先點第一個圓', '再點第二個圓'], c3: ['點第 1 個點', '點第 2 個點', '點第 3 個點'], arc: ['點圓弧的起點', '點弧上的一點', '點圓弧的終點'], mL: ['點線段或圓'], mA: ['點在夾角裡面'], mS: ['點封閉圖形的裡面'], mK: ['點一條線'] });
const PTK = { seg: 1, line: 1, ray: 1, vec: 1, poly: 1, circ: 1, arc: 1, pt: 1 }, POLYK = { poly: 1, rect: 1, reg: 1, par4: 1, rhom: 1, trap: 1 }, rd2 = v => Math.round(v * 100) / 100;

/* ---------- 參照 -> 目前的位置 ---------- */
const iVx = o => { const p = IGEO(o, iL()).l[0].p, V = []; for (let i = 0; i < p.length - 2; i += 2) V.push([p[i], p[i + 1]]); return V; };
function rPt(f) { const o = iRef(iL(), f.r); if (!o || o.hid) return null; if (f.g !== undefined) return iVx(o)[f.g] || null; return o.p.slice(2 * f.v, 2 * f.v + 2); }
function rEd(f) {
  const L = iL(), o = iRef(L, f.r); if (!o || o.hid) return null; if (o.k === 'ax') return iLnOf({ ref: f.r, e: f.e }, L); if (LINES[o.k]) return o.p; if (f.q !== undefined) { const G = IGEO(o, L); return (G.ed && G.ed[f.q]) || null; }
  const V = iVx(o); return V[f.e] ? [...V[f.e], ...V[(f.e + 1) % V.length]] : null;
}
function iArcOf(p) { const [a, b, c, d, e, f] = p, D = 2 * (a * (d - f) + c * (f - b) + e * (b - d)); if (Math.abs(D) < 1) return null; const q = (x, y) => x * x + y * y, cx = (q(a, b) * (d - f) + q(c, d) * (f - b) + q(e, f) * (b - d)) / D, cy = (q(a, b) * (e - c) + q(c, d) * (a - e) + q(e, f) * (c - a)) / D, T = (x, y) => Math.atan2(y - cy, x - cx), t0 = T(a, b), m = t => ((t - t0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), g = m(T(e, f)); return { c: [cx, cy, iHyp(cx, cy, a, b)], t0, g: m(T(c, d)) <= g ? g : g - 2 * Math.PI }; }
function rCv(f) { // 參照的曲線：直線、圓、圓弧或函數
  const L = iL(), o = iRef(L, f.r); if (!o || o.hid) return null; if (f.e !== undefined || f.q !== undefined || LINES[o.k]) { const p = rEd(f); return p && { ln: p, ty: o.k === 'ax' ? 'line' : LINES[o.k] && o.k !== 'vec' ? o.k : 'seg' }; }
  if (o.k === 'circ' || o.k === 'uc') return { ci: [o.p[0], o.p[1], iHyp(...o.p.slice(0, 4))] }; if (o.k === 'arc') { const a = iArcOf(o.p); return a && { ci: a.c, arc: a }; }
  if (o.k === 'fn') { const X = L.find(q => q.k === 'ax' && q.id === o.ax); if (!X) return null; const A = iAx(X); return o.f === 'k' ? (X.pi ? null : { ci: [A.ox + o.v.h * A.kx, A.oy - o.v.k * A.u, o.v.r * A.u] }) : { fn: ifnF(o), A }; } return null;
}
const tOn = (l, x, y) => { const dx = l[2] - l[0], dy = l[3] - l[1]; return ((x - l[0]) * dx + (y - l[1]) * dy) / (dx * dx + dy * dy || 1); }, tIn = (ty, t) => (ty === 'seg' ? t > -0.002 && t < 1.002 : ty === 'ray' ? t > -0.002 : true);
const aIn = (C, x, y) => { if (!C.arc) return true; const s = Math.sign(C.arc.g), m = (((Math.atan2(y - C.ci[1], x - C.ci[0]) - C.arc.t0) * s) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); return m <= Math.abs(C.arc.g) + 0.003 || m > 2 * Math.PI - 0.003; };
function iMeet(A, B) { // 兩曲線的交點；沒有的位置放 null，編號才固定
  if (B.fn && !A.fn) return iMeet(B, A);
  if (A.fn) {
    const X = A.A, P = x => [X.ox + x * X.kx, X.oy - A.fn(x) * X.u], lo = (X.x0 - X.ox) / X.kx, hi = (X.x1 - X.ox) / X.kx; let g;
    if (B.fn) g = x => A.fn(x) - B.fn(x); else if (B.ci) g = x => { const [a, b] = P(x); return Math.hypot(a - B.ci[0], b - B.ci[1]) - B.ci[2]; }; else g = x => { const [a, b] = P(x), l = B.ln; return ((l[2] - l[0]) * (b - l[1]) - (l[3] - l[1]) * (a - l[0])) / iHyp(...l); };
    return iRoots(g, lo, hi).map(P).filter(p => p[1] >= X.y0 && p[1] <= X.y1 && (!B.ln || tIn(B.ty, tOn(B.ln, ...p))) && (!B.ci || aIn(B, ...p)));
  }
  if (A.ln && B.ln) { const q = iInf(A.ln, B.ln); return [q && tIn(A.ty, tOn(A.ln, ...q)) && tIn(B.ty, tOn(B.ln, ...q)) ? q : null]; }
  if (B.ln) return iMeet(B, A);
  if (A.ln) { const l = A.ln, [cx, cy, r] = B.ci, t = tOn(l, cx, cy), n = iHyp(...l) || 1, h = iHyp(l[0] + t * (l[2] - l[0]), l[1] + t * (l[3] - l[1]), cx, cy); if (h > r + 0.5) return [null, null]; const k = Math.sqrt(Math.max(0, r * r - h * h)) / n; return [t - k, t + k].map(u => { const q = [l[0] + u * (l[2] - l[0]), l[1] + u * (l[3] - l[1])]; return tIn(A.ty, u) && aIn(B, ...q) ? q : null; }); }
  const [a, b, r] = A.ci, [c, d, s] = B.ci, D = iHyp(a, b, c, d); if (D < 1 || D > r + s + 0.5 || D < Math.abs(r - s) - 0.5) return [null, null]; const m = (D * D + r * r - s * s) / 2 / D, h = Math.sqrt(Math.max(0, r * r - m * m)), ux = (c - a) / D, uy = (d - b) / D; return [1, -1].map(e => { const q = [a + m * ux - e * h * uy, b + m * uy + e * h * ux]; return aIn(A, ...q) && aIn(B, ...q) ? q : null; });
}
function iRoots(g, lo, hi, N = 900) { // 變號的地方二分逼近；碰到但不變號的也找
  const R = [], h = (hi - lo) / N, put = x => { if (!R.some(q => Math.abs(q - x) < h * 0.6)) R.push(x); }; let a = lo - h * 0.37, u = g(a), pu = NaN;
  for (let i = 0; i <= N + 1; i++) {
    const b = a + h, v = g(b); if (u === 0) put(a);
    else if (isFinite(u) && isFinite(v) && u * v < 0) { let p = a, q = b, s = u; for (let k = 0; k < 60; k++) { const m = (p + q) / 2, w = g(m); if (s * w <= 0) q = m; else { p = m; s = w; } } const m = (p + q) / 2; if (Math.abs(g(m)) < 1e-4 * (1 + Math.abs(u) + Math.abs(v))) put(m); }
    else if (isFinite(pu) && isFinite(v) && Math.abs(u) < Math.abs(pu) && Math.abs(u) <= Math.abs(v) && u * v > 0) { let p = a - h, q = b; for (let k = 0; k < 70; k++) { const m1 = p + (q - p) / 3, m2 = q - (q - p) / 3; if (Math.abs(g(m1)) < Math.abs(g(m2))) q = m2; else p = m1; } const m = (p + q) / 2; if (Math.abs(g(m)) < 1e-7 * (1 + Math.abs(pu))) put(Math.abs(m - Math.round(m * 2) / 2) < 1e-4 ? Math.round(m * 2) / 2 : m); }
    pu = u; a = b; u = v;
  } return R.sort((p, q) => p - q);
}

/* ---------- 重算 ---------- */
const uDir = e => { const n = iHyp(...e) || 1; return [(e[2] - e[0]) / n, (e[3] - e[1]) / n]; };
function mUnit(x, y) { const o = iAxAt(x, y); if (o) { const A = iAx(o); return { kx: A.kx, ky: A.u, A, pi: o.pi }; } const g = iL().find(q => q.k === 'grid' && x > Math.min(q.p[0], q.p[2]) - 40 && x < Math.max(q.p[0], q.p[2]) + 40 && y > Math.min(q.p[1], q.p[3]) - 40 && y < Math.max(q.p[1], q.p[3]) + 40); const u = g ? IU[g.u] : 160; return { kx: u, ky: u }; } // 沒有坐標軸時以方格一格為 1
const FX = {
  mid: (o, [e]) => { const p = rEd(e); return p && [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2]; },
  on: (o, [c]) => { const C = rCv(c); if (!C) return null; let s = o.fx.s; if (C.ln) { s = C.ty === 'seg' ? Math.max(0, Math.min(1, s)) : C.ty === 'ray' ? Math.max(0, s) : s; return [C.ln[0] + s * (C.ln[2] - C.ln[0]), C.ln[1] + s * (C.ln[3] - C.ln[1])]; } if (C.ci) return [C.ci[0] + C.ci[2] * Math.cos(s), C.ci[1] - C.ci[2] * Math.sin(s)]; const y = C.fn(s); return isFinite(y) ? [C.A.ox + s * C.A.kx, C.A.oy - y * C.A.u] : null; },
  int: (o, [a, b]) => { const A = rCv(a), B = rCv(b); if (!A || !B) return null; const R = iMeet(A, B); if (A.fn || B.fn) { if (!R.length) return null; const q = R.sort((p, t) => iHyp(...p, o.p[0], o.p[1]) - iHyp(...t, o.p[0], o.p[1]))[0]; return q; } return R[o.fx.i] || null; },
  pbis: (o, [e]) => { const p = rEd(e); if (!p) return null; const [x, y] = uDir(p), m = [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2]; return [...m, m[0] + 400 * y, m[1] - 400 * x]; },
  perp: (o, [e, q]) => { const p = rEd(e), s = rPt(q); if (!p || !s) return null; const [x, y] = uDir(p); return [...s, s[0] + 400 * y, s[1] - 400 * x]; },
  para: (o, [e, q]) => { const p = rEd(e), s = rPt(q); if (!p || !s) return null; const [x, y] = uDir(p); return [...s, s[0] + 400 * x, s[1] + 400 * y]; },
  ab: (o, [a, b]) => { const r = iAngOf(o.fx); return r && [...r.v, r.v[0] + 500 * Math.cos(r.m), r.v[1] + 500 * Math.sin(r.m)]; },
  tp: (o, [c, q]) => { const C = rCv(c), s = rPt(q); if (!C || !s) return null; const t = Math.atan2(s[1] - C.ci[1], s[0] - C.ci[0]), a = [C.ci[0] + C.ci[2] * Math.cos(t), C.ci[1] + C.ci[2] * Math.sin(t)]; return [...a, a[0] - 400 * Math.sin(t), a[1] + 400 * Math.cos(t)]; },
  to: (o, [c, q]) => { const C = rCv(c), s = rPt(q); if (!C || !s) return null; const [x, y, r] = C.ci, D = iHyp(x, y, ...s); if (D <= r) return null; const t = Math.atan2(s[1] - y, s[0] - x) + o.fx.i * Math.acos(r / D); return [...s, x + r * Math.cos(t), y + r * Math.sin(t)]; },
  ct: (o, [a, b]) => { const A = rCv(a), B = rCv(b); if (!A || !B) return null; const [x, y, r] = A.ci, [z, w, s] = B.ci, D = iHyp(x, y, z, w), e = o.fx.i < 2 ? 1 : -1, k = (r - e * s) / D; if (D < 1 || Math.abs(k) >= 1) return null; const ux = (z - x) / D, uy = (w - y) / D, h = Math.sqrt(1 - k * k) * (o.fx.i % 2 ? -1 : 1), n = [k * ux - h * uy, k * uy + h * ux]; return [x + r * n[0], y + r * n[1], z + e * s * n[0], w + e * s * n[1]]; },
  c3: (o, a) => { const q = a.map(rPt); if (q.some(t => !t)) return null; const c = iArcOf(q.flat()); return c && [c.c[0], c.c[1], ...q[0]]; }
};
function iAngOf(f) { const a = rEd(f.a[0]), b = rEd(f.a[1]); if (!a || !b) return null; const v = iInf(a, b); if (!v) return null; const p = uDir(a).map(t => t * f.s[0]), q = uDir(b).map(t => t * f.s[1]), t = Math.atan2(p[1], p[0]); let g = Math.atan2(q[1], q[0]) - t; while (g <= -Math.PI) g += 2 * Math.PI; while (g > Math.PI) g -= 2 * Math.PI; return { v, t, g, m: t + g / 2 }; }
function iSync() {
  const L = INK && INK.d[tKey()]; if (!L || !L.some(o => o.b || o.fx || o.er || o.ln || o.rd || o.tr)) return;
  for (let n = 0; n < 8; n++) {
    let ch = false;
    L.forEach(o => {
      if (!(o.b || o.fx || o.er || o.ln || o.rd)) return; const old = o.p.join() + (o.hid || 0);
      if (o.b) Object.keys(o.b).forEach(i => { const j = Number(i), v = rPt(o.b[i]); if (!v) { if (!iRef(L, o.b[i].r)) delete o.b[i]; return; } const dx = v[0] - o.p[j], dy = v[1] - o.p[j + 1]; o.p[j] = v[0]; o.p[j + 1] = v[1]; if (!j && (o.k === 'pt' || (CEN[o.k] && !o.b[2]))) { o.p[2] += dx; o.p[3] += dy; } });
      if (o.er) { const e = rEd(o.er); if (e) { const [x, y] = uDir(e), t = tOn(e, (o.p[0] + o.p[2]) / 2, (o.p[1] + o.p[3]) / 2), long = iHyp(...e) > 5200, m = long ? [e[0] + t * (e[2] - e[0]), e[1] + t * (e[3] - e[1])] : [(e[0] + e[2]) / 2, (e[1] + e[3]) / 2], h = long ? 700 : iHyp(...e) / 2; o.p = [m[0] - x * h, m[1] - y * h, m[0] + x * h, m[1] + y * h]; } }
      if (o.fx) { const v = FX[o.fx.t](o, o.fx.a); if (!v || v.some(q => !isFinite(q))) o.hid = 1; else { delete o.hid; if (o.k === 'pt') o.p = [...v, v[0] + o.p[2] - o.p[0], v[1] + o.p[3] - o.p[1]]; else o.p = v; } }
      if (o.ln || o.rd) { const m = mUnit(o.p[0], o.p[1]), a = Math.atan2(o.p[3] - o.p[1], o.p[2] - o.p[0]), R = o.ln || o.rd; o.p[2] = o.p[0] + R * m.kx * Math.cos(a); o.p[3] = o.p[1] + R * (o.rd ? m.kx : m.ky) * Math.sin(a); }
      o.p = o.p.map(rd2); if (o.p.join() + (o.hid || 0) !== old) ch = true;
    }); if (!ch) break;
  }
  L.forEach(o => { if (o.tr && !o.hid) { const n = o.tr.length; if (!n || iHyp(o.tr[n - 2], o.tr[n - 1], o.p[0], o.p[1]) > 7) { o.tr.push(Math.round(o.p[0]), Math.round(o.p[1])); if (o.tr.length > 6000) o.tr.splice(0, 200); } } });
}
iStale = () => { IGC = new WeakMap(); if (T && INK) { iSync(); IGC = new WeakMap(); } };

/* ---------- 找參照 ---------- */
function iEdL(ax = true) { const E = []; iL().forEach(o => { if (o.hid || gone(o)) return; if (LINES[o.k]) E.push({ f: { r: iUid(o) }, p: iGeo(o).l[0].p, o }); else if (POLYK[o.k]) iVx(o).forEach((v, i, V) => E.push({ f: { r: iUid(o), e: i }, p: [...v, ...V[(i + 1) % V.length]], o })); else if (PH3[o.k]) (iGeo(o).ed || []).forEach((p, i) => E.push({ f: { r: iUid(o), q: i }, p, o })); else if (o.k === 'ax' && ax) ['x', 'y'].forEach(e => { const A = iAx(o); E.push({ f: { r: iUid(o), e }, p: e === 'x' ? [A.x0, A.oy, A.x1, A.oy] : [A.ox, A.y0, A.ox, A.y1], o }); }); }); return E; }
const iEdR = (x, y, ax, R = 110) => iEdL(ax).map(e => ({ ...e, d: iSegD(x, y, ...e.p) + (e.o.k === 'ax' ? 25 : 0) })).filter(e => e.d < R).sort((a, b) => a.d - b.d)[0];
function iCvR(x, y, R = 110) { const C = iEdL().map(e => ({ ...e, d: iSegD(x, y, ...e.p) + (e.o.k === 'ax' ? 25 : 0) })); iL().forEach(o => { if (!o.hid && (/^(circ|uc|arc)$/.test(o.k) || (o.k === 'fn' && rCv({ r: iUid(o) })))) { const c = rCv({ r: iUid(o) }); C.push({ f: { r: o.uid }, o, d: c && c.ci && !c.arc ? Math.abs(iHyp(x, y, c.ci[0], c.ci[1]) - c.ci[2]) : iDist(o, x, y) }); } }); return C.filter(e => e.d < R).sort((a, b) => a.d - b.d); }
function iCarr(x, y, ex, R = 5) { // 這個位置上可以黏的點；優先用標出來的點
  let b = null, m = R; const t = (o, f, a, c) => { const d = iHyp(a, c, x, y); if (d < m || (d <= R && b && o.k === 'pt' && !b.pt)) { m = d; b = { f: { r: iUid(o), ...f }, pt: o.k === 'pt', o }; } };
  iL().forEach(o => { if (o === ex || o.hid) return; if (o.k === 'pt') t(o, { v: 0 }, o.p[0], o.p[1]); else if (PTK[o.k] && !(o.k === 'circ' && 0)) { for (let i = 0; i < (o.k === 'circ' ? 2 : o.p.length); i += 2) if (!(o.fx && !/^(ab|to|ct|c3)$/.test(o.fx.t))) t(o, { v: i / 2 }, o.p[i], o.p[i + 1]); } else if (CEN[o.k]) t(o, { v: 0 }, o.p[0], o.p[1]); if (POLYK[o.k] && o.k !== 'poly') iVx(o).forEach((v, i) => t(o, { g: i }, ...v)); }); return b;
}
function iBind(o) { // 畫的時候端點吸到現有的點，就黏在一起
  const I = LINES[o.k] || o.k === 'circ' ? [0, 2] : o.k === 'poly' || o.k === 'arc' ? o.p.map((_, i) => i).filter(i => i % 2 === 0) : o.k === 'pt' || CEN[o.k] ? [0] : []; if (o.fx) return o;
  I.forEach(i => { if ((o.ln || o.rd) && i) return; const c = iCarr(o.p[i], o.p[i + 1], o); if (c) (o.b = o.b || {})[i] = c.f; });
  if (o.k === 'pt' && !o.b) { const f = iCross2(o.p[0], o.p[1]); if (f) o.fx = f; } return o;
}
function iCross2(x, y, R = 6) { const C = iCvR(x, y, R + 30).filter(c => c.d < R + (c.o.k === 'ax' ? 25 : 0)); for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const M = iMeet(rCv(C[i].f), rCv(C[j].f)), k = M.findIndex(q => q && iHyp(...q, x, y) < R + 3); if (k >= 0) return { t: 'int', a: [C[i].f, C[j].f], i: k }; } return null; }
function iPtOf(s, N) { // 取得點的參照；沒有現成的點就新增一個可以拖的點
  const c = iCarr(...s, null, 14); if (c) return c.f; const o = { k: 'pt', t: '', c: ISET.c, w: 1, p: [...s, s[0] + 75, s[1] - 75], uid: iId() }, f = iCross2(...s, 14); if (f) o.fx = f; else { const C = iCvR(...s, 45)[0]; if (C) o.fx = { t: 'on', a: [C.f], s: iProjS(rCv(C.f), ...s) }; } N.push(o); return { r: o.uid, v: 0 };
}
function iProjS(C, x, y) { if (C.ln) return tOn(C.ln, x, y); if (C.ci) { if (C.arc) { const s = Math.sign(C.arc.g), m = (((Math.atan2(y - C.ci[1], x - C.ci[0]) - C.arc.t0) * s) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), g = Math.abs(C.arc.g), k = m <= g ? m : m - g < 2 * Math.PI - m ? g : 0; return -(C.arc.t0 + s * k); } return Math.atan2(C.ci[1] - y, x - C.ci[0]); } let v = Math.max((C.A.x0 - C.A.ox) / C.A.kx, Math.min((C.A.x1 - C.A.ox) / C.A.kx, (x - C.A.ox) / C.A.kx)); const h = C.A.tk / C.A.kx / 2, t = Math.round(v / h) * h; if (Math.abs(t - v) * C.A.kx < 24) v = t; return v; }
function iAngR(x, y) { // 夾角：兩邊的參照與方向
  const E = iEdL(); let b = null; for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    const v = iCross(E[i].p, E[j].p); if (!v) continue; const D = iHyp(...v, x, y); if (D > 460 || D < 12 || (b && D > b.D + 40)) continue; const a = Math.atan2(y - v[1], x - v[0]), ds = [];
    [E[i], E[j]].forEach((e, k) => { const u = uDir(e.p); [1, -1].forEach(s => { const q = s > 0 ? e.p.slice(2, 4) : e.p.slice(0, 2); if (iHyp(...q, ...v) > 60) { const t = Math.atan2(u[1] * s, u[0] * s); ds.push([((t - a) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), k, s]); } }); }); if (ds.length < 2) continue;
    ds.sort((p, q) => p[0] - q[0]); const hi = ds[0], lo = ds[ds.length - 1], g = hi[0] + 2 * Math.PI - lo[0]; if (hi[1] === lo[1] || g >= Math.PI - 0.01) continue; if (b && (D > b.D + 2 || g > b.g)) continue; b = { D, g, a: [[E[i], E[j]][lo[1]].f, [E[i], E[j]][hi[1]].f], s: [lo[2], hi[2]] };
  } return b;
}

/* ---------- 移動：黏住的點改去移動原來的點 ---------- */
function iRootOf(o, i) { const L = iL(); for (let n = 0; n < 9; n++) { const f = o.b && o.b[i]; if (!f) break; const t = iRef(L, f.r); if (!t) break; if (f.g !== undefined) return { o: t, all: 1 }; o = t; i = 2 * f.v; } return { o, i }; }
function iPutPt(o, h, s) {
  const r = iRootOf(o, h), t = r.o; if (r.all) return; if (t.fx) { if (t.fx.t === 'on') t.fx.s = iProjS(rCv(t.fx.a[0]), ...s); else iNoMv(); return; }
  const dx = s[0] - t.p[r.i], dy = s[1] - t.p[r.i + 1]; t.p[r.i] = s[0]; t.p[r.i + 1] = s[1]; if (!r.i && (t.k === 'pt' || (CEN[t.k] && !(t.b && t.b[2])))) { t.p[2] += dx; t.p[3] += dy; }
}
const iNoMv = () => { if (INK.cur && !INK.cur.no) { INK.cur.no = 1; toast('這是作圖的結果，請拖原來的點或線'); } };
function iMoveAll(M, dx, dy) {
  const S = new Map(), W = new Set(); let bl = false; const add = (o, i) => { const r = iRootOf(o, i); if (r.all) { W.add(r.o); return; } if (r.o.fx) { if (r.o.fx.t === 'on') S.set(iUid(r.o) + ':on', r); else bl = true; return; } if (r.o.k !== 'pt' && !PTK[r.o.k] && !CEN[r.o.k]) { W.add(r.o); return; } S.set(iUid(r.o) + ':' + r.i, r); };
  M.forEach(o => { if (o.k === 'mz') { o.p[0] += dx; o.p[1] += dy; return; } if (o.fx) { if (o.fx.t === 'on') add(o, 0); else { bl = true; o.fx.a.forEach(f => { const t = iRef(iL(), f.r); if (t && t.k === 'pt' && M.length > 1) add(t, 0); }); } return; } if (o.k === 'pt' || (CEN[o.k] && !(o.b && o.b[2]) && o.k !== 'circ')) add(o, 0); else if (PTK[o.k]) for (let i = 0; i < o.p.length; i += 2) { if (o.k === 'circ' && i && !(o.b && o.b[2])) continue; add(o, i); } else W.add(o); });
  W.forEach(o => iMove(o, dx, dy)); S.forEach(({ o, i }, k) => { if (k.endsWith(':on')) { o.fx.s = iProjS(rCv(o.fx.a[0]), o.p[0] + dx, o.p[1] + dy); return; } o.p[i] += dx; o.p[i + 1] += dy; if (!i && (o.k === 'pt' || (CEN[o.k] && !(o.b && o.b[2])))) { o.p[2] += dx; o.p[3] += dy; } }); if (bl && !S.size && !W.size) iNoMv();
}

/* ---------- 逐步作圖（連動版） ---------- */
function iStepL(k, drag) {
  const sh = ISET.sh, [x, y] = k.q, s = k.s, S = INK.step, b = iBase(), N = [], no = t => { toast(t); inkPaint(); return true; }, next = q => { INK.step = q; if (q.new && q.new.length) { iPush(); iL().push(...q.new); iDone(); } inkPaint(); tFoot(); return true; }, done = (o, tune) => { INK.step = null; iPush(); iL().push(...N, ...[].concat(o)); iDone(); if (tune) iTune([].concat(o)[0]); return true; }, P0 = [0, 0, 75, -75], pt = (fx, p) => ({ ...b, d: 0, k: 'pt', t: ISET.lt ? '' : iLetter(), p: p || P0, fx }), edge = ax => { const e = iEdR(x, y, ax); if (!e) no('離線太遠，請點在線上'); return e; };
  if (sh === 'mid' || sh === 'pbis') { const e = edge(false); if (!e) return true; if (e.o.k === 'line' || e.o.k === 'ray') return no('這是直線或射線，沒有中點；請點線段'); if (sh === 'pbis') return done({ ...b, k: 'line', p: [], fx: { t: 'pbis', a: [e.f] } }); const o = pt({ t: 'mid', a: [e.f] }), m = [(e.p[0] + e.p[2]) / 2, (e.p[1] + e.p[3]) / 2]; o.p = [...m, ...iLabAt(...m)]; return done(o); }
  if (sh === 'perp' || sh === 'para') { if (!S) { const e = edge(true); return e ? next({ e: e.p, f: e.f }) : true; } const q = iPtOf(s, N); return done({ ...b, k: 'line', p: [], fx: { t: sh, a: [S.f, q] } }); }
  if (sh === 'abis') { const A = iAngR(x, y); return A ? done({ ...b, k: 'ray', p: [], fx: { t: 'ab', a: A.a, s: A.s } }) : no('請點在兩條線的夾角裡面'); }
  if (sh === 'tang') {
    const C = !S && iCvR(x, y, 130).find(c => (c.o.k === 'circ' || c.o.k === 'uc' || (c.o.k === 'fn' && c.o.f === 'k'))); if (!S) return C ? next({ o: C.o, f: C.f }) : no('請點在圓上'); const c = rCv(S.f).ci, D = iHyp(c[0], c[1], ...s); if (D < c[2] - 75) return no('點在圓內，沒有切線');
    if (Math.abs(D - c[2]) <= 75) { const e = iCarr(...s, null, 14); let q = e && e.f; if (!q) { const o = { k: 'pt', t: '', c: ISET.c, w: 1, p: [...s, s[0] + 75, s[1] - 75], uid: iId(), fx: { t: 'on', a: [S.f], s: Math.atan2(c[1] - s[1], s[0] - c[0]) } }; N.push(o); q = { r: o.uid, v: 0 }; } return done({ ...b, k: 'line', p: [], fx: { t: 'tp', a: [S.f, q] } }); }
    const q = iPtOf(s, N); return done([1, -1].map(i => ({ ...b, k: 'ray', p: [], fx: { t: 'to', a: [S.f, q], i } })));
  }
  if (sh === 'ctan') { const C = iCvR(x, y, 130).find(c => (c.o.k === 'circ' || c.o.k === 'uc') && !(S && c.f.r === S.f.r)); if (!C) return no('請點在圓上'); if (!S) return next({ o: C.o, f: C.f }); const R = [0, 1, 2, 3].map(i => ({ ...b, k: 'seg', c: i < 2 ? b.c : (b.c + 1) % 5, p: [], fx: { t: 'ct', a: [S.f, C.f], i } })); if (!R.some(o => FX.ct(o, o.fx.a))) return no('一個圓在另一個裡面，沒有公切線'); return done(R); }
  if (sh === 'c3' || sh === 'arc') { const q = iPtOf(s, N), a = [...(S ? S.a : []), q]; if (S && S.a.some(f => JSON.stringify(f) === JSON.stringify(q))) return no('請點不同的點'); if (a.length < 3) return next({ a, new: N, o: null }); return done(sh === 'c3' ? { ...b, k: 'circ', p: [0, 0, 1, 1], fx: { t: 'c3', a } } : { ...b, k: 'arc', p: a.flatMap(f => rPt(f) || (N.find(o => o.uid === f.r) || { p: s }).p.slice(0, 2)), b: { 0: a[0], 2: a[1], 4: a[2] } }); }
  if (sh === 'segL' || sh === 'cirR') { const q = iPtOf(s, N), v = sh === 'segL' ? { k: 'seg', ln: 3 } : { k: 'circ', rd: 2 }; return done({ ...b, ...v, p: [...s, s[0] + 300, s[1]], b: { 0: q } }, 1); }
  if (sh === 'pon') { const C = iCvR(x, y, 130)[0]; if (!C) return no('請點在線、圓或函數圖形上'); return done({ ...pt({ t: 'on', a: [C.f], s: iProjS(rCv(C.f), x, y) }, [x, y, x + 75, y - 75]) }); }
  if (sh === 'int') {
    const C = iCvR(x, y, 110), mk = (f, g, near) => { const A = rCv(f), B = rCv(g), M = iMeet(A, B).map((q, i) => [q, i]).filter(q => q[0]); let R = M; if (near) R = M.filter(q => iHyp(...q[0], x, y) < 130).sort((p, q) => iHyp(...p[0], x, y) - iHyp(...q[0], x, y)).slice(0, 1); const O = []; R.slice(0, 8).forEach(([q, i]) => { const U = new Set([...iL(), ...O].filter(o => o.k === 'pt').map(o => o.t)); O.push({ ...pt({ t: 'int', a: [f, g], i }, [...q, q[0] + 80, q[1] - 70]), t: ISET.lt ? '' : [...'ABCDEFGHIJKLMNPQRSTUVWXYZ'].find(c => !U.has(c)) || 'A' }); }); return O; };
    if (!S) { for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) if (C[i].d < 75 && C[j].d < 75) { const R = mk(C[i].f, C[j].f, 1); if (R.length) return done(R); } return C.length ? next(C[0].o.k === 'ax' || C[0].f.e !== undefined ? { e: C[0].p, f: C[0].f } : { o: C[0].o, f: C[0].f }) : no('請點在線、圓或函數圖形上'); }
    const D = C.find(c => JSON.stringify(c.f) !== JSON.stringify(S.f)); if (!D) return no('請點另一個圖形'); const R = mk(S.f, D.f); if (!R.length) { INK.step = null; tFoot(); return no('這兩個圖形沒有交點'); } return done(R);
  }
  if (sh === 'mL' || sh === 'mK') { const e = iEdR(x, y, false), c = sh === 'mL' && iCvR(x, y, 110).find(t => t.o.k === 'circ' || t.o.k === 'uc' || t.o.k === 'arc'); if (c && (!e || c.d < e.d)) return done({ k: 'mz', t: c.o.k === 'arc' ? 'a' : 'r', a: [c.f], c: b.c, w: 1, p: [0, 0] }); if (!e) return no('請點在線上'); if (sh === 'mL' && (e.o.k === 'line' || e.o.k === 'ray')) return no('直線和射線沒有長度，請點線段'); return done({ k: 'mz', t: sh === 'mL' ? 'l' : 'k', a: [e.f], c: b.c, w: 1, p: [0, 0] }); }
  if (sh === 'mA') { const A = iAngR(x, y); return A ? done({ k: 'mz', t: 'g', a: A.a, s: A.s, c: b.c, w: 1, p: [0, 0] }) : no('請點在兩條線的夾角裡面'); }
  if (sh === 'mS') { let B = null, m = Infinity; iL().forEach(o => { if (!(FILLK[o.k] || o.k === 'sect' || o.k === 'uc') || o.hid || gone(o)) return; const p = iGeo(o).l[o.k === 'uc' ? 2 : 0].p; let c = false, a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; a += p[j] * p[i + 1] - p[i] * p[j + 1]; } if (c && Math.abs(a) < m) { m = Math.abs(a); B = o; } }); return B ? done({ k: 'mz', t: 's', a: [{ r: iUid(B) }], c: b.c, w: 1, p: [0, 0] }) : no('請點在封閉圖形的裡面'); }
  return false;
}

/* ---------- 線條：圓弧、測量、函數附加 ---------- */
const nice = (v, pi) => { if (pi) { const q = v / (Math.PI / 12); if (Math.abs(q - Math.round(q)) < 1e-4) return piT(Rt(Math.round(q), 12)); } for (let d = 1; d <= 12; d++) if (Math.abs(v * d - Math.round(v * d)) < 2e-5) return frac(Rt(Math.round(v * d), d), true).replace('-', '−'); return r2(v); };
function iCoT(x, y) { const o = iAxAt(x, y); if (!o) return ''; const A = iAx(o); return `(${nice((x - A.ox) / A.kx, o.pi)}, ${nice((A.oy - y) / A.u)})`; }
function IGEO4(o, L, G) {
  const add = (q, e) => G.l.push(Object.assign({ p: q }, e)), txt = (a, b, s, k = 78, al = 'center', c) => G.t.push([a, b, s, k, al, c]);
  if (o.k === 'pt' && o.tr && o.tr.length > 2) add(o.tr, { w: 12, tl: 1 });
  if (o.k === 'arc') { const a = iArcOf(o.p); if (!a) add(o.p); else add(iArc(a.c[0], a.c[1], a.c[2], a.c[2], a.t0, a.t0 + a.g, 96)); return true; }
  if (o.k === 'mz') {
    let A = null, s = ''; if (o.t === 'g') { const r = iAngOf(o); if (r) { const d = Math.abs(r.g) / DEG, R = 150; if (Math.abs(d - 90) < 0.05) { const u = 85, a = r.t, c = r.t + r.g; add([r.v[0] + u * Math.cos(a), r.v[1] + u * Math.sin(a), r.v[0] + u * (Math.cos(a) + Math.cos(c)), r.v[1] + u * (Math.sin(a) + Math.sin(c)), r.v[0] + u * Math.cos(c), r.v[1] + u * Math.sin(c)], { w: 10 }); } else add(iArc(...r.v, R, R, r.t, r.t + r.g, 40), { w: 10 }); const q = R + 105 + Math.max(0, 70 - 90 * Math.abs(r.g)); A = [r.v[0] + q * Math.cos(r.m), r.v[1] + q * Math.sin(r.m) + 26]; s = r2(Math.round(d * 10) / 10) + '°'; } }
    else if (o.t === 's') { const q = iRef(L, o.a[0].r); if (q && !q.hid) { const g = iGeo(q), p = g.l[q.k === 'uc' ? 2 : 0].p; let a = 0, x = 0, y = 0, n = p.length / 2; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; x += p[i] / n; y += p[i + 1] / n; } a = Math.abs(a) / 2; if (q.k === 'circ' || q.k === 'uc') a = Math.PI * iHyp(...q.p.slice(0, 4)) ** 2; else if (q.k === 'ell') a = Math.PI * Math.abs((q.p[2] - q.p[0]) * (q.p[3] - q.p[1])) / 4; const m = mUnit(x, y); A = [x, y + 28]; s = '面積 ' + r2(a / m.kx / m.ky); } }
    else if (o.t === 'r' || o.t === 'a') { const C = rCv(o.a[0]); if (C) { const m = mUnit(C.ci[0], C.ci[1]); if (o.t === 'r') { A = [C.ci[0] + C.ci[2] / 2, C.ci[1] - 30]; add([C.ci[0], C.ci[1], C.ci[0] + C.ci[2], C.ci[1]], { w: 9, d: 1 }); s = 'r = ' + r2(C.ci[2] / m.kx); } else { const t = C.arc.t0 + C.arc.g / 2; A = [C.ci[0] + (C.ci[2] + 90) * Math.cos(t), C.ci[1] + (C.ci[2] + 90) * Math.sin(t) + 26]; s = '弧長 ' + r2(Math.abs(C.arc.g) * C.ci[2] / m.kx); } } }
    else { const e = rEd(o.a[0]); if (e) { const [u, v] = uDir(e), l = iHyp(...e) > 5200, c = l ? [e[0] + 250 * u, e[1] + 250 * v] : [(e[0] + e[2]) / 2, (e[1] + e[3]) / 2], m = mUnit(...c), sg = u > 0 || (u === 0 && v < 0) ? 1 : -1; const dx = (e[2] - e[0]) / m.kx, dy = -(e[3] - e[1]) / m.ky; s = o.t === 'l' ? r2(Math.hypot(dx, dy)) : Math.abs(dx) < 1e-9 ? '斜率不存在' : '斜率 ' + r2(dy / dx); const k = o.t === 'l' ? 62 : 90 + 60 * Math.abs(v); A = [c[0] + sg * v * k, c[1] - sg * u * k + 26]; } }
    if (A) { o.an = A; G.t.push([A[0] + o.p[0], A[1] + o.p[1], s, 82, 'center']); } return true;
  }
  return false;
}
function iFnX(o, G, L, A, f, X) { // 特殊點、交點、範圍端點、數值表
  const P = x => [A.ox + x * A.kx, A.oy - f(x) * A.u], lo = A.nx0 * A.tk / A.kx, hi = A.nx1 * A.tk / A.kx, vis = p => p[1] >= A.y0 && p[1] <= A.y1, lab = (p, up, c) => { G.q.push([...p, 24, c]); const s = iCoT(...p), w = s.length * 34, x = p[0] + 34; let y = p[1] + (up ? -34 : Math.abs(p[1] - A.oy) < 20 ? 166 : 84); for (let k = 0; k < 6 && LB.some(b => x < b[0] + b[2] && b[0] < x + w && Math.abs(y - b[1]) < 70); k++) y += up ? -72 : 72; LB.push([x, y, w]); G.t.push([x, y, s, 66, 'left', c]); }, LB = [];
  if (o.dm && o.f !== 'k') o.dm.forEach(x => { const p = P(x); if (isFinite(p[1]) && vis(p)) G.q.push([...p, 26]); });
  if (o.sp1 && o.f !== 'k') {
    if (o.f === 'v' && o.v.a) { const x = A.ox + o.v.h * A.kx, y = A.oy - o.v.k * A.u; if (o.v.h && x > A.x0 && x < A.x1) G.l.push({ p: [x, A.y0, x, A.y1], w: 9, d: 1 }); if (o.v.k && y > A.y0 && y < A.y1) G.l.push({ p: [A.x0, y, A.x1, y], w: 9, d: 1 }); }
    const N = 1200, h = (hi - lo) / N, S = [], put = (x, up) => { const p = P(x); if (isFinite(p[1]) && vis(p) && !S.some(q => iHyp(...q[0], ...p) < 12) && S.length < 14) S.push([p, up]); };
    for (let i = 1; i < N; i++) { const x = lo + (i + 0.31) * h, a = f(x - h), b = f(x), c = f(x + h); if (!(isFinite(a) && isFinite(b) && isFinite(c))) continue; const s = b > a && b >= c ? 1 : b < a && b <= c ? -1 : 0; if (!s || Math.abs(b) > 1e4) continue; let p = x - h, q = x + h; for (let k = 0; k < 70; k++) { const m1 = p + (q - p) / 3, m2 = q - (q - p) / 3; if (s * f(m1) > s * f(m2)) q = m2; else p = m1; } let m = (p + q) / 2; [Math.round(m * 12) / 12, Math.round(m / Math.PI * 24) / 24 * Math.PI].forEach(t => { if (Math.abs(t - m) < 1e-4) m = t; }); if (Math.abs(f(m) - b) < 3 * Math.max(Math.abs(b - a), Math.abs(b - c)) + 1e-9) put(m, s > 0); }
    iRoots(f, lo, hi).forEach(x => put(x, false)); if (0 >= lo && 0 <= hi) put(0, true); S.forEach(([p, up]) => lab(p, up));
  }
  if (o.ix) { const me = rCv({ r: iUid(o) }); L.forEach(q => { if (q !== o && q.k === 'fn' && q.ax === o.ax) { const c = rCv({ r: iUid(q) }); if (me && c) iMeet(me, c).filter(Boolean).slice(0, 8).forEach(p => lab(p, true, IC[0])); } }); }
  if (o.tb1 && o.f !== 'k') { const st = A.tk / A.kx, rt = A.x1 + 620 < UW() - 20, under = !rt && A.x0 < 640 && UW() < 4800 && !T.board, x0 = rt ? A.x1 + 90 : under ? Math.max(20, A.x0) : Math.max(20, A.x0 - 620), y0 = under ? A.y1 + 40 : A.y0 + 40, row = 118, n = 9, W = 520, xs = Array.from({ length: n }, (_, i) => (i - 4) * st), mid = x0 + W * 0.42; for (let i = 0; i <= n + 1; i++) G.l.push({ p: [x0, y0 + i * row, x0 + W, y0 + i * row], w: 7 }); [x0, mid, x0 + W].forEach(x => G.l.push({ p: [x, y0, x, y0 + (n + 1) * row], w: 7 })); G.t.push([(x0 + mid) / 2, y0 + 84, 'x', 82, 'center'], [(mid + x0 + W) / 2, y0 + 84, 'y', 82, 'center']); xs.forEach((x, i) => { const y = f(x), Y = y0 + (i + 1) * row + 84; G.t.push([(x0 + mid) / 2, Y, nice(x, X.pi), 74, 'center'], [(mid + x0 + W) / 2, Y, isFinite(y) ? nice(y) : '—', 74, 'center']); if (isFinite(y) && vis(P(x)) && x >= lo - 1e-9 && x <= hi + 1e-9) G.q.push([...P(x), 22]); }); }
}

/* ---------- 播放 ---------- */
const cfR = (o, c) => ((o.f === 's' || o.f === 'o' || o.f === 'n') && c === 'b' ? [0.5, 5] : o.f === 'k' && c === 'r' ? [0.5, 5] : (o.f === 's' || o.f === 'o') && c === 'c' ? [-8, 8] : [-5, 5]);
function iPlay(o, c) { // c：函數係數、'on' 線上的點、'g' 單位圓的角
  if (INK.pl && INK.pl.o === o && INK.pl.c === c) { iPlayOff(); tPanel(); return; } iPlayOff(); iPush(); let lo, hi, wrap = false; if (c === 'on') { const C = rCv(o.fx.a[0]); if (!C) return; if (C.ci) { [lo, hi] = C.arc ? [-C.arc.t0 - C.arc.g, -C.arc.t0].sort((a, b) => a - b) : [o.fx.s, o.fx.s + 2 * Math.PI]; wrap = !C.arc; } else if (C.ln) [lo, hi] = C.ty === 'seg' ? [0, 1] : C.ty === 'ray' ? [0, 1500 / iHyp(...C.ln)] : [-800 / iHyp(...C.ln), 800 / iHyp(...C.ln)]; else [lo, hi] = [C.A.nx0 * C.A.tk / C.A.kx, C.A.nx1 * C.A.tk / C.A.kx]; } else if (c === 'g') { [lo, hi] = [0, 360]; wrap = true; } else [lo, hi] = cfR(o, c);
  const get = () => (c === 'on' ? o.fx.s : c === 'g' ? o.g : o.v[c]), set = v => { if (c === 'on') o.fx.s = v; else if (c === 'g') o.g = Math.round(v); else o.v[c] = Math.round(v * 20) / 20; }, me = INK; let v = Math.max(lo, Math.min(hi, get())), d = 1, t0 = performance.now(); if (c === 'on' && !wrap) v = lo;
  INK.pl = { o, c }; const sp = (hi - lo) / (c === 'on' || c === 'g' ? 6 : 7), step = t => { if (INK !== me || !T || INK.pl === null || INK.pl.o !== o || !iL().includes(o)) { if (INK === me) iPlayOff(); return; } const dt = Math.min(0.06, (t - t0) / 1000); t0 = t; v += d * sp * dt; if (v > hi) { if (wrap) v -= hi - lo; else { v = hi; d = -1; } } if (v < lo) { v = lo; d = 1; } set(v); iStale(); inkPaint(); const e = document.querySelector(`[data-rg="cf:${c}"]`); if (e) { e.value = get(); cfShow(e, o, c); } INK.pl.raf = requestAnimationFrame(step); }; INK.pl.raf = requestAnimationFrame(step); tPanel();
}
function iPlayOff() { if (INK && INK.pl) { cancelAnimationFrame(INK.pl.raf); INK.pl = null; inkDirty(); } }

/* ---------- 選項列 ---------- */
const cfT = (o, c) => (c === 'n' ? IB[o.v.n][1] : c === 'c' && (o.f === 's' || o.f === 'o') ? piT(Rt(Math.round(o.v.c * 20), 80)) : decT(Math.round(o.v[c] * 20) / 20)), playB = (o, c) => { const on = !!(INK.pl && INK.pl.o === o && INK.pl.c === c), t = c === 'on' || c === 'g'; return ipB('pl', c, `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${on ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5l11 7-11 7z'}"/></svg>${t ? (on ? '停' : '播放') : ''}`, on, t ? '' : ` aria-label="${on ? '停' : '播放'} ${c}"`); };
function cfShow(e, o, c) { const w = e.closest('.icf'); if (w) w.querySelector('b').textContent = cfT(o, c); const q = $('tv').querySelector('.ipe'); if (q) q.innerHTML = ifnHtml(ifnEq(o)); }
function cfSlide(e, c, v) { const o = INK.sel; if (!o || o.k !== 'fn') return; if (INK.pl) iPlayOff(); if (!INK.rg) { iPush(); INK.rg = 1; } const s = Math.round(v * 2) / 2; o.v[c] = Math.abs(s - v) < 0.12 && !(c === 'c' && (o.f === 's' || o.f === 'o')) ? s : v; if ((c === 'b' && /[son]/.test(o.f) || c === 'r') && o.v[c] < 0.5) o.v[c] = 0.5; cfShow(e, o, c); iStale(); inkDirty(); inkPaint(); }
function ipFn(o) {
  const g = (n, h) => `<span class="ipg">${n ? `<em>${n}</em>` : ''}${h}</span>`, X = iL().find(q => q.id === o.ax), pi = X && X.pi;
  return `<span class="ipg ipe">${ifnHtml(ifnEq(o))}</span>` + Object.keys(o.v).map(c => (c === 'n' ? g('底', ipB('vn', -1, '−') + `<b>${cfT(o, c)}</b>` + ipB('vn', 1, '＋')) : `<span class="ipg icf"><em><i>${c}</i></em>${ipB('v' + c, -1, '−')}<input type="range" data-rg="cf:${c}" min="${cfR(o, c)[0]}" max="${cfR(o, c)[1]}" step="${c === 'c' && (o.f === 's' || o.f === 'o') ? 1 : 0.05}" value="${o.v[c]}" aria-label="係數 ${c}">${ipB('v' + c, 1, '＋')}<b>${cfT(o, c)}</b>${playB(o, c)}</span>`)).join('') +
    (o.f === 'k' ? g('', ipB('x', 'ix', '交點', !!o.ix)) : g('', ipB('x', 'sp1', '特殊點', !!o.sp1) + ipB('x', 'ix', '交點', !!o.ix) + ipB('x', 'tb1', '數值表', !!o.tb1) + ipB('x', 'dm', '限制範圍', !!o.dm)) + (o.dm ? ['從', '到'].map((n, i) => g(n, ipB('x', 'dm' + i + ':-1', '−') + `<b>${nice(o.dm[i], pi)}</b>` + ipB('x', 'dm' + i + ':1', '＋'))).join('') : ''));
}
function ipLink(o) { // 點、定長、坐標軸縮放
  const g = (n, h) => `<span class="ipg">${n ? `<em>${n}</em>` : ''}${h}</span>`, st = (k, n, v) => g(n, ipB('x', k + ':-1', '−') + `<b>${v}</b>` + ipB('x', k + ':1', '＋')); let h = '';
  if (o.k === 'pt') h += g('', (iAxAt(o.p[0], o.p[1]) ? ipB('x', 'co', '坐標', !!o.co) : '') + ipB('x', 'tr', '留下軌跡', !!o.tr)) + (o.fx && o.fx.t === 'on' ? g('', playB(o, 'on')) : ''); if (o.ln) h += st('ln', '長度', decT(o.ln)); if (o.rd) h += st('rd', '半徑', decT(o.rd)); if (o.k === 'uc') h += g('', playB(o, 'g'));
  if (o.k === 'ax') h += g('縮放', ipB('x', 'zm:1', '縮小') + ipB('x', 'zm:-1', '放大')) + g('移動', ipB('x', 'pan:0', '←') + ipB('x', 'pan:1', '→') + ipB('x', 'pan:2', '↑') + ipB('x', 'pan:3', '↓')); return h;
}
function ipAct4(o, k, n) {
  if (k === 'co' || k === 'sp1' || k === 'ix' || k === 'tb1') { o[k] = o[k] ? 0 : 1; return true; } if (k === 'tr') { if (o.tr) delete o.tr; else o.tr = [Math.round(o.p[0]), Math.round(o.p[1])]; return true; } if (k === 'ln' || k === 'rd') { o[k] = Math.max(0.5, Math.min(30, o[k] + 0.5 * n)); return true; }
  if (o.k === 'fn' && k.startsWith('dm')) { const X = iAx(iL().find(q => q.id === o.ax)), t = X.tk / X.kx; if (k === 'dm') { if (o.dm) delete o.dm; else o.dm = [-2 * t, 2 * t]; return true; } const i = Number(k[2]), v = o.dm[i] + n * t / 2; if (i ? v > o.dm[0] + 1e-9 : v < o.dm[1] - 1e-9) o.dm[i] = v; return true; }
  if (o.k === 'ax') { if (k === 'zm') { const m = (o.z === undefined ? 3 : o.z) + n; if (m < 0 || m >= ZS.length) toast('已經到底了'); else o.z = m; return true; } if (k === 'pan') { const s = 2 * IU[o.u], [dx, dy] = [[s, 0], [-s, 0], [0, s], [0, -s]][n]; o.p[4] = Math.max(Math.min(o.p[0], o.p[2]) + 60, Math.min(Math.max(o.p[0], o.p[2]) - 100, o.p[4] + dx)); o.p[5] = Math.max(Math.min(o.p[1], o.p[3]) + 100, Math.min(Math.max(o.p[1], o.p[3]) - 60, o.p[5] + dy)); return true; } } return false;
}

/* ---------- 存成圖片：題目內容（或白板）＋筆跡（題庫版，取代公式小書的 tShot） ----------
   DOM 用 SVG foreignObject 畫到畫布；KaTeX 樣式與字型讀同網域的 katex-shot.css（foreignObject 載不到外部資源） */
let shotBusy = false, shotCss = '';
const shotURL = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });
async function shotKatex() {
  if (shotCss) return shotCss;
  const r = await fetch('katex-shot.css'), t = r.ok ? await r.text() : '';
  if (!t.includes('@font-face')) throw new Error('katex-shot.css');
  return (shotCss = t);
}
function shotDom() { // 立刻複製目前畫面（之後換題也不受影響）
  const box = H.el.cloneNode(false), stage = H.stage.cloneNode(false), body = H.content.cloneNode(true);
  const A = H.content.querySelectorAll('img'); body.querySelectorAll('img').forEach((m, i) => { const r = A[i].getBoundingClientRect(); m.style.width = r.width + 'px'; m.style.height = r.height + 'px'; }); // 固定成畫面上的大小
  body.querySelectorAll('button').forEach(b => { b.style.visibility = 'hidden'; }); // 按鈕不入圖，位置保留（筆跡才對得齊）
  box.removeAttribute('tabindex'); stage.style.minHeight = '0'; stage.style.width = H.stage.clientWidth + 'px'; stage.append(body); box.append(stage);
  box.style.cssText += ';position:static;display:block;height:auto;width:' + H.stage.clientWidth + 'px';
  return box;
}
async function shotImage(box, W, HH, k) {
  const katexCss = await shotKatex();
  for (const m of box.querySelectorAll('img')) { const u = m.getAttribute('src') || ''; if (u.startsWith('data:')) continue; try { const r = await fetch(u); if (r.ok) m.setAttribute('src', await shotURL(await r.blob())); } catch (e) {} }
  const css = katexCss + '\n' + [...document.querySelectorAll('style')].map(e => e.textContent).join('\n'), X = new XMLSerializer(), fs = getComputedStyle(document.documentElement).fontSize;
  const VW = Math.max(W, window.innerWidth); // SVG 的寬＝視窗寬，@media 與 vw 才會和畫面一樣
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" lang="zh-Hant" xml:lang="zh-Hant" width="${VW}" height="${HH}" style="font-size:${fs}"><foreignObject width="${VW}" height="${HH}"><body xmlns="http://www.w3.org/1999/xhtml" lang="zh-Hant" xml:lang="zh-Hant" class="${document.body.className}" style="margin:0;background:#fff"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${X.serializeToString(box)}</body></foreignObject></svg>`;
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode(); await new Promise(f => setTimeout(f, 300)); // 等內嵌字型與圖片
  const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(HH * k); const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, VW * k, HH * k); c.toDataURL('image/png'); // 畫布被污染（部分瀏覽器）會在這裡丟錯
  return c;
}
function shotBox(url, msg) { // 說明視窗（投影是全螢幕且其他部分 inert，所以放在投影元素裡）
  const el = H && H.el; if (!el) return;
  const w = document.createElement('div'); w.className = 'tvimg'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', '存成圖片');
  w.innerHTML = `<p>${esc(msg)}</p>${url ? '<img alt="這一題的圖片">' : ''}<button type="button" class="pj-btn">關閉</button>`;
  if (url) w.querySelector('img').src = url;
  const key0 = window.DRAW.key, shut = () => { w.remove(); window.DRAW.key = key0; if (url) URL.revokeObjectURL(url); el.focus({ preventScroll: true }); };
  window.DRAW.key = e => { if (!w.isConnected) { window.DRAW.key = key0; return key0(e); } if (e.key === 'Escape' || e.key === ' ') { shut(); return true; } return e.key !== 'Tab' && e.key !== 'Enter'; }; // 開著時按鍵不影響投影
  w.querySelector('button').addEventListener('click', shut); el.appendChild(w); w.querySelector('button').focus({ preventScroll: true });
}
async function tShot() {
  if (shotBusy || !H || !INK) return; shotBusy = true;
  try {
    tClr(); tPanel();
    const W = H.stage.clientWidth, board = T.board, bp = T.bp, grid = !!ISET.bg, name = `${H.name()}${board ? ' 白板' + bp : ''}.png`.replace(/[\\/:*?"<>|]/g, '-'), toPx = W / UW();
    // 高度跟著內容與筆跡（直線、射線無限長，不算）
    let HH = board ? H.stage.clientHeight : H.content.offsetTop + H.content.offsetHeight + 16;
    (INK.d[tKey()] || []).forEach(o => { if (o.k === 'line' || o.k === 'ray' || gone(o)) return; const b = iBox(o)[3] * toPx + 16; if (b > HH && b < 20000) HH = b; });
    HH = Math.ceil(HH);
    const k = Math.min(Math.max(1, 1920 / W), Math.sqrt(16e6 / (W * HH)) * 0.999, 16000 / HH);
    const ink = document.createElement('canvas'); ink.width = Math.round(W * k); ink.height = Math.round(HH * k); // 筆跡先畫好，避免等待期間換題
    const ig = ink.getContext('2d'), d = ink.width / UW(); ig.setTransform(d, 0, 0, d, 0, 0); ig.lineCap = ig.lineJoin = 'round'; iAll(ig);
    let c = null, miss = false;
    if (!board) try { c = await shotImage(shotDom(), W, HH, k); } catch (e) { miss = true; }
    if (!c) {
      c = document.createElement('canvas'); c.width = ink.width; c.height = ink.height; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      if (board && grid) { const u = c.width / UW() * 160; g.fillStyle = '#d3dce6'; for (let x = 0; x < c.width; x += u) g.fillRect(Math.round(x), 0, Math.max(1, Math.round(k)), c.height); for (let y = 0; y < c.height; y += u) g.fillRect(0, Math.round(y), c.width, Math.max(1, Math.round(k))); }
    }
    c.getContext('2d').drawImage(ink, 0, 0); ink.width = ink.height = 0;
    const blob = await new Promise(f => c.toBlob(f, 'image/png')); c.width = c.height = 0;
    if (!blob) { shotBox('', '這個瀏覽器不能存圖'); return; }
    const warn = miss ? '題目內容存不進圖片，只存下筆跡。' : '';
    let dl = null; try { dl = window.claude && claude.use ? await Promise.race([claude.use('downloads'), new Promise(f => setTimeout(() => f(null), 4000))]) : null; } catch (e) {}
    if (dl) { try { await dl.save({ filename: name, data: blob }); if (warn) shotBox('', warn); return; } catch (e) { if (e && /declin|cancel|denied/i.test(String(e.code || e.message))) return; } }
    shotBox(URL.createObjectURL(blob), warn + '長按圖片（電腦按右鍵）就能儲存');
  } catch (e) { console.error(e); shotBox('', '存圖失敗，請再試一次'); } finally { shotBusy = false; }
}

/* ===== 題庫銜接（host） ===== */
const TB = [['hand', '操作'], ['pen', '筆'], ['hi', '螢光'], ['las', '雷射'], ['draw', '畫圖'], ['sel', '選取'], ['era', '橡皮擦']];
const TKEY = { hand: 'V', pen: 'P', hi: 'H', las: 'L', draw: 'G', sel: 'S', era: 'E' }; // 快捷鍵（寫在按鈕提示上）
const TIC = { undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12h-2', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12h2', clr: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', shot: 'M3 8h4l2-3h6l2 3h4v12H3zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7' };
const tKey = () => (T.board ? 'b' + (T.bp > 1 ? T.bp : '') : 'q'); // 每一題一份筆跡：q 題目畫面、b b2 b3… 白板
const tClr = () => { iPlayOff(); if (INK.pend) iClose(); INK.sel = INK.step = null; msOff(); if (T.pan === 'sel') T.pan = ''; };
function tFoot() {
  if (!H || !T || !INK) return; const u = INK.u[tKey()], v = INK.r[tKey()], has = !!(INK.d[tKey()] || []).length || !!INK.pend, b = (t, n, on, x = '') => `<button type="button" class="pj-btn" data-t="${t}"${on === undefined ? '' : ` aria-pressed="${on}"`}${x}>${n}</button>`, ic = (t, n, ok) => b(t, `<svg viewBox="0 0 24 26" aria-hidden="true"><path d="${TIC[t]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`, undefined, `${ok ? '' : ' disabled'} aria-label="${n}" title="${n}${t === 'undo' ? '（Ctrl+Z）' : t === 'redo' ? '（Ctrl+Y）' : ''}"`);
  H.bar.innerHTML = `<div class="pj-g">${TB.map(([k, n]) => b('tool', k === 'pen' ? `<i style="background:${IC[ISET.c]}"></i>${n}` : k === 'hi' ? `<i style="background:rgb(${IHC[ISET.hc]})"></i>${n}` : k === 'draw' && T.tool === 'draw' ? ISN[ISET.sh].replace('（焦點）', '') : n, T.tool === k, ` data-k="${k}" title="${TB.find(q => q[0] === k)[1]}（${TKEY[k]}）${k === 'sel' ? '，Delete 刪除' : ''}"`)).join('')}</div><div class="pj-g">${ic('undo', '復原', has || (u && u.length))}${ic('redo', '重做', v && v.length)}${ic('clr', '清除這一頁的筆跡', has)}</div><div class="pj-g">${b('board', '白板', T.board, ' title="白板（B）"')}${ic('shot', '存成圖片', true)}</div><div class="pj-g tvg"></div>`;
  if (T.board) bdBar();
  const now = T.tool + ISET.sh, a = H.bar.querySelector('[data-t=tool][aria-pressed=true]'); if (a && H.seen !== now && H.bar.clientWidth) { H.seen = now; const r = a.getBoundingClientRect(), v = H.bar.getBoundingClientRect(); if (r.left < v.left + 6) H.bar.scrollLeft -= v.left + 6 - r.left; else if (r.right > v.right - 6) H.bar.scrollLeft += r.right - v.right + 6; } // 換工具時讓它留在看得到的地方
  const e = H.el.querySelector('.tvhint'), st = T.tool === 'draw' && STEP[ISET.sh], t = T.pan || T.tool !== 'draw' ? '' : INK.pend ? '點下一個頂點，或點回第一點' : st ? st[INK.step ? (INK.step.a ? INK.step.a.length : 1) : 0] : ''; e.hidden = !t; e.innerHTML = t ? `<b>${ISN[ISET.sh]}</b>${t}${INK.pend && INK.pend.p.length >= 6 ? b('close', '完成') : INK.step ? b('stop', '取消') : ''}` : '';
}
function tTool(k) { // 再點一次同一個工具：打開或收起選項
  if (INK.pend) iClose(); INK.step = null; if (k !== 'sel') { INK.sel = null; msOff(); } const same = T.tool === k; T.tool = k; T.pan = k === 'pen' || k === 'hi' || k === 'draw' || k === 'era' ? (same && T.pan ? '' : k) : k === 'sel' && INK.sel ? 'sel' : ''; H.cv.classList.toggle('on', k !== 'hand'); H.cv.dataset.k = k; tPanel(); inkPaint();
}
function tBoard(on) { tClr(); if (on && !T.board) H.top = H.scroll.scrollTop; /* 先記位置：內容一藏起來就歸零 */ T.bp = 1; T.board = on; H.el.classList.toggle('dw-board', on); H.w.hidden = !on; if (on && T.tool === 'hand') tTool('pen'); reflow(); layout(); tPanel(); H.scroll.scrollTop = on ? 0 : H.top || 0; }
function tAct(e) {
  const a = e.dataset.t;
  if (a === 'tool') tTool(e.dataset.k); else if (a === 'ip') ipAct(e.dataset.k, e.dataset.v); else if (a === 'close') iClose(); else if (a === 'stop') { INK.step = null; inkPaint(); tFoot(); } else if (a === 'bd') { bdAct(e.dataset.k); tFoot(); layout(); }
  else if (a === 'shot') tShot().catch(() => toast('存圖失敗，請再試一次')); else if (a === 'undo') { iUndo(); reflow(); } else if (a === 'redo') { iUndo(true); reflow(); } else if (a === 'clr') iClear(); else if (a === 'board') tBoard(!T.board);
}
/* 筆跡跟著內容走：ah = [區塊 data-a, 區塊內位置 ex, ey, 目前錨點 x, y, 起點 x, y]。文字區塊的 ex ey 以字高為單位、圖以寬高比例；
   內容重排後整個平移。互相連動的物件（以及畫在坐標軸、方格上的東西）共用同一個 ah，才不會散開 */
const px2u = () => UW() / (H.stage.clientWidth || 1);
const rectOf = e => { if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(), s = H.stage.getBoundingClientRect(), k = px2u(); return { l: (r.left - s.left) * k, t: (r.top - s.top) * k, w: r.width * k, h: r.height * k, img: e.matches('.pj-fig') }; };
const blockOf = key => H.content.querySelector(`[data-a="${key}"]`), fontU = e => parseFloat(getComputedStyle(e).fontSize) * px2u();
function spotAt(x, y) { let b = '', bd = 160, ba = Infinity; H.content.querySelectorAll('[data-a]').forEach(e => { const R = rectOf(e); if (!R || !R.w || !R.h) return; const d = Math.hypot(Math.max(R.l - x, 0, x - R.l - R.w), Math.max(R.t - y, 0, y - R.t - R.h)), a = R.w * R.h; if (d < bd || (d === bd && a < ba)) { bd = d; ba = a; b = e.dataset.a; } }); return b; } // 點在區塊裡或緊鄰旁邊
function ahAt(x, y) { const key = spotAt(x, y), e = key && blockOf(key), R = e && rectOf(e); if (!R) return ['', 0, 0, 0, 0]; const f = R.img ? 0 : fontU(e); return [key, (x - R.l) / (f || R.w), (y - R.t) / (f || R.h), Math.round(x), Math.round(y)]; }
const gone = o => !!(H && o.ah && o.ah[0] && !(T && T.board) && !(e => e && e.getClientRects().length)(blockOf(o.ah[0]))); // 所在的詳解、提示、選項收起來了，筆跡跟著隱藏
const refsOf = o => [o.ref, o.r1, o.r2, o.er && o.er.r, ...(o.fx ? o.fx.a.map(f => f.r) : []), ...(o.k === 'mz' ? o.a.map(f => f.r) : []), ...(o.b ? Object.values(o.b).map(f => f.r) : []), ...(o.cs || []).map(c => c.ref)].filter(Boolean);
function anchor() {
  if (!H || !T || T.board || !INK) return; const L = INK.d.q || []; if (!L.length) return;
  const up = L.map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, U = new Map(), A = new Map();
  L.forEach((o, i) => { if (o.uid) U.set(o.uid, i); if (o.id) A.set(o.id, i); });
  L.forEach((o, i) => [...refsOf(o).map(r => U.get(r)), o.ax ? A.get(o.ax) : undefined].forEach(j => { if (j !== undefined) up[top(i)] = top(j); }));
  const G = new Map(); L.forEach((o, i) => { const r = top(i); if (!G.has(r)) G.set(r, []); G.get(r).push(o); });
  const moved = o => o.ah && o.p.length > 1 && (Math.abs(o.p[0] - o.ah[5]) > 3 || Math.abs(o.p[1] - o.ah[6]) > 3), ok = o => o.ah && o.ah.length === 7;
  const hold = o => /^(ax|grid|nl|sp)$/.test(o.k), set = (g, a) => g.forEach(o => { o.ah = [...a.slice(0, 5), Math.round(o.p[0] || 0), Math.round(o.p[1] || 0)]; });
  const todo = [...G.values()].filter(g => !g.some(gone) && (g.some(o => !ok(o) || moved(o)) || g.some(o => o.ah.slice(0, 5).join() !== g[0].ah.slice(0, 5).join())));
  todo.sort((a, b) => b.some(hold) - a.some(hold)); // 坐標軸先定位，畫在上面的東西才能跟它
  todo.forEach(g => {
    const had = !g.some(moved) && g.find(ok); if (had) { set(g, had.ah); return; }
    const lead = g.find(o => o.k === 'ax') || g.find(o => o.k !== 'mz' && o.p.length) || g[0], B = iBox(lead), x = (B[0] + B[2]) / 2, y = (B[1] + B[3]) / 2;
    const on = !g.some(hold) && L.find(q => hold(q) && !g.includes(q) && ok(q) && !gone(q) && x >= Math.min(q.p[0], q.p[2]) && x <= Math.max(q.p[0], q.p[2]) && y >= Math.min(q.p[1], q.p[q.k === 'nl' ? 1 : 3]) - (q.k === 'nl' ? 120 : 0) && y <= Math.max(q.p[1], q.p[q.k === 'nl' ? 1 : 3]) + (q.k === 'nl' ? 120 : 0));
    set(g, on ? on.ah : ahAt(x, y));
  });
}
function reflow() {
  if (!H || !INK || !T) return; let ch = 0;
  if (!T.board) {
    const C = new Map();
    (INK.d.q || []).forEach(o => {
      const a = o.ah; if (!a || a.length !== 7 || !a[0]) return; let at = C.get(a[0]);
      if (at === undefined) { const e = blockOf(a[0]), R = e && rectOf(e); at = R && R.w > 4 && R.h > 4 ? { ...R, f: R.img ? 0 : fontU(e) } : null; C.set(a[0], at); }
      if (!at) return; const x = Math.round(at.img ? at.l + a[1] * at.w : at.l + Math.min(a[1] * at.f, at.w + 160)), y = Math.round(at.img ? at.t + a[2] * at.h : at.t + Math.min(a[2] * at.f, at.h + 160)), dx = x - a[3], dy = y - a[4]; if (!dx && !dy) return;
      if (o.k !== 'mz') { const add = (v, i) => v + (i % 2 ? dy : dx); o.p = o.p.map(add); if (o.tr) o.tr = o.tr.map(add); } // 量測標籤的 p 是相對位置，不用搬
      o.ah = [a[0], a[1], a[2], x, y, a[5] + (o.k === 'mz' ? 0 : dx), a[6] + (o.k === 'mz' ? 0 : dy)]; ch = 1;
    });
    if (INK.sel && gone(INK.sel)) { INK.sel = null; if (T.pan === 'sel') { T.pan = ''; tPanel(); } } if (INK.ms && INK.ms.some(gone)) { msOff(); tPanel(); }
  }
  iStale(); if (ch) inkDirty(); inkPaint();
}
function leave() { // 換題或關閉投影前：正在寫的那一筆也收進這一題
  const k = INK.cur; if (k) { clearTimeout(k.ht); INK.cur = null; INK.snap = null; if (k.o && !k.palm && (k.tool === 'pen' || k.tool === 'hi')) iAdd(k.o); else if (k.mv || k.er) { anchor(); inkDirty(); } } tClr();
}
/* 版面：畫布蓋住整個可捲動內容；手寫時下面多留半頁 */
function layout() {
  if (!H || !T || !INK) return; const view = H.scroll.clientHeight, W = H.stage.clientWidth; if (!W) return; let need = 0;
  if (!T.board) { const k = 1 / px2u(); (INK.d.q || []).forEach(o => { if (o.k === 'line' || o.k === 'ray') return; const b = iBox(o)[3] * k + 40; if (b > need && b < 20000) need = b; }); if (H.on) need = Math.max(need, H.content.offsetTop + H.content.offsetHeight + view / 2); }
  H.stage.style.minHeight = need > view ? Math.ceil(need) + 'px' : '100%'; H.el.style.setProperty('--u', (W / UW() * 100) + 'px'); inkPaint();
}
const iDoneHook = () => { anchor(); };
const PEEK = /^(選項|提示|答案|詳解|全部顯示|收起詳解|詳解圖|兩種解法)/; // 開著白板按這些：和公式小書的下一步一樣，先回到題目
/* 兩指（或用過觸控筆後的單指）捲動；觸控筆在寫時，手掌完全不作用 */
function touchPan(cv) {
  const P = new Map(); let pan = false, pen = null, tap = null, rx = 0, ry = 0; const st = e => e.stopImmediatePropagation();
  const drop = () => { const k = INK.cur; if (!k || !P.has(k.id) || k.palm === true) return; clearTimeout(k.ht); INK.cur = null; INK.snap = null; if (k.la) INK.las = INK.las.filter(q => q !== k.la); if (k.mv || k.er) { iUndo(); (INK.r[tKey()] || []).pop(); tFoot(); } inkPaint(); }; // 取消手指剛畫的那一筆
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen') { drop(); P.clear(); pan = false; tap = null; pen = e.pointerId; return; }
    if (e.pointerType !== 'touch') return; if (pen !== null) { e.preventDefault(); st(e); return; }
    P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { rx = ry = 0; tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now() }; } else tap = null;
    const palm = T.pen && Date.now() - T.pen < 120000; if (P.size > 1 || palm) { if (P.size > 1) drop(); pan = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); st(e); }
  });
  cv.addEventListener('pointermove', e => {
    const o = P.get(e.pointerId); if (!o) return; if (pan) { st(e); if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 8) return; tap = null; rx += (o[0] - e.clientX) / P.size; ry += (o[1] - e.clientY) / P.size; const x = Math.trunc(rx), y = Math.trunc(ry); if (x || y) { rx -= x; ry -= y; H.scroll.scrollBy(x, y); } } // 不足 1px 的先累積
    P.set(e.pointerId, [e.clientX, e.clientY]);
  });
  const up = e => {
    if (e.pointerId === pen) { pen = null; return; } if (!P.delete(e.pointerId)) return; if (pan) st(e);
    if (pan && e.type === 'pointerup' && tap && tap.id === e.pointerId && Date.now() - tap.t < 350 && T.tool !== 'era') { cv.style.pointerEvents = 'none'; const u = document.elementFromPoint(e.clientX, e.clientY), b = u && u.closest('.pj-content button'); cv.style.pointerEvents = ''; if (b && !T.board) { b.click(); inkPaint(); } } // 用過觸控筆後，手指點按鈕照樣有效
    if (!P.size) pan = false;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
/* 對外 */
window.DRAW = {
  mount(h) { // {el, scroll, stage, content, tools, name()}；tools 是放工具列的空容器
    H = { ...h, on: false }; T = { tool: 'hand', pan: '', pen: 0, board: false, bp: 1, zoom: false, i: 0 };
    h.tools.innerHTML = '<div class="tvo" hidden></div><div class="tvhint" hidden></div><div class="dw-bar" role="toolbar" aria-label="手寫工具"></div>'; H.bar = h.tools.querySelector('.dw-bar');
    const o = h.tools.querySelector('.tvo'); new MutationObserver(() => { const t = o.querySelector('.ipt'), a = t && t.querySelector('[aria-pressed=true]'); if (a) t.scrollLeft = a.offsetLeft - (t.clientWidth - a.offsetWidth) / 2; }).observe(o, { childList: true });
    H.w = document.createElement('div'); H.w.className = 'tvw'; H.w.hidden = true; h.stage.append(H.w);
    H.cv = document.createElement('canvas'); H.cv.className = 'dw-ink'; h.stage.append(H.cv);
    h.el.addEventListener('click', e => { if (!T || !T.board) return; const b = e.target.closest('.pj-bar .pj-btn'); if (b && PEEK.test(b.textContent)) { e.stopPropagation(); tBoard(false); } }, true);
  },
  load(id) { // 換題：存舊的、開新的
    if (INK) { leave(); inkSave(); } T.board = false; T.bp = 1; H.el.classList.remove('dw-board'); H.w.hidden = true; const c = document.createElement('canvas'); c.className = 'dw-ink' + (T.tool !== 'hand' ? ' on' : ''); c.dataset.k = T.tool; c.setAttribute('aria-hidden', 'true'); c.addEventListener('contextmenu', e => e.preventDefault()); H.cv.replaceWith(c); H.cv = c; touchPan(c); const me = INK = inkOpen(id, {}); tPanel();
    me.ready = inkLoad(id).then(d => { if (d) Object.keys(d).forEach(k => { const old = JSON.stringify(iOld(d[k])); me.d[k] = [...JSON.parse(old), ...(me.d[k] || [])]; [me.u[k], me.r[k]].forEach(U => U && U.forEach((s, i) => { U[i] = JSON.stringify([...JSON.parse(old), ...JSON.parse(s)]); })); }); }).catch(() => {}).then(() => { me.loaded = 1; if (INK !== me) return; reflow(); layout(); tFoot(); }); // 讀入期間寫的字接在舊筆跡後面
  },
  show(on) { H.on = on; H.tools.hidden = !on; H.el.classList.toggle('dw-on', on); if (!on) { if (T.board) tBoard(false); tTool('hand'); T.pan = ''; tPanel(); } else if (T.tool === 'hand') { tTool('pen'); T.pan = ''; tPanel(); } layout(); },
  relayout() { if (!H || !INK) return; reflow(); layout(); },
  key(e) { // 手寫開著時先問這裡；回傳 true 表示已處理
    if (!H || !H.on) return false; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.ctrlKey || e.metaKey) { if (k === 'z' || k === 'y') { iUndo(k === 'y' || e.shiftKey); reflow(); return true; } return false; } if (e.altKey) return false;
    if (T.board && (k === ' ' || k === 'a')) { tBoard(false); return true; } // 空白鍵、A：先回到題目
    if (e.repeat && /^([phelgsvb]|Escape)$/.test(k)) return true; // 按住不放不要連續切換
    const m = { p: () => tTool('pen'), h: () => tTool('hi'), e: () => tTool('era'), l: () => tTool('las'), g: () => tTool('draw'), s: () => tTool('sel'), v: () => tTool('hand'), b: () => tBoard(!T.board), Delete: iDel, Backspace: iDel }[k]; if (m) { m(); return true; }
    if (k === 'Escape') { if (T.pan) { T.pan = ''; tPanel(); return true; } if (T.board) { tBoard(false); return true; } if (T.tool !== 'hand') { tTool('hand'); return true; } } return false;
  },
  unmount() { if (!H) return; if (INK) { leave(); inkSave(1); } INK = null; T = null; H = null; },
  get board() { return !!(T && T.board); }, _: { get INK() { return INK; }, get T() { return T; }, get H() { return H; }, ISET, tTool, tAct, tKey, iGeo, iBox, iAdd, iPick, ipAct, UW, layout, reflow } // _ 供測試
};
document.addEventListener('click', e => { if (!H) return; const b = e.target.closest('[data-t]'); if (b && H.tools.contains(b)) tAct(b); });
document.addEventListener('change', e => { if (H && e.target.matches && e.target.matches('input[type=range]') && H.tools.contains(e.target)) e.target.blur(); });
if (!document.getElementById('dw-css')) { const s = document.createElement('style'); s.id = 'dw-css'; s.textContent = `/* 題庫手寫：工具列與選項列（--r 是選項列的字級單位、--u 是 100 個畫布單位的寬度） */
.dw{--r:26px;position:relative;flex:none}
.dw[hidden]{display:none}
.dw-bar{display:flex;align-items:center;gap:10px;padding:6px 8px;border-top:1px solid var(--line);background:var(--soft);overflow-x:auto;justify-content:safe center;scrollbar-width:thin}
.dw-bar svg{width:22px;height:24px;display:block}.dw-bar .pj-btn{padding-inline:10px}
.dw-ink{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.dw-ink.on{pointer-events:auto;touch-action:none;cursor:crosshair}
.dw-on .pj-stage{-webkit-user-select:none;user-select:none}
.tvw{position:absolute;inset:0;background:#fff;z-index:1}.tvw[hidden]{display:none}
.tvw.gr{background-image:linear-gradient(to right,#d3dce6 1px,transparent 1px),linear-gradient(to bottom,#d3dce6 1px,transparent 1px);background-size:calc(var(--u)*1.6) calc(var(--u)*1.6)}
.dw-board .pj-content{display:none}
/* 選項列（取自公式小書） */
.tvo{position: absolute; left: calc(var(--r)*0.8); bottom: calc(var(--r)*0.4); max-width: calc(100% - calc(var(--r)*1.6)); padding: calc(var(--r)*0.4) calc(var(--r)*0.5); background: #fff; border: 1px solid #a9b6c6; border-radius: calc(var(--r)*0.6); box-shadow: 0 calc(var(--r)*0.2) calc(var(--r)*0.8) rgba(20, 35, 55, 0.16); font-family: "Noto Sans TC",sans-serif; font-size: calc(var(--r)*0.62);}
.tvo[hidden]{display: none;}
.tvo > div{display: flex; flex-wrap: wrap; align-items: center; gap: calc(var(--r)*0.35) calc(var(--r)*0.8);}
.tvo > div + div{margin-top: calc(var(--r)*0.4); padding-top: calc(var(--r)*0.4); border-top: 1px solid var(--line);}
.tvo .ips{gap: calc(var(--r)*0.3) calc(var(--r)*0.25);}
.tvo button{min-height: calc(var(--r)*1.65); min-width: calc(var(--r)*1.65); padding: 0 calc(var(--r)*0.55); border: 1px solid var(--line); border-radius: calc(var(--r)*0.4); background: #fff; cursor: pointer; white-space: nowrap;}
.ips s{width: 1px; height: calc(var(--r)*1.2); margin: 0 calc(var(--r)*0.15); background: #a9b6c6;}
.ipg{display: inline-flex; align-items: center; gap: calc(var(--r)*0.25);}
.ipg em{font-style: normal; color: var(--sub); margin-right: calc(var(--r)*0.1);}
.ipg em i, .ipe i{font-family: KaTeX_Math, serif; font-style: italic; font-size: calc(var(--r)*0.8);}
.ipg b{min-width: calc(var(--r)*1.6); text-align: center; font-family: KaTeX_Main, "Noto Serif TC",serif; font-size: calc(var(--r)*0.8); font-weight: 400;}
.ipg.ipe{display: inline-block; font-family: KaTeX_Main, "Noto Serif TC",serif; font-size: calc(var(--r)*0.9); min-width: calc(var(--r)*7);}
.ipe sup, .ipe sub{font-size: 0.65em; line-height: 0;}
.tvo small{color: var(--sub); font-size: calc(var(--r)*0.55);}
.tvo .tdot{padding: 0; display: grid; place-items: center;}
.tvo .tdot i{width: calc(var(--r)*0.85); height: calc(var(--r)*0.85); border-radius: 5px;}
.tvo .ipt{gap: calc(var(--r)*0.3);}
.irg input{width: calc(var(--r)*8); height: calc(var(--r)*1.5); margin: 0 calc(var(--r)*0.2); accent-color: var(--blue);}
.irg .wl{display: grid; place-items: center; width: calc(var(--r)*2.2); height: calc(var(--r)*1.6); overflow: hidden;}
.irg .wl i{display: block; width: calc(var(--r)*2); border-radius: calc(var(--r)*1); background: var(--ink);}
.irg b{min-width: calc(var(--r)*1.2);}
.tvhint{position: absolute; display: flex; align-items: center; gap: calc(var(--r)*0.3); font-family: "Noto Sans TC",sans-serif; font-size: calc(var(--r)*0.62); background: #fff; border: 1px solid #a9b6c6; border-radius: calc(var(--r)*0.5); padding: calc(var(--r)*0.25) calc(var(--r)*0.4);}
.tvhint[hidden]{display: none;}
.tvbk{align-items: center;}
.tvhint{left: calc(var(--r)*0.8); bottom: calc(var(--r)*0.4); padding: calc(var(--r)*0.3) calc(var(--r)*0.7); gap: calc(var(--r)*0.6);}
.tvbk span{padding: 0 calc(var(--r)*0.2); white-space: nowrap; font-variant-numeric: tabular-nums;}
.tvbk s{width: 1px; height: calc(var(--r)*1.1); background: #a9b6c6; margin: 0 calc(var(--r)*0.2);}
.tvimg{position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 16px; background: rgba(15, 25, 35, 0.72); color: #fff; font-size: 16px;}
.tvimg img{max-width: 100%; max-height: 78vh; background: #fff;}
.tvimg .qbtn{font-size: 16px;}
.icf{gap: calc(var(--r)*0.15);}
.ipg button svg{width: calc(var(--r)*0.75); height: calc(var(--r)*0.75); vertical-align: -calc(var(--r)*0.12);}
.icf input{width: calc(var(--r)*3.9); height: calc(var(--r)*1.5); margin: 0; accent-color: var(--blue);}
.icf b{min-width: calc(var(--r)*1.7);}
.icf button{min-width: calc(var(--r)*1.6); padding-left: calc(var(--r)*0.3); padding-right: calc(var(--r)*0.3);}
.tvo{bottom:calc(100% + 6px);z-index:6}.tvhint{bottom:calc(100% + 6px);z-index:5}
.tvo button[aria-pressed=true]{background:#d6e2ff;border-color:var(--blue);box-shadow:inset 0 0 0 1px var(--blue)}
/* 各尺寸：投影大螢幕字放大；選項列最高約半個畫面、可捲動；觸控目標至少 40px */
.dw{--r:clamp(26px,1.7vw,34px)}
.tvo{max-height:48vh;max-height:48dvh;overflow:hidden auto;overscroll-behavior:contain}
.tvo button,.tvo .icf button{min-height:max(40px,calc(var(--r)*1.65));min-width:max(40px,calc(var(--r)*1.65))}
.tvo button{flex:none}
.tvo .ipg{flex-wrap:wrap;max-width:100%}
.tvo .ipg em{white-space:nowrap}
.tvo .tdot i{width:max(24px,calc(var(--r)*0.9));height:max(24px,calc(var(--r)*0.9))}
.tvo .irg input,.tvo .icf input{height:40px}
.tvo .ipt{position:sticky;top:calc(var(--r)*-0.4);z-index:1;margin-top:calc(var(--r)*-0.4);padding-top:calc(var(--r)*0.4);padding-bottom:2px;background:#fff}
.tvhint{flex-wrap:wrap;max-width:calc(100% - var(--r)*1.6)}
.dw-bar{overscroll-behavior:contain}
@media(max-width:700px){
.dw{--r:22px}
.dw-bar{gap:6px;padding:4px 6px}.dw-bar .pj-btn{padding-inline:8px}
.tvo{left:6px;max-width:calc(100% - 12px)}
.tvo .ipt{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
.tvhint{left:6px;max-width:calc(100% - 12px)}
}
.tvo .irg{flex-wrap:nowrap}.tvo .irg input{flex:0 1 calc(var(--r)*8);min-width:80px}.tvo .irg b,.tvo .irg .wl{flex:none}
.tvimg{z-index:1100}
@media(max-width:1100px){.dw-bar{gap:6px}.dw-bar .pj-btn{padding-inline:8px}}
`; document.head.append(s); }
})();
dispatchEvent(new Event('qdraw'));
