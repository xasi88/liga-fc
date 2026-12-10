// Экран «Счёт турнира» (шаг 3): ввод счёта, подтверждение, правка, закрытие турнира.
// Судья вносит, счёт ждёт подтверждения админа. Админ вносит сразу и подтверждает счёт судьи.
// Закрытый турнир меняет только организатор (правила игры, п. 6).

import { bar, dateLong, esc, title, toast } from "./vid.js?v=d4dd13b5";
import { fld, oshibkaTekst, vybor } from "./pult.js?v=d4dd13b5";
import { SOST } from "../sostoyanie.js?v=d4dd13b5";
import { uid, zapis } from "../fb.js?v=d4dd13b5";
import { STAGES, scoreText } from "../calc/match.js?v=d4dd13b5";
import { mozhet, opsOtklonit, opsPodtverdit, opsSchet, opsSpisok, opsZakryt, proverkaMatcha } from "../deystviya.js?v=d4dd13b5";

const ETAPY = [["group", "Группа"], ["qf", "1/4 финала"], ["sf", "1/2 финала"], ["3rd", "Матч за 3-е место"], ["f", "Финал"]];
const GRUPPY = ["A", "B", "C", "D"].map((g) => [g, "Группа " + g]);
const s = () => ({ rol: SOST.rol, klub: SOST.klub });

let pravka = null; // матч, который сейчас правят: { id, ... }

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

const strokaMatcha = (L, m, knopki) => `<div class="ryad"><div><div class="lbl" style="margin:0">${etap(m)}</div>
  <span>${imya(L, m.a)} <b class="num">${esc(scoreText(m))}</b> ${imya(L, m.b)}</span></div><div class="kn">${knopki}</div></div>`;
const kn = (d, id, text, cls = "b2") => `<button class="btn ${cls}" type="button" data-do="${d}" data-id="${esc(id)}">${text}</button>`;

export function schet(L, id) {
  const t = L.tour(id);
  if (!t) return bar("#/pult") + title("Турнир не найден");
  const st = s();
  let h = bar("#/pult") + title(t.name, `${L.club(t.club) ? L.club(t.club).name : ""}, ${dateLong(t.date)}${t.closed ? ". Турнир закрыт" : ""}`);
  if (!mozhet(st, "schet", t)) {
    h += `<p class="sub">${t.closed ? "Турнир закрыт: счёт меняет только организатор." : "Вносить счёт в этот турнир может админ или судья его клуба."}</p>`;
  } else h += forma(L, t);

  const zhdut = (L.db.pending || []).filter((x) => x.tour === t.id);
  if (zhdut.length) {
    h += '<div class="stage">Ждут подтверждения</div><div class="pan">' + zhdut.map((x) => {
      let k = "";
      if (mozhet(st, "podtverdit", t)) k = kn("podtverdit", x.id, "Да", "b1") + kn("otklonit", x.id, "Нет");
      else if (x.ot === uid()) k = kn("otklonit", x.id, "Убрать");
      return strokaMatcha(L, x, k);
    }).join("") + "</div>";
  }

  const ms = L.matchesOf(t.id);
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
  return m;
}

// ctx: { L, Z, obnovit } от app.js. Z: запас базы, в нём турнир с полным списком матчей и временем записи.
export function bindSchet(root, ctx, id) {
  pravka = pravka && pravka.tour === id ? pravka : null;
  const zapisat = async (ops, gotovo) => {
    try {
      await zapis(ops);
      toast(gotovo);
    } catch (e) {
      toast(oshibkaTekst(e));
    }
    pravka = null;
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
      case "otmena": pravka = null; return ctx.pokazat();
      case "pravit": pravka = { ...L.matchesOf(id).find((m) => m.id === x), tour: id }; ctx.pokazat(); return window.scrollTo(0, 0);
      case "podtverdit": return score && zapisat(opsPodtverdit(score), "Счёт подтверждён");
      case "otklonit": return score && zapisat(opsOtklonit(score), "Счёт убран");
      case "ubrat": if (await sprosit("Убрать матч из турнира?")) zapisat(opsSpisok(ctx.Z.tours[id], x, null), "Матч убран"); return;
      case "zakryt": if (await sprosit("Закрыть турнир? После этого счёт меняет только организатор.")) zapisat(opsZakryt(id), "Турнир закрыт"); return;
      case "otkryt": return zapisat(opsZakryt(id, false), "Турнир открыт");
    }
  };
}
