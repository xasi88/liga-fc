// Экран «Турниры» (1.0.0): турниры клуба из шапки или всей лиги. Сверху то, что идёт, потом скоро, потом сыгранные.
// Ведущий клуба видит кнопку «Новый турнир». Лига чемпионов: отдельный экран.

import { bar, dateLong, dateShort, esc, icon, title } from "./vid.js?v=4a4fc587";
import { placements, STAGE_NAMES } from "../calc/turnir.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { mozhet } from "../deystviya.js?v=4a4fc587";
import { oknoPanel } from "./sezon.js?v=4a4fc587";
import { segodnyaMestnoe } from "../calc/sezony.js?v=4a4fc587";
import { hod } from "../calc/lenta.js?v=4a4fc587";
import { KIND, pobeditel, sostoyanie } from "./turnir.js?v=4a4fc587";

const SKOLKO = 15;

function stroka(L, t, liga) {
  const [kod, text] = sostoyanie(L, t);
  const c = L.club(t.club);
  const pb = pobeditel(L, t);
  let sprava = "";
  if (pb && L.player(pb[1])) sprava = `<span class="g tw">${icon(pb[0], 18)} ${esc(L.player(pb[1]).name)}</span>`;
  else if (kod === "zapis") sprava = `<span class="live tw">Запись · ${t.signed || 0}</span>`;
  else if (kod === "idet") { const x = hod(t, L.matchesOf(t.id)); sprava = `<span class="live dot tw">${x ? `${x.sygrano} из ${x.vsego}` : "Идёт"}</span>`; }
  else sprava = `<span class="tw" style="color:var(--text-2)">${text}</span>`;
  const gde = [t.kind === "club" ? "" : KIND[t.kind], liga || t.kind !== "club" ? (c ? c.name : "") : "", dateShort(t.date) + (t.time && kod === "zapis" ? ", " + t.time : "")].filter(Boolean).join(" · ");
  return `<a class="pan tr" href="#/turnir/${esc(t.id)}"><span class="tr-t"><small>${esc(gde)}</small><b>${esc(t.name)}</b></span>${sprava}</a>`;
}

// gde: "liga" показывает турниры всех клубов, иначе турниры в зале из шапки (и свои, и турниры лиги в этом зале).
export function turniry(L, kv, gde) {
  const liga = gde === "liga";
  const c = L.club(kv);
  const vse = L.db.tours.filter((t) => liga || t.club === kv);
  const poDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1);
  const kod = (t) => sostoyanie(L, t)[0];
  const idut = vse.filter((t) => kod(t) === "idet").sort(poDate);
  const skoro = vse.filter((t) => kod(t) === "zapis").sort((a, b) => -poDate(a, b));
  const byli = vse.filter((t) => kod(t) === "sygran" || kod(t) === "zakryt").sort(poDate);
  const s = { rol: SOST.rol, klub: SOST.klub };
  let h = bar() + `<div class="seg"><a class="${liga ? "" : "on"}" href="#/turniry">${esc(c ? c.name : "Клуб")}</a><a class="${liga ? "on" : ""}" href="#/turniry/liga">Вся лига</a></div>`;
  if (mozhet(s, "turnir") && (SOST.rol === "org" || SOST.klub === kv)) h += `<a class="btn b1" href="#/novyi/new" style="margin-bottom:var(--s4)">${icon("plus", 20)}Новый турнир</a>`;
  if (idut.length) h += '<div class="stage">Идут</div>' + idut.map((t) => stroka(L, t, liga)).join("");
  if (skoro.length) h += '<div class="stage">Скоро</div>' + skoro.map((t) => stroka(L, t, liga)).join("");
  if (byli.length) h += '<div class="stage">Сыграны</div>' + byli.slice(0, SKOLKO).map((t) => stroka(L, t, liga)).join("");
  if (byli.length > SKOLKO) h += `<details class="blk"><summary>Раньше: ещё ${byli.length - SKOLKO}${icon("down")}</summary><div style="padding:0 var(--s2) var(--s2)">${byli.slice(SKOLKO).map((t) => stroka(L, t, liga)).join("")}</div></details>`;
  if (!vse.length) h += `<div class="empty">${liga ? "Турниров пока нет." : "В этом клубе турниров пока нет."} Первый турнир появится здесь.</div>`;
  return h + `<div class="btns"><a class="btn b2" href="#/lch">${icon("ring", 20)}Лига чемпионов</a><a class="btn b3" href="#/reglament">Регламент лиги</a></div>`;
}

export function lch(L) {
  const cl = L.db.tours.filter((t) => t.kind === "cl").sort((a, b) => (a.date < b.date ? 1 : -1));
  let h = bar("#/turniry") + title("Лига чемпионов", "В последние 10 дней каждого сезона: 1-е, 2-е и 3-е места таблицы каждого клуба. Хозяин финала каждый сезон новый.");
  // Окно (0.5.4): кнопка «Провести» только у организатора и только в последние 10 дней сезона.
  h += oknoPanel(L, segodnyaMestnoe(), SOST.rol === "org" ? `<a class="btn b1" href="#/novyi/cl">${icon("ring")}Провести Лигу чемпионов</a>` : "");
  // Участники (2026-12-10): тройка каждого клуба за сезон.
  const tr = L.troyki(L.sezon.from);
  h += `<div class="pan"><div class="lbl">Тройки клубов, ${esc(tr.season.name.toLowerCase())}</div>` + tr.kluby.map((k) =>
    `<div class="m" style="grid-template-columns:1fr auto"><span>${esc(k.club.name)}</span><span>${k.ids.length ? k.ids.map((id, i) => `${i + 1}. <a class="g" href="#/igrok/${esc(id)}">${esc((L.player(id) || { name: "?" }).name)}</a>`).join("<br>") : "нет таблицы"}</span></div>`).join("") + "</div>";
  // Организатор (0.4.2): назначить Битву чемпионов прямо отсюда.
  if (SOST.rol === "org") h += `<div class="btns" style="margin-bottom:var(--s4)"><a class="btn b2" href="#/novyi/battle">${icon("castle")}Назначить Битву чемпионов</a></div>`;
  for (const t of cl) {
    const pl = placements(L.matchesOf(t.id), t);
    const win = [...pl].find(([, st]) => st === "win");
    h += `<a class="pan goldp" href="#/turnir/${esc(t.id)}">${icon("ring", 44)}<div><div class="lbl">${esc(t.name)}, ${dateLong(t.date)}, хозяин ${esc(L.club(t.club) ? L.club(t.club).name : "")}</div>
      <b>${win && L.player(win[0]) ? esc(L.player(win[0]).name) : ""}</b></div></a>`;
  }
  return h + `<p class="sub">${STAGE_NAMES.win} Лиги чемпионов получает ачивку «Король лиги».</p>`;
}
