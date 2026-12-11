// Турниры с жеребьёвкой (0.4.0): группы и плей-офф, олимпийка, круговой.
// Турнир хранит только состав и итог жеребьёвки: vid, sostav, gr (группы), posev (сетка олимпийки), krugi.
// Расписание по турам, кто выходит из группы и кто с кем играет дальше: считаем из матчей.
//
// Решения автора (2026-12-10): из группы выходят двое; сильные по Эло разводятся по группам и половинам сетки,
// остальное случай; нечётное число: в туре один отдыхает, в олимпийке сильнейшие проходят первый круг без игры;
// матч за 3-е место и в олимпийке.

import { loser, STAGES, winner } from "./match.js?v=61029884";
import { doPobed, groupTable, seriya } from "./turnir.js?v=61029884";

export const VIDY = {
  gp: ["Группы и плей-офф", "Сначала группы, из каждой выходят двое. Дальше на вылет до финала."],
  olimp: ["Олимпийка", "На вылет с первого матча. Проиграл: выбыл."],
  krug: ["Круговой", "Каждый играет с каждым. Побеждает первый в таблице."],
};
// Битва чемпионов (0.4.2): серия двух чемпионов до 3 побед, не больше 5 матчей. В выборе вида не показывается.
export const BITVA = ["Битва чемпионов", "Серия двух чемпионов залов до 3 побед, не больше 5 матчей."];
export const MIN = { gp: 3, olimp: 2, krug: 2, bitva: 2 };
export const MAX = 32;
export const BUKVY = "ABCDEFGH";
// Этап по числу игроков в раунде сетки.
export const ETAP_SETKI = { 2: "f", 4: "sf", 8: "qf", 16: "r16", 32: "r32" };

// Серии плей-офф (0.8.0): какие этапы есть в турнире и совет автора (до 1/2 один матч, с 1/2 до 2 побед).
export const SERII_SOVET = { sf: 2, "3rd": 2, f: 2 };
export const SERII_VAR = [[1, "1 матч"], [2, "До 2 побед"], [3, "До 3 побед"]];
// Этапы плей-офф по порядку игры. n: участники, grupp: число групп (вид gp).
export function etapySetki(vid, n, grupp = 1) {
  if (vid !== "gp" && vid !== "olimp") return [];
  const P = vid === "gp" ? 2 * grupp : Math.max(2, step2(n));
  const out = [];
  for (let k = P; k >= 2; k /= 2) out.push(ETAP_SETKI[k]);
  // Матч за 3-е место: когда оба полуфинала играются (в олимпийке на троих его нет).
  if (P >= 4 && (vid === "gp" || n >= 4)) out.splice(out.length - 1, 0, "3rd");
  return out;
}
export const etapyTurnira = (t) => etapySetki(t.vid, (t.sostav || []).length, Object.keys(t.gr || {}).length || 1);
// Запись в турнир: только этапы турнира и только серии длиннее одного матча.
export function chistyeSerii(serii, etapy) {
  const out = {};
  for (const e of etapy) if (serii && (serii[e] === 2 || serii[e] === 3)) out[e] = serii[e];
  return out;
}

export const step2 = (n) => { let p = 1; while (p < n) p *= 2; return p; };

export function peremeshat(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Сильные сначала. Равный Эло (новички): порядок случайный.
export function poElo(ids, elo, rnd = Math.random) {
  const e = (id) => (elo && elo.get(id) ? elo.get(id).elo : 1500);
  return peremeshat(ids, rnd).sort((a, b) => e(b) - e(a));
}

// Круговой: метод круга. Туры [{ pary: [[a, b]], otdyh }]. Во втором круге хозяин и гость меняются.
export function krugovoi(ids, krugi = 1) {
  let cur = [...ids];
  if (cur.length % 2) cur.push(null);
  const n = cur.length, tury = [];
  for (let r = 0; r < n - 1; r++) {
    const pary = [];
    let otdyh = null;
    for (let i = 0; i < n / 2; i++) {
      let a = cur[i], b = cur[n - 1 - i];
      if (a === null || b === null) { otdyh = a ?? b; continue; }
      if (r % 2 && i === 0) [a, b] = [b, a];
      pary.push([a, b]);
    }
    tury.push({ pary, otdyh });
    cur = [cur[0], cur[n - 1], ...cur.slice(1, n - 1)];
  }
  const vse = [...tury];
  for (let k = 1; k < krugi; k++) for (const t of tury) vse.push({ pary: t.pary.map(([a, b]) => [b, a]), otdyh: t.otdyh });
  return vse;
}

// Размеры групп: поровну, лишние игроки в первые группы.
export const razmery = (n, G) => Array.from({ length: G }, (_, i) => Math.floor(n / G) + (i < n % G ? 1 : 0));

// Сколько групп можно: 1, 2, 4 или 8, в группе от 3 до 8 игроков. Совет: больше групп (6 → 2×3, 12 → 4×3, 16 → 4×4).
export function variantyGrupp(n) {
  return [1, 2, 4, 8].filter((G) => Math.floor(n / G) >= 3 && Math.ceil(n / G) <= 8);
}
export const sovetGrupp = (n) => variantyGrupp(n).pop() || 1;

// Жеребьёвка групп: первые по Эло (по одному на группу) в разные группы, остальные случайно.
export function zhrebiyGrupp(ids, G, elo, rnd = Math.random) {
  const po = poElo(ids, elo, rnd);
  const bukvy = BUKVY.slice(0, G).split("");
  const gr = Object.fromEntries(bukvy.map((b) => [b, []]));
  peremeshat(po.slice(0, G), rnd).forEach((id, i) => gr[bukvy[i]].push(id));
  const razm = razmery(ids.length, G);
  const sloty = bukvy.flatMap((b, i) => Array(Math.max(0, razm[i] - 1)).fill(b));
  peremeshat(po.slice(G), rnd).forEach((id, i) => gr[sloty[i]].push(id));
  return gr;
}

// Места посева в сетке на P игроков: 1 и 2 в разных половинах, 1-4 в разных четвертях.
export function poryadok(P) {
  let p = [1];
  while (p.length < P) { const m = p.length * 2; p = p.flatMap((s) => [s, m + 1 - s]); }
  return p;
}

// Сетка олимпийки: массив мест длиной 2, 4, 8, 16 или 32, "" там, где соперника нет.
// Сильнейшие по Эло на местах посева, они же проходят первый круг без игры. Остальные случайно.
export function posevOlimp(ids, elo, rnd = Math.random) {
  const n = ids.length, P = Math.max(2, step2(n)), byes = P - n;
  const po = poElo(ids, elo, rnd);
  const k = Math.min(n, Math.max(byes, P >= 8 ? 4 : 2));
  const out = poryadok(P).map((seed) => (seed <= k ? po[seed - 1] : seed > P - byes ? "" : undefined));
  const rest = peremeshat(po.slice(k), rnd);
  let j = 0;
  return out.map((x) => (x === undefined ? rest[j++] : x));
}

// Жеребьёвка по виду турнира: поля для записи в турнир.
export function zhrebiy(vid, ids, { grupp = sovetGrupp(ids.length), krugi = 1 } = {}, elo, rnd = Math.random) {
  if (vid === "gp") return { gr: zhrebiyGrupp(ids, grupp, elo, rnd) };
  if (vid === "olimp") return { posev: posevOlimp(ids, elo, rnd) };
  if (vid === "bitva") return {};
  return { krugi: krugi === 2 ? 2 : 1 };
}

// Группы турнира: { A: [игроки] }. Круговой: одна таблица A.
export function gruppyTurnira(t) {
  if (t.vid === "krug") return { A: t.sostav || [] };
  if (t.vid === "gp") return t.gr || {};
  return {};
}

const nazv = (stage) => (STAGES[stage] || "").replace(" финала", "");

// Полный план турнира из жеребьёвки и сыгранных матчей.
// tury: [{ n, matches: [fx], otdyh: [id] }]; gruppy: { A: { done, table } }; setka: [{ stage, fxs }]; third: fx; lishnie: [матчи].
// fx: { stage, g, a, b, la, lb, m, w, lo, bye }. a или b null: соперник ещё не известен, la/lb подсказка.
// Плей-офф (0.8.0): fx.N до скольких побед, fx.ms матчи серии, fx.pa и fx.pb победы; fx.m есть, когда серия решена.
export function plan(t, ms) {
  const used = new Set();
  const naiti = (stage, g, a, b) => {
    const m = ms.find((x) => !used.has(x) && x.stage === stage && (stage !== "group" || x.g === g)
      && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
    if (m) used.add(m);
    return m || null;
  };
  if (t.vid === "bitva") return { ...planBitvy(t, naiti), lishnie: ms.filter((x) => !used.has(x)) };
  // Серия пары в сетке: матчи по одному, пока у кого-то нет N побед (не больше 2N-1 матчей).
  const igra = (fx) => {
    fx.N = doPobed(t, fx.stage);
    fx.ms = [];
    let s = seriya(fx.ms, fx.N), m;
    while (!s.w && fx.ms.length < 2 * fx.N - 1 && (m = naiti(fx.stage, null, fx.a, fx.b))) { fx.ms.push(m); s = seriya(fx.ms, fx.N); }
    fx.pa = s.wins.get(fx.a) || 0;
    fx.pb = s.wins.get(fx.b) || 0;
    fx.w = s.w;
    fx.lo = s.lo;
    fx.m = fx.N === 1 ? fx.ms[0] || null : s.w ? fx.ms[fx.ms.length - 1] : null;
  };
  const gr = gruppyTurnira(t);
  const krugi = t.vid === "krug" ? t.krugi || 1 : 1;
  const tury = [], gruppy = {};
  for (const g of Object.keys(gr).sort()) {
    let vse = true;
    krugovoi(gr[g], krugi).forEach((r, i) => {
      const tur = tury[i] || (tury[i] = { n: i + 1, matches: [], otdyh: [] });
      for (const [a, b] of r.pary) {
        const m = naiti("group", g, a, b);
        if (!m) vse = false;
        tur.matches.push({ stage: "group", g, a, b, m, w: m ? winner(m) : null });
      }
      if (r.otdyh) tur.otdyh.push(r.otdyh);
    });
    gruppy[g] = { done: vse, table: groupTable(ms.filter((x) => x.stage === "group" && x.g === g), gr[g]) };
  }

  // Порядок игры (0.4.1): никто не играет два матча подряд, если можно иначе; группы чередуются.
  let prev = null;
  for (const tur of tury) {
    const rest = [...tur.matches], out = [];
    while (rest.length) {
      const svob = (fx) => !prev || (fx.a !== prev.a && fx.a !== prev.b && fx.b !== prev.a && fx.b !== prev.b);
      let i = rest.findIndex((fx) => svob(fx) && (!prev || fx.g !== prev.g));
      if (i < 0) i = rest.findIndex(svob);
      if (i < 0) i = 0;
      prev = rest.splice(i, 1)[0];
      out.push(prev);
    }
    tur.matches = out;
  }

  let raund = [];
  if (t.vid === "gp") {
    const G = Object.keys(gr).sort();
    const sl = (k, g) => ({ id: gruppy[g] && gruppy[g].done ? (gruppy[g].table[k - 1] || {}).id || null : null, l: `${k}-й группы ${g}` });
    if (G.length === 1) raund = [[sl(1, G[0]), sl(2, G[0])]];
    else {
      const h1 = [], h2 = [];
      for (let i = 0; i < G.length; i += 2) { h1.push([sl(1, G[i]), sl(2, G[i + 1])]); h2.push([sl(1, G[i + 1]), sl(2, G[i])]); }
      raund = [...h1, ...h2];
    }
  } else if (t.vid === "olimp") {
    const p = t.posev || [];
    for (let i = 0; i < p.length; i += 2) raund.push([{ id: p[i] || null, bye: !p[i] }, { id: p[i + 1] || null, bye: !p[i + 1] }]);
  }

  const setka = [];
  while (raund.length) {
    const stage = ETAP_SETKI[raund.length * 2] || "r32";
    const fxs = raund.map(([x, y]) => {
      const fx = { stage, a: x.id, b: y.id, la: x.l || "", lb: y.l || "", m: null, w: null, lo: null };
      if (x.bye || y.bye) { fx.bye = true; fx.w = x.bye ? y.id : x.id; return fx; }
      fx.N = doPobed(t, stage);
      if (fx.a && fx.b) igra(fx);
      return fx;
    });
    setka.push({ stage, fxs });
    if (fxs.length === 1) break;
    raund = [];
    for (let i = 0; i < fxs.length; i += 2) {
      const sled = (k) => ({ id: fxs[k].w, l: `Победитель ${nazv(stage)} №${k + 1}` });
      raund.push([sled(i), sled(i + 1)]);
    }
  }

  let third = null;
  const sf = setka.find((r) => r.stage === "sf");
  if (sf && !sf.fxs.some((f) => f.bye)) {
    third = { stage: "3rd", a: sf.fxs[0].lo, b: sf.fxs[1].lo, la: "Проигравший 1/2 №1", lb: "Проигравший 1/2 №2", m: null, w: null, N: doPobed(t, "3rd") };
    if (third.a && third.b) igra(third);
  }
  // Номер матча по порядку игры: туры, потом сетка; матч за 3-е место перед финалом.
  let n = 0;
  for (const tur of tury) for (const fx of tur.matches) fx.n = ++n;
  for (const r of setka) {
    if (r.stage === "f" && third) third.n = ++n;
    for (const fx of r.fxs) if (!fx.bye) fx.n = ++n;
  }
  // Лишние (0.5.5): матчи, которым нет места в расписании. Так бывает, когда один матч внесли дважды.
  return { tury, gruppy, setka, third, lishnie: ms.filter((x) => !used.has(x)) };
}

// Битва чемпионов: матчи серии по одному, пока у кого-то нет 3 побед. Гость слева, как на экране битвы.
function planBitvy(t, naiti) {
  const [home, guest] = t.sostav || [];
  const pobedy = new Map(), fxs = [];
  for (let i = 0; i < 5; i++) {
    const m = naiti("b", null, guest, home);
    const fx = { stage: "b", a: guest, b: home, la: "", lb: "", m, w: m ? winner(m) : null, lo: m ? loser(m) : null, n: i + 1 };
    fxs.push(fx);
    if (!m) break;
    pobedy.set(fx.w, (pobedy.get(fx.w) || 0) + 1);
    if (pobedy.get(fx.w) >= 3) break;
  }
  return { tury: [], gruppy: {}, setka: [{ stage: "b", fxs }], third: null };
}

// Порядок этапов: счёт матча нельзя менять, когда сыграны матчи следующего этапа (от него зависят пары).
const ETAP_N = { group: 0, r32: 1, r16: 2, qf: 3, sf: 4, "3rd": 5, f: 5 };
export function mozhnoPravit(m, ms) {
  return !ms.some((x) => x !== m && x.id !== m.id && ETAP_N[x.stage] > ETAP_N[m.stage]);
}

// Все матчи турнира сыграны: финал и матч за 3-е место, круговой: все туры.
export function vseSygrany(p) {
  return p.tury.every((t) => t.matches.every((fx) => fx.m))
    && p.setka.every((r) => r.fxs.every((fx) => fx.bye || fx.m)) && (!p.third || !!p.third.m);
}

// Матчи, которые можно вносить сейчас: оба игрока известны, счёта ещё нет.
export function zhdutSchyota(p) {
  const all = [...p.tury.flatMap((t) => t.matches.map((fx) => ({ ...fx, tur: t.n }))), ...p.setka.flatMap((r) => r.fxs), ...(p.third ? [p.third] : [])]
    .sort((x, y) => (x.n || 0) - (y.n || 0));
  return all.filter((fx) => !fx.bye && fx.a && fx.b && !fx.m);
}
