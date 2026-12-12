// Главная (1.0.0): живой экран клуба, выбранного в шапке.
// Порядок: мой блок (или подсказка «Выберите себя»), идёт сейчас, ближайший турнир с отсчётом,
// чемпион зала, верх таблицы зала, герои недели, лента событий. Пустые части не показываются.
// Человек с ролью видит те же блоки с рабочими кнопками: «Вести турнир», «Записать игроков», «Новый турнир».

import { av, bar, dateShort, esc, icon, slovo } from "./vid.js?v=4a4fc587";
import { dneyNazad, geroi, hod, lenta, moiDela } from "../calc/lenta.js?v=4a4fc587";
import { eloChangeSince } from "../calc/elo.js?v=4a4fc587";
import { segodnyaMestnoe } from "../calc/sezony.js?v=4a4fc587";
import { SOST } from "../sostoyanie.js?v=4a4fc587";
import { mozhet } from "../deystviya.js?v=4a4fc587";
import { podskazkaSkryta } from "../moi.js?v=4a4fc587";
import { otschet } from "./otschet.js?v=4a4fc587";
import { etapFx, imya, kartaMatcha } from "./para.js?v=4a4fc587";
import { HEAD, row } from "./reiting.js?v=4a4fc587";

const st = () => ({ rol: SOST.rol, klub: SOST.klub });
const sezonImya = (L, id) => (L.db.seasons.find((s) => s.id === id) || { name: "" }).name.toLowerCase();
const delta = (d) => (d ? `<span class="${d < 0 ? "minus" : "plus"} num">${d > 0 ? "+" : ""}${d}</span>` : "");

export function glavnaya(L, kv) {
  const c = L.club(kv);
  let h = bar();
  if (c.off) h += '<p class="sub">Клуб выключен: его видите только вы.</p>';
  h += moiBlok(L, kv) + idut(L, kv) + blizhayshiy(L, kv);
  const ch = L.champion(kv);
  if (ch && L.player(ch.id)) {
    h += `<a class="pan goldp" href="#/igrok/${esc(ch.id)}">${icon("cup", 44)}<div><div class="lbl">Чемпион зала</div><b>${imya(L, ch.id)}</b>
      <div style="font-size:13px">1-е место в таблице, ${esc(sezonImya(L, ch.season))}, ${ch.pts} ${slovo(ch.pts, "очко", "очка", "очков")}</div></div></a>`;
  }
  const verh = tablicaZala(L, kv), ger = geroiNedeli(L, kv), len = lentaKluba(L, kv);
  h += verh + ger + len;
  if (!verh && !len) {
    const mozhno = mozhet(st(), "turnir") && (SOST.rol === "org" || SOST.klub === kv);
    h += `<div class="pan"><div class="lbl">${esc(c.name)}</div><p>В клубе ещё не было турниров. Первый турнир, таблица и лента появятся здесь.</p>
      ${mozhno ? `<div class="btns"><a class="btn b1" href="#/novyi/new">${icon("plus", 20)}Новый турнир</a></div>` : ""}</div>`;
  }
  return h;
}

// Мой блок: кто я, мой рейтинг и место, мой следующий матч. Без выбранного игрока: подсказка.
function moiBlok(L, kv) {
  const p = L.me && L.player(L.me);
  if (!p) {
    if (podskazkaSkryta() || SOST.rol !== "gost") return "";
    return `<div class="pan kto"><div class="kto-t">${icon("ya", 28)}<div><b>Вы игрок лиги?</b><p>Выберите себя в списке. Главная покажет ваш матч, место и рейтинг.</p></div></div>
      <div class="btns dva"><button class="btn b1" type="button" data-open="ya">Выбрать себя</button><button class="btn b3" type="button" data-podskazka>Я зритель</button></div></div>`;
  }
  const s = L.stats(p.id), e = L.elo.get(p.id);
  const sez = L.seasonsOf(p.club)[0];
  const stroka = sez ? L.clubTable(p.club, sez.id).find((r) => r.id === p.id) : null;
  const klub = L.club(p.club);
  const gde = [klub ? klub.name : "", stroka ? `${stroka.place}-е место в зале` : s.main.rank ? `${s.main.rank}-е место в лиге` : "ещё нет матчей"].filter(Boolean).join(" · ");
  let h = `<a class="pan moi" href="#/ya">${av(p.name, "lg me")}<span class="moi-t"><b>${esc(p.name)}</b><small>${esc(gde)}</small></span>
    <span class="moi-e"><small>Эло</small><b class="num">${e ? e.elo : "-"}</b>${delta(eloChangeSince(e, dneyNazad(7, segodnyaMestnoe())))}</span></a>`;
  for (const d of moiDela(L.db, p.id)) {
    if (d.fx) {
      h += kartaMatcha(L, d.fx, { nad: `Ваш матч · ${d.t.name}`, sprava: d.pered ? `перед вами: ${d.pered}` : "ваш выход", krupno: true, href: `#/turnir/${esc(d.t.id)}` });
    } else {
      h += `<a class="pan ryad" href="#/turnir/${esc(d.t.id)}"><div><div class="lbl" style="margin:0">Ваш турнир${d.gruppa ? ` · группа ${esc(d.gruppa)}, ${d.mesto}-е место` : ""}</div><b class="ttl">${esc(d.t.name)}</b></div>${icon("next")}</a>`;
    }
  }
  return h;
}

// Идут сейчас: турниры в этом зале, где ещё играют. Ход турнира и ближайшая пара.
function idut(L, kv) {
  const s = st();
  const list = L.db.tours.filter((t) => t.club === kv && t.vid && !t.zayavka && !t.closed && !L.finished(t.id)).sort((a, b) => (a.date < b.date ? 1 : -1));
  return list.map((t) => {
    const x = hod(t, L.matchesOf(t.id));
    const sled = x.ochered[0];
    const vedet = mozhet(s, "schet", t);
    const zhdut = (L.db.pending || []).filter((p) => p.tour === t.id).length;
    return `<a class="pan idet" href="#/turnir/${esc(t.id)}"><div class="live dot">Идёт сейчас · ${dateShort(t.date)}</div><b class="ttl">${esc(t.name)}</b>
      <div class="hod"><span class="hod-l"><u style="width:${x.vsego ? Math.round((x.sygrano / x.vsego) * 100) : 0}%"></u></span><b class="num">${x.sygrano} из ${x.vsego}</b></div>
      ${sled ? `<div class="idet-s"><small>${esc(etapFx(sled))}, на очереди</small><span>${imya(L, sled.a)} <i>:</i> ${imya(L, sled.b)}</span></div>` : ""}
      ${zhdut && mozhet(s, "podtverdit", t) ? `<div class="idet-s"><small>Счёт судьи ждёт вашего «да»: ${zhdut}</small></div>` : ""}
      ${vedet ? '<span class="btn b1">Вести турнир</span>' : `<span class="dalee">Смотреть турнир${icon("next", 18)}</span>`}</a>`;
  }).join("");
}

// Ближайший турнир (0.9.0, как в Jumma TT): дата, время, обратный отсчёт и число записанных.
function blizhayshiy(L, kv) {
  const nt = L.nextTour(kv);
  const s = st();
  if (!nt) {
    // Ничего не идёт и не назначено: ведущему клуба сразу кнопка нового турнира.
    const pusto = !L.db.tours.some((t) => t.club === kv && t.vid && !t.closed && !L.finished(t.id));
    const mozhno = mozhet(s, "turnir") && (SOST.rol === "org" || SOST.klub === kv);
    return pusto && mozhno && L.db.tours.some((t) => t.club === kv) ? `<a class="btn b2" href="#/novyi/new" style="margin-bottom:var(--s3)">${icon("plus", 20)}Новый турнир</a>` : "";
  }
  const vedet = mozhet(s, "zapis", nt);
  return `<a class="pan" href="#/turnir/${esc(nt.id)}"><div class="lbl">${nt.zayavka ? "Ближайший турнир · запись открыта" : "Ближайший турнир"}</div><b class="ttl">${esc(nt.name)}</b>
    <div class="sub num" style="margin:var(--s1) 0 0">${dateShort(nt.date)}${nt.time ? ", " + esc(nt.time) : ""} · записано ${nt.signed || 0}</div>
    ${otschet(nt)}${vedet ? '<span class="btn b1">Записать игроков</span>' : `<span class="dalee">Смотреть турнир${icon("next", 18)}</span>`}</a>`;
}

// Верх таблицы зала: пять первых и моя строка, если я ниже.
function tablicaZala(L, kv) {
  const sez = L.seasonsOf(kv)[0];
  if (!sez) return "";
  const tbl = L.clubTable(kv, sez.id);
  if (!tbl.length) return "";
  const verh = tbl.slice(0, 5);
  const ya = tbl.find((r) => r.id === L.me);
  const stroki = verh.map((r) => row(L, { ...r, club: kv })).join("") + (ya && !verh.includes(ya) ? row(L, { ...ya, club: kv }) : "");
  return `<div class="stage">Таблица зала<small>${esc(sez.name.toLowerCase())}</small></div><div class="pan uz"><div class="list">${HEAD}${stroki}</div>
    <a class="btn b3" href="#/reiting/klub/${esc(kv)}/${esc(sez.id)}">Вся таблица: ${tbl.length} ${slovo(tbl.length, "игрок", "игрока", "игроков")}</a></div>`;
}

// Герои недели: кто больше всех прибавил в рейтинге за 7 дней (как в Jumma TT).
function geroiNedeli(L, kv) {
  const g = geroi(L.clubPlayers(kv).map((p) => p.id), L.elo, dneyNazad(7, segodnyaMestnoe()));
  if (!g.length) return "";
  return '<div class="stage">Герои недели<small>рост рейтинга за 7 дней</small></div><div class="pan uz">' + g.map((x, i) =>
    `<a class="lenta" href="#/igrok/${esc(x.id)}">${av((L.player(x.id) || {}).name, i ? "" : "gd")}<span class="lenta-t"><b>${imya(L, x.id)}</b></span><span class="plus num rost">+${x.d}</span></a>`).join("") + "</div>";
}

const VID = {
  titul: ["cup", "g", (L, e) => `<b>${imya(L, e.kto)}</b> выиграл турнир «${esc(e.imya)}»`],
  bitva: ["castle", "g", (L, e) => `<b>${imya(L, e.kto)}</b> победил в Битве чемпионов`],
  razgrom: ["bolt", "", (L, e) => `Разгром: <b>${imya(L, e.kto)}</b> ${e.ga}:${e.gb} ${imya(L, e.protiv)}`],
  sensaciya: ["rost", "", (L, e) => `Сенсация: <b>${imya(L, e.kto)}</b> обыграл ${imya(L, e.protiv)} ${e.ga === e.gb ? "по пенальти" : e.ga + ":" + e.gb}`],
  seriya: ["medal", "", (L, e) => `<b>${imya(L, e.kto)}</b>: ${e.skolko} побед подряд`],
};

// Лента клуба: последние события зала, всё считается из матчей.
function lentaKluba(L, kv) {
  const ev = lenta(L.db, { club: kv, limit: 8 }).filter((e) => L.player(e.kto));
  if (!ev.length) return "";
  return '<div class="stage">Лента зала</div><div class="pan uz">' + ev.map((e) => {
    const [ic, cls, text] = VID[e.vid];
    return `<a class="lenta" href="#/turnir/${esc(e.t)}"><span class="lenta-i ${cls}">${icon(ic, 20)}</span><span class="lenta-t">${text(L, e)}<small>${dateShort(e.date)}</small></span></a>`;
  }).join("") + "</div>";
}
