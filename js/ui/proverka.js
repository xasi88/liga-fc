// Служебный экран для проверки вида: карточка с N ачивками (0, 1, 6, 40).
// Адрес: #/proverka/40. В меню его нет. Правило: спецификация, «Как ачивки видны на экране», п. 6.

import { bar, title } from "./vid.js?v=40bb89a0";
import { achGrid, achRow } from "./karta.js?v=40bb89a0";
import { ACHIVKI } from "../calc/achivki.js?v=40bb89a0";

export function proverkaAchivok(L, n) {
  const tiers = ["bronze", "silver", "gold"];
  const list = [];
  for (let i = 0; i < Math.max(n, ACHIVKI.length); i++) {
    const def = { ...ACHIVKI[i % ACHIVKI.length], id: "x" + i, name: i < ACHIVKI.length ? ACHIVKI[i].name : "Очень длинное имя ачивки " + i };
    const has = i < n;
    list.push({ def, level: has ? 1 : 0, tier: has ? tiers[i % 3] : null, date: has ? `2026-12-${String(1 + (i % 28)).padStart(2, "0")}` : null, value: 0 });
  }
  return bar("#/profil") + title(`Проверка: ${n} ачивок`) + achRow(L.me, list) + achGrid(list);
}
