// Экран «Турниры»: список, турнир (группы и сетка), Лига чемпионов, Битва чемпионов.

import { bar, dateLong, dateShort, esc, icon, placeClass, title } from "./vid.js?v=98140023";
import { groups, placements, podium, battleResult, STAGE_NAMES } from "../calc/turnir.js?v=98140023";
import { STAGES, scoreText, winner } from "../calc/match.js?v=98140023";
import { SOST } from "../sostoyanie.js?v=98140023";
import { mozhet } from "../deystviya.js?v=98140023";
import { pokazTurnira } from "./setka.js?v=98140023";
import { VIDY } from "../calc/setka.js?v=98140023";
import { zapisTurnira } from "./zapis.js?v=98140023";
import { oknoPanel } from "./sezon.js?v=98140023";
import { segodnyaMestnoe } from "../calc/sezony.js?v=98140023";

const KIND = { club: "Турнир клуба", league: "Турнир лиги", cl: "Лига чемпионов", battle: "Битва чемпионов" };

function tourRow(L, t) {
  const done = L.finished(t.id) || t.kind === "battle";
  let right = t.open ? `<span class="live tw">Запись открыта</span>` : "";
  if (done && t.kind !== "battle") {
    const w = podium(L.matchesOf(t.id), t)[1];
    right = `<span class="g tw">${icon("cup", 18)} ${esc(L.player(w).name)}</span>`;
  }
  // Битва ещё идёт: победителя нет, справа счёт серии не показываем.
  const bw = t.kind === "battle" ? battleResult(L.matchesOf(t.id)).winner : null;
  if (bw && L.player(bw)) right = `<span class="g tw">${icon("castle", 18)} ${esc(L.player(bw).name)}</span>`;
  else if (t.kind === "battle") right = `<span class="live tw">Идёт</span>`;
  return `<a class="pan" href="#/turnir/${t.id}" style="display:block"><div class="lbl" style="margin-bottom:4px">${KIND[t.kind]} · ${esc(L.club(t.club).name)} · ${dateShort(t.date)}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:28px"><b style="font:italic 800 22px/1 var(--font-head);text-transform:uppercase">${esc(t.name)}</b>${right}</div></a>`;
}

export function turniry(L) {
  const tours = [...L.db.tours].sort((a, b) => (a.date < b.date ? 1 : -1));
  const open = tours.filter((t) => t.open).reverse();
  const big = tours.filter((t) => t.kind === "cl" || t.kind === "battle" || t.kind === "league");
  const club = tours.filter((t) => t.kind === "club" && !t.open);
  let h = bar() + title("Турниры", "Турниры клубов и лиги");
  h += `<a class="btn b2" href="#/lch" style="margin-bottom:var(--s4)">${icon("ring")}Лига чемпионов</a>`;
  if (open.length) h += '<div class="stage">Скоро</div>' + open.map((t) => tourRow(L, t)).join("");
  if (big.length) h += '<div class="stage">Лига</div>' + big.map((t) => tourRow(L, t)).join("");
  if (club.length) h += '<div class="stage">Клубы</div>' + club.slice(0, 12).map((t) => tourRow(L, t)).join("");
  if (!tours.length) h += '<div class="empty">Турниров пока нет. Первый турнир появится здесь.</div>';
  if (club.length > 12) h += `<p class="sub">Показаны 12 последних из ${club.length}. Все турниры клуба: в таблице клуба.</p>`;
  return h + '<a class="btn b3" href="#/reglament">Регламент лиги</a>';
}

function matchRow(L, m) {
  const w = winner(m);
  const pen = m.ga === m.gb && m.pw ? "<small>пен.</small>" : "";
  return `<div class="m"><a class="a ${w === m.a ? "wn" : ""}" href="#/igrok/${m.a}">${esc(L.player(m.a).name)}</a>
    <span class="sc num">${m.ga}:${m.gb}${pen}</span><a class="b ${w === m.b ? "wn" : ""}" href="#/igrok/${m.b}">${esc(L.player(m.b).name)}</a></div>`;
}

// Места 1-3 законченного турнира.
function pedestal(L, pod) {
  if (!pod[1]) return "";
  return `<div class="pan">${[1, 2, 3].filter((k) => pod[k]).map((k) =>
    `<div class="m" style="grid-template-columns:32px 1fr"><span class="p ${placeClass(k)}" style="font:800 20px var(--font-head)">${k}</span><a href="#/igrok/${pod[k]}">${esc(L.player(pod[k]).name)}</a></div>`).join("")}</div>`;
}

export function turnir(L, id) {
  const t = L.tour(id);
  if (!t) return turniry(L);
  if (t.kind === "battle") return bitva(L, t);
  const ms = L.matchesOf(id);
  let h = bar("#/turniry") + title(t.name, `${KIND[t.kind]}, ${L.club(t.club).name}, ${dateLong(t.date)}`);
  // Админ, судья и организатор: переход к вводу счёта.
  const st = { rol: SOST.rol, klub: SOST.klub };
  // Запись открыта (0.5.3): только число записавшихся, имена после жеребьёвки.
  if (t.zayavka) return h + zapisTurnira(L, t);
  if (mozhet(st, "schet", t) || mozhet(st, "otkryt", t)) h += `<a class="btn b1" href="#/schet/${t.id}" style="margin-bottom:var(--s4)">Счёт турнира</a>`;
  // Турнир с жеребьёвкой (0.4.0): места, таблицы, расписание по турам, сетка.
  if (t.vid) {
    const pod = L.finished(t.id) ? podium(ms, t) : {};
    h += pedestal(L, pod) + `<p class="sub">${esc(VIDY[t.vid][0])}. Участников: ${(t.sostav || []).length}.</p>`;
    return h + pokazTurnira(L, t, ms);
  }
  if (!ms.length && !t.open) return h + '<div class="empty">Матчей пока нет.</div>';
  if (!ms.length) {
    return h + `<div class="pan"><div class="lbl">Запись</div><p>Записано ${t.signed || 0} из 8. Начало ${dateLong(t.date)} в ${esc(t.time || "")}.</p>
      <div class="btns"><a class="btn b1" href="#/klub/${t.club}">Записаться в клубе</a></div></div>`;
  }
  h += pedestal(L, podium(ms));
  for (const st of ["f", "3rd", "sf", "qf"]) {
    const list = ms.filter((m) => m.stage === st);
    if (list.length) h += `<div class="stage">${STAGES[st]}</div><div class="pan">${list.map((m) => matchRow(L, m)).join("")}</div>`;
  }
  const gr = groups(ms);
  for (const g of Object.keys(gr)) {
    h += `<div class="stage">Группа ${g}</div><div class="list gtbl"><div class="r h"><span>#</span><span>Игрок</span><span class="t">Разн.</span><span class="t">Очки</span></div>` +
      gr[g].map((r, i) => `<a class="r ${r.id === L.me ? "me" : ""}" href="#/igrok/${r.id}"><span class="p">${i + 1}</span><span class="nm">${esc(L.player(r.id).name)}</span>
        <span class="t">${r.gf - r.ga > 0 ? "+" : ""}${r.gf - r.ga}</span><span class="o">${r.pts}</span></a>`).join("") + "</div>";
    h += `<details class="blk" style="margin-top:var(--s2)"><summary>Матчи группы ${g}${icon("down")}</summary><div style="padding:0 var(--s4) var(--s3)">` +
      ms.filter((m) => m.stage === "group" && m.g === g).map((m) => matchRow(L, m)).join("") + "</div></details>";
  }
  return h;
}

function bitva(L, t) {
  const ms = L.matchesOf(t.id);
  const res = battleResult(ms);
  const w = (id) => res.wins.get(id) || 0;
  let h = bar("#/turniry") + title("Битва чемпионов", `Зал ${L.club(t.club).name}, ${dateLong(t.date)}. Серия до 3 побед.`);
  const st = { rol: SOST.rol, klub: SOST.klub };
  if (mozhet(st, "schet", t) || mozhet(st, "otkryt", t)) h += `<a class="btn b1" href="#/schet/${t.id}" style="margin-bottom:var(--s4)">Счёт серии</a>`;
  h += `<div class="pan"><div class="match"><div class="pl"><b>${esc(L.player(t.guest).name)}</b><span>чемпион зала ${esc(L.club(t.guestClub || L.player(t.guest).club).name)}</span></div>
    <div class="score num">${w(t.guest)}:${w(t.home)}</div><div class="pl"><b>${esc(L.player(t.home).name)}</b><span>чемпион зала</span></div></div></div>`;
  if (res.winner) {
    h += `<a class="pan goldp" href="#/igrok/${res.winner}">${icon("castle", 44)}<div><div class="lbl">Победитель Битвы</div><b>${esc(L.player(res.winner).name)}</b></div></a>`;
  }
  h += `<div class="stage">Матчи серии</div><div class="pan">${ms.map((m) => matchRow(L, m)).join("")}</div>`;
  return h + '<p class="sub">Ничьих нет: дополнительное время и пенальти. Матчи серии идут в рейтинг Эло, в таблицу клуба не идут.</p>';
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
  // Организатор (0.4.2): провести Лигу чемпионов и назначить Битву чемпионов прямо отсюда.
  if (SOST.rol === "org") h += `<div class="btns" style="margin-bottom:var(--s4)"><a class="btn b2" href="#/novyi/battle">${icon("castle")}Назначить Битву чемпионов</a></div>`;
  for (const t of cl) {
    const ms = L.matchesOf(t.id);
    const pl = placements(ms, t);
    const win = [...pl].find(([, s]) => s === "win");
    h += `<a class="pan goldp" href="#/turnir/${t.id}">${icon("ring", 44)}<div><div class="lbl">${esc(t.name)}, ${dateLong(t.date)}, хозяин ${esc(L.club(t.club).name)}</div>
      <b>${win ? esc(L.player(win[0]).name) : ""}</b></div></a>`;
  }
  return h + `<p class="sub">${STAGE_NAMES.win} Лиги чемпионов получает ачивку «Король лиги».</p>`;
}

