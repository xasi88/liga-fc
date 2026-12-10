// Экран «Счёт турнира» (шаг 3): ввод счёта, подтверждение, правка, закрытие турнира.
// Судья вносит, счёт ждёт подтверждения админа. Админ вносит сразу и подтверждает счёт судьи.
// Закрытый турнир меняет только организатор (правила игры, п. 6).

import { bar, dateLong, esc, title, toast } from "./vid.js?v=8299d6e2";
import { fld, oshibkaTekst, vybor } from "./pult.js?v=8299d6e2";
import { SOST } from "../sostoyanie.js?v=8299d6e2";
import { uid, zapis } from "../fb.js?v=8299d6e2";
import { STAGES, scoreText } from "../calc/match.js?v=8299d6e2";
import { mozhet, opsOtklonit, opsPodtverdit, opsSchet, opsSpisok, opsZakryt, opsZhrebiy, proverkaMatcha } from "../deystviya.js?v=8299d6e2";
import { pokazTurnira } from "./setka.js?v=8299d6e2";
import { zhrebiy } from "../calc/setka.js?v=8299d6e2";

const ETAPY = [["group", "Группа"], ["qf", "1/4 финала"], ["sf", "1/2 финала"], ["3rd", "Матч за 3-е место"], ["f", "Финал"]];
const GRUPPY = ["A", "B", "C", "D"].map((g) => [g, "Группа " + g]);
const s = () => ({ rol: SOST.rol, klub: SOST.klub });

let pravka = null; // матч, который сейчас правят: { id, ... }
let vybran = null; // турнир с жеребьёвкой: матч из расписания, в который вносят счёт { tour, stage, g, a, b }

const imya = (L, id) => esc((L.player(id) || { name: "?" }).name);
const etap = (m) => (m.stage === "group" ? "Группа " + esc(m.g || "") : STAGES[m.stage] || "");

function igroki(L, club) {
  // Сначала игроки клуба турнира, потом остальные: играть можно в любом зале.
  const svoi = L.db.players.filter((p) => p.club === club).sort((a, b) => (a.name < b.name ? -1 : 1));
  const chuzhie = L.db.players.filter((p) => p.club !== club).sort((a, b) => (a.name < b.name ? -1 : 1));
  return [["", "Выберите игрока"], ...[...svoi, ...chuzhie].map((p) => [p.id, p.name])];
}

function forma(L, t) {
  const m = pravka || {};
  const ig = igroki(L, t.club);
  const sudya = SOST.rol === "sudya";
  const knopka = pravka ? "Сохранить матч" : sudya ? "Отправить админу" : "Записать матч";
  return `<form class="forma pan" data-forma="match">
    <div class="lbl">${pravka ? "Правка матча" : "Новый матч"}</div>
    <div class="duo">${fld("Этап", vybor("stage", ETAPY, m.stage || "group"))}${fld("Группа", vybor("g", GRUPPY, m.g || "A"))}</div>
    ${fld("Игрок 1", vybor("a", ig, m.a || ""))}${fld("Игрок 2", vybor("b", ig, m.b || ""))}
    <div class="duo">${fld("Голы игрока 1", `<input name="ga" type="number" inputmode="numeric" min="0" max="99" required value="${m.ga ?? ""}">`)}
    ${fld("Голы игрока 2", `<input name="gb" type="number" inputmode="numeric" min="0" max="99" required value="${m.gb ?? ""}">`)}</div>
    ${fld("Ничья в плей-офф: победа по пенальти", vybor("pw", [["", "Нет"], ["a", "Игрок 1"], ["b", "Игрок 2"]], m.pw ? (m.pw === m.a ? "a" : "b") : ""))}
    <div class="btns"><button class="btn b1" type="submit">${knopka}</button>
    ${pravka ? `<button class="btn b2" type="button" data-do="otmena">Отмена</button><button class="btn b3" type="button" data-do="ubrat" data-id="${esc(pravka.id)}">Убрать матч из турнира</button>` : ""}</div>
    ${sudya ? '<p class="sub" style="margin:var(--s2) 0 0">Счёт появится в таблицах, когда его подтвердит админ клуба.</p>' : ""}</form>`;
}

// Турнир с жеребьёвкой: этап и игроки известны из расписания, вносят только голы.
function formaFx(L, t, fx) {
  const m = pravka || {};
  const sudya = SOST.rol === "sudya";
  const a = imya(L, fx.a), b = imya(L, fx.b);
  const skr = ["stage", "g", "a", "b"].map((k) => `<input type="hidden" name="${k}" value="${esc(fx[k] || "")}">`).join("");
  const gol = (n, v) => `<input name="${n}" type="number" inputmode="numeric" min="0" max="99" value="${v ?? ""}">`;
  const teh = m.teh ? (m.ga === 0 ? "a" : "b") : "";
  return `<form class="forma pan" data-forma="match">${skr}
    <div class="lbl">${pravka ? "Правка матча" : "Счёт матча"}: ${etap(fx)}</div>
    <div class="duo">${fld((L.player(fx.a) || {}).name || "?", gol("ga", m.ga))}${fld((L.player(fx.b) || {}).name || "?", gol("gb", m.gb))}</div>
    ${fx.stage !== "group" ? fld("Ничья: кто победил по пенальти", vybor("pw", [["", "Нет ничьей"], ["a", a], ["b", b]], m.pw ? (m.pw === m.a ? "a" : "b") : "")) : ""}
    ${fld("Неявка: техническое 0:3, в рейтинг не идёт", vybor("teh", [["", "Нет, матч сыгран"], ["a", "Не пришёл: " + a], ["b", "Не пришёл: " + b]], teh))}
    <div class="btns"><button class="btn b1" type="submit">${pravka ? "Сохранить матч" : sudya ? "Отправить админу" : "Записать матч"}</button>
    <button class="btn b2" type="button" data-do="otmena">Отмена</button>
    ${pravka ? `<button class="btn b3" type="button" data-do="ubrat" data-id="${esc(pravka.id)}">Убрать матч из турнира</button>` : ""}</div>
    ${sudya ? '<p class="sub" style="margin:var(--s2) 0 0">Счёт появится в таблицах, когда его подтвердит админ клуба.</p>' : ""}</form>`;
}

const strokaMatcha = (L, m, knopki) => `<div class="ryad"><div><div class="lbl" style="margin:0">${etap(m)}</div>
  <span>${imya(L, m.a)} <b class="num">${esc(scoreText(m))}</b> ${imya(L, m.b)}</span></div><div class="kn">${knopki}</div></div>`;
const kn = (d, id, text, cls = "b2") => `<button class="btn ${cls}" type="button" data-do="${d}" data-id="${esc(id)}">${text}</button>`;

export function schet(L, id) {
  const t = L.tour(id);
  if (!t) return bar("#/pult") + title("Турнир не найден");
  const st = s();
  let h = bar("#/pult") + title(t.name, `${L.club(t.club) ? L.club(t.club).name : ""}, ${dateLong(t.date)}${t.closed ? ". Турнир закрыт" : ""}`);
  const zhdut = (L.db.pending || []).filter((x) => x.tour === t.id);
  const ms = L.matchesOf(t.id);
  if (!mozhet(st, "schet", t)) {
    h += `<p class="sub">${t.closed ? "Турнир закрыт: счёт меняет только организатор." : "Вносить счёт в этот турнир может админ или судья его клуба."}</p>`;
  } else if (!t.vid) h += forma(L, t);
  else if (vybran || pravka) h += formaFx(L, t, pravka || vybran);

  // Турнир с жеребьёвкой: матч выбирают из расписания нажатием.
  if (t.vid && !(vybran || pravka)) {
    const para = (x, fx) => x.stage === fx.stage && ((x.a === fx.a && x.b === fx.b) || (x.a === fx.b && x.b === fx.a));
    const vnesti = mozhet(st, "schet", t);
    if (vnesti) h += '<p class="sub">Нажмите на матч, чтобы внести счёт.</p>';
    h += pokazTurnira(L, t, ms, { vnesti, otkryto: true, zhdet: (fx) => zhdut.some((x) => para(x, fx)) });
    if (mozhet(st, "zhrebiy", { ...t, m: ms }) && !zhdut.length) h += `<div class="btns">${kn("zhrebiy", t.id, "Жеребьёвка заново")}</div>`;
  }
  if (zhdut.length) {
    h += '<div class="stage">Ждут подтверждения</div><div class="pan">' + zhdut.map((x) => {
      let k = "";
      if (mozhet(st, "podtverdit", t)) k = kn("podtverdit", x.id, "Да", "b1") + kn("otklonit", x.id, "Нет");
      else if (x.ot === uid()) k = kn("otklonit", x.id, "Убрать");
      return strokaMatcha(L, x, k);
    }).join("") + "</div>";
  }

  h += '<div class="stage">Матчи турнира</div>';
  if (!ms.length) h += '<div class="empty">Подтверждённых матчей пока нет.</div>';
  else {
    const pravit = mozhet(st, "pravit", t);
    h += '<div class="pan">' + ms.map((m) => strokaMatcha(L, m, pravit ? kn("pravit", m.id, "Изменить") : "")).join("") + "</div>";
  }
  h += `<div class="btns"><a class="btn b2" href="#/turnir/${esc(t.id)}">Таблица турнира</a>`;
  if (mozhet(st, "zakryt", t)) h += kn("zakryt", t.id, "Закрыть турнир", "b3");
  if (mozhet(st, "otkryt", t)) h += kn("otkryt", t.id, "Открыть турнир снова", "b3");
  return h + "</div>";
}

// Вопрос «вы уверены?»: в Telegram своим окном, в браузере обычным.
function sprosit(text) {
  const tg = globalThis.Telegram && Telegram.WebApp;
  if (tg && tg.initData && tg.showConfirm) return new Promise((r) => tg.showConfirm(text, r));
  return Promise.resolve(confirm(text));
}

function izFormy(f) {
  const d = Object.fromEntries(new FormData(f));
  const m = { stage: d.stage, g: d.g, a: d.a, b: d.b, ga: d.ga === "" ? NaN : Number(d.ga), gb: d.gb === "" ? NaN : Number(d.gb) };
  m.pw = d.pw === "a" ? m.a : d.pw === "b" ? m.b : undefined;
  // Неявка: техническое 0:3 в пользу пришедшего (решение автора 2026-12-10).
  if (d.teh) { m.teh = true; m.ga = d.teh === "a" ? 0 : 3; m.gb = d.teh === "a" ? 3 : 0; m.pw = undefined; }
  return m;
}

// ctx: { L, Z, obnovit } от app.js. Z: запас базы, в нём турнир с полным списком матчей и временем записи.
export function bindSchet(root, ctx, id) {
  pravka = pravka && pravka.tour === id ? pravka : null;
  vybran = vybran && vybran.tour === id ? vybran : null;
  const zapisat = async (ops, gotovo) => {
    try {
      await zapis(ops);
      toast(gotovo);
    } catch (e) {
      toast(oshibkaTekst(e));
    }
    pravka = null;
    vybran = null;
    await ctx.obnovit();
  };
  const f = root.querySelector('form[data-forma="match"]');
  if (f) f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const t = ctx.L.tour(id);
    const m = izFormy(f);
    const oshibka = proverkaMatcha(m);
    if (oshibka) return toast(oshibka);
    f.querySelector("button[type=submit]").disabled = true;
    if (pravka) return zapisat(opsSpisok(ctx.Z.tours[id], pravka.id, m), "Матч исправлен");
    zapisat(opsSchet(s(), uid(), t, m), SOST.rol === "sudya" ? "Отправлено админу" : "Матч записан");
  });
  root.onclick = async (ev) => {
    const b = ev.target.closest("[data-do]");
    if (!b) return;
    const L = ctx.L, x = b.dataset.id;
    const score = (L.db.pending || []).find((p) => p.id === x);
    switch (b.dataset.do) {
      case "otmena": pravka = null; vybran = null; return ctx.pokazat();
      case "vnesti": vybran = { ...JSON.parse(b.dataset.fx), tour: id }; ctx.pokazat(); return window.scrollTo(0, 0);
      case "zhrebiy": {
        const t = L.tour(id), raw = ctx.Z.tours[id];
        if (!raw || !(await sprosit("Провести жеребьёвку заново?"))) return;
        const z = zhrebiy(t.vid, t.sostav, { grupp: Object.keys(t.gr || {}).length || 1, krugi: t.krugi }, L.elo);
        return zapisat(opsZhrebiy(id, z, raw._t), "Жеребьёвка проведена заново");
      }
      case "pravit": pravka = { ...L.matchesOf(id).find((m) => m.id === x), tour: id }; ctx.pokazat(); return window.scrollTo(0, 0);
      case "podtverdit": return score && zapisat(opsPodtverdit(score), "Счёт подтверждён");
      case "otklonit": return score && zapisat(opsOtklonit(score), "Счёт убран");
      case "ubrat": if (await sprosit("Убрать матч из турнира?")) zapisat(opsSpisok(ctx.Z.tours[id], x, null), "Матч убран"); return;
      case "zakryt": if (await sprosit("Закрыть турнир? После этого счёт меняет только организатор.")) zapisat(opsZakryt(id), "Турнир закрыт"); return;
      case "otkryt": return zapisat(opsZakryt(id, false), "Турнир открыт");
    }
  };
}
