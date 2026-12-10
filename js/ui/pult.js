// Экран «Пульт» (шаг 3): организатор, админ клуба и судья.
// Организатор: клубы, приглашения админов и судей, турниры и игроки любого клуба.
// Админ: турниры и игроки своего клуба, приглашение судьи. Судья: только открытые турниры своего клуба.
// Права: js/deystviya.js (экран) и firestore.rules (база).

import { bar, dateShort, esc, icon, title, toast } from "./vid.js?v=01807c69";
import { ROLI } from "./profil.js?v=01807c69";
import { SOST } from "../sostoyanie.js?v=01807c69";
import { uid, zapis } from "../fb.js?v=01807c69";
import { sezonPulta } from "./sezon.js?v=01807c69";
import { segodnyaMestnoe } from "../calc/sezony.js?v=01807c69";
import { kod, mozhet, novyiId, opsIgrok, opsImya, opsKlub, opsPriglashenie, ssylka, ssylkaSait } from "../deystviya.js?v=01807c69";

export const fld = (label, input) => `<label class="fld"><span>${esc(label)}</span>${input}</label>`;
export const vybor = (name, opts, val) =>
  `<select name="${name}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;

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
    const status = t.closed ? "закрыт" : zhdut ? `ждут подтверждения: ${zhdut}` : L.finished(t.id) ? "сыгран" : "идёт";
    return `<a class="pan ryad" href="#/schet/${esc(t.id)}"><div><div class="lbl" style="margin:0">${esc(L.club(t.club) ? L.club(t.club).name : "")} · ${dateShort(t.date)} · ${status}</div>
      <b class="ttl">${esc(t.name)}</b></div>${icon("next")}</a>`;
  }).join("");
}

// Добавленные игроки: имя можно исправить (ошибка диктовки, опечатка).
function igrokiPulta(L, s) {
  const list = moiKluby(L).flatMap((c) => L.clubPlayers(c.id).map((p) => ({ ...p, club: c })))
    .filter((p) => mozhet(s, "imya", { club: p.club.id }));
  if (!list.length) return "";
  const ryad = (p) => `<details class="igr-p"><summary><span>${esc(p.name)}${moiKluby(L).length > 1 ? `<small>${esc(p.club.name)}</small>` : ""}</span>
    <span class="ispr">Исправить имя</span></summary><form class="forma" data-forma="imya"><input type="hidden" name="id" value="${esc(p.id)}">
    ${fld("Имя и фамилия", `<input name="name" maxlength="40" required value="${esc(p.name)}">`)}
    <button class="btn b1" type="submit">Сохранить имя</button></form></details>`;
  return `<details class="blk"><summary>Игроки (${list.length})${icon("down")}</summary>${list.map(ryad).join("")}</details>`;
}

export function pult(L, kak = "") {
  const s = { rol: SOST.rol, klub: SOST.klub };
  if (!mozhet(s, "pult")) return bar("#/profil") + title("Пульт") + '<div class="empty">Пульт есть у организатора, админа и судьи клуба.</div>';
  const c = SOST.klub && L.club(SOST.klub);
  let h = bar("#/profil") + title("Пульт", SOST.rol === "org" ? "Организатор лиги" : `${ROLI[SOST.rol].replace(/^./, (x) => x.toUpperCase())}, ${c ? c.name : "клуб не найден"}`);

  if (mozhet(s, "turnir")) {
    const net = "";
    // Новый турнир по шагам с жеребьёвкой (0.4.0): экран js/ui/novyi.js.
    h += `${net}<a class="btn b1" href="#/novyi/new" style="margin-bottom:var(--s3)">${icon("cup")}Новый турнир</a>`;
  }
  if (mozhet(s, "igrok")) {
    h += `<details class="blk"><summary>Новый игрок${icon("down")}</summary><form class="forma" data-forma="igrok">
      ${fld("Имя и фамилия", '<input name="name" maxlength="40" required placeholder="Ахмед Исаев">')}${klubPole(L)}
      <p class="sub">Игрок без Telegram: матчи и очки копятся, профиль он заберёт позже.</p>
      <button class="btn b1" type="submit">Добавить игрока</button></form></details>`;
    h += igrokiPulta(L, s);
  }
  if (mozhet(s, "priglasit-sudya")) {
    const roli = (mozhet(s, "priglasit-admin") ? [["admin", "Админ клуба"], ["sudya", "Судья клуба"]] : [["sudya", "Судья клуба"]]).concat([["igrok", "Игрок: привязать профиль"]]);
    // Ссылка игроку (0.5.3): игрок переходит по ней, и профиль привязывается к нему.
    const igroki = L.db.players.filter((p) => SOST.rol === "org" || p.club === SOST.klub).sort((a, b) => a.name.localeCompare(b.name, "ru"))
      .map((p) => [p.id, SOST.rol === "org" ? `${p.name}, ${(L.club(p.club) || { name: "" }).name}` : p.name]);
    h += `<details class="blk"><summary>Пригласить${icon("down")}</summary><form class="forma" data-forma="priglasit">
      ${fld("Роль", vybor("role", roli, roli[0][0]))}${klubPole(L)}
      ${igroki.length ? fld("Игрок (для роли «Игрок»)", vybor("player", igroki, igroki[0][0])) : ""}
      <p class="sub">Ссылка одноразовая и живёт сутки. Отправьте её человеку в Telegram.</p>
      <button class="btn b1" type="submit">Создать ссылку</button><div class="itog"></div></form></details>`;
  }
  if (mozhet(s, "klub")) {
    h += `<details class="blk"><summary>Новый клуб${icon("down")}</summary><form class="forma" data-forma="klub">
      ${fld("Название", '<input name="name" maxlength="30" required placeholder="Jumma">')}
      ${fld("Село или город", '<input name="town" maxlength="30" required placeholder="Валерик">')}
      <button class="btn b1" type="submit">Добавить клуб</button></form></details>`;
  }
  // Сезоны (0.4.3): только организатор.
  if (SOST.rol === "org") h += sezonPulta(L, segodnyaMestnoe());
  // «Смотреть как» (0.5.4): блок из js/ui/kak.js.
  h += kak;
  // Свёрнутые действия сверху, список турниров ниже: так «Пригласить» не уходит вниз.
  return h + `<div class="stage">${SOST.rol === "sudya" ? "Внести счёт" : "Турниры и счёт"}</div>` + turniryKluba(L);
}

const pokazSsylku = (k) => {
  const url = ssylka(k);
  const share = "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent("Приглашение в Лигу FC");
  return `<div class="pan goldp" style="display:block;margin-top:var(--s3)"><div class="lbl">Ссылка готова</div>
    <input class="ssylka" readonly value="${esc(url)}">
    <div class="btns"><a class="btn b2" href="${esc(share)}" data-tg="1">Отправить в Telegram</a>
    <button class="btn b2" type="button" data-copy="${esc(url)}">Скопировать</button></div>
    <p class="sub" style="color:#3A2C08;margin:var(--s2) 0 0">Не открывается в Telegram: ${esc(ssylkaSait(k))}</p></div>`;
};

// Ошибка базы простыми словами.
export const netSvyazi = (e) => { const t = String(e && e.message || e); return !/PERMISSION|PRECONDITION|ALREADY_EXISTS|UNAUTH/i.test(t) && /fetch|network|Failed|Load failed/i.test(t); };
export const izmenilos = (e) => /FAILED_PRECONDITION|precondition|ALREADY_EXISTS/.test(String(e && e.message || e));
export function oshibkaTekst(e) {
  const t = String(e && e.message || e);
  if (/PERMISSION|permission/.test(t)) return "Нет прав на это действие.";
  if (izmenilos(e)) return "Данные успели измениться. Обновили, повторите.";
  if (/UNAUTH|нет входа|TOKEN|CREDENTIAL/i.test(t)) return "Вход устарел. Закройте лигу и откройте снова.";
  if (netSvyazi(e)) return "Нет связи. Проверьте интернет.";
  return "Не получилось: " + t;
}

// Игрок с таким именем уже есть в клубе (0.5.5): спросить, чтобы не завести одного человека дважды.
export async function imyaZanyato(L, name, club) {
  const n = name.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
  const est = L.db.players.some((p) => p.club === club && p.name.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ") === n);
  if (!est) return false;
  const text = `Игрок «${name}» уже есть в этом клубе. Добавить ещё одного с тем же именем?`;
  const tg = globalThis.Telegram && Telegram.WebApp;
  const da = tg && tg.initData && tg.showConfirm ? await new Promise((r) => tg.showConfirm(text, r)) : confirm(text);
  return !da;
}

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
