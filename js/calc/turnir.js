// Турниры: группы, плей-офф, места, очки за этап, таблица клуба за сезон, чемпион зала.
// Правила: спецификация, «Правила игры», пп. 1-4, 9.

import { byTime, goals, loser, result, winner } from "./match.js?v=5190af27";

// Очки за этап (принято 2026-12-07). Лига чемпионов и Битва чемпионов очков в таблицу клуба не дают.
export const POINTS = {
  club: { win: 100, final: 70, sf: 45, qf: 25, part: 10 },
  league: { win: 200, final: 140, sf: 90, qf: 50, part: 20 },
};

export const BEST_OF_SEASON = 6;

export const STAGE_NAMES = { win: "Победитель", final: "Финал", sf: "Полуфинал", qf: "Четвертьфинал", part: "Участие" };
const STAGE_RANK = { win: 5, final: 4, sf: 3, qf: 2, part: 1 };

export function stageRank(s) {
  return STAGE_RANK[s] || 0;
}

export function tourMatches(tid, matches) {
  return matches.filter((m) => m.t === tid).sort(byTime);
}

export function participants(ms) {
  const s = new Set();
  for (const m of ms) { s.add(m.a); s.add(m.b); }
  return [...s];
}

// Таблица группы: 3 очка за победу, 1 за ничью. Порядок: очки, разница, забитые, имя игрока (id).
export function groupTable(ms) {
  const rows = new Map();
  const row = (id) => {
    if (!rows.has(id)) rows.set(id, { id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
    return rows.get(id);
  };
  for (const m of ms) {
    for (const id of [m.a, m.b]) {
      const r = row(id);
      const [f, a] = goals(m, id);
      const res = result(m, id);
      r.p++; r.gf += f; r.ga += a;
      if (res === "w") { r.w++; r.pts += 3; } else if (res === "d") { r.d++; r.pts += 1; } else r.l++;
    }
  }
  return [...rows.values()].sort((x, y) =>
    y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || (x.id < y.id ? -1 : 1));
}

// Группы турнира: { A: [строки], B: [...] }.
export function groups(ms) {
  const by = {};
  for (const m of ms) if (m.stage === "group") (by[m.g] = by[m.g] || []).push(m);
  const out = {};
  for (const g of Object.keys(by).sort()) out[g] = groupTable(by[g]);
  return out;
}

// Докуда дошёл каждый участник: win, final, sf, qf, part. Турнир без финала: все part.
export function placements(ms) {
  const out = new Map();
  for (const id of participants(ms)) out.set(id, "part");
  const set = (id, s) => { if (id && stageRank(s) > stageRank(out.get(id))) out.set(id, s); };
  for (const m of ms) {
    if (m.stage === "qf") { set(m.a, "qf"); set(m.b, "qf"); }
    if (m.stage === "sf") { set(m.a, "sf"); set(m.b, "sf"); }
  }
  const f = ms.find((m) => m.stage === "f");
  if (f) { set(loser(f), "final"); set(winner(f), "win"); }
  return out;
}

// Места 1-3: победитель финала, проигравший финала, победитель матча за 3-е место.
export function podium(ms) {
  const f = ms.find((m) => m.stage === "f");
  const t3 = ms.find((m) => m.stage === "3rd");
  return { 1: f ? winner(f) : null, 2: f ? loser(f) : null, 3: t3 ? winner(t3) : null };
}

export function tourPoints(t, ms) {
  const table = POINTS[t.kind];
  const out = new Map();
  if (!table) return out;
  for (const [id, s] of placements(ms)) out.set(id, table[s]);
  return out;
}

export function isFinished(ms) {
  return ms.some((m) => m.stage === "f");
}

// Таблица клуба за сезон: сумма лучших 6 турниров клуба. Только законченные турниры клуба.
export function clubSeasonTable(clubId, season, tours, matches) {
  const rows = new Map();
  for (const t of tours) {
    if (t.kind !== "club" || t.club !== clubId || t.season !== season) continue;
    const ms = tourMatches(t.id, matches);
    if (!isFinished(ms)) continue;
    for (const [id, pts] of tourPoints(t, ms)) {
      if (!rows.has(id)) rows.set(id, { id, all: [] });
      rows.get(id).all.push(pts);
    }
  }
  const list = [...rows.values()].map((r) => {
    const best = [...r.all].sort((a, b) => b - a).slice(0, BEST_OF_SEASON);
    return { id: r.id, tours: r.all.length, pts: best.reduce((s, x) => s + x, 0) };
  });
  list.sort((x, y) => y.pts - x.pts || y.tours - x.tours || (x.id < y.id ? -1 : 1));
  // Равные очки: одно место на всех (1, 2, 2, 4).
  list.forEach((r, i) => { r.place = i && r.pts === list[i - 1].pts ? list[i - 1].place : i + 1; });
  return list;
}

// Чемпион зала: победитель последнего законченного турнира клуба.
export function clubChampion(clubId, tours, matches) {
  const done = tours
    .filter((t) => t.kind === "club" && t.club === clubId)
    .map((t) => ({ t, ms: tourMatches(t.id, matches) }))
    .filter((x) => isFinished(x.ms))
    .sort((x, y) => (x.t.date < y.t.date ? 1 : -1));
  if (!done.length) return null;
  const f = done[0].ms.find((m) => m.stage === "f");
  return { id: winner(f), tour: done[0].t };
}

// Итог серии Битвы чемпионов: до 3 побед. Ничьих нет: победа по счёту или по пенальти.
export function battleResult(ms) {
  const wins = new Map();
  for (const m of ms) {
    const w = winner(m);
    if (w) wins.set(w, (wins.get(w) || 0) + 1);
  }
  let champ = null;
  for (const [id, n] of wins) if (n >= 3) champ = id;
  return { wins, winner: champ };
}
