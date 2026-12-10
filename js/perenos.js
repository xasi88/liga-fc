// Перенос входа на устройство (0.6.0, решение автора 2026-12-10).
// Лига FC живёт как отдельное приложение на телефоне. Telegram остаётся для входа: роль выдана там.
// Как это идёт:
//   1. Приложение на телефоне придумывает длинный случайный код и открывает бота со ссылкой vhod_КОД.
//   2. Мини-приложение в Telegram показывает те же 4 цифры и спрашивает «Это вы?».
//   3. После «да» оно кладёт ключ входа в базу, в запись perenos/КОД, на 10 минут.
//   4. Приложение на телефоне читает запись по своему коду, берёт ключ и убирает запись.
// Код знает только это устройство. Списком записи не читаются (firestore.rules).

import { doc, klyuchVhoda, LS, postavitKlyuch, udalit, vhodBylo, zapis } from "./fb.js?v=3cf6d78c";
import { BOT, kod } from "./deystviya.js?v=3cf6d78c";

const MESTO = "liga-fc-perenos";
export const SROK = 10 * 60 * 1000;

const mem = new Map();
const sklad = {
  get: (k) => (LS ? LS.getItem(k) : mem.get(k) ?? null),
  set: (k, v) => (LS ? LS.setItem(k, v) : mem.set(k, v)),
};

// 4 цифры из кода: человек сверяет их на двух экранах.
export function cifry(k) {
  let h = 7;
  for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return String(h % 10000).padStart(4, "0");
}

export const ssylkaVhoda = (k) => `https://t.me/${BOT}?startapp=vhod_${k}`;

// Код из ссылки бота: только наши знаки и не короче 20.
export const kodIzSsylki = (sp) => (/^vhod_[A-Za-z0-9]{20,40}$/.test(sp || "") ? sp.slice(5) : null);

// Ждём ли ответа Telegram. Вернёт { kod, at } или null (не начинали или срок прошёл).
export function ozhidanie(now = Date.now()) {
  let o = null;
  try { o = JSON.parse(sklad.get(MESTO) || "null"); } catch { o = null; }
  if (!o || !o.kod || now - o.at > SROK) return null;
  return o;
}

export function nachat(now = Date.now()) {
  const o = { kod: kod(24), at: now };
  sklad.set(MESTO, JSON.stringify(o));
  return o;
}

export const otmenit = () => sklad.set(MESTO, "null");

const godnyi = (v) => { try { const x = JSON.parse(v || "null"); return !!(x && x.uid && x.refresh); } catch { return false; } };

// Устройство: забрать ключ, если Telegram уже ответил. true: ключ получен, человек вошёл.
export async function zabrat(chitat = doc, ubrat = udalit) {
  const o = ozhidanie();
  if (!o) return false;
  const d = await chitat("perenos/" + o.kod).catch(() => null);
  if (!d || !godnyi(d.klyuch)) return false;
  postavitKlyuch(d.klyuch);
  otmenit();
  ubrat("perenos/" + o.kod).catch(() => {});
  return true;
}

// Telegram: отдать ключ входа устройству с кодом k. Вернёт null (отдано) или текст ошибки.
export async function otdat(k, now = Date.now()) {
  const a = await vhodBylo().catch(() => null);
  const kl = klyuchVhoda();
  if (!a || !kl) return "В этом Telegram ещё нет роли в лиге. Попросите ссылку у админа своего клуба.";
  try {
    await zapis([{ path: "perenos/" + k, data: { klyuch: kl, ot: a.uid, do: new Date(now + SROK) }, est: false }]);
  } catch (e) {
    return /PERMISSION/i.test(e.message) ? "В этом Telegram ещё нет роли в лиге. Попросите ссылку у админа своего клуба."
      : /ALREADY_EXISTS|FAILED_PRECONDITION/i.test(e.message) ? "Этот вход уже подтверждён. Вернитесь в приложение."
        : "Не получилось. Проверьте интернет и нажмите ещё раз.";
  }
  return null;
}
