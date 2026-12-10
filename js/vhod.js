// Вход и роль. Сервера нет (решение автора 2026-12-09): роль даёт одноразовая ссылка-приглашение.
// Ссылка ведёт в мини-приложение с кодом (?inv=КОД или start_param inv_КОД). Приложение создаёт
// анонимный аккаунт Firebase, записывает пользователя с ролью из приглашения и гасит приглашение.
// Обе записи идут разом, правила базы (firestore.rules) пропускают их, только если код жив.
// Имя и фото берём из Telegram: это подпись к роли, роль от них не зависит.

import { SOST } from "./sostoyanie.js?v=a1f5aaa8";
import { doc, uid, vhod, vhodBylo, zapis } from "./fb.js?v=a1f5aaa8";

export function tgUser() {
  const tg = globalThis.Telegram && Telegram.WebApp;
  const u = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  return u ? { tg: u.id, name: [u.first_name, u.last_name].filter(Boolean).join(" "), photo: u.photo_url || "" } : null;
}

export function kodPriglasheniya() {
  const tg = globalThis.Telegram && Telegram.WebApp;
  const sp = tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param;
  if (sp && sp.startsWith("inv_")) return sp.slice(4);
  return new URLSearchParams(location.search).get("inv");
}

// Принять приглашение. Возвращает текст ошибки или null.
export async function prinyat(kod) {
  await vhod();
  const inv = await doc("invites/" + kod).catch(() => null);
  if (!inv) return "Ссылка не найдена. Попросите новую.";
  if (inv.used) return "Ссылка уже использована. Попросите новую.";
  if (inv.until && inv.until < new Date().toISOString()) return "Срок ссылки прошёл. Попросите новую.";
  const me = uid();
  const u = tgUser() || { tg: 0, name: "", photo: "" };
  const user = { role: inv.role, inv: kod, tg: u.tg, name: u.name, photo: u.photo, at: new Date() };
  if (inv.club) user.club = inv.club;
  if (inv.player) user.player = inv.player;
  const { upd, id, ...staroe } = inv;
  try {
    await zapis([
      { path: "users/" + me, data: user, est: false },
      { path: "invites/" + kod, data: { ...staroe, until: staroe.until ? new Date(staroe.until) : undefined, used: true, by: me, at: new Date() }, est: true },
    ]);
  } catch (e) {
    return "Не получилось принять ссылку (" + e.message + ").";
  }
  return null;
}

// Кто открыл приложение. Ничего не ломает: без сети и без входа человек просто гость.
export async function ktoVoshel() {
  SOST.polzovatel = tgUser();
  SOST.rol = "gost";
  const kod = kodPriglasheniya();
  if (kod) {
    const oshibka = await prinyat(kod);
    SOST.priglashenie = oshibka || "ok";
    history.replaceState(null, "", location.pathname + location.hash);
  }
  try {
    const a = await vhodBylo();
    if (!a) return SOST;
    const u = await doc("users/" + a.uid);
    if (u) {
      SOST.rol = u.role;
      SOST.igrok = u.player || null;
      SOST.klub = u.club || null;
    }
  } catch (e) {
    SOST.oshibka = "вход не удался (" + e.message + ")";
  }
  return SOST;
}
