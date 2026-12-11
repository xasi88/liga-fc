// Экран «Клуб» (главный): чемпион зала (первый в таблице сезона), ближайший турнир, идут сейчас, последние события,
// топ таблицы, игроки свёрнуто. И список всех клубов.

import { bar, dateLong, dateShort, esc, icon, placeClass, slovo, title, toast } from "./vid.js?v=61029884";
import { SOST } from "../sostoyanie.js?v=61029884";
import { battleResult, podium } from "../calc/turnir.js?v=61029884";

const sezonImya = (L, id) => (L.db.seasons.find((s) => s.id === id) || { name: "" }).name.toLowerCase();
export const HEAD = '<div class="r h"><span>#</span><span>Игрок</span><span class="t">Турниры</span><span class="t">Очки</span></div>';

export function kluby(L) {
  const rows = L.db.clubs.map((c) => {
    const ch = L.champion(c.id);
    return `<a class="pan club-list" href="#/klub/${c.id}"><span><b>${esc(c.name)}</b><small>${esc(c.town)}${c.off ? " · выключен" : ""}${ch ? " · чемпион " + esc(L.player(ch.id).name) : ""}</small></span>${icon("next")}</a>`;
  }).join("");
  return bar() + title("Клубы лиги", `${L.db.clubs.length} ${slovo(L.db.clubs.length, "игротека", "игротеки", "игротек")} в лиге.`) + rows;
}

// Клуб выключен или удалён (0.7.0): вместо экрана клуба, его таблицы и турниров.
export function klubZakryt(L, id) {
  const c = L.club(id);
  return bar() + (L.db.clubs.length ? `<div class="chips">${L.db.clubs.map((x) => `<a class="chip" href="#/klub/${x.id}">${esc(x.name)}</a>`).join("")}</div>` : "") +
    title(c ? c.name : "Клуб", c ? c.town : "") +
    `<div class="pan"><div class="lbl">Клуб выключен</div><p>Клуб, его таблица и турниры сейчас не видны. Ваши матчи и очки сохранены: они вернутся, когда клуб включат.</p>
    <p class="sub" style="margin:var(--s2) 0 0">Вопросы: к владельцу клуба.</p></div><a class="btn b2" href="#/tablicy/liga">Общая таблица лиги</a>`;
}

export function klub(L, id) {
  const c = L.club(id);
  if (!c) return kluby(L);
  const ch = L.champion(id);
  const nt = L.nextTour(id);
  const season = L.seasonsOf(id)[0];
  const tbl = season ? L.clubTable(id, season.id).slice(0, 10) : [];

  let h = bar() + `<div class="chips">${L.db.clubs.map((x) => `<a class="chip ${x.id === id ? "on" : ""}" href="#/klub/${x.id}">${esc(x.name)}</a>`).join("")}<a class="chip" href="#/kluby">Все клубы</a></div>`;
  h += title(c.name, c.town + (c.proba ? " · пробный клуб" : "") + (c.off ? " · выключен, видите только вы" : ""));

  if (ch) {
    h += `<a class="pan goldp" href="#/igrok/${ch.id}">${icon("cup", 44)}<div><div class="lbl">Чемпион зала</div><b>${esc(L.player(ch.id).name)}</b>
      <div style="font-size:13px">1-е место в таблице, ${esc(sezonImya(L, ch.season))}, ${ch.pts} очков</div></div></a>`;
  }
  if (nt) {
    h += `<div class="pan"><div class="tour"><div><div class="lbl">Ближайший турнир</div><b>${esc(nt.name)}</b></div>
      <div class="sub num" style="margin:0;text-align:right">${dateShort(nt.date)}, ${esc(nt.time || "")}<br>записано ${nt.signed}${nt.zayavka ? "" : " из 8"}</div></div>
      ${nt.zayavka ? `<a class="btn b1" href="#/turnir/${esc(nt.id)}">Запись на турнир</a>` : '<button class="btn b1" data-act="zapis">Записаться</button>'}</div>`;
  }
  h += aktualnoe(L, id);
  if (tbl.length) {
    h += `<div class="pan"><div class="lbl">Таблица, ${esc(season.name)}</div><div class="list">` +
      HEAD + tbl.map((r) => row(L, { ...r, club: id })).join("") +
      `</div><a class="btn b3" href="#/tablicy/klub/${id}/${season.id}">Вся таблица</a></div>`;
  }
  if (!ch && !nt && !tbl.length) h += '<div class="empty">В клубе ещё не было турниров. Первый турнир появится здесь.</div>';
  return h + igrokiKluba(L, id);
}

// Главный экран (0.5.1, решение автора 2026-12-10): сверху актуальное. Идут сейчас: турниры клуба, где ещё играют.
// Последние события: три последних законченных турнира и Битвы в этом зале, с победителем.
function aktualnoe(L, id) {
  const svoi = L.db.tours.filter((t) => t.club === id && !t.open);
  const idut = svoi.filter((t) => !t.closed && t.vid && !L.finished(t.id)).sort((a, b) => (a.date < b.date ? -1 : 1));
  let h = "";
  if (idut.length) {
    h += '<div class="stage">Идут сейчас</div>' + idut.map((t) => {
      const n = L.matchesOf(t.id).length;
      return `<a class="pan ryad" href="#/turnir/${esc(t.id)}"><div><div class="lbl" style="margin:0">${dateShort(t.date)} · сыграно матчей: ${n}</div><b class="ttl">${esc(t.name)}</b></div>${icon("next")}</a>`;
    }).join("");
  }
  const konec = (t) => { const ms = L.matchesOf(t.id); return ms.length ? ms[ms.length - 1].date : t.date; };
  const bylo = svoi.filter((t) => L.finished(t.id)).sort((a, b) => (konec(a) < konec(b) ? 1 : -1)).slice(0, 3);
  if (bylo.length) {
    h += '<div class="stage">Последние события</div><div class="pan">' + bylo.map((t) => {
      const w = t.kind === "battle" ? battleResult(L.matchesOf(t.id)).winner : podium(L.matchesOf(t.id), t)[1];
      const kto = w && L.player(w) ? `<a class="g" href="#/igrok/${esc(w)}">${esc(L.player(w).name)}</a>` : "";
      return `<div class="m" style="grid-template-columns:1fr auto"><a href="#/turnir/${esc(t.id)}">${esc(t.name)}<small style="display:block;color:var(--text-2)">${dateShort(konec(t))}</small></a><span>${icon(t.kind === "battle" ? "castle" : "cup", 18)} ${kto}</span></div>`;
    }).join("") + "</div>";
  }
  return h;
}

// Все игроки клуба, и без матчей тоже: только что добавленный игрок виден сразу. Свёрнуты, чтобы не мешать актуальному.
function igrokiKluba(L, id) {
  const list = L.clubPlayers(id);
  if (!list.length) return "";
  return `<details class="blk"><summary>Игроки клуба (${list.length})${icon("down")}</summary><div class="list">` +
    list.map((p) => `<a class="r igr" href="#/igrok/${esc(p.id)}"><span class="nm">${esc(p.name)}</span>` +
      `<span class="o">${p.elo === null ? '<small>нет матчей</small>' : p.elo}</span></a>`).join("") + "</div></details>";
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

