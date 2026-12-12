// Профиль (1.0.0). Вкладка «Профиль»: моя карточка игрока или выбор себя в списке («Это я», js/ui/vybor.js).
// Карточка игрока: уровень по рейтингу, паутинка, ачивки, 10 блоков статистики (свёрнуты), сравнение, сторис.

import { bar, dateLong, esc, formDots, icon, title } from "./vid.js?v=4a4fc587";
import { achGrid, achRow, karta, radar } from "./karta.js?v=4a4fc587";
import { eloChangeSince } from "../calc/elo.js?v=4a4fc587";
import { STAGE_NAMES } from "../calc/turnir.js?v=4a4fc587";
import { dneyNazad } from "../calc/lenta.js?v=4a4fc587";
import { segodnyaMestnoe } from "../calc/sezony.js?v=4a4fc587";
import { VERSII } from "../version.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { zakreplen } from "../moi.js?v=4a4fc587";
import { blokUstroystva } from "./ustroystvo.js?v=4a4fc587";

// Роли по спецификации: организатор, админ клуба, судья, игрок, гость.
export const ROLI = { org: "организатор", admin: "админ клуба", sudya: "судья клуба", igrok: "игрок", gost: "гость" };

const kv = (rows) => `<div class="kv">${rows.map(([k, v]) => `<span>${esc(k)}</span><b>${v}</b>`).join("")}</div>`;
const blk = (name, body, open) => `<details class="blk" ${open ? "open" : ""}><summary>${name}${icon("down")}</summary>${body}</details>`;

// Ссылка-приглашение (роль админа, судьи, привязка игрока): что получилось.
export function plashkaPriglasheniya() {
  const v = SOST.priglashenie;
  if (!v) return "";
  if (v === "ok") return `<div class="pan goldp"><div><div class="lbl">Ссылка принята</div><b>Вы ${esc(ROLI[SOST.rol] || "в лиге")}</b></div></div>`;
  return `<div class="pan"><div><div class="lbl">Ссылка не сработала</div><div>${esc(v)}</div></div></div>`;
}

// Низ вкладки «Профиль»: кто я на этом устройстве, роль, вход, установка, регламент, версия.
function niz(L) {
  const moi = L.me && L.player(L.me);
  let h = '<div class="stage">Это устройство</div>';
  if (moi) {
    const sam = zakreplen() === moi.id;
    h += `<div class="pan ryad"><div><div class="lbl" style="margin:0">${sam ? "Вы выбрали себя в списке" : "Профиль привязан ссылкой"}</div><b class="ttl">${esc(moi.name)}</b></div>
      <button class="btn b2 sm" type="button" data-open="ya">Сменить</button></div>`;
  }
  if (SOST.rol !== "gost" && SOST.rol !== "igrok") {
    const c = SOST.klub && L.club(SOST.klub);
    h += `<a class="pan ryad" href="#/pult"><div><div class="lbl" style="margin:0">Ваша роль${SOST.polzovatel && SOST.polzovatel.name ? ": " + esc(SOST.polzovatel.name) : ""}</div>
      <b class="ttl">${esc(ROLI[SOST.rol])}${c ? ", " + esc(c.name) : ""}</b></div>${icon("next")}</a>`;
  }
  if (SOST.rezhim === "proba") h += '<p class="sub">Это пробная лига: игроки выдуманные, запись идёт только в память этой вкладки.</p>';
  h += blokUstroystva();
  h += '<a class="btn b3" href="#/reglament">Регламент лиги</a>';
  h += blk("Что нового, версия " + VERSII[0].v, `<ul class="vers" style="padding:0 var(--s4) var(--s4)">${VERSII[0].items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`);
  return h;
}

// Вкладка «Профиль»: моя карточка. Игрок не выбран: предложение выбрать себя.
export function ya(L) {
  if (L.me && L.player(L.me)) return igrok(L, L.me, null);
  const u = SOST.polzovatel;
  let h = bar() + plashkaPriglasheniya() + title(u && u.name ? u.name : "Профиль", SOST.rol === "gost" ? "" : "Роль: " + ROLI[SOST.rol]);
  h += `<div class="pan kto"><div class="kto-t">${icon("ya", 28)}<div><b>Вы игрок лиги?</b><p>Выберите себя в списке игроков. Здесь появится ваша карточка: рейтинг, паутинка, ачивки и все матчи.</p></div></div>
    <div class="btns"><button class="btn b1" type="button" data-open="ya">Выбрать себя</button></div></div>`;
  h += '<p class="sub">Вас нет в списке? Скажите админу своего клуба: он добавит вас за минуту.</p>';
  return h + niz(L);
}

export function igrok(L, id, back) {
  const p = L.player(id);
  if (!p) return bar(back || "#/reiting") + '<div class="empty">Игрок не найден</div>';
  const s = L.stats(id);
  const e = L.elo.get(id);
  const ch = eloChangeSince(e, dneyNazad(7, segodnyaMestnoe()));
  const isMe = id === L.me;
  let h = bar(back) + (isMe ? plashkaPriglasheniya() : "") + karta(L, id, s, ch);
  // «Это я» (как закрепление игрока в Jumma TT): крупно, пока человек никого не выбрал.
  if (!isMe && !L.me && !SOST.kak) h += `<button class="btn b1" type="button" data-ya="${esc(id)}" style="margin-bottom:var(--s3)">${icon("metka", 20)}Это я</button>`;
  h += `<div class="pan"><div class="lbl">Паутинка</div>${radar(s.spider)}</div>`;
  h += achRow(id, L.ach(id));
  h += `<div class="btns dva" style="margin-bottom:var(--s4)"><a class="btn b2" href="#/storis/${esc(id)}">${icon("share", 20)}Поделиться</a>
    <a class="btn b2" href="#/sravnit/${esc(id)}">${icon("vs", 20)}Сравнить</a></div>`;

  const m = s.matches, g = s.goals, sr = s.series, t = s.tours;
  const cur = sr.current ? `${sr.current.n} ${({ w: "побед", d: "ничьих", l: "поражений" })[sr.current.r]}` : "нет";
  const klub = L.club(p.club);
  h += blk("Главное", kv([
    ["Рейтинг Эло", s.main.elo], ["Лучший Эло", s.main.best], ["Место в лиге", s.main.rank || "нет"],
    ["Домашний клуб", esc(klub ? klub.name : "нет")], ["Сезонов в лиге", s.main.seasons],
  ]), true);
  h += blk("Матчи", kv([
    ["Сыграно", m.p], ["Победы", m.w], ["Ничьи", m.d], ["Поражения", m.l], ["Процент побед", m.pct + "%"], ["Форма, 10 матчей", formDots(m.form)],
  ]));
  h += blk("Голы", kv([
    ["Забито", g.gf], ["Пропущено", g.ga], ["Разница", (g.diff > 0 ? "+" : "") + g.diff], ["В среднем за матч", String(g.avg).replace(".", ",")],
    ["Сухие матчи", g.clean], ["Крупнейшая победа", g.big ? `${g.big.f}:${g.big.a}` : "нет"],
  ]));
  h += blk("Серии", kv([["Лучшая серия побед", sr.bestWin], ["Без поражений подряд", sr.bestUnbeaten], ["Сейчас", cur]]));
  h += blk("Турниры", kv([
    ["Сыграно", t.played], ["1-е места", t.p1], ["2-е места", t.p2], ["3-и места", t.p3],
    ["Финалы", t.finals], ["Полуфиналы", t.sf], ["Четвертьфиналы", t.qf], ["Лучший результат", t.best ? STAGE_NAMES[t.best] : "нет"],
  ]));
  // Флаги (2026-12-10): сезоны, где игрок закончил первым в таблице зала.
  h += blk("Чемпион зала", kv([["Сколько раз", s.champ.n]]) +
    s.champ.list.map((x) => `<div class="kv"><span>${icon("flag", 18)} ${esc((L.club(x.club) || { name: "" }).name)}</span><b>${esc(x.name)}</b></div>`).join(""));
  h += blk("Битва чемпионов", kv([["Сыграно серий", s.battle.p], ["Выиграно", s.battle.w]]) +
    s.battle.trophies.map((tr) => `<div class="kv"><span>${icon("castle", 18)} Победа в зале ${esc((L.club(tr.club) || { name: "" }).name)}</span><b>${dateLong(tr.date)}</b></div>`).join(""));
  h += blk("Лига чемпионов", kv([["Участий", s.cl.n], ["Лучший этап", s.cl.best ? STAGE_NAMES[s.cl.best] : "нет"], ["Победы", s.cl.wins]]));
  h += blk("География", kv([["Залов, где играл", s.geo.clubs], ["Лучший зал", s.geo.best && L.club(s.geo.best) ? esc(L.club(s.geo.best).name) : "нет"]]));
  if (isMe) h += niz(L);
  // У человека уже выбран другой игрок: тихая кнопка внизу, чтобы не нажать случайно.
  else if (L.me && !SOST.kak) h += `<button class="btn b3" type="button" data-ya="${esc(id)}" style="margin-top:var(--s3)">Это я: сменить профиль на этот</button>`;
  return h;
}

export function achivki(L, id) {
  const p = L.player(id);
  if (!p) return bar("#/reiting") + '<div class="empty">Игрок не найден</div>';
  return bar(`#/igrok/${id}`) + title("Ачивки", p.name) + achGrid(L.ach(id));
}
