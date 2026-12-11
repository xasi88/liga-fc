// Экран «Смотреть как» (0.5.4): выбор в пульте организатора и полоса «Вы смотрите как ...» над каждым экраном.
// Логика: js/kak.js.

import { esc, icon, toast } from "./vid.js?v=40c28294";
import { ROLI } from "./profil.js?v=40c28294";
import { SOST } from "../sostoyanie.js?v=40c28294";
import { nastoyashiyOrg, vklyuchit, vyiti } from "../kak.js?v=40c28294";

const opt = (v, t, sel) => `<option value="${esc(v)}" ${v === sel ? "selected" : ""}>${esc(t)}</option>`;

// Блок в пульте. Только у настоящего организатора, который сейчас смотрит как организатор.
export function kakPulta(L) {
  if (SOST.rol !== "org" || SOST.kak) return "";
  const kluby = L.db.clubs;
  const igroki = [...L.db.players].sort((a, b) => a.name.localeCompare(b.name, "ru"));
  return `<details class="blk"><summary>Смотреть как${icon("down")}</summary><form class="forma" data-kak="forma">
    <p class="sub">Откройте приложение глазами другого человека. Записи идут с правами организатора.</p>
    <label class="fld"><span>Кем смотреть</span><select name="rol">${opt("admin", "Админ клуба")}${opt("sudya", "Судья клуба")}${opt("igrok", "Игрок")}</select></label>
    <label class="fld" data-kak-pole="klub"><span>Клуб</span><select name="klub">${kluby.map((c) => opt(c.id, c.name)).join("")}</select></label>
    <label class="fld" data-kak-pole="igrok" hidden><span>Игрок</span><select name="igrok">${igroki.map((p) => opt(p.id, `${p.name}, ${(L.club(p.club) || { name: "" }).name}`)).join("")}</select></label>
    <button class="btn b1" type="submit">Смотреть</button></form></details>`;
}

// Полоса над экраном, пока организатор смотрит как другой.
export function polosaKak() {
  if (!SOST.kak) return "";
  return `<div class="kak" role="status"><span>Вы смотрите как <b>${esc(ROLI[SOST.rol] || SOST.rol)}</b>${SOST.kakImya ? ": " + esc(SOST.kakImya) : ""}</span>
    <button class="btn b2" type="button" data-kak="vyiti">Выйти</button></div>`;
}

// Имя на полосе: клуб для админа и судьи, игрок для игрока.
const imya = (L) => (SOST.rol === "igrok" ? (L.player(SOST.igrok) || {}).name : (L.club(SOST.klub) || {}).name) || "";

// ctx.perestroit(): собрать модель заново (у игрока свой профиль) и открыть экран.
export function bindKak(root, ctx) {
  const f = root.querySelector("form[data-kak=forma]");
  if (f) {
    const pokaz = () => {
      const igrok = f.rol.value === "igrok";
      f.querySelector("[data-kak-pole=klub]").hidden = igrok;
      f.querySelector("[data-kak-pole=igrok]").hidden = !igrok;
    };
    f.rol.addEventListener("change", pokaz);
    f.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const L = ctx.L;
      const p = L.player(f.igrok.value);
      const o = vklyuchit(f.rol.value, f.klub.value, f.igrok.value, p ? p.club : null);
      if (o) return toast(o);
      SOST.kakImya = imya(L);
      ctx.perestroit(f.rol.value === "igrok" ? "#/profil" : f.rol.value === "sudya" ? "#/pult" : "#/klub");
    });
  }
}

// Кнопка «Выйти» на полосе: один обработчик на весь документ.
export function bindVyiti(ctx) {
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest("[data-kak=vyiti]") || !nastoyashiyOrg()) return;
    vyiti();
    SOST.kakImya = "";
    ctx.perestroit("#/pult");
  });
}

export const kakImyaPosle = (L) => { if (SOST.kak && !SOST.kakImya) SOST.kakImya = imya(L); };
