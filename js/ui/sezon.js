// Сезон в пульте организатора и предупреждение о залах без чемпиона.
// Сезоны по календарю (0.4.5): js/calc/sezony.js.

import { dateLong, esc, icon } from "./vid.js?v=34810f9b";
import { sleduyushiy } from "../calc/sezony.js?v=34810f9b";

// Чемпионы залов: [{ club, id }] и залы без чемпиона.
export function chempionyZalov(L) {
  const est = [], net = [];
  for (const c of L.db.clubs) {
    const ch = L.champion(c.id);
    if (ch && ch.id && L.player(ch.id)) est.push({ club: c, id: ch.id });
    else net.push(c);
  }
  return { est, net };
}

// Предупреждение: у этих залов нет таблицы, в Лиге чемпионов их не будет.
export function bezChempiona(L) {
  const { net } = chempionyZalov(L);
  if (!net.length) return "";
  return `<div class="pan" style="display:block"><div class="lbl">Нет чемпиона: ${net.map((c) => esc(c.name)).join(", ")}</div>
    <p class="sub" style="margin:var(--s2) 0 0">Чемпион зала: первый в таблице клуба за сезон. Таблица появляется после законченного турнира клуба. Пока её нет, этот зал в Лиге чемпионов не участвует.</p></div>`;
}

// Сезон в пульте организатора (0.4.5): только что идёт и когда следующий. Сезоны меняются сами по календарю.
export function sezonPulta(L) {
  const s = L.sezon, dalee = sleduyushiy(s);
  const { est } = chempionyZalov(L);
  return `<div class="stage">Сезон</div><div class="pan" style="display:block"><div class="lbl">Идёт сезон</div><b>${esc(s.name)}</b>
    <p class="sub" style="margin:var(--s2) 0">До ${dateLong(s.to)}. С ${dateLong(dalee.from)} начнётся ${esc(dalee.name.toLowerCase())}. Сезоны меняются сами, каждый турнир попадает в сезон по своей дате.</p>
    ${new Set(est.map((x) => x.id)).size > 1 ? `<a class="btn b2" href="#/novyi/cl">${icon("ring")}Провести Лигу чемпионов</a>` : ""}</div>` + bezChempiona(L);
}
