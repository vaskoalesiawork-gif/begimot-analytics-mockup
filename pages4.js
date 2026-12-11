/* v15: История рекламы, База креативов с превью, ассеты PMax, Промпты анализов */

Object.assign(ICONS, {
  m_hist: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 4.5V8h3.5"/><path d="M12 7.5V12l3 2"/>',
  m_lib: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  m_prompt: '<path d="M4.5 5.5h15v10h-9l-4 3.5v-3.5h-2z"/><path d="M8 9.5h8M8 12.5h5"/>',
  m_copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  m_dl: '<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>',
});
(g => { const i = g.pages.findIndex(p => p[0] === 'creatives'); g.pages.splice(i + 1, 0, ['library', 'База креативов'], ['history', 'История рекламы']); })(GROUPS.find(g => g.k === 'ads'));
GROUPS.find(g => g.k === 'agent').pages.splice(2, 0, ['prompts', 'Промпты анализов']);
DIR_NAV.push('library', 'history');

const dd = d => d.slice(8, 10) + '.' + d.slice(5, 7);
const KPILL = { good: 'ok', mid: 'need', bad: 'no', info: 'info' };

/* ---------- Превью креатива (заглушка по типу и товару) ---------- */
const PRODS = [[/мотоблок|мото\b|навесн/i, 'Мотоблок', '#2e6b47'], [/трицикл/i, 'Трицикл', '#a8561a'], [/электромото/i, 'Электромото', '#0f6f7d'], [/пк|ноутбук|сборк|игров/i, 'ПК', '#34459e'], [/телефон|iphone|смартфон/i, 'Телефон', '#2b2b2b']];
const prodOf = (...ss) => { for (const s of ss) { const p = PRODS.find(([r]) => r.test(s || '')); if (p) return p; } return [null, 'Бегимот', '#5b6472']; };
function crThumb(name, src, camp) {
  const [, prod, col] = prodOf(name, camp), type = /асет-группа/i.test(name) ? 'set' : crType(name);
  const sec = (name.match(/(\d+)\s?с\b/) || [])[1], head = (name.match(/«([^»]+)»/) || [])[1] || prod;
  if (type === 'text') return `<div class="th th-text"><div class="tt-ad">Реклама · ${src === 'yandex' ? 'begimotti.by' : 'epictechno.by'}</div><div class="tt-h">${esc(head)}</div><div class="tt-d">Рассрочка без взноса, платёж в месяц, доставка по РБ.</div></div>`;
  const vert = type === 'video' && (src === 'tiktok' || /reels|шортс|ugc/i.test(name)), sq = src === 'meta' && type !== 'video';
  const [w, h] = vert ? [90, 160] : sq ? [140, 140] : [200, 112];
  const svg = type === 'set'
    ? `<svg viewBox="0 0 200 112" class="th-svg" role="img" aria-label="Превью: ${esc(name)}"><rect width="200" height="112" fill="#eef1f5"/>${[[6, 6, '#fff'], [104, 6, col], [6, 59, col], [104, 59, '#fff']].map(([x, y, f], i) => `<rect x="${x}" y="${y}" width="90" height="47" rx="5" fill="${f}" stroke="#d9dde3"/>${i === 0 ? `<text x="${x + 8}" y="${y + 20}" font-size="9" font-weight="700" fill="#1b64be">${esc(prod)} от 89 BYN</text><text x="${x + 8}" y="${y + 33}" font-size="7.5" fill="#666">в месяц, без взноса</text>` : i === 1 ? `<rect x="${x + 30}" y="${y + 10}" width="30" height="24" rx="4" fill="#fff" opacity=".85"/>` : i === 2 ? `<circle cx="${x + 45}" cy="${y + 23}" r="9" fill="#fff" opacity=".9"/><path d="M${x + 42} ${y + 18}l8 5-8 5z" fill="${col}"/>` : `<text x="${x + 8}" y="${y + 20}" font-size="8" font-weight="700" fill="#222">БЕГИМОТ</text><text x="${x + 8}" y="${y + 32}" font-size="7" fill="#666">доставка по РБ</text>`}`).join('')}</svg>`
    : `<svg viewBox="0 0 ${w} ${h}" class="th-svg" role="img" aria-label="Превью: ${esc(name)}"><rect width="${w}" height="${h}" fill="${col}"/><rect y="${h * .58}" width="${w}" height="${h * .42}" fill="#000" opacity=".22"/>
       ${type === 'video' ? `<text x="8" y="16" font-size="${vert ? 8 : 9}" font-weight="700" fill="#fff" opacity=".9">${esc(prod.toUpperCase())}</text>` : `<rect x="${w * .28}" y="${h * .18}" width="${w * .44}" height="${h * .32}" rx="6" fill="#fff" opacity=".88"/><text x="${w * .5}" y="${h * .37}" text-anchor="middle" font-size="9" font-weight="700" fill="${col}">${esc(prod.toUpperCase())}</text>`}
       <text x="8" y="${h - 22}" font-size="${vert ? 8.5 : 10}" font-weight="700" fill="#fff">${esc(head.length > 22 ? head.slice(0, 21) + '…' : head)}</text><rect x="8" y="${h - 15}" width="${vert ? 52 : 62}" height="11" rx="3" fill="#ffd24a"/><text x="11" y="${h - 7}" font-size="7.5" font-weight="700" fill="#222">от 89 BYN/мес</text>
       ${type === 'video' ? `<circle cx="${w / 2}" cy="${h * .36}" r="${vert ? 13 : 15}" fill="#000" opacity=".45"/><path d="M${w / 2 - 4} ${h * .36 - 7}l11 7-11 7z" fill="#fff"/>${sec ? `<rect x="${w - 30}" y="6" width="24" height="12" rx="3" fill="#000" opacity=".6"/><text x="${w - 18}" y="15" text-anchor="middle" font-size="8" fill="#fff">0:${sec.padStart(2, '0')}</text>` : ''}` : ''}
       ${/карусел/i.test(name) ? `<rect x="${w - 16}" y="8" width="8" height="8" rx="2" fill="#fff" opacity=".9"/><rect x="${w - 26}" y="8" width="8" height="8" rx="2" fill="#fff" opacity=".6"/>` : ''}</svg>`;
  return `<div class="th${vert ? ' vert' : sq ? ' sq' : ''}">${svg}</div>`;
}

/* ---------- История рекламы ---------- */
function campLife() {
  const N = DAYS.length, rows = [];
  CABS.filter(c => c.src !== 'none' && (state.site === 'all' || c.site === state.site || c.site === 'both')).forEach(cab => cab.camps.forEach(([camp]) => {
    const h = k => fHash(cab.id + camp + k), ev = [];
    const start = h('s') < .7 ? 0 : 2 + Math.floor(h('s2') * 16);
    if (start > 0) ev.push({ i: start, kind: 'launch', text: `Запущена кампания «${camp}»` });
    let segs = [[start, N - 1]];
    if (h('p') < .45) { const ps = Math.min(N - 6, start + 4 + Math.floor(h('p2') * 20)), pl = 2 + Math.floor(h('p3') * 6), why = PAUSE_WHY[Math.floor(h('w') * PAUSE_WHY.length)];
      segs = [[start, ps - 1], [ps + pl, N - 1]]; ev.push({ i: ps, kind: 'pause', text: `Пауза: «${camp}»`, why }, { i: ps + pl, kind: 'resume', text: `Возобновлена «${camp}»` }); }
    if (h('x') < .14) { const e = N - 4 - Math.floor(h('x2') * 6), last = segs[segs.length - 1]; if (e > last[0] + 2) { last[1] = e; ev.push({ i: e + 1, kind: 'stop', text: `Выключена «${camp}»`, why: PAUSE_WHY[Math.floor(h('w2') * PAUSE_WHY.length)] }); } }
    rows.push({ cab, camp, segs, ev: ev.map(e => ({ ...e, d: DAYS[Math.min(e.i, N - 1)], src: cab.src, cabId: cab.id, by: 'мы' })), live: segs[segs.length - 1][1] === N - 1 });
  }));
  return rows;
}
PAGES.history = root => {
  const rows = campLife(), N = DAYS.length, srcF = state.hSrc || 'all', kF = state.hKind || 'all';
  const KGRP = { all: null, run: ['launch', 'pause', 'resume', 'stop'], cr: ['creative'], money: ['budget', 'bid', 'audience'], rej: ['reject'], ch: ['change'] };
  const events = [...rows.flatMap(r => r.ev), ...HISTORY_EXTRA.map(e => ({ ...e, cabId: e.cab })),
    ...CHANGES_LOG.map(c => ({ d: c.d, src: c.sys === 'site' ? null : c.sys, kind: 'change', text: `№${c.id}: ${c.where} — ${c.was} → ${c.now}`, by: c.by, chId: c.id }))]
    .filter(e => e.d >= DAYS[0] && (srcF === 'all' || e.src === srcF) && (!KGRP[kF] || KGRP[kF].includes(e.kind))).sort((a, b) => b.d.localeCompare(a.d));
  const byDay = {}; events.forEach(e => (byDay[e.d] = byDay[e.d] || []).push(e));
  const vis = rows.filter(r => srcF === 'all' || r.cab.src === srcF);
  const ticks = DAYS.map((d, i) => [d, i]).filter(([d]) => new Date(d).getDay() === 1);
  root.insertAdjacentHTML('beforeend', `
    <h1>История рекламы</h1>
    <p class="sub">Что запускали, что ставили на паузу и почему, какие креативы меняли, что отклоняли сети. В рабочей версии — из истории изменений каждого кабинета.</p>
    <div class="toolbar"><div class="seg" id="hSrc"><button data-k="all" class="${srcF === 'all' ? 'on' : ''}">Все сети</button>${['google', 'yandex', 'tiktok', 'meta'].map(k => `<button data-k="${k}" class="${srcF === k ? 'on' : ''}">${logo(SRC[k])} ${SRC[k].name}</button>`).join('')}</div>
      <div class="seg" id="hKind">${[['all', 'Всё'], ['run', 'Запуски и паузы'], ['cr', 'Креативы'], ['money', 'Бюджеты и ставки'], ['rej', 'Отклонения'], ['ch', 'В анализе']].map(([k, n]) => `<button data-k="${k}" class="${kF === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="card"><h2>Что крутилось когда</h2>
      <div class="gt">
        <div class="gt-r gt-ax"><div class="gt-l"></div><div class="gt-t">${ticks.map(([d, i]) => `<span style="left:${i / N * 100}%">${dd(d)}</span>`).join('')}</div></div>
        ${vis.map(r => `<div class="gt-r"><div class="gt-l">${logo(SRC[r.cab.src])}<span><b>${esc(r.camp)}</b><small>${esc(r.cab.name)}${r.live ? '' : ' · <em>выключена</em>'}</small></span></div>
          <div class="gt-t">${ticks.map(([, i]) => `<u style="left:${i / N * 100}%"></u>`).join('')}${r.segs.map(([a, b]) => `<i style="left:${a / N * 100}%;width:${(b - a + 1) / N * 100}%;background:${SRC[r.cab.src].color}" title="${dd(DAYS[a])} — ${dd(DAYS[b])}"></i>`).join('')}
          ${r.ev.filter(e => e.kind !== 'launch' && e.kind !== 'resume').map(e => `<b class="gt-m ${e.kind}" style="left:${e.i / N * 100}%" title="${dd(e.d)}: ${esc(e.text)}${e.why ? ' — ' + esc(e.why) : ''}"></b>`).join('')}</div></div>`).join('')}
      </div>
      <div class="legend"><span><i style="background:#9aa3ad"></i>крутилась</span><span><b class="gt-m pause sample"></b>пауза</span><span><b class="gt-m stop sample"></b>выключена</span><span class="muted">Наведите на полосу или метку — дата и причина.</span></div></div>
    <div class="card mt"><h2>Лента событий <span class="small muted">${events.length}</span></h2>
      ${Object.keys(byDay).map(d => `<div class="hd"><div class="hd-d">${dd(d)}</div><div class="hd-l">${byDay[d].map(e => `<div class="he"><span class="pill ${KPILL[HKIND[e.kind][1]]}">${HKIND[e.kind][0]}</span>${e.src && SRC[e.src] ? logo(SRC[e.src]) : `<span class="mono" style="--c:#5b6472">С</span>`}<span class="he-t">${esc(e.text)}${e.why ? `<span class="he-w"> — ${esc(e.why)}</span>` : ''}</span><span class="small muted">${esc(e.by || '')}</span>${e.chId ? `<a class="small" data-go="changes">итог →</a>` : ''}</div>`).join('')}</div></div>`).join('') || '<div class="muted">Нет событий под фильтр.</div>'}
    </div>
    <div class="caveat">Источник в рабочей версии: Google Ads — история изменений (change_event), Яндекс Директ — сервис Changes и журнал, Meta — журнал действий аккаунта, TikTok — статусы и даты объявлений. Важные события попадают в «Изменения» и получают итог через 7 дней.</div>`);
  root.querySelectorAll('#hSrc button').forEach(b => b.onclick = () => { state.hSrc = b.dataset.k; render(); });
  root.querySelectorAll('#hKind button').forEach(b => b.onclick = () => { state.hKind = b.dataset.k; render(); });
  bindGo(root);
};

/* ---------- База всех креативов ---------- */
function libItems() {
  const act = allCreos(DAYS.map((_, i) => i)).map(c => {
    const h = fHash(c.id + 'st'), rej = /UGC-отзыв 20/.test(c.name);
    const st = rej ? 'rej' : h < .14 ? 'pause' : 'live';
    return { id: c.id, name: c.name, src: c.src, cab: c.cab, camp: c.camp.name, type: /асет-группа/i.test(c.name) ? 'set' : c.type, st, from: DAYS[Math.floor(fHash(c.id + 'f') * 12)], to: st === 'pause' ? DAYS[DAYS.length - 3 - Math.floor(h * 20)] : null,
      cost: c.o.cost, crm: c.o.crm, qual: c.o.qual, back: c.back, cpl: c.cpl, hookV: c.hookV, holdV: c.holdV, burnV: c.burnV, moneyV: c.moneyV, why: st === 'pause' ? PAUSE_WHY[Math.floor(fHash(c.id + 'w') * PAUSE_WHY.length)] : rej ? 'Ограничен показ: плохой звук' : '' };
  });
  const arch = ARCHIVED.map((a, i) => { const back = a.revenue / a.cost;
    return { id: 'arch' + i, name: a.name, src: a.src, cab: CAB[a.cab], camp: a.camp, type: crType(a.name), st: 'arch', from: a.from, to: a.to, cost: a.cost, crm: a.crm, qual: a.qual, back, cpl: a.cost / a.crm,
      hookV: a.hook == null ? null : a.hook >= CR_RULES.hook.good ? 'good' : a.hook < CR_RULES.hook.bad ? 'bad' : 'mid', holdV: a.hold == null ? null : a.hold >= CR_RULES.hold.good ? 'good' : a.hold < CR_RULES.hold.bad ? 'bad' : 'mid', burnV: /выгорел/i.test(a.why) ? 'bad' : null, moneyV: back * MARGIN >= 1 ? 'good' : 'bad', why: a.why }; });
  return [...act, ...arch];
}
const LST = { live: ['Крутится', 'ok'], pause: ['На паузе', 'need'], rej: ['Отклонён / ограничен', 'no'], arch: ['Архив', 'neutral'] };
PAGES.library = root => {
  const all = libItems(), sF = state.lSt || 'all', nF = state.lSrc || 'all', tF = state.lType || 'all', q = (state.lQ || '').toLowerCase();
  const list = all.filter(c => (sF === 'all' || c.st === sF) && (nF === 'all' || c.src === nF) && (tF === 'all' || c.type === tF) && (!q || (c.name + ' ' + c.camp).toLowerCase().includes(q)))
    .sort((a, b) => (b.back ?? 0) - (a.back ?? 0));
  const n = k => all.filter(c => c.st === k).length;
  const mini = (k, v) => v ? `<span class="vtag ${v}">${VLBL[k][v]}</span>` : '';
  root.insertAdjacentHTML('beforeend', `
    <h1>База креативов</h1>
    <p class="sub">Все креативы за всё время: что крутится, что на паузе, что отклонено и что в архиве — с превью, датами, деньгами и причиной, почему выключили. Сверху — лучшие по деньгам.</p>
    <div class="cr-sum">${[['all', 'm_lib', 'Всего', all.length], ['live', 'm_romi', 'Крутятся', n('live')], ['pause', 'm_clock', 'На паузе', n('pause')], ['rej', 'm_bug', 'Отклонены', n('rej')], ['arch', 'm_hist', 'Архив', n('arch')]].map(([k, ic, nm, v]) =>
      `<button class="stile cr-f ${sF === k ? 'on' : ''}" data-st="${k}" aria-pressed="${sF === k}"><span class="st-i">${icon(ic, 18)}</span><div class="st-l">${nm}</div><div class="st-v num">${v}</div></button>`).join('')}</div>
    <div class="toolbar"><div class="seg" id="lSrc"><button data-k="all" class="${nF === 'all' ? 'on' : ''}">Все сети</button>${['google', 'yandex', 'tiktok', 'meta'].map(k => `<button data-k="${k}" class="${nF === k ? 'on' : ''}">${logo(SRC[k])} ${SRC[k].name}</button>`).join('')}</div>
      <div class="seg" id="lType">${[['all', 'Все типы'], ['video', 'Видео'], ['image', 'Картинки'], ['text', 'Тексты'], ['set', 'Наборы ассетов']].map(([k, nm]) => `<button data-k="${k}" class="${tF === k ? 'on' : ''}">${nm}</button>`).join('')}</div>
      <input class="lib-q" id="lQ" type="search" placeholder="Поиск: мотоблок, PMax, 15 с…" value="${esc(state.lQ || '')}" aria-label="Поиск по креативам"></div>
    <div class="lib">${list.map(c => `<div class="lc ${c.st}">
      ${crThumb(c.name, c.src, c.camp)}
      <div class="lc-b"><div class="lc-h">${logo(SRC[c.src])}<b>${esc(c.name)}</b></div>
        <div class="small muted">${esc(c.camp)} · ${esc(c.cab.name)}</div>
        <div class="lc-st"><span class="pill ${LST[c.st][1]}">${LST[c.st][0]}</span><span class="small muted">${dd(c.from)} — ${c.to ? dd(c.to) : 'сейчас'}</span></div>
        <div class="cr-money ${c.moneyV}"><span>1 BYN →</span><b class="num">${c.back == null ? '—' : fmt(c.back, 1)} BYN</b><span class="cr-mv">лид ${fmt(c.cpl, 1)}</span></div>
        <div class="lc-v">${mini('hook', c.hookV)}${mini('hold', c.holdV)}${c.burnV === 'bad' ? mini('burn', 'bad') : ''}</div>
        ${c.why ? `<div class="lc-why">${icon('alerts', 13)}${esc(c.why)}</div>` : ''}
        ${c.st === 'live' || c.st === 'pause' || c.st === 'rej' ? `<button class="btn sm ghost lc-go" data-id="${esc(c.id)}">Разбор ${icon('right', 11)}</button>` : ''}</div></div>`).join('') || '<div class="muted">Ничего не найдено.</div>'}</div>
    <div class="caveat">Превью в макете — заглушки по типу и товару. В рабочей версии — настоящие картинки и обложки видео из API сетей, а архив пополняется сам, когда креатив выключают.</div>`);
  root.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { state.lSt = b.dataset.st; render(); });
  root.querySelectorAll('#lSrc button').forEach(b => b.onclick = () => { state.lSrc = b.dataset.k; render(); });
  root.querySelectorAll('#lType button').forEach(b => b.onclick = () => { state.lType = b.dataset.k; render(); });
  const qi = $('#lQ'); let tmr; qi.oninput = () => { clearTimeout(tmr); tmr = setTimeout(() => { state.lQ = qi.value; render(); const n2 = $('#lQ'); n2.focus(); n2.setSelectionRange(n2.value.length, n2.value.length); }, 250); };
  root.querySelectorAll('.lc-go').forEach(b => b.onclick = () => { state.crSel = b.dataset.id; state.crF = 'all'; state.crSrc = 'all'; go('creatives'); });
};

/* ---------- Превью в «Креативах» + ассеты PMax ---------- */
PAGES.creatives = (orig => root => {
  orig(root);
  const map = Object.fromEntries(allCreos(rangeIdx()).map(c => [c.id, c]));
  root.querySelectorAll('.cr-card').forEach(card => { const c = map[card.dataset.id]; if (c) card.querySelector('.cr-h').insertAdjacentHTML('beforebegin', crThumb(c.name, c.src, c.camp.name)); });
})(PAGES.creatives);
crDetail = (orig => (box, c) => {
  orig(box, c);
  const det = box.querySelector('.cr-det'); if (!det) return;
  det.querySelector('.toolbar').insertAdjacentHTML('afterend', `<div class="cd-thumb">${crThumb(c.name, c.src, c.camp.name)}</div>`);
  if (!/асет-группа/i.test(c.name)) return;
  const P = prodOf(c.camp.name, c.name)[1];
  const A = PMAX_ASSETS.map(([t, txt, lbl, sh, ctr, conv, why], i) => { const j = .88 + fHash(c.id + i) * .24;
    const cv = conv == null ? null : conv * j, v = t === 'logo' ? 'na' : lbl === 'learn' ? 'early' : lbl === 'best' || (cv != null && cv >= 1.15) ? 'good' : lbl === 'low' || (cv != null && cv < .7) ? 'bad' : 'mid';
    return { t, txt: txt.replace('{P}', P), lbl, sh, ctr: ctr == null ? null : ctr * j, cv, why, v }; });
  const good = A.filter(a => a.v === 'good'), bad = A.filter(a => a.v === 'bad');
  const sent = (store.get('assetsSent', {}))[c.id];
  const AV = { good: ['ЗАШЛО', 'good'], bad: ['НЕ ЗАШЛО', 'bad'], mid: ['СРЕДНЕ', 'mid'], early: ['РАНО', 'mid'], na: ['—', 'good'] };
  det.insertAdjacentHTML('beforeend', `<h3 class="cd-h">Что внутри асет-группы: ${A.length} ассетов</h3>
    <div class="verdict"><span class="vd-i">${icon('m_lib', 20)}</span><div><div class="vd-h">Зашло ${good.length}, не зашло ${bad.length}</div>
      <div class="vd-t"><b>Зашли:</b> заголовки с платежом в месяц и «без взноса», фото товара крупно с ценой. <b>Не зашли:</b> общие фразы без цифр, фото без товара, видео, которое Google собрал сам.</div>
      ${sent ? `<div class="pill ok" style="margin-top:8px">Замена ${bad.length} слабых ассетов отправлена агенту — ждёт «Да»</div>` : `<button class="btn sm primary" id="asSend">Заменить ${bad.length} слабых → на «Да»</button>`}</div></div>
    <div class="tbl-wrap"><table class="as-t"><thead><tr><th class="nosort">Тип</th><th class="nosort">Ассет</th><th class="nosort">Оценка Google</th><th class="nosort">Доля показов</th><th class="nosort">CTR к группе</th><th class="nosort">Конверсии к группе</th><th class="nosort">Итог</th><th class="nosort">Почему</th></tr></thead><tbody>
    ${A.map(a => `<tr><td class="muted">${ASSET_TYPES[a.t]}</td><td>${a.t === 'img' || a.t === 'vid' ? `<span class="as-sw" style="background:${prodOf(c.camp.name)[2]}">${icon(a.t === 'vid' ? 'm_video' : 'm_image', 12)}</span>` : ''}${esc(a.txt)}</td><td><span class="pill ${GLABEL[a.lbl][1]}">${GLABEL[a.lbl][0]}</span></td>
      <td><span class="aud-bar" style="width:70px;display:inline-block;vertical-align:middle"><i style="width:${Math.min(100, a.sh * 2.5)}%"></i></span> <span class="num">${a.sh} %</span></td>
      <td class="num">${a.ctr == null ? '—' : '×' + fmt(a.ctr, 2)}</td><td class="num ${a.cv == null ? '' : a.cv >= 1.15 ? 'up' : a.cv < .7 ? 'bad' : ''}">${a.cv == null ? '—' : '×' + fmt(a.cv, 2)}</td>
      <td><span class="vtag ${AV[a.v][1]}">${AV[a.v][0]}</span></td><td class="as-why">${esc(a.why)}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="caveat">«×1,42» — во столько раз лучше среднего по группе. Оценка ассета — от Google (Лучший / Хороший / Слабый / Обучение); показатели по ассетам — где Google их отдаёт; квалы и продажи — по нашей CRM на уровне асет-группы.</div>`);
  const b = $('#asSend'); if (b) b.onclick = () => { const s = store.get('assetsSent', {}); s[c.id] = true; store.set('assetsSent', s); crDetail(box, c); };
})(crDetail);

/* ---------- Промпты анализов ---------- */
PAGES.prompts = root => {
  const sel = PROMPTS.find(p => p.k === state.pSel) || PROMPTS[0];
  const PERM = { read: ['только чтение', 'ok'], propose: ['предлагает → «Да»', 'need'] };
  const full = p => `${PROMPT_BASE}\n\nЗадача: ${p.name}.\nДанные: ${p.data}.\n${p.text}\nВыход: ${p.out}.`;
  root.insertAdjacentHTML('beforeend', `
    <h1>Промпты анализов</h1>
    <p class="sub">Готовый набор: по одному промпту на каждый анализ. Агент берёт общий промпт + промпт задачи + данные. Менять можно здесь, без программиста.</p>
    <details class="card pr-base"><summary><b>Общий промпт агента</b> <span class="small muted">— правила для всех задач</span></summary><pre class="code">${esc(PROMPT_BASE)}</pre></details>
    <div class="pr">
      <nav class="pr-list" aria-label="Анализы">${PROMPTS.map(p => `<button data-k="${p.k}" class="${p === sel ? 'on' : ''}" aria-current="${p === sel}"><b>${esc(p.name)}</b><span>${esc(p.when)}</span></button>`).join('')}</nav>
      <div class="card pr-d"><div class="toolbar"><h2 style="margin:0">${icon('m_prompt', 16)} ${esc(sel.name)}</h2><span class="pill ${PERM[sel.perm][1]}">${PERM[sel.perm][0]}</span></div>
        <div class="pr-meta"><div><span class="muted small">Когда</span><div>${esc(sel.when)}</div></div><div><span class="muted small">Данные</span><div>${esc(sel.data)}</div></div><div><span class="muted small">Результат</span><div>${esc(sel.out)}</div></div></div>
        <div class="muted small" style="margin:10px 0 4px">Промпт задачи</div><pre class="code pr-text">${esc(sel.text)}</pre>
        <div class="acts" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn sm" id="prCopy">${icon('m_copy', 14)} Копировать целиком</button><button class="btn sm ghost" id="prAll">${icon('m_dl', 14)} Скачать все промпты (.md)</button><button class="btn sm ghost" data-ask="${esc(sel.name)}">Запустить в макете</button></div>
        <div class="small muted" id="prMsg" role="status" style="margin-top:6px"></div></div>
    </div>`);
  root.querySelectorAll('.pr-list button').forEach(b => b.onclick = () => { state.pSel = b.dataset.k; render(); });
  $('#prCopy').onclick = async () => { try { await navigator.clipboard.writeText(full(sel)); $('#prMsg').textContent = 'Скопировано: общий промпт + задача.'; } catch { $('#prMsg').textContent = 'Не удалось скопировать — выделите текст вручную.'; } };
  $('#prAll').onclick = () => {
    const md = `# Промпты агента — Бегимот\n\n## Общий промпт\n\n${PROMPT_BASE}\n\n` + PROMPTS.map(p => `## ${p.name}\n\n- Когда: ${p.when}\n- Права: ${PERM[p.perm][0]}\n- Данные: ${p.data}\n- Результат: ${p.out}\n\n${p.text}\n`).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' })); a.download = 'begimot-agent-prompts.md'; a.click(); URL.revokeObjectURL(a.href);
    $('#prMsg').textContent = 'Файл begimot-agent-prompts.md сохранён.';
  };
  root.querySelectorAll('[data-ask]').forEach(a => a.onclick = () => window.Agent && Agent.ask(a.dataset.ask));
};

window.AGENT_CTX = Object.assign(window.AGENT_CTX || {}, {
  history: () => ({ t: 'Вы в разделе <b>«История рекламы»</b>. Скажу, что и когда запускали, ставили на паузу и как это отразилось на деньгах.', q: ['Что ставили на паузу и почему?', 'Что запускали в декабре?'] }),
  library: () => ({ t: 'Вы в разделе <b>«База креативов»</b>. Найду лучшие креативы за всё время и почему выключали остальные.', q: ['Какой креатив лучший за всё время?', 'Почему выключали креативы?'] }),
  prompts: () => ({ t: 'Вы в разделе <b>«Промпты анализов»</b>. Здесь мои инструкции на каждую задачу — можно править.', q: ['Какие анализы ты делаешь?', 'Утренняя сводка'] }),
});
window.AGENT_INTENTS = [
  (t, { tbl, btn, bindActs, show }) => {
    if (!/пауз|запуска|выключал|истори/.test(t)) return null;
    const ev = campLife().flatMap(r => r.ev).filter(e => e.kind === 'pause' || e.kind === 'stop' || /запуска/.test(t) && e.kind === 'launch').sort((a, b) => b.d.localeCompare(a.d)).slice(0, 8);
    return { steps: ['читаю историю изменений кабинетов'], sql: 'SELECT * FROM ad_history ORDER BY d DESC', html: `<p>Последние события:</p>${tbl(['Дата', 'Сеть', 'Что', 'Почему'], ev.map(e => [dd(e.d), SRC[e.src].name, esc(e.text), esc(e.why || '—')]))}<div class="acts">${btn('Открыть историю', '', 'o')}</div>`, after: d => bindActs(d, { o: show('history') }) };
  },
  (t, { tbl, btn, bindActs, show }) => {
    if (!/за вс[её] время|почему выключ|лучший креатив/.test(t)) return null;
    const L = libItems().filter(c => c.back != null).sort((a, b) => b.back - a.back);
    return { steps: ['собираю все креативы, включая архив'], sql: 'SELECT * FROM creatives_all', html: `<p>Лучшие за всё время:</p>${tbl(['Креатив', 'Статус', '1 BYN →'], L.slice(0, 5).map(c => [esc(c.name), LST[c.st][0], `<b>${fmt(c.back, 1)} BYN</b>`]))}<p>Почему выключали: ${ARCHIVED.map(a => esc(a.why.split(':')[0])).join('; ')}.</p><div class="acts">${btn('Открыть базу', '', 'o')}</div>`, after: d => bindActs(d, { o: show('library', { lSt: 'all' }) }) };
  },
  (t, { tbl, btn, bindActs, show }) => {
    if (!/какие анализы|промпт/.test(t)) return null;
    return { steps: ['открываю набор промптов'], sql: '—', html: `${tbl(['Анализ', 'Когда', 'Права'], PROMPTS.map(p => [esc(p.name), esc(p.when), p.perm === 'read' ? 'чтение' : 'предлагает → «Да»']))}<div class="acts">${btn('Открыть промпты', '', 'o')}</div>`, after: d => bindActs(d, { o: show('prompts') }) };
  },
  ...(window.AGENT_INTENTS || []),
];
