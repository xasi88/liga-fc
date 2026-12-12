// Запись на турнир (0.5.3, решения автора 2026-12-10 и 2026-12-11).
// Админ создаёт турнир с открытой записью, датой и временем. Все видят «Запись открыта», число записанных
// и обратный отсчёт. Игроков добавляет только админ клуба и организатор, и из других клубов (0.9.0):
// сами игроки заявок не подают. До жеребьёвки все видят только число: имена откроются после жеребьёвки.

import { dateLong, esc, icon, toast } from "./vid.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { zapis } from "../fb.js?v=4a4fc587";
import { mozhet, opsVypisat, opsZapisat } from "../deystviya.js?v=4a4fc587";
import { otschet } from "./otschet.js?v=4a4fc587";
import { izmenilos, oshibkaTekst } from "./pult.js?v=4a4fc587";

const kn = (d, x, text, cls = "b2") => `<button class="btn ${cls}" type="button" data-z="${d}" data-x="${esc(x)}">${text}</button>`;

// Панель записи: на экране турнира и на экране счёта (там у админа управление).
export function zapisTurnira(L, t) {
  const st = { rol: SOST.rol, klub: SOST.klub };
  const spisok = t.zapis || [];
  const vedet = mozhet(st, "zapis", t);
  let h = `<div class="pan" style="display:block"><div class="lbl">Запись открыта</div>
    <b>${esc(dateLong(t.date))}${t.time ? ", " + esc(t.time) : ""}</b>${otschet(t)}<b>Записано: ${spisok.length}</b>
    <p class="sub" style="margin:var(--s2) 0 0">${vedet ? "Игроки видят только число записанных. Имена откроются после жеребьёвки." : "Кто участвует, станет видно после жеребьёвки."}</p>`;
  if (!vedet) {
    if (L.me && spisok.includes(L.me)) h += '<p style="margin:var(--s3) 0 0"><b>Вы записаны.</b></p>';
    else h += '<p class="sub" style="margin:var(--s3) 0 0">Чтобы попасть на турнир, скажите админу клуба: он добавит вас в список.</p>';
    return h + "</div>";
  }
  // Админ клуба и организатор видят имена: им вести запись.
  const imya = (p) => esc((L.player(p) || { name: "?" }).name) + (L.player(p) && L.player(p).club !== t.club ? ` <small>${esc((L.club(L.player(p).club) || { name: "" }).name)}</small>` : "");
  if (spisok.length) {
    h += '<div class="lbl" style="margin-top:var(--s4)">Записаны</div>' + spisok.map((p) =>
      `<div class="ryad"><span>${imya(p)}</span><div class="kn">${kn("vypisat", p, "Убрать")}</div></div>`).join("");
  }
  // Игроки клуба одним нажатием (1.0.0): клавиатура нужна только для гостя из другого клуба.
  const svoi = L.clubPlayers(t.club).filter((p) => !spisok.includes(p.id)).sort((a, b) => a.name.localeCompare(b.name, "ru"));
  if (svoi.length) {
    h += `<div class="lbl" style="margin-top:var(--s4)">Игроки клуба: нажмите, чтобы записать</div><div class="zchips">${svoi.map((p) =>
      `<button class="chip" type="button" data-z="dobavit" data-x="${esc(p.id)}">${icon("plus", 16)}${esc(p.name)}</button>`).join("")}</div>`;
  }
  h += `<div class="lbl" style="margin-top:var(--s4)">Игрок из другого клуба</div>
    <input class="zpoisk" type="search" placeholder="Имя, любой клуб" autocomplete="off"><div class="znaid"></div>`;
  const min = 2;
  h += `<div class="btns" style="margin-top:var(--s4)">${spisok.length >= min ? `<a class="btn b1" href="#/novyi/zapis/${esc(t.id)}">Провести жеребьёвку</a>` : ""}</div>`;
  if (spisok.length < min) h += `<p class="sub">Жеребьёвка станет доступна, когда записано хотя бы ${min}.</p>`;
  return h + "</div>";
}

function naidennye(L, t, q) {
  q = q.trim().toLowerCase();
  if (q.length < 2) return "";
  const est = new Set(t.zapis || []);
  const list = L.db.players.filter((p) => !est.has(p.id) && p.name.toLowerCase().includes(q)).slice(0, 8);
  return list.map((p) => `<div class="ryad"><span>${esc(p.name)} <small>${esc((L.club(p.club) || { name: "" }).name)}</small></span><div class="kn">${kn("dobavit", p.id, "Добавить", "b1")}</div></div>`).join("")
    || '<p class="sub">Никого не нашли.</p>';
}

// ctx: { L, Z, obnovit } от app.js. Кнопки с data-z, чтобы не мешать другим обработчикам экрана.
export function bindZapis(root, ctx) {
  const tour = () => ctx.L.tour((location.hash.split("/")[2] || "").split("?")[0]);
  const poisk = root.querySelector(".zpoisk");
  if (poisk) poisk.addEventListener("input", () => { root.querySelector(".znaid").innerHTML = naidennye(ctx.L, tour(), poisk.value); });
  // Обработчик нажатий один на всё приложение: экран перерисовывается, root тот же.
  if (root.dataset.zapis) return;
  root.dataset.zapis = "1";
  root.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-z]");
    if (!b) return;
    const t = tour(), x = b.dataset.x, raw = ctx.Z.tours[t.id];
    const ops = {
      dobavit: () => opsZapisat(t.id, x),
      vypisat: () => opsVypisat(raw, x),
    }[b.dataset.z];
    if (!ops) return;
    const text = { dobavit: "Игрок записан", vypisat: "Игрок убран" }[b.dataset.z];
    b.disabled = true;
    try {
      await zapis(ops());
      toast(text || "Готово");
      await ctx.obnovit();
    } catch (e) {
      toast(oshibkaTekst(e));
      b.disabled = false;
      if (izmenilos(e)) await ctx.obnovit();
    }
  });
}
