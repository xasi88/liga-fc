// Вход идёт за аккаунтом Telegram (0.5.6).
// Было: ключ входа лежал только в памяти одного окна Telegram (localStorage). Человек принимал ссылку
// админа, открывал лигу с другого устройства или из другого окна, и приложение его не узнавало:
// пульта нет, а ссылка «уже использована».
// Стало: копия ключа лежит в облаке Telegram (Telegram.WebApp.CloudStorage). Оно своё у каждого
// аккаунта Telegram и общее для всех его устройств. Читать его может только наш бот у этого человека.
// Вне Telegram (сайт в браузере) облака нет: ключ остаётся в памяти браузера, как раньше.

const KLYUCH = "vhod";

const sklad = () => {
  const tg = globalThis.Telegram && globalThis.Telegram.WebApp;
  return tg && tg.initData && tg.CloudStorage && tg.isVersionAtLeast && tg.isVersionAtLeast("6.9") ? tg.CloudStorage : null;
};

// Ответ облака или null (ошибка, нет ответа за ms). Приложение из-за облака не зависает.
const zhdat = (fn, ms) => new Promise((r) => {
  const t = setTimeout(() => r(null), ms);
  try { fn((e, v) => { clearTimeout(t); r(e ? null : v); }); } catch { clearTimeout(t); r(null); }
});

export const izOblaka = (s = sklad(), ms = 4000) => (s ? zhdat((cb) => s.getItem(KLYUCH, cb), ms).then((v) => v || null) : Promise.resolve(null));
export const vOblako = (v, s = sklad(), ms = 4000) => (s ? zhdat((cb) => s.setItem(KLYUCH, v, cb), ms) : Promise.resolve(null));

const razobrat = (v) => { try { const x = JSON.parse(v || "null"); return x && x.uid && x.refresh ? x : null; } catch { return null; } };

// Какой ключ взять. mestnoe: ключ этого устройства, oblako: ключ из облака Telegram (строки или null).
// В облаке другой аккаунт: взять его (vzyat), роль выдана ему. Тот же аккаунт или облако пустое: ничего не брать.
export function sverka(mestnoe, oblako) {
  const m = razobrat(mestnoe), o = razobrat(oblako);
  return { vzyat: o && (!m || m.uid !== o.uid) ? oblako : null };
}
