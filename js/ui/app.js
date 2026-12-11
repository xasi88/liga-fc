// Лига FC: запуск мини-приложения и переходы между экранами (адрес после #).
// Данные: база Firebase с запасом на телефоне (js/baza.js). Пробные (js/proba.js) только по адресу ?proba.

import { makeProba } from "../proba.js?v=40c28294";
import { buildLiga } from "../calc/liga.js?v=40c28294";
import { bar, nav, title } from "./vid.js?v=40c28294";
import { klub, klubZakryt, kluby } from "./klub.js?v=40c28294";
import { zapustitOtschet } from "./otschet.js?v=40c28294";
import { tablicy } from "./tablicy.js?v=40c28294";
import { lch, turnir, turniry } from "./turniry.js?v=40c28294";
import { achivki, igrok } from "./profil.js?v=40c28294";
import { sravnit } from "./sravnenie.js?v=40c28294";
import { bindStoris, storis } from "./storis.js?v=40c28294";
import { proverkaAchivok } from "./proverka.js?v=40c28294";
import { SOST } from "../sostoyanie.js?v=40c28294";
import { ktoVoshel } from "../vhod.js?v=40c28294";
import { obnovit, vDb, zapas, ZHIVYE } from "../baza.js?v=40c28294";
import { bezIgroka, ekranVhoda } from "./vhod.js?v=40c28294";
import { bindPult, pult } from "./pult.js?v=40c28294";
import { bindSchet, schet } from "./schet.js?v=40c28294";
import { bindNovyi, novyi, probaNovyi, sbrosNovyi, zhrebiyZapisi } from "./novyi.js?v=40c28294";
import { bindZapis } from "./zapis.js?v=40c28294";
import { bindKak, bindVyiti, kakImyaPosle, kakPulta, polosaKak } from "./kak.js?v=40c28294";
import { vklyuchit, vosstanovit } from "../kak.js?v=40c28294";
import { bindLyudi, lyudiPulta, zagruzitLyudey } from "./lyudi.js?v=40c28294";
import { reglament } from "./reglament.js?v=40c28294";
import { bindUstroystvo, blokUstroystva, ekranPerenosa, itogPerenosa } from "./ustroystvo.js?v=40c28294";
import { ozhidanie, zabrat } from "../perenos.js?v=40c28294";
import { ustanovka } from "../ustanovka.js?v=40c28294";

const app = document.getElementById("app");
const menu = document.getElementById("nav");

// Пробные данные только по ?proba. Иначе сразу запас с телефона, потом свежая база.
const PROBA = new URLSearchParams(location.search).has("proba");
SOST.rezhim = PROBA ? "proba" : "baza";
// Пробный режим для снимков пульта и счёта: ?proba&rol=admin (записать в пробном режиме ничего нельзя).
if (PROBA) {
  const r = new URLSearchParams(location.search).get("rol");
  if (["org", "admin", "sudya"].includes(r)) { SOST.rol = r; SOST.klub = r === "org" ? null : "jumma"; }
  if (r === "igrok") SOST.rol = "igrok";
  // Пробные люди для снимка блока «Админы и судьи».
  if (r === "org") SOST.lyudi = [{ id: "u1", role: "admin", club: "jumma", name: "Юсуф", at: "2026-12-10T16:13:55Z" }, { id: "u2", role: "sudya", club: "jumma", name: "Ахмед", player: "p06", at: "2026-12-09T10:00:00Z" }];
  const den = new URLSearchParams(location.search).get("den");
  if (/^\d{4}-\d\d-\d\d$/.test(den || "")) globalThis.LIGA_DEN = den;
}
// Пробный режим для снимков: ?proba&vykl=urus выключает клуб, &udal=p07 удаляет игрока, &udalklub=urus удаляет клуб.
function probaVid(d) {
  const q = new URLSearchParams(location.search), v = q.get("vykl"), u = q.get("udal"), uk = q.get("udalklub");
  d.clubs = d.clubs.map((c) => (c.id === v ? { ...c, off: true } : c.id === uk ? { ...c, arh: true } : c));
  d.players = d.players.map((p) => (p.id === u ? { ...p, arh: true } : p));
}
let Z = PROBA ? null : zapas();
let gotovo = PROBA || Object.keys(Z.clubs).length > 0;
// Модель лиги. В пробном режиме «Смотреть как игрок» подменяет «меня» выбранным игроком.
const sobrat = () => {
  const d = PROBA ? makeProba() : vDb(Z, SOST.igrok);
  if (PROBA && SOST.kak) d.me = SOST.igrok;
  // Выключенные клубы (0.7.0) видит только организатор. «Смотреть как»: как видит выбранная роль.
  d.vse = SOST.rol === "org";
  if (PROBA) probaVid(d);
  return buildLiga(d);
};
let L = sobrat();
if (PROBA && SOST.rol === "igrok") SOST.igrok = L.me;
// Пробный режим для снимков «Смотреть как»: ?proba&rol=org&kak=sudya:jumma или kak=igrok:p06.
if (PROBA && SOST.rol === "org" && new URLSearchParams(location.search).get("kak")) {
  const [kr, kx] = new URLSearchParams(location.search).get("kak").split(":");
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
// открываем главную и убираем эти данные из адреса, чтобы «назад» не вёл на них (плашка «Нет такого экрана»).
const tgAdres = (h) => /^#?\/?tgWebApp|=/.test(h);
if (tgAdres(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#/klub");

// Ошибка на экране (0.5.5): вместо пустого экрана плашка и путь на главную.
function route(ev, sam = false) {
  try {
    risovat(sam);
  } catch (e) {
    console.error(e);
    app.innerHTML = bar() + title("Экран не открылся") + `<p class="sub">Ошибка: ${String(e && e.message || e).replace(/[<&]/g, "")}. Сообщите организатору.</p><a class="btn b1" href="#/klub">На главную</a>`;
    menu.innerHTML = nav("klub");
    if (/^#?\/?klub$/.test(location.hash) || !location.hash) app.querySelector("a.btn").remove();
  }
  if (ev) dogruzit(45000);
}

function risovat(sam) {
  if (tgAdres(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#/klub");
  const parts = (location.hash.replace(/^#\/?/, "") || "klub").split("/").map(decodeURIComponent);
  const [r, a, b, c] = parts;
  const myClub = L.myClub;
  let tab = "klub", html;
  // Клуб выключен или удалён (0.7.0): его экраны, таблица и турниры закрыты.
  const tz = (r === "turnir" || r === "schet") && L.tour(a);
  const zakryt = r === "klub" ? a || SOST.klub || myClub : r === "tablicy" && a === "klub" ? b || myClub
    : tz && tz.kind === "club" ? tz.club : (r === "schet" || r === "novyi") && SOST.rol !== "org" ? SOST.klub : null;
  // Вход на устройстве (0.6.0): человек пришёл из приложения по ссылке бота, вопрос «Это вы?».
  if (SOST.perenos) {
    app.innerHTML = ekranPerenosa();
    menu.innerHTML = nav("profil");
    if (tgNazad) tgNazad.hide();
    return;
  }
  if (!myClub) {
    html = ekranVhoda(gotovo);
    app.innerHTML = html;
    menu.innerHTML = nav(tab);
    return;
  }
  if (zakryt && L.vyklyuchen(zakryt)) { html = klubZakryt(L, zakryt); tab = r === "tablicy" ? "tablicy" : r === "klub" ? "klub" : "turniry"; }
  else switch (r) {
    case "klub": html = klub(L, a || SOST.klub || myClub); break;
    case "kluby": html = kluby(L); break;
    case "tablicy": tab = "tablicy"; html = tablicy(L, a || "liga", b, c); break;
    case "turniry": tab = "turniry"; html = turniry(L); break;
    case "turnir": tab = "turniry"; html = turnir(L, a); break;
    case "lch": tab = "turniry"; html = lch(L); break;
    case "profil": tab = "profil"; html = (L.me ? igrok(L, L.me) : bezIgroka(L)) + blokUstroystva(); break;
    case "igrok": tab = a === L.me ? "profil" : "tablicy"; html = igrok(L, a, a === L.me ? null : "javascript:history.back()"); break;
    case "achivki": tab = "profil"; html = achivki(L, a); break;
    case "sravnit": tab = "profil"; html = sravnit(L, a, b); break;
    case "storis": tab = "profil"; html = storis(L, a, b); break;
    case "proverka": tab = "profil"; html = proverkaAchivok(L, +a || 0); break;
    case "pult": tab = "profil"; html = pult(L, a, { roli: lyudiPulta(L), kak: kakPulta(L) }); break;
    case "reglament": tab = "turniry"; html = reglament(); break;
    case "schet": tab = "profil"; html = schet(L, a); break;
    case "novyi":
      if (a === "new" || a === "cl" || a === "battle") { sbrosNovyi(a === "new" ? null : a); history.replaceState(null, "", "#/novyi"); }
      // Жеребьёвка турнира с записью (0.5.3): мастер с шага «Вид турнира», участники из записи.
      else if (a === "zapis" && L.tour(b)) { zhrebiyZapisi(L.tour(b)); history.replaceState(null, "", "#/novyi"); }
      else if (a && SOST.rezhim === "proba") probaNovyi(L, +a);
      tab = "profil"; html = novyi(L); break;
    default: html = bar() + title("Нет такого экрана") + '<a class="btn b1" href="#/klub">На главную</a>';
  }
  kakImyaPosle(L);
  app.innerHTML = polosaKak() + itogPerenosa() + html;
  SOST.perenosItog = null;
  menu.innerHTML = nav(tab);
  if (!sam) window.scrollTo(0, 0);
  app.onclick = null;
  zapustitOtschet();
  bindZapis(app, CTX);
  if (r === "pult") { bindPult(app, CTX); bindKak(app, CTX); bindLyudi(app, CTX); }
  if (r === "schet") bindSchet(app, CTX, a);
  if (r === "novyi") bindNovyi(app, CTX);
  if (tgNazad) { if (app.querySelector(".bar .back")) tgNazad.show(); else tgNazad.hide(); }
  if (r === "storis") bindStoris(app, L, a, b);
}

// Для экранов с записью (пульт, счёт): свежая модель, запас базы, догрузка после записи.
const CTX = {
  get L() { return L; },
  get Z() { return Z; },
  pokazat: () => route(null, true),
  // «Смотреть как» (0.5.4): роль сменилась, модель собрать заново и открыть экран.
  perestroit(kuda) {
    L = sobrat();
    if (location.hash === kuda) route(); else location.hash = kuda;
  },
  async obnovit() {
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
// Когда: человек вернулся в приложение, перешёл на другой экран, раз в 90 секунд на экране турнира и счёта.
// Читается только изменённое. Человек печатает или открыто окно счёта: экран не трогаем, обновим при переходе.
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
      const zanyat = (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) || app.querySelector(".blk[open] .forma") || app.querySelector('form[data-forma="match"]') || /^#\/?novyi/.test(location.hash);
      if (!zanyat) route(null, true);
    }
  } catch { /* нет связи: человек видит прежние данные */ }
  idet = false;
}
document.addEventListener("visibilitychange", () => dogruzit(20000));
setInterval(() => { if (/^#\/?(turnir|schet)\//.test(location.hash)) dogruzit(90000); }, 30000);

// Отдельное приложение (0.6.0): установка на телефон и вход через Telegram на этом устройстве.
// Ждём ответа Telegram: человек вернулся в приложение или прошло 4 секунды. Ключ пришёл: открыть заново с ролью.
ustanovka(() => { if (/^#\/?profil/.test(location.hash) && !SOST.perenos) route(null, true); }, PROBA);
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
route();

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
