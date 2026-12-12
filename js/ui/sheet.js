// Шторка снизу (1.0.0): выбор себя, выбор клуба, ввод счёта. Одна на всё приложение, живёт в #sheet.
// Закрывается: крестик, нажатие мимо, кнопка «Назад» телефона (шторка кладёт запись в историю).
// Пока шторка открыта, экран под ней не перерисовывается (js/ui/app.js, тихая догрузка).

import { esc, icon } from "./vid.js?v=4a4fc587";

let posle = null; // что сделать, когда шторку закрыли без действия

const mesto = () => document.getElementById("sheet");
export const otkryta = () => !!(typeof document !== "undefined" && mesto() && mesto().firstChild);

// html: тело шторки. naKlik(ev): нажатия внутри. posleZakrytiya: вызвать, когда закрыли без действия.
export function otkryt(zagolovok, html, naKlik, posleZakrytiya = null) {
  const el = mesto();
  const byla = otkryta();
  el.innerHTML = `<div class="sheet-bg" data-sheet="zakryt"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(zagolovok)}">
    <div class="sheet-h"><b>${esc(zagolovok)}</b><button type="button" data-sheet="zakryt" aria-label="Закрыть">${icon("close")}</button></div>
    <div class="sheet-b">${html}</div></div>`;
  el.onclick = async (ev) => {
    if (ev.target.closest('[data-sheet="zakryt"]')) return zakryt();
    // Ссылка на другой экран: сначала закрыть шторку (убрать её запись из истории), потом перейти.
    const a = ev.target.closest('a[href^="#/"]');
    if (a) { ev.preventDefault(); await zakryt(false, true); location.hash = a.getAttribute("href"); return; }
    if (naKlik) naKlik(ev);
  };
  posle = posleZakrytiya;
  document.body.classList.add("sheet-open");
  if (!byla) history.pushState({ sheet: 1 }, "");
  return el.querySelector(".sheet-b");
}

// Тело открытой шторки: заменить список (поиск, смена клуба).
export const telo = () => (otkryta() ? mesto().querySelector(".sheet-b") : null);

// izIstorii: закрывает кнопка «Назад» телефона, запись истории уже снята. tiho: не звать posleZakrytiya.
// Возвращает обещание: история готова, можно переходить на другой экран.
export function zakryt(izIstorii = false, tiho = false) {
  if (!otkryta()) return Promise.resolve();
  const el = mesto();
  el.innerHTML = "";
  el.onclick = null;
  document.body.classList.remove("sheet-open");
  const p = posle;
  posle = null;
  if (p && !tiho) p();
  if (izIstorii || !(history.state && history.state.sheet)) return Promise.resolve();
  return new Promise((gotovo) => {
    const t = setTimeout(gotovo, 300);
    window.addEventListener("popstate", () => { clearTimeout(t); gotovo(); }, { once: true });
    history.back();
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => zakryt(true));
  window.addEventListener("hashchange", () => zakryt(true, true));
}
