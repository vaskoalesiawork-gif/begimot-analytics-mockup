/* v19: рабочая версия (реальные данные через локальный сервер), свежесть данных, обновление анализа,
   правка показателей и создание кампаний через агента, роли (директор сейчас, РОП — заготовка). */

Object.assign(ICONS, {
  m_role: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  m_plus: '<path d="M12 5v14M5 12h14"/>',
  m_edit: '<path d="M4.5 19.5l1-4 10-10 3 3-10 10z"/><path d="M13.5 7.5l3 3"/>',
});
const LOCAL = !!window.LOCAL_API;
const api = (path, body) => fetch(path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
if (window.REAL && window.REAL.calls) { CALLS.length = 0; REAL.calls.forEach(c => CALLS.push(c)); }

/* ---------- Показатели, которые может менять агент ---------- */
const SET_DEF = { margin: 30, freshMin: 30, hookGood: 30, holdGood: 25, freqBurn: 2.5, cplTarget: 20, cpqTarget: 150 };
const METRICS = [
  { k: 'margin', name: 'Маржа от суммы продажи', unit: '%', re: /марж/, min: 5, max: 80 },
  { k: 'freshMin', name: 'Данные считаются свежими', unit: 'мин', re: /свеж|актуальн/, min: 5, max: 1440 },
  { k: 'cplTarget', name: 'Цель: цена лида', unit: 'BYN', re: /цен\S* лид|cpl/, min: 1, max: 500 },
  { k: 'cpqTarget', name: 'Цель: цена квала', unit: 'BYN', re: /цен\S* квал|cpq/, min: 5, max: 3000 },
  { k: 'hookGood', name: 'Видео «цепляет» — досмотрели 3 с', unit: '%', re: /цепля/, min: 5, max: 90 },
  { k: 'holdGood', name: 'Видео «держит» — досмотрели до конца', unit: '%', re: /держ/, min: 3, max: 90 },
  { k: 'freqBurn', name: 'Креатив выгорел — частота больше', unit: '', re: /частот|выгор/, min: 1, max: 10, dec: 1 },
  { k: 'reg.firstCall', name: 'Регламент: первый звонок за', unit: 'мин', re: /первы\S* звон|скорост\S* звон/, min: 1, max: 120 },
  { k: 'reg.attempts', name: 'Регламент: попыток дозвона', unit: '', re: /попыт/, min: 1, max: 10 },
  { k: 'reg.reach', name: 'Регламент: дозвон не ниже', unit: '%', re: /дозвон/, min: 10, max: 100 },
  { k: 'reg.script', name: 'Регламент: выполнение скрипта', unit: '%', re: /скрипт/, min: 10, max: 100 },
  { k: 'reg.nbt1', name: 'Регламент: НБТ после 1 попытки не больше', unit: '%', re: /нбт|не бер/, min: 0, max: 100 },
];
const getSet = () => Object.assign({}, SET_DEF, store.get('settings', {}));
const getVal = k => k.startsWith('reg.') ? REG()[k.slice(4)] : getSet()[k];
function applySettings() {
  const s = getSet();
  MARGIN = s.margin / 100;
  CR_RULES.hook.good = s.hookGood; CR_RULES.hold.good = s.holdGood; CR_RULES.freqBurn = s.freqBurn;
}
function setVal(k, v) {
  if (k.startsWith('reg.')) { const r = store.get('reg', {}); r[k.slice(4)] = v; store.set('reg', r); }
  else { const s = store.get('settings', {}); s[k] = v; store.set('settings', s); }
  applySettings();
  if (LOCAL) api('/api/settings', { ...getSet(), reg: store.get('reg', {}) }).catch(() => {});
}
applySettings();
if (LOCAL) api('/api/settings').then(s => { if (s && Object.keys(s).length) { const { reg, ...rest } = s; store.set('settings', rest); if (reg) store.set('reg', reg); applySettings(); render(); } }).catch(() => {});

/* ---------- Свежесть данных и обновление ---------- */
const Fresh = {
  last() { return LOCAL && window.REAL ? Date.parse(REAL.meta.built) : store.get('lastRefresh', 0) || (store.set('lastRefresh', Date.now() - 47 * 60e3), Date.now() - 47 * 60e3); },
  ageMin() { return Math.max(0, Math.round((Date.now() - this.last()) / 60e3)); },
  ago(m = this.ageMin()) { return m < 1 ? 'только что' : m < 60 ? `${m} мин назад` : m < 1440 ? `${Math.floor(m / 60)} ч ${m % 60} мин назад` : `${Math.floor(m / 1440)} дн назад`; },
  srcLine() {
    if (!(LOCAL && window.REAL)) return '';
    const a = REAL.meta.asOf, d = x => x ? x.slice(8, 10) + '.' + x.slice(5, 7) : 'нет';
    return ` В базе: CRM и звонки по ${d(a.crm)}, Google по ${d(a.google)}, Яндекс по ${d(a.yandex)}, TikTok по ${d(a.tiktok)}, Meta — ${a.meta ? d(a.meta) : 'нет расхода'}.`;
  },
  busy: null,
  refresh() {
    if (this.busy) return this.busy;
    const t0 = Date.now();
    const done = res => { this.busy = null; updLabel(); render(); return { ...res, sec: Math.max(1, Math.round((Date.now() - t0) / 1000)) }; };
    if (!LOCAL) return (this.busy = new Promise(ok => setTimeout(() => { store.set('lastRefresh', Date.now()); ok(done({ ok: true })); }, 1200)));
    return (this.busy = api('/api/refresh', { fresh: true }).then(res => {
      if (!res.ok) { this.busy = null; return res; }
      return new Promise(ok => { const sc = document.createElement('script'); sc.src = '/real.js?t=' + Date.now(); sc.onload = () => { applyReal(window.REAL); if (REAL.calls) { CALLS.length = 0; REAL.calls.forEach(c => CALLS.push(c)); } ok(done(res)); }; sc.onerror = () => { this.busy = null; ok({ ok: false, error: 'не загрузился real.js' }); }; document.head.appendChild(sc); });
    }).catch(e => { this.busy = null; return { ok: false, error: String(e) }; }));
  },
};
window.Fresh = Fresh;
function updLabel() { const u = $('#updated'); if (u) { u.textContent = 'обновлено ' + Fresh.ago(); u.title = 'Свежими считаются данные не старше ' + getSet().freshMin + ' мин.' + Fresh.srcLine(); } }
document.addEventListener('DOMContentLoaded', () => {
  updLabel(); setInterval(updLabel, 60e3);
  const b = $('#refresh');
  if (b) b.onclick = () => { const lbl = b.querySelector('span'); b.disabled = true; b.classList.add('busy'); lbl.textContent = 'Собираю…'; Fresh.refresh().then(() => { b.disabled = false; b.classList.remove('busy'); lbl.textContent = 'Обновить'; }); };
  const pill = document.querySelector('.demo-pill');
  if (pill && window.REAL_ON) { pill.textContent = 'Реальные данные · база по ' + REAL.meta.asOf.crm.slice(8, 10) + '.' + REAL.meta.asOf.crm.slice(5, 7); pill.classList.add('real'); }
});

/* ---------- Роли: директор сейчас, РОП — заготовка ---------- */
const ROLES = { dir: 'Директор', rop: 'Руководитель отдела продаж' };
const ROP_PAGES = ['leads', 'alerts', 'managers', 'talks', 'calls', 'messengers', 'plan', 'weekly', 'agent', 'prompts', 'settings'];
const role = () => store.get('role', 'dir');
visPages = (orig => g => orig(g).filter(([k]) => role() !== 'rop' || ROP_PAGES.includes(k)))(visPages);
render = (orig => () => {
  if (role() === 'rop' && !ROP_PAGES.includes(state.page)) { state.page = 'leads'; history.replaceState(null, '', '#/leads'); }
  orig();
  document.body.classList.toggle('rop', role() === 'rop');
  if (role() === 'rop' && !$('.rop-note')) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="rop-note">${icon('m_role', 15)} Вид «Руководитель отдела продаж» — заготовка: без денег на рекламу, только отдел продаж. Вход по паролю появится на сервере. <a data-role="dir">Вернуться к директору</a></div>`);
  document.querySelectorAll('[data-role]').forEach(a => a.onclick = () => { store.set('role', a.dataset.role); render(); });
})(render);

/* ---------- Настройки: показатели, роли, черновики ---------- */
PAGES.settings = (orig => root => {
  orig(root);
  const r = role();
  root.querySelector('h1')?.insertAdjacentHTML('afterend', `
    <div class="card mt"><h2>${icon('m_role', 16)} Кто смотрит</h2>
      <div class="role-pick">${Object.entries(ROLES).map(([k, n]) => `<button class="stile ${r === k ? 'on' : ''}" data-role="${k}" aria-pressed="${r === k}"><span class="st-i">${icon(k === 'dir' ? 'm_dir' : 'm_users', 18)}</span><div class="st-l">${n}</div><div class="small muted">${k === 'dir' ? 'сейчас работает: всё, простой и подробный вид' : 'заготовка: лиды, менеджеры, разговоры, план — без расходов на рекламу'}</div></button>`).join('')}</div></div>
    <div class="card mt"><div class="toolbar"><h2 style="margin:0">${icon('m_sliders', 16)} Показатели и пороги</h2><span class="small muted">Меняются здесь или словами агенту: «поставь маржу 25 %», «цель цена квала 120»</span></div>
      <div class="tbl-wrap"><table class="met-t"><thead><tr><th class="nosort">Показатель</th><th class="nosort">Значение</th><th class="nosort"></th></tr></thead><tbody>
      ${METRICS.map(m => `<tr><td>${esc(m.name)}</td><td><input type="number" class="met-in" data-k="${m.k}" value="${getVal(m.k)}" min="${m.min}" max="${m.max}" step="${m.dec ? .1 : 1}" aria-label="${esc(m.name)}"> <span class="muted">${m.unit}</span></td><td class="small muted" data-st="${m.k}"></td></tr>`).join('')}
      </tbody></table></div>
      <div class="caveat">Маржа ${getSet().margin} % от суммы продажи — по ней считаем окупаемость: реклама окупается, если 1 BYN приносит больше ${fmt(100 / getSet().margin, 1)} BYN выручки.${LOCAL ? ' Сохраняется в analytics-local/settings.json.' : ''}</div></div>`);
  root.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { store.set('role', b.dataset.role); render(); });
  root.querySelectorAll('.met-in').forEach(inp => inp.onchange = () => {
    const m = METRICS.find(x => x.k === inp.dataset.k), v = Number(inp.value);
    const st = root.querySelector(`[data-st="${m.k}"]`);
    if (!(v >= m.min && v <= m.max)) { st.textContent = `от ${m.min} до ${m.max}`; inp.value = getVal(m.k); return; }
    setVal(m.k, v); st.textContent = 'сохранено';
  });
})(PAGES.settings);

/* ---------- Черновики кампаний ---------- */
const getDrafts = () => store.get('drafts', []);
function saveDrafts(list) { store.set('drafts', list); if (LOCAL) api('/api/drafts', list).catch(() => {}); }
if (LOCAL) api('/api/drafts').then(l => { if (Array.isArray(l) && l.length) store.set('drafts', l); }).catch(() => {});
const PROD_RE = [[/мотоблок/, 'Мотоблоки', 'motoblok', 'begimotti.by'], [/трицикл/, 'Трициклы', 'tricikl', 'begimotti.by'], [/ноутбук/, 'Ноутбуки', 'noutbuk', 'epictechno.by'], [/пк|компьютер/, 'ПК', 'kompyuter', 'epictechno.by'], [/телефон|iphone|смартфон|айфон/, 'Телефоны', 'telefony', 'epictechno.by'], [/приставк|ps5|плейстейшн/, 'Приставки', 'ps5', 'begimotti.by']];
function parseCampaign(t) {
  const net = /яндекс|директ|рся/.test(t) ? 'yandex' : /tiktok|тикток/.test(t) ? 'tiktok' : /facebook|фейсбук|meta|мета|инстаграм/.test(t) ? 'meta' : 'google';
  const type = net === 'google' ? (/поиск/.test(t) ? 'Поиск' : /demand|dg|youtube|ютуб|дискавери/.test(t) ? 'Demand Gen' : 'PMax') : net === 'yandex' ? (/поиск/.test(t) ? 'Поиск' : 'РСЯ') : net === 'tiktok' ? 'Лид-форма (Instant)' : 'Лид-форма';
  const p = PROD_RE.find(([re]) => re.test(t)) || PROD_RE[0];
  const site = /бегимот|begimot/.test(t) ? 'begimotti.by' : /эпик|epic/.test(t) ? 'epictechno.by' : p[3];
  const bm = t.match(/(\d+(?:[.,]\d+)?)\s*(byn|бел|руб|usd|\$|долл|у\.?е)?/);
  const cur = net === 'yandex' ? 'BYN' : 'USD';
  const budget = bm ? Number(bm[1].replace(',', '.')) : net === 'yandex' ? 40 : 15;
  const d = new Date(), dm = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0');
  const slug = `${type === 'PMax' ? 'pmax' : type === 'РСЯ' ? 'rsya' : type === 'Поиск' ? 'search' : type === 'Demand Gen' ? 'dg' : 'lead'}_${site.startsWith('beg') ? 'bt' : 'et'}_${p[2]}_${dm.replace('.', '')}`;
  const P = p[1].replace(/ы$|и$/, '').replace('Мотоблок', 'Мотоблок').replace('Трицикл', 'Трицикл');
  const best = PMAX_ASSETS.filter(a => a[2] === 'best' || a[2] === 'good');
  const crs = typeof libItems === 'function' ? libItems().filter(c => c.st !== 'arch' && new RegExp(p[2].slice(0, 5), 'i').test(c.name + c.camp + translit(c.camp))).sort((a, b) => (b.back || 0) - (a.back || 0)).slice(0, 3).map(c => c.name) : [];
  return { id: Date.now(), at: new Date().toISOString(), net, type, product: p[1], site, cur, budget, name: `${type} | ${site} | ${p[1]} | ${dm}`, utm: slug,
    url: `https://${site}/${p[2]}/?utm_source=${net}&utm_medium=${net === 'tiktok' || net === 'meta' ? 'paid' : 'cpc'}&utm_campaign=${slug}&utm_content={creative}`,
    geo: 'Беларусь', lang: 'русский', goal: 'Лид с формы → Квал (офлайн из CRM)', bid: net === 'google' ? 'Максимум конверсий 14 дней, потом целевая цена квала' : net === 'yandex' ? 'Оптимизация конверсий, цель «Квал (офлайн)»' : 'Самая низкая цена лида',
    heads: best.filter(a => a[0] === 'h' || a[0] === 'lh').map(a => a[1].replace('{P}', P)).slice(0, 4), descs: best.filter(a => a[0] === 'd').map(a => a[1]),
    creatives: crs.length ? crs : ['Фото товара крупно на белом + плашка с платежом', 'Видео-обзор 10–15 с'], status: 'draft' };
}
const translit = s => s.toLowerCase().replace(/мотоблок/g, 'motoblok').replace(/трицикл/g, 'tricikl').replace(/ноутбук/g, 'noutbuk').replace(/пк/g, 'kompyuter').replace(/телефон/g, 'telefony');
const draftCard = c => `<div class="draft"><div class="draft-h">${logo(SRC[c.net])}<b>${esc(c.name)}</b><span class="pill need">черновик · на паузе</span></div>
  <div class="tbl-wrap"><table class="draft-t"><tbody>
  ${[['Сеть и тип', SRC[c.net].name + ' · ' + c.type], ['Сайт и лендинг', `<span class="mono-url">${esc(c.url)}</span>`], ['Бюджет', `${fmt(c.budget, 0)} ${c.cur} в день`], ['Гео и язык', c.geo + ', ' + c.lang], ['Цель', c.goal], ['Стратегия', c.bid],
     ['Заголовки', c.heads.map(esc).join('<br>')], ['Описания', c.descs.map(esc).join('<br>')], ['Креативы', c.creatives.map(esc).join('<br>')]].map(([a, b]) => `<tr><td class="muted">${a}</td><td>${b}</td></tr>`).join('')}
  </tbody></table></div></div>`;

/* ---------- Ответы агента: свежесть, обновление, показатели, кампании ---------- */
window.AGENT_WRAP = (r, text) => {
  if (r.noFresh) return r;
  const lim = getSet().freshMin, age = Fresh.ageMin(), ack = Date.now() - store.get('freshAck', 0) < 10 * 60e3;
  const note = (msg) => `<p class="fresh">${icon('m_clock', 13)}<span>${msg}${Fresh.srcLine()}</span></p>`;
  if (age <= lim || ack) return { ...r, html: note(age <= lim ? `Данные обновлены ${Fresh.ago(age)} — в пределах ${lim} мин, отвечаю по ним.` : `Отвечаю по данным ${Fresh.ago(age)}, как вы выбрали.`) + r.html };
  const { btn, bindActs, addBot, answer } = window.Agent;
  return { noFresh: true, steps: ['проверяю, насколько свежие данные'], html: note(`Данные обновлялись <b>${Fresh.ago(age)}</b> — это дольше ${lim} мин.`) + `<p>Ответить сразу по ним или сначала обновить?</p><div class="acts">${btn('Обновить и ответить', 'primary', 'u')}${btn('Ответить по этим', '', 'a')}</div>`,
    after: d => bindActs(d, {
      a: () => { store.set('freshAck', Date.now()); d.querySelector('.acts').remove(); const d2 = addBot(r.html); r.after && r.after(d2); },
      u: b => { b.disabled = true; b.textContent = 'Обновляю…'; Fresh.refresh().then(res => { d.querySelector('.acts').remove(); if (!res.ok) { addBot(`<p>Не обновилось: ${esc(res.error || 'ошибка')}. Отвечаю по старым данным.</p>`); } const r2 = answer(text); const d3 = addBot(note(`Обновил за ${res.sec || 1} с.`) + r2.html); r2.after && r2.after(d3); }); },
    }) };
};
window.AGENT_INTENTS = [
  // Обновить данные / перезапустить анализ
  (t, { btn, bindActs }) => {
    if (!/(обнов|пересчит|перезапуст|запусти обновл)/.test(t) || /кампани|черновик/.test(t)) return null;
    return { noFresh: true, badge: 'обновляет данные', steps: [LOCAL ? 'забираю свежее из Битрикса, Google и Директа (3 дня), пересобираю цифры' : 'собираю данные (в макете — имитация)'], sql: LOCAL ? 'POST /api/refresh {fresh} → collect/run.py (Битрикс, Google, Директ) → merge → build.py → out/real.js' : 'refresh()',
      html: `<p class="upd">Обновляю данные и пересчитываю анализ…</p>`,
      after: d => Fresh.refresh().then(res => {
        const p = d.querySelector('.upd');
        if (!res.ok) { p.innerHTML = `Не получилось: ${esc(res.error || 'ошибка')}`; return; }
        p.innerHTML = `<b>Готово за ${res.sec} с.</b> Пересчитал сводку, воронки, окупаемость, менеджеров и разговоры.${Fresh.srcLine()}` + (LOCAL ? `<br><span class="small muted">Сейчас обновление перечитывает базу. Свежие выгрузки прямо из Google, Яндекса и Битрикса подключатся вместе с ключами.</span>` : '');
      }) };
  },
  // Правка показателей и порогов
  (t, { btn, bindActs }) => {
    if (!/(постав|измени|установ|поменя|задай|сделай|цель)/.test(t)) return null;
    const m = METRICS.find(x => x.re.test(t)); const n = t.match(/(\d+(?:[.,]\d+)?)/);
    if (!m || !n) return null;
    const v = Number(n[1].replace(',', '.')), was = getVal(m.k);
    if (!(v >= m.min && v <= m.max)) return { noFresh: true, steps: [], html: `<p>«${esc(m.name)}» может быть от ${m.min} до ${m.max} ${m.unit}. Сейчас ${was} ${m.unit}.</p>` };
    return { noFresh: true, badge: 'готовит правку', steps: ['нахожу показатель', 'готовлю «было → стало»'],
      html: `<div class="agent-prop"><div><b>${esc(m.name)}</b></div><div class="num" style="font-size:18px;margin:4px 0">${was} ${m.unit} → <b>${v} ${m.unit}</b></div>${m.k === 'margin' ? `<div class="small muted">Окупаемость везде пересчитается: порог станет 1 BYN → ${fmt(100 / v, 1)} BYN выручки.</div>` : ''}<div class="acts">${btn('Да, применить', 'primary', 'y')}${btn('Нет', '', 'n')}</div></div>`,
      after: d => bindActs(d, { y: () => { setVal(m.k, v); render(); d.querySelector('.acts').innerHTML = `<span class="pill ok">Применено: ${v} ${m.unit}</span>`; }, n: () => { d.querySelector('.acts').innerHTML = '<span class="pill neutral">Оставили как было</span>'; } }) };
  },
  // Какие показатели можно менять
  (t, { tbl }) => /(показател|порог).*(мож|какие|список)|что можно (менять|поменять)/.test(t) ? { noFresh: true, steps: [], html: `<p>Могу менять — скажите, например, «поставь маржу 25 %»:</p>${tbl(['Показатель', 'Сейчас'], METRICS.map(m => [esc(m.name), `${getVal(m.k)} ${m.unit}`]))}` } : null,
  // Создать кампанию
  (t, { btn, bindActs, show }) => {
    if (!/(созда|запусти|заведи|сделай|подготов).{0,25}(кампани|рекламу)/.test(t)) return null;
    const c = parseCampaign(t);
    return { noFresh: true, badge: 'готовит кампанию', steps: ['беру лучшие заголовки и креативы по товару', 'собираю ссылку с метками', 'готовлю черновик'], sql: 'черновик → drafts.json; в кабинет не отправляется',
      html: `<p>Черновик кампании. Создаётся <b>на паузе</b>; включение — отдельным «Да».</p>${draftCard(c)}<div class="acts">${btn('Да, сохранить черновик', 'primary', 'y')}${btn('Отмена', '', 'n')}</div><p class="small muted">Поменять: «бюджет 25», «на begimotti», «поиск вместо PMax» — напишите новую фразу целиком.</p>`,
      after: d => bindActs(d, {
        y: () => { const l = getDrafts(); l.unshift(c); saveDrafts(l); d.querySelector('.acts').innerHTML = `<span class="pill ok">Черновик сохранён (№${l.length})</span> <button class="btn sm ghost" data-a="o">Все черновики</button>`; bindActs(d, { o: show('history') }); },
        n: () => { d.querySelector('.acts').innerHTML = '<span class="pill neutral">Отменено</span>'; },
      }) };
  },
  (t, { tbl, btn, bindActs, show }) => /черновик/.test(t) ? { noFresh: true, steps: ['читаю черновики'], html: getDrafts().length ? `${tbl(['Кампания', 'Бюджет', 'Когда'], getDrafts().map(c => [esc(c.name), `${c.budget} ${c.cur}/день`, c.at.slice(8, 10) + '.' + c.at.slice(5, 7)]))}<div class="acts">${btn('Открыть', '', 'o')}</div>` : '<p>Черновиков нет. Скажите, например: «создай кампанию PMax мотоблоки бюджет 20».</p>', after: d => bindActs(d, { o: show('history') }) } : null,
  ...(window.AGENT_INTENTS || []),
];
window.AGENT_CTX = Object.assign(window.AGENT_CTX || {}, {
  settings: () => ({ t: 'Вы в <b>«Настройках»</b>. Могу поменять любой показатель — скажите словами.', q: ['Какие показатели можно менять?', 'Поставь маржу 30 %', 'Обнови данные'] }),
});

/* ---------- История: реальные запуски и паузы + черновики ---------- */
if (window.REAL && REAL.campDays) campLife = function () {
  const N = DAYS.length, rows = [];
  CABS.filter(c => REAL.campDays[c.id] && (state.site === 'all' || c.site === state.site || c.site === 'both')).forEach(cab => Object.entries(REAL.campDays[cab.id]).forEach(([camp, days]) => {
    const segs = []; days.forEach(i => { const l = segs[segs.length - 1]; if (l && i - l[1] <= 2) l[1] = i; else segs.push([i, i]); });
    const end = cab.asOf ? DAYS.indexOf(cab.asOf) : N - 1, ev = [];
    if (segs[0][0] > 0) ev.push({ i: segs[0][0], kind: 'launch', text: `Запущена «${camp}»` });
    segs.slice(1).forEach((s, j) => { ev.push({ i: segs[j][1] + 1, kind: 'pause', text: `Пауза: «${camp}»`, why: 'расхода не было ' + (s[0] - segs[j][1] - 1) + ' дн.' }, { i: s[0], kind: 'resume', text: `Возобновлена «${camp}»` }); });
    const last = segs[segs.length - 1][1];
    if (last < end - 1) ev.push({ i: last + 1, kind: 'stop', text: `Остановлена «${camp}»`, why: 'расхода нет с ' + DAYS[last + 1].slice(8, 10) + '.' + DAYS[last + 1].slice(5, 7) });
    rows.push({ cab, camp, segs, ev: ev.map(e => ({ ...e, d: DAYS[Math.min(e.i, N - 1)], src: cab.src, cabId: cab.id, by: 'по расходу' })), live: last >= end - 1 });
  }));
  return rows.sort((a, b) => a.cab.id.localeCompare(b.cab.id) || b.segs.length - a.segs.length);
};
PAGES.history = (orig => root => {
  orig(root);
  const L = getDrafts();
  root.querySelector('.toolbar')?.insertAdjacentHTML('afterend', `<div class="card mt"><div class="toolbar"><h2 style="margin:0">${icon('m_plus', 16)} Черновики кампаний <span class="small muted">${L.length}</span></h2><button class="btn sm" id="newCamp">${icon('m_term', 13)} Создать через агента</button></div>
    ${L.length ? L.map((c, i) => `<details class="draft-d"><summary>${logo(SRC[c.net])} <b>${esc(c.name)}</b> <span class="small muted">${fmt(c.budget, 0)} ${c.cur}/день · ${c.at.slice(8, 10)}.${c.at.slice(5, 7)}</span> <span class="pill need">на паузе</span></summary>${draftCard(c)}<button class="btn sm ghost" data-del="${i}">Удалить черновик</button></details>`).join('') : '<p class="muted small" style="margin:6px 0 0">Пока нет. Скажите агенту: «создай кампанию PMax мотоблоки на begimotti, бюджет 20 в день».</p>'}
    <div class="caveat">Агент собирает кампанию из лучших заголовков и креативов. В кабинет она уходит только после «Да» и всегда на паузе; отправка подключится вместе с ключами API.</div></div>`);
  $('#newCamp').onclick = () => window.Agent && Agent.ask('Создай кампанию PMax мотоблоки на begimotti, бюджет 20 в день');
  root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const l = getDrafts(); l.splice(+b.dataset.del, 1); saveDrafts(l); render(); });
  if (window.REAL_ON) root.querySelector('.caveat:last-of-type')?.insertAdjacentHTML('beforebegin', '<div class="caveat">Сейчас полосы — по реальному расходу из базы: день с расходом = кампания крутилась. Причины пауз в базе не записаны — появятся из истории изменений кабинетов.</div>');
})(PAGES.history);

/* ---------- Рабочая версия: что реальное, что пока демо ---------- */
if (window.REAL_ON) PAGES.home = (orig => root => {
  orig(root);
  const a = REAL.meta.asOf, d = x => x ? x.slice(8, 10) + '.' + x.slice(5, 7) : '—';
  root.querySelector('h1, .dir-head')?.insertAdjacentHTML('afterend', `<details class="card real-note"><summary>${icon('info', 15)} <b>Реальные данные из базы.</b> CRM по ${d(a.crm)}, Google по ${d(a.google)}, Яндекс по ${d(a.yandex)}, TikTok по ${d(a.tiktok)} — дальше сборщик не выгружал. <span class="small muted">Подробнее</span></summary>
    <ul><li><b>Реальные:</b> расход, показы, клики (Google, Яндекс, TikTok), визиты и квиз с лендингов, все лиды и статусы, дозвон, квалы, продажи, менеджеры, скорость звонка, выполнение скрипта, возражения, тепловая карта звонков, разговоры ↔ CRM, запуски и паузы кампаний.</li>
    <li><b>Выручка:</b> суммы сделок из Битрикса (стадия «Передано в доставку»). Если у сделки суммы нет — средний чек из каталога (мотоблок ${fmt(REAL.meta.avgCheck['мотоблок'])}, ПК ${fmt(REAL.meta.avgCheck['ПК'])} BYN…). Маржа ${getSet().margin} % от суммы.</li>
    <li><b>Тоже реальные (из снимков кабинетов и расшифровок):</b> «Изменения» и история рекламы (бюджеты, стратегии, запуски, ассеты, версии лендингов), площадки РСЯ и сети Google, ключевые фразы Директа ↔ CRM, ошибки сетей, очередь лидов на ${esc((REAL.x || {}).liveAsOf ? REAL.x.liveAsOf.slice(8, 10) + '.' + REAL.x.liveAsOf.slice(5, 7) + ' ' + REAL.x.liveAsOf.slice(11, 16) : '—')}, когорты квалов, цена ошибок, шаги скрипта, стоп-фразы по ${fmt((REAL.x || {}).transcripts || 0)} расшифровкам, итоги недель.</li>
    <li><b>Мок ${MOCK_ON() ? '(включён)' : '(выключен)'}:</b> ${(REAL.mockList || []).map(m => esc(m.what)).join(', ')}. На таких страницах — жёлтая плашка «мок». Выключить — Настройки → «Моки».</li></ul></details>`);
})(PAGES.home);

/* ---------- Рабочая версия: тревоги и советы из реальных данных ---------- */
if (window.REAL_ON) {
  ALERTS = function () {
    const R = REG(), a = REAL.meta.asOf, out = [], dm = x => x.slice(8, 10) + '.' + x.slice(5, 7);
    const lag = x => x ? Math.round((Date.parse(a.crm) - Date.parse(x)) / 864e5) : null;
    [['yandex', 'Яндекс Директ'], ['tiktok', 'TikTok'], ['google', 'Google']].forEach(([k, n]) => { const l = lag(a[k]); if (l > 2) out.push({ sev: 'crit', t: dm(a.crm), text: `${n}: расход в базе только по ${dm(a[k])} — сборщик не выгружает ${l} дн., цена лида по ${n} сейчас занижена`, act: ['datamap', 'Карта данных'], rule: 'Нет данных > 2 дней' }); });
    if (!a.meta) out.push({ sev: 'serious', t: dm(a.crm), text: 'Meta: расхода в базе нет совсем — лиды из Facebook/Instagram без цены', act: ['datamap', 'Карта данных'], rule: 'Нет данных' });
    const team = MGRS.filter(m => m.share >= .05);
    team.filter(m => m.le15 < 60).sort((x, y) => x.le15 - y.le15).slice(0, 2).forEach(m => out.push({ sev: 'serious', t: dm(a.crm), text: `${m.name}: за ${R.firstCall} мин звонит только ${m.le15} % лидов, медиана — ${m.first} мин`, act: ['managers', 'Открыть'], rule: `Первый звонок ≤ ${R.firstCall} мин < 60 %` }));
    team.filter(m => m.nbt1 > R.nbt1).forEach(m => out.push({ sev: 'serious', t: dm(a.crm), text: `${m.name}: «не берёт трубку» после одной попытки — ${m.nbt1} % (регламент: ${R.attempts} попытки)`, act: ['managers', 'Открыть'], rule: `НБТ после 1 попытки > ${R.nbt1} %` }));
    const pay = Math.round(team.reduce((s, m) => s + m.script.payment * m.share, 0) / team.reduce((s, m) => s + m.share, 0));
    out.push({ sev: 'warn', t: dm(a.calls), text: `Платёж в месяц называют только в ${pay} % разобранных разговоров — главная ошибка у всех менеджеров`, act: ['talks', 'Разбор'], rule: `Шаг скрипта < ${R.script} %` });
    if (LOST_HOT.length) out.push({ sev: 'warn', t: dm(a.calls), text: `«Упущенные тёплые»: ${LOST_HOT.length} хороших по разговору ушли в «Отказ»/«НБТ»/«СПАМ»`, act: ['talks', 'Разбор'], rule: 'Хороший → отказ' });
    const I = DAYS.map((_, i) => i).slice(-7);
    SOURCES.filter(s => s.k !== 'none').forEach(s => { const crm = sum('crm', I, { src: s.k }), cl = sum('clean', I, { src: s.k }); if (crm >= 15 && (crm - cl) / crm > .4) out.push({ sev: 'serious', t: '7 дней', text: `${s.name}: мусор и дубли — ${Math.round((crm - cl) / crm * 100)} % заявок за 7 дней`, act: ['cabinets', 'Кабинеты'], rule: 'Мусор > 40 %' }); });
    return out;
  };
  const team = MGRS.filter(m => m.share >= .05), slow = [...team].sort((x, y) => x.le15 - y.le15)[0], pay = [...team].sort((x, y) => x.script.payment - y.script.payment)[0];
  ADVICE.length = 0;
  ADVICE.push(
    `Перезапустить выгрузку Яндекса и TikTok (в базе только по ${REAL.meta.asOf.yandex.slice(8, 10)}.${REAL.meta.asOf.yandex.slice(5, 7)}) — без неё цена лида и окупаемость по ним неверные.`,
    `${slow.name}: первый звонок за 15 мин только у ${slow.le15} % лидов — поставить лиды в очередь к тому, кто свободен.`,
    `${pay.name}: называет платёж в месяц в ${pay.script.payment} % разговоров — разобрать с РОПом 3 звонка без платежа.`);
  PAGES.home = (orig => root => { orig(root); root.querySelector('.welcome')?.remove(); })(PAGES.home);
}

/* Новые менеджеры из базы: заглушки там, где реальных данных ещё нет (доля речи, мессенджеры, план) */
if (window.REAL_ON) {
  const avg = (o, k) => Math.round(Object.values(o).reduce((s, x) => s + x[k], 0) / Object.values(o).length * 10) / 10;
  const tAvg = { ratio: avg(TALK, 'ratio'), payAt: Math.round(avg(TALK, 'payAt')), interrupts: avg(TALK, 'interrupts'), avg: avg(TALK, 'avg') };
  const mAvg = { chats: 0, first: Math.round(avg(MSG_BY_MGR, 'first')), noReply: 0, toLead: 0 };
  MGRS.forEach(m => { TALK[m.id] = TALK[m.id] || { ...tAvg }; MSG_BY_MGR[m.id] = MSG_BY_MGR[m.id] || { ...mAvg }; PLAN_DEF.mgr[m.id] = PLAN_DEF.mgr[m.id] || { qual: 0, sold: 0, revenue: 0 }; TASKS[m.id] = TASKS[m.id] || { open: 0, overdue: 0, onTime: 0, reworkNoTask: 0, stageNoCall: 0, crmMismatch: 0, promisedNotCalled: 0 }; });
}

/* ---------- Рабочая версия: плашки «мок», подписи под реальные данные, переключатель моков ---------- */
if (window.REAL_ON) {
  { const all = PERIODS.find(p => p[0] === 'all'), L = DAYS[DAYS.length - 1]; if (all && L) all[1] = `01.11–${L.slice(8, 10)}.${L.slice(5, 7)}`; }
  const retext = (root, pairs) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) pairs.forEach(([a, b]) => { if (n.nodeValue.includes(a)) n.nodeValue = n.nodeValue.split(a).join(b); }); };
  const ML = Object.fromEntries((REAL.mockList || []).map(m => [m.k, m]));
  render = (orig => () => {
    orig();
    const main = $('#main'); if (!main) return;
    const keys = (MOCK_PAGES[state.page] || []).filter(k => ML[k] && (MOCK_ON() || !['metaCost', 'balances', 'messengers', 'tasks', 'talk'].includes(k)));
    if (keys.length && !$('.mock-note')) main.querySelector('h1, .dir-head')?.insertAdjacentHTML('afterend', `<div class="mock-note"><span class="pill mid">мок</span> На странице есть подставные цифры: ${keys.map(k => `<b>${esc(ML[k].what)}</b> <span class="muted">(заменим: ${esc(ML[k].real)})</span>`).join('; ')}.</div>`);
    if (state.page === 'talks') retext(main, [['доля продаж, если шаг сделан', 'доля квалов и продаж, если шаг сделан'], ['Сильнее всего — «поставил дату следующего шага» и «назвал платёж»: с ними продаж в 4–5 раз больше. С них и начинать обучение.', `По ${fmt(REAL.x.stepN)} разобранным звонкам: квал или продажа, если шаг сделан, против пропущен.`],
      ['Потом купили', 'Потом квал/продажа'], ['«А в месяц сколько?» без ответа — худшая фраза: после неё покупают 4 %. Агент отмечает такие звонки для разбора.', `По ${fmt(REAL.x.transcripts)} расшифровкам: сколько звонков с такой фразой и какая доля этих лидов стала квалом или продажей.`],
      ['54 лида закрыты не по той причине — часть из них можно вернуть. Список — по кнопке у агента.', 'Статус в CRM против итога разговора по разбору ИИ. «Отказ», а по разговору «думает» — таких можно дожать.'],
      ['Норма: менеджер говорит не больше половины разговора, платёж — в первые 1,5 минуты, перебивает не чаще раза за звонок. По расшифровкам.', 'Реальные: «платёж назван через» (первое «в месяц» в расшифровке) и средний звонок. Доля речи и перебивания — мок: в расшифровках нет разделения на голоса.']]);
    if (state.page === 'sales' && SPEED.length) {
      const cv = [...main.querySelectorAll('.caveat')].find(c => /позвонили за 5 минут/.test(c.textContent));
      const f = SPEED[0], l = SPEED[SPEED.length - 1], n = SPEED.reduce((a, r) => a + r[1], 0);
      if (cv) cv.textContent = `Звонок за 5 минут — ${fmt(f[2])} % квалов, позже 3 часов — ${fmt(l[2])} % (${fmt(n)} лидов). Разница есть, но небольшая: скорость — не главная причина потерь. ${fmt(l[1])} лидов ждали звонка дольше 3 часов.`;
    }
    if (state.page === 'sales' && REAL.x.scoring && REAL.x.scoring.length) {
      const card = [...main.querySelectorAll('.card')].find(c => /Рассрочка: банки/.test(c.querySelector('h2')?.textContent || ''));
      const S = REAL.x.scoring, T = S.find(r => r.name === 'Всего') || {}, af = REAL.x.afterSale || {};
      const pc = (a, b) => b ? fmt(a / b * 100) + ' %' : '—';
      const cls = r => { const d = r.yes + r.no; if (!d) return ''; const v = r.yes / d; return v >= .7 ? 'ok' : v < .55 ? 'bad' : 'mid'; };
      if (card) card.innerHTML = `<h2>Скоринг: как банк одобряет анкеты</h2>
        <div class="tbl-wrap"><table><thead><tr><th class="nosort">Источник</th><th class="nosort">Ушло в скоринг</th><th class="nosort">Одобрено</th><th class="nosort">Отказ банка</th><th class="nosort">Ждут</th><th class="nosort opt">Ответ банка, ч</th><th class="nosort">В доставку</th></tr></thead><tbody>
        ${S.map(r => `<tr class="${r.name === 'Всего' ? 'tot' : ''}"><td>${r.name === 'Всего' ? '<b>Всего</b>' : esc(r.name)}</td><td class="num">${r.sent}</td><td class="num ${cls(r)}">${pc(r.yes, r.yes + r.no)}</td><td class="num">${r.no}</td><td class="num">${r.wait}</td><td class="num opt">${r.hrs == null ? '—' : fmt(r.hrs, 1)}</td><td class="num">${r.paid}</td></tr>`).join('')}</tbody></table></div>
        <div class="notice small" style="margin:10px 0 0">«Одобрено» — доля от анкет, по которым банк уже ответил («Анкета одобрена» или дальше против «Отказ в рассрочке» / «Исполнительные листы»). Ответ банка — медиана от входа в «Скоринг» до решения${T.hrsN ? ` (${T.hrsN} сделок с историей)` : ''}. Одобрили, но клиент отказался — ${fmt(T.afterNo || 0)}. После передачи в доставку провалено ${fmt(af.n || 0)} сделок на ${fmt(af.byn || 0)} BYN.</div>`;
    } else if (state.page === 'sales' && REAL.x.banksBySource) {
      retext(main, [['Рассрочка: банки', 'Рассрочка: одобрение по источнику'], ['Анкет', 'Сделок'], ['Выдано', 'Передано в доставку']]);
      const th = [...main.querySelectorAll('th')].find(t => t.textContent.trim() === 'Банк'); if (th) th.textContent = 'Источник';
      const nt = [...main.querySelectorAll('.notice.warn')].find(n => /Отказ банка/.test(n.textContent));
      const af = REAL.x.afterSale || {};
      if (nt) nt.innerHTML = `Банк в сделке не записан, поэтому режем по источнику лида. «Одобрено» — сделка не ушла в «Отказ в рассрочке» или «Исполнительные листы». После передачи в доставку провалено ещё ${fmt(af.n || 0)} сделок на ${fmt(af.byn || 0)} BYN.`;
    }
    if (state.page === 'messengers') retext(main, [['Без стадии', 'Висят «Новый/Доработать» 3+ дня'], ['Отказ без причины', 'CRM спорит с разговором'], ['Номер без типа (SMS не уйдёт)', 'НБТ после 1 попытки'],
      ['Без причины отказа нельзя понять, почему не купили; без типа номера робот Битрикса не отправит SMS. Агент присылает менеджеру список раз в день.', 'Реальные цифры из CRM и разбора звонков за весь период базы.']]);
  })(render);
  PAGES.settings = (orig => root => {
    orig(root);
    const on = MOCK_ON();
    root.querySelector('h1')?.insertAdjacentHTML('afterend', `<div class="card mt"><div class="toolbar"><h2 style="margin:0">Моки — подставные данные</h2>
      <label class="small"><input type="checkbox" id="mockOn" ${on ? 'checked' : ''}> показывать моки</label></div>
      <p class="small muted">Чего нет в данных, пока подставлено правдоподобно, чтобы все экраны работали. Каждый мок исчезнет, когда подключим настоящий источник.</p>
      <div class="tbl-wrap"><table class="met-t"><thead><tr><th class="nosort">Что подставлено</th><th class="nosort">Где видно</th><th class="nosort">Чем заменим</th></tr></thead><tbody>
      ${(REAL.mockList || []).map(m => `<tr><td>${esc(m.what)}</td><td>${esc(m.where)}</td><td>${esc(m.real)}</td></tr>`).join('')}</tbody></table></div></div>`);
    const cb = root.querySelector('#mockOn'); if (cb) cb.onchange = () => { store.set('mocks', cb.checked); location.reload(); };
  })(PAGES.settings);
}
