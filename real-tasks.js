/* Рабочая версия: «Задачи» — по разговорам с лидами (REAL.x.tasks, analytics-local/calltasks.py).
   Позвонить сейчас (вовлечённые, давно без контакта), обещали перезвонить, статус спорит с разговором, закрыт без дозвона.
   В Битрикс ничего не пишем: ссылка ведёт на лид, отметка «Готово» общая (bgm.tasksDone → /api/shared). На публичном макете — демо-данные из demo-x.js. */
'use strict';
(function () {
  const TK = window.REAL_ON ? (window.REAL && REAL.x && REAL.x.tasks) : (typeof DEMO_X !== 'undefined' && DEMO_X.tasks);  // на макете — выдуманные
  if (!TK || !TK.tasks) return;
  const KIND = {
    promise: ['Обещали перезвонить', 'need', 'm_clock'], fix_status: ['Проверить статус', 'info', 'm_bug'],
    call_now: ['Позвонить сейчас', 'ok', 'm_fire'], deferred: ['Отложили до…', 'info', 'm_hold'], retry: ['Закрыт без дозвона', 'neutral', 'm_phone'],
  };
  const ORDER = ['call_now', 'deferred', 'promise', 'fix_status', 'retry'];
  const PAGE = 40;
  const dd = d => d ? d.slice(8, 10) + '.' + d.slice(5, 7) : '—';
  const days = n => n === 0 ? 'сегодня' : n === 1 ? 'вчера' : `${n} дн. назад`;
  const done = () => store.get('tasksDone', {});

  GROUPS.find(g => g.k === 'today').pages.splice(2, 0, ['tasks', 'Задачи']);
  if (typeof DIR_NAV !== 'undefined') DIR_NAV.push('tasks');
  if (typeof ROP_PAGES !== 'undefined') ROP_PAGES.push('tasks');

  function row(t, isDone) {
    const k = KIND[t.kind];
    const lead = t.url ? `<a href="${esc(t.url)}" target="_blank" rel="noopener">лид ${esc(t.lead)}</a>` : `лид ${esc(t.lead)}`;
    return `<div class="tk${isDone ? ' tk-done' : ''}">
      <div class="tk-h"><span class="pill ${k[1]}">${k[0]}</span>${t.checked === 'ok' ? '<span class="pill ok" title="Вторая, более сильная модель прочитала разговор и комментарии и согласна">✓ перепроверено</span>' : t.checked === 'weak' ? '<span class="pill neutral" title="Вторая модель: повод слабый — звонить по желанию">слабый повод</span>' : t.checked === null ? '<span class="pill need" title="Вторая модель ещё не проверяла">не перепроверено</span>' : ''}<b>${lead}</b><span class="muted small">${esc(t.product || '')} · ${esc(t.mgr)} · заявка ${dd(t.date)} · «${esc(t.status || '')}»</span>
        <span class="tk-sc" title="Вовлечённость лида по разговорам (0–100)">${t.score}</span></div>
      <div class="tk-t">${esc(t.text)}</div>
      ${t.repeat ? `<div class="small"><span class="pill neutral">ещё ${t.repeat} заявк${t.repeat === 1 ? 'а' : 'и'} этого человека</span> — проверьте историю перед звонком</div>` : ''}
      <div class="small muted">последний звонок: ${t.last ? `${dd(t.last)} ${t.last.slice(11, 16)} (${days(t.idle)})` : 'не было'}${t.why && t.why.length ? ' · ' + t.why.map(esc).join(', ') : ''}</div>
      ${(t.also || []).length ? `<div class="small">${t.also.map(a => `<span class="pill ${KIND[a.kind][1]}">${KIND[a.kind][0]}</span> ${esc(a.text)}`).join('<br>')}</div>` : ''}
      ${t.quote ? `<details class="small"><summary>Из разговора</summary><q>${esc(t.quote)}</q></details>` : ''}
      <div class="tk-a"><button class="btn ghost" data-tkd="${esc(t.lead)}" aria-pressed="${isDone}">${isDone ? '↺ Вернуть' : '✓ Готово'}</button></div></div>`;
  }

  PAGES.tasks = root => {
    const D = done(), view = state.tkView || 'list', kF = state.tkKind || 'all', mF = state.tkMgr || 'all', hide = state.tkHide !== false;
    const mgrs = [...new Set(TK.tasks.map(t => t.mgr))].sort((a, b) => a.localeCompare(b, 'ru'));
    const has = (t, k) => t.kind === k || (t.also || []).some(a => a.kind === k);
    const pass = t => (kF === 'all' || has(t, kF)) && (mF === 'all' || t.mgr === mF) && (!hide || !D[t.lead]);
    const shown = TK.tasks.filter(pass);
    const lim = state.tkLim || PAGE;
    const n = k => TK.tasks.filter(t => has(t, k) && !D[t.lead]).length;  // с пометками: лид с двумя проблемами — в обеих плитках
    const seg = (id, cur, opts) => `<div class="seg" id="${id}">${opts.map(([k, nm]) => `<button data-k="${k}" class="${cur === k ? 'on' : ''}" aria-pressed="${cur === k}">${nm}</button>`).join('')}</div>`;
    let body = '';
    if (view === 'list') {
      body = shown.slice(0, lim).map(t => row(t, !!D[t.lead])).join('') || '<div class="muted">Задач нет — смените фильтры.</div>';
      if (shown.length > lim) body += `<div style="text-align:center;margin:12px 0"><button class="btn ghost" id="tkMore">Показать ещё ${fmt(Math.min(PAGE, shown.length - lim))}</button></div>`;
    } else if (view === 'mgr') {
      const by = {};
      shown.forEach(t => (by[t.mgr] = by[t.mgr] || []).push(t));
      body = Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([m, L]) => `<section class="card tk-m"><h3 class="h3">${esc(m)} <span class="muted small">${fmt(L.length)} задач · ${ORDER.map(k => { const c = L.filter(t => t.kind === k).length; return c ? `${KIND[k][0].toLowerCase()} ${c}` : ''; }).filter(Boolean).join(' · ')}</span></h3>
        ${L.slice(0, 15).map(t => row(t, !!D[t.lead])).join('')}${L.length > 15 ? `<p class="small muted">и ещё ${L.length - 15} — выберите менеджера в фильтре, чтобы увидеть все.</p>` : ''}</section>`).join('') || '<div class="muted">Задач нет.</div>';
    } else {
      const st = (v, nm) => `<div><div class="st-v num">${fmt(v)}</div><div class="small muted">${nm}</div></div>`;
      body = `<div class="tk-boss">${TK.boss.map(b => `<section class="card"><h3 class="h3">${esc(b.mgr)} <span class="muted small">лидов ${fmt(b.leads)}, разобрано ИИ ${fmt(b.checked)}</span></h3>
          <div class="tk-st">${st(b.promise, 'обещали — нет звонка')}${st(b.fix, 'закрыт вопреки разговору')}${st(b.retry, 'закрыт без дозвона')}${st(b.call, 'позвонить сейчас')}${st(b.deferred || 0, 'отложили до…')}</div>
          <ul class="tk-ul">${b.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
          <button class="btn ghost" data-tkm="${esc(b.mgr)}">Открыть его задачи →</button></section>`).join('')}</div>
        ${(TK.script || []).length ? (() => {
          const names = ['приветствие', 'потребность', 'презентация', 'условия', 'возражения', 'закрытие', 'следующий шаг', 'мессенджер', 'ведение разговора', 'задача в CRM', 'статус в CRM'];
          const cell = v => v ? `<td class="num" title="разговоров с оценкой: ${fmt(v[1])}">${v[0] < 50 ? `<b>${fmt(v[0])} %</b>` : fmt(v[0]) + ' %'}</td>` : '<td class="num muted">—</td>';
          return `<h3 class="h3" style="margin-top:18px">Критерии продаж по менеджерам</h3>
          <p class="small muted">Разбор каждого разговора ИИ по общим правилам продаж по телефону (своего скрипта компании нет): «да» = 100, «частично» = 50, «нет» = 0, где повода не было — не считается. Жирным — меньше 50 %.</p>
          <div class="tbl-wrap"><table><thead><tr><th class="nosort">Менеджер</th><th class="nosort">Разговоров</th><th class="nosort">Итого</th>${names.map(n => `<th class="nosort">${n}</th>`).join('')}</tr></thead><tbody>
          ${TK.script.map(s => `<tr><td>${esc(s.mgr)}</td><td class="num">${fmt(s.n)}</td><td class="num"><b>${s.score == null ? '—' : fmt(s.score) + ' %'}</b></td>${names.map(n => cell(s.crit[n])).join('')}</tr>`).join('')}</tbody></table></div>`;
        })() : ''}
        <h3 class="h3" style="margin-top:18px">Почему верить «вовлечённости»</h3>
        <p class="small muted">Лиды с разговором за 45 дней: чем выше балл, тем чаще лид стал квалом или продажей. «Позвонить сейчас» — от 60.</p>
        <div class="tbl-wrap"><table><thead><tr><th class="nosort">Балл</th><th class="nosort">Лидов с разговором</th><th class="nosort">Стали квалом / продажей</th></tr></thead><tbody>
        ${TK.calib.map(c => `<tr><td>${esc(c[0])}</td><td class="num">${fmt(c[1])}</td><td class="num"><b>${c[2] == null ? '—' : fmt(c[2], 1) + ' %'}</b></td></tr>`).join('')}</tbody></table></div>`;
    }
    root.insertAdjacentHTML('beforeend', `
      <h1>Задачи</h1>
      <p class="sub">Из разговоров с лидами за 45 дней (с ${dd(TK.since)}): кому звонить сейчас, где обещали перезвонить и не перезвонили, где статус в CRM спорит с разговором. Разобрано ИИ ${fmt(TK.carded)} из ${fmt(TK.leads)} лидов. Данные на ${dd(TK.asOf)}.</p>
      <div class="cr-sum">${[['all', 'm_lib', 'Все открытые', TK.tasks.filter(t => !D[t.lead]).length], ...ORDER.map(k => [k, KIND[k][2], KIND[k][0], n(k)])].map(([k, ic, nm, v]) =>
        `<button class="stile cr-f ${kF === k ? 'on' : ''}" data-tkk="${k}" aria-pressed="${kF === k}"><span class="st-i">${icon(ic, 18)}</span><div class="st-l">${nm}</div><div class="st-v num">${fmt(v)}</div></button>`).join('')}</div>
      <div class="toolbar">${seg('tkView', view, [['list', 'Список по важности'], ['mgr', 'Менеджерам'], ['boss', 'Руководителю']])}
        <label class="small muted">Менеджер <select id="tkMgr" aria-label="Менеджер"><option value="all">Все</option>${mgrs.map(m => `<option${mF === m ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
        <label class="small"><input type="checkbox" id="tkHide"${hide ? ' checked' : ''}> скрыть сделанные</label></div>
      ${TK.gone && Object.keys(TK.gone).length ? `<p class="small"><span class="pill info">почищено по Битриксу${TK.ctxAsOf ? ' на ' + dd(TK.ctxAsOf) : ''}</span> из ${fmt(TK.raw)} кандидатов убрано ${fmt(Object.values(TK.gone).reduce((a, b) => a + b, 0))}: ${Object.entries(TK.gone).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(k)} — ${fmt(v)}`).join(', ')}.</p>` : `<p class="small"><span class="pill need">не почищено</span> нет выгрузки сделок, дел и телефонов из Битрикса (collect/leadctx.py) — в списке могут быть проданные и дубли.</p>`}
      ${view !== 'boss' ? `<p class="small muted">Показано ${fmt(Math.min(view === 'list' ? lim : shown.length, shown.length))} из ${fmt(shown.length)} · сделано ${fmt(Object.keys(D).length)}</p>` : ''}
      ${body}
      <div class="caveat">Вовлечённость (0–100) — из разговоров: длина разговора, речь об анкете/паспорте, доставке, платеже, характеристиках, перезванивал ли клиент сам, оценка разговора ИИ. Проверено на квалах (таблица во вкладке «Руководителю»).
        «Обещали перезвонить» — в разговоре или комментарии договорились о следующем звонке/анкете, а исходящих после этого 3+ дня нет. «Проверить статус» — ИИ прочитал разговор и комментарии и считает, что «Отказ»/«НБТ»/«Спам» поставлен зря. «Отложили до…» — клиент просил вернуться позже (декабрь, после Нового года, весной); дата — когда пора звонить, «пора» — уже наступила. «Закрыт без дозвона» — меньше 3 попыток, заявке до 14 дней.
        Перед показом список чистится по Битриксу: человек склеивается по телефону и контакту; убираются те, у кого есть сделка (продано или в работе), открытое дело с перезвоном, заявка-квал, другие заявки в спаме, или есть более новая заявка. Задачи Битрикса (раздел «Задачи») вебхуку закрыты — их не видим. Расшифрованы звонки по 10.12; новые звонки без расшифровки задачи не дают. В Битрикс ничего не пишется — откройте лид по ссылке. «Готово» видят все, кто входит в дашборд. «Перепроверено» — вторая, более сильная модель прочитала разговор и все комментарии и согласна; «слабый повод» — звонить по желанию; задачи, где она нашла ошибку, убраны.</div>`);
    root.querySelectorAll('[data-tkk]').forEach(b => b.onclick = () => { state.tkKind = b.dataset.tkk; state.tkLim = PAGE; render(); });
    root.querySelectorAll('#tkView button').forEach(b => b.onclick = () => { state.tkView = b.dataset.k; render(); });
    root.querySelector('#tkMgr').onchange = e => { state.tkMgr = e.target.value; state.tkLim = PAGE; render(); };
    root.querySelector('#tkHide').onchange = e => { state.tkHide = e.target.checked; render(); };
    root.querySelectorAll('[data-tkd]').forEach(b => b.onclick = () => {
      const d = done(), id = b.dataset.tkd;
      if (d[id]) delete d[id]; else d[id] = new Date().toISOString().slice(0, 16);
      store.set('tasksDone', d); const y = window.scrollY; render(); window.scrollTo(0, y);
    });
    root.querySelectorAll('[data-tkm]').forEach(b => b.onclick = () => { state.tkMgr = b.dataset.tkm; state.tkView = 'list'; state.tkLim = PAGE; render(); window.scrollTo(0, 0); });
    const more = root.querySelector('#tkMore'); if (more) more.onclick = () => { state.tkLim = lim + PAGE; const y = window.scrollY; render(); window.scrollTo(0, y); };
  };
})();
