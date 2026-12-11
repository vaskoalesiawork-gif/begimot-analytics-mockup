/* Рабочая версия: если локальный сервер подмешал window.REAL (реальные цифры из базы), заменяем ими демо-данные.
   На публичном макете REAL нет — файл ничего не делает. */
'use strict';
function applyReal(R) {
  const swap = (arr, items) => { arr.length = 0; items.forEach(x => arr.push(x)); };
  if (R.meta && R.meta.days && R.meta.days.length) swap(DAYS, R.meta.days);  // окно дат — из базы, а не 40 дней макета
  const rekey = (obj, arr) => { Object.keys(obj).forEach(k => delete obj[k]); arr.forEach(x => obj[x.id] = x); };
  swap(CABS, R.cabs.map(c => ({ ...c, p: [], bal: null })));
  rekey(CAB, CABS);
  CAB.g3 = CAB.g1; // старые демо-ссылки на «YouTube-кабинет» — в реальности DG/YouTube внутри кабинетов Google
  swap(MGRS, R.mgrs.map(m => ({ reach: 1, qual: 1, ...m })));
  rekey(MGR, MGRS);
  swap(TRAFFIC, R.traffic.map(([d, cab, cost, impr, clicks, visits, qs, contacts, siteLeads]) => ({ d, cab, src: CAB[cab].src, site: CAB[cab].site, cost, impr, clicks, visits, qs, contacts, siteLeads })));
  swap(LEADS, R.leads.map(([d, cab, mgr, crm, clean, reached, qual, won, sold, revenue, calls, talkMin, good]) => ({ d, cab, src: CAB[cab].src, site: CAB[cab].site, mgr, crm, clean, reached, qual, won, sold, revenue, calls, talkMin, good })));
  Object.keys(HEAT).forEach(k => delete HEAT[k]); Object.assign(HEAT, R.heat);
  swap(OBJECTIONS, R.objections);
  swap(PRODUCTS, R.products);
  DEPTS[0].people = MGRS.filter(m => !/^Без менеджера/.test(m.name)).map(m => m.name);
  if (R.lostHot) swap(LOST_HOT, R.lostHot);
  if (R.bestWorst) { if (R.bestWorst.best) BEST_WORST.best = R.bestWorst.best; if (R.bestWorst.worst) BEST_WORST.worst = R.bestWorst.worst; }
  window.REAL_ON = true;
}
if (window.REAL) applyReal(window.REAL);
