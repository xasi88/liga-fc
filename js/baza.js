// База лиги из Firebase с запасом на телефоне.
// Сначала приложение показывает запас из localStorage (мгновенно, без сети),
// потом догружает только изменённое: так дневной лимит бесплатного Firebase не кончается.
//
// Коллекции: clubs, players, tours, seasons, scores. Матчи лежат внутри турнира (поле m),
// так одно открытие читает десятки документов, а не тысячи матчей.
// scores: счёт, который внёс судья и ещё не подтвердил админ. В расчёты не идёт.
// Удалённое помечено полем del: true, чтобы запас на телефоне тоже его убрал.

import { izmeneniya, LS } from "./fb.js?v=98140023";

// Запас v2 (шаг 3): у документов есть _t, время записи. Старый запас без _t не берём.
const ZAPAS = "liga-fc-baza2";
export const KOLLEKCII = ["clubs", "players", "tours", "seasons", "scores", "zayavki"];

function pustoi() {
  return { since: {}, clubs: {}, players: {}, tours: {}, seasons: {}, scores: {}, zayavki: {} };
}

export function zapas() {
  try {
    return { ...pustoi(), ...JSON.parse(LS ? LS.getItem(ZAPAS) : "null") };
  } catch {
    return pustoi();
  }
}

// Догрузить изменения в запас. Возвращает запас и сколько документов пришло.
// Время последнего изменения своё у каждой коллекции: не прочиталась одна, другие не теряют своё.
// scores (счёт, ждёт админа) не обязателен: без него лига всё равно открывается.
// kol (0.5.5): какие коллекции догружать. Тихая догрузка берёт только то, что меняется во время турнира.
export const ZHIVYE = ["clubs", "players", "tours", "scores", "zayavki"];
// Удалённые клубы и игроки остаются в запасе с пометкой (0.7.0): их имена нужны сыгранным матчам,
// и организатор может вернуть удалённое. С экранов их убирает js/calc/liga.js.
const HRANIM = ["clubs", "players"];
export async function obnovit(z = zapas(), kol = KOLLEKCII) {
  if (typeof z.since !== "object") z.since = {};
  const prishlo = await Promise.all(kol.map((c) =>
    izmeneniya(c, z.since[c]).catch((e) => { if (c === "scores" || c === "zayavki") return []; throw e; })));
  let n = 0;
  prishlo.forEach((docs, i) => {
    const c = kol[i];
    const col = (z[c] = z[c] || {});
    for (const d of docs) {
      n++;
      if (d.upd && (!z.since[c] || Date.parse(d.upd) >= Date.parse(z.since[c]))) z.since[c] = d.upd;
      if (d.del && !HRANIM.includes(c)) delete col[d.id];
      else col[d.id] = d;
    }
  });
  if (n && LS) LS.setItem(ZAPAS, JSON.stringify(z));
  return { z, n };
}

const poDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1);

// Запас в формат расчётов (js/calc/liga.js): { clubs, players, tours, matches, seasons, pending, me }.
export function vDb(z, me = null) {
  const bez = ({ upd, del, m, _t, ...x }) => (del ? { ...x, arh: true } : x);
  const tours = Object.values(z.tours).sort(poDate);
  const matches = [];
  for (const t of tours) {
    for (const m of t.m || []) matches.push({ ...m, t: t.id, date: m.date || t.date, club: t.club, kind: t.kind });
  }
  matches.forEach((m, i) => { m.n = i + 1; });
  return {
    clubs: Object.values(z.clubs).map(bez).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || (a.name < b.name ? -1 : 1)),
    players: Object.values(z.players).map(bez),
    // Запись на турнир (0.5.3): open и signed, как у пробных данных.
    tours: tours.map(bez).map((t) => (t.zayavka ? { ...t, open: true, signed: (t.zapis || []).length } : t)),
    zayavki: Object.values(z.zayavki || {}).map(bez),
    matches,
    seasons: Object.values(z.seasons).map(bez).sort((a, b) => (a.from < b.from ? -1 : 1)),
    // Счёт ждёт подтверждения админа: виден на экране счёта, в таблицы не идёт.
    pending: Object.values(z.scores || {}).map(bez).sort((a, b) => (a.id < b.id ? -1 : 1)),
    me,
  };
}
