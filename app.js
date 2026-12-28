'use strict';
const $ = id => document.getElementById(id);
const PAUSE = 5, LEAD = 3, GOAL = 1, MIN = 3;

/* ---------- Вправи ----------
   Відрізок: [секунди, рівень від, рівень до, підказка, чи це відпочинок між підходами]
   Відпочинок указано разом із відпусканням. reps: стала кількість підходів, max: найбільша. */
const REL = 'Розслабтеся', SQ = 'Стисніть і тримайте', FAST = 'Стискайте й відпускайте';
const quick = n => Array.from({length: n}, () => [[.45,0,1,FAST],[.15,1,1,FAST],[.45,1,0,FAST],[.45,0,0,FAST]]).flat();
const EX = {
  hold: {name: 'Довге утримання', max: 10, info: 'Стисніть, тримайте до 10 секунд, потім стільки ж відпочивайте. Основна вправа на витривалість.',
    rep: h => [[.9,0,1,SQ],[h-.9,1,1,SQ],[.9,1,0,REL],[h-.9,0,0,REL,1]]},
  quick: {name: 'Швидкі стискання', reps: 1, info: '20 коротких сильних стискань поспіль, один підхід. Тренує швидку реакцію м’язів.',
    rep: () => quick(20)},
  combo: {name: 'Швидкі та утримання', reps: 3, info: '5 швидких стискань, потім утримання на 5 секунд. Три підходи.',
    rep: () => [...quick(5),[1.5,0,0,'Приготуйтеся'],[.7,0,1,SQ],[4.3,1,1,SQ],[.7,1,0,REL],[4.3,0,0,REL,1]]},
  up: {name: 'Плавно вгору, різко вниз', info: 'Поступово нарощуйте силу, потім швидко відпустіть. Вправа на контроль.',
    rep: h => [[h,0,1,'Поступово сильніше'],[.5,1,1,'Поступово сильніше'],[.4,1,0,REL],[4.6,0,0,REL,1]]},
  down: {name: 'Різко вгору, плавно вниз', info: 'Стисніть одразу сильно, потім повільно відпускайте. Вправа на контроль.',
    rep: h => [[.4,0,1,'Стисніть'],[.8,1,1,'Стисніть'],[h,1,0,'Повільно відпускайте'],[3,0,0,REL,1]]}
};
const holdFor = m => Math.min(10, m + 2);          // 3 хв: 5 с ... 8 хв і більше: 10 с
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

function pick(n) {                                  // утримання і швидкі є завжди, однакові не йдуть поспіль
  const out = [];
  while (out.length < n) {
    const bag = shuffle(['hold','quick',...shuffle(['combo','up','down'])].slice(0, n - out.length));
    if (bag[0] === out[out.length - 1]) bag.length > 1 ? bag.push(bag.shift()) : bag[0] = bag[0] === 'hold' ? 'quick' : 'hold';
    out.push(...bag);
  }
  return out;
}
function build(m, ids = pick(m)) {
  const h = holdFor(m), raw = [], sum = a => a.reduce((q, x) => q + x[0], 0);
  const sets = ids.map(id => { const seg = EX[id].rep(h), last = seg.filter(x => !x[4]); return {seg, last, len: sum(seg), end: sum(last), reps: EX[id].reps || 1, max: EX[id].reps || EX[id].max || Infinity, w: id === 'hold' ? 1.5 : 1}; });
  const time = x => (x.reps - 1) * x.len + x.end;
  // додаємо підходи, поки це наближає загальний час до потрібного; довгі утримання отримують більше часу
  for (let left = m * 60 - PAUSE * (ids.length - 1) - sets.reduce((q, x) => q + time(x), 0);;) {
    const can = sets.filter(x => x.reps < x.max && x.len / 2 <= left);
    if (!can.length) break;
    const x = can.reduce((p, q) => time(q) / q.w < time(p) / p.w ? q : p);
    x.reps++; left -= x.len;
  }
  sets.forEach((x, i) => {
    const id = ids[i];
    // після останнього підходу відпочинком є сама пауза між вправами
    for (let r = 0; r < x.reps; r++) (r < x.reps - 1 ? x.seg : x.last).forEach(s => raw.push({d: s[0], a: s[1], b: s[2], cue: s[3], ex: i, id, rep: i + '.' + r}));
    if (i < ids.length - 1) raw.push({d: PAUSE, a: 0, b: 0, cue: 'Пауза', ex: i, id, next: ids[i + 1], rep: i + '.p'});
  });
  let t = 0, r0 = 0, prev;
  for (const s of raw) { if (s.rep !== prev) { r0 = t; prev = s.rep; } s.t = t; s.r = r0; t += s.d; }
  for (let i = raw.length - 1; i >= 0; i--) {
    const s = raw[i], n = raw[i + 1];
    s.cueEnd = n && n.cue === s.cue && n.rep === s.rep ? n.cueEnd : s.t + s.d;
    s.repEnd = n && n.rep === s.rep ? n.repEnd : n ? n.t : t;
  }
  return {segs: raw, total: t, n: ids.length, m, ids};
}
const at = (p, t) => { let lo = 0, hi = p.segs.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; p.segs[m].t <= t ? lo = m : hi = m - 1; } return p.segs[lo]; };
const level = (p, t) => { if (t < 0 || t >= p.total) return 0; const s = at(p, t), x = Math.min(1, (t - s.t) / s.d); return s.a + (s.b - s.a) * x * x * (3 - 2 * x); };

/* ---------- Вібрація ----------
   Браузер не керує силою мотора, тож силу передає частка увімкненого часу в коротких 60-мс циклах. */
const P = .06;
function chunk(p, t) {                              // повертає {wait} або {pattern, len}
  const on = x => { const v = level(p, x + P / 2); return v < .08 ? 0 : v > .92 ? P : .01 + v * .042; };
  if (!on(t)) { let x = t; while (x < p.total && !on(x) && x < t + 1) x += P; return {len: x - t}; }
  const pat = []; let x = t;
  const add = (isOn, ms) => { if (!ms) return; (pat.length % 2 === 1) === isOn ? pat[pat.length - 1] += ms : pat.push(ms); };
  while (x < p.total && x < t + 6 && pat.length < 94) { const w = Math.round(on(x) * 1000); add(true, w); add(false, 60 - w); x += P; }
  return {pattern: pat, len: x - t};
}
const buzz = x => { if (store.vib && navigator.vibrate) navigator.vibrate(x); };

/* ---------- Дані (лише на цьому пристрої) ---------- */
let store = {}; try { store = JSON.parse(localStorage.getItem('kegel')) || {}; } catch (e) {}
const save = () => { try { localStorage.setItem('kegel', JSON.stringify(store)); } catch (e) {} };
store.min = Math.max(MIN, Math.round(+store.min) || 5); store.vib = store.vib !== false; store.days = store.days || {};
for (const k in store.days) if (typeof store.days[k] === 'number') store.days[k] = {n: store.days[k], s: store.days[k] * store.min * 60};
const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const day = d => store.days[key(d || new Date())] || {n: 0, s: 0};
const dur = s => s > 0 && s < 60 ? Math.round(s) + ' с' : Math.round(s / 60) + ' хв';
function credit(sec, done) { const d = day(); store.days[key(new Date())] = {n: d.n + (done ? 1 : 0), s: d.s + sec}; save(); }

/* ---------- Тренування ---------- */
let mode = 'idle', plan, pos = 0, mark = 0, best = 0, paid = 0, vibAt = 0, lock = null, raf = 0, shown = 0, lastRep, wantLock = false;
const now = () => performance.now() / 1000;
const text = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; if (id === 'sub') $(id).className = /^\d+$/.test(s) ? 'n' : 'mut'; };
const LOW = .42, BIG = .6;                         // розмір кола в розслабленні та в режимі кнопки
let size = BIG;
const orb = (v, s = LOW + (1 - LOW) * v) => { shown = v; size = s; $('orb').style.transform = `scale(${s})`; $('hot').style.opacity = v; };
const settle = to => orb(shown < .004 ? 0 : shown * .88, size + (to - size) * .12);
// пауза зберігається до кінця дня, навіть якщо телефон закриє застосунок
const keep = () => { store.paused = {day: key(new Date()), m: plan.m, ids: plan.ids, pos, best, paid}; save(); };
const drop = () => { delete store.paused; save(); };
const stale = () => !store.paused || store.paused.day !== key(new Date());
const bank = () => { if (best > paid) { credit(best - paid); paid = best; } };
async function awake(on) {
  wantLock = on;
  if (!on) { if (lock) lock.release().catch(() => {}); lock = null; return; }
  try { const l = await navigator.wakeLock.request('screen'); if (wantLock) lock = l; else l.release(); } catch (e) {}
}
function drawCurve(s) {
  const N = 480, L = s.repEnd - s.r; let d = '';
  for (let i = 0; i <= N; i++) d += (i ? 'L' : 'M') + (i / N * 100).toFixed(2) + ' ' + (100 - 100 * level(plan, s.r + L * i / N * .9999)).toFixed(1);
  $('path').setAttribute('d', d);
}
function frame() {
  raf = requestAnimationFrame(frame);
  if (mode === 'paused') { if (stale()) { drop(); cancelAnimationFrame(raf); home(); } else settle(BIG); return; }
  const dt = now() - mark;
  if (mode === 'lead') {
    settle(LOW); text('sub', String(Math.max(1, Math.ceil(LEAD - dt))));
    if (dt >= LEAD) { mode = 'run'; mark = now(); vibAt = pos; }
    return;
  }
  const t = pos + dt; best = Math.max(best, Math.min(t, plan.total));
  if (t >= plan.total) return finish(true);
  const s = at(plan, t), v = level(plan, t);
  orb(v);
  if (s.rep !== lastRep) { lastRep = s.rep; drawCurve(s); }
  text('name', s.next ? 'Далі: ' + EX[s.next].name : EX[s.id].name); text('cue', s.cue); text('sub', String(Math.ceil(s.cueEnd - t)));
  $('dot').style.transform = `translate(${(t - s.r) / (s.repEnd - s.r) * $('wrap').clientWidth}px,${54 * (1 - v)}px)`;
  $('fill').style.transform = `scaleX(${t / plan.total})`;
  const left = Math.ceil(plan.total - t);
  text('num', `Вправа ${s.ex + 1} з ${plan.n}`); text('left', `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`);
  if (t >= vibAt) { const c = chunk(plan, t); if (c.pattern) buzz(c.pattern); vibAt = t + c.len; }
}
function lead() {
  mode = 'lead'; mark = now(); const s = at(plan, pos);
  text('name', EX[s.next || s.id].name); text('cue', 'Приготуйтеся'); text('sub', String(LEAD));
  lastRep = s.rep; drawCurve(s); $('dot').style.transform = `translate(${(pos - s.r) / (s.repEnd - s.r) * $('wrap').clientWidth}px,54px)`;
  text('num', `Вправа ${s.ex + 1} з ${plan.n}`); const l = Math.ceil(plan.total - pos); text('left', `${l / 60 | 0}:${String(l % 60).padStart(2, '0')}`);
  text('label', 'Pause'); $('end').hidden = true; head(false); awake(true);
}
const see = (id, on) => { $(id).disabled = !on; $(id).style.visibility = on ? '' : 'hidden'; };
const head = (st, mn = false) => { see('oStats', st); see('oMenu', mn); };
const open = () => { $('live').style.visibility = ''; };
function restore() {                                // відкрили застосунок із незавершеним тренуванням
  const p = store.paused;
  if (stale() || !Array.isArray(p.ids) || !p.ids.every(id => EX[id])) { if (p) drop(); return home(); }
  plan = build(p.m, p.ids); ({pos, best, paid} = p); pos = resumeAt(pos); open(); lead(); $('fill').style.transform = `scaleX(${pos / plan.total})`;
  pause(); frame();
}
function start() {
  plan = build(store.min); pos = best = paid = 0; $('fill').style.transform = 'scaleX(0)';
  open();
  lead(); cancelAnimationFrame(raf); frame();
}
// куди повернутися після паузи: виконаний підхід зараховано, перерваний повторюється
function resumeAt(t) {
  let s = at(plan, t);
  if (s.id === 'quick' && !s.next) return plan.segs.findLast(x => x.t <= t && x.b > x.a).t;  // з того самого стискання
  if (s.cue !== REL && !s.next) return s.r;
  if (s.repEnd >= plan.total) return plan.total;
  s = at(plan, s.repEnd);
  return s.next ? s.repEnd : s.t;                   // паузу між вправами теж не повторюємо
}
function pause() {
  let redo = true;
  if (mode === 'run') {
    const t = Math.min(pos + now() - mark, plan.total - .001);
    best = Math.max(best, t); bank(); pos = resumeAt(t); redo = pos <= t;
    if (pos >= plan.total) return finish(true);
    if (pos > best) best = paid = pos;              // пропущений відпочинок не рахуємо в хвилини
    if (!redo) { const s = at(plan, pos); text('name', EX[s.id].name); text('num', `Вправа ${s.ex + 1} з ${plan.n}`); lastRep = s.rep; drawCurve(s); $('dot').style.transform = 'translate(0,54px)'; }
  } else redo = pos < best || at(plan, pos).r < pos;
  mode = 'paused'; buzz(0); bank(); keep(); awake(false); head(true);
  text('cue', 'На паузі'); text('sub', !redo ? 'Далі наступний підхід' : at(plan, pos).id === 'quick' ? 'Продовжите з цього ж місця' : 'Продовжите з початку цього підходу'); text('label', 'Resume'); $('end').hidden = false;
}
function finish(done) {
  cancelAnimationFrame(raf); buzz(0); bank(); drop(); if (done) { credit(0, true); buzz([120, 120, 120]); }
  awake(false); home(done ? 'Готово!' : '');
}
function home(msg) {
  mode = 'idle'; orb(0, BIG); $('live').style.visibility = 'hidden'; $('end').hidden = true; head(true, true);
  text('name', ''); text('cue', msg || ''); text('sub', msg ? 'Сьогодні ' + dur(day().s) : ''); text('label', 'Start');
}
$('go').onclick = () => mode === 'idle' ? start() : mode !== 'paused' ? pause() : stale() ? (drop(), cancelAnimationFrame(raf), home()) : lead();
$('end').onclick = () => finish(false);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'run' || mode === 'lead') pause(); } else if (mode === 'idle') home(); });

/* ---------- Меню і статистика ---------- */
function menu() {
  const m = store.min; text('mins', m + ' хв'); $('less').disabled = m <= MIN; $('vib').checked = store.vib;
  text('desc', `Вправ: ${m}. Утримання: ${holdFor(m)} с. Що довше тренування, то більше вправ і довші утримання (до 10 с).` + (m > 10 ? ' Якщо м’язи втомлюються, краще додати ще одне коротке тренування на день.' : ''));
}
function change(d) { store.min = Math.max(MIN, store.min + d); save(); menu(); home(); }
for (const [id, d] of [['less', -1], ['more', 1]]) {
  let h; const b = $(id), off = () => clearTimeout(h);
  b.onclick = e => { if (e.detail === 0) change(d); };                 // клавіатура й скрінрідер
  b.onpointerdown = () => { change(d); const again = () => { change(d); h = setTimeout(again, 110); }; h = setTimeout(again, 450); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = off; b.oncontextmenu = e => e.preventDefault();
}
$('vib').onchange = () => { store.vib = $('vib').checked; save(); if (store.vib) buzz(80); };
$('list').innerHTML = Object.values(EX).map(e => `<li><strong>${e.name}</strong><br><span class="mut">${e.info}</span></li>`).join('');
function stats() {
  const days = Array.from({length: 14}, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return [d, day(d)]; });
  const top = Math.max(60, ...days.map(x => x[1].s)), week = days.slice(7).reduce((s, x) => s + x[1].s, 0);
  text('sum', `Сьогодні ${dur(day().s)}, за 7 днів ${dur(week)}`);
  $('bars').innerHTML = days.map(([d, x]) => `<div class="${x.n >= GOAL ? 'ok' : x.s ? '' : 'none'}" role="img" aria-label="${d.toLocaleDateString('uk', {day: 'numeric', month: 'long'})}: ${dur(x.s)}, завершено тренувань: ${x.n}">${x.s ? Math.max(1, Math.round(x.s / 60)) : ''}<i style="height:${Math.max(3, x.s / top * 120)}px"></i>${d.getDate()}</div>`).join('');
}
$('oMenu').onclick = () => { menu(); $('menu').showModal(); };
$('oStats').onclick = () => { stats(); $('stats').showModal(); };
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }));

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
restore();
