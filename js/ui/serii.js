// Серии плей-офф (0.8.0, решение автора 2026-12-11): для каждого этапа выбор «один матч, до 2 или до 3 побед».
// Общий выбор для мастера турнира (шаг «Настройка») и экрана счёта. Расчёт: js/calc/setka.js, js/calc/turnir.js.

import { esc } from "./vid.js?v=61029884";
import { STAGES } from "../calc/match.js?v=61029884";
import { etapySetki, razmery, SERII_SOVET, SERII_VAR, sovetGrupp, step2, variantyGrupp } from "../calc/setka.js?v=61029884";

// etapy: этапы турнира по порядку игры; serii: { этап: 2 или 3 }; zakryt(этап): в этапе уже есть счёт, менять нельзя.
export function vyborSerii(etapy, serii, zakryt = () => false) {
  return etapy.map((e) => {
    const n = (serii && serii[e]) || 1, z = zakryt(e);
    return `<div class="serv"><div class="lbl">${esc(STAGES[e])}${z ? ": уже играют" : ""}</div><div class="tri">` +
      SERII_VAR.map(([k, text]) => `<button class="btn ${k === n ? "b1" : "b2"}" type="button" data-do="seriya" data-st="${e}" data-n="${k}" ${z ? "disabled" : ""}>${text}</button>`).join("") + "</div></div>";
  }).join("");
}

export const POYASNENIE = "До 2 побед: не больше 3 матчей. До 3 побед: не больше 5. Ничьих нет: дополнительное время и пенальти.";

// Серии черновика: пока админ ничего не менял, совет автора (с 1/2 финала до 2 побед).
export const seriiChernovika = (W) => W.serii || SERII_SOVET;

// Шаг 4 мастера турнира: число групп или кругов и серии плей-офф. W: черновик, g: выбранное число групп.
export function nastroika(W, g, nazad) {
  const n = W.sostav.length;
  let h = "";
  if (W.vid === "gp") {
    h += '<div class="lbl">Сколько групп</div><div class="pan">' + variantyGrupp(n).map((G) => {
      const r = razmery(n, G);
      const po = r[0] === r[G - 1] ? `по ${r[0]}` : `по ${r[G - 1]}-${r[0]}`;
      return `<button class="btn ${G === g ? "b1" : "b2"} var" type="button" data-do="grupp" data-n="${G}">${G === 1 ? "Одна группа" : G + (G > 4 ? " групп" : " группы")} ${po}${G === sovetGrupp(n) ? " (совет)" : ""}</button>`;
    }).join("") + "</div>";
    const vyhod = 2 * g;
    h += `<p class="sub">Из каждой группы выходят двое: ${vyhod} игроков, дальше ${vyhod === 2 ? "сразу финал" : vyhod === 4 ? "1/2 финала" : vyhod === 8 ? "1/4 финала" : "1/8 финала"}.${vyhod > 2 ? " Проигравшие в 1/2 играют за 3-е место." : ""}</p>`;
  } else if (W.vid === "krug") {
    h += '<div class="lbl">Сколько кругов</div><div class="pan">' + [1, 2].map((k) =>
      `<button class="btn ${W.krugi === k ? "b1" : "b2"} var" type="button" data-do="krugi" data-n="${k}">${k === 1 ? "Один круг: каждый с каждым раз" : "Два круга: каждый с каждым дважды"}</button>`).join("") + "</div>";
    h += `<p class="sub">${n % 2 ? "Игроков нечётное число: в каждом туре один отдыхает, это видно в расписании. " : ""}Места по таблице: 100, 70, 45, 25 очков, остальным 10.</p>`;
  } else {
    const P = Math.max(2, step2(n)), bez = P - n;
    h += `<div class="pan"><p>${n} игроков, сетка на ${P}.</p>${bez ? `<p>${bez} сильнейших по рейтингу проходят первый круг без игры.</p>` : ""}${n >= 4 ? "<p>Проигравшие в 1/2 играют за 3-е место.</p>" : ""}</div>`;
  }
  const etapy = etapySetki(W.vid, n, g);
  if (etapy.length) {
    h += `<div class="lbl">Плей-офф: сколько матчей в паре</div><div class="pan" style="display:block">${vyborSerii(etapy, seriiChernovika(W))}</div><p class="sub">${POYASNENIE}</p>`;
  }
  return h + `<div class="btns">${nazad}<button class="btn b1" type="button" data-do="dalshe4">Дальше</button></div>`;
}
