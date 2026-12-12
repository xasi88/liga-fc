// Показ турнира с жеребьёвкой (0.4.0): таблицы групп, расписание по турам, сетка плей-офф.
// Общий для экрана турнира и итога жеребьёвки в мастере. Расчёт: js/calc/setka.js.
// С 1.0.0 части отдаются по отдельности: экран турнира раскладывает их по вкладкам.

import { esc, icon, slovo } from "./vid.js?v=4a4fc587";
import { STAGES } from "../calc/match.js?v=4a4fc587";
import { plan } from "../calc/setka.js?v=4a4fc587";

const imya = (L, id) => esc((L.player(id) || { name: "?" }).name);
export const dannyeFx = (fx) => esc(JSON.stringify({ stage: fx.stage, g: fx.g || "", a: fx.a, b: fx.b }));

// Одна строка матча. Соперник не известен: подсказка «1-й группы A». vnesti: кнопка внести счёт.
export function stroka(L, fx, o = {}) {
  if (fx.N > 1) return seriya(L, fx, o);
  const side = (id, l, cls) => (id ? `<span class="${cls} ${fx.w === id ? "wn" : ""} ${id === L.me ? "ya" : ""}">${imya(L, id)}</span>` : `<span class="${cls} mesto">${esc(l || "?")}</span>`);
  const zhdet = !fx.m && o.zhdet && o.zhdet(fx);
  let sc = "-:-";
  if (fx.m) sc = `${fx.m.ga}:${fx.m.gb}${fx.m.teh ? "<small>неявка</small>" : fx.m.ga === fx.m.gb && fx.m.pw ? "<small>пен.</small>" : ""}`;
  else if (zhdet) sc = "-:-<small>у админа</small>";
  const gr = fx.n ? `<i class="gb">№${fx.n}${fx.g && o.gp ? " · " + esc(fx.g) : ""}</i>` : "";
  const row = `${side(fx.a, fx.la, "a")}<span class="sc num">${sc}</span>${side(fx.b, fx.lb, "b")}${gr}`;
  // Сыгранный матч (0.4.4): нажатие открывает исправление счёта.
  if (o.pravit && fx.m && fx.m.id) return `<button class="m fx vn" type="button" data-do="pravit" data-id="${esc(fx.m.id)}">${row}</button>`;
  if (o.vnesti && !fx.m && fx.a && fx.b && !zhdet) return `<button class="m fx vn" type="button" data-do="vnesti" data-fx="${dannyeFx(fx)}">${row}</button>`;
  return `<div class="m fx">${row}</div>`;
}

// Серия (0.8.0): сверху счёт по победам, ниже матчи серии. Нажатие на матч: исправить счёт. Кнопка: внести следующий.
function seriya(L, fx, o) {
  const side = (id, l, cls) => (id ? `<span class="${cls} ${fx.w === id ? "wn" : ""} ${id === L.me ? "ya" : ""}">${imya(L, id)}</span>` : `<span class="${cls} mesto">${esc(l || "?")}</span>`);
  const ms = fx.ms || [], izv = fx.a && fx.b;
  const zhdet = izv && !fx.w && o.zhdet && o.zhdet(fx);
  const gr = fx.n ? `<i class="gb">№${fx.n}</i>` : "";
  let h = `<div class="m fx">${side(fx.a, fx.la, "a")}<span class="sc num">${ms.length ? fx.pa + ":" + fx.pb : "-:-"}<small>до ${fx.N} побед</small></span>${side(fx.b, fx.lb, "b")}${gr}</div>`;
  ms.forEach((m, i) => {
    const [ga, gb] = m.a === fx.a ? [m.ga, m.gb] : [m.gb, m.ga];
    const pod = m.teh ? "неявка" : ga === gb && m.pw ? "пен.: " + imya(L, m.pw) : "";
    const row = `<span>Матч ${i + 1}</span><b class="num">${ga}:${gb}</b><small>${pod}</small>`;
    h += o.pravit && m.id ? `<button class="sm vn" type="button" data-do="pravit" data-id="${esc(m.id)}">${row}</button>` : `<div class="sm">${row}</div>`;
  });
  if (izv && !fx.w) {
    const k = ms.length + 1;
    if (zhdet) h += `<div class="sm"><span>Матч ${k}</span><b class="num">-:-</b><small>у админа</small></div>`;
    else if (o.vnesti) h += `<button class="sm dob" type="button" data-do="vnesti" data-fx="${dannyeFx(fx)}">Внести матч ${k}</button>`;
  }
  return `<div class="ser">${h}</div>`;
}

const matchey = (n) => slovo(n, "матч", "матча", "матчей");

function tablica(L, rows, zagolovok) {
  return `<div class="stage">${esc(zagolovok)}</div><div class="list gtbl"><div class="r h"><span>#</span><span>Игрок</span><span class="t">Разн.</span><span class="t">Очки</span></div>` +
    rows.map((r, i) => `<a class="r ${r.id === L.me ? "me" : ""}" href="#/igrok/${esc(r.id)}"><span class="p">${i + 1}</span><span class="nm">${imya(L, r.id)}<small>${r.p} ${matchey(r.p)}</small></span>
      <span class="t">${r.gf - r.ga > 0 ? "+" : ""}${r.gf - r.ga}</span><span class="o">${r.pts}</span></a>`).join("") + "</div>";
}

// Таблицы групп (у кругового одна таблица). До первого счёта: просто состав, без нулей в таблице.
export function tablicyGrupp(L, t, p, ms) {
  let h = "";
  for (const g of Object.keys(p.gruppy)) {
    const zag = t.vid === "krug" ? "Участники" : "Группа " + g;
    if (!ms.length) h += `<div class="stage">${esc(zag)}</div><div class="pan sostav">${p.gruppy[g].table.map((r) => `<span>${imya(L, r.id)}</span>`).join("")}</div>`;
    else h += tablica(L, p.gruppy[g].table, t.vid === "krug" ? "Таблица" : "Группа " + g);
  }
  if (t.vid === "gp") h += '<p class="sub" style="margin-top:var(--s2)">Из каждой группы выходят двое. Равные очки: личная встреча, разница, забитые.</p>';
  return h;
}

// Расписание по турам, свёрнуто.
export function raspisanie(L, p, o = {}) {
  if (!p.tury.length) return "";
  const tury = p.tury.map((tur) => `<div class="lbl tur">Тур ${tur.n}</div>${tur.matches.map((fx) => stroka(L, fx, o)).join("")}` +
    (tur.otdyh.length ? `<div class="otd">Отдыхает: ${tur.otdyh.map((id) => imya(L, id)).join(", ")}</div>` : "")).join("");
  return `<details class="blk" ${o.otkryto ? "open" : ""}><summary>Расписание: ${p.tury.length} ${slovo(p.tury.length, "тур", "тура", "туров")}${icon("down")}</summary><div class="rasp">${tury}</div></details>`;
}

// Сетка плей-офф по этапам. Матч за 3-е место играют перед финалом: он и стоит выше.
export function playoff(L, t, p, o = {}) {
  if (!p.setka.length) return "";
  let h = "";
  for (const r of p.setka) {
    if (r.stage === "f" && p.third) h += `<div class="lbl" style="margin-top:var(--s3)">${STAGES["3rd"]}</div><div class="pan setka">${stroka(L, p.third, o)}</div>`;
    h += `<div class="lbl" style="margin-top:var(--s3)">${esc(t.vid === "bitva" ? "Серия до 3 побед" : STAGES[r.stage])}</div><div class="pan setka">` + r.fxs.map((fx) => fx.bye
      ? `<div class="m fx"><span class="a wn">${imya(L, fx.w)}</span><span class="sc"><small>без игры</small></span><span class="b mesto">дальше</span></div>`
      : stroka(L, fx, o)).join("") + "</div>";
  }
  return h;
}

// Всё вместе: итог жеребьёвки в мастере нового турнира.
// t: турнир (или черновик жеребьёвки), ms: подтверждённые матчи.
// o: { vnesti, pravit, zhdet(fx), otkryto }: ввод счёта, исправление сыгранного, матч ждёт админа, расписание раскрыто.
export function pokazTurnira(L, t, ms, o = {}) {
  const p = plan(t, ms);
  o = { ...o, gp: t.vid === "gp" };
  const set = playoff(L, t, p, o);
  return tablicyGrupp(L, t, p, ms) + raspisanie(L, p, o) + (set && t.vid !== "bitva" ? '<div class="stage">Плей-офф</div>' : "") + set;
}
