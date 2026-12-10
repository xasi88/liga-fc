// Экран «Клуб»: чемпион зала, флаг покорителя, топ таблицы, ближайший турнир. И список всех клубов.

import { bar, dateLong, dateShort, esc, icon, placeClass, title, toast } from "./vid.js?v=40bb89a0";
import { SOST } from "../sostoyanie.js?v=40bb89a0";

export const HEAD = '<div class="r h"><span>#</span><span>Игрок</span><span class="t">Турниры</span><span class="t">Очки</span></div>';

export function kluby(L) {
  const rows = L.db.clubs.map((c) => {
    const ch = L.champion(c.id);
    return `<a class="pan club-list" href="#/klub/${c.id}"><span><b>${esc(c.name)}</b><small>${esc(c.town)}${ch ? " · чемпион " + esc(L.player(ch.id).name) : ""}</small></span>${icon("next")}</a>`;
  }).join("");
  return bar() + title("Клубы лиги", `${L.db.clubs.length} игротеки. Карта с метками будет во второй версии.`) + rows;
}

export function klub(L, id) {
  const c = L.club(id);
  if (!c) return kluby(L);
  const ch = L.champion(id);
  const fl = L.conquest.get(id);
  const nt = L.nextTour(id);
  const season = L.seasonsOf(id)[0];
  const tbl = season ? L.clubTable(id, season.id).slice(0, 10) : [];

  let h = bar() + `<div class="chips">${L.db.clubs.map((x) => `<a class="chip ${x.id === id ? "on" : ""}" href="#/klub/${x.id}">${esc(x.name)}</a>`).join("")}<a class="chip" href="#/kluby">Все клубы</a></div>`;
  h += title(c.name, c.town + (c.proba ? " · пробный клуб" : ""));

  if (ch) {
    h += `<a class="pan goldp" href="#/igrok/${ch.id}">${icon("cup", 44)}<div><div class="lbl">Чемпион зала</div><b>${esc(L.player(ch.id).name)}</b>
      <div style="font-size:13px">${esc(ch.tour.name)}, ${dateLong(ch.tour.date)}</div></div></a>`;
  }
  if (fl) {
    h += `<a class="pan flag" href="#/turnir/${fl.tour}">${icon("flag", 32)}<div><div class="lbl" style="margin:0">Зал покорён</div>
      <div>${esc(L.player(fl.by).name)} из клуба ${esc(L.club(fl.byClub).name)}, ${dateLong(fl.date)}. Флаг стоит до следующей Битвы в этом зале.</div></div></a>`;
  }
  if (nt) {
    h += `<div class="pan"><div class="tour"><div><div class="lbl">Ближайший турнир</div><b>${esc(nt.name)}</b></div>
      <div class="sub num" style="margin:0;text-align:right">${dateShort(nt.date)}, ${esc(nt.time || "")}<br>записано ${nt.signed} из 8</div></div>
      <button class="btn b1" data-act="zapis">Записаться</button></div>`;
  }
  if (tbl.length) {
    h += `<div class="pan"><div class="lbl">Таблица, ${esc(season.name)}</div><div class="list">` +
      HEAD + tbl.map((r) => row(L, { ...r, club: id })).join("") +
      `</div><a class="btn b3" href="#/tablicy/klub/${id}/${season.id}">Вся таблица</a></div>`;
  }
  if (!ch && !fl && !nt && !tbl.length) h += '<div class="empty">В клубе ещё не было турниров. Первый турнир появится здесь.</div>';
  return h + igrokiKluba(L, id);
}

// Все игроки клуба, и без матчей тоже: только что добавленный игрок виден сразу.
function igrokiKluba(L, id) {
  const list = L.clubPlayers(id);
  if (!list.length) return "";
  return `<div class="pan"><div class="lbl">Игроки клуба (${list.length})</div><div class="list">` +
    list.map((p) => `<a class="r igr" href="#/igrok/${esc(p.id)}"><span class="nm">${esc(p.name)}</span>` +
      `<span class="o">${p.elo === null ? '<small>нет матчей</small>' : p.elo}</span></a>`).join("") + "</div></div>";
}

export function row(L, r) {
  const p = L.player(r.id);
  const guest = r.club && p.club !== r.club;
  return `<a class="r ${r.id === L.me ? "me" : ""}" href="#/igrok/${r.id}"><span class="p ${placeClass(r.place)}">${r.place}</span>
    <span class="nm">${esc(p.name)}${guest ? `<small>${esc(L.club(p.club).name)}</small>` : ""}</span><span class="t">${r.tours}</span><span class="o">${r.pts}</span></a>`;
}

export function bindKlub(root) {
  const b = root.querySelector('[data-act="zapis"]');
  if (b) b.addEventListener("click", () => toast(
    SOST.rezhim === "proba" ? "Это пробные данные: запись здесь не работает" : "Запись в турнир: скоро. Пока сообщите админу клуба"));
}

