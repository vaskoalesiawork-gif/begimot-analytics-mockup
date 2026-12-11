/* v14: Креативы, Запросы и площадки, Ошибки сетей, Транскрипции и CRM, Карта данных */

Object.assign(ICONS, {
  m_video: '<rect x="3" y="5.5" width="13" height="13" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  m_image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8 8.5"/>',
  m_text: '<path d="M5 6.5h14M5 11h14M5 15.5h9"/>',
  m_hook: '<path d="M12 3v8.5a4.5 4.5 0 1 1-4.5-4.5"/><path d="M12 3l3 3"/>',
  m_hold: '<circle cx="12" cy="12.5" r="8"/><path d="M12 8v4.5l3 2"/><path d="M9.5 2.5h5"/>',
  m_fire: '<path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.7-2.6-5.6-3.5-8.8-1.6 1.4-2.3 3-2.3 4.6-1.4-.8-2.5-2.3-2.7-4.6C7.5 8 5.5 11 5.5 14.8 5.5 18.4 8.1 21 12 21z"/>',
  m_trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  m_bug: '<path d="M8.5 8.5a3.5 3.5 0 0 1 7 0"/><rect x="7" y="8.5" width="10" height="11" rx="5"/><path d="M12 12v7.5M3.5 13H7M17 13h3.5M4.5 8.5l3 2M19.5 8.5l-3 2M4.5 19l3-2M19.5 19l-3-2"/>',
  m_mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  m_map: '<path d="M3.5 6.5l5.5-2.5 6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  m_users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.7-3.4 3.3-5.5 6.5-5.5s5.8 2.1 6.5 5.5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.8c1.9.7 3 2.3 3.5 5.2"/>',
  m_clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
});

// Новые вкладки в разделах
GROUPS.find(g => g.k === 'ads').pages.splice(1, 0, ['creatives', 'Креативы'], ['junk', 'Запросы и площадки']);
GROUPS.find(g => g.k === 'ads').pages.push(['neterr', 'Ошибки сетей']);
GROUPS.find(g => g.k === 'team').pages.splice(2, 0, ['calls', 'Транскрипции и CRM']);
GROUPS.find(g => g.k === 'agent').pages.splice(1, 0, ['datamap', 'Карта данных']);
DIR_NAV.push('creatives', 'neterr');

const pct = (v, d) => v == null ? '—' : fmt(v, d == null ? (v < 10 ? 1 : 0) : d) + ' %';
const byn = v => v == null ? '—' : fmt(v, v < 20 ? 1 : 0) + ' BYN';
const backTxt = o => { const b = div(o.revenue, o.cost); return b == null ? '—' : fmt(b, 1) + ' BYN'; };

/* ---------- Креативы: сбор и вердикты ---------- */
const crType = n => /видео|ролик|шортс|reels|ugc|\d+\s?с\b/i.test(n) ? 'video' : /объявление/i.test(n) ? 'text' : 'image';
const TYPE_LBL = { video: ['m_video', 'Видео'], image: ['m_image', 'Картинка'], text: ['m_text', 'Текст'] };
function allCreos(I) {
  const out = [];
  CABS.filter(c => c.src !== 'none' && (state.site === 'all' || c.site === state.site || c.site === 'both')).forEach(cab =>
    fCamps(I, cab).forEach(camp => fCreatives(camp).forEach(cr => out.push({ ...cr, src: cab.src, cab, camp, type: crType(cr.name) }))));
  const netCtr = {}; [...new Set(out.map(c => c.src))].forEach(s => { const l = out.filter(c => c.src === s); netCtr[s] = l.reduce((a, c) => a + (c.o.clicks || 0), 0) / l.reduce((a, c) => a + (c.o.impr || 0), 0); });
  out.forEach(c => {
    const h = k => fHash(c.id + k), o = c.o;
    c.ctr = div(o.clicks, o.impr); c.ctrRel = c.ctr / netCtr[c.src];
    c.hook = c.type === 'video' ? 13 + h('h') * 34 : null;
    c.hold = c.type === 'video' ? 7 + h('d') * 33 : null;
    c.freq = ['tiktok', 'meta'].includes(c.src) || c.type === 'video' ? 1.2 + h('f') * 2.8 : null;
    c.ctrTrend = -46 + h('t') * 62;
    c.bounce = 16 + h('b') * 46; c.time = 20 + h('s') * 160;
    c.qStart = div(o.qs, o.visits); c.qDone = div(o.siteLeads, o.qs); c.lost = QUIZ_STEPS[Math.floor(h('q') * QUIZ_STEPS.length)];
    c.back = div(o.revenue, o.cost); c.cpl = div(o.cost, o.crm); c.cpq = div(o.cost, o.qual); c.junk = o.crm ? 1 - o.clean / o.crm : null;
    const R = CR_RULES;
    c.hookV = c.type === 'video' ? (c.hook >= R.hook.good ? 'good' : c.hook < R.hook.bad ? 'bad' : 'mid') : (c.ctrRel >= R.ctrGood ? 'good' : c.ctrRel <= R.ctrBad ? 'bad' : 'mid');
    c.holdV = c.type === 'video' ? (c.hold >= R.hold.good ? 'good' : c.hold < R.hold.bad ? 'bad' : 'mid') : (c.bounce < R.bounceGood ? 'good' : c.bounce > R.bounceBad ? 'bad' : 'mid');
    c.burnV = c.freq && c.freq > R.freqBurn && c.ctrTrend < R.ctrDropBurn ? 'bad' : c.freq && c.freq > 2.1 && c.ctrTrend < -10 ? 'mid' : 'good';
    c.moneyV = c.back == null ? 'mid' : c.back * MARGIN >= 1 ? 'good' : 'bad';
  });
  return out;
}
const VLBL = {
  hook: { good: 'ЦЕПЛЯЕТ', mid: 'СРЕДНЕ', bad: 'НЕ ЦЕПЛЯЕТ' },
  hold: { good: 'ДЕРЖИТ', mid: 'СРЕДНЕ', bad: 'НЕ ДЕРЖИТ' },
  burn: { good: 'СВЕЖИЙ', mid: 'УСТАЁТ', bad: 'ВЫГОРЕЛ' },
  money: { good: 'ОКУПАЕТСЯ', mid: 'НЕТ ДАННЫХ', bad: 'В МИНУСЕ' },
};
const hookSub = c => c.type === 'video' ? `${pct(c.hook)} досмотрели 3 с` : `CTR ${pct(c.ctr * 100, 2)} · ${c.ctrRel >= 1 ? '+' : ''}${fmt((c.ctrRel - 1) * 100)} % к сети`;
const holdSub = c => c.type === 'video' ? `${pct(c.hold)} до конца` : `отказы на сайте ${pct(c.bounce)}`;
const burnSub = c => c.freq ? `частота ${fmt(c.freq, 1)} · CTR ${c.ctrTrend > 0 ? '+' : ''}${fmt(c.ctrTrend)} % за 3 нед.` : `CTR ${c.ctrTrend > 0 ? '+' : ''}${fmt(c.ctrTrend)} % за 3 нед.`;
const vBadge = (k, v, sub, ic) => `<div class="vb ${v}"><span class="vb-i">${icon(ic, 15)}</span><div><b>${VLBL[k][v]}</b><span>${sub}</span></div></div>`;

function crSentence(c) {
  const hk = c.hookV === 'good' ? `<b>цепляет</b> (${hookSub(c)})` : c.hookV === 'bad' ? `<b>не цепляет</b> (${hookSub(c)})` : `цепляет средне (${hookSub(c)})`;
  const hd = c.holdV === 'good' ? `<b>держит</b> (${holdSub(c)})` : c.holdV === 'bad' ? `<b>не держит</b> (${holdSub(c)})` : `держит средне (${holdSub(c)})`;
  return `Креатив ${hk} и ${hd}. ${c.burnV === 'bad' ? '<b>Выгорел</b>: частота высокая, CTR падает — пора менять. ' : c.burnV === 'mid' ? 'Начинает уставать. ' : ''}<b>1 BYN рекламы → ${c.back == null ? '—' : fmt(c.back, 1) + ' BYN'} выручки</b>, лид стоит <b>${byn(c.cpl)}</b>, квал — ${byn(c.cpq)}.`;
}

/* ---------- Кому и когда показывать (расчёт для макета) ---------- */
function audience(c) {
  return AUD_DIMS.map(([dim, vals]) => {
    const w = vals.map((v, i) => .3 + fHash(c.id + dim + v) * (dim === 'Регион' && i === 0 ? 3 : 1.2)), wt = w.reduce((a, b) => a + b, 0);
    const rows = vals.map((v, i) => ({ v, share: w[i] / wt * 100, cpq: c.cpq == null ? null : c.cpq * (.55 + fHash(c.id + dim + v + 'q') * 1.1) }));
    const ok = rows.filter(r => r.share >= 8 && r.cpq != null);
    const best = ok.slice().sort((a, b) => a.cpq - b.cpq)[0], worst = ok.slice().sort((a, b) => b.cpq - a.cpq)[0];
    return { dim, rows, best, worst };
  });
}

PAGES.creatives = root => {
  const I = rangeIdx(), all = allCreos(I);
  const f = state.crF || 'all', srcF = state.crSrc || 'all';
  let list = all.filter(c => srcF === 'all' || c.src === srcF);
  const cnt = k => list.filter(c => k === 'nohook' ? c.hookV === 'bad' : k === 'nohold' ? c.holdV === 'bad' : k === 'burn' ? c.burnV === 'bad' : k === 'loss' ? c.moneyV === 'bad' : true).length;
  const shown = list.filter(c => f === 'all' || (f === 'nohook' ? c.hookV === 'bad' : f === 'nohold' ? c.holdV === 'bad' : f === 'burn' ? c.burnV === 'bad' : c.moneyV === 'bad'))
    .sort((a, b) => (a.back ?? 99) - (b.back ?? 99));
  const sel = all.find(c => c.id === state.crSel);
  const srcs = [...new Set(all.map(c => c.src))];
  root.insertAdjacentHTML('beforeend', `
    <h1>Креативы</h1>
    <p class="sub">Каждый креатив: цепляет ли, держит ли, выгорел ли и сколько выручки приносит 1 BYN. Сначала — худшие по деньгам.</p>
    <div class="toolbar"><div class="seg" id="crSrc"><button data-k="all" class="${srcF === 'all' ? 'on' : ''}">Все сети</button>${srcs.map(k => `<button data-k="${k}" class="${srcF === k ? 'on' : ''}">${logo(SRC[k])} ${SRC[k].name}</button>`).join('')}</div></div>
    <div class="cr-sum">${[['all', 'm_image', 'Всего креативов', ''], ['nohook', 'm_hook', 'Не цепляют', 'bad'], ['nohold', 'm_hold', 'Не держат', 'bad'], ['burn', 'm_fire', 'Выгорели', 'bad'], ['loss', 'm_loss', 'В минусе', 'bad']].map(([k, ic, n, cls]) =>
      `<button class="stile cr-f ${f === k ? 'on' : ''} ${cnt(k) && cls ? cls : ''}" data-f="${k}" aria-pressed="${f === k}"><span class="st-i">${icon(ic, 18)}</span><div class="st-l">${n}</div><div class="st-v num">${cnt(k)}</div></button>`).join('')}</div>
    <div id="crDet"></div>
    <div class="cr-grid">${shown.map(c => `<button class="cr-card ${c.id === state.crSel ? 'on' : ''}" data-id="${esc(c.id)}">
      <div class="cr-h"><span class="cr-t" title="${TYPE_LBL[c.type][1]}">${icon(TYPE_LBL[c.type][0], 16)}</span><b>${esc(c.name)}</b>${logo(SRC[c.src])}</div>
      <div class="small muted cr-where">${esc(c.camp.name)} · ${esc(c.cab.name)}</div>
      <div class="vbs">${vBadge('hook', c.hookV, hookSub(c), 'm_hook')}${vBadge('hold', c.holdV, holdSub(c), 'm_hold')}${vBadge('burn', c.burnV, burnSub(c), 'm_fire')}</div>
      <div class="cr-money ${c.moneyV}"><span>1 BYN →</span><b class="num">${c.back == null ? '—' : fmt(c.back, 1)} BYN</b><span class="cr-mv">${VLBL.money[c.moneyV].toLowerCase()}</span></div>
      <div class="cr-cost"><span>${icon('m_lead', 14)}Лид <b class="num">${byn(c.cpl)}</b></span><span>${icon('m_qual', 14)}Квал <b class="num">${byn(c.cpq)}</b></span><span>${icon('m_trash', 14)}Мусор <b class="num">${pct(c.junk == null ? null : c.junk * 100)}</b></span></div>
    </button>`).join('') || '<div class="muted">Нет креативов под фильтр.</div>'}</div>
    <div class="caveat">Правила: цепляет — видео ≥ ${CR_RULES.hook.good} % досмотрели 3 с (картинка — CTR на 15 % выше среднего по сети); держит — видео ≥ ${CR_RULES.hold.good} % до конца (картинка — отказы на сайте < ${CR_RULES.bounceGood} %); выгорел — частота > ${CR_RULES.freqBurn} и CTR упал больше чем на ${-CR_RULES.ctrDropBurn} %. Окупается — если 1 BYN приносит больше ${fmt(1 / MARGIN, 1)} BYN выручки (при марже ${fmt(MARGIN * 100)} %). В макете цифры креативов расчётные.</div>`);
  root.querySelectorAll('#crSrc button').forEach(b => b.onclick = () => { state.crSrc = b.dataset.k; render(); });
  root.querySelectorAll('.cr-f').forEach(b => b.onclick = () => { state.crF = b.dataset.f; render(); });
  root.querySelectorAll('.cr-card').forEach(b => b.onclick = () => { state.crSel = state.crSel === b.dataset.id ? null : b.dataset.id; render(); if (state.crSel) $('#crDet').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  if (sel) crDetail($('#crDet'), sel);
};

function crDetail(box, c) {
  const A = audience(c), o = c.o;
  box.innerHTML = `<div class="card cr-det">
    <div class="toolbar"><h2 class="sf-title"><span class="cr-t">${icon(TYPE_LBL[c.type][0], 16)}</span>${esc(c.name)} ${logo(SRC[c.src])}</h2><button class="btn sm ghost" id="crClose">Закрыть</button></div>
    <div class="small muted">${SRC[c.src].name} · ${esc(c.cab.name)} · ${esc(c.camp.name)}</div>
    <div class="verdict ${c.moneyV === 'bad' ? 'bad' : c.moneyV === 'good' ? 'good' : ''} mt"><span class="vd-i">${icon(c.moneyV === 'bad' ? 'm_loss' : 'm_romi', 20)}</span><div><div class="vd-t vd-big">${crSentence(c)}</div>
      <button class="btn sm" data-ask="Что сделать с креативом «${esc(c.name)}»?">Что делать?</button></div></div>
    <div class="vbs big">${vBadge('hook', c.hookV, hookSub(c), 'm_hook')}${vBadge('hold', c.holdV, holdSub(c), 'm_hold')}${vBadge('burn', c.burnV, burnSub(c), 'm_fire')}${vBadge('money', c.moneyV, `1 BYN → ${c.back == null ? '—' : fmt(c.back, 1) + ' BYN'}`, c.moneyV === 'bad' ? 'm_loss' : 'm_romi')}</div>
    <h3 class="cd-h">Деньги и реклама</h3>
    <div class="sf-tiles wide">${[['m_cost', 'Потратили', fmt(o.cost), 'BYN'], ['m_impr', 'Показы', fmt(o.impr), ''], ['m_ctr', 'CTR', pct(c.ctr * 100, 2), ''], ['m_coin', 'Цена клика', fmt(div(o.cost, o.clicks), 2), 'BYN'],
      ...(c.freq ? [['m_freq', 'Частота', fmt(c.freq, 1), '']] : []), ['m_lead', 'Цена лида', fmt(c.cpl, 1), 'BYN'], ['m_qual', 'Цена квала', fmt(c.cpq), 'BYN'], ['m_tag', 'Цена продажи', fmt(div(o.cost, o.sold)), 'BYN'], ['m_revenue', 'Выручка', fmt(o.revenue), 'BYN'], ['m_trash', 'Мусор', pct(c.junk == null ? null : c.junk * 100), '']]
      .map(([ic, n, v, u]) => `<div class="stile"><span class="st-i">${icon(ic, 18)}</span><div class="st-l">${n}</div><div class="st-v num">${v}${u ? `<span class="st-u">${u}</span>` : ''}</div></div>`).join('')}</div>
    <div class="grid g2 mt">
      <div><h3 class="cd-h">Путь от клика до продажи</h3>${simpleFunnel(o, null)}</div>
      <div><h3 class="cd-h">Поведение на сайте после этого креатива</h3>
        <div class="site-b">${[['Отказы', pct(c.bounce), c.bounce > CR_RULES.bounceBad ? 'bad' : c.bounce < CR_RULES.bounceGood ? 'good' : ''], ['Время на сайте', fmt(c.time) + ' с', ''], ['Начали квиз', pct(c.qStart == null ? null : c.qStart * 100), ''], ['Дошли до заявки', pct(c.qDone == null ? null : c.qDone * 100), '']].map(([n, v, cls]) => `<div class="sb ${cls}"><span>${n}</span><b class="num">${v}</b></div>`).join('')}</div>
        <div class="sb-lost">${icon('alerts', 14)}Больше всего бросают на шаге <b>«${c.lost}»</b></div>
        <div class="caveat">Из Метрики и GA4 по метке utm_content этого объявления.</div></div>
    </div>
    <h3 class="cd-h">Кому и когда показывать</h3>
    <div class="aud-rec">${icon('m_users', 16)}<div><b>Больше:</b> ${A.map(a => a.best && `${a.best.v}`).filter(Boolean).join(', ')}.<br><b>Меньше:</b> ${A.map(a => a.worst && `${a.worst.v}`).filter(Boolean).join(', ')}.</div></div>
    <div class="aud">${A.map(a => `<div class="aud-d"><div class="aud-t">${a.dim}</div>${a.rows.map(r => `<div class="aud-r ${a.best && r.v === a.best.v ? 'good' : a.worst && r.v === a.worst.v ? 'bad' : ''}"><span class="aud-n">${r.v}</span><span class="aud-bar"><i style="width:${r.share.toFixed(0)}%"></i></span><span class="aud-s num">${fmt(r.share)} %</span><span class="aud-q num">${byn(r.cpq)}</span></div>`).join('')}</div>`).join('')}</div>
    <div class="caveat">Полоса — доля расхода, справа — цена квала. Зелёным — где квал дешевле всего, красным — дороже всего (среди срезов с долей от 8 %).</div>
  </div>`;
  $('#crClose').onclick = () => { state.crSel = null; render(); };
  box.querySelectorAll('[data-ask]').forEach(a => a.onclick = () => window.Agent && Agent.ask(a.dataset.ask));
}

/* ---------- Мусорные запросы и площадки ---------- */
PAGES.junk = root => {
  const rowV = r => { if (r[7]) return r[7]; const [, , cost, , leads, junk, q] = r; const jr = leads ? junk / leads : 1; return jr >= .7 || (q === 0 && cost > 40) ? 'bad' : q && cost / q > 120 ? 'mid' : 'good'; };
  const waste = [...SEARCH_TERMS, ...PLACEMENTS].filter(r => rowV(r) === 'bad').reduce((a, r) => a + r[2], 0);
  const total = [...SEARCH_TERMS, ...PLACEMENTS].reduce((a, r) => a + r[2], 0);
  const done = store.get('junkSent', false);
  const tblJ = (rows, head) => `<div class="tbl-wrap"><table class="junk-t"><thead><tr><th class="nosort"></th><th class="nosort">${head}</th><th class="nosort">Сеть</th><th class="nosort">Расход</th><th class="nosort">Клики</th><th class="nosort">Заявки</th><th class="nosort">Мусор</th><th class="nosort">Квалы</th><th class="nosort">Цена квала</th><th class="nosort">Вердикт</th></tr></thead><tbody>
    ${rows.map((r, i) => { const v = rowV(r), [n, net, cost, cl, leads, junk, q] = r; return `<tr class="${v === 'bad' ? 'jrow' : ''}"><td>${v === 'bad' ? `<input type="checkbox" checked aria-label="Убрать: ${esc(n)}">` : ''}</td><td><b>${esc(n)}</b></td><td>${SRC[net] ? logo(SRC[net]) + ' ' + SRC[net].name : esc(net)}</td><td class="num">${fmt(cost)}</td><td class="num">${fmt(cl)}</td><td class="num">${leads}</td><td class="num ${junk / leads >= .7 ? 'bad' : ''}">${fmt(junk / leads * 100)} %</td><td class="num">${fmt(q, 1)}</td><td class="num">${q ? fmt(cost / q) : '—'}</td><td><span class="vtag ${v}">${v === 'bad' ? 'МУСОР — убрать' : v === 'mid' ? 'дорого' : 'норма'}</span></td></tr>`; }).join('')}
    </tbody></table></div>`;
  root.insertAdjacentHTML('beforeend', `
    <h1>Запросы и площадки</h1>
    <p class="sub">По каким запросам и где показывалась реклама. Мусор — в минус-слова и исключения площадок; применяется только после вашего «Да».</p>
    <div class="verdict bad"><span class="vd-i">${icon('m_trash', 20)}</span><div><div class="vd-h">Мусор съел ${fmt(waste)} BYN — ${fmt(waste / total * 100)} % этих расходов</div>
      <div class="vd-t">${window.REAL_ON ? `Площадки РСЯ без заявок или с заявкой дороже 2,5× средней (${fmt(REAL.x.placeAvgCpl, 1)} BYN по цели «заявка» в Метрике). Ключевые фразы — по лидам в CRM: мусор = СПАМ и дубли.` : 'Запросы «б/у», «ремонт», «инструкция», «прокат» и игры-приложения приводят заявки, из которых почти никто не становится квалом.'}</div>
      ${done ? `<div class="pill ok" style="margin-top:8px">${icon('m_qual', 13)} Отправлено агенту — ждёт «Да» в разделе «Агент»</div>` : `<button class="btn sm primary" id="jSend">Убрать отмеченное → на «Да»</button>`}</div></div>
    <div class="card mt"><h2>${icon('m_text', 16)} Поисковые запросы</h2>${tblJ(SEARCH_TERMS, 'Запрос')}</div>
    <div class="card mt"><h2>${icon('m_map', 16)} Площадки</h2>${tblJ(PLACEMENTS, 'Площадка')}</div>
    <div class="caveat">${window.REAL_ON ? 'Площадки — РСЯ за весь период выгрузки (заявки = цель Метрики, CRM площадку не знает) и сети Google в целом (конверсии Google). Фразы Директа — из utm_term лидов в CRM: расход по фразе не выгружался.' : 'Правило: «мусор» — 70 %+ заявок мусорные или ни одного квала при расходе больше 40 BYN; «дорого» — квал дороже 120 BYN. Запросы — Google Ads и Яндекс Директ; площадки — РСЯ, Demand Gen/YouTube, Audience Network, Pangle.'}</div>`);
  if ($('#jSend')) $('#jSend').onclick = () => { store.set('junkSent', true); render(); };
};

/* ---------- Ошибки рекламных сетей ---------- */
PAGES.neterr = root => {
  const SEVN = { crit: 'Критично', serious: 'Серьёзно', warn: 'Внимание' };
  root.insertAdjacentHTML('beforeend', `
    <h1>Ошибки сетей</h1>
    <p class="sub">Агент каждый час проверяет модерацию, ограничения аккаунтов, пиксели и события, фид товаров, оплату и сам API.</p>
    <div class="cr-sum">${['crit', 'serious', 'warn'].map(k => `<div class="stile ${k === 'warn' ? '' : 'bad'}"><span class="st-i">${icon('m_bug', 18)}</span><div class="st-l">${SEVN[k]}</div><div class="st-v num">${NET_ERRORS.filter(e => e.sev === k).length}</div></div>`).join('')}</div>
    <div class="ne-list">${NET_ERRORS.map(e => `<div class="ne ${e.sev}">
      <div class="ne-h"><span class="st">${SEVN[e.sev]}</span>${logo(SRC[e.src])}<b>${esc(e.what)}</b></div>
      <div class="ne-b"><div><span class="muted small">Что теряем</span><div>${esc(e.effect)}</div></div><div><span class="muted small">Как исправить</span><div>${esc(e.fix)}</div></div></div>
      <div class="ne-f small muted">с ${e.since} · <span class="pill ${e.st === 'ждём' ? 'neutral' : e.st === 'исправить' ? 'need' : 'no'}">${e.st}</span> <a data-ask="Как исправить: ${esc(e.what)}">спросить агента</a></div></div>`).join('')}</div>
    <div class="caveat">Примеры типовых ошибок. В рабочей версии — статусы из API: Google Ads (политики, отклонения), Merchant Center (товары, проверки), Директ (модерация), TikTok и Meta (отклонения, ограничения, диагностика пикселя и Conversions API).</div>`);
  root.querySelectorAll('[data-ask]').forEach(a => a.onclick = () => window.Agent && Agent.ask(a.dataset.ask));
};

/* ---------- Транскрипции и сверка с CRM ---------- */
PAGES.calls = root => {
  const f = state.callF || 'all';
  const by = v => CALLS.filter(c => c.v === v).length;
  const list = CALLS.filter(c => f === 'all' || c.v === f);
  const mg = MGRS.map(m => { const l = CALLS.filter(c => c.mgr === m.id); return [m, l.length, l.filter(c => c.v === 'ok').length]; }).filter(x => x[1]);
  root.insertAdjacentHTML('beforeend', `
    <h1>Транскрипции и CRM</h1>
    <p class="sub">Каждый звонок переводится в текст и сверяется с тем, что менеджер записал в Битрикс: статус, причина, комментарий, задача.</p>
    <div class="verdict ${by('gap') + by('none') ? 'bad' : 'good'}"><span class="vd-i">${icon('m_mic', 20)}</span><div><div class="vd-h">${by('gap') + by('none')} из ${CALLS.length} звонков записаны в CRM не так, как было в разговоре</div>
      <div class="vd-t">Чаще всего: «не берёт трубку» вместо «перезвонить в пятницу» и «отказ» вместо «думает». Такие лиды выпадают из работы, а статистика по причинам отказов врёт.</div></div></div>
    <div class="cr-sum">${[['all', 'm_mic', 'Расшифровано', ''], ['ok', 'm_qual', 'Совпадает', ''], ['gap', 'alerts', 'Расходится', 'bad'], ['none', 'm_text', 'Нет комментария', 'bad']].map(([k, ic, n, cls]) =>
      `<button class="stile cr-f ${f === k ? 'on' : ''} ${cls}" data-f="${k}" aria-pressed="${f === k}"><span class="st-i">${icon(ic, 18)}</span><div class="st-l">${n}</div><div class="st-v num">${k === 'all' ? CALLS.length : by(k)}</div></button>`).join('')}</div>
    <div class="card mt"><h2>По менеджерам</h2><div class="call-m">${mg.map(([m, n, ok]) => `<div><b>${esc(m.name)}</b><span class="aud-bar"><i style="width:${ok / n * 100}%;background:${ok / n >= .7 ? 'var(--good)' : 'var(--crit)'}"></i></span><span class="num">${fmt(ok / n * 100)} % совпадает</span><span class="muted small">${n} звонк.</span></div>`).join('')}</div></div>
    <div class="calls mt">${list.map(c => `<div class="call ${c.v}">
      <div class="call-h"><b>${c.lead}</b><span class="muted small">${esc(MGR[c.mgr].name)} · ${c.at} · ${c.dur}</span><span class="pill ${CALL_V[c.v][1]}">${CALL_V[c.v][0]}</span></div>
      <div class="call-b"><div><div class="call-l">${icon('m_mic', 13)} Разговор (транскрипция)</div>${c.said.map(l => `<div class="quote">${esc(l)}</div>`).join('')}</div>
        <div><div class="call-l">${icon('m_text', 13)} Записано в CRM</div><div class="call-crm">${esc(c.crm)}</div>${c.why ? `<div class="call-why">${icon('alerts', 13)}${esc(c.why)}</div>` : ''}
        ${c.v !== 'ok' ? `<button class="btn sm" data-ask="Исправь статус лида ${c.lead} по разговору">Исправить статус → на «Да»</button>` : ''}</div></div></div>`).join('')}</div>
    <div class="caveat">В рабочей версии: запись из телефонии Битрикса → расшифровка → агент сравнивает с полем статуса, причиной отказа, комментарием и задачами. Исправления — только после «Да».</div>`);
  root.querySelectorAll('.cr-f').forEach(b => b.onclick = () => { state.callF = b.dataset.f; render(); });
  root.querySelectorAll('[data-ask]').forEach(a => a.onclick = () => window.Agent && Agent.ask(a.dataset.ask));
};

/* ---------- Карта данных ---------- */
PAGES.datamap = root => {
  const ST = { ok: ['уже приходит', 'ok'], need: ['надо подключить', 'need'], no: ['нет API — вручную', 'no'] };
  root.insertAdjacentHTML('beforeend', `
    <h1>Карта данных</h1>
    <p class="sub">Всё, что можно брать по API: откуда, до какого уровня и зачем. Ниже — что ещё не берём и надо брать.</p>
    <div class="dm">${DATA_MAP.map(d => `<div class="dm-c"><div class="dm-h"><b>${esc(d.src)}</b><span class="pill ${ST[d.st][1]}">${ST[d.st][0]}</span></div><div class="small muted">уровень: ${esc(d.lvl)}</div><ul>${d.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>
    <div class="card mt"><h2>${icon('alerts', 16)} Ещё не берём — надо брать</h2><div class="tbl-wrap"><table class="rules"><tbody>${DATA_TODO.map(([a, b], i) => `<tr><td><b>${i + 1}. ${esc(a)}</b></td><td class="muted">${esc(b)}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card mt"><h2>Обязательные метки в ссылке каждого объявления</h2><div class="tbl-wrap"><table class="rules"><tbody>
      <tr><td>${logo(SRC.google)} Google</td><td><code>utm_campaign={campaignid}&amp;utm_content={creative}&amp;utm_term={keyword}</code> + автопометка gclid</td></tr>
      <tr><td>${logo(SRC.yandex)} Яндекс Директ</td><td><code>utm_campaign={campaign_id}&amp;utm_content={ad_id}&amp;utm_term={keyword}&amp;source={source}</code> + yclid</td></tr>
      <tr><td>${logo(SRC.tiktok)} TikTok</td><td><code>utm_campaign=__CAMPAIGN_ID__&amp;utm_content=__CID__&amp;placement=__PLACEMENT__</code> + ttclid</td></tr>
      <tr><td>${logo(SRC.meta)} Meta</td><td><code>utm_campaign={{campaign.id}}&amp;utm_content={{ad.id}}&amp;placement={{placement}}</code> + fbclid</td></tr>
    </tbody></table></div><div class="caveat">Лендинги уже сохраняют все метки и click ID в заявку. Нужно проверить шаблоны во всех кабинетах и завести под них поля в Битриксе.</div></div>`);
};

/* ---------- Агент: подсказки и ответы по новым разделам ---------- */
window.AGENT_CTX = Object.assign(window.AGENT_CTX || {}, {
  creatives: () => ({ t: 'Вы в разделе <b>«Креативы»</b>. Скажу, какие не цепляют, не держат, выгорели и какие в минусе — и что с ними делать.', q: ['Какие креативы выключить?', 'Какие видео не цепляют?', 'Какой креатив лучший по деньгам?'] }),
  junk: () => ({ t: 'Вы в разделе <b>«Запросы и площадки»</b>. Соберу мусор в минус-слова и исключения — применится после «Да».', q: ['Сколько съел мусор?', 'Какие площадки исключить?'] }),
  neterr: () => ({ t: 'Вы в разделе <b>«Ошибки сетей»</b>. Объясню, что сломано, сколько это стоит и как починить.', q: ['Что сломано в рекламе?', 'Что починить первым?'] }),
  calls: () => ({ t: 'Вы в разделе <b>«Транскрипции и CRM»</b>. Покажу звонки, где статус в CRM не совпадает с разговором.', q: ['Где CRM не совпадает с разговором?', 'Кто из менеджеров хуже заполняет CRM?'] }),
  datamap: () => ({ t: 'Вы в разделе <b>«Карта данных»</b>. Расскажу, что берём из каждого API и чего не хватает.', q: ['Что ещё не берём?', 'Какие метки обязательны?'] }),
});
window.AGENT_INTENTS = (window.AGENT_INTENTS || []).concat([
  (t, { tbl, btn, bindActs, show }) => {
    if (!/креатив|цепля|держ|выгор|видео/.test(t)) return null;
    const all = allCreos(rangeIdx());
    const bad = all.filter(c => c.moneyV === 'bad' || c.burnV === 'bad' || (c.hookV === 'bad' && c.holdV === 'bad')).sort((a, b) => (a.back ?? 0) - (b.back ?? 0)).slice(0, 6);
    const best = all.filter(c => c.back != null).sort((a, b) => b.back - a.back)[0];
    const rows = bad.map(c => [`<b>${esc(c.name)}</b><div class="small muted">${SRC[c.src].name}</div>`, `<b>${VLBL.hook[c.hookV]}</b>`, `<b>${VLBL.hold[c.holdV]}</b>`, `<b>${VLBL.burn[c.burnV]}</b>`, `<b>${c.back == null ? '—' : fmt(c.back, 1)} BYN</b>`, byn(c.cpl)]);
    return { steps: ['собираю метрики каждого креатива из API сетей', 'сверяю с заявками и продажами по utm_content'], sql: 'SELECT ad_id, SUM(cost), SUM(revenue) FROM creative_daily JOIN leads USING (ad_id) …',
      html: `<p>Лучший по деньгам — <b>${esc(best.name)}</b> (${SRC[best.src].name}): <b>1 BYN → ${fmt(best.back, 1)} BYN</b> выручки.</p><p>Кандидаты на замену или выключение:</p>${tbl(['Креатив', 'Цепляет', 'Держит', 'Выгорание', '1 BYN →', 'Лид'], rows)}<div class="acts">${btn('Открыть креативы', '', 'o')}</div>`,
      after: d => bindActs(d, { o: show('creatives', { crF: 'all' }) }) };
  },
  (t, { tbl, btn, bindActs, show }) => {
    if (!/мусор|минус-слов|площадк.*исключ|исключ.*площадк/.test(t)) return null;
    const bad = [...SEARCH_TERMS, ...PLACEMENTS].filter(r => r[4] && (r[5] / r[4] >= .7 || (r[6] === 0 && r[2] > 40)));
    return { steps: ['беру отчёты по поисковым запросам и площадкам', 'сверяю с мусором и квалами в CRM'], sql: 'SELECT term, SUM(cost), SUM(junk), SUM(qual) FROM search_terms …',
      html: `<p>Мусор съел <b>${fmt(bad.reduce((a, r) => a + r[2], 0))} BYN</b>. Предлагаю убрать ${bad.length} запросов и площадок:</p>${tbl(['Что', 'Расход', 'Квалы'], bad.map(r => [esc(r[0]), fmt(r[2]) + ' BYN', fmt(r[6], 1)]))}<div class="acts">${btn('Открыть список', '', 'o')}</div>`,
      after: d => bindActs(d, { o: show('junk') }) };
  },
  (t, { tbl, btn, bindActs, show }) => {
    if (!/ошибк.*(сет|реклам)|сломан|модерац|отклон|пиксел/.test(t)) return null;
    return { steps: ['проверяю статусы модерации, пиксели, фид и оплату'], sql: '— статусы из API сетей —',
      html: `<p>Сейчас ${NET_ERRORS.length} проблем, первым чинить:</p>${tbl(['Сеть', 'Что', 'Как исправить'], NET_ERRORS.slice(0, 4).map(e => [SRC[e.src].name, esc(e.what), esc(e.fix)]))}<div class="acts">${btn('Все ошибки', '', 'o')}</div>`,
      after: d => bindActs(d, { o: show('neterr') }) };
  },
  (t, { tbl, btn, bindActs, show }) => {
    if (!/транскрип|не совпада|crm.*разговор|разговор.*crm|заполняет crm|статус лида/.test(t)) return null;
    const g = CALLS.filter(c => c.v !== 'ok');
    return { steps: ['расшифровываю звонки', 'сравниваю с статусом, причиной и комментарием в Битриксе'], sql: 'SELECT lead_id, status, comment FROM crm_leads WHERE lead_id IN (…)',
      html: `<p><b>${g.length} из ${CALLS.length}</b> звонков записаны в CRM не так, как было в разговоре:</p>${tbl(['Лид', 'Менеджер', 'В CRM', 'Что не так'], g.map(c => [c.lead, esc(MGR[c.mgr].name), esc(c.crm), esc(c.why)]))}<div class="acts">${btn('Открыть сверку', '', 'o')}</div>`,
      after: d => bindActs(d, { o: show('calls', { callF: 'all' }) }) };
  },
  (t, { tbl, btn, bindActs, show }) => {
    if (!/не бер[её]м|карт[аы] данных|метки обязат|обязательн.*метк|что брать/.test(t)) return null;
    return { steps: ['сверяю, что уже приходит и что даёт каждый API'], sql: '—',
      html: `<p>Ещё не берём, а надо:</p>${tbl(['Что', 'Зачем'], DATA_TODO.map(([a, b]) => [esc(a), esc(b)]))}<div class="acts">${btn('Открыть карту данных', '', 'o')}</div>`,
      after: d => bindActs(d, { o: show('datamap') }) };
  },
]);
