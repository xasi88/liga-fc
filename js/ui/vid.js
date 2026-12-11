// Общие кусочки экранов: значки, шапка, имена, даты. Вид по docs/Брендбук.md.
// Значки свои: линия 2, скруглённые концы, 24 точки. Без звёзд и крестов (общий запрет).

import { SOST } from "../sostoyanie.js?v=40c28294";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const P = {
  klub: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  tablicy: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  turniry: '<path d="M3 5h5v6H3M3 13h5v6H3M8 8h4v8h-4M12 12h9"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  share: '<path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  vs: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  // Ачивки
  flag: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
  cup: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>',
  cups: '<path d="M4 5h7v4a3.5 3.5 0 0 1-7 0zM13 5h7v4a3.5 3.5 0 0 1-7 0zM7.5 12.5V17M16.5 12.5V17M4 20h16"/>',
  medal: '<path d="M8 3l4 6 4-6"/><circle cx="12" cy="15" r="6"/><circle cx="12" cy="15" r="2.5"/>',
  pad: '<path d="M7 8h10a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L14 14h-4l-1.6 1.8A3 3 0 0 1 3 14v-2a4 4 0 0 1 4-4z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="11.5" r=".6"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  hammer: '<path d="M14 4l6 6-3 3-6-6zM11 7l-8 8 3 3 8-8"/>',
  crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
  castle: '<path d="M4 21V9h3v3h3V9h4v3h3V9h3v12zM10 21v-4h4v4"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  ring: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
};

export function icon(name, size = 24, extra = "") {
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${P[name] || ""}</svg>`;
}

const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const MONTHS_FULL = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

export function dateShort(iso) {
  const [, m, d] = iso.split("-");
  return `${+d} ${MONTHS[+m - 1]}`;
}

export function dateLong(iso) {
  const [, m, d] = iso.split("-");
  return `${+d} ${MONTHS_FULL[+m - 1]}`;
}

// Шапка экрана: знак, «Лига FC», кнопка назад по желанию.
export function bar(back) {
  const b = back ? `<a class="back" href="${back}" aria-label="Назад">${icon("back")}</a>` : "";
  // Пометка «Пробные данные» только в пробном режиме: с настоящей базой её быть не должно.
  const metka = SOST.rezhim !== "proba" ? "" : '<span class="proba">Пробные данные</span>';
  return `<div class="bar">${b}<img src="brand/znak.svg" alt="" width="28" height="28"><span>Лига FC</span>${metka}</div>`;
}

export function title(h, sub) {
  return `<h1 class="h1">${esc(h)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}`;
}

export function playerLink(L, id, cls = "") {
  const p = L.player(id);
  return `<a class="pl-link ${cls}" href="#/igrok/${id}">${esc(p ? p.name : "?")}</a>`;
}

// Слово по числу: slovo(1, "тур", "тура", "туров").
export function slovo(n, odin, dva, mnogo) {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? mnogo : b === 1 ? odin : b > 1 && b < 5 ? dva : mnogo;
}

export function placeClass(n) {
  return n === 1 ? "g" : n === 2 ? "s" : n === 3 ? "br" : "";
}

export function formDots(form) {
  const t = { w: "Победа", d: "Ничья", l: "Поражение" };
  return `<span class="form">${form.map((r) => `<i class="f-${r}" title="${t[r]}"></i>`).join("")}</span>`;
}

// Нижнее меню: Клуб, Таблицы, Турниры, Профиль (брендбук, раздел 6).
export const TABS = [["klub", "Клуб"], ["tablicy", "Таблицы"], ["turniry", "Турниры"], ["profil", "Профиль"]];

export function nav(active) {
  return TABS.map(([id, name]) =>
    `<a href="#/${id}" class="${id === active ? "on" : ""}" ${id === active ? 'aria-current="page"' : ""}>${icon(id)}<span>${name}</span></a>`).join("");
}

// Короткое сообщение внизу экрана, без окон поверх.
export function toast(text) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2600);
}
