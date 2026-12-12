// Ввод счёта и действия ведущего на экране турнира (1.0.0).
// Счёт вносится в шторке крупными кнопками «плюс» и «минус»: клавиатура не нужна, организатор работает одним пальцем.
// Судья вносит, счёт ждёт подтверждения админа. Админ и организатор вносят сразу в турнир.
// Права: js/deystviya.js (экран) и firestore.rules (база). Записи для базы те же, что были на экране счёта до 1.0.0.

import { av, esc, icon, toast } from "./vid.js?v=4a4fc587";
import { netSvyazi, oshibkaTekst, sprosit } from "./forma.js?v=4a4fc587";
import { otkryt, telo, zakryt } from "./sheet.js?v=4a4fc587";
import { etapFx, imya } from "./para.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { uid, zapis } from "../fb.js?v=4a4fc587";
import { opsOtklonit, opsPodtverdit, opsSchet, opsSerii, opsSpisok, opsUdalit, opsZakryt, opsZhrebiy, proverkaMatcha } from "../deystviya.js?v=4a4fc587";
import { chistyeSerii, etapyTurnira, mozhnoPravit, plan, zhrebiy } from "../calc/setka.js?v=4a4fc587";

const MAX = 99;
const s = () => ({ rol: SOST.rol, klub: SOST.klub });
let S = null; // открытая шторка счёта: { id, fx: { stage, g, a, b }, pravka: матч или null, ga, gb, pw, teh }

function teloScheta(L) {
  const { fx } = S;
  const sudya = SOST.rol === "sudya";
  const nichya = fx.stage !== "group" && S.ga === S.gb && !S.teh;
  const storona = (k, id) => {
    const p = L.player(id) || { name: "?" };
    const g = S.teh ? (S.teh === k ? 0 : 3) : S[k === "a" ? "ga" : "gb"];
    return `<div class="vv-s">${av(p.name, "lg" + (id === L.me ? " me" : ""))}<b class="vv-i">${esc(p.name)}</b>
      <b class="vv-n num" aria-live="polite">${g}</b>
      <div class="vv-kn"><button type="button" data-vv="${k}-" aria-label="Минус гол: ${esc(p.name)}" ${S.teh || !g ? "disabled" : ""}>${icon("minus", 28)}</button><button type="button" class="pl" data-vv="${k}+" aria-label="Плюс гол: ${esc(p.name)}" ${S.teh || g >= MAX ? "disabled" : ""}>${icon("plus", 28)}</button></div></div>`;
  };
  const kto = (k, id, chto, text) => `<button type="button" class="${S[chto] === (chto === "pw" ? id : k) ? "on" : ""}" data-vv="${chto}-${k}">${text}</button>`;
  const schet = S.teh ? (S.teh === "a" ? "0:3" : "3:0") : `${S.ga}:${S.gb}`;
  let h = `<div class="vv">${storona("a", fx.a)}<div class="vv-dv">:</div>${storona("b", fx.b)}</div>`;
  if (nichya) h += `<div class="lbl" style="margin-top:var(--s3)">Ничья: кто победил по пенальти</div><div class="seg">${kto("a", fx.a, "pw", imya(L, fx.a))}${kto("b", fx.b, "pw", imya(L, fx.b))}</div>`;
  h += `<div class="btns"><button class="btn b1" type="button" data-vv="ok">${S.pravka ? "Сохранить" : sudya ? "Отправить админу" : "Записать"} ${schet}${S.teh ? ", неявка" : ""}</button></div>`;
  h += `<details class="vv-teh" ${S.teh ? "open" : ""}><summary>Игрок не пришёл</summary><div class="seg">${kto("a", fx.a, "teh", "Не пришёл: " + imya(L, fx.a))}${kto("b", fx.b, "teh", "Не пришёл: " + imya(L, fx.b))}</div>
    <p class="sub" style="margin:var(--s2) 0 0">Техническое 0:3. В таблицу турнира идёт, в рейтинг и статистику нет.</p></details>`;
  if (S.pravka && !sudya) h += '<div class="btns"><button class="btn bd" type="button" data-vv="ubrat">Убрать матч из турнира</button></div>';
  if (sudya) h += '<p class="sub" style="margin:var(--s3) 0 0">Счёт появится в таблицах, когда его подтвердит админ клуба.</p>';
  return h;
}

function matchIzShtorki() {
  const { fx } = S;
  const m = { stage: fx.stage, g: fx.g || undefined, a: fx.a, b: fx.b, ga: S.ga, gb: S.gb };
  // Неявка: техническое 0:3 в пользу пришедшего (решение автора 2026-12-10).
  if (S.teh) { m.teh = true; m.ga = S.teh === "a" ? 0 : 3; m.gb = S.teh === "a" ? 3 : 0; } else if (m.stage !== "group" && m.ga === m.gb) m.pw = S.pw || undefined;
  return m;
}

// ctx: { L, Z, obnovit, pokazat } от app.js. Z: запас базы, в нём турнир с полным списком матчей и временем записи.
export function bindTurnir(root, ctx, id) {
  const zapisat = async (ops, gotovo, knopka) => {
    try {
      await zapis(ops);
      toast(gotovo);
    } catch (e) {
      toast(oshibkaTekst(e));
      // Нет связи (0.5.5): шторка счёта остаётся, введённое не пропадает, можно нажать ещё раз.
      if (netSvyazi(e)) { if (knopka) knopka.disabled = false; return false; }
    }
    S = null;
    await zakryt(false, true);
    await ctx.obnovit();
    return true;
  };
  // Матч уже есть в расписании (0.5.5): второй раз тот же матч не вносим.
  const dvoinoi = (t, m) => !!t.vid && plan(t, [...ctx.L.matchesOf(id), { ...m, id: "novyi" }]).lishnie.some((x) => x.id === "novyi");

  function shtorka(fx, pravka) {
    const L = ctx.L;
    S = { id, fx, pravka, ga: pravka ? pravka.ga : 0, gb: pravka ? pravka.gb : 0, pw: pravka ? pravka.pw || null : null, teh: pravka && pravka.teh ? (pravka.ga === 0 ? "a" : "b") : null };
    const zag = `${etapFx(fx)}${pravka ? ": правка счёта" : ""}`;
    otkryt(zag, teloScheta(L), (ev) => klikScheta(ev), () => { S = null; });
  }

  async function klikScheta(ev) {
    const b = ev.target.closest("[data-vv]");
    if (!b || !S || b.disabled) return;
    const L = ctx.L, t = L.tour(id), v = b.dataset.vv;
    const [chto, k] = v.split("-");
    if (v === "a+" || v === "a-") S.ga = Math.min(MAX, Math.max(0, S.ga + (v === "a+" ? 1 : -1)));
    else if (v === "b+" || v === "b-") S.gb = Math.min(MAX, Math.max(0, S.gb + (v === "b+" ? 1 : -1)));
    else if (chto === "pw") S.pw = S.fx[k];
    else if (chto === "teh") S.teh = S.teh === k ? null : k;
    else if (v === "ubrat") {
      if (await sprosit("Убрать матч из турнира?")) await zapisat(opsSpisok(ctx.Z.tours[id], S.pravka.id, null), "Матч убран", b);
      return;
    } else if (v === "ok") {
      const m = matchIzShtorki();
      const oshibka = proverkaMatcha(m, t);
      if (oshibka) return toast(oshibka);
      if (!S.pravka && dvoinoi(t, m)) return toast("Этот матч уже внесён. Чтобы изменить счёт, нажмите на него в списке сыгранных.");
      b.disabled = true;
      // Судья исправляет: исправление ждёт подтверждения админа (решение автора 2026-12-10).
      if (S.pravka && SOST.rol === "sudya") return zapisat(opsSchet(s(), uid(), t, { ...m, id: S.pravka.id }, true), "Исправление отправлено админу", b);
      if (S.pravka) return zapisat(opsSpisok(ctx.Z.tours[id], S.pravka.id, m), "Матч исправлен", b);
      return zapisat(opsSchet(s(), uid(), t, m), SOST.rol === "sudya" ? "Отправлено админу" : `Записано: ${m.ga}:${m.gb}`, b);
    }
    // Ничья в плей-офф кончилась: победитель по пенальти больше не нужен.
    if (S.ga !== S.gb) S.pw = null;
    const el = telo();
    if (el) el.innerHTML = teloScheta(L);
  }

  root.onclick = async (ev) => {
    // Вкладки турнира: без новой записи в истории, чтобы «назад» вёл к списку турниров.
    const tab = ev.target.closest("a[data-tab]");
    if (tab) { ev.preventDefault(); history.replaceState(history.state, "", tab.getAttribute("href")); return ctx.pokazat(); }
    const b = ev.target.closest("[data-do]");
    if (!b) return;
    if (b.tagName === "A") ev.preventDefault();
    const L = ctx.L, x = b.dataset.id, t = L.tour(id);
    const score = (L.db.pending || []).find((p) => p.id === x);
    switch (b.dataset.do) {
      case "vnesti": return shtorka(JSON.parse(b.dataset.fx), null);
      case "pravit": {
        const ms = L.matchesOf(id), m = ms.find((y) => y.id === x);
        if (!m) return;
        // От счёта зависят пары следующего этапа: сначала убрать их счёт.
        if (t.vid && !mozhnoPravit(m, ms)) return toast("Сначала уберите счёт матчей следующего этапа.");
        return shtorka({ stage: m.stage, g: m.g || "", a: m.a, b: m.b }, m);
      }
      case "zhrebiy": {
        const raw = ctx.Z.tours[id];
        if (!raw || !(await sprosit("Провести жеребьёвку заново?"))) return;
        const z = zhrebiy(t.vid, t.sostav, { grupp: Object.keys(t.gr || {}).length || 1, krugi: t.krugi }, L.elo);
        return zapisat(opsZhrebiy(id, z, raw._t), "Жеребьёвка проведена заново");
      }
      case "seriya": {
        const raw = ctx.Z.tours[id], e = b.dataset.st;
        const igrayut = L.matchesOf(id).some((m) => m.stage === e) || (L.db.pending || []).some((p) => p.tour === id && p.stage === e);
        if (!raw || igrayut) return toast("В этом этапе уже есть счёт.");
        return zapisat(opsSerii(raw, chistyeSerii({ ...t.serii, [e]: +b.dataset.n }, etapyTurnira(t))), "Формат этапа изменён");
      }
      case "udalit": {
        if (!(await sprosit(`Удалить турнир «${t.name}»? Матчи и счёт пропадут, таблицы и рейтинг пересчитаются.`))) return;
        try {
          await zapis(opsUdalit(id, (L.db.pending || []).filter((p) => p.tour === id).map((p) => p.id)));
          toast("Турнир удалён");
          location.hash = "#/turniry";
          await ctx.obnovit();
        } catch (e) { toast(oshibkaTekst(e)); }
        return;
      }
      case "podtverdit":
        if (score && !L.matchesOf(id).some((y) => y.id === score.id) && dvoinoi(t, score)) return toast("Этот матч уже внесён. Уберите запись судьи кнопкой «Нет».");
        return score && zapisat(opsPodtverdit(score, ctx.Z.tours[id]), "Счёт подтверждён");
      case "otklonit": return score && zapisat(opsOtklonit(score), "Счёт убран");
      case "ubrat": if (await sprosit("Убрать матч из турнира?")) zapisat(opsSpisok(ctx.Z.tours[id], x, null), "Матч убран"); return;
      case "zakryt": if (await sprosit("Закрыть турнир? После этого счёт меняет только организатор.")) zapisat(opsZakryt(id), "Турнир закрыт"); return;
      case "otkryt": return zapisat(opsZakryt(id, false), "Турнир открыт");
    }
  };
}
