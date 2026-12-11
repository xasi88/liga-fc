// Экран и блоки отдельного приложения (0.6.0): установка на телефон и вход через Telegram.
//   blokUstroystva: внизу профиля. Вне Telegram: «Войти через Telegram» и «Установить».
//     В Telegram: «Открыть как приложение».
//   ekranPerenosa: в Telegram, когда человек пришёл по ссылке vhod_КОД. Вопрос «Это вы?».

import { bar, esc, title, toast } from "./vid.js?v=40c28294";
import { SOST } from "../sostoyanie.js?v=40c28294";
import { cifry, nachat, otdat, otmenit, ozhidanie, ssylkaVhoda } from "../perenos.js?v=40c28294";
import { postavit, SAIT, vidUstanovki } from "../ustanovka.js?v=40c28294";

const p = (t) => `<p class="sub" style="margin-top:var(--s2)">${t}</p>`;
const kod4 = (k) => `<b style="display:block;font:italic 800 44px/1.1 var(--font-head);letter-spacing:.12em">${cifry(k)}</b>`;

function blokVhoda() {
  const o = ozhidanie();
  if (o) {
    return `<div class="pan"><div class="lbl">Вход через Telegram</div>${kod4(o.kod)}
      ${p("В Telegram должны быть те же цифры. Нажмите там «Да, это я» и вернитесь сюда.")}
      <div class="btns"><a class="btn b1" href="${esc(ssylkaVhoda(o.kod))}" target="_blank" rel="noopener">Открыть Telegram</a>
      <button class="btn b2" data-ustr="otmena">Отмена</button></div></div>`;
  }
  return `<div class="pan"><div class="lbl">Вход</div>
    ${p("Роль админа, судьи или игрока выдана вам в Telegram. Войдите, и она появится на этом устройстве.")}
    <div class="btns"><button class="btn b1" data-ustr="vhod">Войти через Telegram</button></div></div>`;
}

function blokUstanovki() {
  const v = vidUstanovki();
  if (!v) return "";
  const lbl = '<div class="lbl">Приложение на телефон</div>';
  if (v === "knopka") return `<div class="pan">${lbl}${p("Лига FC встанет на экран телефона со своим значком.")}<div class="btns"><button class="btn b1" data-ustr="stavit">Установить</button></div></div>`;
  if (v === "ios") return `<div class="pan">${lbl}${p("Откройте эту страницу в Safari. Нажмите «Поделиться», потом «На экран Домой».")}</div>`;
  if (v === "telegram") return `<div class="pan">${lbl}${p("Лига FC работает и как отдельное приложение со своим значком. Откройте сайт и установите его.")}<div class="btns"><a class="btn b2" href="${SAIT}" data-ustr="sait">Открыть ${esc(SAIT.replace(/^https:\/\/|\/$/g, ""))}</a></div></div>`;
  return `<div class="pan">${lbl}${p("Откройте меню браузера и выберите «Установить приложение» или «Добавить на главный экран».")}</div>`;
}

export function blokUstroystva() {
  if (SOST.rezhim === "proba") return "";
  const gost = SOST.rol === "gost" && !SOST.igrok;
  const vTg = vidUstanovki() === "telegram";
  return `<div style="margin-top:var(--s4)">${!vTg && gost ? blokVhoda() : ""}${blokUstanovki()}</div>`;
}

export function ekranPerenosa() {
  const k = SOST.perenos;
  return bar() + title("Вход на устройстве", "Лига FC как отдельное приложение") +
    `<div class="pan"><div class="lbl">Код на экране приложения</div>${kod4(k)}
    ${p("Цифры совпадают, и вы сами нажали «Войти через Telegram» в приложении Лига FC? Тогда подтвердите.")}
    ${p("Ссылку прислал другой человек: нажмите «Нет». Иначе он получит вашу роль.")}</div>
    <div class="btns"><button class="btn b1" data-ustr="da">Да, это я</button><button class="btn b2" data-ustr="net">Нет</button></div>`;
}

// CTX.posleVhoda: устройство получило ключ. CTX.pokazat: перерисовать экран.
export function bindUstroystvo(app, CTX) {
  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-ustr]");
    if (!b || b.disabled) return;
    const chto = b.dataset.ustr;
    if (chto === "sait") {
      const tg = globalThis.Telegram && Telegram.WebApp;
      if (tg && tg.openLink) { ev.preventDefault(); tg.openLink(SAIT); }
      return;
    }
    if (chto === "vhod") {
      const o = nachat();
      CTX.pokazat();
      window.open(ssylkaVhoda(o.kod), "_blank", "noopener");
    } else if (chto === "otmena") {
      otmenit();
      CTX.pokazat();
    } else if (chto === "stavit") {
      if (await postavit()) toast("Лига FC установлена");
      CTX.pokazat();
    } else if (chto === "net") {
      SOST.perenos = null;
      CTX.pokazat();
    } else if (chto === "da") {
      b.disabled = true;
      const oshibka = await otdat(SOST.perenos);
      SOST.perenos = null;
      SOST.perenosItog = oshibka || "ok";
      CTX.pokazat();
    }
  });
}

// Плашка после ответа в Telegram.
export function itogPerenosa() {
  const v = SOST.perenosItog;
  if (!v) return "";
  if (v === "ok") return '<div class="pan goldp"><div><div class="lbl">Готово</div><b>Вернитесь в приложение</b></div></div>';
  return `<div class="pan"><div><div class="lbl">Вход не подтверждён</div><div>${esc(v)}</div></div></div>`;
}
