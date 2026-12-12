'use strict';
/* Макет дашборда «Бегимот · аналитика». Данные — data.js (выдуманные). */

const $ = s => document.querySelector(s);
const fmt = (x, d = 0) => x == null || isNaN(x) ? '—' : Number(x).toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });
const fmtPct = (x, d = 0) => x == null || isNaN(x) ? '—' : fmt(x, d) + ' %';
const div = (a, b) => (a == null || b == null || !b) ? null : a / b;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k, def) { try { return JSON.parse(localStorage.getItem('bgm.' + k)) ?? def; } catch { return def; } },
  set(k, v) { try { localStorage.setItem('bgm.' + k, JSON.stringify(v)); } catch {} },
};

/* Иконки: один набор, контур 1.75, 24×24 */
const ICONS = {
  home: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  cabinets: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  managers: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 15.2c1.9.6 3.1 2.2 3.5 4.8"/>',
  talks: '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  messengers: '<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.5 8.5 0 1 1 21 11.5z"/>',
  plan: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  alerts: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  changes: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  send: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  terminal: '<path d="m4 17 6-6-6-6M12 19h8"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  tup: '<path d="M12 5l8 12H4z" fill="currentColor" stroke="none"/>',
  tdown: '<path d="M12 19 4 7h16z" fill="currentColor" stroke="none"/>',
};
const icon = (n, size = 16, cls = '') => `<svg class="i ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;

function logo(item, lg) {
  const cls = lg ? ' lg' : '';
  if (item.logo) return `<span class="logo${cls}" style="--m:url(assets/logos/${item.logo}.svg);--c:${item.brand}" role="img" aria-label="${esc(item.name)}"></span>`;
  return `<span class="mono${cls}" style="--c:${item.brand}" aria-hidden="true">${item.mono || item.name[0]}</span>`;
}

/* ---------- Состояние и фильтры ---------- */
const PERIODS = [['y', 'Вчера'], ['7', '7 дней'], ['14', '14 дней'], ['30', '30 дней'], ['dec', 'Декабрь'], ['nov', 'Ноябрь'], ['all', '01.11–10.12']];
const state = Object.assign({
  page: 'home', period: '14', site: 'all', src: SOURCES.map(s => s.k), cab: 'all', mgr: 'all',
  cur: 'crm', grp: 'day', mode: 'n', cut: 'Источник', selMgr: 'm1', openCabs: [], sort: null,
}, store.get('state', {}));
state.page = (location.hash.replace('#/', '') || state.page);
const save = () => store.set('state', { period: state.period, site: state.site, src: state.src, cab: state.cab, mgr: state.mgr, cur: state.cur, grp: state.grp, mode: state.mode, cut: state.cut, selMgr: state.selMgr });

function rangeIdx(p = state.period) {
  const n = DAYS.length;
  if (p === 'y') return [n - 1];
  if (p === 'dec') return DAYS.map((d, i) => d >= '2026-12-01' ? i : -1).filter(i => i >= 0);
  if (p === 'nov') return DAYS.map((d, i) => d < '2026-12-01' ? i : -1).filter(i => i >= 0);
  if (p === 'all') return DAYS.map((_, i) => i);
  const k = +p; return [...Array(k)].map((_, j) => n - k + j);
}
function prevIdx() {
  const I = rangeIdx(); const a = I[0] - I.length;
  return a < 0 ? null : I.map((_, j) => a + j);
}
const TRAFFIC_KEYS = new Set(['cost', 'impr', 'clicks', 'visits', 'qs', 'contacts', 'siteLeads']);

function pass(r, ex = {}) {
  const site = ex.site ?? state.site, srcs = ex.src ? [ex.src] : state.src, cab = ex.cab ?? state.cab, mgr = ex.mgr ?? state.mgr;
  if (site !== 'all' && r.site !== site && r.site !== 'both') return false;
  if (!srcs.includes(r.src)) return false;
  if (cab !== 'all' && r.cab !== cab) return false;
  if (r.mgr && mgr !== 'all' && r.mgr !== mgr) return false;
  return true;
}
// Сумма показателя по набору дней. null = нет данных (а не ноль).
function sum(key, idx, ex = {}) {
  if (!idx) return null;
  const set = new Set(idx.map(i => DAYS[i]));
  if (TRAFFIC_KEYS.has(key)) {
    if ((ex.mgr ?? state.mgr) !== 'all') return null; // расход не делится по менеджерам
    let s = 0, any = false;
    for (const r of TRAFFIC) if (set.has(r.d) && pass(r, ex) && r[key] != null) { s += r[key]; any = true; }
    return any ? s : null;
  }
  let s = 0, any = false;
  for (const r of LEADS) if (set.has(r.d) && pass(r, ex)) { s += r[key]; any = true; }
  return any ? s : null;
}

/* ---------- Каркас ---------- */
const NAV = [
  ['home', 'Главная'], ['cabinets', 'Кабинеты'], ['managers', 'Менеджеры'], ['talks', 'Разговоры и скрипт'],
  ['messengers', 'Мессенджеры и задачи'], ['plan', 'План / факт'], ['changes', 'Изменения'], ['alerts', 'Тревоги'], 'sep', ['settings', 'Настройки'],
];
function renderNav() {
  $('#nav').innerHTML = NAV.map(n => n === 'sep' ? '<div class="sep"></div>' :
    `<a href="#/${n[0]}" class="${state.page === n[0] ? 'on' : ''}"${state.page === n[0] ? ' aria-current="page"' : ''}>${icon(n[0], 18)}${n[1]}${n[0] === 'alerts' ? `<span class="badge">${ALERTS().filter(a => a.sev === 'crit').length}</span>` : ''}</a>`).join('');
}
function renderFilters() {
  const opt = (arr, v) => arr.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('');
  $('#filters').innerHTML = `
    <select id="fPer" title="Период">${opt(PERIODS, state.period)}</select>
    <select id="fSite" title="Сайт">${opt([['all', 'Оба сайта'], ['epictechno', 'epictechno.by'], ['begimotti', 'begimotti.by']], state.site)}</select>
    <select id="fCab" title="Кабинет">${opt([['all', 'Все кабинеты'], ...CABS.filter(c => c.src !== 'none').map(c => [c.id, SRC[c.src].name + ' · ' + c.name])], state.cab)}</select>
    <select id="fMgr" title="Менеджер">${opt([['all', 'Все менеджеры'], ...MGRS.map(m => [m.id, m.name])], state.mgr)}</select>
    <button class="btn ghost sm" id="fReset">Сбросить</button>`;
  $('#fPer').onchange = e => { state.period = e.target.value; render(); };
  $('#fSite').onchange = e => { state.site = e.target.value; render(); };
  $('#fCab').onchange = e => { state.cab = e.target.value; render(); };
  $('#fMgr').onchange = e => { state.mgr = e.target.value; if (e.target.value !== 'all') state.selMgr = e.target.value; render(); };
  $('#fReset').onclick = () => { Object.assign(state, { period: '14', site: 'all', src: SOURCES.map(s => s.k), cab: 'all', mgr: 'all' }); render(); };
  $('#chips').innerHTML = SOURCES.map(s => `<button class="chip ${state.src.includes(s.k) ? 'on' : ''}" data-src="${s.k}">${logo(s)}${s.name}<i class="sw" style="background:${s.color}"></i></button>`).join('')
    + `<details class="info"><summary aria-label="Оговорки по данным">${icon('info', 15)}<span>о данных</span></summary><div class="pop">Google и TikTok — из USD по курсу 3,1 (допущение).<br>Шаги квиза собираются с 19.11.<br>Расход TikTok и Facebook по API — после токенов, пока вручную.<br>Все цифры в макете выдуманы.</div></details>`;
  document.querySelectorAll('#chips .chip').forEach(b => b.onclick = e => {
    const k = b.dataset.src;
    if (e.shiftKey || e.ctrlKey) state.src = [k];
    else state.src = state.src.includes(k) ? state.src.filter(x => x !== k) : [...state.src, k];
    if (!state.src.length) state.src = [k];
    render();
  });
}

let charts = [];
function chart(el, cfg) { const c = new Chart(el, cfg); charts.push(c); return c; }
Chart.defaults.font.family = '"Segoe UI", system-ui, Arial, sans-serif';
Chart.defaults.font.size = 11;
Chart.defaults.color = '#666666';
Chart.defaults.plugins.tooltip.backgroundColor = '#1f2329';
Chart.defaults.plugins.tooltip.padding = 8;
Chart.defaults.plugins.tooltip.boxPadding = 4;
const gridColor = 'rgba(0,0,0,.06)';
// Метки изменений из журнала: пунктир по дате + номер записи
Chart.register({ id: 'chMarks', afterDatasetsDraw(c, a, o) {
  const list = o && o.list; if (!list || !list.length) return;
  const { ctx, chartArea: ar, scales: { x } } = c, byI = {};
  list.forEach(m => { const i = c.data.labels.indexOf(m.label); if (i >= 0) (byI[i] = byI[i] || []).push(m.id); });
  ctx.save(); ctx.font = '600 10.5px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
  const rowEnd = [-1e9, -1e9];
  for (const [i, ids] of Object.entries(byI)) {
    const px = x.getPixelForValue(+i), txt = '№' + ids.join(', '), w = ctx.measureText(txt).width;
    const row = px - w / 2 > rowEnd[0] + 4 ? 0 : 1; rowEnd[row] = px + w / 2;
    ctx.setLineDash([3, 3]); ctx.strokeStyle = '#6c6a65'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, ar.top + 4 - row * 13); ctx.lineTo(px, ar.bottom); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = '#191919'; ctx.fillText(txt, px, ar.top - 4 - row * 13);
  }
  ctx.restore();
} });

function render() {
  charts.forEach(c => c.destroy()); charts = [];
  renderNav(); renderFilters();
  const page = PAGES[state.page] || PAGES.home;
  $('#main').innerHTML = '';
  page($('#main'));
  save();
  window.Agent && Agent.sync();
}
window.addEventListener('hashchange', () => { state.page = location.hash.replace('#/', '') || 'home'; render(); $('#main').scrollTop = 0; window.scrollTo(0, 0); });
function go(page) { if (location.hash !== '#/' + page) location.hash = '#/' + page; else render(); }

/* ---------- Тревоги и советы ---------- */
function ALERTS() {
  const R = REG();
  return [
    { sev: 'crit', t: '09:02', text: '4 лида ждут звонка дольше ' + R.firstCall + ' мин (два — дорогие: ПК 6 150 BYN)', act: ['managers', 'Открыть'], rule: 'Лид без звонка > ' + R.firstCall + ' мин' },
    { sev: 'crit', t: '08:40', text: 'Google · GG-BEGiMOT: денег на 2 дня при текущем темпе', act: ['cabinets', 'Кабинеты'], rule: 'Баланс < 3 дней' },
    { sev: 'serious', t: '08:40', text: 'Менеджер 3: «не берёт трубку» после одной попытки — 48 % (регламент: ' + R.attempts + ' попытки)', act: ['managers', 'Открыть'], rule: 'НБТ после 1 попытки > ' + R.nbt1 + ' %' },
    { sev: 'serious', t: 'вчера', text: 'TikTok: доля мусора 58 % за 7 дней (было 44 %)', act: ['cabinets', 'Кабинеты'], rule: 'Мусор > 50 %' },
    { sev: 'warn', t: 'вчера', text: 'Сайт: «дошли до телефона → заявка» упало до 16 % (неделей раньше 21 %)', act: ['home', 'Воронка'], rule: 'Конверсия этапа −20 % к прошлой неделе' },
    { sev: 'warn', t: 'вчера', text: '«Упущенные горячие»: 4 хороших по разговору ушли в «Отказ»/«СПАМ» без следующего шага', act: ['talks', 'Разбор'], rule: 'Хороший → отказ без звонка' },
    { sev: 'warn', t: '10.12', text: 'Баланс Яндекс Директа не виден по API (кабинеты через агентство)', act: ['settings', 'Варианты'], rule: 'Нет данных' },
  ];
}
const SEV = { crit: 'Критично', serious: 'Серьёзно', warn: 'Внимание' };
const ADVICE = [
  'Обзвонить 4 ждущих лида: сначала два ПК (#91 488, #91 491) — Менеджер 1 свободен до 10:30.',
  'Пополнить Google · GG-BEGiMOT до пятницы: при расходе ≈105 BYN/день денег на 2 дня.',
  'Менеджеру 3 — разобрать с РОПом 3 звонка без платежа в месяц: у него «назвал платёж» 52 % против 66 % у команды.',
];
function alertHTML(a) {
  return `<div class="alert ${a.sev}"><span class="st">${SEV[a.sev]}</span><span class="grow">${esc(a.text)}</span><a data-go="${a.act[0]}">${a.act[1]} →</a></div>`;
}
function bindGo(root) { root.querySelectorAll('[data-go]').forEach(a => a.onclick = () => go(a.dataset.go)); root.querySelectorAll('[data-ask]').forEach(a => a.onclick = () => window.Agent && Agent.ask(a.dataset.ask)); }

/* ---------- Регламент ---------- */
const REG_DEF = { firstCall: 15, firstCallVip: 5, attempts: 3, hours: '9–21', rework: 24, script: 80, nbt1: 30, reach: 65 };
const REG = () => Object.assign({}, REG_DEF, store.get('reg', {}));

/* ---------- Воронка ---------- */
const BL = [
  { n: 'Трафик', s: [['cost', 'Расход, BYN'], ['clicks', 'Клики'], ['visits', 'Визиты', 'clicks']] },
  { n: 'Сайт', s: [['qs', 'Начали квиз', 'visits'], ['contacts', 'Дошли до телефона', 'qs'], ['siteLeads', 'Заявка на сайте', 'contacts']] },
  { n: 'Менеджеры', s: [['crm', 'Лид в CRM'], ['clean', 'Чистый', 'crm'], ['reached', 'Дозвон', 'clean']] },
  { n: 'Продажи', s: [['qual', 'Квал', 'reached'], ['won', 'Передано в доставку', 'qual'], ['sold', 'Доставлено', 'won']] },
];
const PREV = {}, NAME = {};
BL.forEach(b => b.s.forEach(x => { PREV[x[0]] = x[2] || null; NAME[x[0]] = x[1]; }));

function groupsOf(I) {
  const out = [], gi = {};
  for (const i of I) {
    const d = DAYS[i]; let k;
    if (state.grp === 'day') k = d.slice(8) + '.' + d.slice(5, 7);
    else if (state.grp === 'month') k = d.slice(5, 7) === '11' ? 'Ноябрь' : 'Декабрь';
    else { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); const s = t.toISOString(); k = 'нед. ' + s.slice(8, 10) + '.' + s.slice(5, 7); }
    if (!(k in gi)) { gi[k] = out.length; out.push({ k, idx: [] }); }
    out[gi[k]].idx.push(i);
  }
  return out;
}

const PAGES = {};
const ALERT_LBL = new Set((typeof ALERT_DAYS !== 'undefined' ? ALERT_DAYS : []).map(d => d.slice(8) + '.' + d.slice(5, 7)));

PAGES.home = root => {
  const I = rangeIdx(), P = prevIdx();
  const al = ALERTS();
  root.insertAdjacentHTML('beforeend', `
    <h1 class="sr-only">Главная</h1>
    <div class="strip">
      <div class="card"><div class="toolbar" style="margin:0 0 4px"><h2 style="margin:0">Что горит</h2><a class="small" style="color:var(--accent);cursor:pointer" data-go="alerts">все тревоги (${al.length}) →</a></div>${al.slice(0, 3).map(alertHTML).join('')}</div>
      <div class="card"><div class="toolbar" style="margin:0 0 4px"><h2 style="margin:0">Советы агента на сегодня</h2><a class="small" style="color:var(--accent);cursor:pointer" data-ask="почему так и что делать сегодня?">спросить →</a></div>
        ${ADVICE.map((a, i) => `<div class="advice"><span class="n">${i + 1}</span><span>${esc(a)}</span></div>`).join('')}</div>
    </div>
    <div class="kpis" id="kpis"></div>
    <div class="funnel" id="fun"></div>
    <div class="card"><div class="toolbar"><div id="dh"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><div class="seg" id="sGrp"></div><div class="seg" id="sMode"></div></div></div>
      <div class="grid g-main"><div><div class="chart-box"><canvas id="ch"></canvas></div><div class="legend" id="leg"></div><div class="caveat" id="chCav"></div></div><div id="cut"></div></div>
    </div>
    <h2 class="mt" style="margin-top:18px">Разделы</h2>
    <div class="tiles" id="tiles"></div>`);
  bindGo(root);

  // KPI
  const F = [
    ['Расход, BYN', X => sum('cost', X), false],
    ['Лиды в CRM', X => sum('crm', X), true],
    ['Цена лида, BYN', X => div(sum('cost', X), sum('crm', X)), false],
    ['Квалы', X => sum('qual', X), true],
    ['Продажи', X => sum('sold', X), true],
    ['Цена продажи, BYN', X => div(sum('cost', X), sum('sold', X)), false],
  ];
  $('#kpis').innerHTML = F.map(([n, f, good]) => {
    const a = f(I), b = P ? f(P) : null; let d = '<div class="d muted">нет прошлого периода</div>';
    if (a != null && b) { const ch = (a / b - 1) * 100, better = good ? ch >= 0 : ch <= 0, arrow = icon(ch >= 0 ? 'tup' : 'tdown', 10);
      d = Math.abs(ch) < 0.5 ? '<div class="d muted">≈ как в прошлом периоде</div>' : `<div class="d ${better ? 'up' : 'down'}">${arrow} ${ch > 0 ? '+' : ''}${fmt(ch)} % к прошлому</div>`; }
    else if (a == null) d = '<div class="d muted">не делится по менеджерам</div>';
    return `<div class="kpi"><div class="l">${n}</div><div class="v num">${fmt(a)}</div>${d}</div>`;
  }).join('');

  // Воронка
  const H = [236, 202, 170, 140, 112], FILL = ['#e8f1fc', '#cce3fd', '#b6d5f8', '#9dc8f7'];
  $('#fun').innerHTML = BL.map((b, i) => {
    const hl = H[i], hr = H[i + 1];
    const rows = b.s.map(([k, n, p]) => {
      const v = sum(k, I), pv = p ? sum(p, I) : null; const c = div(v, pv);
      return `<div class="frow${k === state.cur ? ' sel' : ''}" data-k="${k}" tabindex="0" role="button" aria-pressed="${k === state.cur}"><div class="n">${n}</div><div class="v num">${fmt(v)}${c != null ? ` <span>${fmt(c * 100, c < .1 ? 1 : 0)} %</span>` : ''}</div></div>`;
    }).join('');
    return `<div class="fstage"><svg viewBox="0 0 100 236" preserveAspectRatio="none"><polygon points="0,${(236 - hl) / 2} 100,${(236 - hr) / 2} 100,${(236 + hr) / 2} 0,${(236 + hl) / 2}" fill="${FILL[i]}"/></svg><div class="in"><div class="t">${i + 1}. ${b.n}</div>${rows}</div></div>`;
  }).join('');
  root.querySelectorAll('.frow').forEach(r => r.onclick = () => { state.cur = r.dataset.k; if (!PREV[state.cur] && state.mode === 'p') state.mode = 'n'; render(); });

  // Детализация
  const cur = state.cur, v = sum(cur, I), p = PREV[cur], pv = p ? sum(p, I) : null, cost = sum('cost', I);
  $('#dh').innerHTML = `<b>${NAME[cur]}</b>: <span class="num">${fmt(v)}</span>` + (pv && v != null ? ` · ${fmt(v / pv * 100, 1)} % от «${NAME[p]}»` : '') + (cur !== 'cost' && v && cost ? ` · ${fmt(cost / v)} BYN за штуку` : '');
  $('#sGrp').innerHTML = [['day', 'По дням'], ['week', 'По неделям'], ['month', 'По месяцам']].map(([g, n]) => `<button data-g="${g}" class="${state.grp === g ? 'on' : ''}">${n}</button>`).join('');
  $('#sMode').innerHTML = `<button data-m="n" class="${state.mode === 'n' ? 'on' : ''}">Штуки</button><button data-m="p" class="${state.mode === 'p' ? 'on' : ''}" ${p ? '' : 'disabled title="У первой подстадии нет предыдущей"'}>Конверсия</button>`;
  root.querySelectorAll('#sGrp button').forEach(b => b.onclick = () => { state.grp = b.dataset.g; render(); });
  root.querySelectorAll('#sMode button').forEach(b => b.onclick = () => { state.mode = b.dataset.m; render(); });

  const G = groupsOf(I);
  let ds;
  if (state.mode === 'n') {
    ds = SOURCES.filter(s => state.src.includes(s.k)).map(s => ({
      label: s.name, data: G.map(g => { const x = sum(cur, g.idx, { src: s.k }); return x == null ? null : x < 20 ? +x.toFixed(1) : Math.round(x); }),
      backgroundColor: s.color, borderColor: '#fff', borderWidth: { top: 2 }, borderRadius: 3, borderSkipped: 'bottom', stack: 'a', maxBarThickness: 28,
    })).filter(d => d.data.some(x => x != null));
    if (ds.length && P && P.length === I.length) {
      const GP = groupsOf(P);
      ds.push({ type: 'line', label: 'Прошлый период', stack: 'prev', data: G.map((g, gi) => { const pg = GP[gi]; if (!pg) return null; const x = state.src.reduce((a, k) => a + (sum(cur, pg.idx, { src: k }) || 0), 0); return x < 20 ? +x.toFixed(1) : Math.round(x); }),
        borderColor: '#8a8a8a', backgroundColor: '#8a8a8a', borderDash: [4, 4], borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 3, tension: .25, order: -1 });
    }
    if (ds.length && ['qual', 'sold'].includes(cur) && state.mgr === 'all') {
      const pl = getPlan(), tot = MGRS.reduce((a, m) => a + (+(pl.mgr[m.id] || {})[cur] || 0), 0), perDay = tot / DEC_DAYS;
      if (tot) ds.push({ type: 'line', label: 'План', stack: 'plan', data: G.map(g => +(perDay * g.idx.length).toFixed(1)), borderColor: '#191919', backgroundColor: '#191919', borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 3, stepped: 'middle', order: -2 });
    }
  } else {
    ds = [{ type: 'line', label: 'Конверсия, %', data: G.map(g => { const a = sum(cur, g.idx), b = sum(p, g.idx); return a != null && b ? +(a / b * 100).toFixed(1) : null; }), borderColor: '#1b64be', backgroundColor: '#1b64be', borderWidth: 2, tension: .3, pointRadius: 3, pointHoverRadius: 5 }];
  }
  if (!ds.length) {
    $('#ch').parentElement.innerHTML = `<div class="notice info" style="margin:40px 20px">«${NAME[cur]}» не делится по менеджерам: расход и трафик есть только по кабинетам. Снимите фильтр менеджера или выберите стадию «Менеджеры» / «Продажи».</div>`;
  } else {
    chart($('#ch'), { type: 'bar', data: { labels: G.map(g => g.k), datasets: ds }, options: {
      responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: 28 } },
      plugins: { chMarks: { list: state.grp === 'day' ? changeMarks() : [] }, legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmt(c.parsed.y, state.mode === 'p' || Math.abs(c.parsed.y) < 20 ? 1 : 0)}${state.mode === 'p' ? ' %' : ''}`, footer: items => { const b = items.filter(x => x.dataset.type !== 'line'); return state.mode === 'n' && b.length > 1 ? 'Всего: ' + fmt(b.reduce((s, x) => s + (x.parsed.y || 0), 0)) : ''; } } } },
      scales: { x: { stacked: true, grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, color: c => state.grp === 'day' && ALERT_LBL.has(G[c.index] && G[c.index].k) ? '#a32122' : '#666666', font: c => ({ weight: state.grp === 'day' && ALERT_LBL.has(G[c.index] && G[c.index].k) ? '700' : '400' }) } }, y: { stacked: state.mode === 'n', grid: { color: gridColor }, border: { display: false }, ticks: { callback: x => fmt(x) } } },
    } });
    $('#leg').innerHTML = state.mode === 'n' ? ds.map(d => d.type === 'line' ? `<span><i class="ln${d.borderDash ? ' dash' : ''}" style="border-color:${d.borderColor}"></i>${d.label}</span>` : `<span><i style="background:${d.backgroundColor}"></i>${d.label}</span>`).join('') + (state.grp === 'day' ? '<span><b style="color:#a32122">дата красным</b> — день с тревогой</span>' : '') : `<span>Доля «${NAME[cur]}» от «${NAME[p]}»</span>`;
  }
  $('#chCav').innerHTML = (['qs', 'contacts'].includes(cur) ? 'Шаги квиза собираются с 19.11 — раньше «нет данных», а не ноль. ' : (cur === 'cost' ? 'Google и TikTok — из USD по курсу 3,1 (допущение). ' : ''))
    + (state.grp === 'day' && changeMarks().length ? 'Пунктир — изменения из журнала (<a data-go="changes">раздел «Изменения»</a>).' : '');
  bindGo($('#chCav'));

  // Разрез
  const CUTS = ['Источник', 'Кабинет', 'Менеджер', 'Товар', 'Устройство'];
  let rows;
  if (state.cut === 'Источник') rows = SOURCES.filter(s => state.src.includes(s.k)).map(s => ({ name: s.name, ic: logo(s), v: sum(cur, I, { src: s.k }), color: s.color, act: () => { state.src = [s.k]; render(); } }));
  else if (state.cut === 'Кабинет') rows = CABS.filter(c => state.src.includes(c.src)).map(c => ({ name: c.name, ic: logo(SRC[c.src]), v: sum(cur, I, { cab: c.id }), color: SRC[c.src].color, act: () => { if (c.src !== 'none') { state.cab = c.id; render(); } } }));
  else if (state.cut === 'Менеджер') rows = MGRS.map(m => ({ name: m.name, ic: '', v: TRAFFIC_KEYS.has(cur) ? null : sum(cur, I, { mgr: m.id }), color: '#257de0', act: () => { state.mgr = m.id; state.selMgr = m.id; render(); } }));
  else rows = (state.cut === 'Товар' ? PRODUCTS : DEVICES).map(([n, sh]) => ({ name: n, ic: '', v: v == null ? null : v * sh, color: '#257de0' }));
  rows.sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
  const mx = Math.max(...rows.map(r => r.v || 0), 1), tot = rows.reduce((s, r) => s + (r.v || 0), 0);
  $('#cut').innerHTML = `<div class="small muted" style="margin-bottom:6px">Разрез «${NAME[cur]}»</div><div class="seg" id="sCut" style="margin-bottom:10px;flex-wrap:wrap">${CUTS.map(c => `<button class="${c === state.cut ? 'on' : ''}">${c}</button>`).join('')}</div>`
    + rows.map((r, i) => `<div class="cutrow" data-i="${i}" ${r.act ? 'tabindex="0" role="button"' : ''} title="${r.act ? 'Клик — фильтр на всю страницу' : ''}"><span class="nm">${r.ic}${esc(r.name)}</span><div class="bar"><i style="width:${(r.v || 0) / mx * 100}%;background:${r.color}"></i></div><span class="num" style="text-align:right">${fmt(r.v)}<span class="small muted">${r.v != null && tot ? ' ' + fmt(r.v / tot * 100) + '%' : ''}</span></span></div>`).join('')
    + (state.cut === 'Товар' || state.cut === 'Устройство' ? '<div class="caveat">Товар и устройство — по странице заявки и Метрике.</div>' : '')
    + (state.cut === 'Менеджер' && TRAFFIC_KEYS.has(cur) ? '<div class="caveat">Расход и трафик не делятся по менеджерам.</div>' : '');
  root.querySelectorAll('#sCut button').forEach(b => b.onclick = () => { state.cut = b.textContent; render(); });
  root.querySelectorAll('.cutrow').forEach(el => el.onclick = () => { const r = rows[+el.dataset.i]; r.act && r.act(); });

  // Плитки разделов
  const mg = managerRows();
  const worstScript = [...mg].sort((a, b) => a.script - b.script)[0];
  const T = [
    ['managers', 'Менеджеры', `${fmt(mg.reduce((s, m) => s + m.le15 * m.leads, 0) / Math.max(1, mg.reduce((s, m) => s + m.leads, 0)))} % звонков за ${REG().firstCall} мин`, 'ночью 9 %'],
    ['talks', 'Разговоры и скрипт', `${worstScript.name}: скрипт ${fmt(worstScript.script)} %`, `цель ${REG().script} %`],
    ['cabinets', 'Кабинеты', 'GG-BEGiMOT: 2 дня денег', 'Яндекс: баланс не виден'],
    ['messengers', 'Мессенджеры и задачи', '31 чат Viber без ответа', '19 просроченных задач'],
    ['plan', 'План / факт', `продажи: ${fmt(planSummary().pct)} % плана`, `прогноз на 31.12 — ${fmt(planSummary().fc)}`],
    ['talks', 'Голос клиента', '«дорого» 31 %', 'отработано 38 %'],
  ];
  $('#tiles').innerHTML = T.map(([pg, l, v, s]) => `<div class="tile" data-go="${pg}" tabindex="0" role="link"><div class="l">${l}${icon('right', 14)}</div><div class="v">${v}</div><div class="small muted">${s}</div></div>`).join('');
  bindGo($('#tiles'));
};

/* ---------- Кабинеты ---------- */
function cabStats(c, I) {
  const ex = { cab: c.id, src: c.src, mgr: 'all' };
  const o = {}; ['cost', 'clicks', 'visits', 'siteLeads', 'crm', 'clean', 'qual', 'sold', 'revenue'].forEach(k => o[k] = sum(k, I, ex));
  return o;
}
function sumStats(list) { const o = {}; ['cost', 'clicks', 'visits', 'siteLeads', 'crm', 'clean', 'qual', 'sold', 'revenue'].forEach(k => { const xs = list.map(x => x[k]).filter(x => x != null); o[k] = xs.length ? xs.reduce((a, b) => a + b, 0) : null; }); return o; }
function statCells(o) {
  return `<td>${fmt(o.cost)}</td><td>${fmt(o.clicks)}</td><td>${fmt(o.visits)}</td><td>${fmt(o.siteLeads)}</td><td>${fmt(o.crm)}</td><td>${fmtPct(div(o.clean, o.crm) * 100)}</td><td>${fmt(o.qual)}</td><td>${fmt(o.sold, 1)}</td><td>${fmt(div(o.cost, o.crm), 1)}</td><td>${fmt(div(o.cost, o.qual))}</td><td>${fmt(div(o.cost, o.sold))}</td><td>${fmt(o.revenue)}</td>`;
}
PAGES.cabinets = root => {
  const I = rangeIdx();
  const apiPill = c => c.api === 'ok' ? '<span class="pill ok">API</span>' : c.api === 'token' ? '<span class="pill need" title="Расход по API после токена">нужен токен</span>' : '';
  const balCell = c => c.src === 'yandex' ? '<span class="pill no" title="Субклиенты агентства — по API не виден">не виден</span>' : c.bal == null ? '—' : `<span class="${c.bal <= 3 ? 'bad' : ''}">${c.bal} дн.</span>`;
  let body = '', all = [];
  for (const s of SOURCES.filter(s => state.src.includes(s.k))) {
    const cabs = CABS.filter(c => c.src === s.k && (state.site === 'all' || c.site === state.site || c.site === 'both') && (state.cab === 'all' || c.id === state.cab));
    if (!cabs.length) continue;
    const st = cabs.map(c => cabStats(c, I)); all.push(...st);
    body += `<tr class="group"><td><span class="namecell">${logo(s)}${s.name}</span></td>${statCells(sumStats(st))}<td></td></tr>`;
    cabs.forEach((c, i) => {
      const open = state.openCabs.includes(c.id);
      body += `<tr class="click" data-cab="${c.id}" tabindex="0" aria-expanded="${open}"><td><span class="namecell"><span class="caret">${c.camps.length ? icon(open ? 'down' : 'right', 14) : ''}</span>${esc(c.name)} <span class="small muted">${c.site === 'both' ? '' : c.site}</span> ${apiPill(c)}</span></td>${statCells(st[i])}<td>${balCell(c)}</td></tr>`;
      if (open) c.camps.forEach(([n, sh], j) => {
        const k = .75 + ((j * 37) % 50) / 100; // кампании различаются по качеству
        const o = {}; for (const key in st[i]) o[key] = st[i][key] == null ? null : st[i][key] * sh * (['cost', 'clicks', 'visits'].includes(key) ? 1 : k);
        body += `<tr class="sub"><td>${esc(n)}</td>${statCells(o)}<td></td></tr>`;
      });
    });
  }
  const tot = sumStats(all);
  root.insertAdjacentHTML('beforeend', `
    <h1>Кабинеты</h1><p class="sub">Расход и воронка по каждому кабинету, суммарно по площадкам и всего. Клик по кабинету раскрывает кампании.</p>
    <div class="card"><div class="tbl-wrap"><table class="cabt">
      <thead><tr><th class="nosort">Кабинет</th><th>Расход, BYN</th><th>Клики</th><th>Визиты</th><th>Заявки на сайте</th><th>Лиды CRM</th><th>Чистые</th><th>Квалы</th><th>Продажи</th><th>Цена лида</th><th>Цена квала</th><th>Цена продажи</th><th>Выручка, BYN</th><th>Баланс</th></tr></thead>
      <tbody>${body || `<tr><td colspan="14"><div class="empty">Под выбранные фильтры не попал ни один кабинет. <button class="btn sm" data-reset>Сбросить фильтры</button></div></td></tr>`}${body ? `<tr class="total"><td>Всего</td>${statCells(tot)}<td></td></tr>` : ''}</tbody></table></div>
      <div class="caveat">Лиды, квалы и продажи — по Битриксу (канал по UTM), конверсии кабинетов — только сигнал. «Без меток» — лиды без UTM, расхода нет. Баланс Яндекс Директа не виден: кабинеты — субклиенты агентства.</div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><h2>Цена лида по кабинетам, BYN</h2><div class="chart-box sm"><canvas id="cpl"></canvas></div><div class="caveat">Пунктир — средняя по всем кабинетам.</div></div>
      <div class="card"><h2>Цена продажи по кабинетам, BYN</h2><div class="chart-box sm"><canvas id="cps"></canvas></div><div class="caveat">Продаж мало — цена прыгает; смотреть за 30+ дней.</div></div>
    </div>`);
  root.querySelectorAll('[data-reset]').forEach(b => b.onclick = () => $('#fReset').click());
  root.querySelectorAll('tr[data-cab]').forEach(tr => tr.onclick = () => { const id = tr.dataset.cab; state.openCabs = state.openCabs.includes(id) ? state.openCabs.filter(x => x !== id) : [...state.openCabs, id]; render(); });
  const cabs = CABS.filter(c => c.src !== 'none' && state.src.includes(c.src));
  const mk = (el, f, avg) => {
    const vals = cabs.map(c => { const s = cabStats(c, I); return f(s); });
    chart(el, { type: 'bar', data: { labels: cabs.map(c => c.name), datasets: [{ data: vals.map(x => x == null ? null : Math.round(x)), backgroundColor: cabs.map(c => SRC[c.src].color), borderRadius: 4, maxBarThickness: 18 }] },
      options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + fmt(c.parsed.x) + ' BYN' } } },
        scales: { x: { grid: { color: gridColor }, border: { display: false } }, y: { grid: { display: false } } } },
      plugins: [{ id: 'avg', afterDatasetsDraw(ch) { if (avg == null) return; const x = ch.scales.x.getPixelForValue(avg), a = ch.chartArea, g = ch.ctx; g.save(); g.setLineDash([4, 4]); g.strokeStyle = '#191919'; g.beginPath(); g.moveTo(x, a.top); g.lineTo(x, a.bottom); g.stroke(); g.restore(); } }] });
  };
  mk($('#cpl'), s => div(s.cost, s.crm), div(tot.cost, tot.crm));
  mk($('#cps'), s => div(s.cost, s.sold), div(tot.cost, tot.sold));
};

/* ---------- Менеджеры ---------- */
function managerRows(I = rangeIdx()) {
  const days = I.length;
  return MGRS.map(m => {
    const ex = { mgr: m.id };
    const leads = sum('crm', I, ex) || 0, clean = sum('clean', I, ex) || 0, reached = sum('reached', I, ex) || 0;
    const sc = Object.values(m.script); const script = sc.reduce((a, b) => a + b, 0) / sc.length;
    return { id: m.id, name: m.name, leads, perDay: leads / days, calls: sum('calls', I, ex), talk: sum('talkMin', I, ex), first: m.first, p90: m.p90, le15: m.le15, night15: m.night15,
      reach: reached / Math.max(1, clean) * 100, att: m.att, nbt1: m.nbt1, script, qual: sum('qual', I, ex), won: sum('won', I, ex), sold: sum('sold', I, ex), revenue: sum('revenue', I, ex) };
  });
}
PAGES.managers = root => {
  const R = REG(), I = rangeIdx(), rows = managerRows(I);
  const plan = getPlan();
  const cls = (v, good, bad, inv) => inv ? (v <= good ? 'ok' : v >= bad ? 'bad' : 'mid') : (v >= good ? 'ok' : v <= bad ? 'bad' : 'mid');
  const sel = MGR[state.selMgr] ? state.selMgr : 'm1';
  root.insertAdjacentHTML('beforeend', `
    <h1>Менеджеры</h1><p class="sub">Цветом — отклонение от регламента (Настройки). Видят только владелец и РОП. Клик по строке — карточка менеджера.</p>
    <div class="card"><div class="tbl-wrap"><table class="mgrt"><thead><tr>
      <th class="nosort">Менеджер</th><th>Лидов</th><th>в день</th><th>Звонков</th><th>Минут разговора</th><th>Первый звонок, медиана</th><th>≤ ${R.firstCall} мин</th><th>Дозвон</th><th>Попыток</th><th>НБТ после 1 попытки</th><th>Скрипт</th><th>Квалы</th><th>Продажи</th><th>Выручка, BYN</th><th>План продаж</th>
    </tr></thead><tbody>${rows.map(r => `<tr class="click ${r.id === sel ? 'sel' : ''}" data-m="${r.id}" tabindex="0" aria-selected="${r.id === sel}">
      <td><b>${r.name}</b></td><td>${fmt(r.leads)}</td><td>${fmt(r.perDay, 1)}</td><td>${fmt(r.calls)}</td><td>${fmt(r.talk)}</td>
      <td class="${cls(r.first, R.firstCall, R.firstCall * 4, true)}">${r.first} мин</td><td class="${cls(r.le15, 60, 25)}">${r.le15} %</td>
      <td class="${cls(r.reach, R.reach, R.reach - 10)}">${fmt(r.reach)} %</td><td class="${cls(r.att, R.attempts, 1.5)}">${fmt(r.att, 1)}</td>
      <td class="${cls(r.nbt1, R.nbt1, R.nbt1 + 15, true)}">${r.nbt1} %</td><td class="${cls(r.script, R.script, R.script - 20)}">${fmt(r.script)} %</td>
      <td>${fmt(r.qual)}</td><td>${fmt(r.sold, 1)}</td><td>${fmt(r.revenue)}</td><td>${planCell(planFact('mgr', r.id).sold, plan.mgr[r.id]?.sold, window.FC_SOLD ? FC_SOLD(r.id) : null)}</td></tr>`).join('')}</tbody></table></div>
      <div class="legend reg-leg"><span class="ok">● в норме</span><span class="mid">● на грани</span><span class="bad">● хуже регламента</span><span class="muted">пороги — в «Настройках»</span></div><div class="caveat">Скорость, попытки и НБТ — по звонкам Битрикса; «Скрипт» — средний % выполнения 8 шагов по разбору звонков ИИ. План — декабрь.</div>
    </div>
    <div id="mcard"></div>`);
  root.querySelectorAll('tr[data-m]').forEach(tr => tr.onclick = () => { state.selMgr = tr.dataset.m; render(); });
  managerCard($('#mcard'), sel, rows);
};
function managerCard(el, id, rows) {
  const m = MGR[id], r = rows.find(x => x.id === id), I = rangeIdx();
  const team = {}; SCRIPT_STEPS.forEach(([k]) => team[k] = MGRS.reduce((s, x) => s + x.script[k], 0) / MGRS.length);
  const lost = LOST_HOT.filter(x => x.mgr === id);
  el.innerHTML = `
    <h2 class="mt" style="margin-top:20px">${m.name}: карточка</h2>
    <div class="grid g3">
      <div class="card"><h2>Звонков в день</h2><div class="chart-box sm"><canvas id="mcalls"></canvas></div></div>
      <div class="card"><h2>Когда звонит (звонки по часам)</h2><div id="heat"></div><div class="caveat">Пн–Вс × 8:00–22:00. Темнее — больше звонков.</div></div>
      <div class="card"><h2>Скорость и дозвон</h2>
        <div class="form-row"><span>Первый звонок, медиана / p90</span><b class="num">${m.first} / ${m.p90} мин</b></div>
        <div class="form-row"><span>За ${REG().firstCall} мин днём / ночью</span><b class="num">${m.le15} % / ${m.night15} %</b></div>
        <div class="form-row"><span>Дозвон</span><b class="num">${fmt(r.reach)} %</b></div>
        <div class="form-row"><span>Попыток до дозвона</span><b class="num">${fmt(m.att, 1)}</b></div>
        <div class="form-row"><span>Обещал перезвонить — не перезвонил</span><b class="num bad">${TASKS[id].promisedNotCalled}</b></div>
        <div class="form-row" style="border:0"><span>CRM спорит с разговором</span><b class="num">${TASKS[id].crmMismatch}</b></div>
      </div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><h2>Скрипт: выполнение шагов</h2>
        ${SCRIPT_STEPS.map(([k, n]) => { const v = m.script[k]; return `<div class="cutrow" style="grid-template-columns:200px minmax(0,1fr) 92px;cursor:default"><span class="nm">${n}</span><div class="prog"><i style="width:${v}%;background:${v >= REG().script ? '#0aac23' : v >= REG().script - 20 ? '#f2a600' : '#dc3c3d'}"></i><b style="left:${team[k]}%" title="Команда: ${fmt(team[k])} %"></b></div><span class="num" style="text-align:right">${v} % <span class="small muted">/ ${fmt(team[k])}</span></span></div>`; }).join('')}
        <div class="caveat">Цвет — к цели ${REG().script} %; чёрная риска и число справа — среднее по команде.</div></div>
      <div class="card"><h2>Главные ошибки (из разговоров)</h2>
        ${m.mistakes.map(([t, n, q]) => `<div class="mist"><div><b>${esc(t)}</b><div class="quote">${esc(q)}</div></div><div class="num" style="text-align:right"><b>${n}</b><div class="small muted">звонков</div></div></div>`).join('')}
        ${lost.length ? `<h2 class="mt">Упущенные горячие</h2>${lost.map(x => `<div class="alert warn"><span class="st">${x.id}</span><span class="grow">${esc(x.product)}: ${esc(x.why)}<div class="quote" style="margin:4px 0 0">${esc(x.quote)}</div></span></div>`).join('')}` : ''}
        <div class="acts" style="margin-top:8px"><button class="btn sm" data-ask="дай советы ${m.name}">Советы агента для ${m.name}</button></div>
      </div>
    </div>`;
  bindGo(el);
  const G = groupsOf(I);
  chart($('#mcalls'), { type: 'bar', data: { labels: G.map(g => g.k), datasets: [{ label: 'Звонков', data: G.map(g => Math.round(sum('calls', g.idx, { mgr: id }) || 0)), backgroundColor: '#257de0', borderRadius: 3, maxBarThickness: 16 }] },
    options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true } }, y: { grid: { color: gridColor }, border: { display: false } } } } });
  // Тепловая карта
  const H = HEAT[id], hours = [...Array(15)].map((_, j) => j + 8), mx = Math.max(...H.flat());
  const ramp = ['#f4f8fd', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
  const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'], order = [1, 2, 3, 4, 5, 6, 0];
  let h = '<div class="heat"><span></span>' + hours.map(x => `<span class="h">${x % 2 ? '' : x}</span>`).join('');
  for (const w of order) { h += `<span>${WD[w]}</span>`; for (const x of hours) { const v = H[w][x]; h += `<div class="c" data-tip="${WD[w]} ${x}:00 — ${v} звонков" style="background:${ramp[Math.min(7, Math.round(v / mx * 7))]}"></div>`; } }
  $('#heat').innerHTML = h + '</div>';
  bindTips($('#heat'));
}
function bindTips(root) {
  const tip = $('#tip');
  root.querySelectorAll('[data-tip]').forEach(el => {
    el.onmousemove = e => { tip.textContent = el.dataset.tip; tip.style.opacity = 1; tip.style.left = e.clientX + 12 + 'px'; tip.style.top = e.clientY + 12 + 'px'; };
    el.onmouseleave = () => tip.style.opacity = 0;
  });
}

/* ---------- Разговоры и скрипт ---------- */
const SCRIPT_TEXT = [
  ['Приветствие + кто и откуда', '«Здравствуйте, Бегимот, меня зовут … Вы оставляли заявку на мотоблок, удобно 2 минуты?»'],
  ['Выяснить потребность', '«Для чего берёте? Какой участок / какие задачи?»'],
  ['Предложить модель', 'Одна модель под задачу + запасная.'],
  ['Назвать платёж в месяц', '«Выйдет 89 BYN в месяц на 5 лет, первый взнос 0».'],
  ['Предложить рассрочку и анкету', '«Анкету заполним сейчас по телефону, ответ банка за 15 минут».'],
  ['Отработать возражение', '«Дорого» → сравнить с арендой/ремонтом; «подумаю» → что смущает?'],
  ['Следующий шаг с датой', '«Перезвоню в четверг в 18:00» — записать задачу в Битрикс.'],
  ['Предложить мессенджер', '«Пришлю фото и расчёт в Viber/Telegram».'],
];
PAGES.talks = root => {
  const R = REG();
  const cell = v => `<td style="background:${v >= R.script ? '#e7f6ea' : v >= R.script - 20 ? '#fdf3dc' : '#fbe7e7'}">${fmt(v)} %</td>`;
  root.insertAdjacentHTML('beforeend', `
    <h1>Разговоры и скрипт</h1><p class="sub">Расшифровка: Deepgram + Whisper (Groq). Каждый разговор сверяется со скриптом, ошибки — с цитатами. Только для владельца и РОПа.</p>
    <div class="grid g2">
      <div class="card"><div class="toolbar"><h2 style="margin:0">Скрипт продаж</h2><span class="pill need">черновик · на утверждении</span></div>
        <div class="small muted" style="margin-bottom:6px">Собран из 12 звонков, которые дошли до продажи (ноябрь–декабрь). Утверждают владелец и РОП.</div>
        ${SCRIPT_TEXT.map(([t, q], i) => `<div class="advice"><span class="n">${i + 1}</span><span><b>${t}</b><br><span class="muted">${esc(q)}</span></span></div>`).join('')}
      </div>
      <div class="card"><h2>Выполнение скрипта по менеджерам</h2>
        <div class="tbl-wrap"><table><thead><tr><th class="nosort">Шаг</th>${MGRS.map(m => `<th class="nosort">${m.name}</th>`).join('')}<th class="nosort">Команда</th></tr></thead><tbody>
        ${SCRIPT_STEPS.map(([k, n]) => `<tr><td>${n}</td>${MGRS.map(m => cell(m.script[k])).join('')}${cell(MGRS.reduce((s, m) => s + m.script[k], 0) / MGRS.length)}</tr>`).join('')}
        </tbody></table></div><div class="caveat">Зелёный — не ниже цели ${R.script} %, жёлтый — до 20 п. ниже, красный — ниже. Разобрано 214 разговоров за период.</div>
      </div>
    </div>
    <div class="grid g2 mt">
      ${['best', 'worst'].map(k => { const b = BEST_WORST[k]; return `<div class="card"><div class="toolbar"><h2 style="margin:0">${k === 'best' ? 'Лучший звонок недели' : 'Худший звонок недели'}</h2><span class="pill ${k === 'best' ? 'ok' : 'no'}">${MGR[b.mgr].name}</span></div>
        <div class="small muted">${b.id} · ${b.product} · ${b.dur}</div><p style="margin:8px 0">${esc(b.note)}</p><div class="quote">${esc(b.quote)}</div>
        <div class="acts" style="margin-top:8px"><button class="btn sm" disabled title="В рабочей версии — плеер и расшифровка">${icon('play', 12)} Запись и расшифровка</button></div></div>`; }).join('')}
    </div>
    <div class="grid g2 mt">
      <div class="card"><h2>Голос клиента: возражения</h2><table><thead><tr><th class="nosort">Возражение</th><th class="nosort">Доля</th><th class="nosort">Отработано</th></tr></thead><tbody>
        ${OBJECTIONS.map(([n, s, h]) => `<tr><td>${n}</td><td>${s} %</td><td class="${h >= 50 ? 'ok' : h < 35 ? 'bad' : 'mid'}">${h} %</td></tr>`).join('')}</tbody></table>
        <div class="caveat">«Ждал одно, назвали другое»: 23 разговора — чаще всего «ждал платёж 45, назвали 89».</div></div>
      <div class="card"><h2>Упущенные горячие</h2>${LOST_HOT.map(x => `<div class="alert warn"><span class="st">${x.id}</span><span class="grow"><b>${MGR[x.mgr].name}</b> · ${esc(x.product)}: ${esc(x.why)}<div class="quote" style="margin:4px 0 0">${esc(x.quote)}</div></span></div>`).join('')}</div>
    </div>`);
  bindGo(root);
};

/* ---------- Мессенджеры и задачи ---------- */
PAGES.messengers = root => {
  root.insertAdjacentHTML('beforeend', `
    <h1>Мессенджеры и задачи</h1>
    <div class="notice">Нужны права вебхука Битрикса: <code>imopenlines</code> (чаты), <code>task</code> (задачи), <code>department</code> (отделы). До этого цифры на странице — пример.</div>
    <div class="tiles">${MESSENGERS.map(m => `<div class="tile"><div class="l" style="display:flex;gap:6px;align-items:center">${logo(m, true)}${m.name}</div><div class="v num">${m.chats} чатов</div>
      <div class="small muted">первый ответ ${m.first} мин · <span class="${m.noReply > 20 ? 'bad' : ''}">${m.noReply} без ответа</span> · ${m.toLead} % в заявку</div></div>`).join('')}</div>
    <div class="grid g2 mt">
      <div class="card"><h2>Чаты по менеджерам</h2><table><thead><tr><th class="nosort">Менеджер</th><th class="nosort">Чатов</th><th class="nosort">Первый ответ, медиана</th><th class="nosort">Без ответа</th><th class="nosort">Чат → заявка</th></tr></thead><tbody>
        ${MGRS.map(m => { const x = MSG_BY_MGR[m.id]; return `<tr><td>${m.name}</td><td>${x.chats}</td><td class="${x.first > 30 ? 'bad' : x.first > 15 ? 'mid' : 'ok'}">${x.first} мин</td><td class="${x.noReply > 30 ? 'bad' : ''}">${x.noReply}</td><td>${x.toLead} %</td></tr>`; }).join('')}</tbody></table></div>
      <div class="card"><h2>Задачи и дисциплина CRM</h2><div class="tbl-wrap"><table><thead><tr><th class="nosort">Менеджер</th><th class="nosort">Открыто</th><th class="nosort">Просрочено</th><th class="nosort">Закрыто вовремя</th><th class="nosort">«Доработать» без задачи</th><th class="nosort">Стадия без звонка</th></tr></thead><tbody>
        ${MGRS.map(m => { const t = TASKS[m.id]; return `<tr><td>${m.name}</td><td>${t.open}</td><td class="${t.overdue > 5 ? 'bad' : ''}">${t.overdue}</td><td class="${t.onTime >= 70 ? 'ok' : t.onTime < 50 ? 'bad' : 'mid'}">${t.onTime} %</td><td>${t.reworkNoTask}</td><td>${t.stageNoCall}</td></tr>`; }).join('')}</tbody></table></div>
        <div class="caveat">«Доработать» без задачи дольше ${REG().rework} ч — тревога менеджеру.</div></div>
    </div>
    <div class="card mt"><h2>Отделы</h2>${DEPTS.map(d => `<div><b>${d.name}</b> · руководитель: ${d.head} · ${d.people.join(', ')}</div>`).join('')}</div>`);
};

/* ---------- План / факт ---------- */
const PLAN_DEF = { mgr: { m1: { qual: 30, sold: 12, revenue: 42000 }, m2: { qual: 25, sold: 10, revenue: 34000 }, m3: { qual: 14, sold: 6, revenue: 19000 } },
  cab: { g1: { budget: 3300, leads: 330 }, g2: { budget: 2400, leads: 230 }, g3: { budget: 850, leads: 40 }, y1: { budget: 2000, leads: 260 }, y2: { budget: 1450, leads: 170 }, t1: { budget: 1050, leads: 300 }, m1: { budget: 1350, leads: 210 } } };
const getPlan = () => { const p = store.get('plan', null); return p ? { mgr: Object.assign({}, PLAN_DEF.mgr, p.mgr), cab: Object.assign({}, PLAN_DEF.cab, p.cab) } : JSON.parse(JSON.stringify(PLAN_DEF)); };
const setPlan = p => store.set('plan', p);
const DEC = DAYS.map((d, i) => d >= '2026-12-01' ? i : -1).filter(i => i >= 0), DEC_DAYS = 31;
function planFact(kind, id) {
  const ex = kind === 'mgr' ? { mgr: id, src: undefined, cab: 'all', site: 'all' } : { cab: id, mgr: 'all', site: 'all' };
  const all = { ...ex }; const srcs = SOURCES.map(s => s.k);
  const S = k => { const saved = state.src; state.src = srcs; const v = sum(k, DEC, all); state.src = saved; return v; };
  return kind === 'mgr' ? { qual: S('qual'), sold: S('sold'), revenue: S('revenue') } : { budget: S('cost'), leads: S('crm') };
}
function planCell(fact, plan, ov) {
  if (!plan) return '—';
  const fc = ov != null ? ov : fact / DEC.length * DEC_DAYS, ok = fc >= plan;
  return `<span class="${ok ? 'ok' : 'bad'}" title="Прогноз на 31.12: ${fmt(fc)}">${fmt(fact / plan * 100)} %</span>`;
}
function planSummary() {
  const p = getPlan(); let plan = 0, fact = 0;
  MGRS.forEach(m => { plan += p.mgr[m.id]?.sold || 0; fact += planFact('mgr', m.id).sold || 0; });
  return { pct: fact / plan * 100, fc: fact / DEC.length * DEC_DAYS, plan };
}
PAGES.plan = root => {
  const p = getPlan(), t = DEC.length / DEC_DAYS * 100;
  // ov — прогноз с дозреванием лидов (рабочая версия, real-sales.js); без него — «факт / прошло дней × дней в месяце»
  const prog = (fact, plan, inv, ov) => { if (fact == null || isNaN(fact)) return `<td style="min-width:140px"><div class="prog"><b style="left:${t}%"></b></div></td><td class="muted">—</td><td class="muted">—</td><td><span class="pill neutral" title="Сборщик не выгружает данные этого кабинета">нет данных</span></td>`; const fc = ov != null ? ov : fact / DEC.length * DEC_DAYS; const ok = inv ? fc <= plan : fc >= plan; const w = Math.min(100, fact / plan * 100);
    return `<td style="min-width:140px"><div class="prog"><i style="width:${w}%;background:${ok ? '#0aac23' : '#dc3c3d'}"></i><b style="left:${t}%"></b></div></td><td>${fmt(fact)}</td><td class="${ok ? 'ok' : 'bad'}">${fmt(fc)}</td><td>${ok ? `<span class="pill ok">${icon('check', 12)} в темпе</span>` : `<span class="pill no">${icon('x', 12)} ${inv ? 'перерасход' : 'отстаёт'} ${fmt(Math.abs(plan - fc))}</span>`}</td>`; };
  const inp = (kind, id, k, v) => `<input class="planin" data-kind="${kind}" data-id="${id}" data-k="${k}" value="${v}" inputmode="numeric">`;
  root.insertAdjacentHTML('beforeend', `
    <h1>План / факт · декабрь 2026</h1><p class="sub">Прошло ${DEC.length} из ${DEC_DAYS} дней. Чёрная риска — где должен быть факт сегодня. План меняется прямо в таблице или строкой агента («план на декабрь: Менеджер 1 — 15 продаж»).</p>
    <div class="card"><h2>Менеджеры</h2><div class="tbl-wrap"><table><thead><tr><th class="nosort">Менеджер</th><th class="nosort">Показатель</th><th class="nosort">План</th><th class="nosort">Выполнение</th><th class="nosort">Факт</th><th class="nosort">Прогноз на 31.12</th><th class="nosort">Статус</th></tr></thead><tbody>
      ${MGRS.map(m => { const f = planFact('mgr', m.id), pl = p.mgr[m.id]; return [['qual', 'Квалы'], ['sold', 'Продажи'], ['revenue', 'Выручка, BYN']].map(([k, n], j) =>
        `<tr>${j === 0 ? `<td rowspan="3"><b>${m.name}</b></td>` : ''}<td>${n}</td><td>${inp('mgr', m.id, k, pl[k])}</td>${prog(f[k], pl[k], false, k === 'sold' && window.FC_SOLD ? FC_SOLD(m.id) : null)}</tr>`).join(''); }).join('')}
    </tbody></table></div></div>
    <div class="card mt"><h2>Кабинеты</h2><div class="tbl-wrap"><table><thead><tr><th class="nosort">Кабинет</th><th class="nosort">Показатель</th><th class="nosort">План</th><th class="nosort">Выполнение</th><th class="nosort">Факт</th><th class="nosort">Прогноз на 31.12</th><th class="nosort">Статус</th></tr></thead><tbody>
      ${CABS.filter(c => c.src !== 'none').map(c => { const f = planFact('cab', c.id), pl = p.cab[c.id]; return [['budget', 'Бюджет, BYN', true], ['leads', 'Лиды CRM']].map(([k, n, inv], j) =>
        `<tr>${j === 0 ? `<td rowspan="2"><span class="namecell">${logo(SRC[c.src])}${c.name}</span></td>` : ''}<td>${n}</td><td>${inp('cab', c.id, k, pl[k])}</td>${prog(f[k === 'budget' ? 'budget' : 'leads'], pl[k], inv)}</tr>`).join(''); }).join('')}
    </tbody></table></div><div class="caveat">Бюджет: «в темпе» — если прогноз расхода не выше плана.</div></div>`);
  root.querySelectorAll('input.planin').forEach(i => i.onchange = () => {
    const pl = getPlan(); const v = Math.max(0, +i.value.replace(/\s/g, '').replace(',', '.') || 0); pl[i.dataset.kind][i.dataset.id][i.dataset.k] = v; setPlan(pl); render();
  });
};

/* ---------- Изменения: журнал + одинаковый анализ ---------- */
const CH_SYS = { site: { name: 'Сайт', mono: 'С', brand: '#5b6472' }, team: { name: 'Отдел продаж', mono: 'О', brand: '#7a5c99' } };
const chSys = c => SRC[c.sys] || CH_SYS[c.sys];
const chAll = () => [...CHANGES_LOG, ...store.get('changesAdded', [])].sort((a, b) => b.id - a.id);
const dayDiff = (a, b) => Math.abs((new Date(a) - new Date(b)) / 864e5);
const ddmm = d => d.slice(8) + '.' + d.slice(5, 7);
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
function changeMarks() {
  return chAll().filter(c => state.site === 'all' || c.site === 'both' || c.site === state.site).map(c => ({ id: c.id, label: ddmm(c.d) }));
}
const CH_MIN = { days: 7, leads: 30, same: 5 };
function chVerdict(c) {
  if (!c.a || c.afterDays < CH_MIN.days || c.afterLeads < CH_MIN.leads)
    return { v: 'early', why: `после изменения ${c.afterDays || 0} дн. и ${c.afterLeads || 0} заявок — нужно ${CH_MIN.days} дней и ${CH_MIN.leads} заявок` };
  const w = c.sameAge && !c.sameAge.early && c.sameAge.w;  // доля квалов на лидах одного возраста, интервалы Уилсона 95 %
  if (w && w.v !== 'early') {
    const iv = x => `${fmt(x[0], 1)}–${fmt(x[1], 1)} %`;
    return { v: w.v, k: 'qual', why: `квалы до ${iv(w.b)}, после ${iv(w.a)}: ${w.why}` };
  }
  const k = c.a.cpq != null && c.b.cpq != null ? 'cpq' : 'cpl', d = (c.a[k] - c.b[k]) / c.b[k] * 100;
  const nm = k === 'cpq' ? 'цена квала' : 'цена лида';
  if (Math.abs(d) < CH_MIN.same) return { v: 'same', k, d, why: `${nm} ${fmt(d, 1)} % — в пределах ±${CH_MIN.same} %` };
  return { v: d < 0 ? 'better' : 'worse', k, d, why: `${nm} ${d > 0 ? '+' : ''}${fmt(d, 1)} %` };
}
const VERD = { better: ['Лучше', 'ok', 'tup'], worse: ['Хуже', 'no', 'tdown'], same: ['Без изменений', 'neutral', 'right'], early: ['Рано судить', 'need', 'changes'] };
const verdPill = v => `<span class="pill ${VERD[v][1]}">${icon(VERD[v][2], 12)}${VERD[v][0]}</span>`;
function chMixed(c, all) {
  return all.filter(o => o.id !== c.id && dayDiff(o.d, c.d) < 7 && (o.wide || c.wide ||
    ((o.site === 'both' || c.site === 'both' || o.site === c.site) && (o.product === 'all' || c.product === 'all' || o.product === c.product)))).map(o => o.id);
}
const MDEF = {}; CHANGE_METRICS.forEach(L => L.rows.forEach(([k, n, dir, u]) => MDEF[k] = { n, dir, u, layer: L.layer }));
function mDelta(c, k) {
  const b = c.b && c.b[k], a = c.a && c.a[k], m = MDEF[k];
  if (b == null || a == null) return null;
  const pp = m.u === 'pp', ch = pp ? a - b : (a - b) / b * 100, big = pp ? Math.abs(ch) >= 1 || Math.abs(a - b) / Math.abs(b) >= .1 : Math.abs(ch) >= 5;
  const good = m.dir === 0 || !big ? null : (ch > 0) === (m.dir > 0);
  return { b, a, ch, txt: (ch > 0 ? '+' : '') + fmt(ch, 1) + (pp ? ' п.п.' : ' %'), cls: good == null ? 'muted' : good ? 'up' : 'down', big };
}
function chConclusion(c, V) {
  if (V.v === 'early') return 'Карточка закроется сама, когда наберётся ' + CH_MIN.days + ' дней и ' + CH_MIN.leads + ' заявок.';
  const rel = d => Math.abs(d.a - d.b) / Math.max(Math.abs(d.b), 1e-9);
  const ms = Object.keys(MDEF).filter(k => MDEF[k].layer !== 'Деньги' && MDEF[k].dir !== 0).map(k => [k, mDelta(c, k)]).filter(x => x[1] && x[1].big);
  const top = cls => ms.filter(x => x[1].cls === cls).sort((x, y) => rel(y[1]) - rel(x[1]))[0];
  const nm = ([k, d]) => `${MDEF[k].n.replace(/, .*$/, '')} ${d.txt}`;
  const up = top('up'), dn = top('down');
  const mv = up && dn ? `${nm(up)}, но ${nm(dn).toLowerCase()}` : up ? nm(up) : dn ? nm(dn) : '';
  const mk = V.k === 'qual' ? (c.b.cpq != null && c.a.cpq != null ? 'cpq' : 'cpl') : V.k;  // вердикт по доле квалов — деньги показываем ценой
  const money = c.b[mk] != null && c.a[mk] != null ? `${mk === 'cpq' ? 'цена квала' : 'цена лида'} ${fmt(c.b[mk])} → ${fmt(c.a[mk])} BYN` : 'цена — нет данных';
  const by = V.k === 'qual' ? 'по доле квалов' : 'по деньгам';
  if (V.v === 'same') return `${mv ? mv + '; при этом ' : ''}${money} — ${by} без изменений.`;
  return `${mv ? mv + ' → ' : ''}${money}: ${V.v === 'better' ? 'лучше' : 'хуже'} ${by}.`;
}
PAGES.changes = root => {
  const all = chAll(), f = state.chFilter || 'all', lay = state.chLayer || 'all';
  const V = Object.fromEntries(all.map(c => [c.id, chVerdict(c)]));
  const cnt = v => all.filter(c => V[c.id].v === v).length;
  const list = all.filter(c => (f === 'all' || V[c.id].v === f) && (lay === 'all' || c.layer === lay));
  const main = [['cpl', 'Цена лида'], ['clean', 'Чистые'], ['cpq', 'Цена квала']];
  root.insertAdjacentHTML('beforeend', `
    <h1>Изменения</h1>
    <p class="sub">Каждая правка в рекламе, на сайте или в отделе продаж — запись в журнале. Анализ всегда одинаковый: 7 дней до против 7 дней после, один набор показателей, вердикт по правилам.</p>
    <div class="kpis ch-sum">${['better', 'worse', 'same', 'early'].map(v => `<div class="kpi ch-f ${f === v ? 'on' : ''}" data-f="${v}" tabindex="0" role="button" aria-pressed="${f === v}"><div class="l">${VERD[v][0]}</div><div class="v">${cnt(v)}</div><div class="small muted">${v === 'early' ? 'данных ещё мало' : v === 'same' ? 'в пределах ±5 %' : 'по цене квала'}</div></div>`).join('')}</div>
    <div class="card">
      <div class="ch-bar"><div class="seg" id="chLay">${['all', ...CHANGE_LAYERS].map(l => `<button data-l="${l}" class="${lay === l ? 'on' : ''}">${l === 'all' ? 'Все слои' : l}</button>`).join('')}</div>
        ${f !== 'all' ? `<button class="btn ghost sm" id="chAllF">Показать все</button>` : ''}<span class="grow"></span><button class="btn sm primary" id="chAdd">Записать изменение</button></div>
      <div id="chForm"></div>
      <div class="ch-list">${list.length ? list.map(c => {
        const s = chSys(c), v = V[c.id], mx = chMixed(c, all);
        return `<div class="ch-row ${state.chOpen === c.id ? 'open' : ''}" data-id="${c.id}" tabindex="0" role="button" aria-expanded="${state.chOpen === c.id}">
          <span class="ch-id">№${c.id}<span class="small muted">${ddmm(c.d)}</span></span>
          <span class="ch-what">${logo(s)}<span><b>${esc(c.where)}</b><span class="small muted">${esc(c.was)} → ${esc(c.now)}</span></span></span>
          <span class="ch-layer"><span class="pill neutral">${c.layer}</span>${mx.length ? `<span class="pill need" title="В те же 7 дней было другое изменение там же">смешано с №${mx.join(', ')}</span>` : ''}</span>
          <span class="ch-m">${main.map(([k, n]) => { const d = mDelta(c, k); return `<span><span class="small muted">${n}</span><b class="num">${d ? (MDEF[k].u === 'pp' ? fmt(d.a, 0) + ' %' : fmt(d.a)) : '—'}</b><span class="small ${d ? d.cls : 'muted'}">${d ? d.txt : ''}</span></span>`; }).join('')}</span>
          <span class="ch-v">${verdPill(v.v)}</span>
        </div>${state.chOpen === c.id ? chCard(c, v, mx) : ''}`;
      }).join('') : '<div class="empty">Нет изменений с такими условиями.</div>'}</div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><h2>Правила анализа — одинаковые для всех записей</h2>
        <ol class="ch-rules">
          <li><b>Любая правка — запись в журнале.</b> Наша, агента (после «Да») или чужая: раз в день агент сверяет историю изменений Google и Яндекса с журналом и дописывает то, чего нет, с пометкой «не мы».</li>
          <li><b>Один набор показателей.</b> Аудитория, реклама, креатив, лендинг, менеджеры, деньги — всегда те же ${Object.keys(MDEF).length} цифр, ничего не выбирается вручную.</li>
          <li><b>Одно сравнение.</b> 7 дней до против 7 дней после, доли, а не штуки, лиды одного возраста.</li>
          <li><b>Вердикт по цене квала</b> (если квалов ещё нет — по цене лида): ±${CH_MIN.same} % — «без изменений»; меньше ${CH_MIN.days} дней или ${CH_MIN.leads} заявок — «рано судить».</li>
          <li><b>Одна правка за раз.</b> Если в те же 7 дней там же была другая, карточка помечается «смешано» — вывод ненадёжен.</li>
        </ol></div>
      <div class="card"><h2>База сверки <span class="pill need">шаблон — включим после одобрения</span></h2>
        <p class="small" style="margin:0 0 6px"><b>Журнал — файл <code>changes.md</code>.</b> Только дописывается: старые записи не правятся и не удаляются, ошибка исправляется новой записью «Поправка к №N». У каждой записи — отпечаток предыдущей (<code>hash</code>), поэтому тихую правку задним числом видно сразу.</p>
        <pre class="code">${esc(`## №12 · 2026-11-28 · TikTok · BEGiMOT.TT · Креатив
- Где: Трициклы · Видео
- Было: ролик «Обзор трицикла» 15 с
- Стало: ролик «Трицикл в деле» 9 с
- Ждём: CTR выше, цена лида ниже
- Кто: мы
- hash: 9c1e…  prev: 4a07…`)}</pre>
        <p class="small" style="margin:10px 0 6px"><b>Индекс — SQL-база <code>changes.db</code>.</b> Собирается из журнала для быстрых запросов дашборда и агента. Главный — журнал: если расходятся, база пересобирается из него.</p>
        <details><summary class="small">Схема и индексы</summary><pre class="code">${esc(`CREATE TABLE change (
  id INTEGER PRIMARY KEY, d TEXT NOT NULL,
  sys TEXT, cab TEXT, campaign TEXT, layer TEXT,
  site TEXT, product TEXT, was TEXT, now TEXT,
  expect TEXT, by TEXT, fix_of INTEGER,
  md_line INTEGER, hash TEXT UNIQUE, prev_hash TEXT);
CREATE TABLE change_metric (change_id INTEGER, metric TEXT,
  before REAL, after REAL, PRIMARY KEY (change_id, metric));
CREATE TABLE verdict (change_id INTEGER, checked_at TEXT,
  verdict TEXT, mixed_with TEXT, note TEXT);
CREATE INDEX ix_change_d     ON change (d);
CREATE INDEX ix_change_cab   ON change (cab, d);
CREATE INDEX ix_change_layer ON change (layer, d);
CREATE INDEX ix_change_scope ON change (site, product, d);
CREATE TRIGGER change_no_update BEFORE UPDATE ON change
  BEGIN SELECT RAISE(ABORT, 'журнал только дописывается'); END;
CREATE TRIGGER change_no_delete BEFORE DELETE ON change
  BEGIN SELECT RAISE(ABORT, 'журнал только дописывается'); END;`)}</pre></details>
      </div>
    </div>`);
  root.querySelectorAll('.ch-f').forEach(el => el.onclick = () => { state.chFilter = f === el.dataset.f ? 'all' : el.dataset.f; render(); });
  root.querySelectorAll('#chLay button').forEach(b => b.onclick = () => { state.chLayer = b.dataset.l; render(); });
  const allF = $('#chAllF'); if (allF) allF.onclick = () => { state.chFilter = 'all'; render(); };
  root.querySelectorAll('.ch-row').forEach(el => el.onclick = () => { const id = +el.dataset.id; state.chOpen = state.chOpen === id ? null : id; render(); });
  $('#chAdd').onclick = () => {
    const sysOpt = [...SOURCES.filter(x => x.k !== 'none').map(x => [x.k, x.name]), ['site', 'Сайт'], ['team', 'Отдел продаж']];
    $('#chForm').innerHTML = `<div class="ch-new">
      <div class="form-row"><span>Слой</span><select id="nLayer">${CHANGE_LAYERS.map(l => `<option>${l}</option>`).join('')}</select></div>
      <div class="form-row"><span>Где</span><select id="nSys">${sysOpt.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
      <div class="form-row"><span>Кабинет, кампания или страница</span><input id="nWhere" placeholder="TikTok · BEGiMOT.TT · Трициклы"></div>
      <div class="form-row"><span>Было</span><input id="nWas"></div>
      <div class="form-row"><span>Стало</span><input id="nNow"></div>
      <div class="form-row"><span>Зачем</span><input id="nWhy" placeholder="цена квала выросла, проверяем новый креатив"></div>
      <div class="form-row"><span>Чего ждём</span><input id="nExp" placeholder="CTR выше, цена квала не выше"></div>
      <div class="acts"><button class="btn sm good" id="nSave">Записать</button><button class="btn sm ghost" id="nCancel">Отмена</button>
        <span class="small muted">Запись нельзя изменить или удалить — только новая «Поправка к №N». В макете сохраняется в этом браузере.</span></div></div>`;
    $('#nCancel').onclick = () => { $('#chForm').innerHTML = ''; };
    $('#nSave').onclick = () => {
      const where = $('#nWhere').value.trim(), was = $('#nWas').value.trim(), now = $('#nNow').value.trim();
      if (!where || !now) { $('#nWhere').focus(); $('#nWhere').setAttribute('aria-invalid', !where); return; }
      const added = store.get('changesAdded', []), id = Math.max(...chAll().map(c => c.id)) + 1;
      added.push({ id, d: DAYS[DAYS.length - 1] === '2026-12-10' ? '2026-12-11' : DAYS[DAYS.length - 1], sys: $('#nSys').value, by: 'вы (макет)', layer: $('#nLayer').value, where, was: was || '—', now, why: $('#nWhy').value.trim(), expect: $('#nExp').value.trim() || '—', afterDays: 0, afterLeads: 0, site: 'both', product: 'all' });
      store.set('changesAdded', added); state.chOpen = id; state.chFilter = 'all'; state.chLayer = 'all'; render();
    };
    $('#nWhere').focus();
  };
  root.querySelectorAll('[data-ask]').forEach(a => a.onclick = e => { e.stopPropagation(); window.Agent && Agent.ask(a.dataset.ask); });
  root.querySelectorAll('.ch-card [data-go]').forEach(a => a.onclick = e => { e.stopPropagation(); go(a.dataset.go); });
};
function chCard(c, V, mx) {
  const rows = CHANGE_METRICS.map(L => {
    const r = L.rows.map(([k, n]) => [k, n, mDelta(c, k)]).filter(x => x[2]);
    return r.length ? `<tr class="lay"><td colspan="4">${L.layer}</td></tr>` + r.map(([k, n, d]) => `<tr><td>${n}</td><td>${fmt(d.b, MDEF[k].u === 'pp' || d.b < 10 ? 1 : 0)}</td><td>${fmt(d.a, MDEF[k].u === 'pp' || d.a < 10 ? 1 : 0)}</td><td class="${d.cls}">${d.txt}</td></tr>`).join('') : '';
  }).join('');
  const s = chSys(c);
  return `<div class="ch-card">
    <div class="ch-card-l">${rows ? `<table><thead><tr><th>Показатель</th><th>7 дней до</th><th>7 дней после</th><th>Изменение</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="caveat">Окно: ${ddmm(addDays(c.d, -7))}–${ddmm(addDays(c.d, -1))} против ${ddmm(c.d)}–${ddmm(addDays(c.d, 6))}. Пустые строки — к этой правке не относятся.</div>` : `<div class="empty">Цифр ещё нет: окно «после» начнётся с ${ddmm(c.d)}.</div>`}</div>
    <div class="ch-card-r">
      <div class="form-row"><span>Кто</span><b>${esc(c.by)}</b></div>
      <div class="form-row"><span>Где</span><b>${logo(s)} ${esc(c.where)}</b></div>
      <div class="form-row"><span>Зачем</span><b>${c.why ? esc(c.why) : '<span class="muted">не записано</span>'}</b></div>
      <div class="form-row"><span>Ждали</span><b>${c.expect ? esc(c.expect) : '<span class="muted">не записано</span>'}</b></div>
      <div class="form-row"><span>Вердикт</span><b>${verdPill(V.v)}</b></div>
      <div class="small muted" style="margin:4px 0 8px">Правило: ${esc(V.why)}.</div>
      ${mx.length ? `<div class="notice warn small">В те же 7 дней там же было изменение №${mx.join(', №')} — результат смешан, вывод ненадёжен.</div>` : ''}
      <div class="ch-concl">${icon('terminal', 14)}<span>${esc(chConclusion(c, V))}</span></div>
      <div class="acts" style="margin-top:10px"><button class="btn sm" data-ask="Что дало изменение №${c.id}?">Спросить агента</button>${SRC[c.sys] ? `<button class="btn sm ghost" data-go="cabinets">Кабинеты</button>` : ''}</div>
    </div></div>`;
}

/* ---------- Тревоги ---------- */
PAGES.alerts = root => {
  const R = REG();
  root.insertAdjacentHTML('beforeend', `
    <h1>Тревоги</h1><p class="sub">Проверяются каждые 5 минут (лиды, звонки) и раз в час (деньги, конверсии). Сейчас — только в дашборде; Telegram владельцу — следующим шагом.</p>
    <div class="card">${ALERTS().map(a => `<div class="alert ${a.sev}"><span class="st">${SEV[a.sev]}</span><div class="grow">${esc(a.text)}<div class="small muted">${a.t} · правило: ${esc(a.rule)}</div><div class="al-acts"><a data-go="${a.act[0]}">${a.act[1]} →</a><a data-ask="почему: ${esc(a.text)}">спросить агента</a></div></div></div>`).join('')}</div>
    <div class="card mt"><h2>Правила (из регламента)</h2><table class="rules"><tbody>
      <tr><td>Новый лид без звонка</td><td>менеджеру через ${R.firstCall} мин, РОПу через ${R.firstCall * 2} мин (рабочее время ${R.hours})</td></tr>
      <tr><td>Дорогой товар или дорогая заявка</td><td>порог ${R.firstCallVip} мин, пометка «приоритет»</td></tr>
      <tr><td>«Не берёт трубку» после одной попытки</td><td>менеджеру: ещё ${R.attempts - 1} попытки</td></tr>
      <tr><td>«Доработать» без задачи</td><td>дольше ${R.rework} ч</td></tr>
      <tr><td>Тёплый или горячий ушёл в «Отказ»/«СПАМ»</td><td>РОПу</td></tr>
      <tr><td>Деньги в кабинете</td><td>меньше 3 дней при текущем темпе</td></tr>
      <tr><td>Конверсия этапа</td><td>−20 % к прошлой неделе на лидах одного возраста</td></tr>
    </tbody></table><div class="caveat">Пороги — в «Настройках». Пинги менеджерам — после согласия владельца бизнеса и прав <code>im</code>.</div></div>`);
  bindGo(root);
};

/* ---------- Настройки ---------- */
PAGES.settings = root => {
  const R = REG(), eng = store.get('engine', 'claude');
  const CMDS = { claude: 'claude -p --output-format json --allowedTools "Bash(sqlite3 *:readonly)" "{prompt}"', hermes: 'hermes chat -q "{prompt}" --toolsets db_readonly', codex: 'codex exec --sandbox read-only "{prompt}"', custom: '' };
  const field = (k, n, v) => `<div class="form-row"><span>${n}</span><input data-reg="${k}" value="${esc(v)}"></div>`;
  root.insertAdjacentHTML('beforeend', `
    <h1>Настройки</h1>
    <div class="grid g2">
      <div class="card"><h2>Регламент менеджеров</h2>
        ${field('firstCall', 'Первый звонок не позже, мин', R.firstCall)}${field('firstCallVip', 'Дорогой товар — не позже, мин', R.firstCallVip)}
        ${field('attempts', 'Попыток при «не берёт трубку», минимум', R.attempts)}${field('hours', 'Рабочие часы', R.hours)}
        ${field('rework', '«Доработать» без задачи — не дольше, ч', R.rework)}${field('script', 'Цель по скрипту, %', R.script)}
        ${field('nbt1', 'НБТ после одной попытки — не больше, %', R.nbt1)}${field('reach', 'Дозвон — не ниже, %', R.reach)}
        <div class="caveat">Черновик из ТЗ, пороги — оценка. Меняются здесь, всё пересчитывается сразу.</div></div>
      <div class="card"><h2>Агент</h2>
        <div class="form-row"><span>Какой агент отвечает в строке</span><select id="eng"><option value="claude">Claude Code</option><option value="hermes">Hermes Agent</option><option value="codex">Codex CLI</option><option value="custom">Своя команда</option></select></div>
        <div class="small muted" style="margin-top:8px">Команда адаптера (вопрос подставляется в <code>{prompt}</code>, ответ — JSON с текстом, таблицей, графиком, фильтрами):</div>
        <pre class="code" id="cmd">${esc(CMDS[eng] || '')}</pre>
        <div class="form-row"><span>Доступ к базе</span><b>только чтение (funnel.db)</b></div>
        <div class="form-row"><span>Правки в кабинетах и Битриксе</span><b>«было → стало» + кнопка «Да»</b></div>
        <div class="form-row" style="border:0"><span>Курс USD → BYN</span><b>3,1 (допущение)</b></div>
      </div>
    </div>
    <div class="card mt"><h2>Источники данных</h2><table><tbody>
      ${DATA_SOURCES.map(([n, d, s]) => `<tr><td><b>${n}</b><div class="small muted" style="white-space:normal">${d}</div></td><td><span class="pill ${s}">${s === 'ok' ? 'подключено' : s === 'need' ? 'нужно подключить' : 'нет данных'}</span></td></tr>`).join('')}
    </tbody></table></div>
    <p class="caveat">Логотипы — Simple Icons (CC0), товарные знаки принадлежат их владельцам. Яндекс и Битрикс24 — буквенные значки.</p>`);
  $('#eng').value = eng;
  $('#eng').onchange = e => { store.set('engine', e.target.value); $('#cmd').textContent = CMDS[e.target.value] || '— укажите команду —'; const sel = $('#agentEngine'); sel.selectedIndex = ['claude', 'hermes', 'codex', 'custom'].indexOf(e.target.value); };
  root.querySelectorAll('[data-reg]').forEach(i => i.onchange = () => { const r = store.get('reg', {}); const v = i.value.trim(); r[i.dataset.reg] = /^\d+([.,]\d+)?$/.test(v) ? +v.replace(',', '.') : v; store.set('reg', r); render(); });
};

/* ---------- Агент: панель ---------- */
function setAgentOpen(open) {
  document.querySelector('.app').classList.toggle('agent-open', open);
  store.set('agentOpen', open);
  if (open) setTimeout(() => $('#agentText').focus(), 50);
  setTimeout(() => charts.forEach(c => c.resize()), 230);
}
$('#agentToggle').onclick = () => setAgentOpen(!document.querySelector('.app').classList.contains('agent-open'));
$('#agentClose').onclick = () => setAgentOpen(false);
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' || (e.ctrlKey && e.code === 'KeyK')) { e.preventDefault(); setAgentOpen(true); }
  if (e.key === 'Escape' && document.querySelector('.app').classList.contains('agent-open')) setAgentOpen(false);
});
$('#refresh').onclick = () => {
  const b = $('#refresh'), lbl = b.querySelector('span'); b.disabled = true; b.classList.add('busy'); lbl.textContent = 'Собираю…';
  setTimeout(() => { b.disabled = false; b.classList.remove('busy'); lbl.textContent = 'Обновить'; const t = new Date(); $('#updated').textContent = 'обновлено 11.12 ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); }, 1200);
};

document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.frow, tr.click, .tile, .cutrow[tabindex]')) { e.preventDefault(); e.target.click(); }
});
$('#agentClose').innerHTML = icon('x', 18);
$('#agentNew').insertAdjacentHTML('afterbegin', icon('refresh', 13));
$('#agentSend').innerHTML = icon('send', 18);
$('#refresh').insertAdjacentHTML('afterbegin', icon('refresh', 14));
$('#agentToggle').insertAdjacentHTML('afterbegin', icon('terminal', 15));

window.App = { icon, state, render, go, sum, rangeIdx, prevIdx, managerRows, cabStats, sumStats, getPlan, setPlan, planFact, planSummary, ALERTS, ADVICE, REG, setAgentOpen, logo, fmt, fmtPct, div, esc, DEC, DEC_DAYS, NAME };
setAgentOpen(window.innerWidth > 900 && store.get('agentOpen', true));
// первый render — в pages2.js после загрузки всех файлов
