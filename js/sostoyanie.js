// Состояние приложения: откуда данные и кто вошёл.
// Данные: база Firebase (js/baza.js). Пробные данные (js/proba.js) только по адресу ?proba:
// для снимков экранов и показа, как выглядит заполненная лига.

export const SOST = {
  rezhim: "baza",     // "baza" или "proba"
  polzovatel: null,   // { tg, name, photo } из Telegram
  igrok: null,        // id игрока в базе, если человек игрок
  klub: null,         // клуб админа или судьи
  rol: "gost",        // org, admin, sudya, igrok, gost
  priglashenie: null, // "ok" или текст ошибки, если открыли по ссылке-приглашению
  perenos: null,      // код входа на устройстве: в Telegram ждёт ответа «Это вы?» (js/perenos.js)
  perenosItog: null,  // "ok" или текст ошибки после ответа
  oshibka: null,      // почему вход или база недоступны
  kak: null,          // «Смотреть как» (js/kak.js): { byl: {rol, klub, igrok}, rol }, только у организатора
  ssylki: null,       // приглашения лиги для блока «Ссылки ждут ответа», только у организатора
  lyudi: null,        // пользователи лиги для блока «Админы и судьи», только у организатора (js/ui/lyudi.js)
};
