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

  function list() {
    const mode = state.lbMode || 'life', nF = state.lbSrc || 'all', tF = state.lbType || 'all', sF = state.lbSt || 'all', q = (state.lbQ || '').toLowerCase();
    const base = LB.items.filter(c => (state.site === 'all' || !CABN[c.cab] || CABN[c.cab].site === state.site || CABN[c.cab].site === 'both')
      && (state.cab === 'all' || !state.cab || c.cab === state.cab)
      && (nF === 'all' || c.src === nF) && (tF === 'all' || c.kind === tF)
      && (!q || (c.name + ' ' + (c.camps || []).join(' ')).toLowerCase().includes(q)))
      .map(c => ({ ...c, t: tot(c, mode) }));
    const shown = base.filter(c => sF === 'all' || ST[c.status][0] === sF);
    const so = state.lbSort || 'cost';
    const key = { cost: c => c.t ? c.t[2] : -1, impr: c => c.t ? c.t[0] : -1, cpq: c => c.t && c.t[5] ? -c.t[2] / c.t[5] : -1e9, conv: c => c.t ? (c.src === 'google' ? c.t[3] : c.t[5]) : -1 }[so];
    shown.sort((a, b) => key(b) - key(a));
    return { base, shown, mode, nF, tF, sF, so };
  }

  function card(c) {
    const t = c.t, cab = CABN[c.cab] || { name: c.cab }, st = ST[c.status];
    const ctr = t && t[0] ? t[1] / t[0] * 100 : null;
    const money = !t ? '<div class="small muted">показов не было</div>' : `<div class="lb-m">
      <span><b class="num">${fmt(t[0])}</b><small>показов</small></span>
      <span><b class="num">${ctr == null ? '—' : pct(ctr, 2)}</b><small>CTR</small></span>
      <span><b class="num">${fmt(t[2])}</b><small>BYN</small></span>
      ${c.src === 'google' ? `<span><b class="num">${fmt(t[3], 1)}</b><small>конв. Google</small></span><span><b class="num">${t[3] ? fmt(t[2] / t[3]) : '—'}</b><small>BYN/конв.</small></span>`
        : `<span><b class="num">${fmt(t[4])}</b><small>лидов</small></span><span><b class="num">${fmt(t[5])}</b><small>квалов</small></span><span><b class="num">${t[5] ? fmt(t[2] / t[5]) : '—'}</b><small>BYN/квал</small></span>`}</div>`;
    return `<div class="lc lb ${st[0]}" data-lb="${esc(c.id)}">
      <a class="lb-th" href="${esc(c.open || c.thumb || '#')}" target="_blank" rel="noopener" title="Открыть оригинал">
        ${c.thumb ? `<img decoding="async" referrerpolicy="no-referrer" data-src="${esc(c.thumb)}" alt="${esc(c.name)}">` : `<span class="muted small">нет превью</span>`}
        ${c.kind === 'video' ? `<span class="lb-play">${icon('m_video', 14)} видео</span>` : ''}</a>
      <div class="lc-b"><div class="lc-h">${logo(SRC[c.src])}<b title="${esc(c.name)}">${esc(c.name || 'без имени')}</b></div>
        <div class="small muted">${esc(cab.name)}${c.w && c.h ? ` · ${c.w}×${c.h}` : ''}${c.places ? ` · ${c.src === 'google' ? 'групп' : 'объявлений'}: ${c.places}` : ''}</div>
        <div class="lc-st"><span class="pill ${st[1]}">${st[2]}</span>${c.product && c.product !== 'all' ? `<span class="small muted">${esc(c.product)}</span>` : ''}</div>
        ${money}
        ${(c.camps || []).length ? `<div class="small muted lb-c" title="${esc(c.camps.join('\n'))}">${esc(c.camps[0])}${c.camps.length > 1 ? ` и ещё ${c.camps.length - 1}` : ''}</div>` : ''}</div></div>`;
  }

  PAGES.library = root => {
    const { base, shown, mode, nF, tF, sF, so } = list();
    const n = k => base.filter(c => ST[c.status][0] === k).length;
    const lim = state.lbLim || PAGE;
    const I = rangeIdx();
    const per = `${dd(DAYS[I[0]])}–${dd(DAYS[I[I.length - 1]])}`;
    const seg = (id, cur, opts) => `<div class="seg" id="${id}">${opts.map(([k, nm]) => `<button data-k="${k}" class="${cur === k ? 'on' : ''}" aria-pressed="${cur === k}">${nm}</button>`).join('')}</div>`;
    const sum = shown.reduce((a, c) => { if (c.t) { a[0] += c.t[2]; a[1] += c.t[4]; a[2] += c.t[5]; } return a; }, [0, 0, 0]);
    root.insertAdjacentHTML('beforeend', `
      <h1>База креативов</h1>
      <p class="sub">Все картинки и видео, что загружали в Google и Директ (${fmt(LB.items.length)}), — с превью, статусом и итогами. Данные сетей на ${dd(LB.asOf)}. Клик по превью — оригинал.</p>
      <div class="cr-sum">${[['all', 'm_lib', 'Всего', base.length], ['live', 'm_romi', 'В рекламе', n('live')], ['was', 'm_hist', 'Был в рекламе', n('was')], ['never', 'm_trash', 'Не использовался', n('never')]].map(([k, ic, nm, v]) =>
        `<button class="stile cr-f ${sF === k ? 'on' : ''}" data-lbst="${k}" aria-pressed="${sF === k}"><span class="st-i">${icon(ic, 18)}</span><div class="st-l">${nm}</div><div class="st-v num">${fmt(v)}</div></button>`).join('')}</div>
      <div class="toolbar">${seg('lbMode', mode, [['life', 'За всё время'], ['period', `За период ${per}`]])}
        ${seg('lbSrc', nF, [['all', 'Все сети'], ['google', `${logo(SRC.google)} Google`], ['yandex', `${logo(SRC.yandex)} Директ`]])}
        ${seg('lbType', tF, [['all', 'Все'], ['image', 'Картинки'], ['video', 'Видео']])}
        ${seg('lbSort', so, [['cost', 'По расходу'], ['impr', 'По показам'], ['conv', 'По конверсиям/квалам'], ['cpq', 'Дешёвые квалы (Директ)']])}
        <input class="lib-q" id="lbQ" type="search" placeholder="Поиск: имя файла, кампания…" value="${esc(state.lbQ || '')}" aria-label="Поиск по креативам"></div>
      <p class="small muted" id="lbTot">Показано ${fmt(Math.min(lim, shown.length))} из ${fmt(shown.length)} · расход ${fmt(sum[0])} BYN${sum[1] ? ` · лидов ${fmt(sum[1])}, квалов ${fmt(sum[2])} (Директ)` : ''}</p>
      <div class="lib">${shown.slice(0, lim).map(card).join('') || '<div class="muted">Ничего не нашлось — смените фильтры.</div>'}</div>
      ${shown.length > lim ? `<div style="text-align:center;margin:12px 0"><button class="btn ghost" id="lbMore">Показать ещё ${fmt(Math.min(PAGE, shown.length - lim))}</button></div>` : ''}
      <div class="caveat">Google считает показы, клики, расход и конверсии по каждой картинке и видео внутри PMax, но заявку CRM к картинке не привязать (в метке — номер группы), поэтому у Google — конверсии кабинета; лиды и квалы по группам — в «Креативах».
        Директ: картинка или видео → объявления, где они стоят. «За всё время» — показы, клики и расход из отчёта Директа за всю историю, лиды и квалы — с ${dd(DAYS[0])}. Если в объявлении и картинка, и видео — итоги засчитаны обоим.
        Расход Google за всё время — по курсу на ${dd(DAYS[DAYS.length - 1])}. TikTok и Meta появятся после токенов.</div>`);
    root.querySelectorAll('[data-lbst]').forEach(b => b.onclick = () => { state.lbSt = b.dataset.lbst; state.lbLim = PAGE; render(); });
    [['lbMode', 'lbMode'], ['lbSrc', 'lbSrc'], ['lbType', 'lbType'], ['lbSort', 'lbSort']].forEach(([id, k]) => root.querySelectorAll(`#${id} button`).forEach(b => b.onclick = () => { state[k] = b.dataset.k; state.lbLim = PAGE; render(); }));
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
