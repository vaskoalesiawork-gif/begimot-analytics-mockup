'use strict';
/* Разделы: Лиды сейчас, Анализ продаж, Итоги недели, Агент + дополнения к старым разделам. Данные — data2.js (выдуманные). */

Object.assign(ICONS, {
  leads: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 .8-3.3 2-4.5.3 1.6 1 2.5 2 3 0-3 .2-5.8 1-8.5z"/>',
  sales: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/>',
  weekly: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>',
  agent: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 16h5"/>',
  sms: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 10h8M8 13h5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
});
// Меню: новые разделы
NAV.splice(1, 0, ['leads', 'Лиды сейчас']);
NAV.splice(NAV.findIndex(n => n[0] === 'plan') + 1, 0, ['sales', 'Анализ продаж']);
NAV.splice(NAV.findIndex(n => n[0] === 'changes') + 1, 0, ['weekly', 'Итоги недели']);
NAV.splice(NAV.indexOf('sep') + 1, 0, ['agent', 'Агент']);

const SR = Object.fromEntries(SCORE_RULES.map(([k, , w]) => [k, w]));
const SRN = Object.fromEntries(SCORE_RULES.map(([k, n]) => [k, n]));
function leadTemp(l) { const s = Math.max(0, Math.min(100, 30 + l.sig.reduce((a, k) => a + (SR[k] || 0), 0))); return { s, t: s >= 70 ? 'hot' : s >= 40 ? 'warm' : 'cold' }; }
const tempPill = t => `<span class="temp ${t}">${TEMP[t][0]}</span>`;
const ago = m => m < 60 ? m + ' мин' : Math.floor(m / 60) + ' ч' + (m % 60 ? ' ' + (m % 60) + ' мин' : '');
const LP = [['1h', '1 час', 60], ['2h', '2 часа', 120], ['today', 'Сегодня', 545], ['24h', '24 часа', 1440]];
const SITE_OF = c => CAB[c].site === 'epictechno' ? 'epictechno.by' : 'begimotti.by';

function leadPlan(list) {
  // Предложение агента: горячие — лучшему свободному, тёплые — по очереди, холодные — SMS + задача на завтра
  const done = store.get('leadsDone', {}), out = []; let hotN = 0, rr2 = 0;
  list.filter(l => l.wait != null && !done[l.id]).map(l => ({ l, T: leadTemp(l) })).sort((a, b) => b.T.s - a.T.s || b.l.wait - a.l.wait).forEach(({ l, T }) => {
    if (T.t === 'hot') out.push({ l, T, to: hotN++ < 2 ? 'm1' : 'm2', why: 'лучшая конверсия по товару, свободен' });
    else if (T.t === 'warm') out.push({ l, T, to: ['m2', 'm1', 'm3'][rr2++ % 3], why: 'по очереди' });
    else out.push({ l, T, to: 'sms', why: T.s === 0 ? 'похоже на мусор — проверить' : 'SMS с платежом + звонок завтра' });
  });
  return out;
}

PAGES.leads = root => {
  const per = state.lp || '2h', lim = LP.find(x => x[0] === per)[2], done = store.get('leadsDone', {});
  const list = LIVE_LEADS.filter(l => l.mins <= lim);
  const T = list.map(leadTemp), cnt = t => T.filter(x => x.t === t).length;
  const waiting = list.filter(l => l.wait != null && !done[l.id]), late = waiting.filter(l => l.wait > REG().firstCall).length;
  const plan = leadPlan(list);
  root.insertAdjacentHTML('beforeend', `
    <h1>Лиды сейчас</h1>
    <p class="sub">Агент оценивает каждую заявку по правилам — горячий, тёплый, холодный — ставит приоритет и предлагает, кому отдать. Раздача и SMS — только после «Да».</p>
    <div class="toolbar"><div class="seg" id="lpSeg">${LP.map(([k, n]) => `<button data-k="${k}" class="${per === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <span class="grow"></span><span class="updated" id="lpUpd">данные на ${NOW.t}</span><button class="btn sm" id="lpRefresh">${icon('refresh', 13)}<span>Обновить за ${LP.find(x => x[0] === per)[1].toLowerCase()}</span></button></div>
    <div class="kpis lead-kpis">
      <div class="kpi"><div class="l">Новых заявок</div><div class="v num">${list.length}</div><div class="d muted">за ${LP.find(x => x[0] === per)[1].toLowerCase()}</div></div>
      <div class="kpi"><div class="l">${tempPill('hot')}</div><div class="v num">${cnt('hot')}</div><div class="d muted">звонок за ${REG().firstCallVip} мин</div></div>
      <div class="kpi"><div class="l">${tempPill('warm')}</div><div class="v num">${cnt('warm')}</div><div class="d muted">звонок за ${REG().firstCall} мин</div></div>
      <div class="kpi"><div class="l">${tempPill('cold')}</div><div class="v num">${cnt('cold')}</div><div class="d muted">SMS + звонок завтра</div></div>
      <div class="kpi"><div class="l">Ждут звонка</div><div class="v num">${waiting.length}</div><div class="d ${late ? 'down' : 'muted'}">${late ? late + ' — дольше ' + REG().firstCall + ' мин' : 'все в срок'}</div></div>
    </div>
    ${plan.length ? `<div class="card agent-prop"><div class="toolbar"><h2 style="margin:0">${icon('agent', 16)} Агент предлагает раздачу</h2><span class="small muted">правило: горячий → лучший свободный за ${REG().firstCallVip} мин · тёплый → по очереди · холодный → SMS</span></div>
      ${plan.map(p => `<div class="prop-row">${tempPill(p.T.t)}<b>${p.l.id}</b><span class="grow">${esc(p.l.product)} · ждёт ${ago(p.l.wait)}</span>${icon('right', 14)}<b>${p.to === 'sms' ? icon('sms', 14) + ' SMS' : MGR[p.to].name}</b><span class="small muted">${p.why}</span></div>`).join('')}
      <div class="acts"><button class="btn sm good" id="lpYes">${icon('check', 13)} Да, раздать</button><button class="btn sm" id="lpHot">Только горячих</button><button class="btn sm ghost" id="lpNo">Нет</button>
      <span class="small muted">В Битриксе: ответственный и стадия меняются, SMS уходит через провайдера. В макете — только отметка.</span></div></div>` : ''}
    <div class="card mt"><div class="tbl-wrap"><table class="leads"><thead><tr><th class="nosort">#</th><th class="nosort">Заявка</th><th class="nosort">Оценка</th><th class="nosort">Товар</th><th class="nosort opt">Откуда</th><th class="nosort opt">Почему так</th><th class="nosort">Статус</th><th class="nosort">Кому</th></tr></thead><tbody>
      ${list.map(l => ({ l, T: leadTemp(l) })).sort((a, b) => (b.l.wait != null) - (a.l.wait != null) || b.T.s - a.T.s).map(({ l, T }, i) => {
        const d = done[l.id], w = l.wait != null && !d;
        return `<tr><td class="muted">${i + 1}</td><td><b>${l.id}</b><div class="small muted">${l.t} · ${ago(l.mins)} назад</div></td>
        <td>${tempPill(T.t)}<div class="score"><i style="width:${T.s}%;background:${TEMP[T.t][1]}"></i></div><span class="small muted">${T.s} баллов</span></td>
        <td>${esc(l.product)}<div class="small muted">${fmt(l.price)} BYN</div></td>
        <td class="opt"><span class="cab">${logo(SRC[CAB[l.cab].src])}${esc(CAB[l.cab].name)}</span></td>
        <td class="opt sig">${l.sig.length ? l.sig.slice(0, 3).map(k => `<span class="sigc ${SR[k] < 0 ? 'neg' : ''}">${SR[k] > 0 ? '+' : ''}${SR[k]} ${esc(SRN[k].split(' (')[0])}</span>`).join('') : '<span class="small muted">сигналов нет</span>'}</td>
        <td>${w ? `<span class="${l.wait > (T.t === 'hot' ? REG().firstCallVip : REG().firstCall) ? 'bad' : 'mid'}">ждёт ${ago(l.wait)}</span>` : esc(d ? (d === 'sms' ? 'SMS в очереди' : 'Назначен') : l.status)}</td>
        <td>${d ? (d === 'sms' ? icon('sms', 13) + ' SMS' : MGR[d].name) : l.mgr ? MGR[l.mgr].name : '<span class="muted">—</span>'}</td></tr>`;
      }).join('')}</tbody></table></div>
      <div class="caveat">Оценка — по правилам ниже, считается при поступлении заявки и после каждого звонка. Сначала ждущие звонка, внутри — по баллам.</div></div>
    <div class="grid g2 mt">
      <div class="card"><h2>Как агент оценивает лид</h2><table><tbody>
        ${SCORE_RULES.map(([k, n, w]) => `<tr><td style="white-space:normal">${esc(n)}</td><td class="${w > 0 ? 'ok' : 'bad'}">${w > 0 ? '+' : ''}${w}</td></tr>`).join('')}
        </tbody></table><div class="caveat">База 30 баллов. Горячий — 70 и выше, тёплый — 40–69, холодный — ниже 40. Веса — черновик; меняются в «Настройках», агент раз в месяц сверяет их с фактическими продажами.</div></div>
      <div class="card"><h2>${icon('sms', 16)} SMS из Битрикса — как это будет работать</h2>
        <ol class="ch-rules">
          <li><b>Провайдер.</b> Белорусский SMS-сервис с приложением для Битрикс24 (например, SMS-ассистент — умеет SMS и Viber). Договор, баланс в BYN, буквенное имя отправителя согласуется с операторами.</li>
          <li><b>Подключение.</b> CRM → Продажи → Центр продаж → SMS-провайдер → выбрать сервис. После этого SMS можно слать из карточки, роботом на стадии и рассылкой.</li>
          <li><b>Агент сам SMS не шлёт.</b> После вашего «Да» он переводит лид на стадию (например, «Холодный — SMS»), а робот Битрикса «Отправить SMS клиенту» отправляет шаблон. Всё видно в таймлайне карточки.</li>
          <li><b>Ограничения:</b> 9:00–21:00, не больше 1 SMS на лид за 3 дня, рекламные — только с согласия клиента.</li>
        </ol>
        <div class="small muted" style="margin:8px 0 4px">Шаблоны (поля подставляет Битрикс):</div>
        ${Object.entries({ cold: 'Холодным', nbt: 'После «не берёт трубку»', bank: 'Банк одобрил' }).map(([k, n]) => `<div class="sms-tpl"><b>${n}</b><span>${esc(LEAD_SMS[k])}</span></div>`).join('')}
      </div>
    </div>`);
  root.querySelectorAll('#lpSeg button').forEach(b => b.onclick = () => { state.lp = b.dataset.k; render(); });
  $('#lpRefresh').onclick = () => { const b = $('#lpRefresh'); b.disabled = true; b.classList.add('busy'); setTimeout(() => { b.disabled = false; b.classList.remove('busy'); $('#lpUpd').textContent = 'обновлено только что · ' + list.length + ' заявок'; }, 900); };
  const apply = only => { const d = store.get('leadsDone', {}); plan.filter(p => !only || p.T.t === 'hot').forEach(p => d[p.l.id] = p.to); store.set('leadsDone', d); render(); };
  if ($('#lpYes')) { $('#lpYes').onclick = () => apply(false); $('#lpHot').onclick = () => apply(true); $('#lpNo').onclick = () => { $('.agent-prop').remove(); }; }
};

/* ---------- Анализ продаж ---------- */
const AVG_CHECK = 3200, MARGIN = .3;
PAGES.sales = root => {
  const I = rangeIdx(), cm = state.cohMode || 'q';
  const errs = ERR_COST.map(e => ({ ...e, byn: Math.round(e.cnt * e.p * AVG_CHECK) })), errTot = errs.reduce((s, e) => s + e.byn, 0), errMax = Math.max(...errs.map(e => e.byn));
  const bankT = BANKS.reduce((a, b) => ({ apps: a.apps + b.apps, ok: a.ok + b.ok, paid: a.paid + b.paid }), { apps: 0, ok: 0, paid: 0 });
  const dayN = DEC.length, cabs = CABS.filter(c => c.src !== 'none' && state.src.includes(c.src));
  root.insertAdjacentHTML('beforeend', `
    <h1>Анализ продаж</h1><p class="sub">Где теряются деньги между заявкой и оплатой: скорость звонка, ошибки по регламенту, банки, окупаемость кабинетов и как «дозревают» лиды.</p>
    <div class="card err-hero"><div class="toolbar"><h2 style="margin:0">Сколько стоят ошибки · 14 дней</h2><span class="small muted">штук × вероятность продажи при работе по регламенту × средний чек ${fmt(AVG_CHECK)} BYN</span></div>
      <div class="err-grid"><div><div class="big num">≈ ${fmt(errTot)} BYN</div><div class="small muted">недополученной выручки — оценка, не факт</div></div>
      <div>${errs.sort((a, b) => b.byn - a.byn).map(e => `<div class="cutrow"><span class="nm" style="white-space:normal">${esc(e.n)}<span class="small muted"> · ${e.cnt} шт.</span></span><div class="bar"><i style="width:${e.byn / errMax * 100}%;background:#c4320a"></i></div><span class="num" style="text-align:right">${fmt(e.byn)}</span></div><div class="small muted fix">${icon('right', 12)}${esc(e.fix)}</div>`).join('')}</div></div></div>
    <div class="grid g2 mt">
      <div class="card"><h2>Скорость первого звонка → доля квалов</h2><div class="chart-box sm"><canvas id="spd"></canvas></div>
        <div class="caveat">Лиды, которым позвонили за 5 минут, становятся квалом в 5 раз чаще, чем те, кому позвонили через 3 часа. Лиды одного возраста, ноябрь–декабрь.</div></div>
      <div class="card"><h2>Рассрочка: банки</h2><table><thead><tr><th class="nosort">Банк</th><th class="nosort">Анкет</th><th class="nosort">Одобрено</th><th class="nosort">Выдано</th><th class="nosort opt">Чаще всего отказ</th></tr></thead><tbody>
        ${BANKS.map(b => `<tr><td>${b.name}</td><td>${b.apps}</td><td class="${b.ok / b.apps >= .6 ? 'ok' : b.ok / b.apps < .45 ? 'bad' : 'mid'}">${fmt(b.ok / b.apps * 100)} %</td><td>${fmt(b.paid / b.ok * 100)} %</td><td class="opt" style="white-space:normal">${b.why}</td></tr>`).join('')}
        <tr class="tot"><td><b>Всего</b></td><td>${bankT.apps}</td><td>${fmt(bankT.ok / bankT.apps * 100)} %</td><td>${fmt(bankT.paid / bankT.ok * 100)} %</td><td class="opt"></td></tr></tbody></table>
        <div class="notice warn small" style="margin:10px 0 0">Отказ банка — ${bankT.apps - bankT.ok} анкет. Если сразу отправлять анкету во второй банк (как Менеджер 1), это ещё ≈ ${Math.round((bankT.apps - bankT.ok) * .3 * .7)} продаж. «Одобрено, но не выдано» — ${bankT.ok - bankT.paid}: клиент передумал после одобрения.</div></div>
    </div>
    <div class="card mt"><div class="toolbar"><h2 style="margin:0">Когорты лидов: как они «дозревают»</h2><div class="seg" id="cohSeg"><button data-m="q" class="${cm === 'q' ? 'on' : ''}">Квалы</button><button data-m="s" class="${cm === 's' ? 'on' : ''}">Продажи</button></div></div>
      <div class="tbl-wrap"><table class="coh"><thead><tr><th class="nosort">Неделя заявки</th><th class="nosort">Лидов</th>${COHORT_DAYS.map(d => `<th class="nosort">к ${d}-му дню</th>`).join('')}</tr></thead><tbody>
      ${COHORTS.map(c => { const arr = c[cm], mx = cm === 'q' ? 15 : 5.5; return `<tr><td>${c.w}</td><td>${fmt(c.n)}</td>${arr.map(v => v == null ? '<td class="na">ещё рано</td>' : `<td style="background:${seqColor(v / mx)};color:${v / mx > .62 ? '#fff' : 'inherit'}">${fmt(v, 1)} %</td>`).join('')}</tr>`; }).join('')}
      </tbody></table></div>
      <div class="caveat">Доля ${cm === 'q' ? 'квалов' : 'продаж'} от лидов этой недели к N-му дню после заявки. Неделю 01.12 нельзя сравнивать с ноябрём «в лоб» — она ещё не дозрела; сравнивайте по одному столбцу. Неделя 01.12–07.12 к 7-му дню хуже ноября (9,8 % против 11–12 %) — это сигнал.</div></div>
    <div class="card mt"><div class="toolbar"><h2 style="margin:0">Окупаемость кабинетов и темп бюджета</h2><span class="small muted">маржа ${fmt(MARGIN * 100)} % — допущение, реальную укажет владелец · темп — декабрь, день ${dayN} из ${DEC_DAYS}</span></div>
      <div class="tbl-wrap"><table><thead><tr><th class="nosort">Кабинет</th><th class="nosort">Расход</th><th class="nosort">Выручка</th><th class="nosort opt">ДРР</th><th class="nosort">ROMI</th><th class="nosort" style="width:34%">Бюджет декабря</th></tr></thead><tbody>
      ${cabs.map(c => { const s = cabStats(c, I), dec = cabStats(c, DEC), romi = s.cost ? (s.revenue * MARGIN - s.cost) / s.cost * 100 : null, drr = s.revenue ? s.cost / s.revenue * 100 : null;
        const bud = BUDGET[c.id], sp = dec.cost || 0, should = bud * dayN / DEC_DAYS, pace = sp / should;
        return `<tr><td><span class="cab">${logo(SRC[c.src])}${esc(c.name)}</span></td><td>${fmt(s.cost)}</td><td>${fmt(s.revenue)}</td><td class="opt">${fmtPct(drr, 1)}</td><td class="${romi >= 30 ? 'ok' : romi < 0 ? 'bad' : 'mid'}">${romi == null ? '—' : (romi > 0 ? '+' : '') + fmt(romi) + ' %'}</td>
        <td><div class="pace"><div class="bar"><i style="width:${Math.min(100, sp / bud * 100)}%;background:${pace > 1.15 ? '#c4320a' : pace < .85 ? '#b26b00' : '#1b64be'}"></i><b style="left:${dayN / DEC_DAYS * 100}%"></b></div><span class="small ${pace > 1.15 ? 'down' : pace < .85 ? 'mid' : 'muted'}">${fmt(sp)} из ${fmt(bud)} · ${pace > 1.15 ? 'тратим быстрее плана' : pace < .85 ? 'недотрачиваем' : 'в темпе'}</span></div></td></tr>`; }).join('')}
      </tbody></table></div><div class="caveat">ROMI = (выручка × маржа − расход) / расход. ДРР — доля расходов на рекламу в выручке. Чёрная риска на полосе — где должны быть сегодня.</div></div>`);
  chart($('#spd'), { type: 'bar', data: { labels: SPEED.map(x => x[0]), datasets: [{ label: 'Доля квалов, %', data: SPEED.map(x => x[2]), backgroundColor: SPEED.map((x, i) => seqColor(1 - i / 7)), borderRadius: 4, maxBarThickness: 44 }] },
    options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${fmt(c.parsed.y, 1)} % квалов · ${SPEED[c.dataIndex][1]} лидов` } } },
      scales: { x: { grid: { display: false } }, y: { grid: { color: gridColor }, border: { display: false }, ticks: { callback: v => v + ' %' } } } } });
  root.querySelectorAll('#cohSeg button').forEach(b => b.onclick = () => { state.cohMode = b.dataset.m; render(); });
};
// Последовательная шкала: один синий тон, светлый → тёмный
function seqColor(t) { t = Math.max(0, Math.min(1, t)); const a = [232, 241, 252], b = [16, 74, 150]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`; }

/* ---------- Итоги недели ---------- */
PAGES.weekly = root => {
  const st = store.get('weeksOk', {}), wi = Math.min(state.week || 0, WEEKS.length - 1), W = WEEKS[wi], status = st[W.w] ? 'ok' : W.status;
  root.insertAdjacentHTML('beforeend', `
    <h1>Итоги недели</h1><p class="sub">Каждый понедельник в 08:00 агент собирает одну страницу: цифры к прошлой неделе, что сработало и что нет (по журналу изменений), лучший и худший менеджер, 3 задачи. Архив только дописывается — утверждённую неделю не правят.</p>
    <div class="weeks-wrap">
      <div class="card weeks-list">${WEEKS.map((w, i) => `<button class="wk ${i === wi ? 'on' : ''}" data-i="${i}"><b>${w.w}</b><span class="pill ${(st[w.w] ? 'ok' : w.status) === 'ok' ? 'ok' : 'need'}">${(st[w.w] ? 'ok' : w.status) === 'ok' ? 'утверждено' : 'черновик'}</span></button>`).join('')}
        <div class="caveat">Следующие итоги — 15.12, 08:00.</div></div>
      <div class="card"><div class="toolbar"><h2 style="margin:0">Неделя ${W.w}</h2><span class="pill ${status === 'ok' ? 'ok' : 'need'}">${status === 'ok' ? 'утверждено' : 'черновик агента · на утверждении'}</span></div>
        <table><thead><tr><th class="nosort">Показатель</th><th class="nosort">Эта неделя</th><th class="nosort">Прошлая</th><th class="nosort">Изменение</th></tr></thead><tbody>
          ${W.kpi.map(([n, a, b, up]) => { const ch = (a / b - 1) * 100, good = up ? ch >= 0 : ch <= 0; return `<tr><td>${n}</td><td><b>${fmt(a, a < 20 ? 1 : 0)}</b></td><td>${fmt(b, b < 20 ? 1 : 0)}</td><td class="${Math.abs(ch) < 2 ? 'muted' : good ? 'up' : 'down'}">${ch > 0 ? '+' : ''}${fmt(ch, 1)} %</td></tr>`; }).join('')}
        </tbody></table>
        <div class="grid g2 mt"><div><h3 class="h3 up">${icon('tup', 11)} Сработало</h3>${W.up.map(x => `<p class="wk-p">${esc(x)}</p>`).join('')}</div>
          <div><h3 class="h3 down">${icon('tdown', 11)} Не сработало</h3>${W.down.map(x => `<p class="wk-p">${esc(x)}</p>`).join('')}</div></div>
        <div class="form-row"><span>Лучший менеджер</span><b>${esc(W.best)}</b></div><div class="form-row"><span>Отстаёт</span><b>${esc(W.worst)}</b></div>
        <h3 class="h3" style="margin-top:14px">Задачи на неделю</h3>${W.tasks.map((t, i) => `<div class="advice"><span class="n">${i + 1}</span><span>${esc(t)}</span></div>`).join('')}
        <div class="acts" style="margin-top:12px">${status !== 'ok' ? `<button class="btn sm good" id="wkOk">${icon('check', 13)} Утвердить</button>` : ''}<button class="btn sm" data-ask="Итоги недели ${W.w}: что главное?">Спросить агента</button><button class="btn sm ghost" data-go="changes">Журнал изменений</button></div>
      </div>
    </div>`);
  root.querySelectorAll('.wk').forEach(b => b.onclick = () => { state.week = +b.dataset.i; render(); });
  if ($('#wkOk')) $('#wkOk').onclick = () => { const s = store.get('weeksOk', {}); s[W.w] = 1; store.set('weeksOk', s); render(); };
  bindGo(root);
};

/* ---------- Агент: что он делает ---------- */
const KIND = { read: ['только читает', 'neutral'], propose: ['готовит, ждёт «Да»', 'need'], auto: ['делает сам', 'ok'] };
const JST = { ok: ['готово', 'ok'], warn: ['есть тревога', 'no'], wait: ['ждёт «Да»', 'need'] };
PAGES.agent = root => {
  const q = AGENT_QUEUE.filter(x => !store.get('queueDone', {})[x.id]), eng = document.getElementById('agentEngine').selectedOptions[0].textContent;
  root.insertAdjacentHTML('beforeend', `
    <h1>Агент</h1><p class="sub">Что агент делает сам, по расписанию и после перезапуска, и что ждёт вашего «Да». Всё, что он сделал, — в журнале работы: записи только дописываются.</p>
    <div class="agent-status card"><span class="dot-live"></span><b>Работает</b><span class="muted">· ${esc(eng)} · последний запуск 09:05 · следующий 09:10</span><span class="grow"></span><button class="btn sm" id="agRun">${icon('play', 12)} Проверить сейчас</button></div>
    <div class="grid g-main mt">
      <div class="card"><div class="toolbar"><h2 style="margin:0">Ждут вашего «Да»</h2><span class="pill need">${q.length}</span></div>
        ${q.length ? q.map(x => `<div class="queue"><div class="grow"><b>${esc(x.what)}</b><div class="small muted">${esc(x.detail)}</div></div><div class="acts"><button class="btn sm good" data-q="${x.id}">Да</button><button class="btn sm ghost" data-q="${x.id}" data-no="1">Нет</button><button class="btn sm ghost" data-go="${x.page}">Открыть</button></div></div>`).join('') : '<div class="empty">Всё согласовано.</div>'}</div>
      <div class="card"><h2>Проверка после перезапуска</h2>
        ${AFTER_RESTART.map(([n, d, s, note]) => `<div class="chk">${s === 'ok' ? `<span class="ok">${icon('check', 14)}</span>` : `<span class="mid">${icon('info', 14)}</span>`}<div><b>${n}</b><div class="small muted">${d}${note ? ' · ' + note : ''}</div></div></div>`).join('')}
        <div class="caveat">Запускается сам при каждом старте: догружает пропуск, проверяет метки, цели и токены, пишет «что изменилось, пока вас не было».</div></div>
    </div>
    <div class="card mt"><h2>Расписание заданий</h2><div class="tbl-wrap"><table><thead><tr><th class="nosort">Задание</th><th class="nosort">Когда</th><th class="nosort">Что может</th><th class="nosort opt">Последний запуск</th><th class="nosort" style="text-align:left">Результат</th></tr></thead><tbody>
      ${AGENT_JOBS.map(j => `<tr><td style="white-space:normal"><b>${esc(j.n)}</b></td><td>${esc(j.when)}<div class="small muted">след.: ${esc(j.next)}</div></td><td><span class="pill ${KIND[j.kind][1]}">${KIND[j.kind][0]}</span></td><td class="opt">${esc(j.last)}</td><td style="white-space:normal;text-align:left"><span class="pill ${JST[j.st][1]}">${JST[j.st][0]}</span> <span class="small">${esc(j.res)}</span></td></tr>`).join('')}
    </tbody></table></div></div>
    <div class="grid g2 mt">
      <div class="card"><h2>Журнал работы агента</h2><table><tbody>${AGENT_LOG.map(([t, k, d, s]) => `<tr><td class="muted">${t}</td><td style="text-align:left;white-space:normal"><b>${k}</b> · ${esc(d)}</td><td><span class="pill ${s === 'ждёт «Да»' ? 'need' : 'ok'}">${s}</span></td></tr>`).join('')}</tbody></table>
        <div class="caveat">Файл <code>agent-log.md</code>, только дописывается — как журнал изменений.</div></div>
      <div class="card"><h2>Свежесть данных</h2>${DATA_FRESH.map(([n, t, s]) => `<div class="form-row"><span>${n}</span><b class="${s === 'ok' ? '' : 'mid'}">${s === 'ok' ? icon('check', 12) : ''} ${t}</b></div>`).join('')}
        <h2 style="margin-top:16px">Что агенту можно</h2>
        <div class="perm"><span class="pill ok">сам</span>читать всё; обновлять статистику; писать журнал, вердикты, черновик итогов недели</div>
        <div class="perm"><span class="pill need">после «Да»</span>ответственный и стадия в Битриксе; SMS (9–21, не чаще 1 в 3 дня); бюджеты — не больше +30 % за шаг</div>
        <div class="perm"><span class="pill no">нельзя</span>удалять; править журналы задним числом; писать клиентам без «Да»</div></div>
    </div>`);
  root.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const s = store.get('queueDone', {}); s[b.dataset.q] = b.dataset.no ? 'no' : 'yes'; store.set('queueDone', s); render(); });
  $('#agRun').onclick = () => { const b = $('#agRun'); b.disabled = true; b.innerHTML = icon('refresh', 12) + ' Проверяю…'; b.classList.add('busy'); setTimeout(() => { b.disabled = false; b.classList.remove('busy'); b.innerHTML = icon('check', 12) + ' Всё в порядке'; }, 1100); };
  bindGo(root);
};

/* ---------- Дополнения к старым разделам ---------- */
PAGES.talks = (orig => root => {
  orig(root);
  const R = REG(), mxL = Math.max(...Object.values(STEP_IMPACT).map(x => x[0]));
  root.insertAdjacentHTML('beforeend', `
    <div class="grid g2 mt">
      <div class="card"><h2>Какой шаг скрипта сильнее влияет на продажу</h2>
        ${SCRIPT_STEPS.map(([k, n]) => { const [a, b] = STEP_IMPACT[k]; return `<div class="imp"><span>${n}</span><div class="imp-bars"><div class="bar"><i style="width:${a / mxL * 100}%;background:#1b64be"></i></div><div class="bar"><i style="width:${b / mxL * 100}%;background:#a3a3a3"></i></div></div><span class="num"><b>×${fmt(a / b, 1)}</b></span></div>`; }).join('')}
        <div class="legend"><span><i style="background:#1b64be"></i>доля продаж, если шаг сделан</span><span><i style="background:#a3a3a3"></i>если пропущен</span></div>
        <div class="caveat">Сильнее всего — «поставил дату следующего шага» и «назвал платёж»: с ними продаж в 4–5 раз больше. С них и начинать обучение.</div></div>
      <div class="card"><h2>Как говорят менеджеры</h2><table><thead><tr><th class="nosort">Менеджер</th><th class="nosort">Говорит сам</th><th class="nosort">Платёж назван через</th><th class="nosort">Перебивает</th><th class="nosort opt">Средний звонок</th></tr></thead><tbody>
        ${MGRS.map(m => { const t = TALK[m.id]; return `<tr><td><b>${m.name}</b></td><td class="${t.ratio <= 50 ? 'ok' : t.ratio >= 60 ? 'bad' : 'mid'}">${t.ratio} %</td><td class="${t.payAt <= 90 ? 'ok' : t.payAt >= 180 ? 'bad' : 'mid'}">${Math.floor(t.payAt / 60)}:${String(t.payAt % 60).padStart(2, '0')}</td><td class="${t.interrupts <= 1.5 ? 'ok' : t.interrupts >= 3 ? 'bad' : 'mid'}">${fmt(t.interrupts, 1)} раза</td><td class="opt">${fmt(t.avg, 1)} мин</td></tr>`; }).join('')}
        </tbody></table><div class="caveat">Норма: менеджер говорит не больше половины разговора, платёж — в первые 1,5 минуты, перебивает не чаще раза за звонок. По расшифровкам.</div></div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><h2>Плохие ответы клиента (стоп-фразы)</h2><table><thead><tr><th class="nosort">Клиент сказал</th><th class="nosort">Раз</th><th class="nosort">Потом купили</th></tr></thead><tbody>
        ${STOP_PHRASES.map(([p, n, s]) => `<tr><td style="white-space:normal">${esc(p)}</td><td>${n}</td><td class="${s >= 10 ? 'ok' : s <= 5 ? 'bad' : 'mid'}">${s} %</td></tr>`).join('')}
        </tbody></table><div class="caveat">«А в месяц сколько?» без ответа — худшая фраза: после неё покупают 4 %. Агент отмечает такие звонки для разбора.</div></div>
      <div class="card"><h2>Причина в CRM ≠ что сказал клиент</h2><table><thead><tr><th class="nosort">В CRM</th><th class="nosort">На самом деле</th><th class="nosort">Лидов</th></tr></thead><tbody>
        ${REASON_GAP.map(([a, b, n]) => `<tr><td>${a}</td><td style="white-space:normal;text-align:left">${esc(b)}</td><td>${n}</td></tr>`).join('')}
        </tbody></table><div class="caveat">54 лида закрыты не по той причине — часть из них можно вернуть. Список — по кнопке у агента.</div></div>
    </div>
    <div class="card mt"><h2>Лучшие фразы — из звонков, которые закончились продажей</h2>
      <div class="phr">${BEST_PHRASES.map(([s, p, m]) => `<div><span class="pill neutral">${s}</span><div class="quote" style="margin-top:6px">${esc(p)}</div><div class="small muted">${m}</div></div>`).join('')}</div></div>`);
})(PAGES.talks);

PAGES.cabinets = (orig => root => {
  orig(root);
  const spark = (arr, color) => { const mx = Math.max(...arr), mn = Math.min(...arr), w = 64, h = 20; const pts = arr.map((v, i) => `${(i / (arr.length - 1) * w).toFixed(1)},${(h - 2 - (v - mn) / Math.max(mx - mn, 1e-9) * (h - 4)).toFixed(1)}`).join(' '); return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></svg>`; };
  const ST = { fatigue: ['выгорает — менять', 'no'], watch: ['под наблюдением', 'need'], ok: ['в порядке', 'ok'] };
  root.insertAdjacentHTML('beforeend', `
    <div class="card mt"><div class="toolbar"><h2 style="margin:0">Выгорание креативов · 4 недели</h2><span class="small muted">частота растёт, CTR падает → ролик надоел</span></div>
      <div class="tbl-wrap"><table><thead><tr><th class="nosort">Креатив</th><th class="nosort">CTR</th><th class="nosort"></th><th class="nosort">Частота</th><th class="nosort"></th><th class="nosort">Статус</th></tr></thead><tbody>
      ${CREATIVES.filter(c => state.src.includes(CAB[c.cab].src)).map(c => `<tr><td style="white-space:normal"><span class="cab">${logo(SRC[CAB[c.cab].src])}${esc(c.n)}</span></td><td>${fmt(c.ctr[3], 2)} %</td><td>${spark(c.ctr, c.ctr[3] < c.ctr[0] * .85 ? '#c4320a' : '#1b64be')}</td><td>${fmt(c.freq[3], 1)}</td><td>${spark(c.freq, '#6c6a65')}</td><td><span class="pill ${ST[c.st][1]}">${ST[c.st][0]}</span></td></tr>`).join('')}
      </tbody></table></div><div class="caveat">Сигнал «выгорает»: CTR за 4 недели −15 % и больше при частоте выше 2,5. Замена ролика записывается в журнал изменений.</div></div>`);
})(PAGES.cabinets);

PAGES.messengers = (orig => root => {
  orig(root);
  const H = [['noStage', 'Без стадии'], ['noReason', 'Отказ без причины'], ['dup', 'Дубли'], ['noPhoneType', 'Номер без типа (SMS не уйдёт)']];
  root.insertAdjacentHTML('beforeend', `
    <div class="card mt"><h2>Порядок в CRM</h2><table><thead><tr><th class="nosort">Менеджер</th>${H.map(([, n]) => `<th class="nosort">${n}</th>`).join('')}</tr></thead><tbody>
      ${MGRS.map(m => `<tr><td><b>${m.name}</b></td>${H.map(([k]) => { const v = CRM_HYGIENE[m.id][k]; return `<td class="${v <= 3 ? 'ok' : v >= 9 ? 'bad' : 'mid'}">${v}</td>`; }).join('')}</tr>`).join('')}
    </tbody></table><div class="caveat">Без причины отказа нельзя понять, почему не купили; без типа номера робот Битрикса не отправит SMS. Агент присылает менеджеру список раз в день.</div></div>`);
})(PAGES.messengers);

// Главная: «пока вас не было» + мини-графики под цифрами
PAGES.home = (orig => root => {
  orig(root);
  if (!store.get('welcomeHidden', false)) {
    root.insertAdjacentHTML('afterbegin', `<div class="welcome">${icon('agent', 18)}<div class="grow"><b>Пока вас не было (06:40–08:58, перезапуск)</b><div class="small">Агент догрузил 6 новых лидов и 11 звонков, нашёл 1 новую тревогу, закрыл вердикт по изменению №11. Ждут «Да»: раздача лидов, 6 SMS.</div></div><button class="btn sm" data-go="agent">Открыть</button><button class="icon-btn" id="wHide" aria-label="Скрыть">${icon('x', 16)}</button></div>`);
    $('#wHide').onclick = () => { store.set('welcomeHidden', true); render(); };
    bindGo(root.querySelector('.welcome'));
  }
  const I = rangeIdx();
  const S = [i => sum('cost', [i]), i => sum('crm', [i]), i => div(sum('cost', [i]), sum('crm', [i])), i => sum('qual', [i]), i => sum('sold', [i]), i => div(sum('cost', [i]), sum('sold', [i]))];
  root.querySelectorAll('#kpis .kpi').forEach((el, k) => {
    const arr = I.map(S[k]); if (arr.every(x => x == null)) return;
    const v = arr.map(x => x ?? 0), mx = Math.max(...v), mn = Math.min(...v), w = 120, h = 26;
    const pts = v.map((x, i) => `${(i / Math.max(v.length - 1, 1) * w).toFixed(1)},${(h - 3 - (x - mn) / Math.max(mx - mn, 1e-9) * (h - 6)).toFixed(1)}`).join(' ');
    el.insertAdjacentHTML('beforeend', `<svg class="kspark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#1b64be" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`);
  });
})(PAGES.home);


/* ---------- Воронка по источникам ---------- */
NAV.splice(1, 0, ['funnels', 'Воронка по источникам']);
ICONS.funnels = '<path d="M3 4h18l-7 8v6l-4 2v-8z"/>';
const FSTEPS = BL.flatMap(b => b.s.filter(x => x[0] !== 'cost').map(([k, n, p]) => ({ k, n, p, block: b.n })));
const BOTTLENECK = {
  visits: 'клики не доходят до сайта — скорость загрузки, боты, площадки РСЯ/партнёров',
  qs: 'посетители не начинают квиз — первый экран и оффер не цепляют',
  contacts: 'бросают квиз до телефона — слишком много шагов или неудобные вопросы',
  siteLeads: 'дошли до телефона, но не оставили — доверие, форма, платёж не показан',
  clean: 'много мусора — аудитория широкая, нет фильтра в квизе',
  reached: 'не дозваниваемся — скорость первого звонка, мало попыток, нет SMS',
  qual: 'разговор не доводит до квала — скрипт, платёж в месяц, возражения',
  won: 'квалы не доходят до оплаты — банки отказывают, нет второго банка',
  sold: 'не доставлено — отмены и возвраты после оплаты',
};
function srcFunnel(I, ex) {
  const o = {}; ['cost', 'revenue', 'impr', ...FSTEPS.map(x => x.k)].forEach(k => o[k] = sum(k, I, Object.assign({ mgr: state.mgr }, ex))); return o;
}
const conv = (o, st) => st.p && o[st.k] != null && o[st.p] ? o[st.k] / o[st.p] * 100 : null;
const fmtC = v => v == null ? '—' : fmt(v, v < 10 ? 1 : 0) + ' %';
function moneyRows(o) {
  const romi = o.cost && o.revenue != null ? (o.revenue * MARGIN - o.cost) / o.cost * 100 : null;
  return [['Расход, BYN', fmt(o.cost)], ['Цена лида', fmt(div(o.cost, o.crm), 1)], ['Цена квала', fmt(div(o.cost, o.qual))], ['Цена продажи', fmt(div(o.cost, o.sold))], ['Выручка, BYN', fmt(o.revenue)], ['Окупаемость', romi == null ? '—' : (romi > 0 ? '+' : '') + fmt(romi) + ' %']];
}
PAGES.funnels = root => {
  const I = rangeIdx(), mode = state.fsrc || 'all';
  const SRCS = SOURCES.filter(x => state.site === 'all' || CABS.some(c => c.src === x.k && (c.site === state.site || c.site === 'both')));
  const F = Object.fromEntries(SRCS.map(x => [x.k, srcFunnel(I, { src: x.k, cab: 'all' })]));
  root.insertAdjacentHTML('beforeend', `
    <h1>Воронка по источникам</h1>
    <p class="sub">Каждая площадка — своя воронка: от клика до доставки. Сравнивайте доли переходов, а не штуки. Выберите площадку, чтобы разобрать её отдельно и по кабинетам.</p>
    <div class="toolbar"><div class="seg" id="fsSeg"><button data-k="all" class="${mode === 'all' ? 'on' : ''}">Все рядом</button>${SRCS.map(x => `<button data-k="${x.k}" class="${mode === x.k ? 'on' : ''}">${logo(x)} ${x.name}</button>`).join('')}</div></div>
    <div id="fsBody"></div>`);
  root.querySelectorAll('#fsSeg button').forEach(b => b.onclick = () => { state.fsrc = b.dataset.k; render(); });
  const body = $('#fsBody');
  if (mode === 'all') {
    const best = {}, worst = {};
    FSTEPS.forEach(st => { if (!st.p) return; const v = SRCS.map(x => [x.k, conv(F[x.k], st)]).filter(x => x[1] != null); if (v.length > 1) { v.sort((a, b) => b[1] - a[1]); best[st.k] = v[0][0]; worst[st.k] = v[v.length - 1][0]; } });
    let blk = '';
    body.innerHTML = `
      <div class="card"><h2>Сколько из 1 000 кликов доходит до каждого шага</h2><div class="chart-box" style="height:310px"><canvas id="fsSurv"></canvas></div>
        <div class="legend">${SRCS.filter(x => x.k !== 'none').map(x => `<span><i style="background:${x.color}"></i>${x.name}</span>`).join('')}</div>
        <div class="caveat">Шкала логарифмическая: каждая линия сетки — в 10 раз меньше. Чем выше линия справа, тем больше кликов превращается в продажи. «Без меток» — без кликов, на графике нет.</div></div>
      <div class="card mt"><div class="tbl-wrap"><table class="fs-mx"><thead><tr><th class="nosort">Шаг</th>${SRCS.map(x => `<th class="nosort"><button class="fs-h" data-k="${x.k}">${logo(x)}${x.name}</button></th>`).join('')}</tr></thead><tbody>
      ${FSTEPS.map(st => { const head = st.block !== blk ? (blk = st.block, `<tr class="lay"><td colspan="${SRCS.length + 1}">${st.block}</td></tr>`) : '';
        return head + `<tr><td>${st.n}${st.p ? `<div class="small muted">от «${NAME[st.p]}»</div>` : ''}</td>${SRCS.map(x => { const v = F[x.k][st.k], c = conv(F[x.k], st), b = best[st.k] === x.k, w = worst[st.k] === x.k;
          return `<td><b class="num">${fmt(v, v != null && v < 20 ? 1 : 0)}</b>${st.p ? `<div class="small ${w ? 'bad' : b ? 'fs-best' : 'muted'}">${b ? '▲ ' : w ? '▼ ' : ''}${fmtC(c)}</div>` : ''}</td>`; }).join('')}</tr>`; }).join('')}
      <tr class="lay"><td colspan="${SRCS.length + 1}">Деньги</td></tr>
      ${moneyRows(F[SRCS[0].k]).map((_, ri) => `<tr><td>${moneyRows(F[SRCS[0].k])[ri][0]}</td>${SRCS.map(x => `<td class="num">${moneyRows(F[x.k])[ri][1]}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
      <div class="caveat">▲ — лучшая доля перехода на этом шаге, ▼ — худшая. Клик по названию площадки — её воронка отдельно. Окупаемость — при марже ${fmt(MARGIN * 100)} % (допущение).</div></div>`;
    body.querySelectorAll('.fs-h').forEach(b => b.onclick = () => { state.fsrc = b.dataset.k; render(); });
    const steps = FSTEPS.filter(st => st.k !== 'clicks');
    chart($('#fsSurv'), { type: 'line', data: { labels: ['Клики', ...steps.map(s => s.n)], datasets: SRCS.filter(x => x.k !== 'none' && F[x.k].clicks).map(x => ({ label: x.name, data: [1000, ...steps.map(s => F[x.k][s.k] == null ? null : +(F[x.k][s.k] / F[x.k].clicks * 1000).toPrecision(3))], borderColor: x.color, backgroundColor: x.color, borderWidth: 2, pointRadius: 3, pointHoverRadius: 5, tension: .2 })) },
      options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmt(c.parsed.y, c.parsed.y < 10 ? 2 : 0)} из 1 000` } } },
        scales: { x: { grid: { display: false }, ticks: { maxRotation: 40, minRotation: 0, autoSkip: false, font: { size: 10.5 } } }, y: { type: 'logarithmic', min: .1, max: 1000, grid: { color: gridColor }, border: { display: false }, ticks: { callback: v => [1000, 100, 10, 1, .1].includes(v) ? fmt(v, v < 1 ? 1 : 0) : '' } } } } });
    return;
  }
  // Одна площадка → кабинет / тип рекламы → кампания → креатив
  fsNodeView(body, I, mode, SRCS, F);
};


/* ---------- Детализация воронки: площадка → кабинет / тип → кампания → креатив ---------- */
const fHash = str => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const fMult = (seed, j) => .78 + fHash(seed + '|' + j) * .44;
const SPLIT_KEYS = ['impr', 'clicks', 'visits', 'qs', 'contacts', 'siteLeads', 'crm', 'clean', 'reached', 'qual', 'won', 'sold'];
// Делит воронку родителя на детей: у каждого свои доли переходов, сумма по детям = родитель
function fSplit(P, kids) {
  const raw = kids.map(k => { let acc = k.share; return SPLIT_KEYS.map((key, j) => (acc *= j === 0 ? 1 : fMult(k.seed, j))); });
  const cw = kids.map(k => k.share * fMult(k.seed, 'cost')), cwT = cw.reduce((a, b) => a + b, 0);
  return kids.map((k, ki) => {
    const o = {}; SPLIT_KEYS.forEach((key, j) => { const tot = raw.reduce((a, r) => a + r[j], 0); o[key] = P[key] == null ? null : P[key] * raw[ki][j] / tot; });
    o.cost = P.cost == null ? null : P.cost * cw[ki] / cwT;
    o.revenue = P.revenue != null && P.sold ? P.revenue * o.sold / P.sold : null;
    return o;
  });
}
const fAdd = list => { const o = {}; ['cost', 'revenue', ...SPLIT_KEYS].forEach(k => { const xs = list.map(x => x[k]).filter(v => v != null); o[k] = xs.length ? xs.reduce((a, b) => a + b, 0) : null; }); return o; };
const AD_TYPE = name => name.split(' · ')[0];
const TYPE_NAME = { PMax: 'Performance Max', 'Поиск': 'Поиск', 'РСЯ': 'РСЯ (баннеры Яндекса)', DG: 'Demand Gen', YouTube: 'YouTube-видео', 'Мотоблоки': 'Лид-формы', 'Трициклы': 'Лид-формы' };
const CR_BY_TYPE = {
  PMax: ['Асет-группа «Рассрочка без взноса»', 'Асет-группа «Топ-модели»', 'Видео 15 с · обзор'],
  'Поиск': ['Объявление «В рассрочку 0 % взнос»', 'Объявление «Купить с доставкой по РБ»'],
  'РСЯ': ['Картинка «89 BYN в месяц»', 'Картинка «Зимой — дешевле»', 'Видеобаннер 6 с'],
  DG: ['Шортс 12 с', 'Карусель 3 модели'], YouTube: ['Ролик «Обзор ПК» 30 с', 'Ролик «Сборка за 60 с»'],
  tiktok: ['Трицикл в деле · 9 с', 'Мотоблок зимой · 12 с', 'UGC-отзыв 20 с'], meta: ['Карусель: мотоблок, навесное, платёж', 'Фото мотоблока · «89 BYN/мес»', 'Reels 15 с'],
};
function fCamps(I, cab) {
  const P = srcFunnel(I, { src: cab.src, cab: cab.id });
  if (!cab.camps.length) return [];
  const kids = cab.camps.map(([n, sh]) => ({ id: cab.id + ':' + n, name: n, share: sh, seed: cab.id + n, type: AD_TYPE(n), cab }));
  return fSplit(P, kids).map((o, i) => ({ ...kids[i], o }));
}
function fCreatives(camp) {
  const list = CR_BY_TYPE[camp.cab.src] || CR_BY_TYPE[camp.type] || ['Креатив 1', 'Креатив 2'];
  const kids = list.map((n, i) => ({ id: camp.id + '#' + i, name: n, share: .5 + fHash(camp.id + n) * 1.2, seed: camp.id + n }));
  return fSplit(camp.o, kids).map((o, i) => ({ ...kids[i], o }));
}
// Воронка-картинка, как на главной
function funnelViz(o, bnKey) {
  const H = [236, 202, 170, 140, 112], FILL = ['#e8f1fc', '#cce3fd', '#b6d5f8', '#9dc8f7'];
  return `<div class="funnel fs-viz">` + BL.map((b, i) => {
    const rows = b.s.map(([k, n, p]) => { const v = o[k], c = p ? div(v, o[p]) : null;
      return `<div class="frow${k === bnKey ? ' bn' : ''}"${k === bnKey ? ' title="Узкое место"' : ''}><div class="n">${n}</div><div class="v num">${fmt(v, v != null && v < 20 ? 1 : 0)}${c != null ? ` <span>${fmt(c * 100, c < .1 ? 1 : 0)} %</span>` : ''}</div></div>`; }).join('');
    return `<div class="fstage"><svg viewBox="0 0 100 236" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,${(236 - H[i]) / 2} 100,${(236 - H[i + 1]) / 2} 100,${(236 + H[i + 1]) / 2} 0,${(236 + H[i]) / 2}" fill="${FILL[i]}"/></svg><div class="in"><div class="t">${i + 1}. ${b.n}</div>${rows}</div></div>`;
  }).join('') + '</div>';
}
function adMetrics(o, freq) {
  const romi = o.cost && o.revenue != null ? (o.revenue * MARGIN - o.cost) / o.cost * 100 : null;
  return [['Расход, BYN', fmt(o.cost)], ['Показы', fmt(o.impr)], ['CTR', fmtPct(div(o.clicks, o.impr) * 100, 2)], ['Цена клика', fmt(div(o.cost, o.clicks), 2)], ['Цена 1 000 показов', fmt(div(o.cost, o.impr) * 1000, 1)],
    ...(freq ? [['Частота', fmt(freq, 1)]] : []), ['Цена лида', fmt(div(o.cost, o.crm), 1)], ['Цена квала', fmt(div(o.cost, o.qual))], ['Цена продажи', fmt(div(o.cost, o.sold))], ['Выручка, BYN', fmt(o.revenue)], ['Окупаемость', romi == null ? '—' : (romi > 0 ? '+' : '') + fmt(romi) + ' %']];
}
function fBottleneck(o, ref) {
  return FSTEPS.filter(st => st.p && BOTTLENECK[st.k]).map(st => ({ st, c: conv(o, st), co: conv(ref, st) })).filter(r => r.c != null && r.co).map(r => ({ ...r, r: r.c / r.co })).sort((a, b) => a.r - b.r)[0];
}
const KID_COLORS = ['#1b64be', '#c4320a', '#2a9d8f', '#b26b00', '#7a5c99', '#5b6472'];
function fsNodeView(body, I, mode, SRCS, F) {
  const S = SRC[mode], fp = state.fpath && state.fpath.src === mode ? state.fpath : (state.fpath = { src: mode, by: 'cab' });
  const view = state.fview || 'viz';
  const cabs = CABS.filter(c => c.src === mode && (state.site === 'all' || c.site === state.site || c.site === 'both'));
  const allCamps = cabs.flatMap(c => fCamps(I, c));
  // Текущий узел, его соседи (для сравнения) и дети (для детализации)
  let node, sibs, kids, crumbs = [['Все площадки', () => { state.fsrc = 'all'; }], [S.name, () => { state.fpath = { src: mode, by: fp.by }; }]], level, freq = null;
  const others = SRCS.filter(x => x.k !== mode && x.k !== 'none');
  if (fp.cr) {
    const camp = allCamps.find(c => c.id === fp.camp), crs = fCreatives(camp), cr = crs.find(x => x.id === fp.cr);
    node = { name: cr.name, o: cr.o }; sibs = crs.filter(x => x.id !== cr.id); kids = []; level = 'cr';
    const known = CREATIVES.find(x => x.n === cr.name); freq = known ? known.freq[3] : (['tiktok', 'meta'].includes(mode) ? 1.4 + fHash(cr.id) * 2 : null);
    crumbs.push([fp.by === 'type' ? TYPE_NAME[camp.type] || camp.type : camp.cab.name, () => { state.fpath = { src: mode, by: fp.by, grp: fp.grp }; }], [camp.name, () => { state.fpath = { src: mode, by: fp.by, grp: fp.grp, camp: fp.camp }; }], [cr.name, null]);
  } else if (fp.camp) {
    const camp = allCamps.find(c => c.id === fp.camp); node = { name: camp.name, o: camp.o }; level = 'camp';
    sibs = (fp.by === 'type' ? allCamps.filter(c => c.type === camp.type) : allCamps.filter(c => c.cab.id === camp.cab.id)).filter(c => c.id !== camp.id);
    kids = fCreatives(camp).map(x => ({ id: x.id, name: x.name, o: x.o, go: () => { state.fpath = { ...fp, cr: x.id }; } }));
    crumbs.push([fp.by === 'type' ? TYPE_NAME[camp.type] || camp.type : camp.cab.name, () => { state.fpath = { src: mode, by: fp.by, grp: fp.grp }; }], [camp.name + (fp.by === 'type' ? ' · ' + camp.cab.name : ''), null]);
  } else if (fp.grp) {
    const camps = fp.by === 'type' ? allCamps.filter(c => c.type === fp.grp) : allCamps.filter(c => c.cab.id === fp.grp);
    const nm = fp.by === 'type' ? TYPE_NAME[fp.grp] || fp.grp : CAB[fp.grp].name;
    node = { name: nm, o: fp.by === 'type' ? fAdd(camps.map(c => c.o)) : F[mode] && srcFunnel(I, { src: mode, cab: fp.grp }) }; level = 'grp';
    const groups = fp.by === 'type' ? [...new Set(allCamps.map(c => c.type))].filter(t => t !== fp.grp).map(t => ({ o: fAdd(allCamps.filter(c => c.type === t).map(c => c.o)) })) : cabs.filter(c => c.id !== fp.grp).map(c => ({ o: srcFunnel(I, { src: mode, cab: c.id }) }));
    sibs = groups;
    kids = camps.map(c => ({ id: c.id, name: c.name + (fp.by === 'type' ? ' · ' + c.cab.name : ''), o: c.o, go: () => { state.fpath = { ...fp, camp: c.id }; } }));
    crumbs[crumbs.length - 1][1] = () => { state.fpath = { src: mode, by: fp.by }; }; crumbs.push([nm, null]);
  } else {
    node = { name: S.name, o: F[mode] }; level = 'src'; sibs = others.map(x => ({ o: F[x.k] }));
    kids = fp.by === 'type' ? [...new Set(allCamps.map(c => c.type))].map(t => ({ id: t, name: TYPE_NAME[t] || t, o: fAdd(allCamps.filter(c => c.type === t).map(c => c.o)), go: () => { state.fpath = { src: mode, by: 'type', grp: t }; } }))
      : cabs.map(c => ({ id: c.id, name: c.name, o: srcFunnel(I, { src: mode, cab: c.id }), go: () => { state.fpath = { src: mode, by: 'cab', grp: c.id }; } }));
    crumbs[crumbs.length - 1][1] = null;
  }
  const o = node.o, ref = sibs.length ? fAdd(sibs.map(x => x.o)) : null;
  const refName = level === 'src' ? 'остальных площадок' : level === 'cr' ? 'других креативов этой кампании' : level === 'camp' ? 'других кампаний' : fp.by === 'type' ? 'других типов рекламы' : 'других кабинетов';
  const bn = ref ? fBottleneck(o, ref) : null, showBn = bn && bn.r < .9;
  const strong = ref ? FSTEPS.filter(st => st.p).map(st => ({ st, c: conv(o, st), co: conv(ref, st) })).filter(r => r.c != null && r.co).map(r => ({ ...r, r: r.c / r.co })).sort((a, b) => b.r - a.r)[0] : null;
  const rows = FSTEPS.map(st => { const c = conv(o, st), co = ref ? conv(ref, st) : null; return { st, v: o[st.k], c, co, r: c != null && co ? c / co : null }; });
  const maxV = Math.max(...rows.map(r => r.v || 0), 1);
  const kidLabel = level === 'src' ? (fp.by === 'type' ? 'Типы рекламы' : 'Кабинеты') : level === 'grp' ? 'Кампании' : 'Креативы';
  body.innerHTML = `
    <nav class="crumbs" aria-label="Уровень детализации">${crumbs.map(([n, f], i) => f ? `<button data-c="${i}">${esc(n)}</button>` : `<b>${esc(n)}</b>`).join(`<span>${icon('right', 12)}</span>`)}</nav>
    <div class="toolbar"><h2 style="margin:0;display:flex;gap:8px;align-items:center">${logo(S)} ${esc(node.name)}</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${level === 'src' ? `<div class="seg" id="fsBy"><button data-b="cab" class="${fp.by !== 'type' ? 'on' : ''}">По кабинетам</button><button data-b="type" class="${fp.by === 'type' ? 'on' : ''}">По типам рекламы</button></div>` : ''}
      <div class="seg" id="fsView"><button data-v="viz" class="${view === 'viz' ? 'on' : ''}">Картинка</button><button data-v="tbl" class="${view === 'tbl' ? 'on' : ''}">Таблица</button></div></div></div>
    ${showBn ? `<div class="card fs-bn"><div class="fs-bn-h">${icon('alerts', 16)}<b>Узкое место: «${bn.st.n}»</b></div>
      <div>${fmtC(bn.c)} против ${fmtC(bn.co)} у ${refName} (${fmt((bn.r - 1) * 100)} %). Вероятная причина: ${BOTTLENECK[bn.st.k]}.</div>
      ${strong && strong.r > 1.1 ? `<div class="small muted" style="margin-top:4px">Сильная сторона: «${strong.st.n}» — ${fmtC(strong.c)} против ${fmtC(strong.co)}.</div>` : ''}
      <div class="acts" style="margin-top:8px"><button class="btn sm" data-ask="Почему у «${esc(node.name)}» узкое место на шаге «${esc(bn.st.n)}»?">Спросить агента</button>${level === 'src' ? `<button class="btn sm ghost" id="fsHome">Показать на главной</button>` : ''}</div></div>` : ''}
    <div class="card mt">${view === 'viz' ? funnelViz(o, showBn ? bn.st.k : null) + `<div class="caveat">Под каждым числом — доля перехода с прошлого шага.${showBn ? ' Красная рамка — узкое место.' : ''}</div>` : `
      <div class="tbl-wrap"><table class="fs-one"><thead><tr><th class="nosort">Шаг</th><th class="nosort">Штук</th><th class="nosort" style="width:28%"></th><th class="nosort">Переход</th>${ref ? `<th class="nosort">У ${refName.split(' ')[0]}</th><th class="nosort">Разница</th>` : ''}</tr></thead><tbody>
      ${rows.map(r => { const d = r.r == null ? null : (r.r - 1) * 100, isBn = showBn && r.st.k === bn.st.k;
        return `<tr class="${isBn ? 'fs-bn-row' : ''}"><td>${r.st.n}</td><td class="num">${fmt(r.v, r.v != null && r.v < 20 ? 1 : 0)}</td><td><div class="bar"><i style="width:${Math.max(.5, Math.sqrt((r.v || 0) / maxV) * 100)}%;background:${S.color}"></i></div></td><td>${fmtC(r.c)}</td>${ref ? `<td class="muted">${fmtC(r.co)}</td><td class="${d == null ? 'muted' : d <= -10 ? 'bad' : d >= 10 ? 'up' : 'muted'}">${d == null ? '—' : (d > 0 ? '+' : '') + fmt(d) + ' %'}</td>` : ''}</tr>`; }).join('')}
      </tbody></table></div><div class="caveat">Полоса — объём шага (корень, чтобы малые шаги были видны).${ref ? ` Сравнение — с ${refName} вместе.` : ''}</div>`}</div>
    <div class="card mt"><h2>Реклама и деньги</h2><div class="fs-money">${adMetrics(o, freq).map(([n, v]) => `<div><div class="small muted">${n}</div><b class="num">${v}</b></div>`).join('')}</div>
      ${level === 'cr' && freq ? `<div class="caveat">Частота — сколько раз один человек видел креатив. Выше 2,5 при падающем CTR — креатив выгорает.</div>` : ''}</div>
    ${kids.length ? `<div class="card mt"><div class="toolbar"><h2 style="margin:0">${kidLabel}: ${view === 'viz' ? 'сколько из 1 000 кликов доходит' : 'воронка рядом'}</h2><span class="small muted">клик по названию — провалиться глубже</span></div>
      ${view === 'viz' ? `<div class="chart-box" style="height:280px"><canvas id="fsKids"></canvas></div><div class="legend fs-kleg">${kids.map((k, i) => `<button data-k="${i}"><i style="background:${KID_COLORS[i % KID_COLORS.length]}"></i>${esc(k.name)}${icon('right', 12)}</button>`).join('')}</div>` : `
      <div class="tbl-wrap"><table class="fs-mx"><thead><tr><th class="nosort">Шаг</th>${kids.map((k, i) => `<th class="nosort"><button class="fs-h" data-k="${i}">${esc(k.name)}</button></th>`).join('')}</tr></thead><tbody>
      ${FSTEPS.map(st => `<tr><td>${st.n}</td>${kids.map(k => { const v = k.o[st.k], cv = conv(k.o, st); return `<td><b class="num">${fmt(v, v != null && v < 20 ? 1 : 0)}</b>${st.p ? `<div class="small muted">${fmtC(cv)}</div>` : ''}</td>`; }).join('')}</tr>`).join('')}
      <tr class="lay"><td colspan="${kids.length + 1}">Реклама и деньги</td></tr>
      ${adMetrics(o).map((m, ri) => `<tr><td>${m[0]}</td>${kids.map(k => `<td class="num">${adMetrics(k.o)[ri][1]}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>`}</div>` : ''}
    <p class="caveat">${level === 'src' || level === 'grp' ? '' : 'Кампании и креативы в макете — расчётные доли от кабинета; в рабочей версии — из API кабинетов (расход, показы, клики) и меток utm_campaign / utm_content в заявках.'}</p>`;
  body.querySelectorAll('.crumbs button').forEach(b => b.onclick = () => { crumbs[+b.dataset.c][1](); render(); });
  body.querySelectorAll('#fsBy button').forEach(b => b.onclick = () => { state.fpath = { src: mode, by: b.dataset.b }; render(); });
  body.querySelectorAll('#fsView button').forEach(b => b.onclick = () => { state.fview = b.dataset.v; render(); });
  body.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kids[+b.dataset.k].go(); render(); });
  if ($('#fsHome')) $('#fsHome').onclick = () => { state.src = [mode]; go('home'); };
  body.querySelectorAll('[data-ask]').forEach(a => a.onclick = () => window.Agent && Agent.ask(a.dataset.ask));
  if (kids.length && view === 'viz' && $('#fsKids')) {
    const steps = FSTEPS.filter(st => st.k !== 'clicks');
    chart($('#fsKids'), { type: 'line', data: { labels: ['Клики', ...steps.map(x => x.n)], datasets: kids.filter(k => k.o.clicks).map((k, i) => ({ label: k.name, data: [1000, ...steps.map(x => k.o[x.k] == null ? null : +(k.o[x.k] / k.o.clicks * 1000).toPrecision(3))], borderColor: KID_COLORS[i % KID_COLORS.length], backgroundColor: KID_COLORS[i % KID_COLORS.length], borderWidth: 2, pointRadius: 3, pointHoverRadius: 5, tension: .2 })) },
      options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmt(c.parsed.y, c.parsed.y < 10 ? 2 : 0)} из 1 000` } } },
        scales: { x: { grid: { display: false }, ticks: { maxRotation: 40, autoSkip: false, font: { size: 10.5 } } }, y: { type: 'logarithmic', min: .1, max: 1000, grid: { color: gridColor }, border: { display: false }, ticks: { callback: v => [1000, 100, 10, 1, .1].includes(v) ? fmt(v, v < 1 ? 1 : 0) : '' } } } } });
  }
}

document.addEventListener('DOMContentLoaded', () => render());
