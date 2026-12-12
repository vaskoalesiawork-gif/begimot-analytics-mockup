/* Рабочая версия: «Продажи глубже» (REAL.x.salesDeep, блок F).
   Менеджеры — сравнение на равных лидах (прямая стандартизация, как MCP managers_fair), регламент 24 ч, ночные лиды, нагрузка по часам.
   План/факт — прогноз продаж с дозреванием лидов. Анализ продаж — экономика по товарам (маржа и комиссии — из админки движка).
   На публичном макете REAL нет — файл ничего не делает. */
'use strict';
(function () {
  const X = window.REAL && REAL.x, D = X && X.salesDeep;
  if (!window.REAL_ON || !D || !D.leads) return;
  const FI = Object.fromEntries(D.fields.map((f, i) => [f, i]));
  const skip = new Set(D.noMgr || []);
  const METRICS = { first: ['Звонок за 15 минут', 'доля лидов с первым звонком за 15 минут'], reach: ['Дозвон', 'доля чистых лидов, до которых дозвонились'],
    qual: ['Квалы', 'доля квалов из чистых лидов'], reg: ['Регламент 24 ч', 'дозвон или 3 попытки за сутки (лиды старше суток)'] };
  const wilson = (k, n) => { if (!n) return null; const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - h) * 100, Math.min(1, c + h) * 100]; };
  const range = () => { const I = rangeIdx(); return [DAYS[I[0]], DAYS[I[I.length - 1]]]; };
  const inRange = (r, d0, d1) => r[FI.date] >= d0 && r[FI.date] <= d1;
  const mname = id => (MGR[id] && MGR[id].name) || id;

  // та же стандартизация, что sales.fair (Python): ожидаемое = сумма долей команды в группах лидов менеджера
  function fair(metric) {
    const [d0, d1] = range(), gk = {}, gn = {}, by = {};
    const val = r => metric === 'first' ? (r[FI.first] == null ? null : +(r[FI.first] <= 15)) : r[FI[metric]];
    const grp = r => `${r[FI.product]} · ${r[FI.ch]} · ${D.slots[r[FI.slot]]}`;
    const R = D.leads.filter(r => inRange(r, d0, d1) && !skip.has(r[FI.mgr]) && val(r) != null);
    R.forEach(r => { const g = grp(r); gk[g] = (gk[g] || 0) + val(r); gn[g] = (gn[g] || 0) + 1; (by[r[FI.mgr]] = by[r[FI.mgr]] || []).push(r); });
    return Object.entries(by).map(([m, L]) => {
      const n = L.length, k = L.reduce((s, r) => s + val(r), 0), exp = L.reduce((s, r) => s + gk[grp(r)] / gn[grp(r)], 0);
      const mine = {}; L.forEach(r => { const g = grp(r); (mine[g] = mine[g] || [0, 0]); mine[g][0] += val(r); mine[g][1]++; });
      const groups = Object.entries(mine).sort((a, b) => b[1][1] - a[1][1]).filter(([g, [kk, nn]]) => nn >= 5 && gn[g] - nn >= 5)
        .slice(0, 6).map(([g, [kk, nn]]) => ({ g, n: nn, mine: kk / nn * 100, team: (gk[g] - kk) / (gn[g] - nn) * 100 }));
      return { m, n, k, rate: k / n * 100, ci: wilson(k, n), exp: exp / n * 100, ratio: exp ? k / exp : null, early: n < (D.minLeads || 30), groups };
    }).sort((a, b) => (a.early - b.early) || (a.ratio - b.ratio));
  }
  function verdict(r) {
    if (r.early) return ['Рано судить', 'need'];
    if (r.ci && r.exp < r.ci[0]) return ['Лучше команды', 'ok'];
    if (r.ci && r.exp > r.ci[1]) return ['Хуже команды', 'no'];
    return ['Как команда', 'neutral'];
  }
  function regulation() {
    const [d0, d1] = range(), A = {};
    D.leads.forEach(r => {
      if (!inRange(r, d0, d1) || skip.has(r[FI.mgr])) return;
      const a = A[r[FI.mgr]] = A[r[FI.mgr]] || { old: 0, ok: 0, att: 0, night: 0, nf: [] };
      if (r[FI.reg] != null) { a.old++; a.ok += r[FI.reg]; a.att += r[FI.att24] || 0; }
      if (r[FI.night]) { a.night++; if (r[FI.first] != null) a.nf.push(r[FI.first]); }
    });
    const med = v => v.length ? v.slice().sort((x, y) => x - y)[Math.floor(v.length / 2)] : null;
    return Object.entries(A).map(([m, a]) => ({ m, old: a.old, ok: a.old ? a.ok / a.old * 100 : null, att: a.old ? a.att / a.old : null, night: a.night, nf: med(a.nf) }))
      .sort((x, y) => (x.ok ?? 999) - (y.ok ?? 999));
  }
  const mins = v => v == null ? '—' : v < 90 ? `${fmt(v)} мин` : `${fmt(v / 60, 1)} ч`;

  // ---------- Менеджеры ----------
  PAGES.managers = (orig => root => {
    orig(root);
    const metric = state.fairM || 'first', rows = fair(metric), reg = regulation(), L = D.load;
    const mx = Math.max(2, ...rows.filter(r => r.ratio != null).map(r => r.ratio));
    const sel = state.fairSel;
    const html = `
      <div class="card mt" id="fairCard"><div class="toolbar"><h2 style="margin:0">Сравнение на равных лидах</h2>
        <div class="seg" id="fairSeg">${Object.entries(METRICS).map(([k, [n]]) => `<button data-m="${k}" class="${k === metric ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        <p class="small muted" style="margin:6px 0 10px">${METRICS[metric][1]}. Лиды достаются менеджерам неравно (товар, источник, ночь и выходные), поэтому факт сравниваем с тем,
          сколько было бы у команды на точно таких же лидах. Группа лида = товар × источник × время заявки. Клик по строке — на каких группах сравнивали.</p>
        <div class="tbl-wrap"><table class="fairt"><thead><tr><th class="nosort">Менеджер</th><th class="nosort">Лидов</th><th class="nosort">Факт</th>
          <th class="nosort">У команды на таких же лидах</th><th class="nosort" style="min-width:160px">Факт к команде</th><th class="nosort">Вывод</th></tr></thead><tbody>
        ${rows.map(r => { const [vt, vc] = verdict(r); return `<tr class="click ${sel === r.m ? 'sel' : ''}" data-fm="${r.m}" tabindex="0">
          <td><b>${esc(mname(r.m))}</b></td><td>${fmt(r.n)}</td><td>${fmt(r.rate, 1)} %<div class="small muted">${r.ci ? `${fmt(r.ci[0], 1)}–${fmt(r.ci[1], 1)} %` : ''}</div></td>
          <td>${fmt(r.exp, 1)} %</td>
          <td><div class="prog" title="1,0 — как команда"><i style="width:${Math.min(100, (r.ratio || 0) / mx * 100)}%;background:${vc === 'no' ? '#dc3c3d' : vc === 'ok' ? '#0aac23' : '#8a96a8'}"></i><b style="left:${1 / mx * 100}%"></b></div>
            <span class="small num">× ${fmt(r.ratio, 2)}</span></td>
          <td><span class="pill ${vc}">${vt}</span></td></tr>
          ${sel === r.m ? `<tr class="sub"><td colspan="6">${r.groups.length ? `<table class="small"><thead><tr><th class="nosort">Группа лидов</th><th class="nosort">Его лидов</th><th class="nosort">У него</th><th class="nosort">У остальных</th></tr></thead><tbody>
            ${r.groups.map(g => `<tr><td>${esc(g.g)}</td><td>${g.n}</td><td class="${g.mine < g.team - 5 ? 'bad' : g.mine > g.team + 5 ? 'ok' : ''}">${fmt(g.mine, 1)} %</td><td>${fmt(g.team, 1)} %</td></tr>`).join('')}</tbody></table>`
            : '<span class="muted">Нет групп, где у него и у остальных хотя бы по 5 лидов — сравнить не на чем.</span>'}</td></tr>` : ''}`; }).join('')}
        </tbody></table></div>
        <div class="caveat">«Хуже/лучше команды» — только если доля команды на таких же лидах вне 95 % интервала менеджера; меньше ${D.minLeads || 30} лидов — рано судить.
          Лиды без менеджера (BEGIMOT) не входят. Тот же расчёт — у агента (команда managers_fair).</div></div>
      <div class="card mt"><h2>Регламент и ночные лиды</h2><div class="tbl-wrap"><table><thead><tr><th class="nosort">Менеджер</th><th class="nosort">Лидов старше суток</th>
          <th class="nosort">По регламенту</th><th class="nosort">Попыток за 24 ч</th><th class="nosort">Ночных лидов</th><th class="nosort">Ночной ждёт звонка</th></tr></thead><tbody>
          ${reg.map(r => `<tr><td><b>${esc(mname(r.m))}</b></td><td>${fmt(r.old)}</td><td class="${r.ok >= 80 ? 'ok' : r.ok < 60 ? 'bad' : 'mid'}">${fmtPct(r.ok, 0)}</td>
            <td>${fmt(r.att, 1)}</td><td>${fmt(r.night)}</td><td>${mins(r.nf)}</td></tr>`).join('')}</tbody></table></div>
          <div class="caveat">Регламент: до клиента дозвонились за сутки или сделали ${D.regAttempts || 3} попытки за 24 часа. Ночной лид — заявка с 22:00 до 8:00; «ждёт» — медиана до первого звонка. Сырые доли, без поправки на группы лидов.</div></div>
      <div class="card mt"><h2>Нагрузка по часам · ${L.days} дней</h2>
          <div class="hours">${[['Заявок в час', L.leads, v => fmt(v, 1)], ['Исходящих звонков в час', L.calls, v => fmt(v, 0)], ['Ждут первого звонка (медиана)', L.firstMed, mins]].map(([n, arr, f]) => {
            const m = Math.max(...arr.filter(v => v != null), 1);
            return `<div class="hrow"><span class="hn">${n}</span>${arr.map((v, h) => `<i data-tip="${h}:00 — ${f(v)}" style="background:${v == null ? '#f1f3f6' : seqColor(v / m)}"></i>`).join('')}</div>`; }).join('')}
            <div class="hrow hx"><span class="hn"></span>${[...Array(24)].map((_, h) => `<i>${h % 3 ? '' : h}</i>`).join('')}</div></div>
          <div class="caveat">В среднем за день по часу заявки / звонка. Тёмнее — больше. Видно, сколько заявок приходит, пока не звонят, и сколько они ждут.</div></div>`;
    const anchor = root.querySelector('#mcard');
    anchor ? anchor.insertAdjacentHTML('beforebegin', html) : root.insertAdjacentHTML('beforeend', html);
    root.querySelectorAll('#fairSeg button').forEach(b => b.onclick = () => { state.fairM = b.dataset.m; state.fairSel = null; render(); });
    root.querySelectorAll('tr[data-fm]').forEach(tr => tr.onclick = () => { state.fairSel = state.fairSel === tr.dataset.fm ? null : tr.dataset.fm; render(); });
    if (typeof bindTips === 'function') bindTips(root.querySelector('.hours'));
  })(PAGES.managers);

  // ---------- План / факт: прогноз продаж с дозреванием ----------
  const FC = D.forecast;
  window.FC_SOLD = id => {  // app.js берёт отсюда прогноз продаж менеджера вместо «факт / дни × 31»
    if (!FC) return null;
    const f = byMgr()[id];
    return f ? f.forecast : null;
  };
  let _bm = null;
  function byMgr() {  // прогноз по менеджеру: его лиды, кривая и доля продаж — команды (как sales.forecast_by)
    if (_bm) return _bm;
    _bm = {};
    const p = D.mature.p, lo = D.mature.ci95[0] / 100, hi = D.mature.ci95[1] / 100, C = D.curve, Hh = D.H;
    const A = new Date(FC.asOf + 'T00:00:00Z'), m0 = FC.asOf.slice(0, 8) + '01', mEnd = new Date(Date.UTC(A.getUTCFullYear(), A.getUTCMonth() + 1, 0));
    const F = a => C[Math.min(Hh, Math.max(0, Math.floor(a)))], days = d => Math.round((A - new Date(d + 'T00:00:00Z')) / 864e5);
    const ids = new Set(D.leads.map(r => r[FI.mgr]));
    ids.forEach(id => {
      if (skip.has(id)) return;
      const mine = D.leads.filter(r => r[FI.mgr] === id), month = mine.filter(r => r[FI.date] >= m0 && r[FI.date] <= FC.asOf);
      const done = r => r[FI.sold] && (r[FI.lag] == null || days(r[FI.date]) >= Math.floor(r[FI.lag]));
      let fact = 0, e = [0, 0, 0];
      month.forEach(r => { if (done(r)) { fact++; return; } const fa = F(days(r[FI.date])); [lo, p, hi].forEach((pp, i) => e[i] += pp * (1 - fa) / Math.max(1e-9, 1 - pp * fa)); });
      const d14 = new Date(A - 13 * 864e5).toISOString().slice(0, 10), flow = mine.filter(r => r[FI.date] >= d14 && r[FI.date] <= FC.asOf).length / 14 * Math.round((mEnd - A) / 864e5);
      _bm[id] = { fact, forecast: fact + e[1] + flow * p, lo: fact + e[0] + flow * lo, hi: fact + e[2] + flow * hi };
    });
    return _bm;
  }
  PAGES.plan = (orig => root => {
    orig(root);
    if (!FC) return;
    const B = D.backtest || [], M = byMgr(), pl = getPlan();
    const planT = MGRS.reduce((s, m) => s + ((pl.mgr[m.id] || {}).sold || 0), 0);
    const ok = FC.forecast >= planT;
    const html = `<div class="card" id="fcCard"><h2>Продажи декабря: прогноз с дозреванием лидов</h2>
      <div class="fc-tiles">
        <div class="fc-t"><div class="fc-l">Продано сейчас</div><div class="fc-v num">${fmt(FC.fact)}</div><div class="small muted">с ${fmt(FC.leadsSoFar)} лидов декабря</div></div>
        <div class="fc-t"><div class="fc-l">Прогноз на месяц</div><div class="fc-v num">${fmt(FC.forecast)}</div><div class="small muted">${fmt(FC.lo)}–${fmt(FC.hi)} · «в лоб» было бы ${fmt(FC.linear)}</div></div>
        <div class="fc-t"><div class="fc-l">План команды</div><div class="fc-v num">${fmt(planT)}</div><div class="small ${ok ? 'ok' : 'bad'}">${ok ? 'успеваем' : `не хватает ≈ ${fmt(planT - FC.forecast)}`}</div></div>
        <div class="fc-t"><div class="fc-l">Ещё дозреют</div><div class="fc-v num">${fmt(FC.pending, 1)}</div><div class="small muted">+ ${fmt(FC.futureSales, 1)} с будущих ≈ ${fmt(FC.futureLeads)} лидов</div></div>
      </div>
      <div class="tbl-wrap"><table><thead><tr><th class="nosort">Менеджер</th><th class="nosort">План</th><th class="nosort">Факт</th><th class="nosort">Прогноз с дозреванием</th></tr></thead><tbody>
        ${MGRS.filter(m => M[m.id] && !skip.has(m.id)).map(m => { const f = M[m.id], p = (pl.mgr[m.id] || {}).sold; return `<tr><td><b>${esc(m.name)}</b></td><td>${p ? fmt(p) : '—'}</td><td>${fmt(f.fact)}</td>
          <td class="${p ? (f.forecast >= p ? 'ok' : 'bad') : ''}">${fmt(f.forecast, 1)} <span class="small muted">(${fmt(f.lo, 1)}–${fmt(f.hi, 1)})</span></td></tr>`; }).join('')}</tbody></table></div>
      ${B.length ? `<div class="small mt"><b>Проверка на прошлом:</b> ${B.map(b => `на ${b.asOf.slice(8)}.${b.asOf.slice(5, 7)} прогноз продаж ноября к ${b.to.slice(8)}.${b.to.slice(5, 7)} — ${fmt(b.forecast, 1)}, вышло ${b.actual}`).join('; ')}.</div>` : ''}
      <div class="caveat">Продажа приходит через дни после заявки: ${fmt((D.curve[1] || 0) * 100)} % продаж — в первые сутки, ${fmt((D.curve[7] || 0) * 100)} % — за неделю.
        Прогноз = факт + ожидаемое от лидов, которые ещё «дозревают» + будущие лиды до конца месяца по потоку последних 14 дней. Доля продаж ${fmt(D.mature.p * 100, 1)} %
        (${fmt(D.mature.ci95[0], 1)}–${fmt(D.mature.ci95[1], 1)} %) — по лидам до ${D.mature.upTo.slice(8)}.${D.mature.upTo.slice(5, 7)}, за которыми смотрели ${D.H} дней. В таблице ниже «Прогноз на 31.12» по продажам — этот же.</div></div>`;
    const h1 = root.querySelector('h1 + p.sub') || root.querySelector('h1');
    h1.insertAdjacentHTML('afterend', html);
  })(PAGES.plan);

  // ---------- Анализ продаж: экономика по товарам ----------
  PAGES.sales = (orig => root => {
    orig(root);
    const [d0, d1] = range(), E = X.economics || {}, A = {};
    D.leads.forEach(r => { if (!inRange(r, d0, d1)) return; const a = A[r[FI.product]] = A[r[FI.product]] || { leads: 0, qual: 0, sold: 0, rev: 0, cost: 0 };
      a.leads++; a.qual += r[FI.qual] || 0; a.sold += r[FI.sold] || 0; a.rev += r[FI.rev] || 0; });
    D.cost.forEach(([d, p, v]) => { if (d >= d0 && d <= d1) (A[p] = A[p] || { leads: 0, qual: 0, sold: 0, rev: 0, cost: 0 }).cost += v; });
    const rows = Object.entries(A).sort((a, b) => b[1].cost - a[1].cost).map(([p, a]) => {
      const e = E[p], check = a.sold && a.rev ? a.rev / a.sold : null;
      const pps = e && e.margin_pct != null && check ? check * (e.margin_pct - (e.bank_fee_pct || 0)) / 100 - (e.delivery_byn || 0) : null, k = ((e && e.reserve_pct) || 80) / 100;
      return { p, ...a, check, share: a.rev ? a.cost / a.rev * 100 : null, cpl: a.leads ? a.cost / a.leads : null, cpq: a.qual ? a.cost / a.qual : null,
        pps, payback: pps != null && a.cost ? pps * a.sold / a.cost : null, maxCpl: pps != null && a.leads ? pps * a.sold / a.leads * k : null, early: a.sold < 5 };
    });
    const anySet = rows.some(r => r.pps != null);
    const html = `<div class="card mt" id="econCard"><div class="toolbar"><h2 style="margin:0">Экономика по товарам</h2>
        <a class="small" href="/admin/core/economics/" target="_blank" rel="noopener">${anySet ? 'Маржа и комиссии — в админке' : 'Вписать маржу и комиссию банка'}</a></div>
      <div class="tbl-wrap"><table class="econt"><thead><tr><th class="nosort">Товар</th><th class="nosort">Лиды</th><th class="nosort">Квалы</th><th class="nosort">Продажи</th><th class="nosort">Выручка</th>
        <th class="nosort">Расход</th><th class="nosort">Реклама / выручка</th><th class="nosort">Цена лида</th><th class="nosort">Цена квала</th>
        ${anySet ? '<th class="nosort">Прибыль с продажи</th><th class="nosort">Окупаемость</th><th class="nosort">Предельная цена лида</th>' : ''}</tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${esc(r.p)}</b>${r.early ? ' <span class="pill need" title="меньше 5 продаж">рано</span>' : ''}</td><td>${fmt(r.leads)}</td><td>${fmt(r.qual)}</td><td>${fmt(r.sold)}</td>
        <td>${fmt(r.rev)}</td><td>${fmt(r.cost)}</td><td>${fmtPct(r.share, 1)}</td><td>${fmt(r.cpl, 1)}</td><td>${fmt(r.cpq)}</td>
        ${anySet ? `<td>${r.pps == null ? '<span class="muted" title="маржа не задана">—</span>' : fmt(r.pps)}</td>
        <td class="${r.payback == null ? '' : r.payback >= 1.2 ? 'ok' : r.payback < 1 ? 'bad' : 'mid'}">${r.payback == null ? '—' : '× ' + fmt(r.payback, 2)}</td>
        <td class="${r.maxCpl == null || r.cpl == null ? '' : r.cpl <= r.maxCpl ? 'ok' : 'bad'}">${r.maxCpl == null ? '—' : fmt(r.maxCpl, 1)}</td>` : ''}</tr>`).join('')}
      </tbody></table></div>
      <div class="caveat">Товар — по заявке; выручка — суммы сделок «Передано в доставку» с этих лидов; продажи — по дате заявки (свежие лиды ещё дозревают).
        «Реклама / выручка» — какую долю выручки съела реклама: если маржа товара ниже — реклама в минус.
        ${anySet ? 'Прибыль с продажи = средний чек × (маржа − комиссия банка) − доставка; предельная цена лида = прибыль × конверсия лида в продажу × запас — это цель tCPA.' : '<b>Маржа и комиссии банков не заданы</b> — прибыль, окупаемость и предельную цену лида не считаем, чтобы не выдумывать.'}</div></div>`;
    const h1 = root.querySelector('h1 + p.sub') || root.querySelector('h1');
    h1.insertAdjacentHTML('afterend', html);
  })(PAGES.sales);
})();
