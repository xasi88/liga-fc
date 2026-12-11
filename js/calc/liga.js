// Модель лиги: из клубов, игроков, турниров и матчей собирает всё, что показывают экраны.
// Источник данных: база Firebase (js/baza.js) или пробные данные (js/proba.js). Формат один.

import { computeElo } from "./elo.js?v=40c28294";
import { playerStats } from "./igrok.js?v=40c28294";
import { achievements } from "./achivki.js?v=40c28294";
import { segodnyaMestnoe, sezonPoDate, vseSezony } from "./sezony.js?v=40c28294";
import { clubChampion, clubSeasonTable, isFinished, tourMatches } from "./turnir.js?v=40c28294";

export function buildLiga(db, segodnya = segodnyaMestnoe()) {
  // Сезоны по календарю (0.4.5): сезон турнира по его дате, записанные в базе сезоны не нужны.
  const full = { ...db, tours: db.tours.map((t) => (t.date ? { ...t, season: sezonPoDate(t.date).id } : t)), seasons: vseSezony(db.tours.map((t) => t.date), segodnya) };
  const playersById = new Map(full.players.map((p) => [p.id, p]));
  const clubsById = new Map(full.clubs.map((c) => [c.id, c]));
  const toursById = new Map(full.tours.map((t) => [t.id, t]));
  const elo = computeElo(full.matches);

  // Видимость (0.7.0). Расчёты идут по всем данным (full): Эло и статистика не меняются.
  // Экраны берут db: без удалённых клубов и игроков (arh) и без выключенных клубов (off).
  // Выключенный клуб видит только организатор (db.vse).
  // Удалённый клуб игроков не уносит (решение автора 2026-12-11): игрок пропадает, только когда удалят его самого.
  const udal = new Set(full.clubs.filter((c) => c.arh).map((c) => c.id));
  const skryt = new Set(full.clubs.filter((c) => c.arh || (c.off && !full.vse)).map((c) => c.id));
  db = { ...full,
    clubs: full.clubs.filter((c) => !skryt.has(c.id)),
    tours: full.tours.filter((t) => !(t.kind === "club" && skryt.has(t.club))),
    players: full.players.filter((p) => !p.arh) };
  const udalennye = { clubs: full.clubs.filter((c) => c.arh), players: full.players.filter((p) => p.arh) };
  // Игроки, чей клуб удалён: в пульте организатора блок «Без клуба».
  const bezKluba = db.players.filter((p) => udal.has(p.club));

  // Общая таблица лиги: все игроки с матчами, по Эло.
  const eloTable = db.players
    .filter((p) => elo.has(p.id))
    .map((p) => ({ id: p.id, elo: elo.get(p.id).elo, p: elo.get(p.id).history.length }))
    .sort((a, b) => b.elo - a.elo || (a.id < b.id ? -1 : 1));
  eloTable.forEach((r, i) => { r.place = i && r.elo === eloTable[i - 1].elo ? eloTable[i - 1].place : i + 1; });
  const eloRank = new Map(eloTable.map((r) => [r.id, r.place]));

  // Флаги в профиле (решение автора 2026-12-10): кто закончил сезон первым в таблице зала.
  // Только законченные сезоны. Над залом флагов нет, Битва даёт только ачивку.
  const tituly = new Map();
  for (const s of db.seasons) {
    if (s.to >= segodnya) continue;
    for (const c of full.clubs) {
      const tb = clubSeasonTable(c.id, s.id, full.tours, full.matches, elo);
      if (!tb.length) continue;
      if (!tituly.has(tb[0].id)) tituly.set(tb[0].id, []);
      tituly.get(tb[0].id).push({ club: c.id, season: s.id, name: s.name, date: s.to });
    }
  }

  const ctx = { tours: full.tours, matches: full.matches, clubs: full.clubs, elo, eloRank, playersById, tituly };
  const statsCache = new Map();
  const achCache = new Map();

  // Текущий сезон: по сегодняшней дате.
  const sezon = sezonPoDate(segodnya);
  const currentSeason = sezon.id;
  // Сезоны от данного к старым (для чемпиона и тройки).
  const sezonyNazad = (from) => db.seasons.filter((s) => s.from <= from).map((s) => s.id).reverse();
  const mePlayer = db.me ? playersById.get(db.me) : null;
  // Клуб «по умолчанию» для экранов: домашний клуб игрока, иначе первый клуб лиги.
  const myClub = mePlayer ? mePlayer.club : db.clubs.length ? db.clubs[0].id : null;

  return {
    db, playersById, clubsById, toursById, elo, eloTable, eloRank, tituly, currentSeason, sezon,
    me: db.me, myClub, udalennye, bezKluba,
    // Клуб выключен или удалён: его экраны закрыты.
    vyklyuchen: (id) => skryt.has(id),
    player: (id) => playersById.get(id),
    club: (id) => clubsById.get(id),
    tour: (id) => toursById.get(id),
    matchesOf: (tid) => tourMatches(tid, db.matches),
    finished: (tid) => isFinished(tourMatches(tid, db.matches), toursById.get(tid)),
    stats(id) {
      if (!statsCache.has(id)) statsCache.set(id, playerStats(id, ctx));
      return statsCache.get(id);
    },
    ach(id) {
      if (!achCache.has(id)) achCache.set(id, achievements(id, full.tours, full.matches, tituly.get(id) || []));
      return achCache.get(id);
    },
    clubTable: (clubId, season) => clubSeasonTable(clubId, season, full.tours, full.matches, elo),
    // Чемпион зала: первый в таблице текущего сезона, в начале сезона: прошлого.
    champion: (clubId) => clubChampion(clubId, sezonyNazad(sezon.from), full.tours, full.matches, elo),
    // Лига чемпионов (решение автора 2026-12-10): 1-3 места таблицы каждого клуба. Равные очки на 3-м месте: проходят все.
    // Сезон: сезон даты турнира; там ещё нет таблиц: прошлый сезон.
    troyki(date) {
      const sd = sezonPoDate(date);
      const est = (s) => db.clubs.some((c) => clubSeasonTable(c.id, s, full.tours, full.matches, elo).length);
      const s = sezonyNazad(sd.from).find(est) || sd.id;
      return { season: db.seasons.find((x) => x.id === s) || sezonPoDate(date),
        kluby: db.clubs.map((c) => ({ club: c, ids: clubSeasonTable(c.id, s, full.tours, full.matches, elo).filter((r) => r.place <= 3).map((r) => r.id) })) };
    },
    // Все игроки клуба, и без матчей тоже (только что добавленные): по имени, Эло у тех, кто играл.
    clubPlayers: (clubId) => db.players.filter((p) => p.club === clubId)
      .map((p) => ({ id: p.id, name: p.name, elo: elo.has(p.id) ? elo.get(p.id).elo : null }))
      .sort((a, b) => a.name.localeCompare(b.name, "ru")),
    // Ближайший открытый турнир клуба.
    nextTour: (clubId) => db.tours.filter((t) => t.club === clubId && t.open).sort((a, b) => (a.date < b.date ? -1 : 1))[0] || null,
    // Сезоны, в которых у клуба есть законченные турниры, новые сначала.
    seasonsOf: (clubId) => db.seasons.filter((s) => full.tours.some((t) => t.club === clubId && t.season === s.id && t.kind === "club" && isFinished(tourMatches(t.id, db.matches), t))).reverse(),
  };
}
