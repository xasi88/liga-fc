// Профиль игрока: золотая карточка, паутинка, Эло, ачивки, 10 блоков статистики (свёрнуты), сравнение, сторис.

import { bar, dateLong, esc, formDots, icon, title } from "./vid.js?v=3cf6d78c";
import { achGrid, achRow, goldCard, radar } from "./karta.js?v=3cf6d78c";
import { eloChangeSince } from "../calc/elo.js?v=3cf6d78c";
import { STAGE_NAMES } from "../calc/turnir.js?v=3cf6d78c";
import { VERSII } from "../version.js?v=3cf6d78c";
import { SOST } from "../sostoyanie.js?v=3cf6d78c";
import { mozhet } from "../deystviya.js?v=3cf6d78c";

// Роли по спецификации: организатор, админ клуба, судья, игрок, гость.
export const ROLI = { org: "организатор", admin: "админ клуба", sudya: "судья клуба", igrok: "игрок", gost: "гость" };

const kv = (rows) => `<div class="kv">${rows.map(([k, v]) => `<span>${esc(k)}</span><b>${v}</b>`).join("")}</div>`;
const blk = (name, body, open) => `<details class="blk" ${open ? "open" : ""}><summary>${name}${icon("down")}</summary>${body}</details>`;

function weekAgo() {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d.toISOString().slice(0, 10);
}

export function igrok(L, id, back) {
  const p = L.player(id);
  if (!p) return bar() + '<div class="empty">Игрок не найден</div>';
  const s = L.stats(id);
  const e = L.elo.get(id);
  const ch = eloChangeSince(e, weekAgo());
  const isMe = id === L.me;
  let h = bar(back) + goldCard(L, id, s);
  h += `<div class="pan"><div class="lbl">Паутинка</div>${radar(s.spider)}</div>`;
  h += `<div class="pan"><div class="elo"><div><div class="lbl">Рейтинг Эло</div><b class="num">${s.main.elo}</b></div>
    <span class="${ch < 0 ? "minus" : ""}">${ch ? (ch > 0 ? "+" : "") + ch + " за неделю" : "без изменений за неделю"}</span></div></div>`;
  h += achRow(id, L.ach(id));
  h += `<div class="btns" style="margin-bottom:var(--s4)"><a class="btn b2" href="#/storis/${id}">${icon("share", 20)}Поделиться карточкой</a>
    <a class="btn b3" href="#/sravnit/${id}">${icon("vs", 20)}Сравнить с игроком</a></div>`;

  const m = s.matches, g = s.goals, sr = s.series, t = s.tours;
  const cur = sr.current ? `${sr.current.n} ${({ w: "побед", d: "ничьих", l: "поражений" })[sr.current.r]}` : "нет";
  h += blk("Главное", kv([
    ["Рейтинг Эло", s.main.elo], ["Лучший Эло", s.main.best], ["Место в лиге", s.main.rank || "нет"],
    ["Домашний клуб", esc(L.club(p.club).name)], ["Сезонов в лиге", s.main.seasons],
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
    s.battle.trophies.map((tr) => `<div class="kv"><span>${icon("castle", 18)} Победа в зале ${esc(L.club(tr.club).name)}</span><b>${dateLong(tr.date)}</b></div>`).join(""));
  h += blk("Лига чемпионов", kv([["Участий", s.cl.n], ["Лучший этап", s.cl.best ? STAGE_NAMES[s.cl.best] : "нет"], ["Победы", s.cl.wins]]));
  h += blk("География", kv([["Залов, где играл", s.geo.clubs], ["Лучший зал", s.geo.best ? esc(L.club(s.geo.best).name) : "нет"]]));
  if (isMe) {
    // Роль в клубе и свой профиль игрока вместе (0.5.5): пульт открывается из профиля.
    if (mozhet({ rol: SOST.rol, klub: SOST.klub }, "pult")) h += '<div class="btns" style="margin-top:var(--s4)"><a class="btn b1" href="#/pult">Пульт: турниры и счёт</a></div>';
    if (SOST.rezhim !== "proba") {
      h += `<p class="sub" style="margin-top:var(--s4)">Вы вошли через Telegram${SOST.polzovatel ? ": " + esc(SOST.polzovatel.name) : ""}. Роль: ${ROLI[SOST.rol] || "игрок"}.</p>`;
    } else {
      h += `<p class="sub" style="margin-top:var(--s4)">Это ваш профиль для пробы. Со входом через Telegram здесь будет ваш настоящий профиль.</p>`;
    }
    h += '<a class="btn b3" href="#/reglament">Регламент лиги</a>';
    h += blk("Что нового, версия " + VERSII[0].v, `<ul class="vers" style="padding:0 var(--s4) var(--s4)">${VERSII[0].items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`);
  }
  return h;
}

export function achivki(L, id) {
  const p = L.player(id);
  if (!p) return bar() + '<div class="empty">Игрок не найден</div>';
  return bar(`#/igrok/${id}`) + title("Ачивки", p.name) + achGrid(L.ach(id));
}
