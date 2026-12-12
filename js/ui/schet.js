// Экран «Счёт турнира» (шаг 3): ввод счёта, подтверждение, правка, закрытие турнира.
// Судья вносит, счёт ждёт подтверждения админа. Админ вносит сразу и подтверждает счёт судьи.
// Закрытый турнир меняет только организатор (правила игры, п. 6).

import { bar, dateLong, esc, icon, title, toast } from "./vid.js?v=4a4fc587";
import { fld, netSvyazi, oshibkaTekst, sprosit, vybor } from "./forma.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { uid, zapis } from "../fb.js?v=4a4fc587";
import { STAGES, scoreText } from "../calc/match.js?v=4a4fc587";
import { mozhet, opsOtklonit, opsPodtverdit, opsSchet, opsSerii, opsSpisok, opsUdalit, opsZakryt, opsZhrebiy, proverkaMatcha } from "../deystviya.js?v=4a4fc587";
import { POYASNENIE, vyborSerii } from "./serii.js?v=4a4fc587";
import { pokazTurnira } from "./setka.js?v=4a4fc587";
import { zapisTurnira } from "./zapis.js?v=4a4fc587";
import { chistyeSerii, etapyTurnira, mozhnoPravit, plan, vseSygrany, zhrebiy } from "../calc/setka.js?v=4a4fc587";

const ETAPY = [["group", "Группа"], ["qf", "1/4 финала"], ["sf", "1/2 финала"], ["3rd", "Матч за 3-е место"], ["f", "Финал"]];
const GRUPPY = ["A", "B", "C", "D"].map((g) => [g, "Группа " + g]);
const s = () => ({ rol: SOST.rol, klub: SOST.klub });

let pravka = null; // матч, который сейчас правят: { id, ... }
// Серии плей-офф (0.8.0): в этапе уже есть счёт или счёт ждёт админа: формат этапа не меняем.
const etapIgrayut = (L, t, e) => L.matchesOf(t.id).some((m) => m.stage === e) || (L.db.pending || []).some((x) => x.tour === t.id && x.stage === e);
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
    ${pravka ? `<button class="btn b2" type="button" data-do="otmena">Отмена</button>${SOST.rol === "sudya" ? "" : `<button class="btn b3" type="button" data-do="ubrat" data-id="${esc(pravka.id)}">Убрать матч из турнира</button>`}` : ""}</div>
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
  return `<button class="btn b2 nazad" type="button" data-do="otmena">${icon("back")}К расписанию, без сохранения</button>
    <form class="forma pan" data-forma="match">${skr}
    <div class="lbl">${pravka ? "Правка матча" : "Счёт матча"}: ${etap(fx)}</div>
    <div class="duo">${fld((L.player(fx.a) || {}).name || "?", gol("ga", m.ga))}${fld((L.player(fx.b) || {}).name || "?", gol("gb", m.gb))}</div>
    ${fx.stage !== "group" ? fld("Ничья: кто победил по пенальти", vybor("pw", [["", "Нет ничьей"], ["a", a], ["b", b]], m.pw ? (m.pw === m.a ? "a" : "b") : "")) : ""}
    ${fld("Неявка: техническое 0:3, в рейтинг не идёт", vybor("teh", [["", "Нет, матч сыгран"], ["a", "Не пришёл: " + a], ["b", "Не пришёл: " + b]], teh))}
    <div class="btns"><button class="btn b1" type="submit">${pravka ? "Сохранить матч" : sudya ? "Отправить админу" : "Записать матч"}</button>
    <button class="btn b2" type="button" data-do="otmena">Назад без сохранения</button>
    ${pravka ? `${SOST.rol === "sudya" ? "" : `<button class="btn b3" type="button" data-do="ubrat" data-id="${esc(pravka.id)}">Убрать матч из турнира</button>`}` : ""}</div>
    ${sudya ? '<p class="sub" style="margin:var(--s2) 0 0">Счёт появится в таблицах, когда его подтвердит админ клуба.</p>' : ""}</form>`;
}

const strokaMatcha = (L, m, knopki) => `<div class="ryad"><div><div class="lbl" style="margin:0">${etap(m)}</div>
  <span>${imya(L, m.a)} <b class="num">${esc(scoreText(m))}</b> ${imya(L, m.b)}</span></div><div class="kn">${knopki}</div></div>`;
const kn = (d, id, text, cls = "b2") => `<button class="btn ${cls}" type="button" data-do="${d}" data-id="${esc(id)}">${text}</button>`;

export function schet(L, id) {
  const t = L.tour(id);
  if (!t) return bar("#/pult") + title("Турнир не найден");
  const st = s();
  // Открыто окно счёта: стрелка «назад» закрывает его без сохранения (и кнопка «Назад» Telegram тоже).
  const okno = !!(vybran || pravka);
  let h = (okno ? bar("#/pult").replace('<a class="back"', '<a class="back" data-do="otmena"') : bar("#/pult")) + title(t.name, `${L.club(t.club) ? L.club(t.club).name : ""}, ${dateLong(t.date)}${t.closed ? ". Турнир закрыт" : ""}`);
  // Запись открыта (0.5.3): заявки, список, жеребьёвка. Счёт после жеребьёвки.
  if (t.zayavka) return h + zapisTurnira(L, t) + (mozhet(st, "udalit", t) ? `<div class="btns">${kn("udalit", t.id, "Удалить турнир", "b3")}</div>` : "");
  const zhdut = (L.db.pending || []).filter((x) => x.tour === t.id);
  const ms = L.matchesOf(t.id);
  // Все матчи сыграны: подсказка закрыть турнир.
  if (t.vid && !t.closed && !okno && ms.length && vseSygrany(plan(t, ms)) && mozhet(st, "zakryt", t)) {
    h += `<div class="pan goldp" style="display:block"><div class="lbl">Все матчи сыграны</div>
      <p style="color:var(--on-gold-2);margin:var(--s2) 0">Проверьте счёт и закройте турнир. После этого счёт меняет только организатор.</p>${kn("zakryt", t.id, "Закрыть турнир", "b1")}</div>`;
  }
  if (!mozhet(st, "schet", t)) {
    h += `<p class="sub">${t.closed ? "Турнир закрыт: счёт меняет только организатор." : "Вносить счёт в этот турнир может админ или судья его клуба."}</p>`;
  } else if (!t.vid) h += forma(L, t);
  else if (vybran || pravka) h += formaFx(L, t, pravka || vybran);

  // Турнир с жеребьёвкой: матч выбирают из расписания нажатием.
  if (t.vid && !(vybran || pravka)) {
    const para = (x, fx) => x.stage === fx.stage && ((x.a === fx.a && x.b === fx.b) || (x.a === fx.b && x.b === fx.a));
    const vnesti = mozhet(st, "schet", t);
    const pravit = mozhet(st, "pravit", t);
    if (vnesti) h += `<p class="sub">Нажмите на матч, чтобы ${pravit ? "внести или исправить" : "внести"} счёт.</p>`;
    h += pokazTurnira(L, t, ms, { vnesti, pravit, otkryto: true, zhdet: (fx) => zhdut.some((x) => para(x, fx)) });
    // Матч внесли дважды (0.5.5): лишний виден тому, кто может его убрать.
    const lishnie = plan(t, ms).lishnie;
    if (lishnie.length && mozhet(st, "ubrat", t)) {
      h += '<div class="stage">Лишние матчи</div><div class="pan" style="display:block"><p class="sub" style="margin:0 0 var(--s2)">Этим матчам нет места в расписании: похоже, счёт внесли дважды. Они идут в таблицу и рейтинг, пока их не убрать.</p>' +
        lishnie.map((m) => strokaMatcha(L, m, kn("ubrat", m.id, "Убрать", "b3"))).join("") + "</div>";
    }
    const etapy = etapyTurnira(t);
    if (etapy.length && mozhet(st, "serii", t)) {
      h += `<details class="blk"><summary>Плей-офф: сколько матчей в паре${icon("down")}</summary><div style="padding:0 var(--s4) var(--s3)">${vyborSerii(etapy, t.serii, (e) => etapIgrayut(L, t, e))}<p class="sub" style="margin:0">${POYASNENIE} Этап, где уже есть счёт, не меняется.</p></div></details>`;
    }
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

  // Турнир с жеребьёвкой: все матчи уже в расписании выше, второй список не нужен.
  if (!t.vid) h += '<div class="stage">Матчи турнира</div>';
  if (t.vid) { /* матчи в расписании */ } else if (!ms.length) h += '<div class="empty">Подтверждённых матчей пока нет.</div>';
  else {
    const pravit = mozhet(st, "pravit", t);
    h += '<div class="pan">' + ms.map((m) => strokaMatcha(L, m, pravit ? kn("pravit", m.id, "Изменить") : "")).join("") + "</div>";
  }
  h += `<div class="btns"><a class="btn b2" href="#/turnir/${esc(t.id)}">Таблица турнира</a>`;
  if (mozhet(st, "zakryt", t)) h += kn("zakryt", t.id, "Закрыть турнир", "b3");
  if (mozhet(st, "otkryt", t)) h += kn("otkryt", t.id, "Открыть турнир снова", "b3");
  if (mozhet(st, "udalit", t)) h += kn("udalit", t.id, "Удалить турнир", "b3");
  return h + "</div>";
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
      // Нет связи (0.5.5): окно счёта остаётся, введённое не пропадает, можно нажать ещё раз.
      if (netSvyazi(e)) { const k = root.querySelector('form[data-forma="match"] button[type=submit]'); if (k) k.disabled = false; return; }
    }
    pravka = null;
    vybran = null;
    await ctx.obnovit();
  };
  // Матч уже есть в расписании (0.5.5): второй раз тот же матч не вносим.
  const dvoinoi = (t, m) => !!t.vid && plan(t, [...ctx.L.matchesOf(id), { ...m, id: "novyi" }]).lishnie.some((x) => x.id === "novyi");
  const f = root.querySelector('form[data-forma="match"]');
  if (f) f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const t = ctx.L.tour(id);
    const m = izFormy(f);
    const oshibka = proverkaMatcha(m, t);
    if (oshibka) return toast(oshibka);
    if (!pravka && dvoinoi(t, m)) return toast("Этот матч уже внесён. Чтобы изменить счёт, нажмите на него в расписании.");
    f.querySelector("button[type=submit]").disabled = true;
    // Судья исправляет: исправление ждёт подтверждения админа (решение автора 2026-12-10).
    if (pravka && SOST.rol === "sudya") return zapisat(opsSchet(s(), uid(), t, { ...m, id: pravka.id }, true), "Исправление отправлено админу");
    if (pravka) return zapisat(opsSpisok(ctx.Z.tours[id], pravka.id, m), "Матч исправлен");
    zapisat(opsSchet(s(), uid(), t, m), SOST.rol === "sudya" ? "Отправлено админу" : "Матч записан");
  });
  root.onclick = async (ev) => {
    const b = ev.target.closest("[data-do]");
    if (!b) return;
    if (b.tagName === "A") ev.preventDefault();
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
      case "seriya": {
        const t = L.tour(id), raw = ctx.Z && ctx.Z.tours[id], e = b.dataset.st;
        if (!raw) return toast("Это пробные данные: формат здесь не меняется");
        if (etapIgrayut(L, t, e)) return toast("В этом этапе уже есть счёт.");
        return zapisat(opsSerii(raw, chistyeSerii({ ...t.serii, [e]: +b.dataset.n }, etapyTurnira(t))), "Формат этапа изменён");
      }
      case "pravit": {
        const ms = L.matchesOf(id), m = ms.find((y) => y.id === x);
        // От счёта зависят пары следующего этапа: сначала убрать их счёт.
        if (L.tour(id).vid && m && !mozhnoPravit(m, ms)) return toast("Сначала уберите счёт матчей следующего этапа.");
        pravka = { ...m, tour: id }; ctx.pokazat(); return window.scrollTo(0, 0);
      }
      case "udalit": {
        const t = L.tour(id);
        if (!(await sprosit(`Удалить турнир «${t.name}»? Матчи и счёт пропадут, таблицы и рейтинг пересчитаются.`))) return;
        try {
          await zapis(opsUdalit(id, (L.db.pending || []).filter((p) => p.tour === id).map((p) => p.id)));
          toast("Турнир удалён");
          location.hash = "#/pult";
          await ctx.obnovit();
        } catch (e) { toast(oshibkaTekst(e)); }
        return;
      }
      case "podtverdit":
        if (score && !ctx.L.matchesOf(id).some((y) => y.id === score.id) && dvoinoi(L.tour(id), score)) return toast("Этот матч уже внесён. Уберите запись судьи кнопкой «Нет».");
        return score && zapisat(opsPodtverdit(score, ctx.Z.tours[id]), "Счёт подтверждён");
      case "otklonit": return score && zapisat(opsOtklonit(score), "Счёт убран");
      case "ubrat": if (await sprosit("Убрать матч из турнира?")) zapisat(opsSpisok(ctx.Z.tours[id], x, null), "Матч убран"); return;
      case "zakryt": if (await sprosit("Закрыть турнир? После этого счёт меняет только организатор.")) zapisat(opsZakryt(id), "Турнир закрыт"); return;
      case "otkryt": return zapisat(opsZakryt(id, false), "Турнир открыт");
    }
  };
}
