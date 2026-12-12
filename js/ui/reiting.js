// Экран «Рейтинг» (1.0.0): таблица зала за сезон (6 лучших турниров) и общая таблица лиги по Эло.
// Клуб берётся из шапки. Кнопка-прицел в шапке ведёт к моей строке и подсвечивает её (как в Jumma TT).

import { bar, esc, icon, placeClass, slovo } from "./vid.js?v=4a4fc587";
import { BEST_OF_SEASON } from "../calc/turnir.js?v=4a4fc587";

export const HEAD = '<div class="r h"><span>#</span><span>Игрок</span><span class="t">Турниры</span><span class="t">Очки</span></div>';

// Строка таблицы зала. Гость из другого клуба: под именем его клуб.
export function row(L, r) {
  const p = L.player(r.id);
  if (!p) return "";
  const guest = r.club && p.club !== r.club && L.club(p.club);
  return `<a class="r ${r.id === L.me ? "me" : ""}" href="#/igrok/${esc(r.id)}"><span class="p ${placeClass(r.place)}">${r.place}</span>
    <span class="nm">${esc(p.name)}${guest ? `<small>${esc(L.club(p.club).name)}</small>` : ""}</span><span class="t">${r.tours}</span><span class="o">${r.pts}</span></a>`;
}

const cel = (est) => (est ? `<button class="kn-ic" type="button" data-cel aria-label="К моей строке">${icon("cel")}</button>` : "");
const vkladki = (liga, c) => `<div class="seg"><a class="${liga ? "" : "on"}" href="#/reiting">${esc(c ? c.name : "Клуб")}</a><a class="${liga ? "on" : ""}" href="#/reiting/liga">Вся лига</a></div>`;

export function reiting(L, kv, mode, clubId, seasonId) {
  const c = L.club(mode === "klub" && L.club(clubId) ? clubId : kv);
  if (mode === "liga") return liga(L, c);
  const seasons = L.seasonsOf(c.id);
  const season = seasons.find((s) => s.id === seasonId) || seasons[0];
  const tbl = season ? L.clubTable(c.id, season.id) : [];
  let h = bar(null, cel(tbl.some((r) => r.id === L.me))) + vkladki(false, c);
  if (seasons.length > 1) {
    h += `<div class="chips">${seasons.map((s) => `<a class="chip ${s.id === season.id ? "on" : ""}" href="#/reiting/klub/${esc(c.id)}/${esc(s.id)}">${esc(s.name)}</a>`).join("")}</div>`;
  }
  if (!season) h += '<div class="empty">В этом клубе ещё нет законченных турниров. Таблица появится после первого.</div>';
  else {
    h += `<div class="stage">Таблица зала<small>${esc(season.name.toLowerCase())}</small></div><div class="list">${HEAD}${tbl.map((r) => row(L, { ...r, club: c.id })).join("")}</div>`;
    h += `<p class="sub" style="margin-top:var(--s4)">Очки за ${BEST_OF_SEASON} лучших турниров сезона. Победа 100, финал 70, полуфинал 45, четвертьфинал 25, участие 10.</p>`;
  }
  return h + igrokiKluba(L, c.id);
}

// Все игроки клуба, и без матчей тоже: только что добавленный игрок виден сразу.
function igrokiKluba(L, id) {
  const list = L.clubPlayers(id);
  if (!list.length) return "";
  return `<details class="blk"><summary>Все игроки клуба: ${list.length}${icon("down")}</summary><div class="list">` +
    list.map((p) => `<a class="r igr ${p.id === L.me ? "me" : ""}" href="#/igrok/${esc(p.id)}"><span class="nm">${esc(p.name)}</span>` +
      `<span class="o">${p.elo === null ? "<small>нет матчей</small>" : p.elo}</span></a>`).join("") + "</div></details>";
}

function liga(L, c) {
  const n = L.eloTable.length;
  let h = bar(null, cel(L.eloTable.some((r) => r.id === L.me))) + vkladki(true, c);
  h += `<div class="stage">Рейтинг лиги<small>Эло по всем матчам, ${n} ${slovo(n, "игрок", "игрока", "игроков")}</small></div>`;
  h += '<div class="list"><div class="r h"><span>#</span><span>Игрок</span><span class="t">Матчи</span><span class="t">Эло</span></div>';
  h += L.eloTable.map((r) => {
    const p = L.player(r.id), k = L.club(p.club);
    return `<a class="r ${r.id === L.me ? "me" : ""}" href="#/igrok/${esc(r.id)}"><span class="p ${placeClass(r.place)}">${r.place}</span>
      <span class="nm">${esc(p.name)}<small>${esc(k ? k.name : "")}</small></span><span class="t">${r.p}</span><span class="o">${r.elo}</span></a>`;
  }).join("");
  if (!n) h += '<div class="empty">Матчей пока нет. Рейтинг появится после первого турнира.</div>';
  return h + "</div>";
}

// Прицел: прокрутить к моей строке и подсветить её.
export function posleReitinga(root) {
  const k = root.querySelector("[data-cel]");
  if (!k) return;
  k.addEventListener("click", () => {
    const me = root.querySelector(".list .me");
    if (!me) return;
    me.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    me.classList.remove("spot");
    requestAnimationFrame(() => me.classList.add("spot"));
  });
}
