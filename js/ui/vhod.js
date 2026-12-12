// Экран без клубов: база грузится, недоступна или ещё пустая.
// Профиль человека без карточки игрока с 1.0.0 показывает js/ui/profil.js (вкладка «Профиль»).

import { bar, title } from "./vid.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { mozhet } from "../deystviya.js?v=4a4fc587";

const p = (t) => `<p class="sub" style="margin-top:var(--s4)">${t}</p>`;

export function ekranVhoda(gotovo) {
  if (!gotovo) return bar() + '<div class="empty">Загружаем лигу…</div>';
  if (SOST.oshibka) return bar() + title("Нет связи с лигой") + p("Проверьте интернет и откройте лигу ещё раз.");
  // Организатор на пустой лиге: сразу путь к первому клубу.
  const org = mozhet({ rol: SOST.rol, klub: SOST.klub }, "klub");
  return bar() + title("Лига готовится") + p(org ? "В лиге ещё нет клубов. Добавьте первый клуб в пульте." : "Клубы появятся здесь, когда организатор их добавит.") +
    (org ? '<a class="btn b1" href="#/pult/kluby">Добавить клуб</a>' : "");
}
