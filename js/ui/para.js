// Пара игроков на экране (1.0.0): большая карточка матча для очереди турнира и главной,
// строка сыгранного матча. Прогноз считается по Эло (js/calc/lenta.js), когда оба уже играли.

import { av, esc } from "./vid.js?v=4a4fc587";
import { prognoz } from "../calc/lenta.js?v=4a4fc587";
import { STAGES } from "../calc/match.js?v=4a4fc587";

export const etapFx = (fx) => (fx.stage === "group" ? "Группа " + (fx.g || "") : STAGES[fx.stage] || "");
export const imya = (L, id) => esc((L.player(id) || { name: "?" }).name);

// Карточка матча, который ещё не сыгран.
// o: { nad: подпись сверху, sprava: подпись справа, sered: что в середине, attr: атрибуты кнопки, href: ссылка,
//      krupno: большая карточка со знаками игроков и прогнозом (матч, который играют сейчас) }.
export function kartaMatcha(L, fx, o = {}) {
  const pr = o.krupno ? prognoz(L.elo, fx.a, fx.b) : { tochno: false };
  const storona = (id, cls) => `<span class="mc-p ${cls} ${id === L.me ? "ya" : ""}">${o.krupno ? av((L.player(id) || { name: "?" }).name, id === L.me ? "me" : "") : ""}<b>${imya(L, id)}</b></span>`;
  const vnutri = `<span class="mc-top"><span>${esc(o.nad || "")}</span>${o.sprava ? `<span>${esc(o.sprava)}</span>` : ""}</span>
    <span class="mc-row">${storona(fx.a, "a")}<span class="mc-s ${o.attr ? "act" : ""}">${o.sered || ":"}</span>${storona(fx.b, "b")}</span>
    ${pr.tochno ? `<span class="mc-pr" title="Прогноз по рейтингу Эло"><i class="num">${pr.a}%</i><span class="mc-bar"><u style="width:${pr.a}%"></u></span><i class="num">${pr.b}%</i></span>` : ""}`;
  const cls = `mc ${o.krupno ? "big" : ""}`;
  if (o.attr) return `<button class="${cls}" type="button" ${o.attr}>${vnutri}</button>`;
  return o.href ? `<a class="${cls}" href="${o.href}">${vnutri}</a>` : `<div class="${cls}">${vnutri}</div>`;
}

// Строка сыгранного матча: имя, счёт, имя. attr: атрибуты кнопки (исправить счёт).
export function strokaMatcha(L, m, o = {}) {
  const w = m.ga > m.gb ? m.a : m.gb > m.ga ? m.b : m.pw || null;
  const pod = m.teh ? "<small>неявка</small>" : m.ga === m.gb && m.pw ? "<small>пен.</small>" : "";
  const kl = (id) => `${w === id ? "wn" : ""} ${id === L.me ? "ya" : ""}`;
  const row = `<span class="a ${kl(m.a)}">${imya(L, m.a)}</span><span class="sc num">${m.ga}:${m.gb}${pod}</span><span class="b ${kl(m.b)}">${imya(L, m.b)}</span>${o.nad ? `<i class="gb">${esc(o.nad)}</i>` : ""}`;
  return o.attr ? `<button class="m fx vn" type="button" ${o.attr}>${row}</button>` : `<div class="m fx">${row}</div>`;
}
