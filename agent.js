'use strict';
/* Панель агента. В макете ответы считаются здесь же по демо-данным; в рабочей версии вопрос уходит
   в адаптер (claude -p / hermes / codex), агент читает funnel.db и возвращает JSON: text, table, chart, filters, proposal. */
(() => {
  const { state, sum, rangeIdx, prevIdx, managerRows, cabStats, getPlan, setPlan, planFact, planSummary, ADVICE, REG, setAgentOpen, logo, fmt, div, esc, DEC, DEC_DAYS, NAME } = window.App;
  const log = document.getElementById('agentLog');
  // Контекст раздела: приветствие и подсказки меняются, пока чат не начат. После первого вопроса — держится.
  const PAGE_CTX = {
    home: () => ({ t: 'Вы на <b>главной</b>. Разберу, что просело в воронке, что делать сегодня, или поставлю нужный срез.',
      q: ['Почему просели продажи?', 'Что делать сегодня?', 'Покажи Google за 30 дней', 'Какой кабинет самый дорогой по квалу?'] }),
    cabinets: () => ({ t: 'Вы в разделе <b>«Кабинеты»</b>. Сравню цену лида, квала и продажи по кабинетам и подготовлю правки бюджета — применяются только после «Да».',
      q: ['Какой кабинет самый дорогой по квалу?', 'Подними бюджет лучшей кампании', 'Покажи TikTok за 7 дней', 'Как смотреть баланс Яндекса?'] }),
    managers: () => { const m = MGRS.find(x => x.id === state.selMgr) || MGRS[0];
      return { t: `Вы в разделе <b>«Менеджеры»</b>, открыта карточка <b>${esc(m.name)}</b>. Сравню менеджеров, разберу ошибки и дам советы.`,
        q: ['Кто из менеджеров хуже по скрипту?', `Советы ${m.name}`, 'Кто из менеджеров медленнее звонит?', 'Кто отстаёт от плана?'] }; },
    talks: () => ({ t: 'Вы в разделе <b>«Разговоры и скрипт»</b>. Покажу, где команда отходит от скрипта, и соберу советы с примерами из лучших звонков.',
      q: ['Какие главные ошибки менеджеров?', 'Кто из менеджеров хуже по скрипту?', 'Советы Менеджер 3', 'Почему просели продажи?'] }),
    messengers: () => ({ t: 'Вы в разделе <b>«Мессенджеры и задачи»</b>. Скажу, где медленно отвечаем и у кого просрочены задачи.',
      q: ['Где медленнее всего отвечаем в чатах?', 'У кого больше просроченных задач?', 'Кто из менеджеров хуже по скрипту?'] }),
    plan: () => ({ t: 'Вы в разделе <b>«План / факт»</b>. Посчитаю прогноз на конец месяца и поменяю план по вашей команде (после «Да»).',
      q: ['Успеваем по плану?', 'План на декабрь: Менеджер 3 — 8 продаж', 'Кто отстаёт от плана?', 'Какой кабинет самый дорогой по квалу?'] }),
    funnels: () => { const k = state.fsrc || 'all', nm = k === 'all' ? null : SRC[k].name;
      return { t: nm ? `Вы в разделе <b>«Воронка по источникам»</b>, открыт <b>${esc(nm)}</b>. Найду узкое место и сравню кабинеты.` : 'Вы в разделе <b>«Воронка по источникам»</b>. Сравню площадки по каждому шагу и найду, где каждая теряет людей.',
        q: nm ? [`Где узкое место у ${nm}?`, `Какой кабинет ${nm} лучше?`, 'Сравни все источники'] : ['Где узкое место у каждого источника?', 'Воронка TikTok', 'Какая площадка лучше доводит до продажи?'] }; },
    leads: () => ({ t: 'Вы в разделе <b>«Лиды сейчас»</b>. Оценю новые заявки (горячий, тёплый, холодный), предложу, кому отдать, и подготовлю SMS — всё после «Да».',
      q: ['Раздай новые лиды', 'Кто горячий прямо сейчас?', 'Как будут уходить SMS?', 'Что за последний час?'] }),
    sales: () => ({ t: 'Вы в разделе <b>«Анализ продаж»</b>. Скажу, где теряем деньги: скорость звонка, ошибки, банки, окупаемость кабинетов, когорты.',
      q: ['Сколько стоят ошибки?', 'Что с банками?', 'Как дозревают когорты?', 'Какой кабинет окупается?'] }),
    weekly: () => ({ t: 'Вы в разделе <b>«Итоги недели»</b>. Коротко перескажу неделю и предложу 3 задачи.',
      q: ['Итоги прошлой недели', 'Что сработало за неделю?', 'Какие изменения сработали?'] }),
    agent: () => ({ t: 'Вы в разделе <b>«Агент»</b>. Расскажу, что я делаю по расписанию, что жду от вас и что проверил после перезапуска.',
      q: ['Что ты делаешь по расписанию?', 'Что ждёт моего «Да»?', 'Что изменилось, пока меня не было?'] }),
    changes: () => ({ t: 'Вы в разделе <b>«Изменения»</b>. Скажу, какие правки сработали, разберу любую по номеру и помогу записать новую — анализ всегда по одним правилам.',
      q: ['Какие изменения сработали?', 'Что дало изменение №12?', 'Где результат смешан?', 'Записать изменение'] }),
    alerts: () => ({ t: 'Вы в разделе <b>«Тревоги»</b>. Объясню причину любой тревоги и что сделать первым.',
      q: ['Что делать сегодня?', 'Кто из менеджеров медленнее звонит?', 'Как смотреть баланс Яндекса?'] }),
    settings: () => ({ t: 'Вы в <b>«Настройках»</b>. Подскажу, как подключить агента и недостающие источники данных.',
      q: ['Как подключить Hermes или Codex?', 'Как смотреть баланс Яндекса?', 'Что ещё не подключено?'] }),
  };
  let started = false;
  function renderSuggest(list) {
    const box = document.getElementById('agentSuggest');
    box.innerHTML = list.map(q => `<button>${esc(q)}</button>`).join('');
    box.querySelectorAll('button').forEach(b => b.onclick = () => ask(b.textContent));
  }
  function sync() {
    if (started) return;
    Object.assign(PAGE_CTX, window.AGENT_CTX || {});
    const c = (PAGE_CTX[state.page] || PAGE_CTX.home)();
    log.innerHTML = '';
    addBot(`<p>${c.t}</p><p class="small muted">${window.REAL_ON ? 'Рабочая версия: отвечаю по реальным данным из базы.' : 'Макет: ответы по выдуманным данным.'} Подключается любой агент из терминала (Настройки → Агент).</p>`);
    renderSuggest(c.q);
  }

  const engineName = () => document.getElementById('agentEngine').value;
  const agentCharts = [];

  function addUser(t) { const d = document.createElement('div'); d.className = 'msg user'; d.textContent = t; log.appendChild(d); log.scrollTop = log.scrollHeight; }
  function addBot(html) { const d = document.createElement('div'); d.className = 'msg bot'; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }

  function ask(text) {
    text = String(text || '').trim(); if (!text) return;
    started = true; setAgentOpen(true); addUser(text);
    const r = (window.AGENT_WRAP || (x => x))(answer(text), text);
    const steps = addBot(`<div class="steps">${[`${engineName()} · ${r.badge || 'только чтение'}`, ...r.steps].map(s => `<div>${esc(s)}</div>`).join('')}</div>`);
    setTimeout(() => {
      steps.remove();
      const d = addBot(r.html + (r.sql ? `<details><summary>что агент выполнил</summary><pre class="code">${esc(r.sql)}</pre></details>` : ''));
      r.after && r.after(d);
      log.scrollTop = log.scrollHeight;
    }, 650);
  }

  const tbl = (head, rows) => `<table><thead><tr>${head.map(h => `<th class="nosort">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const btn = (label, cls, id) => `<button class="btn sm ${cls || ''}" data-a="${id}">${label}</button>`;
  const bindActs = (d, map) => d.querySelectorAll('[data-a]').forEach(b => b.onclick = () => map[b.dataset.a] && map[b.dataset.a](b));
  const show = (page, patch) => () => { Object.assign(state, patch || {}); window.App.go(page); window.App.render(); };
  const MGR_RE = /менеджер[а-я]*\s*(\d)/;
  const SRC_WORDS = [[/google|гугл/, 'google'], [/яндекс|директ/, 'yandex'], [/tiktok|тикток|тик-ток/, 'tiktok'], [/facebook|фейсбук|фб|meta|мета|инстаграм/, 'meta'], [/без мет/, 'none']];

  function answer(raw) {
    const t = raw.toLowerCase().replace(/ё/g, 'е');
    const I = rangeIdx(), P = prevIdx();
    for (const f of (window.AGENT_INTENTS || [])) { const r = f(t, { tbl, btn, bindActs, show }); if (r) return r; }

    // 000. Воронка по источникам
    if (/узк|воронк|сравни .*источник|площадк.* (лучше|хуже)|доводит до продаж/.test(t)) {
      const I2 = rangeIdx(), keys = SOURCES.filter(x => x.k !== 'none').map(x => x.k);
      const one = keys.find(k => t.includes(SRC[k].name.toLowerCase().split(' ')[0].replace('ё', 'е')) || (k === 'meta' && /facebook|фейсбук|meta/.test(t)) || (k === 'tiktok' && /тикток/.test(t)) || (k === 'yandex' && /яндекс|директ/.test(t)) || (k === 'google' && /гугл/.test(t)));
      const F2 = Object.fromEntries(keys.map(k => [k, srcFunnel(I2, { src: k, cab: 'all' })]));
      const bnOf = k => { const oth = {}; Object.keys(F2[k]).forEach(x => oth[x] = keys.filter(y => y !== k).reduce((a, y) => a + (F2[y][x] || 0), 0));
        return FSTEPS.filter(st => st.p && BOTTLENECK[st.k]).map(st => ({ st, c: conv(F2[k], st), co: conv(oth, st) })).filter(r => r.c != null && r.co).map(r => ({ ...r, r: r.c / r.co })).sort((a, b) => a.r - b.r)[0]; };
      const list = one ? [one] : keys;
      const rows = list.map(k => { const b = bnOf(k); return [SRC[k].name, b ? esc(b.st.n) : '—', b ? `${fmtC(b.c)} / ${fmtC(b.co)}` : '—', b ? `<span style="white-space:normal">${esc(BOTTLENECK[b.st.k])}</span>` : '']; });
      const per1000 = keys.map(k => [SRC[k].name, F2[k].clicks ? F2[k].sold / F2[k].clicks * 1000 : null]).sort((a, b) => (b[1] || 0) - (a[1] || 0));
      return { steps: ['считаю воронку каждой площадки за период', 'сравниваю доли переходов с остальными площадками'], sql: "SELECT src, stage, SUM(n) FROM funnel_daily WHERE date BETWEEN … GROUP BY src, stage;",
        html: `${one ? '' : `<p>До продажи лучше всего доводит <b>${per1000[0][0]}</b>: ${fmt(per1000[0][1], 2)} продажи на 1 000 кликов; хуже — <b>${per1000[per1000.length - 1][0]}</b> (${fmt(per1000[per1000.length - 1][1], 2)}).</p>`}<p>Узкое место — шаг, где доля перехода ниже всего относительно остальных площадок:</p>${tbl(['Площадка', 'Шаг', 'Переход / у остальных', 'Вероятная причина'], rows)}<div class="acts">${btn('Открыть воронку', '', 'o')}</div>`,
        after: d => bindActs(d, { o: show('funnels', { fsrc: one || 'all' }) }) };
    }
    // 00. Лиды сейчас, SMS, анализ продаж, итоги, агент
    if (/раздай|распредел|горяч|тепл|холодн|приоритет|за последний час|за час/.test(t)) {
      const lim = /час/.test(t) ? 60 : 120, list = LIVE_LEADS.filter(l => l.mins <= (/раздай|распредел/.test(t) ? 1440 : lim)), plan = leadPlan(list);
      if (!plan.length) return { steps: ['оцениваю новые заявки'], html: '<p>Все новые лиды уже разданы — ждущих звонка нет.</p>' };
      return { steps: ['оцениваю заявки по правилам (база 30 + сигналы)', 'смотрю, кто из менеджеров свободен', 'готовлю раздачу'], sql: "SELECT id, product, price, utm_source, quiz_answers FROM leads WHERE status = 'NEW' AND created_at > now() - interval '" + (lim / 60) + " hour';",
        html: `<p>Ждут звонка <b>${plan.length}</b>: горячих ${plan.filter(p => p.T.t === 'hot').length}, тёплых ${plan.filter(p => p.T.t === 'warm').length}, холодных ${plan.filter(p => p.T.t === 'cold').length}. Предлагаю:</p>
          <div class="proposal">${plan.map(p => `<div class="row"><span>${tempPill(p.T.t)} ${p.l.id} · ${esc(p.l.product)}</span><span class="small muted">${p.T.s} б.</span><b>${p.to === 'sms' ? 'SMS' : MGR[p.to].name}</b></div>`).join('')}</div>
          <div class="acts">${btn('Да, раздать', 'good', 'yes')}${btn('Только горячих', '', 'hot')}${btn('Открыть', '', 'o')}</div>`,
        after: d => bindActs(d, { yes: b => { const s2 = store.get('leadsDone', {}); plan.forEach(p => s2[p.l.id] = p.to); store.set('leadsDone', s2); b.closest('.acts').innerHTML = '<span class="pill ok">Разданы. В Битриксе сменятся ответственный и стадия.</span>'; window.App.render(); },
          hot: b => { const s2 = store.get('leadsDone', {}); plan.filter(p => p.T.t === 'hot').forEach(p => s2[p.l.id] = p.to); store.set('leadsDone', s2); b.closest('.acts').innerHTML = '<span class="pill ok">Горячие разданы.</span>'; window.App.render(); }, o: show('leads') }) };
    }
    if (/смс|sms/.test(t)) {
      return { steps: ['проверяю настройки Битрикса'], html: `<p>SMS будут уходить из Битрикса через SMS-провайдера:</p><ol style="margin:0 0 0 18px;padding:0"><li>Подключить белорусского провайдера (например, SMS-ассистент: SMS и Viber), согласовать имя отправителя.</li><li>CRM → Центр продаж → SMS-провайдер.</li><li>Я после вашего «Да» ставлю лиду стадию «SMS», а робот «Отправить SMS клиенту» шлёт шаблон. Всё видно в таймлайне.</li></ol><p class="small muted">9:00–21:00, не чаще 1 SMS на лид за 3 дня, рекламные — с согласия.</p><div class="acts">${btn('Шаблоны', '', 'o')}</div>`,
        after: d => bindActs(d, { o: show('leads') }) };
    }
    if (/(стоят|стоит|стоили).*ошибк|ошибк.*(стоят|стоит|теря)|теряем|недополуч/.test(t)) {
      const e = ERR_COST.map(x => [x.n, x.cnt, Math.round(x.cnt * x.p * 3200)]).sort((a, b) => b[2] - a[2]), tot = e.reduce((a, x) => a + x[2], 0);
      return { steps: ['считаю нарушения регламента за 14 дней', 'вероятность продажи × средний чек'], html: `<p>Ошибки по регламенту стоят ≈ <b>${fmt(tot)} BYN</b> выручки за 14 дней (оценка). Больше всего — «${esc(e[0][0])}».</p>${tbl(['Ошибка', 'Шт.', 'BYN'], e.map(x => [esc(x[0]), x[1], fmt(x[2])]))}<div class="acts">${btn('Открыть анализ', '', 'o')}</div>`,
        after: d => bindActs(d, { o: show('sales') }) };
    }
    if (/когорт|дозрева/.test(t)) {
      return { steps: ['группирую лиды по неделе заявки', 'считаю долю квалов к 1, 3, 7, 14 дню'], html: `<p>Неделя 01.12–07.12 к 7-му дню дала <b>9,8 %</b> квалов — хуже ноябрьских недель (10,6–12,2 %). Значит, просадка не «потому что лиды свежие», а реальная. Совпадает с изменениями №12 (TikTok) и ростом мусора.</p><div class="acts">${btn('Открыть когорты', '', 'o')}</div>`,
        after: d => bindActs(d, { o: show('sales') }) };
    }
    if (/банк|рассрочк|одобр/.test(t) && !/баланс/.test(t)) {
      const rows = BANKS.map(b => [b.name, b.apps, fmt(b.ok / b.apps * 100) + ' %', esc(b.why)]);
      return { steps: ['читаю анкеты и решения банков'], html: `<p>Хуже всех одобряет <b>Банк Г</b> (41 %). Отказов всего ${BANKS.reduce((a, b) => a + b.apps - b.ok, 0)} — при отказе сразу отправляйте анкету во второй банк.</p>${tbl(['Банк', 'Анкет', 'Одобрено', 'Отказ чаще всего'], rows)}` };
    }
    if (/окупа|romi|дрр/.test(t)) {
      return { steps: ['считаю выручку × маржу 18 % против расхода'], html: `<p>Лучше всех окупается <b>Google · GG-BEGiMOT</b>, хуже — TikTok (много мусора). Подробно — таблица «Окупаемость кабинетов и темп бюджета».</p><div class="acts">${btn('Открыть', '', 'o')}</div>`, after: d => bindActs(d, { o: show('sales') }) };
    }
    if (/итог|недел.*(сработ|главн)/.test(t)) {
      const W = WEEKS[0];
      return { steps: ['собираю неделю ' + W.w], html: `<p><b>Неделя ${W.w}</b> — черновик.</p><p><b>Сработало:</b> ${W.up.map(esc).join('; ')}.</p><p><b>Не сработало:</b> ${W.down.map(esc).join('; ')}.</p><p><b>Задачи:</b></p><ol style="margin:0 0 0 18px;padding:0">${W.tasks.map(x => `<li>${esc(x)}</li>`).join('')}</ol><div class="acts">${btn('Открыть итоги', '', 'o')}</div>`,
        after: d => bindActs(d, { o: show('weekly') }) };
    }
    if (/расписани|что ты делаешь|задани|жд[её]т .*да|пока меня не было|перезапуск/.test(t)) {
      if (/не было|перезапуск/.test(t)) return { steps: ['читаю журнал работы'], html: `<p>С 06:40 до 08:58 я не работал (перезапуск). После старта: догрузил 6 лидов и 11 звонков, проверил метки и цели — в порядке, закрыл вердикт №11. Новая тревога: 4 лида ждут дольше 15 мин.</p><div class="acts">${btn('Открыть «Агент»', '', 'o')}</div>`, after: d => bindActs(d, { o: show('agent') }) };
      if (/да/.test(t) && /жд/.test(t)) return { steps: ['читаю очередь'], html: `<p>Ждут вашего «Да»:</p>${tbl(['Что', 'Подробно'], AGENT_QUEUE.map(q => [esc(q.what), `<span style="white-space:normal">${esc(q.detail)}</span>`]))}<div class="acts">${btn('Открыть «Агент»', '', 'o')}</div>`, after: d => bindActs(d, { o: show('agent') }) };
      return { steps: ['читаю расписание'], html: `${tbl(['Задание', 'Когда'], AGENT_JOBS.map(j => [esc(j.n), esc(j.when)]))}<div class="acts">${btn('Открыть «Агент»', '', 'o')}</div>`, after: d => bindActs(d, { o: show('agent') }) };
    }
    // 0. Изменения: журнал, вердикты, запись
    const chN = t.match(/(?:№|номер|изменени[ея]\s*)\s*(\d{1,3})/);
    if (chN || /изменени|сработал|смешан|журнал|сверк|правк[аи] (дал|сработ)/.test(t)) {
      const all = chAll();
      if (/записат|добав|внест/.test(t)) {
        return { steps: ['открываю форму записи'], html: `<p>Открыл форму в разделе «Изменения». Нужно: слой, где, было → стало, чего ждём. Цифры «до» агент подставит сам, «после» — через 7 дней.</p><p class="small muted">Запись потом не правится — только «Поправка к №N».</p>`,
          after: () => { state.chFilter = 'all'; window.App.go('changes'); setTimeout(() => { const b = document.getElementById('chAdd'); b && b.click(); }, 60); } };
      }
      if (chN) {
        const c = all.find(x => x.id === +chN[1]);
        if (!c) return { steps: ['ищу в журнале'], html: `<p>Записи №${esc(chN[1])} в журнале нет. Последняя — №${all[0].id}.</p>` };
        const V = chVerdict(c), mx = chMixed(c, all);
        const rows = [['cpl', 'Цена лида'], ['clean', 'Чистые'], ['cpq', 'Цена квала'], ['ctr', 'CTR'], ['bounce', 'Отказы']].map(([k, n]) => [k, n, mDelta(c, k)]).filter(x => x[2]).map(([k, n, d]) => [n, fmt(d.b, 1), fmt(d.a, 1), `<span class="${d.cls}">${d.txt}</span>`]);
        return { steps: ['читаю запись в журнале', 'считаю 7 дней до и 7 после по общему набору'], sql: `SELECT metric, before, after FROM change_metric WHERE change_id = ${c.id};`,
          html: `<p><b>№${c.id}</b> · ${esc(c.where)}<br><span class="small muted">${esc(c.was)} → ${esc(c.now)}</span></p><p>${verdPill(V.v)} ${esc(chConclusion(c, V))}</p>${rows.length ? tbl(['', 'До', 'После', 'Изм.'], rows) : ''}${mx.length ? `<p class="small">Внимание: смешано с №${mx.join(', №')}.</p>` : ''}<div class="acts">${btn('Открыть карточку', '', 'o')}</div>`,
          after: d => bindActs(d, { o: () => { state.chOpen = c.id; state.chFilter = 'all'; state.chLayer = 'all'; window.App.go('changes'); window.App.render(); } }) };
      }
      if (/смешан/.test(t)) {
        const m = all.map(c => [c, chMixed(c, all)]).filter(x => x[1].length);
        return { steps: ['ищу изменения, которые попали в одно окно'], html: `<p>Результат смешан у ${m.length} записей — там в те же 7 дней было другое изменение:</p>${tbl(['№', 'Где', 'С чем'], m.map(([c, x]) => ['№' + c.id, esc(c.where.split(' · ').slice(0, 2).join(' · ')), '№' + x.join(', №')]))}<p class="small muted">Совет: одна правка на кампанию за раз — иначе непонятно, что сработало.</p>` };
      }
      const ripe = all.filter(c => chVerdict(c).v !== 'early');
      const rows = ripe.map(c => { const V = chVerdict(c); return ['№' + c.id, esc(c.layer), esc(c.where.split(' · ').slice(0, 2).join(' · ')), verdPill(V.v)]; });
      const g = ripe.filter(c => chVerdict(c).v === 'better').length, b = ripe.filter(c => chVerdict(c).v === 'worse').length;
      return { steps: ['читаю журнал изменений', 'беру только записи, где набралось 7 дней и 30 заявок'], sql: "SELECT c.id, c.layer, c.where_, v.verdict FROM change c JOIN verdict v ON v.change_id = c.id\nWHERE v.verdict <> 'early' ORDER BY c.d DESC;",
        html: `<p>Из ${ripe.length} созревших изменений сработали <b>${g}</b>, ухудшили <b>${b}</b>. Ещё ${all.length - ripe.length} — рано судить.</p>${tbl(['№', 'Слой', 'Где', 'Вердикт'], rows)}<div class="acts">${btn('Открыть «Изменения»', '', 'o')}</div>`,
        after: d => bindActs(d, { o: show('changes', { chFilter: 'all' }) }) };
    }
    // 1. План: «план на декабрь: Менеджер 1 — 15 продаж»
    let m = t.match(/план.*?менеджер[а-я]*\s*(\d)\D+?(\d+)\s*(продаж|квал|выручк)/);
    if (m) {
      const id = 'm' + m[1], k = m[3].startsWith('продаж') ? 'sold' : m[3].startsWith('квал') ? 'qual' : 'revenue', v = +m[2];
      const pl = getPlan(); if (!pl.mgr[id]) return help();
      const was = pl.mgr[id][k], n = { sold: 'продажи', qual: 'квалы', revenue: 'выручка' }[k];
      return { steps: ['читаю план декабря', 'готовлю правку'], html: `<p>Меняю план <b>Менеджер ${m[1]}</b> на декабрь:</p><div class="proposal"><div class="row"><span>${n}</span><span class="was">${fmt(was)}</span><b>${fmt(v)}</b></div></div><div class="acts">${btn('Да, записать', 'good', 'yes')}${btn('Нет', '', 'no')}</div>`,
        after: d => bindActs(d, { yes: b => { pl.mgr[id][k] = v; setPlan(pl); b.parentElement.innerHTML = '<span class="ok">✓ Записано. План/факт пересчитан.</span>'; window.App.render(); }, no: b => { b.parentElement.innerHTML = '<span class="muted">Отменено, ничего не менял.</span>'; } }) };
    }

    // 2. Правки в кабинетах — только предложение «было → стало»
    if (/бюджет|подним|увелич|сниз|урез|пауз|выключ|отключ|останов/.test(t)) {
      return { steps: ['считаю цену квала по кампаниям за 14 дней', 'проверяю правило «бюджет ≤ +30 % за шаг»', 'готовлю список «было → стало»'],
        sql: "SELECT campaign, SUM(cost_byn), SUM(qual) FROM v_campaign_day\nWHERE date >= date('2026-12-11','-14 day') GROUP BY campaign ORDER BY SUM(cost_byn)/SUM(qual);",
        html: `<p>Предлагаю 3 правки. Ничего не применяю без «Да». Бюджет — не больше +30 % за шаг, стратегию не трогаю.</p>
          <div class="proposal">
            <div class="row"><span>Яндекс · begimot-2025 · РСЯ ПК — бюджет/день<br><span class="small muted">цена квала 61 BYN — лучшая</span></span><span class="was">40</span><b>52 BYN</b></div>
            <div class="row"><span>Google · GG-BEGiMOT · PMax ПК — бюджет/день<br><span class="small muted">цена квала 74 BYN</span></span><span class="was">38</span><b>45 BYN</b></div>
            <div class="row"><span>TikTok · Трициклы · Видео — статус<br><span class="small muted">58 % мусора, 0 квалов за 14 дней</span></span><span class="was">вкл.</span><b>пауза</b></div>
          </div><div class="acts">${btn('Да, применить все', 'good', 'yes')}${btn('Только первую', '', 'one')}${btn('Нет', '', 'no')}</div>`,
        after: d => bindActs(d, {
          yes: b => { b.parentElement.innerHTML = '<span class="ok">✓ В очереди: проверка (--validate) → запись → перечитать «было → стало». В макете ничего не отправляется.</span>'; },
          one: b => { b.parentElement.innerHTML = '<span class="ok">✓ В очереди только первая правка. В макете ничего не отправляется.</span>'; },
          no: b => { b.parentElement.innerHTML = '<span class="muted">Отменено.</span>'; } }) };
    }

    // 3. Советы конкретному менеджеру
    m = t.match(MGR_RE);
    if (m && /совет|что улучш|как помочь|разбор/.test(t)) {
      const mg = MGRS.find(x => x.id === 'm' + m[1]); if (!mg) return help();
      const team = k => MGRS.reduce((s, x) => s + x.script[k], 0) / MGRS.length;
      const weak = SCRIPT_STEPS.map(([k, n]) => [n, mg.script[k], mg.script[k] - team(k)]).sort((a, b) => a[2] - b[2]).slice(0, 2);
      return { steps: ['читаю разборы его звонков за период', 'сравниваю с командой и скриптом'], sql: `SELECT mgr_mistake, COUNT(*) FROM leads WHERE manager='${mg.name}' AND card=1 GROUP BY 1 ORDER BY 2 DESC LIMIT 3;`,
        html: `<p><b>${mg.name}: 3 совета на неделю</b></p><ol style="margin:0 0 6px 18px;padding:0">
          <li>${esc(weak[0][0])}: ${weak[0][1]} % (команда ${fmt(weak[0][1] - weak[0][2])} %). Пример фразы из лучшего звонка: <i>«Выйдет 89 BYN в месяц, первый взнос 0»</i>.</li>
          <li>${esc(weak[1][0])}: ${weak[1][1]} %. Перед завершением звонка — «когда вам удобно, чтобы я перезвонил?» + задача в Битриксе.</li>
          <li>Частая ошибка: «${esc(mg.mistakes[0][0])}» — ${mg.mistakes[0][1]} звонков. Разобрать с РОПом 2 записи.</li></ol>
          <div class="acts">${btn('Открыть карточку', '', 'open')}</div>`,
        after: d => bindActs(d, { open: show('managers', { selMgr: mg.id }) }) };
    }

    // 4. Менеджеры, скрипт, косяки
    if (!/план|прогноз/.test(t) && /менеджер|скрипт|косяк|ошибк|разговор|кто (лучше|хуже)|рейтинг|звонит/.test(t)) {
      const R = REG(), rows = managerRows(I).sort((a, b) => a.script - b.script);
      const w = rows[0];
      return { steps: ['читаю leads, calls за период', 'считаю скорость, дозвон и выполнение скрипта'], sql: "SELECT manager, COUNT(*) leads, AVG(reached) reach, median(first_call_min),\n  AVG(mgr_named_payment+mgr_asked_need+…)/8 script FROM leads GROUP BY manager;",
        html: `<p>Хуже всех по скрипту — <b>${w.name}</b>: ${fmt(w.script)} % при цели ${R.script} %. У него же самый медленный первый звонок (${w.first} мин) и ${w.nbt1} % «не берёт трубку» после одной попытки.</p>
          ${tbl(['Менеджер', 'Скрипт', 'Первый звонок', 'Дозвон', 'Квалы'], rows.map(r => [r.name, `<span class="${r.script >= R.script ? 'ok' : r.script < R.script - 20 ? 'bad' : 'mid'}">${fmt(r.script)} %</span>`, r.first + ' мин', fmt(r.reach) + ' %', fmt(r.qual)]))}
          <p>Главная ошибка команды — не ставят дату следующего шага (в среднем ${fmt(MGRS.reduce((s, x) => s + x.script.date, 0) / 3)} %).</p>
          <div class="acts">${btn('Открыть «Разговоры»', '', 'talks')}${btn('Карточка ' + w.name, '', 'card')}${btn('Советы ' + w.name, '', 'adv')}</div>`,
        after: d => bindActs(d, { talks: show('talks'), card: show('managers', { selMgr: w.id }), adv: () => ask('Советы ' + w.name) }) };
    }

    // 5. Баланс Яндекса
    if (/баланс/.test(t) && /яндекс|директ/.test(t)) {
      return { steps: ['проверяю доступы к Директу'], html: `<p>Баланс Директа по API не виден: оба кабинета — субклиенты агентства (ошибка 515). Варианты:</p>
        <ol style="margin:0 0 0 18px;padding:0"><li><b>API агентства</b> — попросить у агентства доступ, тогда баланс приходит сам. Самый надёжный.</li><li><b>Агент смотрит кабинет в браузере</b> раз в день (там уже выполнен вход) и записывает остаток.</li><li><b>Считать самим</b>: последнее пополнение − расход по API. Неточно, если агентство переносит деньги.</li></ol>` };
    }

    // 6. Показать площадку/период
    const srcHit = SRC_WORDS.find(([re]) => re.test(t));
    const dm = t.match(/(\d+)\s*(дн|день|дня)/), per = dm ? (['7', '14', '30'].includes(dm[1]) ? dm[1] : (+dm[1] <= 7 ? '7' : +dm[1] <= 14 ? '14' : '30')) : /вчера/.test(t) ? 'y' : /ноябр/.test(t) ? 'nov' : /декабр/.test(t) ? 'dec' : null;
    if ((srcHit || per) && /покаж|открой|выведи|отфильтр|за /.test(t) || (srcHit && !/кабинет|цена|дорог/.test(t))) {
      const patch = {}; if (per) patch.period = per; if (srcHit) patch.src = [srcHit[1]];
      Object.assign(state, patch); window.App.go('home'); window.App.render();
      const I2 = rangeIdx(); const s = k => sum(k, I2);
      const nm = srcHit ? SOURCES.find(x => x.k === srcHit[1]).name : 'все площадки';
      return { steps: ['ставлю фильтры дашборда'], html: `<p>Показываю: <b>${esc(nm)}</b>${per ? ', ' + esc(document.querySelector('#fPer option:checked').textContent.toLowerCase()) : ''}.</p>
        ${tbl(['Расход', 'Лиды', 'Цена лида', 'Квалы', 'Продажи'], [[fmt(s('cost')) + ' BYN', fmt(s('crm')), fmt(div(s('cost'), s('crm')), 1), fmt(s('qual')), fmt(s('sold'), 1)]])}
        ${srcHit && srcHit[1] === 'tiktok' ? '<p class="small muted">Расход TikTok в базе неполный, пока нет токена API.</p>' : ''}<div class="acts">${btn('Сбросить фильтры', '', 'reset')}</div>`,
        after: d => bindActs(d, { reset: show('home', { src: SOURCES.map(x => x.k), period: '14', cab: 'all', mgr: 'all' }) }) };
    }

    // 7. Кабинеты
    if (/кабинет|цена|дорог|дешев|окупа|расход|квал/.test(t)) {
      const st = CABS.filter(c => c.src !== 'none').map(c => ({ c, s: cabStats(c, I) })).map(x => ({ ...x, cpq: div(x.s.cost, x.s.qual), cpl: div(x.s.cost, x.s.crm) })).sort((a, b) => (b.cpq || 0) - (a.cpq || 0));
      const priced = st.filter(x => x.cpq != null), worst = priced[0] || st[0], best = priced[priced.length - 1] || st[st.length - 1];
      return { steps: ['читаю ad_daily и лиды по кабинетам', 'считаю цену лида, квала, продажи'], sql: 'SELECT acc, SUM(cost_byn), SUM(leads), SUM(qual) FROM v_campaign_day GROUP BY acc;',
        html: `<p>Дороже всего квал в <b>${esc(SOURCES.find(x => x.k === worst.c.src).name)} · ${esc(worst.c.name)}</b> — ${fmt(worst.cpq)} BYN. Дешевле всего — <b>${esc(SOURCES.find(x => x.k === best.c.src).name)} · ${esc(best.c.name)}</b>, ${fmt(best.cpq)} BYN.</p>
          <div style="height:170px;position:relative;background:#fff;border-radius:8px;padding:4px"><canvas></canvas></div>
          <p class="small muted">Цена квала, BYN, за выбранный период. Курс USD 3,1 — допущение.</p><div class="acts">${btn('Открыть «Кабинеты»', '', 'cab')}${btn('Предложи правки бюджета', '', 'prop')}</div>`,
        after: d => { bindActs(d, { cab: show('cabinets'), prop: () => ask('Подними бюджет лучшей кампании') });
          agentCharts.push(new Chart(d.querySelector('canvas'), { type: 'bar', data: { labels: st.map(x => x.c.name), datasets: [{ data: st.map(x => Math.round(x.cpq || 0)), backgroundColor: st.map(x => SOURCES.find(s => s.k === x.c.src).color), borderRadius: 3, maxBarThickness: 14 }] },
            options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + fmt(c.parsed.x) + ' BYN за квал' } } }, scales: { x: { grid: { color: 'rgba(0,0,0,.06)' } }, y: { grid: { display: false } } } } })); } };
    }

    // 8. План
    if (/план|прогноз|успева|успеем|отста/.test(t)) {
      const p = getPlan(), sm = planSummary();
      const rows = MGRS.map(mg => { const f = planFact('mgr', mg.id), fc = f.sold / DEC.length * DEC_DAYS, pl = p.mgr[mg.id].sold; return [mg.name, fmt(pl), fmt(f.sold, 1), `<span class="${fc >= pl ? 'ok' : 'bad'}">${fmt(fc)}</span>`]; });
      return { steps: ['читаю план декабря', `факт за ${DEC.length} дней`, 'прогноз по темпу'],
        html: `<p>По продажам: факт ${fmt(sm.pct)} % плана за ${DEC.length} из ${DEC_DAYS} дней, прогноз на 31.12 — <b>${fmt(sm.fc)}</b> из ${fmt(sm.plan)}. ${sm.fc >= sm.plan ? 'Успеваем.' : 'Не успеваем: нужно +' + fmt(sm.plan - sm.fc) + ' продаж.'}</p>${tbl(['Менеджер', 'План', 'Факт', 'Прогноз'], rows)}<div class="acts">${btn('Открыть «План / факт»', '', 'plan')}</div>`,
        after: d => bindActs(d, { plan: show('plan') }) };
    }

    // 9. Почему просели / что делать
    if (/почему|упал|просел|снизил|хуже|что делать|сегодня/.test(t)) {
      if (!P) return { steps: [], html: '<p>Для сравнения нужен прошлый период — выберите 7 или 14 дней.</p>' };
      const pairs = [['visits', 'qs'], ['qs', 'contacts'], ['contacts', 'siteLeads'], ['crm', 'clean'], ['clean', 'reached'], ['reached', 'qual'], ['qual', 'won'], ['won', 'sold']];
      const ch = pairs.map(([p0, k]) => { const a = div(sum(k, I), sum(p0, I)), b = div(sum(k, P), sum(p0, P)); return { k, p0, a, b, d: a != null && b ? (a / b - 1) * 100 : null }; }).filter(x => x.d != null).sort((x, y) => x.d - y.d);
      const w = ch[0];
      return { steps: ['сравниваю переходы воронки: этот период против прошлого', 'доли, а не штуки, на лидах одного возраста'], sql: 'SELECT stage, SUM(n) FROM funnel_daily WHERE date BETWEEN … GROUP BY stage; -- текущий и прошлый период',
        html: `<p>Сильнее всего просел переход <b>«${NAME[w.p0]}» → «${NAME[w.k]}»</b>: ${fmt(w.a * 100, 1)} % против ${fmt(w.b * 100, 1)} % (${fmt(w.d)} %).</p>
          ${tbl(['Переход', 'Сейчас', 'Было', 'Δ'], ch.slice(0, 4).map(x => [`${NAME[x.p0]} → ${NAME[x.k]}`, fmt(x.a * 100, 1) + ' %', fmt(x.b * 100, 1) + ' %', `<span class="${x.d < 0 ? 'bad' : 'ok'}">${x.d > 0 ? '+' : ''}${fmt(x.d, 1)} %</span>`]))}
          <p><b>Что делать сегодня:</b></p><ol style="margin:0 0 0 18px;padding:0">${ADVICE.map(a => `<li>${esc(a)}</li>`).join('')}</ol>
          <div class="acts">${btn('Показать этот переход', '', 'show')}</div>`,
        after: d => bindActs(d, { show: show('home', { cur: w.k, mode: 'p' }) }) };
    }

    // 10а. Задачи
    if (/задач|просроч/.test(t)) {
      const rows = MGRS.map(mg => [mg.name, TASKS[mg.id].open, TASKS[mg.id].overdue, TASKS[mg.id].onTime + ' %', TASKS[mg.id].reworkNoTask]).sort((a, b) => b[2] - a[2]);
      return { steps: ['читаю задачи Битрикса (нужны права task)'], html: `<p>Больше всего просроченных задач у <b>${rows[0][0]}</b> — ${rows[0][2]}. «Доработать» без задачи — ${rows[0][4]} лидов.</p>${tbl(['Менеджер', 'Открыто', 'Просрочено', 'Вовремя', '«Доработать» без задачи'], rows)}<p class="small muted">Пример: права вебхука task ещё не выданы.</p><div class="acts">${btn('Открыть', '', 'o')}</div>`,
        after: d => bindActs(d, { o: show('messengers') }) };
    }
    // 10б. Подключение агента и источников
    if (/hermes|codex|подключ|адаптер|не подключено/.test(t)) {
      const need = DATA_SOURCES.filter(x => x[2] !== 'ok');
      return { steps: ['читаю настройки'], html: `<p>Агент подключается одной командой: дашборд передаёт вопрос в <code>{prompt}</code>, агент читает базу только на чтение и возвращает JSON (текст, таблица, график, фильтры, правки). Выбор — Настройки → Агент.</p>
        <p><b>Ещё не подключено:</b></p><ul style="margin:0 0 0 18px;padding:0">${need.map(x => `<li><b>${esc(x[0])}</b> — ${esc(x[1])}</li>`).join('')}</ul><div class="acts">${btn('Открыть настройки', '', 'o')}</div>`,
        after: d => bindActs(d, { o: show('settings') }) };
    }
    // 10. Мессенджеры
    if (/мессендж|чат|viber|вайбер|telegram|телеграм|whatsapp|ватсап|instagram|директ инст/.test(t)) {
      const worst = [...MESSENGERS].sort((a, b) => b.first - a.first)[0];
      return { steps: ['читаю открытые линии (нужны права imopenlines)'], html: `<p>Медленнее всего отвечаем в <b>${worst.name}</b>: первый ответ ${worst.first} мин. Больше всего без ответа — Viber (31 чат).</p>${tbl(['Канал', 'Чатов', 'Первый ответ', 'Без ответа'], MESSENGERS.map(x => [x.name, x.chats, x.first + ' мин', x.noReply]))}<p class="small muted">Пример: права вебхука imopenlines ещё не выданы.</p><div class="acts">${btn('Открыть', '', 'o')}</div>`,
        after: d => bindActs(d, { o: show('messengers') }) };
    }
    return help();
  }

  function help() {
    return { steps: [], html: `<p>Я отвечаю по статистике и готовлю правки. Примеры:</p><ul style="margin:0 0 0 18px;padding:0">
      <li>кто из менеджеров хуже по скрипту?</li><li>советы Менеджер 2</li><li>покажи Google за 30 дней</li><li>какой кабинет самый дорогой по квалу?</li><li>почему просели продажи?</li><li>план на декабрь: Менеджер 1 — 15 продаж</li><li>подними бюджет лучшей кампании</li></ul>
      <p class="small muted">В макете ответы считаются по демо-данным; в рабочей версии вопрос уходит выбранному агенту.</p>` };
  }

  document.getElementById('agentForm').onsubmit = e => { e.preventDefault(); const ta = document.getElementById('agentText'); ask(ta.value); ta.value = ''; };
  document.getElementById('agentText').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); document.getElementById('agentForm').requestSubmit(); } });
  document.getElementById('agentEngine').selectedIndex = Math.max(0, ['claude', 'hermes', 'codex', 'custom'].indexOf(localStorage.getItem('bgm.engine') ? JSON.parse(localStorage.getItem('bgm.engine')) : 'claude'));
  document.getElementById('agentEngine').onchange = e => localStorage.setItem('bgm.engine', JSON.stringify(['claude', 'hermes', 'codex', 'custom'][e.target.selectedIndex]));

  document.getElementById('agentNew').onclick = () => { started = false; sync(); document.getElementById('agentText').focus(); };
  sync();
  window.Agent = { ask, sync, answer, addBot, tbl, btn, bindActs, show };
})();
