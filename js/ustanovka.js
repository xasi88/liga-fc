// Установка на телефон (0.6.0, решение автора 2026-12-10): Лига FC живёт как отдельное приложение.
// Сайт ставится на экран телефона со своим значком и открывается без адресной строки.
// Android и компьютер: Chrome сам даёт окно установки (beforeinstallprompt), мы показываем свою кнопку.
// iPhone: окна установки нет, человек ставит сам: «Поделиться», потом «На экран Домой».

export const SAIT = "https://ligafc.jumma.site/";

let okno = null;      // отложенное окно установки Chrome
let posle = () => {}; // что сделать, когда кнопка появилась или пропала

export const vTelegram = () => !!(globalThis.Telegram && globalThis.Telegram.WebApp && globalThis.Telegram.WebApp.initData);

// Открыто как установленное приложение, а не вкладка браузера.
export const otdelno = (w = globalThis) =>
  !!((w.matchMedia && w.matchMedia("(display-mode: standalone)").matches) || (w.navigator && w.navigator.standalone === true));

export const ios = (n = globalThis.navigator || {}) =>
  /iPhone|iPad|iPod/.test(n.userAgent || "") || (n.platform === "MacIntel" && n.maxTouchPoints > 1);

export const mozhnoStavit = () => !!okno;

// Что показать человеку про установку: "" (уже стоит), "knopka", "ios", "telegram", "brauzer".
export function vidUstanovki(s = { telegram: vTelegram(), otdelno: otdelno(), okno: mozhnoStavit(), ios: ios() }) {
  if (s.telegram) return "telegram";
  if (s.otdelno) return "";
  if (s.okno) return "knopka";
  return s.ios ? "ios" : "brauzer";
}

// Показать окно установки. true: человек согласился.
export async function postavit() {
  if (!okno) return false;
  const o = okno;
  okno = null;
  o.prompt();
  const r = await o.userChoice.catch(() => null);
  posle();
  return !!r && r.outcome === "accepted";
}

// Запуск: слушать окно установки и включить службу работы без сети. В пробном режиме службы нет.
export function ustanovka(perezapusk, proba) {
  posle = perezapusk || posle;
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); okno = e; posle(); });
  window.addEventListener("appinstalled", () => { okno = null; posle(); });
  if (!proba && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
