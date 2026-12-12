// Лига FC: запуск приложения и переходы между экранами (адрес после #).
// Данные: база Firebase с запасом на телефоне (js/baza.js). Пробная лига (js/proba-baza.js) только по адресу ?proba:
// в ней всё работает как в настоящей, но запись идёт в память вкладки.

import { buildLiga } from "../calc/liga.js?v=4a4fc587";
import { bar, nav, title } from "./vid.js?v=4a4fc587";
import { glavnaya } from "./glavnaya.js?v=4a4fc587";
import { klubZakryt, kluby } from "./klub.js?v=4a4fc587";
import { zapustitOtschet } from "./otschet.js?v=4a4fc587";
import { reiting, posleReitinga } from "./reiting.js?v=4a4fc587";
import { lch, turniry } from "./turniry.js?v=4a4fc587";
import { bindTurnir, turnir } from "./turnir.js?v=4a4fc587";
import { achivki, igrok, ya } from "./profil.js?v=4a4fc587";
import { sravnit } from "./sravnenie.js?v=4a4fc587";
import { bindStoris, storis } from "./storis.js?v=4a4fc587";
import { proverkaAchivok } from "./proverka.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { ktoVoshel } from "../vhod.js?v=4a4fc587";
import { obnovit, vDb, zapas, ZHIVYE } from "../baza.js?v=4a4fc587";
import { podmenitZapis } from "../fb.js?v=4a4fc587";
import { probaZapas, probaZapis } from "../proba-baza.js?v=4a4fc587";
import { ME } from "../proba.js?v=4a4fc587";
import { klubSeychas, ktoYa, probnyeKlyuchi, vybranKlub, vybratKlub, zakreplen } from "../moi.js?v=4a4fc587";
import { ekranVhoda } from "./vhod.js?v=4a4fc587";
import { bindPult, pult } from "./pult.js?v=4a4fc587";
import { bindSchet, schet } from "./schet.js?v=4a4fc587";
import { bindNovyi, novyi, probaNovyi, sbrosNovyi, zhrebiyZapisi } from "./novyi.js?v=4a4fc587";
import { bindZapis } from "./zapis.js?v=4a4fc587";
import { bindKak, bindVyiti, kakImyaPosle, kakPulta, polosaKak } from "./kak.js?v=4a4fc587";
import { vklyuchit, vosstanovit } from "../kak.js?v=4a4fc587";
import { bindLyudi, lyudiPulta, zagruzitLyudey } from "./lyudi.js?v=4a4fc587";
import { reglament } from "./reglament.js?v=4a4fc587";
import { bindUstroystvo, ekranPerenosa, itogPerenosa } from "./ustroystvo.js?v=4a4fc587";
import { ozhidanie, zabrat } from "../perenos.js?v=4a4fc587";
import { ustanovka } from "../ustanovka.js?v=4a4fc587";
import { bindVybor } from "./vybor.js?v=4a4fc587";
import { otkryta } from "./sheet.js?v=4a4fc587";

const app = document.getElementById("app");
const menu = document.getElementById("nav");
const Q = new URLSearchParams(location.search);

// Пробная лига только по ?proba. Иначе сразу запас с телефона, потом свежая база.
const PROBA = Q.has("proba");
SOST.rezhim = PROBA ? "proba" : "baza";
if (PROBA) {
  probnyeKlyuchi();
  // Роль в пробной лиге: ?proba&rol=org|admin|sudya. Запись идёт в память вкладки.
  const r = Q.get("rol");
  if (["org", "admin", "sudya"].includes(r)) { SOST.rol = r; SOST.klub = r === "org" ? null : "jumma"; }
  // Пробные люди для блока «Админы и судьи».
  if (r === "org") SOST.lyudi = [{ id: "u1", role: "admin", club: "jumma", name: "Юсуф", at: "2026-12-10T16:13:55Z" }, { id: "u2", role: "sudya", club: "jumma", name: "Ахмед", player: "p06", at: "2026-12-09T10:00:00Z" }];
  const den = Q.get("den");
  if (/^\d{4}-\d\d-\d\d$/.test(den || "")) globalThis.LIGA_DEN = den;
}
// Пробная лига для снимков: &vykl=urus выключает клуб, &udal=p07 удаляет игрока, &udalklub=urus удаляет клуб.
function probaVid(d) {
  const v = Q.get("vykl"), u = Q.get("udal"), uk = Q.get("udalklub");
  d.clubs = d.clubs.map((c) => (c.id === v ? { ...c, off: true } : c.id === uk ? { ...c, arh: true } : c));
  d.players = d.players.map((p) => (p.id === u ? { ...p, arh: true } : p));
}
let Z = PROBA ? probaZapas() : zapas();
if (PROBA) podmenitZapis((ops) => probaZapis(Z, ops));
let gotovo = PROBA || Object.keys(Z.clubs).length > 0;

// Модель лиги. «Я»: игрок, которого человек выбрал на этом устройстве (js/moi.js), иначе профиль из Telegram.
// В пробной лиге без выбора «я» это пробный игрок; &bezmenya: никого, как у нового гостя.
const sobrat = () => {
  const d = vDb(Z, null);
  const zapasnoi = PROBA ? (Q.has("bezmenya") ? null : ME) : SOST.igrok;
  d.me = SOST.kak ? SOST.igrok : ktoYa(d.players, zakreplen(), zapasnoi);
  // Выключенные клубы (0.7.0) видит только организатор. «Смотреть как»: как видит выбранная роль.
  d.vse = SOST.rol === "org";
  if (PROBA) probaVid(d);
  return buildLiga(d);
};
let L = sobrat();
// Пробная лига для снимков «Смотреть как»: ?proba&rol=org&kak=sudya:jumma или kak=igrok:p06.
if (PROBA && SOST.rol === "org" && Q.get("kak")) {
  const [kr, kx] = Q.get("kak").split(":");
  const p = L.player(kx);
  vklyuchit(kr, kx, kx, p ? p.club : null);
  L = sobrat();
}

// Внутри Telegram: развернуть на весь экран. Вне Telegram ничего не делает.
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }
// Кнопка «Назад» Telegram (0.4.1): делает то же, что стрелка в шапке экрана. Нет стрелки: кнопки нет.
const tgNazad = tg && tg.BackButton && tg.isVersionAtLeast && tg.isVersionAtLeast("6.1") ? tg.BackButton : null;
if (tgNazad) tgNazad.onClick(() => { const s = document.querySelector("#app .bar .back"); if (s) s.click(); });

// Telegram при запуске кладёт свои данные в адрес после # (#tgWebAppData=...). Это не экран:
// открываем главную и убираем эти данные из адреса, чтобы «назад» не вёл на них.
const tgAdres = (h) => /^#?\/?tgWebApp|=/.test(h);
const naGlavnuyu = () => history.replaceState(history.state, "", location.pathname + location.search + "#/glavnaya");
if (tgAdres(location.hash)) naGlavnuyu();

// Клуб, который человек смотрит: выбран в шапке, иначе клуб роли, иначе клуб «моего» игрока.
const klubVida = () => klubSeychas(L.db.clubs, { vybran: vybranKlub(), rolKlub: SOST.klub, igrokKlub: L.me && L.player(L.me) ? L.player(L.me).club : null });

// Ошибка на экране (0.5.5): вместо пустого экрана плашка и путь на главную.
function route(ev, sam = false) {
  try {
    risovat(sam);
  } catch (e) {
    console.error(e);
    app.innerHTML = bar() + title("Экран не открылся") + `<p class="sub">Ошибка: ${String(e && e.message || e).replace(/[<&]/g, "")}. Сообщите организатору.</p><a class="btn b1" href="#/glavnaya">На главную</a>`;
    menu.innerHTML = nav("glavnaya");
    if (/^#?\/?(glavnaya)?$/.test(location.hash)) app.querySelector("a.btn").remove();
  }
  if (ev) dogruzit(45000);
}

// Сколько переходов между экранами было в этом запуске: есть ли куда вернуться кнопкой «назад».
let shagov = 0;
window.addEventListener("hashchange", () => { shagov++; });

// Старые адреса (до 1.0.0) ведут на новые экраны: ссылки из канала и закладки не ломаются.
const STARYE = { klub: "glavnaya", tablicy: "reiting", profil: "ya" };

function risovat(sam) {
  if (tgAdres(location.hash)) naGlavnuyu();
  const parts = (location.hash.replace(/^#\/?/, "") || "glavnaya").split("/").map(decodeURIComponent);
  let [r, a, b, c] = parts;
  // #/klub/<клуб>: человек выбрал клуб по ссылке. Запомнить и открыть главную.
  if (r === "klub" && a && L.club(a)) { vybratKlub(a); a = undefined; }
  r = STARYE[r] || r;
  const kv = klubVida();
  const vk = kv && L.club(kv);
  SOST.vidKlub = vk ? { id: vk.id, name: vk.name, town: vk.town } : null;
  let tab = "glavnaya", html;
  const tz = (r === "turnir" || r === "schet") && L.tour(a);
  // Клуб выключен или удалён (0.7.0): его главная, таблица и турниры закрыты.
  const zakryt = r === "glavnaya" ? kv : r === "reiting" && a === "klub" ? b || kv
    : tz && tz.kind === "club" ? tz.club : r === "novyi" && SOST.rol !== "org" ? SOST.klub : null;
  // Вход на устройстве (0.6.0): человек пришёл из приложения по ссылке бота, вопрос «Это вы?».
  if (SOST.perenos) {
    app.innerHTML = ekranPerenosa();
    menu.innerHTML = nav("ya");
    if (tgNazad) tgNazad.hide();
    return;
  }
  // Клубов нет: база грузится или лига пустая. Пульт, профиль и регламент открываются и без клубов.
  if (!kv && !["pult", "ya", "reglament"].includes(r)) {
    app.innerHTML = ekranVhoda(gotovo);
    menu.innerHTML = nav(tab);
    return;
  }
  if (zakryt && L.vyklyuchen(zakryt)) { html = klubZakryt(L, zakryt); tab = r === "reiting" ? "reiting" : r === "glavnaya" ? "glavnaya" : "turniry"; }
  else switch (r) {
    case "glavnaya": html = glavnaya(L, kv); break;
    case "kluby": html = kluby(L, kv); break;
    case "reiting": tab = "reiting"; html = reiting(L, kv, a, b, c); break;
    case "turniry": tab = "turniry"; html = turniry(L, kv, a); break;
    case "turnir": tab = "turniry"; html = turnir(L, a, b); break;
    case "lch": tab = "turniry"; html = lch(L); break;
    case "ya": tab = "ya"; html = ya(L, kv); break;
    case "igrok": tab = a === L.me ? "ya" : "reiting"; html = igrok(L, a, "#/reiting"); break;
    case "achivki": tab = "ya"; html = achivki(L, a); break;
    case "sravnit": tab = "ya"; html = sravnit(L, a, b); break;
    case "storis": tab = "ya"; html = storis(L, a, b); break;
    case "proverka": tab = "ya"; html = proverkaAchivok(L, +a || 0); break;
    case "pult": tab = "pult"; html = pult(L, a, { roli: lyudiPulta(L), kak: kakPulta(L) }); break;
    case "reglament": tab = "turniry"; html = reglament(); break;
    // Старый экран счёта остался для турниров без жеребьёвки (до 0.4.0). Остальные ведёт экран турнира.
    case "schet":
      if (tz && tz.vid) { history.replaceState(history.state, "", "#/turnir/" + encodeURIComponent(a)); html = turnir(L, a); r = "turnir"; tab = "turniry"; } else { tab = "pult"; html = schet(L, a); }
      break;
    case "novyi":
      if (a === "new" || a === "cl" || a === "battle") { sbrosNovyi(a === "new" ? null : a); history.replaceState(history.state, "", "#/novyi"); }
      // Жеребьёвка турнира с записью (0.5.3): мастер с шага «Вид турнира», участники из записи.
      else if (a === "zapis" && L.tour(b)) { zhrebiyZapisi(L.tour(b)); history.replaceState(history.state, "", "#/novyi"); }
      else if (a && PROBA) probaNovyi(L, +a);
      tab = "pult"; html = novyi(L); break;
    default: html = bar("#/glavnaya") + title("Нет такого экрана") + '<a class="btn b1" href="#/glavnaya">На главную</a>';
  }
  kakImyaPosle(L);
  app.innerHTML = polosaKak() + itogPerenosa() + html;
  SOST.perenosItog = null;
  menu.innerHTML = nav(tab);
  if (!sam) window.scrollTo(0, 0);
  app.onclick = null;
  app.onchange = null;
  zapustitOtschet();
  bindZapis(app, CTX);
  if (r === "pult") { bindPult(app, CTX); bindKak(app, CTX); bindLyudi(app, CTX); }
  if (r === "schet") bindSchet(app, CTX, a);
  if (r === "turnir") bindTurnir(app, CTX, a);
  if (r === "novyi") bindNovyi(app, CTX);
  if (r === "reiting") posleReitinga(app, sam);
  // Карточку игрока открывают отовсюду: стрелка возвращает туда, откуда пришли. Открыли по ссылке: в рейтинг.
  const strelka = r === "igrok" && shagov && app.querySelector(".bar .back");
  if (strelka) strelka.addEventListener("click", (ev) => { ev.preventDefault(); history.back(); });
  if (tgNazad) { if (app.querySelector(".bar .back")) tgNazad.show(); else tgNazad.hide(); }
  if (r === "storis") bindStoris(app, L, a, b);
}

// Для экранов с записью (пульт, турнир): свежая модель, запас базы, догрузка после записи.
const CTX = {
  get L() { return L; },
  get Z() { return Z; },
  pokazat: () => route(null, true),
  // Сменился «я» или клуб в шапке: собрать модель заново и показать тот же экран.
  zanovo() { L = sobrat(); route(null, true); },
  // «Смотреть как» (0.5.4): роль сменилась, модель собрать заново и открыть экран.
  perestroit(kuda) {
    L = sobrat();
    if (location.hash === kuda) route(); else location.hash = kuda;
  },
  async obnovit() {
    if (PROBA) { L = sobrat(); return route(null, true); }
    try {
      const { z } = await obnovit(Z);
      Z = z;
      svezhee = Date.now();
      L = sobrat();
    } catch (e) {
      SOST.oshibka = "база недоступна (" + e.message + ")";
    }
    route(null, true);
  },
};

// Тихая догрузка (0.5.5): счёт судьи и новые матчи приходят сами, лигу не надо открывать заново.
// Когда: человек вернулся в приложение, перешёл на другой экран, раз в 90 секунд на экране турнира.
// Читается только изменённое. Человек печатает или открыта шторка: экран не трогаем, обновим при переходе.
let svezhee = Date.now(), idet = false;
async function dogruzit(neChashche) {
  if (PROBA || idet || !gotovo || document.hidden || Date.now() - svezhee < neChashche) return;
  idet = true;
  try {
    const { z, n } = await obnovit(Z, ZHIVYE);
    Z = z;
    svezhee = Date.now();
    SOST.oshibka = null;
    if (n) {
      L = sobrat();
      const a = document.activeElement;
      const zanyat = otkryta() || (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) || app.querySelector(".blk[open] .forma") || app.querySelector('form[data-forma="match"]') || /^#\/?novyi/.test(location.hash);
      if (!zanyat) route(null, true);
    }
  } catch { /* нет связи: человек видит прежние данные */ }
  idet = false;
}
document.addEventListener("visibilitychange", () => dogruzit(20000));
setInterval(() => { if (/^#\/?(turnir|schet|glavnaya)(\/|$)/.test(location.hash) || !location.hash) dogruzit(90000); }, 30000);

// Отдельное приложение (0.6.0): установка на телефон и вход через Telegram на этом устройстве.
// Ждём ответа Telegram: человек вернулся в приложение или прошло 4 секунды. Ключ пришёл: открыть заново с ролью.
ustanovka(() => { if (/^#\/?(ya|profil)/.test(location.hash) && !SOST.perenos) route(null, true); }, PROBA);
bindUstroystvo(app, CTX);
let beru = false;
async function zhdatVhod() {
  if (PROBA || beru || document.hidden || !ozhidanie()) return;
  beru = true;
  if (await zabrat().catch(() => false)) location.reload();
  beru = false;
}
document.addEventListener("visibilitychange", zhdatVhod);
setInterval(zhdatVhod, 4000);

window.addEventListener("hashchange", route);
bindVyiti(CTX);
bindVybor(CTX);
route();
// Снимки шторок (только пробная лига): &avto=<селектор> нажимает кнопку после открытия экрана.
if (PROBA && Q.get("avto")) setTimeout(() => { const k = document.querySelector(Q.get("avto")); if (k) k.click(); }, 400);

// Кто вошёл (роль по приглашению) и свежая база. Пока идёт сеть, человек видит запас.
async function zapusk() {
  if (PROBA) return;
  await zabrat().catch(() => false);
  await ktoVoshel();
  // Организатор: кто принял ссылки админов и судей (блок «Админы и судьи» в пульте).
  const lyudi = SOST.rol === "org" ? zagruzitLyudey() : null;
  vosstanovit();
  if (SOST.priglashenie || SOST.perenos || SOST.igrok || SOST.rol !== "gost") {
    L = sobrat();
    route();
  }
  try {
    const { z, n } = await obnovit(Z);
    Z = z;
    if (n || !gotovo) {
      gotovo = true;
      L = sobrat();
      route();
    }
    if (lyudi) { await lyudi; if (/^#\/?pult/.test(location.hash)) route(null, true); }
  } catch (e) {
    SOST.oshibka = "база недоступна (" + e.message + ")";
    gotovo = true;
    route();
  }
}
zapusk();
