// Лига FC: запуск мини-приложения и переходы между экранами (адрес после #).
// Данные пока пробные (js/proba.js). В этапе 2: вход через Telegram и база.

import { makeProba } from "../proba.js?v=e2037e09";
import { buildLiga } from "../calc/liga.js?v=e2037e09";
import { bar, nav, title } from "./vid.js?v=e2037e09";
import { bindKlub, klub, kluby } from "./klub.js?v=e2037e09";
import { tablicy } from "./tablicy.js?v=e2037e09";
import { lch, turnir, turniry } from "./turniry.js?v=e2037e09";
import { achivki, igrok } from "./profil.js?v=e2037e09";
import { sravnit } from "./sravnenie.js?v=e2037e09";
import { bindStoris, storis } from "./storis.js?v=e2037e09";
import { proverkaAchivok } from "./proverka.js?v=e2037e09";

const L = buildLiga(makeProba());
const app = document.getElementById("app");
const menu = document.getElementById("nav");

// Внутри Telegram: развернуть на весь экран. Вне Telegram ничего не делает.
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }

function route() {
  const parts = (location.hash.replace(/^#\/?/, "") || "klub").split("/").map(decodeURIComponent);
  const [r, a, b, c] = parts;
  const myClub = L.player(L.me).club;
  let tab = "klub", html;
  switch (r) {
    case "klub": html = klub(L, a || myClub); break;
    case "kluby": html = kluby(L); break;
    case "tablicy": tab = "tablicy"; html = tablicy(L, a || "liga", b, c); break;
    case "turniry": tab = "turniry"; html = turniry(L); break;
    case "turnir": tab = "turniry"; html = turnir(L, a); break;
    case "lch": tab = "turniry"; html = lch(L); break;
    case "profil": tab = "profil"; html = igrok(L, L.me); break;
    case "igrok": tab = a === L.me ? "profil" : "tablicy"; html = igrok(L, a, a === L.me ? null : "javascript:history.back()"); break;
    case "achivki": tab = "profil"; html = achivki(L, a); break;
    case "sravnit": tab = "profil"; html = sravnit(L, a, b); break;
    case "storis": tab = "profil"; html = storis(L, a); break;
    case "proverka": tab = "profil"; html = proverkaAchivok(L, +a || 0); break;
    default: html = bar() + title("Нет такого экрана") + '<a class="btn b1" href="#/klub">На главную</a>';
  }
  app.innerHTML = html;
  menu.innerHTML = nav(tab);
  window.scrollTo(0, 0);
  bindKlub(app);
  if (r === "storis") bindStoris(app, L, a);
}

window.addEventListener("hashchange", route);
route();
