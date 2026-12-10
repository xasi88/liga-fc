// Блок «Админы и судьи» в пульте организатора (0.5.6).
// Организатор видит, кто принял ссылку (имя из Telegram, роль, клуб, день), и снимает роль.
// Несколько админов в клубе: ещё одна ссылка. Переназначить: снять роль и дать новую ссылку.
// Права: организатор читает и правит пользователей (firestore.rules, users).

import { dateShort, esc, icon, toast } from "./vid.js?v=135799e1";
import { ROLI } from "./profil.js?v=135799e1";
import { SOST } from "../sostoyanie.js?v=135799e1";
import { izmeneniya, zapis } from "../fb.js?v=135799e1";
import { opsSnyat, sRolyu } from "../deystviya.js?v=135799e1";
import { oshibkaTekst } from "./pult.js?v=135799e1";

// Список людей с ролями: только настоящий организатор. Ошибка сети: блок покажет, что список не загрузился.
export async function zagruzitLyudey() {
  if ((SOST.kak ? SOST.kak.byl.rol : SOST.rol) !== "org") return;
  try { SOST.lyudi = await izmeneniya("users"); } catch { SOST.lyudi = null; }
}

export function lyudiPulta(L) {
  if (SOST.rol !== "org" || SOST.kak || SOST.rezhim === "proba" && !SOST.lyudi) return "";
  if (!SOST.lyudi) return `<details class="blk"><summary>Админы и судьи${icon("down")}</summary><p class="sub" style="padding:0 var(--s4) var(--s4)">Список не загрузился. Проверьте интернет и откройте пульт ещё раз.</p></details>`;
  const list = sRolyu(SOST.lyudi);
  const ryad = (u) => {
    const c = u.club && L.club(u.club);
    const igr = u.player && L.player(u.player);
    return `<details class="igr-p"><summary><span>${esc(u.name || "Без имени в Telegram")}<small>${esc(ROLI[u.role])}${c ? ", " + esc(c.name) : ""}${u.at ? " · с " + dateShort(String(u.at).slice(0, 10)) : ""}</small></span>
      <span class="ispr">Снять роль</span></summary><form class="forma" data-snyat="${esc(u.id)}">
      <p class="sub">${esc(u.name || "Человек")} потеряет пульт клуба${igr ? ` и останется игроком (${esc(igr.name)})` : " и станет гостем"}. Вернуть роль можно новой ссылкой.</p>
      <button class="btn b2" type="submit">Снять роль: ${esc(ROLI[u.role])}</button></form></details>`;
  };
  return `<details class="blk"><summary>Админы и судьи (${list.length})${icon("down")}</summary>${list.map(ryad).join("")
    || '<p class="sub" style="padding:0 var(--s4)">Пока никого. Создайте ссылку в блоке «Пригласить».</p>'}
    <p class="sub" style="padding:var(--s2) var(--s4) var(--s4)">В клубе может быть несколько админов: создайте ещё одну ссылку.</p></details>`;
}

export function bindLyudi(root, ctx) {
  root.querySelectorAll("form[data-snyat]").forEach((f) => f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const u = (SOST.lyudi || []).find((x) => x.id === f.dataset.snyat);
    if (!u) return;
    const btn = f.querySelector("button");
    btn.disabled = true;
    try {
      await zapis(opsSnyat(u));
      toast("Роль снята");
      await zagruzitLyudey();
      ctx.pokazat();
    } catch (e) {
      toast(oshibkaTekst(e));
      btn.disabled = false;
    }
  }));
}
