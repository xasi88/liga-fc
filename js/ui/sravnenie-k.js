// Картинка сравнения двух игроков 9:16 (0.5.4, решение автора 2026-12-10): кнопка «Поделиться» на экране сравнения.
// Слева первый игрок, справа второй. Лучшая цифра в строке салатовая. Общее для картинок: js/ui/kartinka.js.

import { W, cut, holst, podval, tok } from "./kartinka.js?v=4a4fc587";
import { headToHead } from "../calc/igrok.js?v=4a4fc587";

// Строки картинки: [название, у первого, у второго, лучше меньшее].
export function strokiSravneniya(L, a, b) {
  const A = L.stats(a), B = L.stats(b), hh = headToHead(a, b, L.db.matches);
  return [
    ["Победы в личных встречах", hh.wa, hh.wb], ["Эло", A.main.elo, B.main.elo], ["Место в лиге", A.main.rank, B.main.rank, true],
    ["Матчи", A.matches.p, B.matches.p], ["Процент побед", A.matches.pct, B.matches.pct],
    ["Забито за матч", A.goals.avg, B.goals.avg], ["Титулы", A.tours.p1, B.tours.p1], ["Финалы", A.tours.finals, B.tours.finals],
    ["Чемпион зала", A.champ.n, B.champ.n], ["Лучшая серия побед", A.series.bestWin, B.series.bestWin], ["Победы в Битвах", A.battle.w, B.battle.w],
  ];
}

const luchshe = (u, v, less) => u != null && (v == null || (u !== v && (less ? u < v : u > v)));
const f = (v) => String(v ?? "-").replace(".", ",");

export async function drawSravnenie(L, a, b) {
  const k = await holst();
  const { c, head, body } = k;
  const pa = L.player(a), pb = L.player(b), A = L.stats(a), B = L.stats(b);

  c.textAlign = "center"; c.fillStyle = tok("--act"); c.font = `italic 800 104px ${head}`;
  c.fillText("СРАВНЕНИЕ", W / 2, 320);

  // Два игрока: рейтинг, имя, клуб.
  [[pa, A, W / 4], [pb, B, (3 * W) / 4]].forEach(([p, s, x]) => {
    c.fillStyle = tok("--gold"); c.font = `italic 800 170px ${head}`;
    c.fillText(String(s.rating), x, 520);
    c.fillStyle = tok("--text"); c.font = `italic 800 58px ${head}`;
    c.fillText(p.name.toUpperCase(), x, 600, W / 2 - 60);
    c.fillStyle = tok("--text-2"); c.font = `500 36px ${body}`;
    c.fillText((L.club(p.club) || { name: "" }).name, x, 650, W / 2 - 60);
  });
  c.fillStyle = tok("--text-2"); c.font = `italic 800 64px ${head}`;
  c.fillText("VS", W / 2, 470);

  // Строки: слева цифра первого, по центру название, справа второго.
  const rows = strokiSravneniya(L, a, b);
  let y = 710;
  const rh = 92;
  rows.forEach(([n, x, z, less], i) => {
    c.fillStyle = i % 2 ? "rgba(12,28,40,.55)" : "rgba(12,28,40,.85)";
    cut(c, 60, y, W - 120, rh - 8, 16); c.fill();
    c.font = `italic 800 60px ${head}`;
    c.fillStyle = luchshe(x, z, less) ? tok("--act") : tok("--text");
    c.fillText(f(x), 170, y + 62);
    c.fillStyle = luchshe(z, x, less) ? tok("--act") : tok("--text");
    c.fillText(f(z), W - 170, y + 62);
    c.fillStyle = tok("--text-2"); c.font = `500 34px ${body}`;
    c.fillText(n, W / 2, y + 56, W - 480);
    y += rh;
  });
  podval(k);
  return k.cv;
}
