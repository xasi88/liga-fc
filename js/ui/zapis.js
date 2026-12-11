// Запись на турнир (0.5.3, решения автора 2026-12-10).
// Админ создаёт турнир с открытой записью. Игрок любого клуба с привязанным профилем подаёт заявку,
// админ принимает. Админ сам добавляет игроков, и из других клубов. До жеребьёвки все видят только,
// сколько человек записано: имена появятся после жеребьёвки, чтобы сохранить интригу.

import { esc, toast } from "./vid.js?v=98140023";
import { SOST } from "../sostoyanie.js?v=98140023";
import { uid, zapis } from "../fb.js?v=98140023";
import { mozhet, opsVypisat, opsZapisat, opsZayavka, opsZayavkaUbrat } from "../deystviya.js?v=98140023";
import { izmenilos, oshibkaTekst } from "./pult.js?v=98140023";

const kn = (d, x, text, cls = "b2") => `<button class="btn ${cls}" type="button" data-z="${d}" data-x="${esc(x)}">${text}</button>`;
const zayavkiTurnira = (L, t) => (L.db.zayavki || []).filter((z) => z.tour === t.id);
const zId = (t, p) => `${t.id}_${p}`;

// Панель записи: на экране турнира и на экране счёта (там у админа управление).
export function zapisTurnira(L, t) {
  const st = { rol: SOST.rol, klub: SOST.klub };
  const spisok = t.zapis || [];
  const zhdut = zayavkiTurnira(L, t).filter((z) => !spisok.includes(z.player));
  const vedet = mozhet(st, "zapis", t);
  let h = `<div class="pan" style="display:block"><div class="lbl">Запись открыта</div><b>Записано: ${spisok.length}</b>
    <p class="sub" style="margin:var(--s2) 0 0">${vedet ? "Игроки видят только число записавшихся. Имена откроются после жеребьёвки." : "Кто участвует, станет видно после жеребьёвки."}</p>`;
  const ya = SOST.igrok;
  if (!vedet) {
    if (ya && spisok.includes(ya)) h += '<p style="margin:var(--s3) 0 0"><b>Вы записаны.</b></p>';
    else if (ya && zhdut.some((z) => z.player === ya)) h += `<p style="margin:var(--s3) 0 var(--s2)">Заявка отправлена, ждёт админа клуба.</p>${kn("otozvat", t.id, "Отозвать заявку")}`;
    else if (ya) h += `<div class="btns" style="margin-top:var(--s3)">${kn("podat", t.id, "Подать заявку", "b1")}</div>`;
    else h += '<p class="sub" style="margin:var(--s3) 0 0">Чтобы записаться, попросите у админа клуба ссылку для своего профиля.</p>';
    return h + "</div>";
  }
  // Админ клуба и организатор видят имена: им вести запись.
  const imya = (p) => esc((L.player(p) || { name: "?" }).name) + (L.player(p) && L.player(p).club !== t.club ? ` <small>${esc((L.club(L.player(p).club) || { name: "" }).name)}</small>` : "");
  if (zhdut.length) {
    h += '<div class="lbl" style="margin-top:var(--s4)">Заявки</div>' + zhdut.map((z) =>
      `<div class="ryad"><span>${imya(z.player)}</span><div class="kn">${kn("prinyat", z.player, "Принять", "b1")}${kn("otklonit", z.player, "Нет")}</div></div>`).join("");
  }
  if (spisok.length) {
    h += '<div class="lbl" style="margin-top:var(--s4)">Записаны</div>' + spisok.map((p) =>
      `<div class="ryad"><span>${imya(p)}</span><div class="kn">${kn("vypisat", p, "Убрать")}</div></div>`).join("");
  }
  h += `<div class="lbl" style="margin-top:var(--s4)">Добавить игрока</div>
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
    if (SOST.rezhim === "proba") return toast("Это пробные данные: запись здесь не работает");
    const t = tour(), x = b.dataset.x, raw = ctx.Z.tours[t.id];
    const ops = {
      podat: () => opsZayavka(t, SOST.igrok, uid()),
      otozvat: () => opsZayavkaUbrat(zId(t, SOST.igrok)),
      prinyat: () => opsZapisat(t.id, x, zId(t, x)),
      otklonit: () => opsZayavkaUbrat(zId(t, x)),
      dobavit: () => opsZapisat(t.id, x, (ctx.L.db.zayavki || []).some((z) => z.tour === t.id && z.player === x) ? zId(t, x) : null),
      vypisat: () => opsVypisat(raw, x),
    }[b.dataset.z];
    if (!ops) return;
    const text = { podat: "Заявка отправлена", otozvat: "Заявка отозвана", prinyat: "Игрок записан", otklonit: "Заявка отклонена", dobavit: "Игрок записан", vypisat: "Игрок убран" }[b.dataset.z];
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
