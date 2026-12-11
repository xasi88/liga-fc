// Экран «Таблицы»: таблица клуба за сезон (6 лучших турниров) и общая таблица лиги по Эло.

import { bar, esc, placeClass, title } from "./vid.js?v=40c28294";
import { HEAD, row } from "./klub.js?v=40c28294";
import { BEST_OF_SEASON } from "../calc/turnir.js?v=40c28294";

function modeChips(mode, clubId) {
  return `<div class="chips"><a class="chip ${mode === "liga" ? "on" : ""}" href="#/tablicy/liga">Лига</a>` +
    `<a class="chip ${mode === "klub" ? "on" : ""}" href="#/tablicy/klub/${clubId}">Клуб</a></div>`;
}

export function tablicy(L, mode, clubId, seasonId) {
  const myClub = L.myClub;
  if (mode !== "klub") return liga(L, myClub);
  const c = L.club(clubId) || L.club(myClub);
  if (!c) return liga(L, myClub);
  const seasons = L.seasonsOf(c.id);
  const season = seasons.find((s) => s.id === seasonId) || seasons[0];
  let h = bar() + modeChips("klub", c.id) + title("Таблица клуба", `${c.name}, ${season ? season.name : "нет турниров"}`);
  h += `<div class="chips">${L.db.clubs.map((x) => `<a class="chip ${x.id === c.id ? "on" : ""}" href="#/tablicy/klub/${x.id}">${esc(x.name)}</a>`).join("")}</div>`;
  if (seasons.length > 1) {
    h += `<div class="chips">${seasons.map((s) => `<a class="chip ${s.id === season.id ? "on" : ""}" href="#/tablicy/klub/${c.id}/${s.id}">${esc(s.name)}</a>`).join("")}</div>`;
  }
  if (!season) return h + '<div class="empty">В этом клубе ещё нет законченных турниров</div>';
  const tbl = L.clubTable(c.id, season.id);
  h += `<div class="list">${HEAD}${tbl.map((r) => row(L, { ...r, club: c.id })).join("")}</div>`;
  h += `<p class="sub" style="margin-top:var(--s4)">Очки за ${BEST_OF_SEASON} лучших турниров сезона. Победа 100, финал 70, полуфинал 45, четвертьфинал 25, участие 10.</p>`;
  return h;
}

function liga(L, myClub) {
  let h = bar() + modeChips("liga", myClub) + title("Таблица лиги", "Рейтинг Эло по всем матчам всех клубов");
  h += '<div class="list"><div class="r h"><span>#</span><span>Игрок</span><span class="t">Матчи</span><span class="t">Эло</span></div>';
  h += L.eloTable.map((r) => {
    const p = L.player(r.id);
    return `<a class="r ${r.id === L.me ? "me" : ""}" href="#/igrok/${r.id}"><span class="p ${placeClass(r.place)}">${r.place}</span>
      <span class="nm">${esc(p.name)}<small>${esc(L.club(p.club).name)}</small></span><span class="t">${r.p}</span><span class="o">${r.elo}</span></a>`;
  }).join("");
  if (!L.eloTable.length) h += '<div class="empty">Матчей пока нет. Таблица появится после первого турнира.</div>';
  return h + "</div>";
}
