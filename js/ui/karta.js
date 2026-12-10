// Части карточки игрока: золотая карточка, паутинка, строка ачивок и сетка ачивок.
// Правило показа ачивок (спецификация): значки одного размера, в карточке 6 последних и кнопка «Все ачивки (N)».

import { esc, icon } from "./vid.js?v=5a15a310";
import { AXES } from "../calc/igrok.js?v=5a15a310";
import { earned, LEVEL_NAMES } from "../calc/achivki.js?v=5a15a310";

export const ACH_IN_ROW = 6;

export function goldCard(L, id, s, sub) {
  const p = L.player(id);
  return `<div class="card"><div class="rt"><b class="num">${s.rating}</b><span>Рейтинг<br>${esc(sub || L.club(p.club).name)}</span></div>
    <div class="nm">${esc(p.name)}</div>${s.few ? '<div class="few">Мало матчей, рейтинг пока неточный</div>' : ""}</div>`;
}

// Паутинка шестиугольником. sp2: вторая паутинка для сравнения (золотом).
export function radar(sp, sp2) {
  const cx = 170, cy = 125, R = 95;
  const pt = (i, r) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const poly = (f) => AXES.map(([k], i) => pt(i, f(k)).map((v) => v.toFixed(1)).join(",")).join(" ");
  const val = (s) => (k) => (R * (s[k] - 20)) / 79;
  let g = `<g fill="none" stroke="rgba(160,200,230,.22)"><polygon points="${poly(() => R)}"/><polygon points="${poly(() => R * 0.66)}"/><polygon points="${poly(() => R * 0.33)}"/>`;
  g += AXES.map((_, i) => `<path d="M${cx} ${cy}L${pt(i, R).map((v) => v.toFixed(1)).join(" ")}"/>`).join("") + "</g>";
  if (sp2) g += `<polygon class="them" points="${poly(val(sp2))}"/>`;
  g += `<polygon class="me" points="${poly(val(sp))}"/>`;
  const anchor = ["middle", "start", "start", "middle", "end", "end"];
  const off = [[0, -12], [10, -4], [10, 12], [0, 22], [-10, 12], [-10, -4]];
  g += AXES.map(([k, name], i) => {
    const [x, y] = pt(i, R);
    const v = sp2 ? `${sp[k]}<tspan class="g" style="fill:var(--gold)"> ${sp2[k]}</tspan>` : sp[k];
    return `<text x="${(x + off[i][0]).toFixed(1)}" y="${(y + off[i][1]).toFixed(1)}" text-anchor="${anchor[i]}">${name.toUpperCase()} <tspan>${v}</tspan></text>`;
  }).join("");
  return `<svg class="radar" viewBox="0 0 340 260" role="img" aria-label="Паутинка игрока">${g}</svg>`;
}

export function badge(a, size) {
  const cls = a.level ? a.tier : "none";
  const t = a.level ? `${a.def.name}, ${LEVEL_NAMES[a.tier].toLowerCase()}` : `${a.def.name}, ещё нет`;
  return `<span class="badge ${cls}" title="${esc(t)}" ${size ? `style="width:${size}px"` : ""}>${icon(a.def.icon)}</span>`;
}

// Строка в карточке: последние 6 полученных. Пустые места пунктиром, чтобы строка не прыгала.
export function achRow(id, list) {
  const got = earned(list);
  const show = got.slice(0, ACH_IN_ROW);
  const cells = show.map((a) => badge(a)).concat(Array(ACH_IN_ROW - show.length).fill('<span class="slot"></span>'));
  return `<a class="pan" href="#/achivki/${id}" style="display:block"><div class="lbl">Ачивки</div>
    <div class="ach-row">${cells.join("")}</div>
    <div class="ach-more"><span>Все ачивки (${got.length})</span>${icon("next")}</div></a>`;
}

// Сетка всех ачивок: сверху полученные, ниже серые ещё не полученные.
export function achGrid(list) {
  const got = earned(list);
  const rest = list.filter((a) => !a.level);
  const cell = (a) => `<div class="ach ${a.level ? "" : "none"}">${badge(a, 64)}<b>${esc(a.def.name)}</b>
    <small>${a.level ? `${LEVEL_NAMES[a.tier]}, ${a.date.split("-").reverse().slice(0, 2).join(".")}` : esc(a.def.desc)}</small></div>`;
  let h = "";
  if (got.length) h += `<div class="lbl">Получено: ${got.length}</div><div class="ach-grid">${got.map(cell).join("")}</div>`;
  if (rest.length) h += `<div class="lbl" style="margin-top:var(--s6)">Ещё впереди: ${rest.length}</div><div class="ach-grid">${rest.map(cell).join("")}</div>`;
  return h || '<div class="empty">Ачивок пока нет</div>';
}
