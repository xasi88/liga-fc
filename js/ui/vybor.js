// Шторки выбора (1.0.0): клуб в шапке и «Это я» (выбрать себя в списке игроков, как в Jumma TT).
// Нажатия ловим на всём документе: кнопки стоят на разных экранах.
//   data-open="kluby": шторка клубов;  data-open="ya": шторка «Кто вы?»;
//   data-ya="<игрок>": закрепить этого игрока, data-ya="": открепить;  data-podskazka: убрать подсказку с главной.

import { otkryt, telo, zakryt } from "./sheet.js?v=4a4fc587";
import { av, esc, icon, mono, slovo, toast } from "./vid.js?v=4a4fc587";
import { skrytPodskazku, vybratKlub, zakrepit, zakreplen } from "../moi.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";

let CTX = null;
let yaKlub = null; // клуб, чей список открыт в шторке «Кто вы?»

export function bindVybor(ctx) {
  CTX = ctx;
  document.addEventListener("click", (ev) => {
    const o = ev.target.closest("[data-open]");
    if (o) { ev.preventDefault(); return o.dataset.open === "kluby" ? shtorkaKlubov() : shtorkaYa(); }
    const y = ev.target.closest("[data-ya]");
    if (y) { ev.preventDefault(); return vybratSebya(y.dataset.ya || null); }
    if (ev.target.closest("[data-podskazka]")) { skrytPodskazku(); CTX.zanovo(); }
  });
}

// Клубы лиги: нажатие меняет клуб во всём приложении.
function shtorkaKlubov() {
  const L = CTX.L, tek = SOST.vidKlub && SOST.vidKlub.id;
  const stroki = L.db.clubs.map((c) => {
    const n = L.clubPlayers(c.id).length;
    return `<button class="vyb ${c.id === tek ? "on" : ""}" type="button" data-klub="${esc(c.id)}">${mono(c.name)}
      <span class="vyb-t"><b>${esc(c.name)}</b><small>${esc(c.town || "")}${c.off ? " · выключен" : ""} · ${n} ${slovo(n, "игрок", "игрока", "игроков")}</small></span>${c.id === tek ? icon("ok") : ""}</button>`;
  }).join("");
  const org = SOST.rol === "org" ? `<a class="btn b2" href="#/pult/kluby">${icon("plus", 20)}Добавить клуб</a>` : "";
  otkryt("Клубы лиги", `<div class="vyb-list">${stroki}</div><div class="btns"><a class="btn b3" href="#/kluby">Все клубы и чемпионы</a>${org}</div>`, async (ev) => {
    const b = ev.target.closest("[data-klub]");
    if (!b) return;
    vybratKlub(b.dataset.klub);
    await zakryt(false, true);
    // Экраны одного клуба (его таблица) открыть заново для нового клуба.
    if (/^#\/?(reiting|tablicy)\/klub/.test(location.hash)) location.hash = "#/reiting";
    else if (/^#\/?kluby/.test(location.hash)) location.hash = "#/glavnaya";
    else CTX.zanovo();
  });
}

const norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е");

function spisokYa(q = "") {
  const L = CTX.L, moi = L.me;
  q = norm(q).trim();
  // Поиск от двух букв идёт по всем клубам. Без поиска: игроки выбранного клуба по имени.
  // Удалённых игроков в списке нет (L.db уже без них). Игрок удалённого клуба остаётся в лиге: его находит поиск.
  const zhivye = L.db.players.filter((p) => !p.arh);
  const vse = q.length >= 2 ? zhivye.filter((p) => norm(p.name).includes(q)) : zhivye.filter((p) => p.club === yaKlub);
  const list = [...vse].sort((a, b) => a.name.localeCompare(b.name, "ru")).slice(0, 60);
  if (!list.length) return `<p class="sub" style="margin:var(--s3) 0">${q ? "Никого не нашли. Проверьте имя или спросите админа клуба: он добавит вас в список." : "В этом клубе пока нет игроков."}</p>`;
  return list.map((p) => {
    const e = L.elo.get(p.id), c = L.club(p.club);
    return `<button class="vyb ${p.id === moi ? "on" : ""}" type="button" data-vybrat="${esc(p.id)}">${av(p.name, p.id === moi ? "me" : "")}
      <span class="vyb-t"><b>${esc(p.name)}</b><small>${esc(c ? c.name : "")}${e ? " · Эло " + e.elo : " · нет матчей"}</small></span>${p.id === moi ? icon("ok") : ""}</button>`;
  }).join("");
}

function teloYa() {
  const L = CTX.L;
  const chips = L.db.clubs.length > 1 ? `<div class="chips">${L.db.clubs.map((c) => `<button class="chip ${c.id === yaKlub ? "on" : ""}" type="button" data-yk="${esc(c.id)}">${esc(c.name)}</button>`).join("")}</div>` : "";
  return `<p class="sub" style="margin-bottom:var(--s3)">Найдите себя в списке. Главная покажет ваш матч, место и рейтинг. Выбор хранится только на этом телефоне.</p>
    ${chips}<input class="zpoisk" type="search" placeholder="Поиск по имени" autocomplete="off" aria-label="Поиск по имени">
    <div class="vyb-list" data-spisok>${spisokYa()}</div>
    ${zakreplen() ? '<div class="btns"><button class="btn b3" type="button" data-vybrat="">Открепить: смотреть как гость</button></div>' : ""}`;
}

// «Кто вы?»: человек выбирает себя в списке игроков. Поле поиска не берёт фокус: клавиатура не выскакивает сама.
function shtorkaYa() {
  const L = CTX.L;
  const moi = L.me && L.player(L.me);
  yaKlub = moi ? moi.club : SOST.vidKlub ? SOST.vidKlub.id : L.myClub;
  const b = otkryt("Кто вы?", teloYa(), (ev) => {
    const k = ev.target.closest("[data-yk]");
    if (k) { yaKlub = k.dataset.yk; telo().innerHTML = teloYa(); return podklyuchitPoisk(); }
    const v = ev.target.closest("[data-vybrat]");
    if (v) vybratSebya(v.dataset.vybrat || null);
  });
  podklyuchitPoisk(b);
}

function podklyuchitPoisk(b = telo()) {
  const p = b && b.querySelector(".zpoisk");
  if (p) p.addEventListener("input", () => { b.querySelector("[data-spisok]").innerHTML = spisokYa(p.value); });
}

async function vybratSebya(id) {
  const L = CTX.L;
  const p = id && L.player(id);
  zakrepit(p ? p.id : null);
  // Клуб игрока становится клубом в шапке: человек сразу видит свой зал.
  if (p) vybratKlub(p.club);
  await zakryt(false, true);
  toast(p ? `Это вы: ${p.name}` : "Профиль откреплён");
  CTX.zanovo();
}
