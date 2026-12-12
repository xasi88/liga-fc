// Разделы пульта «Игроки» и «Клубы» (0.7.0): сверху «добавить», ниже список, у каждой строки «изменить» и «удалить».
// Любое действие можно отменить: удалённое лежит в блоке «Удалённые», кнопка «Вернуть».
// Клуб можно выключить: данные целы, клуб не виден никому, кроме организатора (подписка не оплачена).

import { esc, icon, toast } from "./vid.js?v=4a4fc587";
import { fld, oshibkaTekst, sprosit } from "./forma.js?v=4a4fc587";
import { zapis } from "../fb.js?v=4a4fc587";
import { mozhet, opsIgrokUdalit, opsKlubPravka } from "../deystviya.js?v=4a4fc587";

const udalit = (act, id, text) => `<button class="btn bd" type="button" data-act="${act}" data-id="${esc(id)}">${text}</button>`;
const vernut = (act, id, name, sub) => `<div class="ryad vern"><span>${esc(name)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>
  <span class="kn"><button class="btn b2" type="button" data-act="${act}" data-id="${esc(id)}">Вернуть</button></span></div>`;

// kluby: клубы, где вошедший может действовать. klubPole: поле выбора клуба для формы.
export function igrokiRazdel(L, s, kluby, klubPole) {
  let h = `<details class="blk"><summary>Новый игрок${icon("down")}</summary><form class="forma" data-forma="igrok">
    ${fld("Имя и фамилия", '<input name="name" maxlength="40" required placeholder="Ахмед Исаев">')}${klubPole}
    <p class="sub">Игрок без Telegram: матчи и очки копятся, профиль он заберёт позже.</p>
    <button class="btn b1" type="submit">Добавить игрока</button></form></details>`;
  const ryad = (p) => `<details class="igr-p"><summary><span>${esc(p.name)}<small>${p.elo === null ? "нет матчей" : "Эло " + p.elo}</small></span>
    <span class="ispr">Изменить</span></summary><form class="forma" data-forma="imya"><input type="hidden" name="id" value="${esc(p.id)}">
    ${fld("Имя и фамилия", `<input name="name" maxlength="40" required value="${esc(p.name)}">`)}
    <div class="btns"><button class="btn b1" type="submit">Сохранить имя</button>${udalit("igrok-udalit", p.id, "Удалить игрока")}</div></form></details>`;
  for (const c of kluby.filter((c) => mozhet(s, "imya", { club: c.id }))) {
    const list = L.clubPlayers(c.id);
    h += `<details class="blk" ${kluby.length === 1 ? "open" : ""}><summary>${kluby.length > 1 ? esc(c.name) : "Игроки"} (${list.length})${icon("down")}</summary>
      ${list.map(ryad).join("") || '<p class="sub pusto">В клубе ещё нет игроков.</p>'}</details>`;
  }
  // Игроки удалённого клуба (решение автора 2026-12-11): остаются в лиге, их видит организатор.
  const org = s.rol === "org";
  if (org && L.bezKluba.length) {
    const list = L.bezKluba.map((p) => ({ id: p.id, name: p.name, elo: L.elo.has(p.id) ? L.elo.get(p.id).elo : null }))
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
    h += `<details class="blk"><summary>Клуб удалён (${list.length})${icon("down")}</summary>
      <p class="sub pusto">Клуб этих игроков удалён. Игроки остаются в лиге, пока вы не удалите их сами.</p>${list.map(ryad).join("")}</details>`;
  }
  const svoi = new Set(kluby.map((c) => c.id));
  const byli = L.udalennye.players.filter((p) => org || svoi.has(p.club));
  if (byli.length) {
    h += `<details class="blk"><summary>Удалённые игроки (${byli.length})${icon("down")}</summary>
      ${byli.map((p) => vernut("igrok-vernut", p.id, p.name, kluby.length > 1 ? (L.club(p.club) || { name: "" }).name : "")).join("")}</details>`;
  }
  return h;
}

export function klubyRazdel(L) {
  let h = `<details class="blk"><summary>Новый клуб${icon("down")}</summary><form class="forma" data-forma="klub">
    ${fld("Название", '<input name="name" maxlength="30" required placeholder="Jumma">')}
    ${fld("Село или город", '<input name="town" maxlength="30" required placeholder="Валерик">')}
    <button class="btn b1" type="submit">Добавить клуб</button></form></details>`;
  h += L.db.clubs.map((c) => {
    const ig = L.clubPlayers(c.id).length, tu = L.db.tours.filter((t) => t.club === c.id).length;
    return `<details class="blk"><summary><span>${esc(c.name)}<small class="${c.off ? "vykl" : ""}">${esc(c.town || "")} · ${c.off ? "выключен" : "работает"}</small></span>${icon("down")}</summary>
      <form class="forma" data-forma="klub-pravka"><input type="hidden" name="id" value="${esc(c.id)}">
      ${fld("Название", `<input name="name" maxlength="30" required value="${esc(c.name)}">`)}
      ${fld("Село или город", `<input name="town" maxlength="30" required value="${esc(c.town || "")}">`)}
      <button class="btn b2" type="submit">Сохранить</button>
      <p class="sub" style="margin:var(--s4) 0 var(--s2)">Игроков: ${ig}. Турниров: ${tu}. ${c.off
    ? "Клуб выключен: его видите только вы. Игроки не видят клуб, его таблицу и турниры. Данные целы."
    : "Выключенный клуб пропадает у всех, кроме вас. Данные сохраняются, включить можно в любой день."}</p>
      <div class="btns"><button class="btn ${c.off ? "b1" : "b2"}" type="button" data-act="klub-vykl" data-id="${esc(c.id)}">${c.off ? "Включить клуб" : "Выключить клуб"}</button>
      ${udalit("klub-udalit", c.id, "Удалить клуб")}</div></form></details>`;
  }).join("") || '<div class="empty">Клубов пока нет.</div>';
  if (L.udalennye.clubs.length) {
    h += `<details class="blk"><summary>Удалённые клубы (${L.udalennye.clubs.length})${icon("down")}</summary>
      ${L.udalennye.clubs.map((c) => vernut("klub-vernut", c.id, c.name, c.town)).join("")}</details>`;
  }
  return h;
}

// Нажатия кнопок «Удалить», «Вернуть», «Выключить». Возвращает true, если нажатие было наше.
export async function deystvieSpiska(ev, ctx) {
  const b = ev.target.closest("button[data-act]");
  if (!b || !/^(igrok|klub)-/.test(b.dataset.act)) return false;
  const L = ctx.L, id = b.dataset.id;
  const p = L.player(id), c = L.club(id);
  let ops, vopros, gotovo;
  switch (b.dataset.act) {
    case "igrok-udalit": {
      const n = L.elo.has(id) ? L.elo.get(id).history.length : 0;
      vopros = `Удалить игрока «${p.name}»? Он пропадёт из списков и таблиц.${n ? ` Его матчи (${n}) останутся в истории соперников.` : ""} Вернуть можно в блоке «Удалённые игроки».`;
      ops = opsIgrokUdalit(id); gotovo = "Игрок удалён"; break;
    }
    case "igrok-vernut": ops = opsIgrokUdalit(id, false); gotovo = "Игрок возвращён"; break;
    case "klub-vykl":
      if (!c.off) vopros = `Выключить клуб «${c.name}»? Клуб, его таблица и турниры пропадут у всех, кроме вас. Данные сохранятся.`;
      ops = opsKlubPravka(id, { off: !c.off }); gotovo = c.off ? "Клуб включён" : "Клуб выключен"; break;
    case "klub-udalit": {
      const ig = L.clubPlayers(id).length, tu = L.db.tours.filter((t) => t.club === id).length;
      vopros = `Удалить клуб «${c.name}»? Пропадут клуб и его турниры (${tu}). Игроки (${ig}) останутся в лиге, в пульте они будут в блоке «Клуб удалён». Вернуть клуб можно в блоке «Удалённые клубы».`;
      ops = opsKlubPravka(id, { del: true }); gotovo = "Клуб удалён"; break;
    }
    case "klub-vernut": ops = opsKlubPravka(id, { del: false }); gotovo = "Клуб возвращён"; break;
    default: return false;
  }
  if (vopros && !(await sprosit(vopros))) return true;
  b.disabled = true;
  try {
    await zapis(ops);
    toast(gotovo);
    await ctx.obnovit();
  } catch (e) {
    toast(oshibkaTekst(e));
    b.disabled = false;
  }
  return true;
}
