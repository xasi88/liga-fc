// Живая часть лиги (1.0.0): лента событий, герои недели, прогноз матча, ход турнира, «мой матч», итоги турнира.
// Ничего не хранится: всё считается из матчей, как и остальное в js/calc (спецификация, главный принцип).

import { ELO_K, ELO_START, eloChangeSince, expected } from "./elo.js?v=4a4fc587";
import { byTime, goals, result, winner } from "./match.js?v=4a4fc587";
import { plan, zhdutSchyota } from "./setka.js?v=4a4fc587";
import { battleResult, isFinished, podium, tourMatches } from "./turnir.js?v=4a4fc587";

export const RAZGROM = 4;      // разница голов, с которой победа идёт в ленту
export const SENSACIYA = 80;   // на сколько Эло победитель был ниже соперника
export const SERIYA = [5, 10]; // серии побед подряд, которые идут в ленту

// Дата на n дней раньше дня d ("2026-12-11").
export function dneyNazad(n, d) {
  const x = new Date(d + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() - n);
  return x.toISOString().slice(0, 10);
}

// Прогноз матча по Эло: шансы первого и второго в процентах. tochno: оба уже играли, прогнозу можно верить.
export function prognoz(elo, a, b) {
  const r = (id) => (elo && elo.has(id) ? elo.get(id).elo : ELO_START);
  const pa = Math.round(expected(r(a), r(b)) * 100);
  return { a: pa, b: 100 - pa, tochno: !!elo && elo.has(a) && elo.has(b) };
}

// Лента: [{ vid, date, n, t, club, kto, protiv, ga, gb, skolko }], новые сверху.
//   titul: победа в турнире; bitva: победа в Битве чемпионов; razgrom: победа с разницей от 4 голов;
//   sensaciya: победил тот, у кого Эло было ниже на 80 и больше; seriya: 5 и 10 побед подряд.
// club: только события этого зала. Неявка (техническое 0:3) в ленту не идёт.
export function lenta(db, { club = null, limit = 12 } = {}) {
  const out = [];
  const elo = new Map(), igr = new Map(), podryad = new Map();
  const r = (id) => (elo.has(id) ? elo.get(id) : ELO_START);
  for (const m of [...db.matches].sort(byTime)) {
    if (m.teh) continue;
    const w = winner(m), l = w ? (w === m.a ? m.b : m.a) : null;
    const svoi = !club || m.club === club;
    const ev = (vid, dop) => { if (svoi) out.push({ vid, date: m.date, n: m.n, t: m.t, club: m.club, kto: w, protiv: l, ga: m.ga, gb: m.gb, ...dop }); };
    const [gw, gl] = w ? goals(m, w) : [0, 0];
    const opyt = (igr.get(m.a) || 0) >= 3 && (igr.get(m.b) || 0) >= 3;
    if (w && opyt && r(l) - r(w) >= SENSACIYA) ev("sensaciya", { ga: gw, gb: gl, razn: r(l) - r(w) });
    else if (w && gw - gl >= RAZGROM) ev("razgrom", { ga: gw, gb: gl });
    // Серия побед: ничья и поражение обнуляют.
    for (const id of [m.a, m.b]) {
      const s = result(m, id) === "w" ? (podryad.get(id) || 0) + 1 : 0;
      podryad.set(id, s);
      if (SERIYA.includes(s)) ev("seriya", { kto: id, protiv: null, skolko: s });
    }
    // Эло тем же правилом, что js/calc/elo.js: пенальти идут как ничья.
    const res = result(m, m.a);
    const d = Math.round(ELO_K * ((res === "w" ? 1 : res === "d" ? 0.5 : 0) - expected(r(m.a), r(m.b))));
    elo.set(m.a, r(m.a) + d);
    elo.set(m.b, r(m.b) - d);
    igr.set(m.a, (igr.get(m.a) || 0) + 1);
    igr.set(m.b, (igr.get(m.b) || 0) + 1);
  }
  for (const t of db.tours) {
    if (club && t.club !== club) continue;
    const ms = tourMatches(t.id, db.matches);
    if (!ms.length || !isFinished(ms, t)) continue;
    const kto = t.kind === "battle" ? battleResult(ms).winner : podium(ms, t)[1];
    const posl = ms[ms.length - 1];
    if (kto) out.push({ vid: t.kind === "battle" ? "bitva" : "titul", date: posl.date, n: posl.n + 0.5, t: t.id, club: t.club, kto, imya: t.name });
  }
  out.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : y.n - x.n));
  return out.slice(0, limit);
}

// Герои недели: кто больше всех прибавил в Эло с даты s. ids: среди кого искать (игроки клуба).
export function geroi(ids, elo, s, limit = 3) {
  return ids.map((id) => ({ id, d: eloChangeSince(elo.get(id), s) }))
    .filter((x) => x.d > 0).sort((x, y) => y.d - x.d || (x.id < y.id ? -1 : 1)).slice(0, limit);
}

// Ход турнира с жеребьёвкой: сколько пар всего и сколько сыграно, очередь матчей, которые можно играть сейчас.
// Пара плей-офф до нескольких побед считается одной. Турнир без жеребьёвки: null.
export function hod(t, ms) {
  if (!t || !t.vid) return null;
  const p = plan(t, ms);
  const vse = [...p.tury.flatMap((x) => x.matches), ...p.setka.flatMap((x) => x.fxs.filter((fx) => !fx.bye)), ...(p.third ? [p.third] : [])];
  // Битва: пар столько, сколько сыграно и ждёт; заранее длина серии не известна.
  const sygrano = vse.filter((fx) => fx.m).length;
  return { p, vsego: vse.length, sygrano, ochered: zhdutSchyota(p), gotov: vse.length > 0 && sygrano === vse.length };
}

// Дела игрока в идущих турнирах: ближайший матч и место в группе.
// Возвращает [{ t, fx, pered, gruppa, mesto }]: pered: сколько матчей в очереди перед его матчем.
export function moiDela(db, me) {
  if (!me) return [];
  const out = [];
  for (const t of db.tours) {
    if (!t.vid || t.closed || t.zayavka || !(t.sostav || []).includes(me)) continue;
    const ms = tourMatches(t.id, db.matches);
    if (isFinished(ms, t)) continue;
    const h = hod(t, ms);
    const i = h.ochered.findIndex((fx) => fx.a === me || fx.b === me);
    let gruppa = null, mesto = null;
    for (const [g, x] of Object.entries(h.p.gruppy)) {
      const k = x.table.findIndex((r) => r.id === me);
      if (k >= 0) { gruppa = g; mesto = k + 1; }
    }
    out.push({ t, fx: i >= 0 ? h.ochered[i] : null, pered: Math.max(i, 0), gruppa, mesto });
  }
  return out.sort((x, y) => (x.t.date < y.t.date ? 1 : -1));
}

// Итоги законченного турнира: призёры, самая крупная победа, самый результативный матч, лучший бомбардир.
export function itogi(t, ms) {
  const igra = ms.filter((m) => !m.teh);
  let krup = null, rezult = null;
  const goly = new Map();
  for (const m of igra) {
    const d = Math.abs(m.ga - m.gb);
    if (d && (!krup || d > Math.abs(krup.ga - krup.gb))) krup = m;
    if (!rezult || m.ga + m.gb > rezult.ga + rezult.gb) rezult = m;
    goly.set(m.a, (goly.get(m.a) || 0) + m.ga);
    goly.set(m.b, (goly.get(m.b) || 0) + m.gb);
  }
  const bomb = [...goly].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0] || null;
  return {
    mesta: t.kind === "battle" ? { 1: battleResult(ms).winner } : podium(ms, t),
    matchey: ms.length, golov: igra.reduce((s, m) => s + m.ga + m.gb, 0),
    krup, rezult, bomb: bomb ? { id: bomb[0], n: bomb[1] } : null,
  };
}
