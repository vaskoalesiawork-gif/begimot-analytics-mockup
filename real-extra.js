/* Рабочая версия, часть 2: реальные данные для разделов из data2–data4 (изменения, площадки, очередь лидов, когорты…)
   и моки того, чего в данных нет. Загружается после data4.js. На публичном макете REAL нет — файл ничего не делает. */
'use strict';
const MOCK_ON = () => store.get('mocks', false);
// Какие моки видны на каких страницах — для плашки «мок»
const MOCK_PAGES = {
  home: ['metaCost'], funnels: ['metaCost'], cabinets: ['metaCost', 'balances'], messengers: ['messengers', 'tasks'], talks: ['talk', 'phrases'],
  sales: ['cohortSales'], creatives: ['pmaxAssets'], library: ['archived', 'pmaxAssets'], junk: ['searchCost'],
};
function applyExtra(R) {
  const X = R.x || {}, M = R.mock || {};
  const swap = (arr, items) => { if (!items) return; arr.length = 0; items.forEach(x => arr.push(x)); };
  const rekey = (obj, src) => { if (!src) return; Object.keys(obj).forEach(k => delete obj[k]); Object.assign(obj, src); };
  swap(CHANGES_LOG, X.changesLog);
  swap(HISTORY_EXTRA, X.historyExtra);
  swap(PLACEMENTS, X.placements);
  swap(SEARCH_TERMS, X.searchTerms);
  swap(NET_ERRORS, X.netErrors);
  swap(LIVE_LEADS, X.liveLeads);
  swap(SPEED, X.speed);
  swap(COHORTS, X.cohorts);
  swap(ERR_COST, X.errCost);
  if (X.banksBySource && X.banksBySource.length) swap(BANKS, X.banksBySource);  // реальные сделки вместо демо-банков
  rekey(STEP_IMPACT, X.stepImpact);
  swap(REASON_GAP, X.reasonGap);
  rekey(CRM_HYGIENE, X.crmHygiene);
  swap(STOP_PHRASES, X.stopPhrases);
  if (X.devices) swap(DEVICES, X.devices);
  swap(CREATIVES, X.creatives);
  swap(WEEKS, X.weeks);
  // бюджет месяца: из настроек кабинетов; где нет — средний расход в день × 31
  const bud = {}; CABS.forEach(c => { bud[c.id] = (X.budget || {})[c.id] || Math.round((c.day || 0) * 31) || 0; }); rekey(BUDGET, bud);
  const A = R.meta.asOf, dm = d => d ? `${d.slice(8, 10)}.${d.slice(5, 7)}` : '—', old = d => !d || d < A.crm;
  swap(DATA_FRESH, [['Google Ads ×2', 'по ' + dm(A.google), old(A.google) ? 'need' : 'ok'], ['Яндекс Директ ×2', 'по ' + dm(A.yandex), old(A.yandex) ? 'need' : 'ok'],
    ['Метрика', 'по ' + dm(A.landing), 'ok'], ['Битрикс: лиды, звонки', 'по ' + (X.liveAsOf ? dm(X.liveAsOf.slice(0, 10)) + ' ' + X.liveAsOf.slice(11, 16) : dm(A.crm)), 'ok'],
    ['Расшифровки звонков', `${fmt(X.transcripts || 0)} шт.`, 'ok'], ['TikTok', 'по ' + dm(A.tiktok), old(A.tiktok) ? 'need' : 'ok'], ['Facebook', 'нет расхода', 'need']]);
  // Моки (можно выключить в Настройках): расход Meta, балансы, мессенджеры, задачи, доля речи
  if (MOCK_ON()) {
    // расход Meta-мок в суммы НЕ подставляем (критик, п.1): выдуманные деньги не должны менять цену лида и окупаемость
    CABS.forEach(c => { if (M.balances && M.balances[c.id] != null) c.bal = M.balances[c.id]; });
    if (M.msgByMgr) rekey(MSG_BY_MGR, M.msgByMgr);
    if (M.tasks) rekey(TASKS, M.tasks);
    if (M.talk) rekey(TALK, M.talk);
  }
  window.REAL_X = X;
}
if (window.REAL) applyExtra(window.REAL);
