/* Рабочая версия: экран «Креативы» на реальных данных Директа и Google (REAL.x.creativesReal, блок C).
   Лид → креатив по utm_content, качество из CRM, выгорание по CTR, признаки (подтверждённые — из базы движка), сверка платежа.
   На публичном макете REAL нет — файл ничего не делает, остаётся демо-экран. */
'use strict';
(function () {
  const X = window.REAL && REAL.x;
  if (!window.REAL_ON || !X || !X.creativesReal) return;
  const F = (X.creativesMeta && X.creativesMeta.fields) || ['impr', 'clicks', 'cost', 'crm', 'clean', 'qual', 'sold', 'rev', 'visits', 'qs'];
  const E = (X.creativesMeta && X.creativesMeta.early) || { impr: 1000, leads: 30, qual: 5 };
  if (typeof MOCK_PAGES === 'object') MOCK_PAGES.creatives = [];
  const CABN = Object.fromEntries(CABS.map(c => [c.id, c]));
  const FMT = { image: ['m_image', 'Картинка'], text_image: ['m_image', 'Текст + картинка'], text: ['m_text', 'Текст'], video: ['m_video', 'Видео'], pmax: ['m_lib', 'PMax: набор ассетов'] };
  const wilson = (k, n) => { if (!n) return null; const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - h) * 100, Math.min(1, c + h) * 100]; };

  function rows() {
    const I = rangeIdx(), d0 = DAYS[I[0]], d1 = DAYS[I[I.length - 1]];
    const L = X.creativesReal.filter(c => state.site === 'all' || c.site === state.site).map(c => {
      const o = Object.fromEntries(F.map(f => [f, 0]));
      (c.days || []).forEach(r => { if (r[0] >= d0 && r[0] <= d1) F.forEach((f, i) => { o[f] += r[i + 1] || 0; }); });
      return { ...c, o };
    }).filter(c => c.o.impr || c.o.crm || c.status === 'работает');
    const net = {}; ['google', 'yandex'].forEach(s => { const l = L.filter(c => c.src === s); const i = l.reduce((a, c) => a + c.o.impr, 0); net[s] = i ? l.reduce((a, c) => a + c.o.clicks, 0) / i : null; });
    L.forEach(c => {
      const o = c.o, R = CR_RULES;
      c.ctr = div(o.clicks, o.impr); c.ctrRel = net[c.src] ? div(c.ctr, net[c.src]) : null;
      c.cpl = div(o.cost, o.crm); c.cpq = o.qual ? o.cost / o.qual : null; c.back = o.cost ? o.rev / o.cost : null;
      c.junk = o.crm ? 1 - o.clean / o.crm : null; c.qr = wilson(o.qual, o.crm);
      c.earlyCtr = o.impr < E.impr; c.earlyQ = o.qual < E.qual || o.crm < E.leads;
      c.hookV = c.earlyCtr || c.ctrRel == null ? 'mid' : c.ctrRel >= R.ctrGood ? 'good' : c.ctrRel <= R.ctrBad ? 'bad' : 'mid';
      c.holdV = c.bounce == null ? 'mid' : c.bounce < R.bounceGood ? 'good' : c.bounce > R.bounceBad ? 'bad' : 'mid';
      c.burnV = c.ctrTrend == null || (c.age || 0) < 14 ? 'mid' : c.ctrTrend <= -25 ? 'bad' : c.ctrTrend <= -15 ? 'mid' : 'good';
      c.moneyV = !o.cost || c.earlyQ ? 'mid' : c.back * MARGIN >= 1 ? 'good' : 'bad';
      c.priceBad = (c.price || []).some(p => p.level === 'warn');
    });
    return { L, d0, d1 };
  }
  const VL = {
    hook: { good: 'ЦЕПЛЯЕТ', mid: 'СРЕДНЕ', bad: 'НЕ ЦЕПЛЯЕТ' }, hold: { good: 'ДЕРЖИТ', mid: 'СРЕДНЕ', bad: 'НЕ ДЕРЖИТ' },
    burn: { good: 'СВЕЖИЙ', mid: 'СЛЕДИТЬ', bad: 'ВЫГОРАЕТ' }, money: { good: 'ОКУПАЕТСЯ', mid: 'РАНО СУДИТЬ', bad: 'В МИНУСЕ' },
  };
  const badge = (k, v, sub, ic) => `<div class="vb ${v}"><span class="vb-i">${icon(ic, 15)}</span><div><b>${VL[k][v]}</b><span>${sub}</span></div></div>`;
  const hookSub = c => c.earlyCtr ? `рано: ${fmt(c.o.impr)} показов` : `CTR ${pct(c.ctr * 100, 2)} · ${c.ctrRel >= 1 ? '+' : ''}${fmt((c.ctrRel - 1) * 100)} % к сети`;
  const holdSub = c => c.bounce == null ? 'отказов нет в Метрике' : `отказы ${pct(c.bounce)}`;
  const burnSub = c => c.ctrTrend == null ? 'мало недель для сравнения' : (c.age || 0) < 14 ? `${c.age} дн. — рано` : `CTR ${c.ctrTrend > 0 ? '+' : ''}${fmt(c.ctrTrend)} % к первой неделе`;
  const moneySub = c => c.earlyQ ? `${fmt(c.o.crm)} лидов, ${fmt(c.o.qual)} квалов` : `1 BYN → ${fmt(c.back, 1)} BYN выручки`;
  const where = c => `${esc(c.camp || '')} · ${esc((CABN[c.cab] || {}).name || c.cab)}`;
  const FILTERS = [['all', 'm_image', 'Всего', ''], ['burn', 'm_fire', 'Выгорают', 'bad'], ['loss', 'm_loss', 'В минусе', 'bad'], ['price', 'alerts', 'Платёж не сходится', 'bad'], ['early', 'm_hook', 'Рано судить', '']];
  const pass = (c, f) => f === 'all' || (f === 'burn' ? c.burnV === 'bad' : f === 'loss' ? c.moneyV === 'bad' : f === 'price' ? c.priceBad : c.earlyQ);
  const SORT = { cpq: (a, b) => (a.earlyQ - b.earlyQ) || ((a.cpq ?? 1e9) - (b.cpq ?? 1e9)), cost: (a, b) => b.o.cost - a.o.cost, burn: (a, b) => (a.ctrTrend ?? 999) - (b.ctrTrend ?? 999) };

  PAGES.creatives = root => {
    const { L, d0, d1 } = rows();
    const srcF = state.crSrc || 'all', stF = state.crSt || 'live', f = state.crF || 'all', so = state.crSort || 'cpq';
    const base = L.filter(c => (srcF === 'all' || c.src === srcF) && (stF === 'all' || c.status === 'работает' || c.o.cost > 0));
    const shown = base.filter(c => pass(c, f)).sort(SORT[so] || SORT.cpq);
    const sel = L.find(c => c.id === state.crSel);
    const lk = (X.creativesMeta || {}).leads || {};
    const seg = (id, cur, opts) => `<div class="seg" id="${id}">${opts.map(([k, n]) => `<button data-k="${k}" class="${cur === k ? 'on' : ''}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
    root.insertAdjacentHTML('beforeend', `
      <h1>Креативы</h1>
      <p class="sub">Директ и Google: реклама → лиды → квалы → продажи по каждому объявлению и асет-группе. Сначала — дешёвые по цене квала, «рано судить» — в конце.</p>
      <div class="toolbar">${seg('crSrc', srcF, [['all', 'Все'], ['yandex', `${logo(SRC.yandex)} Директ`], ['google', `${logo(SRC.google)} Google`]])}
        ${seg('crSt', stF, [['live', 'С расходом и работающие'], ['all', 'Все за период']])}
        ${seg('crSort', so, [['cpq', 'По цене квала'], ['cost', 'По расходу'], ['burn', 'Выгорают сильнее']])}</div>
      <div class="cr-sum">${FILTERS.map(([k, ic, n, cls]) => { const v = base.filter(c => pass(c, k)).length;
        return `<button class="stile cr-f ${f === k ? 'on' : ''} ${v && cls ? cls : ''}" data-f="${k}" aria-pressed="${f === k}"><span class="st-i">${icon(ic, 18)}</span><div class="st-l">${n}</div><div class="st-v num">${v}</div></button>`; }).join('')}</div>
      <div id="crDet"></div>
      <div class="cr-grid">${shown.map(c => `<button class="cr-card ${c.id === state.crSel ? 'on' : ''}" data-id="${esc(c.id)}">
        <div class="cr-h"><span class="cr-t" title="${(FMT[c.type] || FMT.text)[1]}">${icon((FMT[c.type] || FMT.text)[0], 16)}</span><b>${esc(c.name || c.id)}</b>${logo(SRC[c.src])}</div>
        <div class="small muted cr-where">${where(c)}${c.status && c.status !== 'работает' ? ` · <span class="pill neutral">${esc(c.status)}</span>` : ''}</div>
        ${c.text ? `<div class="small cr-txt">${esc(c.text.slice(0, 110))}${c.text.length > 110 ? '…' : ''}</div>` : ''}
        ${c.priceBad ? `<div class="pill no">${icon('alerts', 12)}Платёж в тексте не сходится с сайтом</div>` : ''}
        <div class="vbs">${badge('hook', c.hookV, hookSub(c), 'm_hook')}${badge('hold', c.holdV, holdSub(c), 'm_hold')}${badge('burn', c.burnV, burnSub(c), 'm_fire')}</div>
        <div class="cr-money ${c.moneyV}"><span>${c.earlyQ ? 'Рано судить' : '1 BYN →'}</span><b class="num">${c.earlyQ ? `${fmt(c.o.qual)} кв.` : fmt(c.back, 1) + ' BYN'}</b><span class="cr-mv">${VL.money[c.moneyV].toLowerCase()}</span></div>
        <div class="cr-cost"><span>${icon('m_cost', 14)}Расход <b class="num">${byn(c.o.cost)}</b></span><span>${icon('m_lead', 14)}Лид <b class="num">${byn(c.cpl)}</b></span><span>${icon('m_qual', 14)}Квал <b class="num">${c.earlyQ && c.cpq ? '~' : ''}${byn(c.cpq)}</b></span></div>
      </button>`).join('') || '<div class="muted">Нет креативов под фильтр.</div>'}</div>
      <div class="caveat">Период ${d0.slice(8, 10)}.${d0.slice(5, 7)} — ${d1.slice(8, 10)}.${d1.slice(5, 7)}. Лид привязан к креативу по метке utm_content: Директ — ${fmt(lk.yandex ? lk.yandex[1] : 0)} из ${fmt(lk.yandex ? lk.yandex[0] : 0)} лидов, Google — ${fmt(lk.google ? lk.google[1] : 0)} из ${fmt(lk.google ? lk.google[0] : 0)} (поиск и лиды без метки — в итогах кабинета, не здесь).
        Цепляет — CTR на 15 % выше среднего по сети (меньше ${fmt(E.impr)} показов — рано); держит — отказы на сайте меньше ${CR_RULES.bounceGood} % (Метрика по метке); выгорает — CTR последней недели ниже первой на 25 %+ (креативу ≥ 14 дней); окупается — выручка × маржа ≥ расхода. Цена квала при < ${E.qual} квалах или < ${E.leads} лидах — «рано судить». TikTok и Meta появятся с токенами.</div>`);
    root.querySelectorAll('#crSrc button').forEach(b => b.onclick = () => { state.crSrc = b.dataset.k; render(); });
    root.querySelectorAll('#crSt button').forEach(b => b.onclick = () => { state.crSt = b.dataset.k; render(); });
    root.querySelectorAll('#crSort button').forEach(b => b.onclick = () => { state.crSort = b.dataset.k; render(); });
    root.querySelectorAll('.cr-f').forEach(b => b.onclick = () => { state.crF = b.dataset.f; render(); });
    root.querySelectorAll('.cr-card').forEach(b => b.onclick = () => { state.crSel = state.crSel === b.dataset.id ? null : b.dataset.id; render(); if (state.crSel) $('#crDet').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    if (sel) detail($('#crDet'), sel);
  };

  function detail(box, c) {
    const o = c.o, tr = c.traits || {}, qr = c.qr;
    const tiles = [['m_cost', 'Потратили', fmt(o.cost), 'BYN'], ['m_impr', 'Показы', fmt(o.impr), ''], ['m_ctr', 'CTR', pct(c.ctr * 100, 2), ''], ['m_coin', 'Цена клика', fmt(div(o.cost, o.clicks), 2), 'BYN'],
      ['m_lead', 'Лиды', fmt(o.crm), ''], ['m_trash', 'Мусор', pct(c.junk == null ? null : c.junk * 100), ''], ['m_qual', 'Квалы', fmt(o.qual), ''], ['m_qual', 'Цена квала', fmt(c.cpq), 'BYN'],
      ['m_tag', 'Продажи', fmt(o.sold), ''], ['m_romi', 'Выручка', fmt(o.rev), 'BYN']];
    const W = c.ctrW || [], mx = Math.max(...W.map(w => w[1]), 0.01);
    box.innerHTML = `<div class="card cr-det">
      <div class="toolbar"><h2 class="sf-title"><span class="cr-t">${icon((FMT[c.type] || FMT.text)[0], 16)}</span>${esc(c.name || c.id)} ${logo(SRC[c.src])}</h2><button class="btn sm ghost" id="crClose">Закрыть</button></div>
      <div class="small muted">${where(c)} · ${esc(c.status || '')}${c.moder ? ' · модерация: ' + esc(c.moder) : ''} · ${c.first ? `крутится с ${c.first.slice(8, 10)}.${c.first.slice(5, 7)}` : 'показов ещё не было'}${c.href ? ` · <a href="${esc(c.href)}" target="_blank" rel="noopener">${esc(c.href.replace(/^https?:\/\//, ''))}</a>` : ''}</div>
      ${c.text ? `<div class="cr-quote">${esc(c.text)}</div>` : ''}
      ${(c.price || []).map(p => `<div class="verdict ${p.level === 'warn' ? 'bad' : ''} mt"><span class="vd-i">${icon('alerts', 20)}</span><div><div class="vd-h">В тексте «от ${p.n} BYN в месяц»</div><div class="vd-t">${esc(p.why)}. Править текст — в кабинете, только с «Да».</div></div></div>`).join('')}
      <div class="vbs big mt">${badge('hook', c.hookV, hookSub(c), 'm_hook')}${badge('hold', c.holdV, holdSub(c), 'm_hold')}${badge('burn', c.burnV, burnSub(c), 'm_fire')}${badge('money', c.moneyV, moneySub(c), 'm_romi')}</div>
      <h3 class="cd-h">Деньги и CRM</h3>
      <div class="sf-tiles wide">${tiles.map(([ic, n, v, u]) => `<div class="stile"><span class="st-i">${icon(ic, 18)}</span><div class="st-l">${n}</div><div class="st-v num">${v}${u ? `<span class="st-u">${u}</span>` : ''}</div></div>`).join('')}</div>
      <div class="small muted mt">Доля квалов ${o.crm ? pct(o.qual / o.crm * 100) : '—'}${qr ? ` · 95 % интервал ${fmt(qr[0], 1)}–${fmt(qr[1], 1)} %` : ''}${c.earlyQ ? ' — <b>рано судить</b>: мало лидов или квалов' : ''}.</div>
      <div class="grid g2 mt">
        <div><h3 class="cd-h">CTR по неделям</h3>${W.length ? `<div class="cr-weeks">${W.map(w => `<div class="crw"><span class="crw-d">${w[0].slice(8, 10)}.${w[0].slice(5, 7)}</span><span class="crw-b"><i style="width:${Math.round(w[1] / mx * 100)}%"></i></span><span class="num">${pct(w[1], 2)}</span></div>`).join('')}</div>` : '<div class="muted small">Нет недель с 300+ показами.</div>'}</div>
        <div><h3 class="cd-h">Признаки ${c.traitsOk ? '<span class="pill ok">подтверждены</span>' : '<span class="pill need">предложение — не подтверждено</span>'}</h3>
          ${Object.keys(tr).length ? `<div class="cr-traits">${Object.entries(tr).map(([k, v]) => `<div><span class="muted">${esc(k)}</span> ${esc(v)}</div>`).join('')}</div>` : '<div class="muted small">Признаков нет.</div>'}
          ${c.human && c.human.hypothesis ? `<div class="small mt"><b>Гипотеза:</b> ${esc(c.human.hypothesis)}</div>` : ''}
          <div class="small mt"><a href="/admin/core/creative/?q=${encodeURIComponent(c.id.slice(2))}" target="_blank" rel="noopener">Подтвердить признаки, автора и гипотезу в админке</a></div></div>
      </div>
      <div class="acts mt"><button class="btn sm" data-ask="Что сделать с креативом «${esc(c.name || c.id)}» (${esc(c.id)})?">Что делать?</button></div>
    </div>`;
    $('#crClose').onclick = () => { state.crSel = null; render(); };
    box.querySelectorAll('[data-ask]').forEach(a => a.onclick = () => window.Agent && Agent.ask(a.dataset.ask));
  }

  const st = document.createElement('style');
  st.textContent = '.cr-txt{color:var(--text-2);line-height:1.35}.cr-quote{margin:10px 0 0;padding:8px 12px;border-left:3px solid var(--line-2);background:var(--surface-2);border-radius:0 8px 8px 0;font-size:13.5px}' +
    '.cr-weeks{display:grid;gap:5px}.crw{display:grid;grid-template-columns:44px 1fr 64px;gap:8px;align-items:center;font-size:12.5px}.crw-d{color:var(--text-2)}' +
    '.crw-b{height:8px;background:var(--surface-2);border-radius:4px;overflow:hidden}.crw-b i{display:block;height:100%;background:var(--accent);border-radius:4px}' +
    '.cr-traits{display:grid;gap:4px;font-size:13px}.cr-traits .muted{display:inline-block;min-width:110px}.crw .num{text-align:right}';
  document.head.appendChild(st);
})();
