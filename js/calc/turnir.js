// Турниры: группы, плей-офф, места, очки за этап, таблица клуба за сезон, чемпион зала.
// Правила: спецификация, «Правила игры», пп. 1-4, 9.

import { byTime, goals, opp, result, winner } from "./match.js?v=4a4fc587";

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

// Серии плей-офф (0.8.0, решение автора 2026-12-11): этап играют до 1, 2 или 3 побед.
// Турнир хранит t.serii: { sf: 2, "3rd": 2, f: 2 }. Этапа нет в записи: один матч.
export const doPobed = (t, stage) => { const n = t && t.serii ? t.serii[stage] : 1; return n === 2 || n === 3 ? n : 1; };

// Серия одной пары: матчи по порядку, пока у кого-то нет N побед. Матчи после решённой серии в неё не идут.
// { ms: матчи серии, wins: Map игрок → победы, w: победитель или null, lo: проигравший или null }.
export function seriya(ms, N = 1) {
  const wins = new Map(), out = [];
  let w = null;
  for (const m of ms) {
    if (w) break;
    out.push(m);
    const x = winner(m);
    if (!x) continue;
    wins.set(x, (wins.get(x) || 0) + 1);
    if (wins.get(x) >= N) w = x;
  }
  return { ms: out, wins, w, lo: w ? opp(out[out.length - 1], w) : null };
}
const etap = (ms, t, stage) => seriya(ms.filter((m) => m.stage === stage), doPobed(t, stage));

// Матчи турнира по времени. Список матчей разбираем по турнирам один раз (0.5.5): экраны спрашивают
// матчи турнира сотни раз, перебор всех матчей каждый раз тормозил бы большую лигу.
const POLKI = new WeakMap();
export function tourMatches(tid, matches) {
  let p = POLKI.get(matches);
  if (!p || p.n !== matches.length) {
    p = { n: matches.length, t: new Map() };
    for (const m of [...matches].sort(byTime)) {
      if (!p.t.has(m.t)) p.t.set(m.t, []);
      p.t.get(m.t).push(m);
    }
    POLKI.set(matches, p);
  }
  return p.t.get(tid) || [];
}

export function participants(ms) {
  const s = new Set();
  for (const m of ms) { s.add(m.a); s.add(m.b); }
  return [...s];
}

// Таблица группы: 3 очка за победу, 1 за ничью. ids: все игроки группы, и без матчей.
// Равенство очков (решение автора 2026-12-10): личная встреча, разница голов, забитые, потом id.
export function groupTable(ms, ids = []) {
  const rows = new Map();
  const row = (id) => {
    if (!rows.has(id)) rows.set(id, { id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
    return rows.get(id);
  };
  for (const id of ids) row(id);
  for (const m of ms) {
    for (const id of [m.a, m.b]) {
      const r = row(id);
      const [f, a] = goals(m, id);
      const res = result(m, id);
      r.p++; r.gf += f; r.ga += a;
      if (res === "w") { r.w++; r.pts += 3; } else if (res === "d") { r.d++; r.pts += 1; } else r.l++;
    }
  }
  const list = [...rows.values()];
  // Очки в матчах между игроками с равными очками.
  for (const r of list) {
    const ravnye = new Set(list.filter((x) => x.pts === r.pts).map((x) => x.id));
    r.lv = 0;
    for (const m of ms) {
      if (!(m.a === r.id || m.b === r.id) || !ravnye.has(m.a) || !ravnye.has(m.b)) continue;
      const res = result(m, r.id);
      r.lv += res === "w" ? 3 : res === "d" ? 1 : 0;
    }
  }
  return list.sort((x, y) =>
    y.pts - x.pts || y.lv - x.lv || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || (x.id < y.id ? -1 : 1));
}

// Группы турнира: { A: [строки], B: [...] }.
export function groups(ms) {
  const by = {};
  for (const m of ms) if (m.stage === "group") (by[m.g] = by[m.g] || []).push(m);
  const out = {};
  for (const g of Object.keys(by).sort()) out[g] = groupTable(by[g]);
  return out;
}

// Круговой турнир (0.4.0): места по таблице, очки как у этапов: 1-е 100, 2-е 70, 3-е 45, 4-е 25, остальные 10.
const MESTO_KRUG = ["win", "final", "sf", "qf"];
const krug = (t) => !!t && t.vid === "krug";
const tablicaKruga = (ms, t) => groupTable(ms.filter((m) => m.stage === "group"), t.sostav || []);

// Докуда дошёл каждый участник: win, final, sf, qf, part. Турнир без финала: все part.
export function placements(ms, t) {
  const out = new Map();
  if (krug(t)) {
    tablicaKruga(ms, t).forEach((r, i) => out.set(r.id, MESTO_KRUG[i] || "part"));
    return out;
  }
  for (const id of participants(ms)) out.set(id, "part");
  const set = (id, s) => { if (id && stageRank(s) > stageRank(out.get(id))) out.set(id, s); };
  for (const m of ms) {
    if (m.stage === "qf") { set(m.a, "qf"); set(m.b, "qf"); }
    if (m.stage === "sf") { set(m.a, "sf"); set(m.b, "sf"); }
  }
  const f = etap(ms, t, "f");
  if (f.w) { set(f.lo, "final"); set(f.w, "win"); }
  return out;
}

// Места 1-3: победитель финала, проигравший финала, победитель матча за 3-е место. Круговой: по таблице.
export function podium(ms, t) {
  if (krug(t)) {
    const tb = tablicaKruga(ms, t);
    return { 1: tb[0] ? tb[0].id : null, 2: tb[1] ? tb[1].id : null, 3: tb[2] ? tb[2].id : null };
  }
  const f = etap(ms, t, "f");
  return { 1: f.w, 2: f.lo, 3: etap(ms, t, "3rd").w };
}

export function tourPoints(t, ms) {
  const table = POINTS[t.kind];
  const out = new Map();
  if (!table) return out;
  for (const [id, s] of placements(ms, t)) out.set(id, table[s]);
  return out;
}

// Турнир закончен: сыгран финал (серия финала решена). Круговой: сыграны все матчи всех кругов.
export function isFinished(ms, t) {
  if (t && t.kind === "battle") return !!battleResult(ms).winner;
  if (krug(t)) {
    const n = (t.sostav || []).length;
    return n > 1 && ms.filter((m) => m.stage === "group").length >= (n * (n - 1) / 2) * (t.krugi || 1);
  }
  return !!etap(ms, t, "f").w;
}

// Таблица клуба за сезон: сумма лучших 6 турниров клуба. Только законченные турниры клуба.
// Равные очки (решение автора 2026-12-10, 0.5.5): выше тот, у кого больше побед в турнирах сезона,
// потом тот, у кого выше Эло (elo: Map из computeElo). Место на экране у равных по очкам одно.
export function clubSeasonTable(clubId, season, tours, matches, elo = null) {
  const rows = new Map();
  for (const t of tours) {
    if (t.kind !== "club" || t.club !== clubId || t.season !== season) continue;
    const ms = tourMatches(t.id, matches);
    if (!isFinished(ms, t)) continue;
    for (const [id, st] of placements(ms, t)) {
      if (!rows.has(id)) rows.set(id, { id, all: [], wins: 0 });
      rows.get(id).all.push(POINTS.club[st]);
      if (st === "win") rows.get(id).wins++;
    }
  }
  const e = (id) => (elo && elo.get(id) ? elo.get(id).elo : 1500);
  const list = [...rows.values()].map((r) => {
    const best = [...r.all].sort((a, b) => b - a).slice(0, BEST_OF_SEASON);
    return { id: r.id, tours: r.all.length, wins: r.wins, pts: best.reduce((s, x) => s + x, 0) };
  });
  list.sort((x, y) => y.pts - x.pts || y.wins - x.wins || e(y.id) - e(x.id) || y.tours - x.tours || (x.id < y.id ? -1 : 1));
  // Равные очки: одно место на всех (1, 2, 2, 4).
  list.forEach((r, i) => { r.place = i && r.pts === list[i - 1].pts ? list[i - 1].place : i + 1; });
  return list;
}

// Чемпион зала (решение автора 2026-12-10): первый в таблице клуба за сезон.
// Победитель одного турнира: чемпион турнира. seasons: сезоны от новых к старым; первый сезон с таблицей.
export function clubChampion(clubId, seasons, tours, matches, elo = null) {
  for (const s of seasons) {
    const tb = clubSeasonTable(clubId, s, tours, matches, elo);
    if (tb.length) return { id: tb[0].id, pts: tb[0].pts, season: s };
  }
  return null;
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
