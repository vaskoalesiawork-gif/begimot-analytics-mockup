// Демо-данные. ВСЕ ЦИФРЫ ВЫДУМАНЫ: форма повторяет то, что отдаст бэкенд по ТЗ (front-pack, 06-FRONT-SPEC.md).
'use strict';
const RNG = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261211);
const rr = (a, b) => a + RNG() * (b - a);

const TODAY = '2026-12-11';
const DAYS = [];
for (let i = 0; i < 40; i++) DAYS.push(new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10)); // 01.11–10.12

// Цвет закреплён за площадкой (не за местом в списке). Палитра dataviz: слоты 1–4 + серый для «без меток».
const SOURCES = [
  { k: 'google', name: 'Google', color: '#257de0', logo: 'googleads', brand: '#4285F4' },
  { k: 'yandex', name: 'Яндекс Директ', color: '#f47230', mono: 'Я', brand: '#FC3F1D' },
  { k: 'tiktok', name: 'TikTok', color: '#00b894', logo: 'tiktok', brand: '#000000' },
  { k: 'meta', name: 'Facebook', color: '#f2a600', logo: 'facebook', brand: '#0866FF' },
  { k: 'none', name: 'Без меток', color: '#a3a3a3', mono: '?', brand: '#8a8a8a' },
];
const SRC = Object.fromEntries(SOURCES.map(s => [s.k, s]));

// Кабинеты. p: цена клика BYN, визит/клик, квиз/визит, телефон/квиз, заявка/телефон, чистые, дозвон, квал, доставка, доставлено, средний чек
const CABS = [
  { id: 'g1', src: 'google', name: 'GG-BEGiMOT', site: 'epictechno', cur: 'USD', day: 105, p: [0.42, 0.92, 0.2, 0.74, 0.17, 0.80, 0.80, 0.11, 0.6, 0.55, 3600], api: 'ok', bal: 2,
    camps: [['PMax · ПК и ноутбуки', .38], ['PMax · Мотоблоки', .27], ['PMax · Грузовой трицикл', .21], ['Поиск · Телефоны', .14]] },
  { id: 'g2', src: 'google', name: 'begimotti.by', site: 'begimotti', cur: 'USD', day: 78, p: [0.38, 0.9, 0.22, 0.75, 0.16, 0.82, 0.8, 0.1, 0.6, 0.55, 3200], api: 'ok', bal: 3,
    camps: [['PMax · Мотоблоки', .46], ['PMax · Трициклы', .34], ['PMax · Электромото', .20]] },
  { id: 'g3', src: 'google', name: '«Пётр» YouTube', site: 'epictechno', cur: 'USD', day: 28, p: [0.21, 0.85, 0.12, 0.7, 0.14, 0.7, 0.75, 0.07, 0.55, 0.5, 2900], api: 'ok', bal: 9,
    camps: [['DG · Мото', .55], ['YouTube · ПК', .45]] },
  { id: 'y1', src: 'yandex', name: 'begimot-2025', site: 'epictechno', cur: 'BYN', day: 64, p: [0.31, 1.12, 0.15, 0.72, 0.15, 0.87, 0.85, 0.12, 0.55, 0.5, 3300], api: 'ok', bal: null,
    camps: [['РСЯ · ПК', .41], ['РСЯ · Ноутбуки', .33], ['Поиск · Мотоблоки', .26]] },
  { id: 'y2', src: 'yandex', name: 'porg', site: 'begimotti', cur: 'BYN', day: 47, p: [0.28, 1.1, 0.14, 0.7, 0.15, 0.87, 0.84, 0.11, 0.55, 0.5, 3000], api: 'ok', bal: null,
    camps: [['РСЯ · Мотоблоки', .52], ['РСЯ · Трициклы', .48]] },
  { id: 't1', src: 'tiktok', name: 'BEGiMOT.TT', site: 'begimotti', cur: 'USD', day: 34, p: [0.19, 1.05, 0.09, 0.8, 0.35, 0.42, 0.72, 0.07, 0.6, 0.6, 2700], api: 'token', bal: 5,
    camps: [['Мотоблоки · Instant', .6], ['Трициклы · Видео', .4]] },
  { id: 'm1', src: 'meta', name: 'WG-S-P6', site: 'begimotti', cur: 'USD', day: 43, p: [0.33, 1.0, 0.18, 0.9, 0.3, 0.97, 0.62, 0.08, 0.5, 0.5, 3100], api: 'token', bal: 6,
    camps: [['Мотоблоки · Лиды', .7], ['Трициклы · Лиды', .3]] },
  { id: 'n0', src: 'none', name: 'Без меток', site: 'both', cur: 'BYN', day: 0, p: [0, 0, 0, 0, 0, 0.45, 0.8, 0.05, 0.5, 0.5, 3000], api: '—', bal: null, camps: [] },
];
const CAB = Object.fromEntries(CABS.map(c => [c.id, c]));

const MGRS = [
  { id: 'm1', name: 'Менеджер 1', share: .44, reach: 1.06, qual: 1.15, first: 38, p90: 410, le15: 34, night15: 12, att: 1.8, nbt1: 41,
    script: { need: 81, model: 76, payment: 64, install: 77, objection: 58, next: 58, date: 39, messenger: 22 },
    mistakes: [['Не назначил дату перезвона', 23, '«Ну я вам наберу как-нибудь на неделе»'], ['Не назвал платёж в месяц', 14, 'Клиент: «А в месяц-то сколько выйдет?» — «Это банк посчитает»'], ['Не предложил мессенджер', 11, '«Пришлите фото в вайбер?» — «Мы не отправляем»']] },
  { id: 'm2', name: 'Менеджер 2', share: .38, reach: .95, qual: .92, first: 52, p90: 520, le15: 27, night15: 9, att: 2.0, nbt1: 36,
    script: { need: 74, model: 79, payment: 70, install: 72, objection: 47, next: 49, date: 31, messenger: 35 },
    mistakes: [['Не выяснил потребность', 19, 'Сразу: «Какую модель берёте?» — клиент ещё не выбрал'], ['Сдался на «дорого»', 16, '«Дорого? Ну, смотрите сами»'], ['Не договорился о следующем шаге', 12, '«Хорошо, думайте»']] },
  { id: 'm3', name: 'Менеджер 3', share: .18, reach: .88, qual: .78, first: 71, p90: 640, le15: 19, night15: 6, att: 1.4, nbt1: 48,
    script: { need: 68, model: 71, payment: 52, install: 66, objection: 41, next: 44, date: 27, messenger: 18 },
    mistakes: [['Одна попытка при «не берёт трубку»', 21, 'Лид закрыт как НБТ после 1 звонка в 12:04'], ['Не назвал платёж в месяц', 17, '«По платежу менеджер банка скажет»'], ['Статус CRM не совпадает с разговором', 9, 'В разговоре «оформляем анкету», в CRM — «Отказ»']] },
];
const MGR = Object.fromEntries(MGRS.map(m => [m.id, m]));

const SCRIPT_STEPS = [
  ['need', 'Выяснил потребность'], ['model', 'Предложил модель'], ['payment', 'Назвал платёж в месяц'], ['install', 'Предложил рассрочку'],
  ['objection', 'Отработал возражение'], ['next', 'Договорился о следующем шаге'], ['date', 'Поставил дату следующего шага'], ['messenger', 'Предложил мессенджер'],
];

// TRAFFIC: день × кабинет. LEADS: день × кабинет × менеджер.
const TRAFFIC = [], LEADS = [];
DAYS.forEach((d, di) => {
  const wd = new Date(d + 'T00:00:00Z').getUTCDay();
  const wk = (wd === 0 || wd === 6) ? .78 : 1;
  const trend = 1 + di * 0.004;
  for (const c of CABS) {
    const f = wk * trend * rr(.82, 1.18);
    let crmTotal;
    if (c.src === 'none') {
      crmTotal = rr(4, 9) * wk;
      TRAFFIC.push({ d, cab: c.id, src: c.src, site: c.site, cost: null, impr: null, clicks: null, visits: null, qs: null, contacts: null, siteLeads: null });
    } else {
      const [cpc, vr, qr, cr, lr] = c.p;
      const cost = c.day * f, clicks = cost / cpc, visits = clicks * vr, qs = visits * qr * rr(.9, 1.1), contacts = qs * cr, siteLeads = contacts * lr * rr(.85, 1.15);
      TRAFFIC.push({ d, cab: c.id, src: c.src, site: c.site, cost, impr: clicks * rr(55, 90), clicks, visits, qs, contacts, siteLeads });
      crmTotal = siteLeads * rr(1.0, 1.12);
    }
    const [, , , , , cleanR, reachR, qualR, wonR, soldR, check] = c.p;
    for (const m of MGRS) {
      const crm = crmTotal * m.share;
      const clean = crm * cleanR;
      const reached = clean * Math.min(.97, reachR * m.reach);
      const qual = reached * qualR * m.qual * rr(.6, 1.4);
      const won = qual * wonR * rr(.6, 1.4);
      const sold = won * soldR * rr(.6, 1.4);
      LEADS.push({ d, cab: c.id, src: c.src, site: c.site, mgr: m.id, crm, clean, reached, qual, won, sold, revenue: sold * check * rr(.85, 1.2),
        calls: crm * rr(2.0, 2.6), talkMin: reached * rr(4, 7), good: reached * rr(.18, .3) * m.qual });
    }
  }
});

// Тепловая карта звонков: менеджер → [7 дней недели][24 часа]
const HEAT = {};
for (const m of MGRS) HEAT[m.id] = [...Array(7)].map((_, w) => [...Array(24)].map((_, h) => {
  if (h < 8 || h > 21) return Math.round(rr(0, 1.2) * (h === 22 ? 2 : 0));
  const peak = Math.exp(-Math.pow((h - 12.5) / 3.6, 2)) + .55 * Math.exp(-Math.pow((h - 17.5) / 2, 2));
  return Math.round(peak * (w >= 5 ? 9 : 22) * m.share * 2.4 * rr(.7, 1.3));
}));

const MESSENGERS = [
  { k: 'viber', name: 'Viber', logo: 'viber', brand: '#7360F2', chats: 412, first: 18, noReply: 31, toLead: 22 },
  { k: 'telegram', name: 'Telegram', logo: 'telegram', brand: '#26A5E4', chats: 238, first: 11, noReply: 12, toLead: 27 },
  { k: 'instagram', name: 'Instagram', logo: 'instagram', brand: '#FF0069', chats: 176, first: 46, noReply: 29, toLead: 14 },
  { k: 'whatsapp', name: 'WhatsApp', logo: 'whatsapp', brand: '#25D366', chats: 91, first: 24, noReply: 7, toLead: 19 },
  { k: 'messenger', name: 'Messenger', logo: 'messenger', brand: '#0866FF', chats: 64, first: 63, noReply: 15, toLead: 9 },
];
const MSG_BY_MGR = {
  m1: { chats: 401, first: 14, noReply: 22, toLead: 23 },
  m2: { chats: 386, first: 21, noReply: 35, toLead: 19 },
  m3: { chats: 194, first: 44, noReply: 37, toLead: 12 },
};
const TASKS = {
  m1: { open: 12, overdue: 4, onTime: 71, reworkNoTask: 6, stageNoCall: 3, crmMismatch: 5, promisedNotCalled: 7 },
  m2: { open: 9, overdue: 6, onTime: 58, reworkNoTask: 9, stageNoCall: 5, crmMismatch: 7, promisedNotCalled: 11 },
  m3: { open: 15, overdue: 9, onTime: 44, reworkNoTask: 12, stageNoCall: 8, crmMismatch: 9, promisedNotCalled: 13 },
};
const DEPTS = [{ name: 'Отдел продаж', head: 'РОП', people: ['Менеджер 1', 'Менеджер 2', 'Менеджер 3'] }];

const OBJECTIONS = [
  ['Цена / дорого', 31, 38], ['Высокий платёж', 22, 45], ['Подумает', 17, 29], ['Банк отказал', 11, 61], ['Сезон («весной»)', 8, 22], ['Доверие', 6, 54], ['Доставка', 5, 70],
];
const LOST_HOT = [
  { id: '#91 204', mgr: 'm2', product: 'Мотоблок', why: 'По разговору «хороший», через 2 дня — «Отказ» без звонка', quote: '«Мне бы до весны успеть, давайте анкету»' },
  { id: '#91 377', mgr: 'm3', product: 'ПК', why: 'Обещал перезвонить в пятницу, звонка не было', quote: '«Наберите в пятницу после обеда»' },
  { id: '#91 412', mgr: 'm1', product: 'Трицикл', why: 'Тёплый ушёл в «СПАМ»', quote: '«Платёж 90 нормально, жена согласна»' },
  { id: '#91 455', mgr: 'm3', product: 'Ноутбук', why: 'НБТ после одной попытки, клиент перезвонил сам — не ответили', quote: '—' },
];
const BEST_WORST = {
  best: { mgr: 'm1', id: '#91 318', product: 'Мотоблок', dur: '7:42', note: 'Выяснил задачу (огород 15 соток), подобрал модель, назвал 89 BYN/мес, отработал «дорого» сравнением с арендой, анкета в банк в звонке.', quote: '«Если 89 в месяц — это меньше, чем я плачу за трактор»' },
  worst: { mgr: 'm3', id: '#91 377', product: 'ПК', dur: '1:12', note: 'Не спросил, для чего ПК, не назвал платёж, «перезвоню» без даты. Клиент ушёл к конкуренту.', quote: '«Так а сколько в месяц? — Это банк скажет»' },
};

const CHANGES = [
  { d: '2026-11-19', what: 'Шаги квиза начали собираться' },
  { d: '2026-12-08', what: 'Платёж 17,5 %/60 мес на всех сайтах' },
];

const PRODUCTS = [['ПК', .31], ['Мотоблок', .27], ['Трицикл', .17], ['Ноутбук', .14], ['Телефон', .08], ['Приставка', .03]];
const DEVICES = [['Телефон', .82], ['Компьютер', .16], ['Планшет', .02]];

const DATA_SOURCES = [
  ['Google Ads API', '3 кабинета: расход, клики, конверсии, история изменений', 'ok'],
  ['Яндекс Директ API', '2 кабинета: расход, клики, цели', 'ok'],
  ['Баланс Яндекс Директа', 'Субклиенты агентства — баланс по API не виден (ошибка 515). Варианты: API агентства, агент смотрит кабинет в браузере, «пополнение − расход»', 'no'],
  ['Яндекс Метрика', '4 счётчика: визиты, шаги квиза, заявки', 'ok'],
  ['Битрикс24: crm, telephony, user, disk', 'Лиды, сделки, стадии, звонки, записи', 'ok'],
  ['Битрикс24: task, imopenlines, department', 'Задачи, мессенджеры, отделы — нужны права вебхука', 'need'],
  ['TikTok Marketing API', 'Расход по API — нужен токен (сейчас только вручную)', 'need'],
  ['Meta Marketing API', 'Расход Facebook/Instagram — нужен токен', 'need'],
  ['Расшифровка звонков', 'Deepgram + Whisper через Groq', 'ok'],
  ['Модель разбора звонков', 'Не выбрана — без неё нет косяков и советов по свежим звонкам', 'need'],
];

// Журнал изменений (выдуманный). У КАЖДОЙ записи — один и тот же набор показателей «до» и «после» (7 дней / 7 дней).
// sys: площадка (google/yandex/tiktok/meta) или 'site' / 'team'. by: кто поменял. afterDays/afterLeads — сколько данных набралось после.
const CHANGE_METRICS = [
  { layer: 'Аудитория', rows: [['impr', 'Показы в день', 0], ['freq', 'Частота', 0]] },
  { layer: 'Реклама', rows: [['ctr', 'CTR, %', 1, 'pp'], ['cpc', 'Цена клика, BYN', -1], ['cost', 'Расход в день, BYN', 0]] },
  { layer: 'Креатив', rows: [['crCtr', 'CTR креатива, %', 1, 'pp'], ['crCpl', 'Цена лида креатива, BYN', -1]] },
  { layer: 'Лендинг', rows: [['bounce', 'Отказы, %', -1, 'pp'], ['avgSec', 'Время на сайте, с', 1], ['quiz', 'Визит → квиз, %', 1, 'pp'], ['phoneToLead', 'Телефон → заявка, %', 1, 'pp']] },
  { layer: 'Менеджеры', rows: [['clean', 'Чистые, %', 1, 'pp'], ['reach', 'Дозвон, %', 1, 'pp'], ['good', 'Хороший по разговору, %', 1, 'pp']] },
  { layer: 'Деньги', rows: [['cpl', 'Цена лида, BYN', -1], ['cpq', 'Цена квала, BYN', -1], ['cps', 'Цена продажи, BYN', -1]] },
];
const CHANGE_LAYERS = ['Аудитория', 'Реклама', 'Креатив', 'Лендинг', 'Менеджеры', 'Оффер'];
const CHANGES_LOG = [
  { id: 14, d: '2026-12-08', sys: 'site', by: 'мы', layer: 'Оффер', where: 'Оба сайта · все лендинги и магазин', was: 'Платёж по разным формулам', now: 'Одна формула: 17,5 % / 60 мес', expect: 'Меньше «ждал 45 — назвали 89», выше доля хороших по разговору',
    afterDays: 3, afterLeads: 118,
    b: { impr: null, freq: null, ctr: null, cpc: null, cost: 362, crCtr: null, crCpl: null, bounce: 41.2, avgSec: 74, quiz: 17.8, phoneToLead: 19.6, clean: 73.5, reach: 74.1, good: 21.0, cpl: 10.9, cpq: 141, cps: 702 },
    a: { impr: null, freq: null, ctr: null, cpc: null, cost: 371, crCtr: null, crCpl: null, bounce: 40.5, avgSec: 77, quiz: 18.1, phoneToLead: 20.4, clean: 74.0, reach: 73.6, good: 24.5, cpl: 10.6, cpq: 128, cps: null } },
  { id: 13, d: '2026-12-08', sys: 'meta', by: 'мы', layer: 'Лендинг', cab: 'm1', where: 'Facebook + TikTok · одна страница /<категория>-soc/', was: 'Отдельные -tt и -fb, 2 вопроса', now: 'Одна страница, источник по меткам', expect: 'Не хуже по заявкам, проще поддерживать',
    afterDays: 3, afterLeads: 22,
    b: { impr: 9800, freq: 1.9, ctr: 1.32, cpc: 0.33, cost: 43, crCtr: null, crCpl: null, bounce: 38.0, avgSec: 52, quiz: 18.4, phoneToLead: 29.1, clean: 96.0, reach: 63.0, good: 18.0, cpl: 7.1, cpq: 118, cps: null },
    a: { impr: 10100, freq: 2.0, ctr: 1.29, cpc: 0.34, cost: 44, crCtr: null, crCpl: null, bounce: 36.9, avgSec: 55, quiz: 18.9, phoneToLead: 30.2, clean: 97.0, reach: 61.0, good: 19.0, cpl: 6.9, cpq: null, cps: null } },
  { id: 12, d: '2026-11-28', sys: 'tiktok', by: 'мы', layer: 'Креатив', cab: 't1', where: 'TikTok · BEGiMOT.TT · Трициклы · Видео', was: 'Ролик «Обзор трицикла» 15 с', now: 'Ролик «Трицикл в деле» 9 с, динамичный монтаж', expect: 'CTR выше, цена лида ниже',
    afterDays: 13, afterLeads: 164,
    b: { impr: 31000, freq: 1.6, ctr: 0.92, cpc: 0.21, cost: 34, crCtr: 0.88, crCpl: 3.9, bounce: 58.0, avgSec: 31, quiz: 9.1, phoneToLead: 34.0, clean: 49.0, reach: 72.0, good: 11.0, cpl: 3.8, cpq: 210, cps: null },
    a: { impr: 36500, freq: 1.7, ctr: 1.29, cpc: 0.16, cost: 35, crCtr: 1.31, crCpl: 3.1, bounce: 61.0, avgSec: 27, quiz: 8.7, phoneToLead: 36.0, clean: 34.0, reach: 70.0, good: 8.0, cpl: 3.0, cpq: 268, cps: null } },
  { id: 11, d: '2026-11-26', sys: 'yandex', by: 'агент, по «Да»', layer: 'Реклама', cab: 'y1', where: 'Яндекс Директ · begimot-2025 · РСЯ ПК', was: 'Бюджет 30 BYN/день', now: 'Бюджет 40 BYN/день (+33 %)', expect: 'Больше квалов при той же цене',
    afterDays: 15, afterLeads: 212,
    b: { impr: 52000, freq: 2.2, ctr: 0.61, cpc: 0.29, cost: 30, crCtr: null, crCpl: null, bounce: 33.0, avgSec: 88, quiz: 15.2, phoneToLead: 15.4, clean: 88.0, reach: 85.0, good: 24.0, cpl: 7.9, cpq: 66, cps: 410 },
    a: { impr: 69000, freq: 2.4, ctr: 0.58, cpc: 0.31, cost: 40, crCtr: null, crCpl: null, bounce: 34.0, avgSec: 86, quiz: 15.0, phoneToLead: 15.1, clean: 87.0, reach: 85.0, good: 23.0, cpl: 8.4, cpq: 69, cps: 430 } },
  { id: 10, d: '2026-11-24', sys: 'google', by: 'агент, по «Да»', layer: 'Аудитория', cab: 'g1', where: 'Google · GG-BEGiMOT · PMax ПК и ноутбуки', was: 'Сигналы: только ремаркетинг', now: '+ сигналы «геймеры», «покупка ПК в рассрочку»', expect: 'Цена квала ниже',
    afterDays: 17, afterLeads: 301,
    b: { impr: 44000, freq: 2.8, ctr: 0.84, cpc: 0.44, cost: 40, crCtr: null, crCpl: null, bounce: 37.0, avgSec: 92, quiz: 19.5, phoneToLead: 16.0, clean: 79.0, reach: 79.0, good: 22.0, cpl: 9.6, cpq: 92, cps: 520 },
    a: { impr: 51000, freq: 2.5, ctr: 0.97, cpc: 0.41, cost: 40, crCtr: null, crCpl: null, bounce: 35.0, avgSec: 97, quiz: 20.6, phoneToLead: 16.8, clean: 84.0, reach: 80.0, good: 27.0, cpl: 8.7, cpq: 74, cps: 455 } },
  { id: 9, d: '2026-11-21', sys: 'team', by: 'РОП', layer: 'Менеджеры', where: 'Отдел продаж · скрипт', was: 'Платёж называют в конце', now: 'Платёж в месяц — в первую минуту разговора', expect: 'Больше хороших по разговору, меньше «подумаю»',
    afterDays: 20, afterLeads: 590,
    b: { impr: null, freq: null, ctr: null, cpc: null, cost: null, crCtr: null, crCpl: null, bounce: null, avgSec: null, quiz: null, phoneToLead: null, clean: 72.0, reach: 74.0, good: 19.0, cpl: 10.8, cpq: 156, cps: 760 },
    a: { impr: null, freq: null, ctr: null, cpc: null, cost: null, crCtr: null, crCpl: null, bounce: null, avgSec: null, quiz: null, phoneToLead: null, clean: 73.0, reach: 75.0, good: 25.0, cpl: 10.7, cpq: 133, cps: 690 } },
  { id: 8, d: '2026-11-19', sys: 'site', by: 'мы', layer: 'Лендинг', where: 'begimotti.by · /motoblok · квиз', was: 'Квиз 6 шагов', now: 'Квиз 5 шагов, телефон — на 4-м', expect: 'Больше дошедших до телефона',
    afterDays: 22, afterLeads: 260,
    b: { impr: null, freq: null, ctr: null, cpc: null, cost: 118, crCtr: null, crCpl: null, bounce: 39.0, avgSec: 81, quiz: 16.0, phoneToLead: 14.2, clean: 81.0, reach: 80.0, good: 21.0, cpl: 10.2, cpq: 128, cps: 640 },
    a: { impr: null, freq: null, ctr: null, cpc: null, cost: 121, crCtr: null, crCpl: null, bounce: 38.0, avgSec: 76, quiz: 16.4, phoneToLead: 18.9, clean: 80.0, reach: 80.0, good: 21.0, cpl: 8.6, cpq: 109, cps: 575 } },
  { id: 7, d: '2026-11-18', sys: 'google', by: 'не мы', layer: 'Реклама', cab: 'g2', where: 'Google · begimotti.by · PMax Мотоблоки', was: 'Рекомендации — вручную', now: 'Google сам применил «расширить запросы»', expect: '— (найдено в истории изменений кабинета)',
    afterDays: 23, afterLeads: 233,
    b: { impr: 38000, freq: 2.1, ctr: 0.95, cpc: 0.37, cost: 34, crCtr: null, crCpl: null, bounce: 36.0, avgSec: 85, quiz: 21.0, phoneToLead: 16.5, clean: 84.0, reach: 80.0, good: 23.0, cpl: 8.8, cpq: 95, cps: 505 },
    a: { impr: 47000, freq: 2.0, ctr: 0.81, cpc: 0.33, cost: 35, crCtr: null, crCpl: null, bounce: 44.0, avgSec: 69, quiz: 17.5, phoneToLead: 15.8, clean: 75.0, reach: 79.0, good: 18.0, cpl: 9.4, cpq: 121, cps: 610 } },
  { id: 6, d: '2026-11-17', sys: 'meta', by: 'мы', layer: 'Креатив', cab: 'm1', where: 'Facebook · WG-S-P6 · Мотоблоки · Лиды', was: 'Одно фото мотоблока', now: 'Карусель 3 карточки: мотоблок, навесное, платёж', expect: 'CTR выше',
    afterDays: 24, afterLeads: 188,
    b: { impr: 9500, freq: 1.8, ctr: 1.21, cpc: 0.35, cost: 42, crCtr: 1.18, crCpl: 7.4, bounce: 39.0, avgSec: 50, quiz: 18.0, phoneToLead: 29.5, clean: 96.0, reach: 62.0, good: 17.0, cpl: 7.3, cpq: 121, cps: 640 },
    a: { impr: 9700, freq: 1.9, ctr: 1.27, cpc: 0.34, cost: 43, crCtr: 1.26, crCpl: 7.1, bounce: 38.5, avgSec: 51, quiz: 18.2, phoneToLead: 29.0, clean: 96.0, reach: 62.0, good: 17.0, cpl: 7.1, cpq: 116, cps: 630 } },
];
// Где действует изменение (для правила «смешано»): сайт, товар; wide — на всё сразу.
const CH_EXTRA = { 14: { site: 'both', product: 'all', wide: true }, 13: { site: 'both', product: 'all' }, 12: { site: 'begimotti', product: 'Трициклы' }, 11: { site: 'epictechno', product: 'ПК', d: '2026-12-01', afterDays: 10, afterLeads: 96 },
  10: { site: 'epictechno', product: 'ПК' }, 9: { site: 'both', product: 'all', d: '2026-11-02', afterDays: 39 }, 8: { site: 'begimotti', product: 'Мотоблоки' }, 7: { site: 'begimotti', product: 'Мотоблоки' },
  6: { site: 'begimotti', product: 'Мотоблоки', d: '2026-11-10', afterDays: 31 } };
CHANGES_LOG.forEach(c => Object.assign(c, CH_EXTRA[c.id] || {}));
