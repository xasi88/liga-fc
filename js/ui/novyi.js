// Экран «Новый турнир» (0.4.0): создание по шагам и жеребьёвка.
// 1 название и дата; 2 вид турнира; 3 участники; 4 настройка; 5 жеребьёвка, «Ещё раз» или «Утвердить».
// Турнир пишется в базу одной записью после «Утвердить». Права: админ клуба и организатор.
// Организатор (0.4.2) выбирает на шаге 1 вид: турнир клуба, турнир лиги, Лига чемпионов, Битва чемпионов.
// Лига чемпионов: чемпионы залов отмечены сразу. Битва: ровно два чемпиона, шаги 2 и 4 пропускаются, жеребьёвки нет.

import { bar, dateLong, esc, icon, title, toast } from "./vid.js?v=135799e1";
import { fld, imyaZanyato, izmenilos, oshibkaTekst, vybor } from "./pult.js?v=135799e1";
import { pokazTurnira } from "./setka.js?v=135799e1";
import { SOST } from "../sostoyanie.js?v=135799e1";
import { zapis } from "../fb.js?v=135799e1";
import { BITVA, MAX, MIN, razmery, sovetGrupp, step2, variantyGrupp, VIDY, zhrebiy } from "../calc/setka.js?v=135799e1";
import { mozhet, novyiId, opsIgrok, opsTurnir, opsZhrebiyZapisi } from "../deystviya.js?v=135799e1";
import { bezChempiona } from "./sezon.js?v=135799e1";
import { oknoLCh, segodnyaMestnoe, sezonPoDate, vOkneLCh } from "../calc/sezony.js?v=135799e1";

const segodnya = segodnyaMestnoe;
let W = null; // черновик: { shag, name, date, club, kind, vid, sostav: [], grupp, krugi, z, poisk }

const nachalo = () => ({ shag: 1, name: "", date: segodnya(), club: SOST.klub || "", kind: "club", vid: "", sostav: [], grupp: 0, krugi: 1, z: null, poisk: "" });
export const KINDY = [["club", "Турнир клуба"], ["league", "Турнир лиги"], ["cl", "Лига чемпионов"], ["battle", "Битва чемпионов"]];
const nazvVida = () => (W.vid === "bitva" ? BITVA[0] : W.vid ? VIDY[W.vid][0] : "");
// Чемпионы залов сейчас (первые в таблицах): id игроков без повторов. Для Битвы.
const chempiony = (L) => [...new Set(L.db.clubs.map((c) => L.champion(c.id)).filter((x) => x && x.id).map((x) => x.id))];
// Лига чемпионов (2026-12-10): 1-3 места таблицы каждого клуба за сезон.
const troyki = (L) => [...new Set(L.troyki(W.date).kluby.flatMap((k) => k.ids))];
const kandidaty = (L) => (W.kind === "cl" ? troyki(L) : chempiony(L));
const shagi = (n) => `<div class="shagi">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}<span>Шаг ${n} из 5</span></div>`;
const nazad = '<button class="btn b2" type="button" data-do="nazad">Назад</button>';
const grupp = (n) => (W.grupp && variantyGrupp(n).includes(W.grupp) ? W.grupp : sovetGrupp(n));

function shag1(L) {
  const kluby = SOST.rol === "org" ? L.db.clubs : L.db.clubs.filter((c) => c.id === SOST.klub);
  if (!W.club && kluby[0]) W.club = kluby[0].id;
  const org = SOST.rol === "org";
  const vid = org ? fld("Что проводим", vybor("kind", KINDY, W.kind)) : "";
  const klub = kluby.length > 1 ? fld(org ? "Клуб или зал-хозяин" : "Клуб", vybor("club", kluby.map((c) => [c.id, c.name]), W.club)) : "";
  const net = "";
  return `<form class="forma pan" data-forma="shag1">${net}
    ${vid}${fld("Название", `<input name="name" maxlength="40" required placeholder="Кубок недели" value="${esc(W.name)}">`)}
    ${fld("Дата", `<input name="date" type="date" required value="${esc(W.date)}">`)}${klub}
    ${W.kind === "club" && !W.tourId ? `<label class="galka"><input type="checkbox" name="zayavka" ${W.zayavka ? "checked" : ""}><span>Сначала открыть запись: игроки подают заявки, жеребьёвка потом</span></label>` : ""}
    <button class="btn b1" type="submit">Дальше</button></form>`;
}

function shag2() {
  return Object.entries(VIDY).map(([v, [n, pod]]) => `<button class="pan vidt ${W.vid === v ? "on" : ""}" type="button" data-do="vid" data-v="${v}">
    <b>${esc(n)}</b><span>${esc(pod)}</span></button>`).join("") + `<div class="btns">${nazad}</div>`;
}

const galka = (L, p) => `<label class="galka"><input type="checkbox" name="u" value="${esc(p.id)}" ${W.sostav.includes(p.id) ? "checked" : ""}>
  <span>${esc(p.name)}${p.club !== W.club && L.club(p.club) ? `<small>${esc(L.club(p.club).name)}</small>` : ""}</span>${p.elo ? `<i class="num">${p.elo}</i>` : ""}</label>`;

function naidennye(L) {
  const q = W.poisk.trim().toLowerCase();
  if (q.length < 2) return "";
  const list = L.db.players.filter((p) => p.club !== W.club && p.name.toLowerCase().includes(q)).slice(0, 8)
    .map((p) => ({ ...p, elo: L.elo.has(p.id) ? L.elo.get(p.id).elo : null }));
  return list.length ? list.map((p) => galka(L, p)).join("") : '<p class="sub">Никого не нашли.</p>';
}

function shag3(L) {
  const svoi = L.clubPlayers(W.club).map((p) => ({ ...p, club: W.club }));
  const chemp = W.kind === "cl" || W.kind === "battle";
  const ch = chemp ? kandidaty(L) : [];
  const sovet = W.kind === "battle" ? "Отметьте двух чемпионов: хозяина зала и гостя." : "Отмечены 1-е, 2-е и 3-е места каждого клуба. Можно убрать или добавить.";
  const verh = chemp ? `<div class="lbl">${W.kind === "cl" ? "Тройки клубов, " + esc(L.troyki(W.date).season.name.toLowerCase()) : "Чемпионы залов"}</div><div class="pan uch">${ch.map((id) => L.player(id)).filter(Boolean)
    .map((p) => galka(L, { ...p, elo: L.elo.has(p.id) ? L.elo.get(p.id).elo : null })).join("") || '<p class="sub">Чемпионов пока нет: чемпион зала появляется после законченного турнира клуба.</p>'}</div><p class="sub">${sovet}</p>${bezChempiona(L)}` : "";
  // Выбранные из других клубов: сверху списка, чтобы их было видно.
  const chuzhie = W.sostav.filter((id) => !svoi.some((p) => p.id === id) && !ch.includes(id)).map((id) => L.player(id)).filter(Boolean)
    .map((p) => ({ ...p, elo: L.elo.has(p.id) ? L.elo.get(p.id).elo : null }));
  return verh + `<div class="pan uch">${[...chuzhie, ...svoi.filter((p) => !ch.includes(p.id))].map((p) => galka(L, p)).join("") || '<p class="sub">В клубе пока нет игроков. Добавьте ниже.</p>'}</div>
    <div class="pan">${fld("Игрок из другого клуба", `<input name="poisk" type="search" placeholder="Начните имя" value="${esc(W.poisk)}" autocomplete="off">`)}<div class="naid">${naidennye(L)}</div></div>
    <details class="blk"><summary>Новый игрок${icon("down")}</summary><form class="forma" data-forma="igrok">
      ${fld("Имя и фамилия", '<input name="name" maxlength="40" required placeholder="Ахмед Исаев">')}
      <button class="btn b1" type="submit">Добавить и отметить</button></form></details>
    <div class="niz"><span class="schetchik">Выбрано: <b class="num">${W.sostav.length}</b></span><div class="btns">${nazad}<button class="btn b1" type="button" data-do="dalshe3">Дальше</button></div></div>`;
}

function shag4() {
  const n = W.sostav.length;
  let h = "";
  if (W.vid === "gp") {
    const g = grupp(n);
    h += '<div class="lbl">Сколько групп</div><div class="pan">' + variantyGrupp(n).map((G) => {
      const r = razmery(n, G);
      const po = r[0] === r[G - 1] ? `по ${r[0]}` : `по ${r[G - 1]}-${r[0]}`;
      return `<button class="btn ${G === g ? "b1" : "b2"} var" type="button" data-do="grupp" data-n="${G}">${G === 1 ? "Одна группа" : G + (G > 4 ? " групп" : " группы")} ${po}${G === sovetGrupp(n) ? " (совет)" : ""}</button>`;
    }).join("") + "</div>";
    const vyhod = 2 * g;
    h += `<p class="sub">Из каждой группы выходят двое: ${vyhod} игроков, дальше ${vyhod === 2 ? "сразу финал" : vyhod === 4 ? "1/2 финала" : vyhod === 8 ? "1/4 финала" : "1/8 финала"}. Проигравшие в 1/2 играют за 3-е место.</p>`;
  } else if (W.vid === "krug") {
    h += '<div class="lbl">Сколько кругов</div><div class="pan">' + [1, 2].map((k) =>
      `<button class="btn ${W.krugi === k ? "b1" : "b2"} var" type="button" data-do="krugi" data-n="${k}">${k === 1 ? "Один круг: каждый с каждым раз" : "Два круга: каждый с каждым дважды"}</button>`).join("") + "</div>";
    h += `<p class="sub">${n % 2 ? "Игроков нечётное число: в каждом туре один отдыхает, это видно в расписании. " : ""}Места по таблице: 100, 70, 45, 25 очков, остальным 10.</p>`;
  } else {
    const P = Math.max(2, step2(n)), bez = P - n;
    h += `<div class="pan"><p>${n} игроков, сетка на ${P}.</p>${bez ? `<p>${bez} сильнейших по рейтингу проходят первый круг без игры.</p>` : ""}<p>Проигравшие в 1/2 играют за 3-е место.</p></div>`;
  }
  return h + `<div class="btns">${nazad}<button class="btn b1" type="button" data-do="dalshe4">Дальше</button></div>`;
}

// Битва: первый в составе хозяин (игрок клуба-хозяина), второй гость.
function sostavBitvy(L) {
  const [x, y] = W.sostav;
  return L.player(y) && L.player(y).club === W.club && !(L.player(x) && L.player(x).club === W.club) ? [y, x] : [x, y];
}

function chernovik() {
  return { id: "novyi", name: W.name, club: W.club, kind: W.kind, vid: W.vid, sostav: W.sostav, ...W.z };
}

function shag5(L) {
  if (W.vid === "bitva" && !W.z) { W.sostav = sostavBitvy(L); W.z = {}; }
  if (!W.z) {
    return `<div class="pan"><p>Сильные по рейтингу попадут в разные группы и половины сетки. Остальное решит случай.</p></div>
      <button class="btn b1" type="button" data-do="zhrebiy">${icon("ball")}Провести жеребьёвку</button><div class="btns">${nazad}</div>`;
  }
  if (W.vid === "bitva") {
    const [home, guest] = W.sostav;
    return `<div class="pan"><p>Хозяин: ${esc(L.player(home).name)}</p><p>Гость: ${esc(L.player(guest).name)}</p><p>${esc(BITVA[1])}</p></div>` +
      pokazTurnira(L, chernovik(), []) + `<div class="btns niz">${nazad}<button class="btn b1" type="button" data-do="utverdit">Утвердить</button></div>`;
  }
  return `<div class="sub">Итог жеребьёвки. Не нравится: «Ещё раз». После первого счёта жеребьёвка закрыта.</div>` +
    pokazTurnira(L, chernovik(), [], { otkryto: W.vid === "krug" }) +
    `<div class="btns niz"><button class="btn b2" type="button" data-do="zhrebiy">Ещё раз</button><button class="btn b1" type="button" data-do="utverdit">Утвердить</button></div><div class="btns">${nazad}</div>`;
}

export function novyi(L) {
  const s = { rol: SOST.rol, klub: SOST.klub };
  if (!mozhet(s, "turnir")) return bar("#/pult") + title("Новый турнир") + '<div class="empty">Турнир создаёт админ клуба или организатор.</div>';
  if (!W) W = nachalo();
  const zag = ["", "Название и дата", "Вид турнира", "Участники", "Настройка", W.vid === "bitva" ? "Проверка" : "Жеребьёвка"][W.shag];
  // Стрелка «назад» на шагах 2-5 ведёт на шаг назад, на шаге 1 в пульт.
  const b = bar("#/pult");
  let h = (W.shag > 1 ? b.replace('<a class="back"', '<a class="back" data-do="nazad"') : b) + title("Новый турнир", W.shag > 1 ? `${W.name}${nazvVida() ? ", " + nazvVida().toLowerCase() : ""}` : "") + shagi(W.shag) + `<div class="stage">${zag}</div>`;
  h += [null, shag1, shag2, shag3, shag4, shag5][W.shag](L);
  return h;
}

// ctx: { L, obnovit, pokazat } от app.js.
export function bindNovyi(root, ctx) {
  if (!W) return;
  const L = () => ctx.L;
  const idti = (n) => { W.shag = n; ctx.pokazat(); window.scrollTo(0, 0); };
  const f1 = root.querySelector('form[data-forma="shag1"]');
  if (f1) f1.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(f1));
    W.zayavka = !!d.zayavka;
    W.name = (d.name || "").trim();
    W.date = d.date;
    if (d.club && d.club !== W.club) { W.club = d.club; W.sostav = []; }
    const kind = SOST.rol === "org" && KINDY.some(([k]) => k === d.kind) ? d.kind : "club";
    if (kind !== W.kind) { W.kind = kind; W.sostav = []; W.vid = ""; }
    // Лига чемпионов (0.5.4): только в последние 10 дней сезона.
    if (W.kind === "cl" && !vOkneLCh(W.date)) {
      const o = oknoLCh(sezonPoDate(W.date));
      return toast(`Лига чемпионов проводится в последние 10 дней сезона: с ${dateLong(o.from)} по ${dateLong(o.to)}.`);
    }
    // Лига чемпионов и битва: чемпионы отмечены сразу. Битва: сразу участники, вид «серия».
    if (W.kind === "cl" && !W.sostav.length) W.sostav = troyki(L());
    // Запись открыта (0.5.3): турнир создаётся сразу, без участников и жеребьёвки.
    if (W.kind === "club" && W.zayavka) {
      if (SOST.rezhim === "proba") return toast("Это пробные данные: турнир здесь не создаётся");
      const id = novyiId("t");
      f1.querySelector("button[type=submit]").disabled = true;
      try {
        await zapis(opsTurnir(id, { name: W.name, club: W.club, season: sezonPoDate(W.date).id, date: W.date, kind: "club", zayavka: true }));
        toast("Турнир создан, запись открыта");
        W = null;
        await ctx.obnovit();
        location.hash = "#/schet/" + id;
      } catch (e) {
        toast(oshibkaTekst(e));
        f1.querySelector("button[type=submit]").disabled = false;
      }
      return;
    }
    if (W.kind === "battle") {
      W.vid = "bitva";
      if (!W.sostav.length) { const c = L().champion(W.club); W.sostav = c && c.id ? [c.id] : []; }
      return idti(3);
    }
    idti(2);
  });
  const fi = root.querySelector('form[data-forma="igrok"]');
  if (fi) fi.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const name = (new FormData(fi).get("name") || "").trim();
    if (!name || await imyaZanyato(L(), name, W.club)) return;
    fi.querySelector("button").disabled = true;
    const id = novyiId("p");
    try {
      await zapis(opsIgrok(id, name, W.club));
      W.sostav.push(id);
      toast("Игрок добавлен");
      await ctx.obnovit();
    } catch (e) {
      toast(oshibkaTekst(e));
      fi.querySelector("button").disabled = false;
    }
  });
  const poisk = root.querySelector('input[name="poisk"]');
  if (poisk) poisk.addEventListener("input", () => { W.poisk = poisk.value; root.querySelector(".naid").innerHTML = naidennye(L()); });
  root.onchange = (ev) => {
    const c = ev.target.closest('input[name="u"]');
    if (!c) return;
    W.sostav = W.sostav.filter((id) => id !== c.value);
    if (c.checked) W.sostav.push(c.value);
    root.querySelectorAll(`input[name="u"][value="${CSS.escape(c.value)}"]`).forEach((x) => { x.checked = c.checked; });
    const b = root.querySelector(".schetchik b");
    if (b) b.textContent = W.sostav.length;
  };
  root.onclick = async (ev) => {
    const b = ev.target.closest("[data-do]");
    if (!b) return;
    if (b.tagName === "A") ev.preventDefault();
    const n = W.sostav.length;
    switch (b.dataset.do) {
      case "nazad": {
        W.z = null;
        if (W.tourId && W.shag === 2) { const t = W.tourId; W = null; location.hash = "#/schet/" + t; return; }
        if (W.vid === "bitva" && (W.shag === 3 || W.shag === 5)) return idti(W.shag - 2);
        return W.shag > 1 ? idti(W.shag - 1) : null;
      }
      case "vid": W.vid = b.dataset.v; W.z = null; return idti(3);
      case "dalshe3":
        if (W.vid === "bitva") return n === 2 ? idti(5) : toast("В битве ровно два чемпиона.");
        if (n < MIN[W.vid]) return toast(`Нужно хотя бы ${MIN[W.vid]} участника.`);
        if (n > MAX) return toast(`Не больше ${MAX} участников.`);
        if (W.vid === "gp" && !variantyGrupp(n).length) return toast("Для групп нужно хотя бы 3 участника.");
        return idti(4);
      case "grupp": W.grupp = +b.dataset.n; return ctx.pokazat();
      case "krugi": W.krugi = +b.dataset.n; return ctx.pokazat();
      case "dalshe4": W.z = null; return idti(5);
      case "zhrebiy":
        W.z = zhrebiy(W.vid, W.sostav, { grupp: grupp(n), krugi: W.krugi }, L().elo);
        return ctx.pokazat();
      case "utverdit": {
        b.disabled = true;
        const id = novyiId("t");
        try {
          const bit = W.vid === "bitva" ? { home: W.sostav[0], guest: W.sostav[1], guestClub: (L().player(W.sostav[1]) || {}).club || null } : {};
          const tid = W.tourId || id;
          if (W.tourId) await zapis(opsZhrebiyZapisi(ctx.Z.tours[W.tourId], { vid: W.vid, sostav: W.sostav, ...W.z }));
          else await zapis(opsTurnir(id, { name: W.name, club: W.club, season: sezonPoDate(W.date).id, date: W.date, kind: W.kind, vid: W.vid, sostav: W.sostav, ...W.z, ...bit }));
          toast(W.tourId ? "Жеребьёвка проведена" : "Турнир создан");
          W = null;
          await ctx.obnovit();
          location.hash = "#/schet/" + tid;
        } catch (e) {
          toast(oshibkaTekst(e));
          b.disabled = false;
          if (izmenilos(e)) await ctx.obnovit();
        }
      }
    }
  };
}

// Снимки экранов (только пробные данные, адрес novyi/<шаг>): черновик Jumma, 8 игроков, группы.
export function probaNovyi(L, shag) {
  W = { ...nachalo(), shag: Math.min(5, Math.max(1, shag)), name: "Кубок недели", club: "jumma", vid: "gp" };
  W.sostav = L.clubPlayers("jumma").slice(0, 8).map((p) => p.id);
  if (W.shag === 5) W.z = zhrebiy("gp", W.sostav, { grupp: 2 }, L.elo);
}

// «Новый турнир» из пульта: черновик с начала.
// С экрана Лиги чемпионов: черновик сразу нужного вида (cl или battle).
export const sbrosNovyi = (kind) => { W = null; if (kind) { W = nachalo(); W.kind = kind; } };

// Жеребьёвка турнира с записью (0.5.3): сразу шаг «Вид турнира», участники из записи, турнир тот же.
export const zhrebiyZapisi = (t) => { W = { ...nachalo(), shag: 2, name: t.name, date: t.date, club: t.club, sostav: [...(t.zapis || [])], tourId: t.id }; };
