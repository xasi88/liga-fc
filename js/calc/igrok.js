// Статистика игрока, паутинка и общий рейтинг карточки. Всё считается из матчей.
// Блоки карточки и веса рейтинга: спецификация, «Статистика и ачивки» (утверждено 2026-12-07).

import { byTime, goals, plays, result, winner } from "./match.js?v=98140023";
import { battleResult, isFinished, placements, podium, POINTS, stageRank, tourMatches } from "./turnir.js?v=98140023";

// Веса общего рейтинга (сумма 1).
export const WEIGHTS = { res: 0.30, form: 0.20, atk: 0.15, def: 0.15, stab: 0.10, tours: 0.10 };
export const AXES = [
  ["atk", "Атака"], ["def", "Защита"], ["res", "Результат"],
  ["tours", "Турниры"], ["form", "Форма"], ["stab", "Стабильн."],
];
export const MIN_MATCHES = 5;

const clamp = (x) => Math.max(30, Math.min(99, Math.round(x)));

// Общий рейтинг: взвешенная сумма шести цифр паутинки, до целого.
export function overall(sp) {
  let s = 0;
  for (const k of Object.keys(WEIGHTS)) s += WEIGHTS[k] * sp[k];
  return Math.round(s);
}

function streaks(rs) {
  let bw = 0, bu = 0, w = 0, u = 0;
  for (const r of rs) {
    w = r === "w" ? w + 1 : 0;
    u = r !== "l" ? u + 1 : 0;
    bw = Math.max(bw, w); bu = Math.max(bu, u);
  }
  let cur = 0;
  const last = rs[rs.length - 1];
  for (let i = rs.length - 1; i >= 0 && rs[i] === last; i--) cur++;
  return { bestWin: bw, bestUnbeaten: bu, current: last ? { r: last, n: cur } : null };
}

function sd(xs) {
  if (xs.length < 2) return 0;
  const m = xs.reduce((s, x) => s + x, 0) / xs.length;
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) * (x - m), 0) / xs.length);
}

// Паутинка 30-99 по каждой оси. Меньше 5 матчей: оси всё равно считаются, карточка помечает «мало матчей».
export function spider(my, tourPts) {
  const n = my.length || 1;
  let gf = 0, ga = 0;
  const pts = [], diffs = [];
  for (const m of my) {
    const [f, a] = goals(m.m, m.pid);
    gf += f; ga += a; diffs.push(f - a);
    pts.push(m.r === "w" ? 3 : m.r === "d" ? 1 : 0);
  }
  const last10 = pts.slice(-10);
  const winPct = my.filter((x) => x.r === "w").length / n;
  const avgTour = tourPts.length ? tourPts.reduce((s, x) => s + x, 0) / tourPts.length : 0;
  return {
    atk: clamp(30 + (gf / n) * 18),
    def: clamp(99 - (ga / n) * 20),
    res: clamp(30 + winPct * 75),
    tours: clamp(30 + avgTour * 0.75),
    form: clamp(30 + (last10.reduce((s, x) => s + x, 0) / (3 * (last10.length || 1))) * 69),
    stab: clamp(99 - sd(diffs) * 18),
  };
}

// Полная статистика игрока. ctx: { tours, matches, clubs, elo, eloRank, playersById }.
export function playerStats(pid, ctx) {
  // Неявка (техническое 0:3) в личную статистику не идёт (решение автора 2026-12-10, 0.5.5): только в таблицу турнира.
  const all = ctx.matches.filter((m) => plays(m, pid) && !m.teh).sort(byTime);
  const my = all.map((m) => ({ m, pid, r: result(m, pid) }));
  const rs = my.map((x) => x.r);
  const w = rs.filter((r) => r === "w").length, d = rs.filter((r) => r === "d").length;
  let gf = 0, ga = 0, clean = 0, big = null;
  const clubsPlayed = new Map();
  for (const x of my) {
    const [f, a] = goals(x.m, pid);
    gf += f; ga += a;
    if (a === 0) clean++;
    if (f > a && (!big || f - a > big.f - big.a || (f - a === big.f - big.a && f > big.f))) big = { f, a, m: x.m };
    const c = clubsPlayed.get(x.m.club) || { p: 0, w: 0 };
    c.p++; if (x.r === "w") c.w++;
    clubsPlayed.set(x.m.club, c);
  }

  // Турниры: места, очки, чемпион зала, Лига чемпионов, Битва чемпионов.
  const tr = { played: 0, p1: 0, p2: 0, p3: 0, finals: 0, sf: 0, qf: 0, best: null };
  const cl = { n: 0, best: null, wins: 0 };
  const battle = { p: 0, w: 0, trophies: [] };
  const tourPts = [];
  for (const t of ctx.tours) {
    const ms = tourMatches(t.id, ctx.matches);
    if (!ms.some((m) => plays(m, pid))) continue;
    if (t.kind === "battle") {
      battle.p++;
      const res = battleResult(ms);
      if (res.winner === pid) { battle.w++; battle.trophies.push({ club: t.club, date: t.date }); }
      continue;
    }
    if (!isFinished(ms, t)) continue;
    const st = placements(ms, t).get(pid);
    const pod = podium(ms, t);
    if (t.kind === "cl") {
      cl.n++;
      if (st === "win") cl.wins++;
      if (!cl.best || stageRank(st) > stageRank(cl.best)) cl.best = st;
      continue;
    }
    tr.played++;
    if (pod[1] === pid) tr.p1++;
    if (pod[2] === pid) tr.p2++;
    if (pod[3] === pid) tr.p3++;
    if (st === "win" || st === "final") tr.finals++;
    if (stageRank(st) >= stageRank("sf")) tr.sf++;
    if (stageRank(st) >= stageRank("qf")) tr.qf++;
    if (!tr.best || stageRank(st) > stageRank(tr.best)) tr.best = st;
    // Для паутинки очки турнира лиги приводим к шкале турнира клуба.
    tourPts.push(t.kind === "league" ? POINTS.league[st] / 2 : POINTS.club[st]);
  }

  let bestClub = null;
  for (const [club, c] of clubsPlayed) {
    if (c.p >= 3 && (!bestClub || c.w / c.p > bestClub.pct)) bestClub = { club, pct: c.w / c.p };
  }

  const e = ctx.elo.get(pid);
  const sp = spider(my, tourPts);
  const seasons = new Set(ctx.tours.filter((t) => tourMatches(t.id, ctx.matches).some((m) => plays(m, pid))).map((t) => t.season));
  return {
    id: pid,
    main: { elo: e ? e.elo : 1500, best: e ? e.best : 1500, rank: ctx.eloRank.get(pid) || null, seasons: seasons.size },
    matches: { p: my.length, w, d, l: my.length - w - d, pct: my.length ? Math.round((w / my.length) * 100) : 0, form: rs.slice(-10) },
    goals: { gf, ga, diff: gf - ga, avg: my.length ? Math.round((gf / my.length) * 10) / 10 : 0, clean, big },
    series: streaks(rs),
    tours: tr,
    // Флаги (2026-12-10): сезоны, где игрок закончил первым в таблице зала.
    champ: { n: (ctx.tituly && ctx.tituly.get(pid) || []).length, clubs: [...new Set((ctx.tituly && ctx.tituly.get(pid) || []).map((x) => x.club))], list: ctx.tituly && ctx.tituly.get(pid) || [] },
    battle,
    cl,
    geo: { clubs: clubsPlayed.size, best: bestClub ? bestClub.club : null },
    spider: sp,
    rating: overall(sp),
    few: my.length < MIN_MATCHES,
  };
}

// Личные встречи двух игроков.
export function headToHead(a, b, matches) {
  const ms = matches.filter((m) => plays(m, a) && plays(m, b) && !m.teh).sort(byTime);
  let wa = 0, wb = 0, dr = 0, ga = 0, gb = 0;
  for (const m of ms) {
    const r = result(m, a);
    if (r === "w") wa++; else if (r === "l") wb++; else dr++;
    const [f, x] = goals(m, a);
    ga += f; gb += x;
  }
  return { ms, wa, wb, dr, ga, gb, lastWinner: ms.length ? winner(ms[ms.length - 1]) : null };
}
