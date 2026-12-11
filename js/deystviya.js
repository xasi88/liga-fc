// Действия ролей (шаг 3): приглашения, клубы, турниры, игроки, счёт.
// Здесь только решение «кто что может» и сборка записей для базы. Экраны: js/ui/pult.js и js/ui/schet.js.
// Те же права проверяют правила базы (firestore.rules): экран только прячет лишние кнопки.
//
// Спецификация, «Роли» и «Правила игры», п. 6:
//   организатор: всё, во всех клубах, счёт и после закрытия турнира;
//   админ клуба: турниры и игроки своего клуба, вносит и подтверждает счёт, закрывает турнир, зовёт судей;
//   судья клуба: только вносит счёт в открытые турниры своего клуба, счёт ждёт подтверждения админа.

import { STAGES } from "./calc/match.js?v=61029884";

export const SUTKI = 24 * 3600 * 1000;
export const BOT = "ligafc2026bot";

// Короткий случайный код: для приглашений 16 знаков, для документов 10.
export function kod(n = 16) {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => abc[x % abc.length]).join("");
}
// Код документа: сначала время, чтобы по коду шёл порядок записи.
export const novyiId = (p) => p + Date.now().toString(36) + kod(5);

// Ссылка-приглашение. В Telegram открывает мини-приложение сразу с кодом (нужно «Main Mini App» у бота).
// Запасная ссылка ?inv= открывает лигу в браузере: годится для проверки, роль привяжется к браузеру.
export const ssylka = (k) => `https://t.me/${BOT}?startapp=inv_${k}`;
export const ssylkaSait = (k) => `https://ligafc.jumma.site/?inv=${k}`;

// Кто что может. s: { rol, klub }. tour: турнир (для счёта).
export function mozhet(s, chto, tour) {
  const org = s.rol === "org";
  const admin = s.rol === "admin" && !!s.klub;
  const svoi = tour && tour.club === s.klub && tour.kind === "club";
  const otkryt = tour && !tour.closed;
  switch (chto) {
    case "pult": return org || admin || (s.rol === "sudya" && !!s.klub);
    case "klub": case "priglasit-admin": return org;
    case "priglasit-sudya": case "turnir": case "igrok": return org || admin;
    // Запись на турнир (0.5.3): вести запись может админ своего клуба и организатор.
    case "zapis": return !!tour && !!tour.zayavka && (org || (admin && svoi));
    case "schet": return !!tour && (org || ((admin || s.rol === "sudya") && !!s.klub && svoi && otkryt));
    // Жеребьёвка заново: только до первого счёта (решение автора 2026-12-10).
    case "zhrebiy": return !!tour && !!tour.vid && tour.vid !== "krug" && tour.vid !== "bitva" && !(tour.m && tour.m.length) && (org || (admin && svoi && otkryt));
    // Серии плей-офф (0.8.0): до скольких побед играют этап. Этап со счётом экран не меняет.
    case "serii": return !!tour && (tour.vid === "gp" || tour.vid === "olimp") && (org || (admin && svoi && otkryt));
    case "podtverdit": case "zakryt": case "ubrat": return !!tour && (org || (admin && svoi && otkryt));
    // Исправить сыгранный матч (решение автора 2026-12-10): судья тоже, исправление ждёт подтверждения админа.
    case "pravit": return !!tour && (org || ((admin || s.rol === "sudya") && !!s.klub && svoi && otkryt));
    // Исправить имя игрока: третий аргумент здесь игрок ({ club }).
    case "imya": return !!tour && (org || (admin && tour.club === s.klub));
    case "otkryt": return !!tour && org && !!tour.closed;
    // Удалить турнир со всеми матчами (0.4.1): организатор любой, админ открытый турнир своего клуба.
    case "udalit": return !!tour && (org || (admin && svoi && otkryt));
    default: return false;
  }
}

// Проверка матча до записи. Возвращает текст ошибки или null.
// tour: турнир. Этап «Битва чемпионов» (b) только в битве.
export function proverkaMatcha(m, tour) {
  if (!STAGES[m.stage] || (m.stage === "b") !== (!!tour && tour.kind === "battle")) return "Выберите этап.";
  if (m.stage === "group" && !/^[A-H]$/.test(m.g || "")) return "Выберите группу.";
  if (!m.a || !m.b) return "Выберите обоих игроков.";
  if (m.a === m.b) return "Игрок не может играть сам с собой.";
  for (const x of [m.ga, m.gb]) if (!Number.isInteger(x) || x < 0 || x > 99) return "Счёт: целые числа от 0 до 99.";
  if (m.teh && !((m.ga === 3 && m.gb === 0) || (m.ga === 0 && m.gb === 3))) return "Неявка: техническое 0:3.";
  if (m.stage !== "group" && m.ga === m.gb && m.pw !== m.a && m.pw !== m.b) return "Ничья в плей-офф: выберите, кто победил по пенальти.";
  return null;
}

// Матч в том виде, как он лежит в турнире: без пустых полей.
export function chistyiMatch(m) {
  const x = { id: m.id || novyiId("m"), stage: m.stage, a: m.a, b: m.b, ga: m.ga, gb: m.gb };
  if (m.stage === "group") x.g = m.g;
  if (m.stage !== "group" && m.ga === m.gb) x.pw = m.pw;
  if (m.teh) x.teh = true;
  return x;
}

// Записи для базы (js/fb.js, zapis). me: uid вошедшего.

// player (0.5.3): ссылка игроку, по ней профиль привязывается к этому игроку.
export function opsPriglashenie(role, club, me, k = kod(), now = Date.now(), player = null) {
  const data = { role, used: false, until: new Date(now + SUTKI), ot: me };
  if (club) data.club = club;
  if (player) data.player = player;
  return [{ path: "invites/" + k, data, est: false }];
}

// Люди с ролью в клубе (0.5.6): админы и судьи, сначала админы, потом по имени. users: все пользователи.
export function sRolyu(users) {
  return users.filter((u) => u.role === "admin" || u.role === "sudya")
    .sort((a, b) => (a.role === b.role ? String(a.name || "").localeCompare(String(b.name || ""), "ru") : a.role === "admin" ? -1 : 1));
}

// Организатор снимает роль админа или судьи: человек с профилем игрока остаётся игроком, без профиля гость.
export function opsSnyat(u) {
  return [{ path: "users/" + u.id, data: { role: u.player ? "igrok" : "gost", club: null }, chast: true, est: true }];
}

export function opsKlub(id, name, town, order) {
  return [{ path: "clubs/" + id, data: { name, town, order }, est: false }];
}

// Клуб (0.7.0): исправить название и село, выключить (off), удалить и вернуть (del). Только организатор.
// Выключенный клуб: данные целы, клуб, его таблица и турниры не видны никому, кроме организатора.
export function opsKlubPravka(id, data) {
  return [{ path: "clubs/" + id, data, chast: true, est: true }];
}

// Удалить игрока или вернуть (del false). Запись остаётся в базе: имя нужно сыгранным матчам.
export function opsIgrokUdalit(id, del = true) {
  return [{ path: "players/" + id, data: { del }, chast: true, est: true }];
}

// Отвязать профиль игрока от человека: просто игрок становится гостем, админ и судья остаются с ролью.
export function opsOtvyazat(u) {
  return [{ path: "users/" + u.id, data: { player: null, role: u.role === "igrok" ? "gost" : u.role }, chast: true, est: true }];
}

// Ссылки-приглашения, которые ещё никто не принял и срок не вышел. Отмена: ссылка гасится.
export const zhdutSsylki = (invites, now = Date.now()) =>
  invites.filter((i) => !i.used && !i.del && (!i.until || Date.parse(i.until) > now));
export function opsOtmenitSsylku(k) {
  return [{ path: "invites/" + k, data: { used: true, by: "otmena" }, chast: true, est: true }];
}

export function opsIgrok(id, name, club) {
  return [{ path: "players/" + id, data: { name, club }, est: false }];
}

// Исправить имя игрока: только поле name, игрок должен быть в базе.
export function opsImya(id, name) {
  return [{ path: "players/" + id, data: { name }, chast: true, est: true }];
}

// Турнир. С жеребьёвкой (0.4.0): vid (gp, olimp, krug), sostav, и gr, posev или krugi.
// Вид (0.4.2, только организатор): club, league, cl (Лига чемпионов), battle (Битва чемпионов: home, guest, guestClub).
// zayavka (0.5.3): запись открыта, жеребьёвки ещё нет, участники в zapis.
// serii (0.8.0): до скольких побед играют этапы плей-офф, { sf: 2, "3rd": 2, f: 2 }.
const estSerii = (serii) => !!serii && Object.keys(serii).length > 0;
export function opsTurnir(id, { name, club, season, date, kind = "club", vid, sostav, gr, posev, krugi, home, guest, guestClub, zayavka, serii }) {
  const data = { name, club, season, date, kind, m: [] };
  if (zayavka) Object.assign(data, { zayavka: true, zapis: [] });
  if (vid) Object.assign(data, { vid, sostav }, gr ? { gr } : {}, posev ? { posev } : {}, krugi ? { krugi } : {}, estSerii(serii) ? { serii } : {});
  if (kind === "battle") Object.assign(data, { home, guest, guestClub });
  return [{ path: "tours/" + id, data, est: false }];
}

// Жеребьёвка заново: только итог жеребьёвки, турнир без матчей.
// t: время записи турнира (_t): кто-то успел внести счёт, запись отклонится.
export function opsZhrebiy(tourId, z, t) {
  return [{ path: "tours/" + tourId, data: z, chast: true, t }];
}

// Изменить серии плей-офф идущего турнира: поле serii целиком. t: время записи турнира (_t).
export function opsSerii(tourRaw, serii) {
  return [{ path: "tours/" + tourRaw.id, data: { serii: serii || {} }, chast: true, t: tourRaw._t }];
}

// Счёт. Судья: в «ждёт подтверждения» (scores). Админ и организатор: сразу в турнир.
// pravka: судья исправляет сыгранный матч, запись судьи с кодом этого матча могла уже быть (подтверждённая).
export function opsSchet(s, me, tour, m, pravka = false) {
  const x = chistyiMatch(m);
  // Код записи судьи = код матча: после подтверждения матч в турнире получит тот же код.
  const { id, ...bezId } = x;
  if (s.rol === "sudya") return [{ path: "scores/" + id, data: { ...bezId, tour: tour.id, club: tour.club, ot: me }, ...(pravka ? {} : { est: false }) }];
  return [{ path: "tours/" + tour.id, dob: { m: [x] } }];
}

// Админ подтверждает счёт судьи: матч в турнир, запись судьи убрать.
// Исправление судьи (матч с этим кодом уже в турнире): матч заменяется. tourRaw: турнир из базы с _t.
export function opsPodtverdit(score, tourRaw) {
  const { tour, club, ot, upd, del, _t, ...rest } = score;
  const zamena = tourRaw && (tourRaw.m || []).some((x) => x.id === score.id);
  return [
    zamena ? opsSpisok(tourRaw, score.id, rest)[0] : { path: "tours/" + tour, dob: { m: [chistyiMatch(rest)] } },
    { path: "scores/" + score.id, data: { del: true }, chast: true },
  ];
}

export function opsOtklonit(score) {
  return [{ path: "scores/" + score.id, data: { del: true }, chast: true }];
}

// Изменить или убрать подтверждённый матч: весь список матчей турнира заново.
// t: время записи турнира, с которым его читали (_t). Кто-то успел изменить турнир: запись отклонится.
export function opsSpisok(tourRaw, mId, novyi) {
  const m = (tourRaw.m || []).flatMap((x) => (x.id !== mId ? [x] : novyi ? [chistyiMatch({ ...novyi, id: mId })] : []));
  return [{ path: "tours/" + tourRaw.id, data: { m }, chast: true, t: tourRaw._t }];
}

// Удалить турнир: пометка del, телефоны уберут его из запаса, таблицы и рейтинг пересчитаются без его матчей.
// Счёт судьи, который ждал подтверждения в этом турнире, тоже убрать.
export function opsUdalit(tourId, zhdutIds = []) {
  return [{ path: "tours/" + tourId, data: { del: true }, chast: true }, ...zhdutIds.map((id) => ({ path: "scores/" + id, data: { del: true }, chast: true }))];
}

// Запись на турнир (0.5.3). Заявка игрока: код <турнир>_<игрок>.
export function opsZayavka(t, player, me) {
  return [{ path: `zayavki/${t.id}_${player}`, data: { tour: t.id, club: t.club, player, ot: me } }];
}
export function opsZayavkaUbrat(zId) {
  return [{ path: "zayavki/" + zId, data: { del: true }, chast: true }];
}
// Админ принимает заявку или сам добавляет игрока (и из другого клуба).
export function opsZapisat(tourId, player, zId = null) {
  return [{ path: "tours/" + tourId, dob: { zapis: [player] } }, ...(zId ? opsZayavkaUbrat(zId) : [])];
}
export function opsVypisat(tourRaw, player) {
  return [{ path: "tours/" + tourRaw.id, data: { zapis: (tourRaw.zapis || []).filter((x) => x !== player) }, chast: true, t: tourRaw._t }];
}
// Жеребьёвка турнира с записью: участники и сетка в тот же турнир, запись закрыта.
export function opsZhrebiyZapisi(tourRaw, { vid, sostav, gr, posev, krugi, serii }) {
  const data = { vid, sostav, zayavka: false };
  if (gr) data.gr = gr;
  if (posev) data.posev = posev;
  if (krugi) data.krugi = krugi;
  if (estSerii(serii)) data.serii = serii;
  return [{ path: "tours/" + tourRaw.id, data, chast: true, t: tourRaw._t }];
}

export function opsZakryt(tourId, closed = true) {
  return [{ path: "tours/" + tourId, data: { closed }, chast: true }];
}
