// Вход и роль. Сервера нет (решение автора 2026-12-09): роль даёт одноразовая ссылка-приглашение.
// Ссылка ведёт в мини-приложение с кодом (?inv=КОД или start_param inv_КОД). Приложение создаёт
// анонимный аккаунт Firebase, записывает пользователя с ролью из приглашения и гасит приглашение.
// Обе записи идут разом, правила базы (firestore.rules) пропускают их, только если код жив.
// Имя и фото берём из Telegram: это подпись к роли, роль от них не зависит.

import { SOST } from "./sostoyanie.js?v=4a4fc587";
import { doc, klyuchVhoda, postavitKlyuch, uid, vhod, vhodBylo, zapis } from "./fb.js?v=4a4fc587";
import { izOblaka, sverka, vOblako } from "./oblako.js?v=4a4fc587";
import { kodIzSsylki } from "./perenos.js?v=4a4fc587";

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

// Старшинство ролей: по ссылке роль не понижается.
const VES = { gost: 0, igrok: 1, sudya: 2, admin: 3, org: 4 };

// Что записать пользователю по приглашению (0.5.5, решение автора 2026-12-10: у человека может быть
// и роль в клубе, и свой профиль игрока). u: пользователь из базы или null. Возвращает { data } или { oshibka }.
//   человека ещё нет: новая запись с ролью из ссылки;
//   ссылка игроку: к роли добавляется профиль игрока, роль и клуб остаются;
//   ссылка админа или судьи: роль и клуб из ссылки, профиль игрока остаётся.
export function poPriglasheniyu(u, inv, kod, tg) {
  const podpis = { tg: tg.tg, name: tg.name, photo: tg.photo, at: new Date() };
  if (!u) {
    const data = { role: inv.role, inv: kod, ...podpis };
    if (inv.club) data.club = inv.club;
    if (inv.player) data.player = inv.player;
    return { data, novyi: true };
  }
  if (inv.role === "igrok") {
    if (!inv.player) return { oshibka: "В ссылке нет игрока. Попросите новую." };
    if (u.player && u.player !== inv.player) return { oshibka: "К вам уже привязан другой профиль игрока. Объединить профили может организатор." };
    return { data: { player: inv.player, inv: kod, ...podpis } };
  }
  if (u.role === "org") return { oshibka: "Вы организатор: эта ссылка вам не нужна." };
  if (u.role === inv.role && (u.club || null) === (inv.club || null)) return { oshibka: "Эта роль у вас уже есть." };
  if ((VES[u.role] || 0) > (VES[inv.role] || 0)) return { oshibka: "У вас роль выше, чем в ссылке. Сменить роль может организатор." };
  const data = { role: inv.role, inv: kod, ...podpis };
  if (inv.club) data.club = inv.club;
  return { data };
}

// Принять приглашение. Возвращает текст ошибки, null (принято) или "" (эту ссылку человек уже принял раньше).
export async function prinyat(kod) {
  await vhod();
  const me = uid();
  const inv = await doc("invites/" + kod).catch(() => null);
  if (!inv) return "Ссылка не найдена. Попросите новую.";
  // Ту же ссылку открыли снова (кнопка в чате Telegram остаётся): роль уже выдана, ошибки нет.
  if (inv.used && inv.by === me) return "";
  if (inv.used) return "Эту ссылку уже принял другой человек. Попросите новую.";
  if (inv.until && inv.until < new Date().toISOString()) return "Срок ссылки прошёл. Попросите новую.";
  const u = await doc("users/" + me).catch(() => null);
  const r = poPriglasheniyu(u, inv, kod, tgUser() || { tg: 0, name: "", photo: "" });
  if (r.oshibka) return r.oshibka;
  const { upd, id, ...staroe } = inv;
  try {
    await zapis([
      r.novyi ? { path: "users/" + me, data: r.data, est: false } : { path: "users/" + me, data: r.data, chast: true, est: true },
      { path: "invites/" + kod, data: { ...staroe, until: staroe.until ? new Date(staroe.until) : undefined, used: true, by: me, at: new Date() }, est: true },
    ]);
  } catch (e) {
    return /PERMISSION/i.test(e.message) ? "Ссылка не подошла. Попросите новую у того, кто её дал." : "Не получилось принять ссылку. Проверьте интернет и откройте её ещё раз.";
  }
  return null;
}

// Кто открыл приложение. Ничего не ломает: без сети и без входа человек просто гость.
export async function ktoVoshel() {
  SOST.polzovatel = tgUser();
  SOST.rol = "gost";
  // Вход идёт за аккаунтом Telegram (0.5.6): ключ из облака Telegram главнее ключа этого устройства.
  const obl = await izOblaka();
  const sv = sverka(klyuchVhoda(), obl);
  if (sv.vzyat) postavitKlyuch(sv.vzyat);
  const kod = kodPriglasheniya();
  if (kod) {
    const oshibka = await prinyat(kod).catch(() => "Не получилось принять ссылку. Проверьте интернет и откройте её ещё раз.");
    SOST.priglashenie = oshibka === "" ? null : oshibka || "ok";
    history.replaceState(null, "", location.pathname + location.hash);
  }
  try {
    const a = await vhodBylo();
    const u = a && await doc("users/" + a.uid);
    if (u) {
      SOST.rol = u.role;
      SOST.igrok = u.player || null;
      SOST.klub = u.club || null;
    }
  } catch (e) {
    SOST.oshibka = "вход не удался (" + e.message + ")";
  }
  // Вход на устройстве (0.6.0): человек пришёл из приложения по ссылке бота vhod_КОД.
  const tg = globalThis.Telegram && Telegram.WebApp;
  SOST.perenos = tg && tg.initData ? kodIzSsylki(tg.initDataUnsafe && tg.initDataUnsafe.start_param) : null;
  // Ключ этого устройства новый или обновился: положить копию в облако Telegram.
  const mest = klyuchVhoda();
  if (mest && mest !== obl) vOblako(mest);
  return SOST;
}
