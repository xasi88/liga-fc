// Ачивки: значок и дата получения. Уровень (бронза, серебро, золото) меняет цвет обводки,
// новый значок не добавляется (спецификация, «Как ачивки видны на экране»).
// Считаются из матчей: новая ачивка здесь сразу учитывает все старые матчи.

import { byTime, goals, plays, result } from "./match.js?v=3cf6d78c";
import { battleResult, isFinished, placements, tourMatches } from "./turnir.js?v=3cf6d78c";

const B = "bronze", S = "silver", G = "gold";

// metric: какой счётчик смотрим. levels: порог и уровень.
export const ACHIVKI = [
  { id: "debut", name: "Дебют", desc: "Первый турнир", icon: "flag", metric: "tours", levels: [[1, B]] },
  { id: "titul1", name: "Первый титул", desc: "Первая победа в турнире", icon: "cup", metric: "titles", levels: [[1, S]] },
  { id: "tituly", name: "Коллекционер", desc: "Титулы: 3, 10, 25", icon: "cups", metric: "titles", levels: [[3, B], [10, S], [25, G]] },
  { id: "final1", name: "Финалист", desc: "Первый финал", icon: "medal", metric: "finals", levels: [[1, B]] },
  { id: "veteran", name: "Ветеран", desc: "Матчи: 25, 50, 100", icon: "pad", metric: "matches", levels: [[25, B], [50, S], [100, G]] },
  { id: "bomb", name: "Бомбардир", desc: "Голы: 25, 50, 100", icon: "ball", metric: "goals", levels: [[25, B], [50, S], [100, G]] },
  { id: "seriya", name: "Серия", desc: "Побед подряд: 3, 5, 10", icon: "bolt", metric: "streak", levels: [[3, B], [5, S], [10, G]] },
  { id: "suhar", name: "Сухарь", desc: "Сухие матчи: 5, 10, 25", icon: "shield", metric: "clean", levels: [[5, B], [10, S], [25, G]] },
  { id: "razgrom", name: "Разгром", desc: "Победы с разницей 5: 1, 3, 10", icon: "hammer", metric: "routs", levels: [[1, B], [3, S], [10, G]] },
  { id: "chempion", name: "Чемпион зала", desc: "Первое место в таблице зала за сезон: 1, 3, 5", icon: "crown", metric: "clubTitles", levels: [[1, B], [3, S], [5, G]] },
  { id: "pokoritel", name: "Покоритель", desc: "Победа в Битве чемпионов", icon: "castle", metric: "battles", levels: [[1, G]] },
  { id: "put", name: "Путешественник", desc: "Играл в залах: 2, 3, 5", icon: "pin", metric: "clubs", levels: [[2, B], [3, S], [5, G]] },
  { id: "lch", name: "Лига чемпионов", desc: "Участие в Лиге чемпионов", icon: "ring", metric: "cl", levels: [[1, S]] },
  { id: "lchwin", name: "Король лиги", desc: "Победа в Лиге чемпионов", icon: "crown", metric: "clWins", levels: [[1, G]] },
];

export const LEVEL_NAMES = { bronze: "Бронза", silver: "Серебро", gold: "Золото" };

// События игрока по времени: матчи и концы турниров.
function events(pid, tours, matches) {
  const ev = [];
  // Неявка (техническое 0:3) в счётчики матчей, голов и серий не идёт (0.5.5).
  for (const m of matches) if (plays(m, pid) && !m.teh) ev.push({ date: m.date, n: m.n, type: "m", m });
  for (const t of tours) {
    const ms = tourMatches(t.id, matches);
    if (!ms.some((m) => plays(m, pid))) continue;
    const last = ms[ms.length - 1];
    if (t.kind === "battle") {
      const r = battleResult(ms);
      if (r.winner) ev.push({ date: last.date, n: last.n + 0.5, type: "battle", won: r.winner === pid });
      continue;
    }
    if (!isFinished(ms, t)) continue;
    ev.push({ date: last.date, n: last.n + 0.5, type: "t", t, st: placements(ms, t).get(pid) });
  }
  return ev.sort(byTime);
}

// Итог: [{ def, level (0 если нет), tier, date, value }]. Порядок как в ACHIVKI.
// tituly: [{ club, season, date }] сезоны, где игрок закончил первым в таблице зала (js/calc/liga.js).
export function achievements(pid, tours, matches, tituly = []) {
  const c = { tours: 0, titles: 0, finals: 0, matches: 0, goals: 0, streak: 0, clean: 0, routs: 0, clubTitles: 0, battles: 0, clubs: 0, cl: 0, clWins: 0 };
  let run = 0;
  const seen = new Set();
  const got = new Map(ACHIVKI.map((a) => [a.id, { level: 0, date: null }]));
  const check = (date) => {
    for (const a of ACHIVKI) {
      const g = got.get(a.id);
      while (g.level < a.levels.length && c[a.metric] >= a.levels[g.level][0]) { g.level++; g.date = date; }
    }
  };
  const ev = [...events(pid, tours, matches), ...tituly.map((x) => ({ date: x.date, n: 1e12, type: "sezon" }))].sort(byTime);
  for (const e of ev) {
    if (e.type === "m") {
      const [f, a] = goals(e.m, pid);
      const r = result(e.m, pid);
      c.matches++; c.goals += f;
      if (a === 0) c.clean++;
      if (f - a >= 5) c.routs++;
      run = r === "w" ? run + 1 : 0;
      c.streak = Math.max(c.streak, run);
      seen.add(e.m.club); c.clubs = seen.size;
    } else if (e.type === "sezon") {
      c.clubTitles++;
    } else if (e.type === "battle") {
      if (e.won) c.battles++;
    } else if (e.t.kind === "cl") {
      c.cl++;
      if (e.st === "win") c.clWins++;
    } else {
      c.tours++;
      if (e.st === "win" || e.st === "final") c.finals++;
      if (e.st === "win") c.titles++;
    }
    check(e.date);
  }
  return ACHIVKI.map((def) => {
    const g = got.get(def.id);
    return { def, level: g.level, tier: g.level ? def.levels[g.level - 1][1] : null, date: g.date, value: c[def.metric] };
  });
}

// Полученные, новые сначала.
export function earned(list) {
  return list.filter((x) => x.level > 0).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
