// Список клубов лиги (1.0.0) и экран выключенного клуба. Главная клуба: js/ui/glavnaya.js.
// Клуб выбирают в шапке (js/ui/vybor.js) или здесь: адрес #/klub/<клуб> запоминает выбор и открывает главную.

import { bar, esc, icon, mono, slovo, title } from "./vid.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { mozhet } from "../deystviya.js?v=4a4fc587";

export function kluby(L, kv) {
  const n = L.db.clubs.length;
  const rows = L.db.clubs.map((c) => {
    const ch = L.champion(c.id);
    const lyudey = L.clubPlayers(c.id).length;
    const pod = [c.town, `${lyudey} ${slovo(lyudey, "игрок", "игрока", "игроков")}`, c.off ? "выключен" : ""].filter(Boolean).join(" · ");
    return `<a class="pan vyb ${c.id === kv ? "on" : ""}" href="#/klub/${esc(c.id)}">${mono(c.name)}<span class="vyb-t"><b>${esc(c.name)}</b><small>${esc(pod)}</small>
      ${ch && L.player(ch.id) ? `<small class="g">${icon("cup", 16)} ${esc(L.player(ch.id).name)}</small>` : ""}</span>${c.id === kv ? icon("ok", 22) : icon("next", 22)}</a>`;
  }).join("");
  let h = bar("#/glavnaya") + title("Клубы лиги", `${n} ${slovo(n, "игротека", "игротеки", "игротек")}. Нажмите клуб: главная, турниры и рейтинг покажут его.`) + rows;
  if (mozhet({ rol: SOST.rol, klub: SOST.klub }, "klub")) h += `<a class="btn b2" href="#/pult/kluby" style="margin-top:var(--s3)">${icon("plus", 20)}Добавить клуб</a>`;
  return h;
}

// Клуб выключен или удалён (0.7.0): вместо главной клуба, его таблицы и турниров.
export function klubZakryt(L, id) {
  const c = L.club(id);
  return bar() + title(c ? c.name : "Клуб", c ? c.town : "") +
    `<div class="pan"><div class="lbl">Клуб выключен</div><p>Клуб, его таблица и турниры сейчас не видны. Ваши матчи и очки сохранены: они вернутся, когда клуб включат.</p>
    <p class="sub" style="margin:var(--s2) 0 0">Вопросы: к владельцу клуба.</p></div>
    <div class="btns"><button class="btn b1" type="button" data-open="kluby">Выбрать другой клуб</button><a class="btn b2" href="#/reiting/liga">Рейтинг лиги</a></div>`;
}
