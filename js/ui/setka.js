// Показ турнира с жеребьёвкой (0.4.0): таблицы групп, расписание по турам, сетка плей-офф.
// Общий для экрана турнира, экрана счёта и итога жеребьёвки. Расчёт: js/calc/setka.js.

import { esc, icon } from "./vid.js?v=34810f9b";
import { STAGES } from "../calc/match.js?v=34810f9b";
import { plan } from "../calc/setka.js?v=34810f9b";

const imya = (L, id) => esc((L.player(id) || { name: "?" }).name);

// Одна строка матча. Соперник не известен: подсказка «1-й группы A». vnesti: кнопка внести счёт.
function stroka(L, fx, o) {
  const side = (id, l, cls) => (id ? `<span class="${cls} ${fx.w === id ? "wn" : ""}">${imya(L, id)}</span>` : `<span class="${cls} mesto">${esc(l || "?")}</span>`);
  const zhdet = !fx.m && o.zhdet && o.zhdet(fx);
  let sc = "-:-";
  if (fx.m) sc = `${fx.m.ga}:${fx.m.gb}${fx.m.teh ? "<small>неявка</small>" : fx.m.ga === fx.m.gb && fx.m.pw ? "<small>пен.</small>" : ""}`;
  else if (zhdet) sc = "-:-<small>у админа</small>";
  const gr = fx.n ? `<i class="gb">№${fx.n}${fx.g && o.gp ? " · " + esc(fx.g) : ""}</i>` : "";
  const row = `${side(fx.a, fx.la, "a")}<span class="sc num">${sc}</span>${side(fx.b, fx.lb, "b")}${gr}`;
  // Сыгранный матч (0.4.4): нажатие открывает исправление счёта, отдельного списка матчей больше нет.
  if (o.pravit && fx.m && fx.m.id) return `<button class="m fx vn" type="button" data-do="pravit" data-id="${esc(fx.m.id)}">${row}</button>`;
  if (o.vnesti && !fx.m && fx.a && fx.b && !zhdet) {
    const d = esc(JSON.stringify({ stage: fx.stage, g: fx.g || "", a: fx.a, b: fx.b }));
    return `<button class="m fx vn" type="button" data-do="vnesti" data-fx="${d}">${row}</button>`;
  }
  return `<div class="m fx">${row}</div>`;
}

const matchey = (n) => (n === 1 ? "матч" : n > 1 && n < 5 ? "матча" : "матчей");

function tablica(L, rows, zagolovok) {
  return `<div class="stage">${esc(zagolovok)}</div><div class="list gtbl"><div class="r h"><span>#</span><span>Игрок</span><span class="t">Разн.</span><span class="t">Очки</span></div>` +
    rows.map((r, i) => `<a class="r ${r.id === L.me ? "me" : ""}" href="#/igrok/${esc(r.id)}"><span class="p">${i + 1}</span><span class="nm">${imya(L, r.id)}<small>${r.p} ${matchey(r.p)}</small></span>
      <span class="t">${r.gf - r.ga > 0 ? "+" : ""}${r.gf - r.ga}</span><span class="o">${r.pts}</span></a>`).join("") + "</div>";
}

// t: турнир (или черновик жеребьёвки), ms: подтверждённые матчи.
// o: { vnesti, pravit, zhdet(fx), otkryto }: ввод счёта, исправление сыгранного, матч ждёт админа, расписание раскрыто.
export function pokazTurnira(L, t, ms, o = {}) {
  const p = plan(t, ms);
  const gp = t.vid === "gp";
  o = { ...o, gp };
  let h = "";
  for (const g of Object.keys(p.gruppy)) {
    const zag = t.vid === "krug" ? "Участники" : "Группа " + g;
    // До первого счёта: просто состав группы, без нулей в таблице.
    if (!ms.length) h += `<div class="stage">${esc(zag)}</div><div class="pan sostav">${p.gruppy[g].table.map((r) => `<span>${imya(L, r.id)}</span>`).join("")}</div>`;
    else h += tablica(L, p.gruppy[g].table, t.vid === "krug" ? "Таблица" : "Группа " + g);
  }
  if (gp) h += '<p class="sub" style="margin-top:var(--s2)">Из каждой группы выходят двое. Равные очки: личная встреча, разница, забитые.</p>';

  if (p.tury.length) {
    const tury = p.tury.map((tur) => `<div class="lbl tur">Тур ${tur.n}</div>${tur.matches.map((fx) => stroka(L, fx, o)).join("")}` +
      (tur.otdyh.length ? `<div class="otd">Отдыхает: ${tur.otdyh.map((id) => imya(L, id)).join(", ")}</div>` : "")).join("");
    h += `<details class="blk" ${o.otkryto ? "open" : ""}><summary>Расписание: ${p.tury.length} ${p.tury.length < 5 ? "тура" : "туров"}${icon("down")}</summary><div class="rasp">${tury}</div></details>`;
  }

  if (p.setka.length) {
    h += `<div class="stage">${t.vid === "bitva" ? "Серия до 3 побед" : "Плей-офф"}</div>`;
    // Матч за 3-е место играют перед финалом: он и стоит выше.
    for (const r of p.setka) {
      if (r.stage === "f" && p.third) h += `<div class="lbl" style="margin-top:var(--s3)">${STAGES["3rd"]}</div><div class="pan setka">${stroka(L, p.third, o)}</div>`;
      h += `<div class="lbl" style="margin-top:var(--s3)">${esc(STAGES[r.stage])}</div><div class="pan setka">` + r.fxs.map((fx) => fx.bye
        ? `<div class="m fx"><span class="a wn">${imya(L, fx.w)}</span><span class="sc"><small>без игры</small></span><span class="b mesto">дальше</span></div>`
        : stroka(L, fx, o)).join("") + "</div>";
    }
  }
  return h;
}
