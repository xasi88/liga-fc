// Экран «Пульт»: организатор, админ клуба и судья.
// Разделы (0.7.0): «Турниры», «Игроки», «Роли», «Клубы», «Лига». Переключатель разделов внизу, над меню:
// приложением пользуются одной рукой на телефоне. В каждом разделе сверху «добавить», ниже список.
// Организатор видит все разделы, админ клуба первые три, судья только турниры своего клуба.
// Права: js/deystviya.js (экран) и firestore.rules (база).

import { bar, dateShort, esc, icon, title, toast } from "./vid.js?v=4a4fc587";
import { ROLI } from "./profil.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { uid, zapis } from "../fb.js?v=4a4fc587";
import { sezonPulta } from "./sezon.js?v=4a4fc587";
import { segodnyaMestnoe } from "../calc/sezony.js?v=4a4fc587";
import { kod, mozhet, novyiId, opsIgrok, opsImya, opsKlub, opsKlubPravka, opsPriglashenie, ssylka, ssylkaSait } from "../deystviya.js?v=4a4fc587";
import { fld, imyaZanyato, izmenilos, oshibkaTekst, vybor } from "./forma.js?v=4a4fc587";
import { deystvieSpiska, igrokiRazdel, klubyRazdel } from "./pult-spiski.js?v=4a4fc587";

// Другие экраны берут эти кусочки отсюда.
export { fld, imyaZanyato, izmenilos, netSvyazi, oshibkaTekst, vybor } from "./forma.js?v=4a4fc587";

// Клубы, где вошедший может действовать: организатор во всех, остальные в своём.
const moiKluby = (L) => (SOST.rol === "org" ? L.db.clubs : L.db.clubs.filter((c) => c.id === SOST.klub));
const klubPole = (L) => {
  const k = moiKluby(L);
  return k.length > 1 ? fld("Клуб", vybor("club", k.map((c) => [c.id, c.name]), SOST.klub || k[0].id)) : `<input type="hidden" name="club" value="${esc(k[0] ? k[0].id : "")}">`;
};

function turniryKluba(L) {
  const sudya = SOST.rol === "sudya";
  const vse = L.db.tours
    // Организатор видит все турниры: клубов, лиги, Лигу чемпионов и битвы (0.4.2).
    .filter((t) => (SOST.rol === "org" || (t.kind === "club" && t.club === SOST.klub)) && !(sudya && t.closed))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  // Идёт: не закрыт и не сыгран до конца, или ждёт подтверждения счёта (0.4.4).
  const zhdet = (t) => (L.db.pending || []).some((s) => s.tour === t.id);
  const idet = vse.filter((t) => !t.closed && (!L.finished(t.id) || zhdet(t)));
  const proshli = vse.filter((t) => !idet.includes(t)).slice(0, 12);
  if (!vse.length) return '<div class="empty">Турниров пока нет.</div>';
  let h = idet.length ? stroki(L, idet) : `<div class="empty">${sudya ? "Сейчас нет турниров, где нужен счёт." : "Идущих турниров нет."}</div>`;
  if (!sudya && proshli.length) h += `<details class="blk"><summary>Сыгранные и закрытые (${proshli.length})${icon("down")}</summary>${stroki(L, proshli)}</details>`;
  return h;
}

function stroki(L, list) {
  return list.map((t) => {
    const zhdut = (L.db.pending || []).filter((s) => s.tour === t.id).length;
    const status = t.zayavka ? "запись открыта" : t.closed ? "закрыт" : zhdut ? `ждут подтверждения: ${zhdut}` : L.finished(t.id) ? "сыгран" : "идёт";
    return `<a class="pan ryad" href="#/turnir/${esc(t.id)}"><div><div class="lbl" style="margin:0">${esc(L.club(t.club) ? L.club(t.club).name : "")} · ${dateShort(t.date)} · ${status}</div>
      <b class="ttl">${esc(t.name)}</b></div>${icon("next")}</a>`;
  }).join("");
}

const RAZDELY = [["turniry", "Турниры"], ["igroki", "Игроки"], ["roli", "Роли"], ["kluby", "Клубы"], ["liga", "Лига"]];
const moiRazdely = (s) => RAZDELY.filter(([id]) => id === "turniry" || (id === "igroki" && mozhet(s, "igrok"))
  || (id === "roli" && mozhet(s, "priglasit-sudya")) || ((id === "kluby" || id === "liga") && mozhet(s, "klub")));

function priglasit(L, s) {
  const roli = (mozhet(s, "priglasit-admin") ? [["admin", "Админ клуба"], ["sudya", "Судья клуба"]] : [["sudya", "Судья клуба"]]).concat([["igrok", "Игрок: привязать профиль"]]);
  // Ссылка игроку (0.5.3): игрок переходит по ней, и профиль привязывается к нему.
  const igroki = L.db.players.filter((p) => SOST.rol === "org" || p.club === SOST.klub).sort((a, b) => a.name.localeCompare(b.name, "ru"))
    .map((p) => [p.id, SOST.rol === "org" ? `${p.name}, ${(L.club(p.club) || { name: "" }).name}` : p.name]);
  return `<details class="blk"><summary>Пригласить${icon("down")}</summary><form class="forma" data-forma="priglasit">
    ${fld("Роль", vybor("role", roli, roli[0][0]))}${klubPole(L)}
    ${igroki.length ? fld("Игрок (для роли «Игрок»)", vybor("player", igroki, igroki[0][0])) : ""}
    <p class="sub">Ссылка одноразовая и живёт сутки. Отправьте её человеку в Telegram.</p>
    <button class="btn b1" type="submit">Создать ссылку</button><div class="itog"></div></form></details>`;
}

// razdel: часть адреса после #/pult/. dop: { roli, kak }: блоки из js/ui/lyudi.js и js/ui/kak.js.
export function pult(L, razdel, dop = {}) {
  const s = { rol: SOST.rol, klub: SOST.klub };
  if (!mozhet(s, "pult")) return bar("#/ya") + title("Пульт") + '<div class="empty">Пульт есть у организатора, админа и судьи клуба.</div>';
  const c = SOST.klub && L.club(SOST.klub);
  // Пульт с 1.0.0 стоит в нижнем меню: это главный экран, стрелка «назад» не нужна.
  let h = bar() + title("Пульт", SOST.rol === "org" ? "Организатор лиги" : `${ROLI[SOST.rol].replace(/^./, (x) => x.toUpperCase())}, ${c ? c.name : "клуб не найден"}`);
  if (SOST.rol !== "org" && L.vyklyuchen(SOST.klub)) return h + '<div class="pan"><div class="lbl">Клуб выключен</div><p>Пульт клуба сейчас закрыт. Данные клуба сохранены. Обратитесь к организатору лиги.</p></div>';
  const moi = moiRazdely(s);
  const r = moi.some(([id]) => id === razdel) ? razdel : "turniry";

  if (r === "turniry") {
    // Новый турнир по шагам с жеребьёвкой (0.4.0): экран js/ui/novyi.js.
    if (mozhet(s, "turnir")) h += `<a class="btn b1" href="#/novyi/new" style="margin-bottom:var(--s3)">${icon("cup")}Новый турнир</a>`;
    h += `<div class="stage">${SOST.rol === "sudya" ? "Внести счёт" : "Турниры и счёт"}</div>` + turniryKluba(L);
    if (mozhet(s, "turnir")) h += '<p class="sub" style="margin-top:var(--s3)">Удалить турнир: откройте его, кнопка внизу.</p>';
  }
  if (r === "igroki") h += igrokiRazdel(L, s, moiKluby(L), klubPole(L));
  if (r === "roli") h += priglasit(L, s) + (dop.roli || "");
  if (r === "kluby") h += klubyRazdel(L);
  // Сезоны (0.4.3) и «Смотреть как» (0.5.4): только организатор.
  if (r === "liga") h += sezonPulta(L, segodnyaMestnoe()) + '<div class="stage">Ещё</div>' + (dop.kak || "") + `<a class="btn b2" href="#/reglament">Регламент лиги</a>`;
  if (moi.length < 2) return h;
  // Разделы внизу, над меню: под большим пальцем.
  return h + '<div class="razd-mesto"></div><div class="razd">' + moi.map(([id, name]) =>
    `<a href="#/pult/${id}" class="${id === r ? "on" : ""}" ${id === r ? 'aria-current="page"' : ""}>${name}</a>`).join("") + "</div>";
}

const pokazSsylku = (k) => {
  const url = ssylka(k);
  const share = "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent("Приглашение в Лигу FC");
  return `<div class="pan goldp" style="display:block;margin-top:var(--s3)"><div class="lbl">Ссылка готова</div>
    <input class="ssylka" readonly value="${esc(url)}">
    <div class="btns"><a class="btn b2" href="${esc(share)}" data-tg="1">Отправить в Telegram</a>
    <button class="btn b2" type="button" data-copy="${esc(url)}">Скопировать</button></div>
    <p class="sub" style="color:var(--on-gold-2);margin:var(--s2) 0 0">Не открывается в Telegram: ${esc(ssylkaSait(k))}</p></div>`;
};

// ctx: { L, obnovit } от app.js. obnovit: догрузить базу и перерисовать экран.
export function bindPult(root, ctx) {
  root.querySelectorAll("form[data-forma]").forEach((f) => f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const L = ctx.L;
    const btn = f.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const vid = f.dataset.forma;
      const name = (d.name || "").trim();
      if (vid === "priglasit") {
        const k = kod();
        const igr = d.role === "igrok" ? L.player(d.player) : null;
        if (d.role === "igrok" && !igr) throw new Error("Выберите игрока.");
        await zapis(opsPriglashenie(d.role, igr ? igr.club : d.club, uid(), k, Date.now(), igr ? igr.id : null));
        f.querySelector(".itog").innerHTML = pokazSsylku(k);
        toast("Ссылка создана");
      } else if (vid === "igrok") {
        if (await imyaZanyato(L, name, d.club)) { btn.disabled = false; return; }
        await zapis(opsIgrok(novyiId("p"), name, d.club));
        toast("Игрок добавлен");
        await ctx.obnovit();
      } else if (vid === "imya") {
        if (!name) throw new Error("Впишите имя.");
        await zapis(opsImya(d.id, name));
        toast("Имя исправлено");
        await ctx.obnovit();
      } else if (vid === "klub-pravka") {
        if (!name) throw new Error("Впишите название.");
        await zapis(opsKlubPravka(d.id, { name, town: (d.town || "").trim() }));
        toast("Клуб сохранён");
        await ctx.obnovit();
      } else if (vid === "klub") {
        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || novyiId("c");
        await zapis(opsKlub(L.club(id) ? novyiId("c") : id, name, (d.town || "").trim(), L.db.clubs.length + 1));
        toast("Клуб добавлен");
        await ctx.obnovit();
      }
    } catch (e) {
      toast(oshibkaTekst(e));
      if (izmenilos(e)) await ctx.obnovit();
    }
    btn.disabled = false;
  }));
  root.onclick = (ev) => {
    if (ev.target.closest("button[data-act]")) deystvieSpiska(ev, ctx);
    const cp = ev.target.closest("[data-copy]");
    if (cp) {
      navigator.clipboard.writeText(cp.dataset.copy).then(() => toast("Скопировано"), () => toast("Выделите ссылку и скопируйте"));
    }
    const tgL = ev.target.closest("a[data-tg]");
    const tg = globalThis.Telegram && Telegram.WebApp;
    if (tgL && tg && tg.openTelegramLink && tg.initData) {
      ev.preventDefault();
      tg.openTelegramLink(tgL.href);
    }
  };
}
