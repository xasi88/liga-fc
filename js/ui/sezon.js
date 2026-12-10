// Сезоны в пульте организатора (0.4.3): идёт сезон или нет, «Закрыть сезон», «Новый сезон».
// После закрытия: чемпионы залов и кнопка «Провести Лигу чемпионов». Залы без чемпиона названы отдельно.
// Новые турниры клубов идут только в открытый сезон. Права в базе: сезоны пишет только организатор.

import { dateLong, esc, icon, toast } from "./vid.js?v=5749552a";
import { zapis } from "../fb.js?v=5749552a";
import { novyiId, opsSezonNovyi, opsSezonZakryt } from "../deystviya.js?v=5749552a";
import { sprosit } from "./schet.js?v=5749552a";

const segodnya = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const pole = (label, input) => `<label class="fld"><span>${esc(label)}</span>${input}</label>`;

// Чемпионы залов: [{ club, id }] и залы без чемпиона.
export function chempionyZalov(L) {
  const est = [], net = [];
  for (const c of L.db.clubs) {
    const ch = L.champion(c.id);
    if (ch && ch.id && L.player(ch.id)) est.push({ club: c, id: ch.id });
    else net.push(c);
  }
  return { est, net };
}

// Предупреждение: у этих залов нет чемпиона, в Лиге чемпионов их не будет.
export function bezChempiona(L) {
  const { net } = chempionyZalov(L);
  if (!net.length) return "";
  return `<div class="pan" style="display:block"><div class="lbl">Нет чемпиона: ${net.map((c) => esc(c.name)).join(", ")}</div>
    <p class="sub" style="margin:var(--s2) 0 0">Чемпион зала появляется после законченного турнира клуба. Пока его нет, этот зал в Лиге чемпионов не участвует.</p></div>`;
}

export function sezonPulta(L) {
  const s = L.lastSeason;
  let h = '<div class="stage">Сезон</div>';
  if (s && !s.closed) {
    h += `<div class="pan" style="display:block"><div class="lbl">Идёт сезон</div><b>${esc(s.name)}</b>
      <p class="sub" style="margin:var(--s2) 0">С ${dateLong(s.from)}. Закройте сезон, когда сыграны все турниры клубов: потом Лига чемпионов.</p>
      <button class="btn b2" type="button" data-sezon="zakryt" data-id="${esc(s.id)}">Закрыть сезон</button></div>`;
    return h;
  }
  if (s && s.closed) {
    const { est } = chempionyZalov(L);
    h += `<div class="pan goldp" style="display:block"><div class="lbl">Сезон «${esc(s.name)}» закрыт</div>
      <p style="color:#3A2C08;margin:var(--s2) 0">Чемпионы залов: ${est.length ? est.map((x) => `${esc(L.player(x.id).name)} (${esc(x.club.name)})`).join(", ") : "пока нет"}.</p>
      ${new Set(est.map((x) => x.id)).size > 1 ? `<a class="btn b1" href="#/novyi/cl">${icon("ring")}Провести Лигу чемпионов</a>` : '<p class="sub" style="color:#3A2C08">Для Лиги чемпионов нужны хотя бы два чемпиона.</p>'}</div>` + bezChempiona(L);
  } else h += '<p class="sub">Сезона ещё нет. Без сезона турниры клубов не создаются.</p>';
  h += `<details class="blk" ${s ? "" : "open"}><summary>Новый сезон${icon("down")}</summary><form class="forma" data-sezon-forma="1">
    ${pole("Название", '<input name="name" maxlength="30" required placeholder="Весна 2027">')}
    ${pole("Начало", `<input name="from" type="date" required value="${segodnya()}">`)}
    <button class="btn b1" type="submit">Начать сезон</button></form></details>`;
  return h;
}

// ctx: { L, obnovit } от app.js.
export function bindSezon(root, ctx) {
  const f = root.querySelector("form[data-sezon-forma]");
  if (f) f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const name = (d.name || "").trim();
    if (!name || !d.from) return;
    const last = ctx.L.lastSeason;
    if (last && last.from && d.from < last.from) return toast("Начало нового сезона раньше прошлого. Проверьте дату.");
    f.querySelector("button").disabled = true;
    try {
      await zapis(opsSezonNovyi(novyiId("s"), name, d.from));
      toast("Сезон начат");
      await ctx.obnovit();
    } catch (e) {
      toast("Не получилось: " + (e.message || e));
      f.querySelector("button").disabled = false;
    }
  });
  const b = root.querySelector('[data-sezon="zakryt"]');
  if (b) b.addEventListener("click", async () => {
    const s = ctx.L.lastSeason;
    if (!s || !(await sprosit(`Закрыть сезон «${s.name}»? Новые турниры клубов пойдут только в новый сезон.`))) return;
    b.disabled = true;
    try {
      await zapis(opsSezonZakryt(s.id, segodnya()));
      toast("Сезон закрыт");
      await ctx.obnovit();
    } catch (e) {
      toast("Не получилось: " + (e.message || e));
      b.disabled = false;
    }
  });
}
