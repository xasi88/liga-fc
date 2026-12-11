// Общее для экранов с записью: поле формы, список выбора, вопрос «вы уверены?», ошибка базы простыми словами.

import { esc } from "./vid.js?v=98140023";

export const fld = (label, input) => `<label class="fld"><span>${esc(label)}</span>${input}</label>`;
export const vybor = (name, opts, val) =>
  `<select name="${name}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;

// Вопрос «вы уверены?»: в Telegram своим окном, в браузере обычным.
export function sprosit(text) {
  const tg = globalThis.Telegram && Telegram.WebApp;
  if (tg && tg.initData && tg.showConfirm) return new Promise((r) => tg.showConfirm(text, r));
  return Promise.resolve(confirm(text));
}

export const netSvyazi = (e) => { const t = String(e && e.message || e); return !/PERMISSION|PRECONDITION|ALREADY_EXISTS|UNAUTH/i.test(t) && /fetch|network|Failed|Load failed/i.test(t); };
export const izmenilos = (e) => /FAILED_PRECONDITION|precondition|ALREADY_EXISTS/.test(String(e && e.message || e));
export function oshibkaTekst(e) {
  const t = String(e && e.message || e);
  if (/PERMISSION|permission/.test(t)) return "Нет прав на это действие.";
  if (izmenilos(e)) return "Данные успели измениться. Обновили, повторите.";
  if (/UNAUTH|нет входа|TOKEN|CREDENTIAL/i.test(t)) return "Вход устарел. Закройте лигу и откройте снова.";
  if (netSvyazi(e)) return "Нет связи. Проверьте интернет.";
  return "Не получилось: " + t;
}

// Игрок с таким именем уже есть в клубе (0.5.5): спросить, чтобы не завести одного человека дважды.
export async function imyaZanyato(L, name, club) {
  const n = name.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
  const est = L.db.players.some((p) => p.club === club && p.name.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ") === n);
  if (!est) return false;
  return !(await sprosit(`Игрок «${name}» уже есть в этом клубе. Добавить ещё одного с тем же именем?`));
}
