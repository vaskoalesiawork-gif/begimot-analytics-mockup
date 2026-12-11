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
