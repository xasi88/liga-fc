// «Это я» и «мой клуб» на этом устройстве (1.0.0, как закрепление игрока в Jumma TT).
// Аккаунт игроку не нужен: человек выбирает себя в списке игроков. Выбор хранится только на устройстве,
// в базу ничего не пишется. Роль организатора, админа и судьи по-прежнему даёт ссылка (js/vhod.js).

import { LS } from "./fb.js?v=4a4fc587";

const pamyat = new Map(); // когда хранилища нет: тесты, закрытый режим браузера
const ZAPAS = { getItem: (k) => (pamyat.has(k) ? pamyat.get(k) : null), setItem: (k, v) => pamyat.set(k, String(v)), removeItem: (k) => pamyat.delete(k) };
const hran = (h) => h || LS || ZAPAS;

// Пробная лига (?proba) держит свой выбор отдельно: игроки там выдуманные.
let hvost = "";
export const probnyeKlyuchi = () => { hvost = "-proba"; };
const K = (imya) => "liga-fc-" + imya + hvost;

function chitat(imya, h) {
  try { return hran(h).getItem(K(imya)) || null; } catch { return null; }
}
function pisat(imya, v, h) {
  try { if (v) hran(h).setItem(K(imya), v); else hran(h).removeItem(K(imya)); } catch { /* хранилище закрыто: выбор живёт до закрытия вкладки */ }
}

export const zakreplen = (h) => chitat("moi", h);
export const zakrepit = (id, h) => pisat("moi", id, h);
export const vybranKlub = (h) => chitat("klub", h);
export const vybratKlub = (id, h) => pisat("klub", id, h);
// Подсказку «Выберите себя» на главной человек закрыл: больше не показываем.
export const podskazkaSkryta = (h) => chitat("bez-podskazki", h) === "1";
export const skrytPodskazku = (h) => pisat("bez-podskazki", "1", h);

// Кто «я» на экранах: закреплённый игрок, если он есть в лиге. Иначе профиль, привязанный ссылкой через Telegram.
export function ktoYa(players, zakr, privyazan) {
  const est = (id) => !!id && players.some((p) => p.id === id && !p.arh);
  return est(zakr) ? zakr : est(privyazan) ? privyazan : null;
}

// Клуб, который человек сейчас смотрит: выбранный в шапке, иначе клуб его роли, иначе клуб его игрока, иначе первый.
export function klubSeychas(clubs, { vybran = null, rolKlub = null, igrokKlub = null } = {}) {
  const est = (id) => !!id && clubs.some((c) => c.id === id);
  return [vybran, rolKlub, igrokKlub].find(est) || (clubs[0] ? clubs[0].id : null);
}
