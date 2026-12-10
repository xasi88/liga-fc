// «Смотреть как» (0.5.4, решение автора 2026-12-10): организатор проверяет приложение глазами админа клуба,
// судьи или игрока. Меняется только то, что видно на экране: SOST.rol, klub, igrok.
// Вход в базу остаётся организаторским, поэтому любые записи идут с правами организатора (firestore.rules).
// Выбор живёт до закрытия вкладки (sessionStorage), чтобы обновление страницы его не сбрасывало.

import { SOST } from "./sostoyanie.js?v=01807c69";

const KLYUCH = "ligafc-kak";
export const KAK_ROLI = ["admin", "sudya", "igrok"];

const hran = () => { try { return globalThis.sessionStorage || null; } catch { return null; } };

// Настоящий организатор: вошёл как org, даже если сейчас смотрит как другой.
export const nastoyashiyOrg = (s = SOST) => (s.kak ? s.kak.byl.rol : s.rol) === "org";

// Проверка выбора. Возвращает текст ошибки или null.
export function proverkaKak(rol, klub, igrok) {
  if (!KAK_ROLI.includes(rol)) return "Выберите, кем смотреть.";
  if ((rol === "admin" || rol === "sudya") && !klub) return "Выберите клуб.";
  if (rol === "igrok" && !igrok) return "Выберите игрока.";
  return null;
}

// Включить. igrokKlub: клуб выбранного игрока. Только для настоящего организатора.
export function vklyuchit(rol, klub, igrok, igrokKlub = null, s = SOST, h = hran()) {
  if (!nastoyashiyOrg(s)) return "Смотреть как другой может только организатор.";
  const o = proverkaKak(rol, klub, igrok);
  if (o) return o;
  const byl = s.kak ? s.kak.byl : { rol: s.rol, klub: s.klub, igrok: s.igrok };
  s.kak = { byl, rol };
  s.rol = rol;
  s.klub = rol === "igrok" ? igrokKlub : klub;
  s.igrok = rol === "igrok" ? igrok : null;
  if (h) h.setItem(KLYUCH, JSON.stringify({ rol, klub: s.klub, igrok: s.igrok }));
  return null;
}

// Выйти: вернуть организатора.
export function vyiti(s = SOST, h = hran()) {
  if (s.kak) Object.assign(s, s.kak.byl);
  s.kak = null;
  if (h) h.removeItem(KLYUCH);
}

// После входа: вернуть выбор, если вкладку обновили. Не организатор: выбор стирается.
export function vosstanovit(s = SOST, h = hran()) {
  if (!h) return;
  let v = null;
  try { v = JSON.parse(h.getItem(KLYUCH) || "null"); } catch { v = null; }
  if (!v) return;
  if (s.rol !== "org") { h.removeItem(KLYUCH); return; }
  if (vklyuchit(v.rol, v.klub, v.igrok, v.klub, s, h)) h.removeItem(KLYUCH);
}
