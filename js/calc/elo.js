// Общий рейтинг лиги: Эло по всем матчам всех клубов (спецификация, «Правила игры», п. 5).
// Все виды матчей идут в Эло, в том числе Битва чемпионов и Лига чемпионов.

import { byTime, result } from "./match.js?v=4a4fc587";

export const ELO_START = 1500;
export const ELO_K = 32;

export function expected(ra, rb) {
  return 1 / (1 + Math.pow(10, (rb - ra) / 400));
}

// Возвращает Map: игрок -> { elo, best, history: [{ date, elo, d }] }.
export function computeElo(matches, start = ELO_START, k = ELO_K) {
  const table = new Map();
  const get = (id) => {
    if (!table.has(id)) table.set(id, { elo: start, best: start, history: [] });
    return table.get(id);
  };
  for (const m of [...matches].sort(byTime)) {
    if (m.teh) continue; // Техническое 0:3 за неявку в Эло не идёт (решение автора 2026-12-10).
    const A = get(m.a), B = get(m.b);
    const r = result(m, m.a);
    const sa = r === "w" ? 1 : r === "d" ? 0.5 : 0;
    const d = Math.round(k * (sa - expected(A.elo, B.elo)));
    A.elo += d;
    B.elo -= d;
    A.best = Math.max(A.best, A.elo);
    B.best = Math.max(B.best, B.elo);
    A.history.push({ date: m.date, elo: A.elo, d });
    B.history.push({ date: m.date, elo: B.elo, d: -d });
  }
  return table;
}

// Изменение рейтинга с даты (включительно) до сегодня.
export function eloChangeSince(entry, date) {
  if (!entry) return 0;
  let s = 0;
  for (const h of entry.history) if (h.date >= date) s += h.d;
  return s;
}
