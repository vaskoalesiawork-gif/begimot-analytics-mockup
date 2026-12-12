/* Рабочая версия: «База креативов» — все картинки и видео, что загружали в Google и Директ (REAL.x.library, collect/library.py).
   Превью — настоящие (ссылки сетей), итоги за всё время или за выбранный период. На публичном макете REAL нет — остаётся демо. */
'use strict';
(function () {
  const X = window.REAL && REAL.x, LB = X && X.library;
  if (!window.REAL_ON || !LB || !LB.items) return;
  if (typeof MOCK_PAGES === 'object') MOCK_PAGES.library = [];
  const CABN = Object.fromEntries(CABS.map(c => [c.id, c]));
  const ST = { 'в рекламе': ['live', 'ok', 'В рекламе'], 'был в рекламе': ['was', 'neutral', 'Был в рекламе'], 'не использовался': ['never', 'need', 'Не использовался'] };
  const PAGE = 60;
  const dd = d => d ? d.slice(8, 10) + '.' + d.slice(5, 7) : '';

  // итоги креатива: «всё время» — показы/клики/расход/конверсии из отчёта сети, лиды и квалы — с начала окна; «период» — по дням выбранного периода
  function tot(c, mode) {
    const I = rangeIdx(), d0 = mode === 'life' ? DAYS[0] : DAYS[I[0]], d1 = mode === 'life' ? DAYS[DAYS.length - 1] : DAYS[I[I.length - 1]];
    const s = [0, 0, 0, 0, 0, 0, 0, 0]; let any = false;
    (c.days || []).forEach(r => { if (r[0] >= d0 && r[0] <= d1) { any = true; for (let i = 1; i <= 8; i++) s[i - 1] += r[i] || 0; } });
    if (mode === 'life') {
      if (!c.life) return any ? s : null;
      return [c.life[0], c.life[1], c.life[2], c.life[3] || 0, s[4], s[5], s[6], s[7]];
    }
    return any ? s : null;
  }

  const SORTS = [['cost', 'Расход'], ['impr', 'Показы'], ['clicks', 'Клики'], ['ctr', 'CTR'], ['conv', 'Конверсии Google / квалы Директа'],
    ['cpa', 'Цена конверсии / квала'], ['leads', 'Лиды (Директ)'], ['name', 'Название']];
  const ASC_FIRST = { cpa: 1, name: 1 };  // по умолчанию: дешевле и по алфавиту — сверху

  // показатели карточки: место показа выбрано — цифры этого места за всё время (по дням по местам сети не отдают)
  function met(c, t, pl) {
    if (pl !== 'all') {
      const v = (c.nets || {})[pl];
      if (!v) return null;
      return { impr: v[0], clicks: v[1], cost: v[2], conv: c.src === 'google' ? (v[3] || 0) : null, leads: null, qual: null, place: true };
    }
    if (!t) return null;
    return { impr: t[0], clicks: t[1], cost: t[2], conv: c.src === 'google' ? t[3] : t[5], leads: c.src === 'yandex' ? t[4] : null, qual: c.src === 'yandex' ? t[5] : null };
  }

  function list() {
    const mode = state.lbMode || 'life', nF = state.lbSrc || 'all', tF = state.lbType || 'all', sF = state.lbSt || 'all', q = (state.lbQ || '').toLowerCase();
    const tyF = state.lbTy || 'all', plF = state.lbPl || 'all';
    const pre = LB.items.filter(c => (state.site === 'all' || !CABN[c.cab] || CABN[c.cab].site === state.site || CABN[c.cab].site === 'both')
      && (state.cab === 'all' || !state.cab || c.cab === state.cab)
      && (nF === 'all' || c.src === nF) && (tF === 'all' || c.kind === tF)
      && (!q || (c.name + ' ' + (c.camps || []).join(' ')).toLowerCase().includes(q)));
    // варианты фильтров «тип рекламы» и «место показа» — из того, что осталось после сети/вида/поиска
    const tyOpts = {}, plOpts = {};
    pre.forEach(c => { (c.ty || []).forEach(k => tyOpts[k] = (tyOpts[k] || 0) + 1); Object.keys(c.nets || {}).forEach(k => plOpts[k] = (plOpts[k] || 0) + 1); });
    const base = pre.filter(c => (tyF === 'all' || (c.ty || []).includes(tyF)) && (plF === 'all' || (c.nets || {})[plF]))
      .map(c => { const t = tot(c, mode); return { ...c, t, m: met(c, t, plF) }; });
    const shown = base.filter(c => sF === 'all' || ST[c.status][0] === sF);
    const so = state.lbSort || 'cost', dir = state.lbDir || (ASC_FIRST[so] ? 'asc' : 'desc');
    const key = {
      cost: m => m.cost, impr: m => m.impr, clicks: m => m.clicks, ctr: m => m.impr >= 100 ? m.clicks / m.impr : null,
      conv: m => m.conv, cpa: m => m.conv >= 1 ? m.cost / m.conv : null, leads: m => m.leads,  // цена — от 1 конверсии/квала: дробные конверсии Google дают бессмысленную цену
    }[so];
    if (so === 'name') shown.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ru') * (dir === 'asc' ? 1 : -1));
    else shown.sort((a, b) => {
      const x = a.m ? key(a.m) : null, y = b.m ? key(b.m) : null;
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;  // без цифр — всегда внизу
      return dir === 'asc' ? x - y : y - x;
    });
    return { base, shown, mode, nF, tF, sF, so, dir, tyF, plF, tyOpts, plOpts };
  }

  const share = nets => { const all = Object.values(nets || {}).reduce((a, v) => a + v[0], 0); return all ? Object.entries(nets).filter(([, v]) => v[0]).slice(0, 3).map(([k, v]) => `${esc(k)} ${Math.round(v[0] / all * 100)} %`).join(' · ') : ''; };

  function card(c) {
    const m = c.m, cab = CABN[c.cab] || { name: c.cab }, st = ST[c.status];
    const ctr = m && m.impr ? m.clicks / m.impr * 100 : null;
    const money = !m ? '<div class="small muted">показов не было</div>' : `<div class="lb-m">
      <span><b class="num">${fmt(m.impr)}</b><small>показов</small></span>
      <span><b class="num">${ctr == null ? '—' : pct(ctr, 2)}</b><small>CTR</small></span>
      <span><b class="num">${fmt(m.cost)}</b><small>BYN</small></span>
      ${c.src === 'google' ? `<span><b class="num">${fmt(m.conv, 1)}</b><small>конв. Google</small></span><span><b class="num">${m.conv >= 1 ? fmt(m.cost / m.conv) : '—'}</b><small>BYN/конв.</small></span>`
        : m.place ? `<span class="lb-na"><small>лиды и квалы по местам показа Директ не делит</small></span>`
        : `<span><b class="num">${fmt(m.leads)}</b><small>лидов</small></span><span><b class="num">${fmt(m.qual)}</b><small>квалов</small></span><span><b class="num">${m.qual >= 1 ? fmt(m.cost / m.qual) : '—'}</b><small>BYN/квал</small></span>`}</div>`;
    const where = share(c.nets);
    return `<div class="lc lb ${st[0]}" data-lb="${esc(c.id)}">
      <a class="lb-th" href="${esc(c.open || c.thumb || '#')}" target="_blank" rel="noopener" title="Открыть оригинал">
        ${c.thumb ? `<img decoding="async" referrerpolicy="no-referrer" data-src="${esc(c.thumb)}" alt="${esc(c.name)}">` : `<span class="muted small">нет превью</span>`}
        ${c.kind === 'video' ? `<span class="lb-play">${icon('m_video', 14)} видео</span>` : ''}</a>
      <div class="lc-b"><div class="lc-h">${logo(SRC[c.src])}<b title="${esc(c.name)}">${esc(c.name || 'без имени')}</b></div>
        <div class="small muted">${esc(cab.name)}${c.w && c.h ? ` · ${c.w}×${c.h}` : ''}${c.places ? ` · ${c.src === 'google' ? 'групп' : 'объявлений'}: ${c.places}` : ''}</div>
        <div class="lc-st"><span class="pill ${st[1]}">${st[2]}</span>${(c.ty || []).map(t => `<span class="pill info">${esc(t)}</span>`).join('')}${c.product && c.product !== 'all' ? `<span class="small muted">${esc(c.product)}</span>` : ''}</div>
        ${money}
        ${where ? `<div class="small lb-c" title="Где показывали за всё время (доля показов)"><span class="muted">Где:</span> ${where}</div>` : ''}
        ${(c.camps || []).length ? `<div class="small muted lb-c" title="${esc(c.camps.join('\n'))}">${esc(c.camps[0])}${c.camps.length > 1 ? ` и ещё ${c.camps.length - 1}` : ''}</div>` : ''}
        ${c.status !== 'не использовался' ? `<button class="btn ghost lb-more" data-lbd="${esc(c.id)}">${icon('m_users', 14)} Аудитория и площадки</button>` : ''}</div></div>`;
  }

  // ---- подробности креатива: где показывали, кто видел, на кого нацеливали, площадки (GET /api/library/<id>) ----
  const rowsBars = (obj, withConv) => {
    const e = Object.entries(obj || {}); const all = e.reduce((a, [, v]) => a + v[0], 0);
    if (!e.length || !all) return '<div class="small muted">нет данных</div>';
    return `<table class="lbd-t"><tbody>${e.map(([k, v]) => `<tr><td>${esc(k)}</td>
      <td class="lbd-bar"><span style="width:${Math.max(2, Math.round(v[0] / all * 100))}%"></span></td><td class="num">${Math.round(v[0] / all * 100)} %</td>
      <td class="num muted" title="CTR">${v[0] ? pct(v[1] / v[0] * 100, 2) : '—'}</td>${withConv ? `<td class="num muted" title="конверсии Google">${fmt(v[3] || 0, 1)}</td>` : ''}</tr>`).join('')}</tbody></table>`;
  };
  function detailHtml(c, d) {
    const g = c.src === 'google';
    const nets = Object.entries(c.nets || {}), nAll = nets.reduce((a, [, v]) => a + v[0], 0);
    const life = c.life;
    return `<div class="lbd-top">
        ${c.thumb ? `<a href="${esc(c.open || c.thumb)}" target="_blank" rel="noopener"><img referrerpolicy="no-referrer" src="${esc(c.thumb)}" alt="${esc(c.name)}"></a>` : ''}
        <div class="lbd-f"><div>${logo(SRC[c.src])} <b>${esc((CABN[c.cab] || { name: c.cab }).name)}</b> · ${esc(c.kind === 'video' ? 'видео' : 'картинка')}${c.w && c.h ? ` ${c.w}×${c.h}` : ''}</div>
          <div class="lc-st"><span class="pill ${ST[c.status][1]}">${ST[c.status][2]}</span>${(c.ty || []).map(t => `<span class="pill info">${esc(t)}</span>`).join('')}</div>
          ${life ? `<div class="lb-m"><span><b class="num">${fmt(life[0])}</b><small>показов</small></span><span><b class="num">${life[0] ? pct(life[1] / life[0] * 100, 2) : '—'}</b><small>CTR</small></span>
            <span><b class="num">${fmt(life[2])}</b><small>BYN</small></span>${g ? `<span><b class="num">${fmt(life[3] || 0, 1)}</b><small>конв. Google</small></span>` : ''}</div><div class="small muted">за всё время</div>` : ''}
          <div class="small">${(d.groups || []).map(r => `<div>${r[3] ? '●' : '○'} ${esc(r[0] || '')}${r[1] ? ' → ' + esc(r[1]) : ''}${r[2] && !g ? ` <span class="muted">(${esc(r[2])})</span>` : r[2] === 'ad' ? ' <span class="muted">(объявление)</span>' : ''}</div>`).join('')}</div></div></div>
      <section class="lbd-sec"><h3>Где показывали <small class="muted">за всё время, доля показов</small></h3>
        ${nets.length ? `<table class="lbd-t wide"><thead><tr><th>Место</th><th></th><th class="num">Показы</th><th class="num">Клики</th><th class="num">CTR</th><th class="num">Расход, BYN</th>${g ? '<th class="num">Конв.</th>' : ''}</tr></thead><tbody>
          ${nets.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="lbd-bar"><span style="width:${Math.max(2, Math.round(v[0] / nAll * 100))}%"></span></td><td class="num">${fmt(v[0])}</td><td class="num">${fmt(v[1])}</td>
            <td class="num">${v[0] ? pct(v[1] / v[0] * 100, 2) : '—'}</td><td class="num">${fmt(v[2])}</td>${g ? `<td class="num">${fmt(v[3] || 0, 1)}</td>` : ''}</tr>`).join('')}</tbody></table>`
          : '<div class="small muted">нет данных</div>'}</section>
      <section class="lbd-sec"><h3>Кто видел <small class="muted">${esc(d.demoScope || '')}</small></h3>
        ${!Object.keys(d.age || {}).length && g ? '<p class="small muted">Пол и возраст по картинкам в PMax Google не отдаёт. Ниже — на кого нацеливали (сигналы аудитории). Устройства — по самому креативу.</p>' : ''}
        <div class="lbd-3">${Object.keys(d.age || {}).length ? `<div><h4>Возраст</h4>${rowsBars(d.age)}</div>` : ''}${Object.keys(d.gender || {}).length ? `<div><h4>Пол</h4>${rowsBars(d.gender)}</div>` : ''}
          <div><h4>Устройство</h4>${rowsBars(d.dev, g)}</div></div>
        <p class="small muted">Полоса — доля показов, серым — CTR${g ? ' и конверсии Google' : ''}.</p></section>
      <section class="lbd-sec"><h3>На кого нацеливали</h3>
        ${(d.targets || []).length ? `<ul class="lbd-tg">${d.targets.map(t => `<li><b>${esc(t.name)}</b>${t.text ? ` — ${esc(t.text)}` : ''} <span class="small muted">(${esc(t.where)})</span></li>`).join('')}</ul>`
          : `<p class="small muted">${g ? 'Без сигналов аудитории: Google подбирал аудиторию сам.' : 'Без условий по аудитории: показ по ключевым фразам и автотаргетингу.'}</p>`}
        ${(d.geo || []).length ? `<p class="small"><span class="muted">Регионы:</span> ${d.geo.map(esc).join(', ')}</p>` : ''}
        ${!g && (d.targets || []).some(t => /интерес/i.test(t.text)) ? '<p class="small muted">Названия интересов в сегментах Директ через API не отдаёт — только число условий.</p>' : ''}</section>
      <section class="lbd-sec"><h3>Площадки <small class="muted">${esc(d.plcScope || '')}</small></h3>
        ${(d.plc || []).length ? `<table class="lbd-t wide"><thead><tr><th>Площадка</th><th>Вид</th><th class="num">Показы</th><th class="num">Клики</th><th class="num">Расход, BYN</th></tr></thead><tbody>
          ${d.plc.map(r => `<tr><td class="lbd-pn" title="${esc(r[0])}">${esc(r[0])}</td><td class="muted">${esc(r[1] || '')}</td><td class="num">${fmt(r[2])}</td><td class="num">${r[3] == null ? '—' : fmt(r[3])}</td><td class="num">${r[4] == null ? '—' : fmt(r[4], 2)}</td></tr>`).join('')}</tbody></table>`
          : '<div class="small muted">нет данных</div>'}</section>`;
  }
  function openDetail(id) {
    const c = LB.items.find(x => x.id === id); if (!c) return;
    let dlg = document.getElementById('lbd');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'lbd'; dlg.className = 'lbd'; document.body.appendChild(dlg); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); }
    dlg.innerHTML = `<div class="lbd-h"><b title="${esc(c.name)}">${esc(c.name || 'без имени')}</b><button class="btn ghost" data-close aria-label="Закрыть">✕</button></div><div class="lbd-b"><p class="muted">Загружаю…</p></div>`;
    dlg.querySelector('[data-close]').onclick = () => dlg.close();
    if (!dlg.open) dlg.showModal();
    fetch('/api/library/' + encodeURIComponent(id), { cache: 'no-store' }).then(r => r.json()).then(d => {
      dlg.querySelector('.lbd-b').innerHTML = d && d.ok ? detailHtml(c, d) : `<p class="muted">${esc((d && d.error) || 'Нет подробностей')}</p>`;
    }).catch(e => { dlg.querySelector('.lbd-b').innerHTML = `<p class="muted">Не удалось загрузить: ${esc(String(e))}</p>`; });
  }

  PAGES.library = root => {
    const { base, shown, mode, nF, tF, sF, so, dir, tyF, plF, tyOpts, plOpts } = list();
    const n = k => base.filter(c => ST[c.status][0] === k).length;
    const lim = state.lbLim || PAGE;
    const I = rangeIdx();
    const per = `${dd(DAYS[I[0]])}–${dd(DAYS[I[I.length - 1]])}`;
    const seg = (id, cur, opts) => `<div class="seg" id="${id}">${opts.map(([k, nm]) => `<button data-k="${k}" class="${cur === k ? 'on' : ''}" aria-pressed="${cur === k}">${nm}</button>`).join('')}</div>`;
    const sum = shown.reduce((a, c) => { if (c.m) { a[0] += c.m.cost; a[1] += c.m.leads || 0; a[2] += c.m.qual || 0; } return a; }, [0, 0, 0]);
    const sel = (id, cur, all, opts, label) => `<select id="${id}" aria-label="${label}" title="${label}"><option value="all">${all}</option>${opts.map(([k, nm]) => `<option value="${esc(k)}"${cur === k ? ' selected' : ''}>${esc(nm)}</option>`).join('')}</select>`;
    const cnt = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, `${k} (${v})`]);
    root.insertAdjacentHTML('beforeend', `
      <h1>База креативов</h1>
      <p class="sub">Все картинки и видео, что загружали в Google и Директ (${fmt(LB.items.length)}), — с превью, статусом и итогами. Данные сетей на ${dd(LB.asOf)}. Клик по превью — оригинал.</p>
      <div class="cr-sum">${[['all', 'm_lib', 'Всего', base.length], ['live', 'm_romi', 'В рекламе', n('live')], ['was', 'm_hist', 'Был в рекламе', n('was')], ['never', 'm_trash', 'Не использовался', n('never')]].map(([k, ic, nm, v]) =>
        `<button class="stile cr-f ${sF === k ? 'on' : ''}" data-lbst="${k}" aria-pressed="${sF === k}"><span class="st-i">${icon(ic, 18)}</span><div class="st-l">${nm}</div><div class="st-v num">${fmt(v)}</div></button>`).join('')}</div>
      <div class="toolbar">${seg('lbMode', mode, [['life', 'За всё время'], ['period', `За период ${per}`]])}
        ${seg('lbSrc', nF, [['all', 'Все сети'], ['google', `${logo(SRC.google)} Google`], ['yandex', `${logo(SRC.yandex)} Директ`]])}
        ${seg('lbType', tF, [['all', 'Все'], ['image', 'Картинки'], ['video', 'Видео']])}
        <input class="lib-q" id="lbQ" type="search" placeholder="Поиск: имя файла, кампания…" value="${esc(state.lbQ || '')}" aria-label="Поиск по креативам"></div>
      <div class="toolbar lb-tb">
        <label class="small muted">Тип рекламы ${sel('lbTy', tyF, 'Все типы', cnt(tyOpts), 'Тип рекламы')}</label>
        <label class="small muted">Место показа ${sel('lbPl', plF, 'Все места', cnt(plOpts), 'Место показа')}</label>
        <label class="small muted">Сортировка <select id="lbSortSel" aria-label="Сортировка">${SORTS.map(([k, nm]) => `<option value="${k}"${so === k ? ' selected' : ''}>${nm}</option>`).join('')}</select></label>
        <button class="btn ghost" id="lbDir" title="Сменить направление">${dir === 'asc' ? '↑ по возрастанию' : '↓ по убыванию'}</button></div>
      ${plF !== 'all' ? `<p class="small"><span class="pill info">${esc(plF)}</span> цифры карточек — только по этому месту и за всё время (по дням сети по местам не делят).</p>` : ''}
      <p class="small muted" id="lbTot">Показано ${fmt(Math.min(lim, shown.length))} из ${fmt(shown.length)} · расход ${fmt(sum[0])} BYN${sum[1] ? ` · лидов ${fmt(sum[1])}, квалов ${fmt(sum[2])} (Директ)` : ''}</p>
      <div class="lib">${shown.slice(0, lim).map(card).join('') || '<div class="muted">Ничего не нашлось — смените фильтры.</div>'}</div>
      ${shown.length > lim ? `<div style="text-align:center;margin:12px 0"><button class="btn ghost" id="lbMore">Показать ещё ${fmt(Math.min(PAGE, shown.length - lim))}</button></div>` : ''}
      <div class="caveat">Тип рекламы: у Google — тип кампании (PMax, Demand Gen…), у Директа — формат объявления. Цена конверсии/квала — когда их хотя бы 1 (у Google конверсии бывают дробными). Место показа — сеть, где был показ (YouTube, Discover, КМС — сайты и приложения, Gmail, поиск; у Директа — поиск или РСЯ). «Аудитория и площадки» — кто видел (пол, возраст, устройство), на кого нацеливали и на каких сайтах крутилось.
        Google считает показы, клики, расход и конверсии по каждой картинке и видео внутри PMax, но заявку CRM к картинке не привязать (в метке — номер группы), поэтому у Google — конверсии кабинета; лиды и квалы по группам — в «Креативах».
        Директ: картинка или видео → объявления, где они стоят. «За всё время» — показы, клики и расход из отчёта Директа за всю историю, лиды и квалы — с ${dd(DAYS[0])}. Если в объявлении и картинка, и видео — итоги засчитаны обоим.
        Расход Google за всё время — по курсу на ${dd(DAYS[DAYS.length - 1])}. TikTok и Meta появятся после токенов.</div>`);
    root.querySelectorAll('[data-lbst]').forEach(b => b.onclick = () => { state.lbSt = b.dataset.lbst; state.lbLim = PAGE; render(); });
    root.querySelector('#lbTy').onchange = e => { state.lbTy = e.target.value; state.lbLim = PAGE; render(); };
    root.querySelector('#lbPl').onchange = e => { state.lbPl = e.target.value; state.lbLim = PAGE; render(); };
    root.querySelector('#lbSortSel').onchange = e => { state.lbSort = e.target.value; state.lbDir = null; state.lbLim = PAGE; render(); };
    root.querySelector('#lbDir').onclick = () => { state.lbDir = dir === 'asc' ? 'desc' : 'asc'; state.lbLim = PAGE; render(); };
    root.querySelectorAll('[data-lbd]').forEach(b => b.onclick = () => openDetail(b.dataset.lbd));
    [['lbMode', 'lbMode'], ['lbSrc', 'lbSrc'], ['lbType', 'lbType']].forEach(([id, k]) => root.querySelectorAll(`#${id} button`).forEach(b => b.onclick = () => { state[k] = b.dataset.k; if (k === 'lbSrc') { state.lbTy = 'all'; state.lbPl = 'all'; } state.lbLim = PAGE; render(); }));
    // превью грузим, когда карточка видна (свой наблюдатель: loading="lazy" срабатывает не во всех встроенных браузерах)
    const imgs = [...root.querySelectorAll('.lb-th img[data-src]')], put = i => { if (i.dataset.src) { i.src = i.dataset.src; i.removeAttribute('data-src'); } };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { put(e.target); io.unobserve(e.target); } }), { rootMargin: '400px' });
      imgs.forEach(i => io.observe(i));
      imgs.slice(0, 12).forEach(put);
    } else imgs.forEach(put);
    // запасной путь: если наблюдатель не сработал (страница в фоне, особый скролл), догружаем по 12 штук
    let k = 12; const drip = () => { if (!document.body.contains(root) || k >= imgs.length) return; imgs.slice(k, k + 12).forEach(put); k += 12; setTimeout(drip, 600); };
    setTimeout(drip, 1500);
    const more = root.querySelector('#lbMore'); if (more) more.onclick = () => { state.lbLim = lim + PAGE; const y = window.scrollY; render(); window.scrollTo(0, y); };
    const qi = root.querySelector('#lbQ'); let tmr;
    qi.oninput = () => { clearTimeout(tmr); tmr = setTimeout(() => { state.lbQ = qi.value; state.lbLim = PAGE; render(); const n2 = $('#lbQ'); n2.focus(); n2.setSelectionRange(n2.value.length, n2.value.length); }, 250); };
  };
  // из «Креативов» — ссылка на базу всех загруженных
  PAGES.creatives = (orig => root => { orig(root); root.querySelector('h1')?.insertAdjacentHTML('afterend', `<p class="small"><a data-go="library" style="color:var(--accent);cursor:pointer">Все загруженные картинки и видео (${fmt(LB.items.length)}) с превью — в «Базе креативов» →</a></p>`);
    root.querySelectorAll('[data-go="library"]').forEach(a => a.onclick = () => go('library')); })(PAGES.creatives);
})();
