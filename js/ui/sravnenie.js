// Сравнение двух игроков: личные встречи, блоки карточки рядом, паутинки друг на друге.

import { bar, esc, icon, title } from "./vid.js?v=40c28294";
import { radar } from "./karta.js?v=40c28294";
import { headToHead } from "../calc/igrok.js?v=40c28294";
import { earned } from "../calc/achivki.js?v=40c28294";

export function sravnit(L, a, b) {
  if (!L.player(a)) return bar() + '<div class="empty">Игрок не найден</div>';
  if (!b || !L.player(b) || a === b) return pick(L, a);
  const A = L.stats(a), B = L.stats(b);
  const pa = L.player(a), pb = L.player(b);
  const hh = headToHead(a, b, L.db.matches);
  let h = bar(`#/igrok/${a}`) + title("Сравнение");
  h += `<div class="cmp-head"><div class="card"><div class="rt"><b class="num">${A.rating}</b></div><div class="nm">${esc(pa.name)}</div></div>
    <div class="card"><div class="rt"><b class="num">${B.rating}</b></div><div class="nm">${esc(pb.name)}</div></div></div>`;
  h += `<div class="pan"><div class="lbl">Личные встречи: ${hh.ms.length}</div>` + (hh.ms.length
    ? line(hh.wa, "Победы", hh.wb) + line(hh.dr, "Ничьи", hh.dr, true) + line(hh.ga, "Голы", hh.gb)
    : '<p class="sub" style="margin:0">Ещё не встречались</p>') + "</div>";
  h += `<div class="pan"><div class="lbl">Паутинки: салатовая ${esc(pa.name)}, золотая ${esc(pb.name)}</div>${radar(A.spider, B.spider)}</div>`;
  const rows = [
    ["Эло", A.main.elo, B.main.elo], ["Место в лиге", A.main.rank, B.main.rank, true],
    ["Матчи", A.matches.p, B.matches.p], ["Процент побед", A.matches.pct, B.matches.pct],
    ["Забито за матч", A.goals.avg, B.goals.avg], ["Сухие матчи", A.goals.clean, B.goals.clean],
    ["Лучшая серия", A.series.bestWin, B.series.bestWin], ["Турниры", A.tours.played, B.tours.played],
    ["Титулы", A.tours.p1, B.tours.p1], ["Финалы", A.tours.finals, B.tours.finals],
    ["Чемпион зала", A.champ.n, B.champ.n], ["Победы в Битвах", A.battle.w, B.battle.w],
    ["Залов, где играл", A.geo.clubs, B.geo.clubs], ["Ачивки", earned(L.ach(a)).length, earned(L.ach(b)).length],
  ];
  h += `<div class="pan">${rows.map(([n, x, y, less]) => line(x, n, y, false, less)).join("")}</div>`;
  // Картинка сравнения (0.5.4): экран #/storis/a/b, там «Поделиться».
  h += `<div class="btns"><a class="btn b1" href="#/storis/${a}/${b}">${icon("share", 20)}Поделиться сравнением</a>
    <a class="btn b2" href="#/sravnit/${a}">${icon("vs", 20)}Выбрать другого</a></div>`;
  return h;
}

// Строка сравнения. Лучшее значение салатовое. less: лучше меньшее (место в лиге).
function line(x, name, y, same, less) {
  const better = (u, v) => !same && u !== v && (less ? u < v : u > v);
  const f = (v) => String(v ?? "-").replace(".", ",");
  return `<div class="cmp"><b class="${better(x, y) ? "up" : ""}">${f(x)}</b><span>${esc(name)}</span><b class="${better(y, x) ? "up" : ""}">${f(y)}</b></div>`;
}

function pick(L, a) {
  const list = L.eloTable.filter((r) => r.id !== a);
  return bar(`#/igrok/${a}`) + title("С кем сравнить", L.player(a).name) +
    `<div class="pick">${list.map((r) => `<a href="#/sravnit/${a}/${r.id}"><span>${esc(L.player(r.id).name)} <small class="sub">${esc(L.club(L.player(r.id).club).name)}</small></span><b class="num">${r.elo}</b></a>`).join("")}</div>`;
}
