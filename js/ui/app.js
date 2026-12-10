// Лига FC: запуск мини-приложения и переходы между экранами (адрес после #).
// Данные: база Firebase с запасом на телефоне (js/baza.js). Пробные (js/proba.js) только по адресу ?proba.

import { makeProba } from "../proba.js?v=425c6f16";
import { buildLiga } from "../calc/liga.js?v=425c6f16";
import { bar, nav, title } from "./vid.js?v=425c6f16";
import { bindKlub, klub, kluby } from "./klub.js?v=425c6f16";
import { tablicy } from "./tablicy.js?v=425c6f16";
import { lch, turnir, turniry } from "./turniry.js?v=425c6f16";
import { achivki, igrok } from "./profil.js?v=425c6f16";
import { sravnit } from "./sravnenie.js?v=425c6f16";
import { bindStoris, storis } from "./storis.js?v=425c6f16";
import { proverkaAchivok } from "./proverka.js?v=425c6f16";
import { SOST } from "../sostoyanie.js?v=425c6f16";
import { ktoVoshel } from "../vhod.js?v=425c6f16";
import { obnovit, vDb, zapas } from "../baza.js?v=425c6f16";
import { bezIgroka, ekranVhoda } from "./vhod.js?v=425c6f16";
import { bindPult, pult } from "./pult.js?v=425c6f16";
import { bindSchet, schet } from "./schet.js?v=425c6f16";
import { bindNovyi, novyi, probaNovyi, sbrosNovyi } from "./novyi.js?v=425c6f16";

const app = document.getElementById("app");
const menu = document.getElementById("nav");

// Пробные данные только по ?proba. Иначе сразу запас с телефона, потом свежая база.
const PROBA = new URLSearchParams(location.search).has("proba");
SOST.rezhim = PROBA ? "proba" : "baza";
// Пробный режим для снимков пульта и счёта: ?proba&rol=admin (записать в пробном режиме ничего нельзя).
if (PROBA) {
  const r = new URLSearchParams(location.search).get("rol");
  if (["org", "admin", "sudya"].includes(r)) { SOST.rol = r; SOST.klub = r === "org" ? null : "jumma"; }
}
let Z = PROBA ? null : zapas();
let gotovo = PROBA || Object.keys(Z.clubs).length > 0;
let L = buildLiga(PROBA ? makeProba() : vDb(Z, SOST.igrok));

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

function route(ev, sam = false) {
  if (tgAdres(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#/klub");
  const parts = (location.hash.replace(/^#\/?/, "") || "klub").split("/").map(decodeURIComponent);
  const [r, a, b, c] = parts;
  const myClub = L.myClub;
  let tab = "klub", html;
  if (!myClub) {
    html = ekranVhoda(gotovo);
    app.innerHTML = html;
    menu.innerHTML = nav(tab);
    return;
  }
  switch (r) {
    case "klub": html = klub(L, a || myClub); break;
    case "kluby": html = kluby(L); break;
    case "tablicy": tab = "tablicy"; html = tablicy(L, a || "liga", b, c); break;
    case "turniry": tab = "turniry"; html = turniry(L); break;
    case "turnir": tab = "turniry"; html = turnir(L, a); break;
    case "lch": tab = "turniry"; html = lch(L); break;
    case "profil": tab = "profil"; html = L.me ? igrok(L, L.me) : bezIgroka(L); break;
    case "igrok": tab = a === L.me ? "profil" : "tablicy"; html = igrok(L, a, a === L.me ? null : "javascript:history.back()"); break;
    case "achivki": tab = "profil"; html = achivki(L, a); break;
    case "sravnit": tab = "profil"; html = sravnit(L, a, b); break;
    case "storis": tab = "profil"; html = storis(L, a); break;
    case "proverka": tab = "profil"; html = proverkaAchivok(L, +a || 0); break;
    case "pult": tab = "profil"; html = pult(L); break;
    case "schet": tab = "profil"; html = schet(L, a); break;
    case "novyi":
      if (a === "new" || a === "cl" || a === "battle") { sbrosNovyi(a === "new" ? null : a); history.replaceState(null, "", "#/novyi"); }
      else if (a && SOST.rezhim === "proba") probaNovyi(L, +a);
      tab = "profil"; html = novyi(L); break;
    default: html = bar() + title("Нет такого экрана") + '<a class="btn b1" href="#/klub">На главную</a>';
  }
  app.innerHTML = html;
  menu.innerHTML = nav(tab);
  if (!sam) window.scrollTo(0, 0);
  app.onclick = null;
  bindKlub(app);
  if (r === "pult") bindPult(app, CTX);
  if (r === "schet") bindSchet(app, CTX, a);
  if (r === "novyi") bindNovyi(app, CTX);
  if (tgNazad) { if (app.querySelector(".bar .back")) tgNazad.show(); else tgNazad.hide(); }
  if (r === "storis") bindStoris(app, L, a);
}

// Для экранов с записью (пульт, счёт): свежая модель, запас базы, догрузка после записи.
const CTX = {
  get L() { return L; },
  get Z() { return Z; },
  pokazat: () => route(null, true),
  async obnovit() {
    try {
      const { z } = await obnovit(Z);
      Z = z;
      L = buildLiga(vDb(Z, SOST.igrok));
    } catch (e) {
      SOST.oshibka = "база недоступна (" + e.message + ")";
    }
    route(null, true);
  },
};

window.addEventListener("hashchange", route);
route();

// Кто вошёл (роль по приглашению) и свежая база. Пока идёт сеть, человек видит запас.
async function zapusk() {
  if (PROBA) return;
  await ktoVoshel();
  if (SOST.priglashenie || SOST.igrok || SOST.rol !== "gost") {
    L = buildLiga(vDb(Z, SOST.igrok));
    route();
  }
  try {
    const { z, n } = await obnovit(Z);
    Z = z;
    if (n || !gotovo) {
      gotovo = true;
      L = buildLiga(vDb(Z, SOST.igrok));
      route();
    }
  } catch (e) {
    SOST.oshibka = "база недоступна (" + e.message + ")";
    gotovo = true;
    route();
  }
}
zapusk();
