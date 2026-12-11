// Пробные данные для каркаса v0.1. Всё выдумано, кроме названия клуба Jumma.
// Генератор с постоянным зерном: при каждом открытии одни и те же игроки и счёт.
// В этапе 2 этот файл заменит база: формат клубов, игроков, турниров и матчей тот же.

const SEED = 20261207;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CLUBS = [
  { id: "jumma", name: "Jumma", town: "Валерик" },
  { id: "arena", name: "Арена", town: "Урус-Мартан", proba: true },
  { id: "pult", name: "Пульт", town: "Ачхой-Мартан", proba: true },
];

const NAMES = [
  ["Ахмед Д.", "jumma"], ["Ислам М.", "jumma"], ["Рамзан А.", "jumma"], ["Мансур Х.", "jumma"],
  ["Билал С.", "jumma"], ["Адам Т.", "jumma"], ["Хамзат Б.", "jumma"], ["Муса К.", "jumma"],
  ["Магомед Э.", "arena"], ["Юсуп Г.", "arena"], ["Ибрагим Р.", "arena"], ["Саид-Эми Л.", "arena"],
  ["Алихан З.", "arena"], ["Абдулла В.", "arena"],
  ["Умар Ш.", "pult"], ["Зелимхан О.", "pult"], ["Тимур Н.", "pult"], ["Дени Ю.", "pult"],
  ["Ризван Ц.", "pult"], ["Арби П.", "pult"],
];

export const SEASONS = [
  { id: "2026-osen", name: "Осень 2026", from: "2026-09-01", to: "2026-11-30" },
  { id: "2026-zima", name: "Зима 2026", from: "2026-12-01", to: "2027-02-28" },
];

// Профиль, который в каркасе считается «моим», пока нет входа через Telegram.
export const ME = "p06";

function poisson(r, lambda) {
  const L = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= r(); } while (p > L && k < 12);
  return k - 1;
}

function addDays(date, n) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

import { krugovoi, zhrebiyGrupp } from "./calc/setka.js?v=98140023";

export function makeProba() {
  const r = rng(SEED);
  const players = NAMES.map(([name, club], i) => ({ id: "p" + String(i + 1).padStart(2, "0"), name, club, skill: 0.65 + r() * 0.9 }));
  const skill = new Map(players.map((p) => [p.id, p.skill]));
  const tours = [];
  const matches = [];
  let n = 0;

  const play = (t, a, b, stage, g, ko) => {
    const sa = skill.get(a), sb = skill.get(b);
    const ga = poisson(r, Math.min(3.6, 1.35 * sa / sb)), gb = poisson(r, Math.min(3.6, 1.35 * sb / sa));
    const m = { id: "m" + ++n, n, t: t.id, date: t.date, club: t.club, kind: t.kind, stage, g, a, b, ga, gb };
    if (ko && ga === gb) m.pw = r() < sa / (sa + sb) ? a : b;
    matches.push(m);
    return m;
  };
  const win = (m) => (m.ga > m.gb ? m.a : m.gb > m.ga ? m.b : m.pw);
  const lose = (m) => (win(m) === m.a ? m.b : m.a);

  const standings = (ms, ids) => {
    const row = new Map(ids.map((id) => [id, { id, pts: 0, gd: 0, gf: 0 }]));
    for (const m of ms) {
      const A = row.get(m.a), Bx = row.get(m.b);
      A.gf += m.ga; Bx.gf += m.gb; A.gd += m.ga - m.gb; Bx.gd += m.gb - m.ga;
      if (m.ga > m.gb) A.pts += 3; else if (m.gb > m.ga) Bx.pts += 3; else { A.pts++; Bx.pts++; }
    }
    return [...row.values()].sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || (x.id < y.id ? -1 : 1)).map((x) => x.id);
  };
  const roundRobin = (t, ids, g) => {
    const ms = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) ms.push(play(t, ids[i], ids[j], "group", g));
    return standings(ms, ids);
  };
  const shuffle = (xs) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const knockout = (t, pairs) => pairs.map(([a, b]) => play(t, a, b, "", null, true));

  // Группы по 4, первые двое дальше. 2 группы: полуфиналы. 4 группы: четвертьфиналы.
  const runTour = (t, ids) => {
    const G = "ABCD".slice(0, ids.length / 4).split("");
    const tables = G.map((g, i) => roundRobin(t, ids.slice(i * 4, i * 4 + 4), g));
    let semis;
    if (G.length === 4) {
      const qf = knockout(t, [[tables[0][0], tables[1][1]], [tables[1][0], tables[0][1]], [tables[2][0], tables[3][1]], [tables[3][0], tables[2][1]]]);
      qf.forEach((m) => { m.stage = "qf"; });
      semis = [[win(qf[0]), win(qf[2])], [win(qf[1]), win(qf[3])]];
    } else {
      semis = [[tables[0][0], tables[1][1]], [tables[1][0], tables[0][1]]];
    }
    const sf = knockout(t, semis);
    sf.forEach((m) => { m.stage = "sf"; });
    play(t, lose(sf[0]), lose(sf[1]), "3rd", null, true);
    play(t, win(sf[0]), win(sf[1]), "f", null, true);
  };

  const pick = (club, k) => {
    const home = shuffle(players.filter((p) => p.club === club)).slice(0, k - 2);
    const guests = shuffle(players.filter((p) => p.club !== club)).slice(0, k - home.length);
    return shuffle([...home, ...guests].map((p) => p.id));
  };

  // Осень: 7 турниров в каждом клубе, в таблицу идут 6 лучших.
  const clubDay = { jumma: 0, arena: 1, pult: 2 };
  for (let w = 0; w < 7; w++) {
    for (const c of CLUBS) {
      const t = { id: `t-${c.id}-o${w + 1}`, name: `Кубок ${c.name} №${w + 1}`, club: c.id, kind: "club", season: "2026-osen", date: addDays("2026-09-05", w * 12 + clubDay[c.id]) };
      tours.push(t);
      runTour(t, pick(c.id, 8));
    }
  }
  // Турнир лиги: 16 игроков, 4 группы, четвертьфиналы.
  const lt = { id: "t-liga-o", name: "Кубок Лиги FC", club: "arena", kind: "league", season: "2026-osen", date: "2026-11-21" };
  tours.push(lt);
  runTour(lt, shuffle(players.map((p) => p.id)).slice(0, 16));

  const finalOf = (tid) => win(matches.find((m) => m.t === tid && m.stage === "f"));

  // Лига чемпионов осени: чемпионы залов, хозяин Jumma. Группа, потом финал первых двух.
  const champs = [...new Set(CLUBS.map((c) => finalOf(`t-${c.id}-o7`)))];
  const cl = { id: "t-lch-o", name: "Лига чемпионов", club: "jumma", kind: "cl", season: "2026-osen", date: "2026-11-29" };
  tours.push(cl);
  const top = champs.length > 2 ? roundRobin(cl, champs, "A") : champs;
  play(cl, top[0], top[1], "f", null, true);

  // Битва чемпионов: чемпион Арены едет в Jumma. Серия до 3 побед.
  // В битве встречаются два чемпиона залов: чемпион Jumma и чемпион другого зала (последний турнир осени).
  const host = finalOf("t-jumma-o7");
  const guestClub = ["pult", "arena"].find((c) => finalOf(`t-${c}-o7`) !== host);
  const guest = finalOf(`t-${guestClub}-o7`);
  const bt = { id: "t-bitva-1", name: "Битва чемпионов", club: "jumma", kind: "battle", season: "2026-zima", date: "2026-12-03", home: host, guest, guestClub };
  tours.push(bt);
  const wins = { [host]: 0, [guest]: 0 };
  while (wins[host] < 3 && wins[guest] < 3) wins[win(play(bt, guest, host, "b", null, true))]++;

  // Зима: первый турнир каждого клуба сыгран, следующий открыт для записи.
  for (const c of CLUBS) {
    const t = { id: `t-${c.id}-z1`, name: `Зимний кубок ${c.name}`, club: c.id, kind: "club", season: "2026-zima", date: addDays("2026-12-04", clubDay[c.id]) };
    tours.push(t);
    runTour(t, pick(c.id, 8));
    // Запись открыта (0.5.3): записаны первые игроки клуба, без случайных чисел.
    const zapis = players.filter((p) => p.club === c.id).slice(0, 3 + clubDay[c.id]).map((p) => p.id);
    tours.push({ id: `t-${c.id}-z2`, name: `Кубок ${c.name}, декабрь`, club: c.id, kind: "club", season: "2026-zima", date: addDays("2026-12-13", clubDay[c.id]), time: "18:00", open: true, zayavka: true, zapis, signed: zapis.length });
  }
  // Турнир с жеребьёвкой (0.4.0): группы и плей-офф, сыграны два тура из трёх.
  const ids = pick("jumma", 8);
  const gt = { id: "t-jumma-zh", name: "Кубок жеребьёвки", club: "jumma", kind: "club", season: "2026-zima", date: "2026-12-10", vid: "gp", sostav: ids, gr: zhrebiyGrupp(ids, 2, null, r) };
  tours.push(gt);
  for (const g of Object.keys(gt.gr)) krugovoi(gt.gr[g]).slice(0, 2).forEach((tur) => tur.pary.forEach(([a, b]) => play(gt, a, b, "group", g)));
  // Серии плей-офф (0.8.0): олимпийка на четверых, с 1/2 до 2 побед. Первая пара сыграла 3 матча, вторая один.
  const si = ["p01", "p02", "p03", "p04"];
  const st = { id: "t-jumma-ser", name: "Кубок серий", club: "jumma", kind: "club", season: "2026-zima", date: "2026-12-11", vid: "olimp", sostav: si, posev: si, serii: { sf: 2, "3rd": 2, f: 2 } };
  tours.push(st);
  [[si[0], si[1], 2, 1], [si[0], si[1], 0, 1], [si[0], si[1], 3, 3], [si[2], si[3], 1, 2]].forEach(([a, b, ga, gb]) => {
    const m = { id: "m" + ++n, n, t: st.id, date: st.date, club: st.club, kind: st.kind, stage: "sf", a, b, ga, gb };
    if (ga === gb) m.pw = a;
    matches.push(m);
  });
  // Счёт судьи, который ждёт подтверждения админа: для снимков экрана «Счёт турнира».
  const pending = [{ id: "s-proba", tour: "t-jumma-z1", club: "jumma", stage: "group", g: "A", a: "p01", b: "p02", ga: 2, gb: 1, ot: "proba" }];
  // Заявка игрока другого клуба ждёт админа Jumma.
  const zayavki = [{ id: "t-jumma-z2_" + players.find((p) => p.club !== "jumma").id, tour: "t-jumma-z2", club: "jumma", player: players.find((p) => p.club !== "jumma").id }];
  return { clubs: CLUBS, players, tours, matches, seasons: SEASONS, pending, zayavki, me: ME };
}
