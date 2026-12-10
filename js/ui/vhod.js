// Экраны без игрока: загрузка базы и профиль человека, у которого ещё нет карточки игрока
// (организатор, админ, судья, гость).

import { bar, esc, icon, title } from "./vid.js?v=135799e1";
import { ROLI } from "./profil.js?v=135799e1";
import { SOST } from "../sostoyanie.js?v=135799e1";
import { VERSII } from "../version.js?v=135799e1";
import { mozhet } from "../deystviya.js?v=135799e1";

const p = (t) => `<p class="sub" style="margin-top:var(--s4)">${t}</p>`;

// Клубов ещё нет: база грузится или недоступна.
export function ekranVhoda(gotovo) {
  if (!gotovo) return bar() + '<div class="empty">Загружаем лигу…</div>';
  if (SOST.oshibka) return bar() + title("Нет связи с лигой") + p("Проверьте интернет и откройте лигу ещё раз.");
  return bar() + title("Лига готовится") + p("Клубы появятся здесь, когда организатор их добавит.");
}

function priglashenie() {
  const v = SOST.priglashenie;
  if (!v) return "";
  if (v === "ok") return `<div class="pan goldp"><div><div class="lbl">Ссылка принята</div><b>Вы ${esc(ROLI[SOST.rol] || "в лиге")}</b></div></div>`;
  return `<div class="pan"><div><div class="lbl">Ссылка не сработала</div><div>${esc(v)}</div></div></div>`;
}

export function bezIgroka(L) {
  const u = SOST.polzovatel;
  let h = bar() + priglashenie() + title(u && u.name ? u.name : "Профиль", "Роль: " + (ROLI[SOST.rol] || "гость"));
  if (SOST.rol === "org") h += p("Вы организатор лиги: видите и правите всё.");
  else if (SOST.rol === "admin" || SOST.rol === "sudya") {
    const c = SOST.klub && L.club(SOST.klub);
    h += p(`Ваш клуб: ${esc(c ? c.name : "не найден")}.`);
  } else h += p("Чтобы играть в лиге, скажите админу своего клуба: он добавит вас и пришлёт ссылку.");
  if (mozhet({ rol: SOST.rol, klub: SOST.klub }, "pult")) h += '<div class="btns"><a class="btn b1" href="#/pult">Пульт: турниры и счёт</a></div>';
  if (!u) h += p("Лига открыта не в Telegram. Откройте её через бота Лиги FC, чтобы войти.");
  h += `<details class="blk"><summary>Что нового, версия ${VERSII[0].v}${icon("down")}</summary><ul class="vers" style="padding:0 var(--s4) var(--s4)">${VERSII[0].items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>`;
  return h;
}
