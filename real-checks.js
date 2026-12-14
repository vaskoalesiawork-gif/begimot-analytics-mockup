/* Рабочая версия: «Проверки без ИИ» на экране «Тревоги» (REAL.x.checks — итог engine/core/rules.py после сбора).
   Каждое правило: в порядке / проблема / нельзя проверить (с причиной). На публичном макете — демо-данные из demo-x.js. */
'use strict';
(function () {
  const C = window.REAL_ON ? (window.REAL && REAL.x && REAL.x.checks) : (typeof DEMO_X !== 'undefined' && DEMO_X.checks);  // на макете — выдуманные
  if (!C || !C.rules) return;
  const ST = { fail: ['no', 'проблема'], pass: ['ok', 'в порядке'], unknown: ['', 'нельзя проверить'] };
  const AREAS = ['учёт', 'отдел продаж', 'реклама', 'качество', 'деньги', 'данные'];
  const at = C.at ? `${C.at.slice(8, 10)}.${C.at.slice(5, 7)} ${C.at.slice(11, 16)}` : '—';

  function row(r) {
    const s = ST[r.state] || ST.unknown;
    const det = [...(r.fails || []).map(f => `<li>${esc(f.title || f.entity)}</li>`),
      ...(r.unknowns || []).slice(0, 6).map(u => `<li class="muted">${esc(u.entity)}: нельзя проверить — ${esc(u.why)}</li>`)];
    if ((r.unknowns || []).length > 6) det.push(`<li class="muted">и ещё ${r.unknowns.length - 6}</li>`);
    return `<tr class="ck-row" data-ck="${r.id}"><td><code>${r.id}</code></td><td><b>${esc(r.name)}</b><div class="small muted">${esc(r.logic)}</div>
      ${det.length ? `<ul class="ck-det small">${det.join('')}</ul>` : ''}</td>
      <td class="small">${esc(r.threshold)}</td>
      <td><span class="pill ${s[0]}">${s[1]}</span>${r.unknown && r.state !== 'unknown' ? `<div class="small muted">+ нельзя проверить: ${r.unknown}</div>` : ''}</td></tr>`;
  }

  function card() {
    const by = a => C.rules.filter(r => r.area === a).sort((x, y) => (x.state === 'fail' ? 0 : 1) - (y.state === 'fail' ? 0 : 1));
    return `<div class="card mt" id="checksCard"><div class="toolbar" style="margin:0 0 4px"><h2 style="margin:0">Проверки без ИИ</h2>
      <span class="small muted">прогон ${at} · данные по ${C.data_as_of.slice(8, 10)}.${C.data_as_of.slice(5, 7)}</span></div>
      <p class="small muted" style="margin:0 0 8px">Считает движок после каждого сбора по правилам с порогами. Проблемы попадают в тревоги выше. «Нельзя проверить» — мало данных или источник не собирается: это не «в порядке». ИИ-агент эти цифры не пересчитывает, а только объясняет.</p>
      <div class="fc-tiles"><div class="fc-t"><div class="fc-l">Проблемы</div><div class="fc-v">${C.totals.failed}</div></div>
        <div class="fc-t"><div class="fc-l">В порядке</div><div class="fc-v">${C.totals.passed}</div></div>
        <div class="fc-t"><div class="fc-l">Нельзя проверить</div><div class="fc-v">${C.rules.reduce((s, r) => s + (r.unknown || 0), 0)}</div><div class="small muted">объектов</div></div></div>
      <div class="tblwrap"><table class="fairt ck"><thead><tr><th>ID</th><th>Проверка</th><th>Порог</th><th>Итог</th></tr></thead><tbody>
      ${AREAS.map(a => { const L = by(a); return L.length ? `<tr class="ck-area"><td colspan="4">${esc(a)}</td></tr>` + L.map(row).join('') : ''; }).join('')}
      </tbody></table></div></div>`;
  }

  PAGES.alerts = (orig => root => { orig(root); const h = root.querySelector('.card'); (h || root).insertAdjacentHTML(h ? 'afterend' : 'beforeend', card()); })(PAGES.alerts);
})();
