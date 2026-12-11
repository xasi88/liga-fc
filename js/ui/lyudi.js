// Раздел «Роли» в пульте организатора: кто принял ссылки и что можно отменить.
// Админы и судьи (0.5.6): снять роль. Игроки с привязкой (0.7.0): отвязать профиль от человека.
// Ссылки, которые ещё никто не принял (0.7.0): отменить.
// Права: организатор читает и правит пользователей и приглашения (firestore.rules, users и invites).

import { dateShort, esc, icon, toast } from "./vid.js?v=61029884";
import { ROLI } from "./profil.js?v=61029884";
import { SOST } from "../sostoyanie.js?v=61029884";
import { izmeneniya, zapis } from "../fb.js?v=61029884";
import { opsOtmenitSsylku, opsOtvyazat, opsSnyat, sRolyu, zhdutSsylki } from "../deystviya.js?v=61029884";
import { oshibkaTekst } from "./forma.js?v=61029884";

// Список людей и ссылок: только настоящий организатор. Ошибка сети: блок покажет, что список не загрузился.
export async function zagruzitLyudey() {
  if ((SOST.kak ? SOST.kak.byl.rol : SOST.rol) !== "org") return;
  try {
    [SOST.lyudi, SOST.ssylki] = await Promise.all([izmeneniya("users"), izmeneniya("invites").catch(() => [])]);
  } catch { SOST.lyudi = null; }
}

const blok = (name, n, body, pusto) => `<details class="blk"><summary>${name} (${n})${icon("down")}</summary>${body || `<p class="sub pusto">${pusto}</p>`}</details>`;
const ryad = (vid, id, imya, sub, knopka, tekst) => `<details class="igr-p"><summary><span>${esc(imya)}<small>${esc(sub)}</small></span>
  <span class="ispr">${knopka}</span></summary><form class="forma" data-lyudi="${vid}" data-id="${esc(id)}">
  <p class="sub">${esc(tekst)}</p><button class="btn bd" type="submit">${knopka}</button></form></details>`;
const den = (t) => (t ? dateShort(String(t).slice(0, 10)) : "");

export function lyudiPulta(L) {
  if (SOST.rol !== "org" || SOST.kak || SOST.rezhim === "proba" && !SOST.lyudi) return "";
  if (!SOST.lyudi) return `<details class="blk"><summary>Админы и судьи${icon("down")}</summary><p class="sub pusto">Список не загрузился. Проверьте интернет и откройте пульт ещё раз.</p></details>`;
  const klub = (id) => { const c = id && L.club(id); return c ? ", " + c.name : ""; };

  const roli = sRolyu(SOST.lyudi);
  let h = blok("Админы и судьи", roli.length, roli.map((u) => {
    const igr = u.player && L.player(u.player);
    return ryad("snyat", u.id, u.name || "Без имени в Telegram", `${ROLI[u.role]}${klub(u.club)}${u.at ? " · с " + den(u.at) : ""}`, "Снять роль",
      `${u.name || "Человек"} потеряет пульт клуба${igr ? ` и останется игроком (${igr.name})` : " и станет гостем"}. Вернуть роль можно новой ссылкой.`);
  }).join(""), "Пока никого. Создайте ссылку в блоке «Пригласить». В клубе может быть несколько админов.");

  const sProfilem = SOST.lyudi.filter((u) => u.player).sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ru"));
  h += blok("Игроки с привязкой", sProfilem.length, sProfilem.map((u) => {
    const igr = L.player(u.player);
    return ryad("otvyazat", u.id, u.name || "Без имени в Telegram", `профиль: ${igr ? igr.name + klub(igr.club) : "игрок удалён"}`, "Отвязать",
      `${u.name || "Человек"} перестанет видеть этот профиль как свой. Игрок, его матчи и очки остаются. Привязать снова можно новой ссылкой.`);
  }).join(""), "Пока никто не привязал профиль игрока.");

  const zhdut = zhdutSsylki(SOST.ssylki || []);
  h += blok("Ссылки ждут ответа", zhdut.length, zhdut.map((i) => {
    const igr = i.player && L.player(i.player);
    return ryad("otmena", i.id, (ROLI[i.role] || i.role).replace(/^./, (x) => x.toUpperCase()) + (igr ? ": " + igr.name : ""),
      `${klub(i.club).slice(2) || "вся лига"}${i.until ? " · до " + den(i.until) : ""}`, "Отменить",
      "Ссылка перестанет работать. Человек, который её ещё не открыл, роль не получит.");
  }).join(""), "Все созданные ссылки приняты или их срок вышел.");
  return h;
}

const OPS = { snyat: [opsSnyat, "Роль снята"], otvyazat: [opsOtvyazat, "Профиль отвязан"], otmena: [(i) => opsOtmenitSsylku(i.id), "Ссылка отменена"] };

export function bindLyudi(root, ctx) {
  root.querySelectorAll("form[data-lyudi]").forEach((f) => f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const [ops, gotovo] = OPS[f.dataset.lyudi];
    const x = (f.dataset.lyudi === "otmena" ? SOST.ssylki || [] : SOST.lyudi || []).find((y) => y.id === f.dataset.id);
    if (!x) return;
    const btn = f.querySelector("button");
    btn.disabled = true;
    try {
      await zapis(ops(x));
      toast(gotovo);
      await zagruzitLyudey();
      ctx.pokazat();
    } catch (e) {
      toast(oshibkaTekst(e));
      btn.disabled = false;
    }
  }));
}
