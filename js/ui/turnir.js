// Экран турнира (1.0.0): один для всех. Зритель смотрит очередь матчей, таблицы и сетку.
// Организатор, админ и судья ведут турнир здесь же: нажатие на матч открывает шторку счёта (js/ui/vvod.js).
// Вкладки: «Итоги» (у законченного), «Матчи», «Группы» или «Таблица», «Плей-офф» или «Сетка».
// Турнир с открытой записью: панель записи. Турнир без жеребьёвки (до 0.4.0): старый вид и старый экран счёта.

import { bar, dateLong, esc, icon, placeClass, slovo, title, av } from "./vid.js?v=4a4fc587";
import { groups, podium, battleResult } from "../calc/turnir.js?v=4a4fc587";
import { STAGES, winner } from "../calc/match.js?v=4a4fc587";
import { etapyTurnira, VIDY } from "../calc/setka.js?v=4a4fc587";
import { hod, itogi } from "../calc/lenta.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { uid } from "../fb.js?v=4a4fc587";
import { mozhet } from "../deystviya.js?v=4a4fc587";
import { dannyeFx, playoff, raspisanie, tablicyGrupp } from "./setka.js?v=4a4fc587";
import { etapFx, imya, kartaMatcha, strokaMatcha } from "./para.js?v=4a4fc587";
import { POYASNENIE, vyborSerii } from "./serii.js?v=4a4fc587";
import { zapisTurnira } from "./zapis.js?v=4a4fc587";

export { bindTurnir } from "./vvod.js?v=4a4fc587";

export const KIND = { club: "Турнир клуба", league: "Турнир лиги", cl: "Лига чемпионов", battle: "Битва чемпионов" };
const st = () => ({ rol: SOST.rol, klub: SOST.klub });
const kn = (d, id, text, cls = "b2") => `<button class="btn ${cls}" type="button" data-do="${d}" data-id="${esc(id)}">${text}</button>`;
const SKOLKO_V_OCHEREDI = 4;

// Состояние турнира одной строкой: для шапки и списков.
export function sostoyanie(L, t) {
  if (t.zayavka) return ["zapis", "Запись открыта"];
  if (t.closed) return ["zakryt", "Закрыт"];
  if (L.finished(t.id)) return ["sygran", "Сыгран"];
  return ["idet", "Идёт"];
}

function shapka(L, t, h) {
  const c = L.club(t.club);
  const [kod, text] = sostoyanie(L, t);
  const vid = t.vid && VIDY[t.vid] ? VIDY[t.vid][0].toLowerCase() : "";
  let s = bar("#/turniry") + `<div class="${kod === "idet" ? "live dot" : "lbl"}" style="margin-bottom:var(--s1)">${text} · ${esc(KIND[t.kind])}</div>` +
    title(t.name, [c ? c.name : "", dateLong(t.date) + (t.time && t.zayavka ? ", " + t.time : ""), vid, t.sostav ? `${t.sostav.length} ${slovo(t.sostav.length, "игрок", "игрока", "игроков")}` : ""].filter(Boolean).join(" · "));
  if (h && h.vsego && kod !== "zapis") {
    s += `<div class="hod" role="img" aria-label="Сыграно ${h.sygrano} из ${h.vsego}"><span class="hod-l"><u style="width:${Math.round((h.sygrano / h.vsego) * 100)}%"></u></span><b class="num">${h.sygrano} из ${h.vsego}</b></div>`;
  }
  return s;
}

const vkladki = (t, konec) => [...(konec ? [["itogi", "Итоги"]] : []), ["matchi", "Матчи"],
  ...(t.vid === "gp" ? [["gruppy", "Группы"], ["setka", "Плей-офф"]] : t.vid === "krug" ? [["gruppy", "Таблица"]] : t.vid === "olimp" ? [["setka", "Сетка"]] : [])];

export function turnir(L, id, tab) {
  const t = L.tour(id);
  if (!t) return bar("#/turniry") + title("Турнир не найден", "Возможно, его удалили.") + '<a class="btn b1" href="#/turniry">Все турниры</a>';
  const ms = L.matchesOf(id);
  const s = st();
  // Запись открыта (0.5.3): число записанных и отсчёт; админ ведёт список и проводит жеребьёвку.
  if (t.zayavka) return shapka(L, t) + zapisTurnira(L, t) + (mozhet(s, "udalit", t) ? `<div class="btns">${kn("udalit", t.id, "Удалить турнир", "bd")}</div>` : "");
  if (!t.vid) return staryi(L, t, ms, s);
  const h = hod(t, ms);
  const konec = L.finished(id);
  const vk = vkladki(t, konec);
  const tek = vk.some(([k]) => k === tab) ? tab : vk[0][0];
  let out = shapka(L, t, h);
  if (t.vid === "bitva") out += schetSerii(L, t, ms);
  if (vk.length > 1) out += `<div class="seg lip">${vk.map(([k, n]) => `<a class="${k === tek ? "on" : ""}" href="#/turnir/${esc(id)}/${k}" data-tab>${n}</a>`).join("")}</div>`;
  const zhdut = (L.db.pending || []).filter((x) => x.tour === id);
  const para = (x, fx) => x.stage === fx.stage && ((x.a === fx.a && x.b === fx.b) || (x.a === fx.b && x.b === fx.a));
  const o = { vnesti: mozhet(s, "schet", t), pravit: mozhet(s, "pravit", t), gp: t.vid === "gp", zhdet: (fx) => zhdut.some((x) => para(x, fx)) };
  // Все матчи сыграны: подсказка закрыть турнир. На любой вкладке: после последнего счёта открываются «Итоги».
  if (h.gotov && !t.closed && !zhdut.length && mozhet(s, "zakryt", t)) {
    out += `<div class="pan goldp" style="display:block"><div class="lbl">Все матчи сыграны</div>
      <p style="margin:var(--s2) 0 var(--s3)">Проверьте счёт и закройте турнир. После этого счёт меняет только организатор.</p>${kn("zakryt", t.id, "Закрыть турнир", "b1")}</div>`;
  }
  if (tek === "itogi") out += itogiTurnira(L, t, ms);
  if (tek === "matchi") out += matchi(L, t, ms, h, o, zhdut, s);
  if (tek === "gruppy") out += tablicyGrupp(L, t, h.p, ms) + raspisanie(L, h.p, o);
  if (tek === "setka") out += playoff(L, t, h.p, o) || '<div class="empty">Сетка появится после групп.</div>';
  return out;
}

// Вкладка «Матчи»: что играть сейчас (очередь), что ждёт админа, что сыграно. У ведущего внизу управление.
function matchi(L, t, ms, h, o, zhdut, s) {
  let out = "";
  if (zhdut.length) {
    out += '<div class="stage">Ждут подтверждения</div><div class="pan">' + zhdut.map((x) => {
      let k = "";
      if (mozhet(s, "podtverdit", t)) k = kn("podtverdit", x.id, "Да", "b1") + kn("otklonit", x.id, "Нет");
      else if (x.ot === uid()) k = kn("otklonit", x.id, "Убрать");
      return `<div class="ryad"><div><div class="lbl" style="margin:0">${esc(etapFx(x))} · счёт судьи</div><span>${imya(L, x.a)} <b class="num">${x.ga}:${x.gb}</b> ${imya(L, x.b)}</span></div><div class="kn">${k}</div></div>`;
    }).join("") + "</div>";
  }
  const och = h.ochered.filter((fx) => !o.zhdet(fx));
  if (och.length) {
    const karta = (fx, i) => {
      const nomer = fx.N > 1 ? `матч ${(fx.ms || []).length + 1} серии до ${fx.N} побед` : fx.n ? "матч №" + fx.n : "";
      return kartaMatcha(L, fx, { nad: [etapFx(fx), nomer].filter(Boolean).join(" · "), sprava: i === 0 ? "Сейчас" : "", krupno: i === 0, sered: o.vnesti ? "Счёт" : ":", attr: o.vnesti ? `data-do="vnesti" data-fx="${dannyeFx(fx)}"` : "" });
    };
    out += '<div class="stage">Очередь матчей</div>' +(o.vnesti ? '<p class="sub" style="margin-bottom:var(--s2)">Нажмите на матч, чтобы внести счёт.</p>' : "");
    out += och.slice(0, SKOLKO_V_OCHEREDI).map(karta).join("");
    if (och.length > SKOLKO_V_OCHEREDI) {
      out += `<details class="blk"><summary>Ещё в очереди: ${och.length - SKOLKO_V_OCHEREDI}${icon("down")}</summary><div class="rasp">${och.slice(SKOLKO_V_OCHEREDI).map((fx, i) => karta(fx, i + SKOLKO_V_OCHEREDI)).join("")}</div></details>`;
    }
  } else if (!h.gotov && !zhdut.length) out += '<div class="empty">Ждём итог этапа: следующие пары появятся после него.</div>';
  if (ms.length) {
    out += `<div class="stage">Сыграно: ${ms.length}</div><div class="pan setka">` + [...ms].reverse().map((m) =>
      strokaMatcha(L, m, { nad: etapFx(m), attr: o.pravit && m.id ? `data-do="pravit" data-id="${esc(m.id)}"` : "" })).join("") + "</div>";
  } else if (!och.length) out += '<div class="empty">Матчей пока нет.</div>';
  // Матч внесли дважды (0.5.5): лишний виден тому, кто может его убрать.
  if (h.p.lishnie.length && mozhet(s, "ubrat", t)) {
    out += '<div class="stage">Лишние матчи</div><div class="pan" style="display:block"><p class="sub" style="margin:0 0 var(--s2)">Этим матчам нет места в расписании: похоже, счёт внесли дважды. Они идут в таблицу и рейтинг, пока их не убрать.</p>' +
      h.p.lishnie.map((m) => `<div class="ryad"><span>${imya(L, m.a)} <b class="num">${m.ga}:${m.gb}</b> ${imya(L, m.b)}</span><div class="kn">${kn("ubrat", m.id, "Убрать", "b3")}</div></div>`).join("") + "</div>";
  }
  return out + upravlenie(L, t, ms, zhdut, s);
}

// Управление турниром: только у того, кто его ведёт. Свёрнуто, чтобы не нажать случайно.
function upravlenie(L, t, ms, zhdut, s) {
  let k = "";
  const etapy = etapyTurnira(t);
  const igrayut = (e) => ms.some((m) => m.stage === e) || zhdut.some((x) => x.stage === e);
  if (etapy.length && mozhet(s, "serii", t)) k += `<div class="lbl">Плей-офф: сколько матчей в паре</div>${vyborSerii(etapy, t.serii, igrayut)}<p class="sub">${POYASNENIE} Этап, где уже есть счёт, не меняется.</p>`;
  let b = "";
  if (mozhet(s, "zhrebiy", { ...t, m: ms }) && !zhdut.length) b += kn("zhrebiy", t.id, "Жеребьёвка заново");
  if (mozhet(s, "zakryt", t)) b += kn("zakryt", t.id, "Закрыть турнир");
  if (mozhet(s, "otkryt", t)) b += kn("otkryt", t.id, "Открыть турнир снова");
  if (mozhet(s, "udalit", t)) b += kn("udalit", t.id, "Удалить турнир", "bd");
  if (!k && !b) return mozhet(s, "pult") && t.closed ? '<p class="sub" style="margin-top:var(--s4)">Турнир закрыт: счёт меняет только организатор.</p>' : "";
  return `<details class="blk" style="margin-top:var(--s4)"><summary>Управление турниром${icon("down")}</summary><div style="padding:0 var(--s4) var(--s4)">${k}<div class="btns">${b}</div></div></details>`;
}

// Вкладка «Итоги»: пьедестал и цифры турнира.
function itogiTurnira(L, t, ms) {
  const it = itogi(t, ms);
  const mesto = (k) => (it.mesta[k] ? `<a class="pd pd${k}" href="#/igrok/${esc(it.mesta[k])}">${av((L.player(it.mesta[k]) || {}).name, k === 1 ? "gd lg" : "")}<b>${imya(L, it.mesta[k])}</b><span class="${placeClass(k)}">${k}-е место</span></a>` : "");
  let out = `<div class="pedestal">${mesto(2)}${mesto(1)}${mesto(3)}</div>`;
  const f = [["Матчей", it.matchey], ["Голов", it.golov]];
  out += `<div class="pan cifry">${f.map(([n, v]) => `<div><b class="num">${v}</b><span>${n}</span></div>`).join("")}${it.bomb ? `<a href="#/igrok/${esc(it.bomb.id)}"><b class="num">${it.bomb.n}</b><span>Больше всех забил: ${imya(L, it.bomb.id)}</span></a>` : ""}</div>`;
  const fakt = (zag, m) => (m ? `<div class="lbl" style="margin-top:var(--s3)">${zag}</div><div class="pan setka">${strokaMatcha(L, m, { nad: etapFx(m) })}</div>` : "");
  return out + fakt("Самая крупная победа", it.krup) + fakt("Самый результативный матч", it.rezult && it.rezult !== it.krup ? it.rezult : null);
}

// Битва чемпионов: счёт серии по победам.
function schetSerii(L, t, ms) {
  const res = battleResult(ms);
  const w = (id) => res.wins.get(id) || 0;
  const [home, guest] = [t.home || (t.sostav || [])[0], t.guest || (t.sostav || [])[1]];
  const klub = (id) => { const p = L.player(id); const c = p && L.club(t.guestClub && id === guest ? t.guestClub : p.club); return c ? "чемпион зала " + c.name : ""; };
  return `<div class="pan"><div class="match"><div class="pl"><b>${imya(L, guest)}</b><span>${esc(klub(guest))}</span></div>
    <div class="score num">${w(guest)}:${w(home)}</div><div class="pl"><b>${imya(L, home)}</b><span>${esc(klub(home))}</span></div></div></div>` +
    (res.winner ? `<a class="pan goldp" href="#/igrok/${esc(res.winner)}">${icon("castle", 44)}<div><div class="lbl">Победитель Битвы</div><b>${imya(L, res.winner)}</b></div></a>` : "");
}

// Турнир без жеребьёвки (до 0.4.0): матчи по этапам и таблицы групп. Счёт ведёт старый экран.
function staryi(L, t, ms, s) {
  let h = shapka(L, t);
  if (mozhet(s, "schet", t) || mozhet(s, "otkryt", t)) h += `<a class="btn b1" href="#/schet/${esc(t.id)}" style="margin-bottom:var(--s4)">${t.kind === "battle" ? "Счёт серии" : "Счёт турнира"}</a>`;
  if (t.kind === "battle") return h + schetSerii(L, t, ms) + `<div class="stage">Матчи серии</div><div class="pan setka">${ms.map((m) => strokaMatcha(L, m)).join("")}</div>
    <p class="sub">Ничьих нет: дополнительное время и пенальти. Матчи серии идут в рейтинг Эло, в таблицу клуба не идут.</p>`;
  if (!ms.length) return h + '<div class="empty">Матчей пока нет.</div>';
  const pod = podium(ms, t);
  if (pod[1]) h += `<div class="pedestal">${[2, 1, 3].map((k) => (pod[k] ? `<a class="pd pd${k}" href="#/igrok/${esc(pod[k])}">${av((L.player(pod[k]) || {}).name, k === 1 ? "gd lg" : "")}<b>${imya(L, pod[k])}</b><span class="${placeClass(k)}">${k}-е место</span></a>` : "")).join("")}</div>`;
  for (const e of ["f", "3rd", "sf", "qf"]) {
    const list = ms.filter((m) => m.stage === e);
    if (list.length) h += `<div class="stage">${STAGES[e]}</div><div class="pan setka">${list.map((m) => strokaMatcha(L, m)).join("")}</div>`;
  }
  const gr = groups(ms);
  for (const g of Object.keys(gr)) {
    h += `<div class="stage">Группа ${g}</div><div class="list gtbl"><div class="r h"><span>#</span><span>Игрок</span><span class="t">Разн.</span><span class="t">Очки</span></div>` +
      gr[g].map((r, i) => `<a class="r ${r.id === L.me ? "me" : ""}" href="#/igrok/${r.id}"><span class="p">${i + 1}</span><span class="nm">${imya(L, r.id)}</span>
        <span class="t">${r.gf - r.ga > 0 ? "+" : ""}${r.gf - r.ga}</span><span class="o">${r.pts}</span></a>`).join("") + "</div>";
    h += `<details class="blk" style="margin-top:var(--s2)"><summary>Матчи группы ${g}${icon("down")}</summary><div class="rasp">` +
      ms.filter((m) => m.stage === "group" && m.g === g).map((m) => strokaMatcha(L, m)).join("") + "</div></details>";
  }
  return h;
}

// Победитель для списков турниров: [значок, id] или null.
export function pobeditel(L, t) {
  const ms = L.matchesOf(t.id);
  if (t.kind === "battle") { const w = battleResult(ms).winner; return w ? ["castle", w] : null; }
  if (!L.finished(t.id)) return null;
  const w = podium(ms, t)[1] || (ms.length ? winner(ms[ms.length - 1]) : null);
  return w ? ["cup", w] : null;
}
