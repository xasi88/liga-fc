// Пробная лига как настоящая база (1.0.0). Пробные данные (js/proba.js) лежат в том же виде, что запас базы
// (js/baza.js), а запись (js/fb.js, zapis) меняет их в памяти вкладки. На пробной лиге можно пройти весь путь
// организатора: турнир, запись, жеребьёвка, счёт, закрытие. Настоящая лига при этом не меняется.
// Страницу открыли заново: пробная лига снова как в начале.

import { makeProba } from "./proba.js?v=4a4fc587";

const T0 = "2026-12-01T00:00:00Z";
const HRANIM = ["clubs", "players"]; // удалённые остаются с пометкой, как в js/baza.js

export function probaZapas() {
  const d = makeProba();
  const z = { since: {}, clubs: {}, players: {}, tours: {}, seasons: {}, scores: {} };
  d.clubs.forEach((c, i) => { z.clubs[c.id] = { ...c, order: i + 1, _t: T0 }; });
  for (const p of d.players) z.players[p.id] = { id: p.id, name: p.name, club: p.club, _t: T0 };
  for (const t of d.tours) {
    const { open, signed, ...x } = t;
    z.tours[t.id] = { ...x, m: [], _t: T0 };
  }
  for (const m of d.matches) {
    const { t, n, club, kind, date, ...x } = m;
    z.tours[t].m.push(x);
  }
  for (const s of d.seasons) z.seasons[s.id] = { ...s, _t: T0 };
  for (const s of d.pending) z.scores[s.id] = { ...s, _t: T0 };
  return z;
}

let nomer = 0;
const odinakovo = (x, y) => JSON.stringify(x) === JSON.stringify(y);

// Те же записи, что уходят в Firebase (js/fb.js, zapisi): всё или ничего.
// Ошибки теми же словами, что у базы: экраны показывают их так же.
export function probaZapis(z, ops, now = new Date()) {
  const gde = (o) => { const [col, id] = o.path.split("/"); return { col, id, cur: z[col] && z[col][id] }; };
  for (const o of ops) {
    const { cur } = gde(o);
    if (o.t && (!cur || cur._t !== o.t)) throw new Error("FAILED_PRECONDITION: документ изменился");
    if (!o.t && o.est === false && cur) throw new Error("ALREADY_EXISTS: документ уже есть");
    if (!o.t && o.est === true && !cur) throw new Error("FAILED_PRECONDITION: документа нет");
  }
  for (const o of ops) {
    const { col, id, cur } = gde(o);
    z[col] = z[col] || {};
    const d = o.chast || o.dob ? { ...(cur || { id }), ...(o.data || {}) } : { id, ...(o.data || {}) };
    for (const [f, vals] of Object.entries(o.dob || {})) {
      const arr = [...(d[f] || [])];
      for (const v of vals) if (!arr.some((x) => odinakovo(x, v))) arr.push(v);
      d[f] = arr;
    }
    d.upd = now.toISOString();
    d._t = d.upd + "#" + ++nomer;
    if (d.del && !HRANIM.includes(col)) delete z[col][id];
    else z[col][id] = d;
  }
  return Promise.resolve({ proba: true });
}
