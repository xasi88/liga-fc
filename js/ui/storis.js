// Картинка для сторис 9:16 (брендбук, раздел 9; спецификация, «Кнопка Поделиться карточкой»).
// 0.5.4 (решение автора 2026-12-10): на карточке все главные цифры игрока. Эло и место в лиге,
// матчи и процент побед, забито и пропущено, титулы, чемпион зала и флаги залов.
// После свежей победы: заголовок победы и счёт финала. Без победы: «Игрок Лиги FC» и сезон.
// Сравнение двух игроков картинкой: js/ui/sravnenie-k.js. Общее для картинок: js/ui/kartinka.js.

import { bar, dateLong, icon, title } from "./vid.js?v=98140023";
import { W, flag, holst, plitka, podval, pokazatKartinku, tok } from "./kartinka.js?v=98140023";
import { drawSravnenie } from "./sravnenie-k.js?v=98140023";
import { battleResult, placements } from "../calc/turnir.js?v=98140023";
import { goals, plays, result, winner } from "../calc/match.js?v=98140023";

const FRESH_DAYS = 7;

// Что празднуем: последняя победа за 7 дней или сезон.
export function storyData(L, id, today = new Date().toISOString().slice(0, 10)) {
  const from = new Date(today + "T12:00:00Z");
  from.setUTCDate(from.getUTCDate() - FRESH_DAYS);
  const since = from.toISOString().slice(0, 10);
  const wins = [];
  for (const t of L.db.tours) {
    if (t.date < since || t.date > today) continue;
    const ms = L.matchesOf(t.id);
    if (!ms.some((m) => plays(m, id))) continue;
    if (t.kind === "battle") {
      if (battleResult(ms).winner === id) wins.push({ t, ms, head: "Победа в Битве чемпионов" });
    } else if (L.finished(t.id) && placements(ms, t).get(id) === "win") {
      wins.push({ t, ms, head: t.kind === "cl" ? "Победитель Лиги чемпионов" : "Победитель турнира" });
    }
  }
  wins.sort((a, b) => (a.t.date < b.t.date ? 1 : -1));
  const count = (ms) => {
    const my = ms.filter((m) => plays(m, id));
    let w = 0, gf = 0, ga = 0;
    for (const m of my) {
      const [f, a] = goals(m, id);
      gf += f; ga += a;
      if (result(m, id) === "w" || (m.ga === m.gb && winner(m) === id)) w++;
    }
    return { w, gf, ga };
  };
  if (wins.length) {
    const x = wins[0];
    const last = x.ms.filter((m) => plays(m, id)).pop();
    const [f, a] = goals(last, id);
    const fin = x.t.kind === "battle" ? `Серия ${count(x.ms).w}:${x.ms.length - count(x.ms).w}` : `Финал ${f}:${a}`;
    return { win: true, head: x.head, sub: `${x.t.name}, ${dateLong(x.t.date)}`, line: fin, nums: count(x.ms) };
  }
  // Сезон идёт или последний закрытый. Сезона нет: все матчи. У нового сезона нет даты конца.
  const season = L.sezon;
  const ms = L.db.matches.filter((m) => !season || (m.date >= (season.from || "") && m.date <= (season.to || "9999")));
  return { head: "Игрок Лиги FC", sub: season ? `Сезон ${season.name.toLowerCase()}` : "Все матчи", line: `Эло ${L.stats(id).main.elo}`, nums: count(ms) };
}

// Цифры карточки: за всё время. Строка «Эло и место».
export function cifry(L, id) {
  const s = L.stats(id);
  return {
    elo: `ЭЛО ${s.main.elo}  ·  ${s.main.rank ? s.main.rank + "-Е МЕСТО В ЛИГЕ" : "БЕЗ МЕСТА"}`,
    plitki: [[s.matches.p, "Матчи"], [s.matches.pct + "%", "Побед"], [s.tours.p1, "Титулы"],
      [s.goals.gf, "Забито"], [s.goals.ga, "Пропущено"], [s.champ.n, "Чемпион зала"]],
    // Флаги: каждый титул чемпиона зала, свежие сверху.
    flagi: [...s.champ.list].reverse().map((x) => `${(L.club(x.club) || { name: "" }).name}, ${String(x.name).toLowerCase()}`),
  };
}

// Слова по строкам, не шире w.
function stroki(c, t, w) {
  const out = [];
  for (const x of t.split(" ")) {
    const t2 = out.length ? out[out.length - 1] + " " + x : x;
    if (out.length && c.measureText(t2).width < w) out[out.length - 1] = t2; else out.push(x);
  }
  return out;
}

export async function drawStory(L, id) {
  const k = await holst();
  const { c, head, body } = k;
  const d = storyData(L, id), n = cifry(L, id);
  const s = L.stats(id), p = L.player(id);

  c.textAlign = "center"; c.fillStyle = tok("--act"); c.font = `italic 800 104px ${head}`;
  const lines = stroki(c, d.head.toUpperCase(), W - 140).slice(0, 2);
  lines.forEach((l, i) => c.fillText(l, W / 2, 320 + i * 104));
  let y = 320 + (lines.length - 1) * 104 + 66;
  c.fillStyle = tok("--text-2"); c.font = `500 40px ${body}`;
  c.fillText(d.sub, W / 2, y, W - 140);
  if (d.win) { y += 54; c.fillStyle = tok("--text"); c.font = `800 46px ${head}`; c.fillText(d.line.toUpperCase(), W / 2, y); }

  // Золотая карточка, снизу сходится углом.
  const cx = 100, cw = W - 200, cy = y + 44, ch = 450;
  let g = c.createLinearGradient(cx, cy, cx + cw, cy + ch);
  g.addColorStop(0, tok("--gold-light")); g.addColorStop(0.4, tok("--gold")); g.addColorStop(1, tok("--gold-dark"));
  c.fillStyle = g;
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + cw, cy); c.lineTo(cx + cw, cy + ch * 0.86); c.lineTo(cx + cw / 2, cy + ch); c.lineTo(cx, cy + ch * 0.86); c.closePath(); c.fill();
  c.fillStyle = tok("--on-gold"); c.textAlign = "left";
  c.font = `italic 800 190px ${head}`;
  c.fillText(String(s.rating), cx + 56, cy + 196);
  const rw = c.measureText(String(s.rating)).width;
  c.font = `800 44px ${head}`;
  c.fillText("РЕЙТИНГ", cx + 86 + rw, cy + 132);
  c.fillText((L.club(p.club) || { name: "" }).name.toUpperCase(), cx + 86 + rw, cy + 184, cw - 140 - rw);
  c.font = `italic 800 84px ${head}`;
  c.fillText(p.name.toUpperCase(), cx + 56, cy + 296, cw - 112);
  c.font = `800 50px ${head}`;
  c.fillText(n.elo, cx + 56, cy + 368, cw - 112);

  // Шесть цифр: две строки по три.
  const ty = cy + ch + 36, tw = (W - 200 - 40) / 3, th = 196;
  n.plitki.forEach(([v, t], i) => plitka(k, 100 + (i % 3) * (tw + 20), ty + Math.floor(i / 3) * (th + 20), tw, th, v, t));

  // Флаги чемпиона зала: до трёх строк, остальные числом.
  let fy = ty + 2 * th + 20 + 76;
  if (n.flagi.length) {
    c.textAlign = "left";
    n.flagi.slice(0, 3).forEach((t) => {
      flag(c, 130, fy - 40, 48);
      c.fillStyle = tok("--text"); c.font = `600 42px ${body}`;
      c.fillText("Чемпион зала " + t, 200, fy, W - 300);
      fy += 64;
    });
    if (n.flagi.length > 3) { c.fillStyle = tok("--text-2"); c.fillText(`и ещё ${n.flagi.length - 3}`, 200, fy, W - 300); }
  }
  podval(k);
  return k.cv;
}

// a: игрок. b: второй игрок для картинки сравнения (#/storis/a/b).
export function storis(L, a, b) {
  if (!L.player(a) || (b && !L.player(b))) return bar() + '<div class="empty">Игрок не найден</div>';
  return bar(b ? `#/sravnit/${a}/${b}` : `#/igrok/${a}`) + title(b ? "Сравнение картинкой" : "Карточка для сторис", "Картинка 9:16 для Telegram и Instagram") +
    `<img class="story-img" id="story" alt="${b ? "Сравнение двух игроков" : "Карточка для сторис"}">
    <div class="btns"><button class="btn b1" data-act="share">${icon("share", 20)}Поделиться</button>
    <a class="btn b2" id="dl" download="liga-fc.png">Сохранить картинку</a></div>`;
}

export async function bindStoris(root, L, a, b) {
  if (!root.querySelector("#story")) return;
  const cv = b ? await drawSravnenie(L, a, b) : await drawStory(L, a);
  await pokazatKartinku(root, cv, b ? "liga-fc-sravnenie.png" : "liga-fc.png");
}
