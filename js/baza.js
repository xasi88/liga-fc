// База лиги из Firebase с запасом на телефоне.
// Сначала приложение показывает запас из localStorage (мгновенно, без сети),
// потом догружает только изменённое: так дневной лимит бесплатного Firebase не кончается.
//
// Коллекции: clubs, players, tours, seasons. Матчи лежат внутри турнира (поле m),
// так одно открытие читает десятки документов, а не тысячи матчей.
// Удалённое помечено полем del: true, чтобы запас на телефоне тоже его убрал.

import { izmeneniya, LS } from "./fb.js?v=01cebeb8";

const ZAPAS = "liga-fc-baza";
export const KOLLEKCII = ["clubs", "players", "tours", "seasons"];

function pustoi() {
  return { since: "", clubs: {}, players: {}, tours: {}, seasons: {} };
}

export function zapas() {
  try {
    return JSON.parse(LS ? LS.getItem(ZAPAS) : "null") || pustoi();
  } catch {
    return pustoi();
  }
}

// Догрузить изменения в запас. Возвращает запас и сколько документов пришло.
export async function obnovit(z = zapas()) {
  const prishlo = await Promise.all(KOLLEKCII.map((c) => izmeneniya(c, z.since)));
  let n = 0;
  prishlo.forEach((docs, i) => {
    const col = z[KOLLEKCII[i]];
    for (const d of docs) {
      n++;
      if (d.upd && (!z.since || Date.parse(d.upd) >= Date.parse(z.since))) z.since = d.upd;
      if (d.del) delete col[d.id];
      else col[d.id] = d;
    }
  });
  if (n && LS) LS.setItem(ZAPAS, JSON.stringify(z));
  return { z, n };
}

const poDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1);

// Запас в формат расчётов (js/calc/liga.js): { clubs, players, tours, matches, seasons, me }.
export function vDb(z, me = null) {
  const bez = ({ upd, del, m, ...x }) => x;
  const tours = Object.values(z.tours).sort(poDate);
  const matches = [];
  for (const t of tours) {
    for (const m of t.m || []) matches.push({ ...m, t: t.id, date: m.date || t.date, club: t.club, kind: t.kind });
  }
  matches.forEach((m, i) => { m.n = i + 1; });
  return {
    clubs: Object.values(z.clubs).map(bez).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || (a.name < b.name ? -1 : 1)),
    players: Object.values(z.players).map(bez),
    tours: tours.map(bez),
    matches,
    seasons: Object.values(z.seasons).map(bez).sort((a, b) => (a.from < b.from ? -1 : 1)),
    me,
  };
}
