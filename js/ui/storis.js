// Картинка для сторис 9:16 (брендбук, раздел 9; спецификация, «Кнопка Поделиться карточкой»).
// После свежей победы: заголовок победы и цифры этого турнира. Без победы: «Игрок Лиги FC» и цифры сезона.
// Ачивок на картинке нет: её размер всегда один.

import { bar, dateLong, icon, title, toast } from "./vid.js?v=40bb89a0";
import { battleResult, placements } from "../calc/turnir.js?v=40bb89a0";
import { goals, plays, result, winner } from "../calc/match.js?v=40bb89a0";

const W = 1080, H = 1920, FRESH_DAYS = 7;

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
      if (battleResult(ms).winner === id) wins.push({ t, ms, head: id === t.guest ? "Покорил зал" : "Отстоял зал" });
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
    return { head: x.head, sub: `${x.t.name}, ${dateLong(x.t.date)}`, line: fin, nums: count(x.ms) };
  }
  // Сезон идёт или последний закрытый. Сезона нет: все матчи. У нового сезона нет даты конца.
  const season = L.db.seasons.find((s) => s.id === L.currentSeason) || L.lastSeason;
  const ms = L.db.matches.filter((m) => !season || (m.date >= (season.from || "") && m.date <= (season.to || "9999")));
  return { head: "Игрок Лиги FC", sub: season ? `Сезон ${season.name.toLowerCase()}` : "Все матчи", line: `Эло ${L.stats(id).main.elo}`, nums: count(ms) };
}

function tok(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function cut(ctx, x, y, w, h, c) {
  ctx.beginPath();
  ctx.moveTo(x + c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h - c); ctx.lineTo(x + w - c, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + c);
  ctx.closePath();
}

function loadImg(src) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
}

export async function drawStory(L, id) {
  const head = tok("--font-head"), body = tok("--font-body");
  await Promise.all([document.fonts.load(`italic 800 40px ${head}`), document.fonts.load(`600 40px ${body}`)]).catch(() => {});
  const d = storyData(L, id);
  const s = L.stats(id), p = L.player(id);
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const c = cv.getContext("2d");
  let g = c.createLinearGradient(0, 0, W * 0.3, H);
  g.addColorStop(0, tok("--bg-2")); g.addColorStop(0.6, tok("--bg"));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createRadialGradient(W / 2, -200, 50, W / 2, -200, 1200);
  g.addColorStop(0, "rgba(198,244,50,.16)"); g.addColorStop(1, "rgba(198,244,50,0)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.rotate(-0.44); c.fillStyle = "rgba(255,255,255,.018)";
  for (let x = -2000; x < 3000; x += 276) c.fillRect(x, -1000, 138, 4000);
  c.restore();

  const logo = await loadImg("brand/znak.svg").catch(() => null);
  c.textAlign = "center"; c.fillStyle = tok("--text");
  c.font = `800 54px ${head}`;
  if (logo) c.drawImage(logo, W / 2 - 190, 110, 96, 96);
  c.fillText("ЛИГА FC", W / 2 + 50, 178);

  c.fillStyle = tok("--act");
  c.font = `italic 800 124px ${head}`;
  const words = d.head.toUpperCase().split(" ");
  const lines = [];
  for (const w of words) {
    const tryLine = lines.length ? lines[lines.length - 1] + " " + w : w;
    if (lines.length && c.measureText(tryLine).width < W - 140) lines[lines.length - 1] = tryLine; else lines.push(w);
  }
  lines.slice(0, 3).forEach((l, i) => c.fillText(l, W / 2, 380 + i * 118));
  let y = 380 + Math.min(lines.length, 3) * 118 - 40;
  c.fillStyle = tok("--text-2"); c.font = `500 44px ${body}`;
  c.fillText(d.sub, W / 2, y + 20);

  // Золотая карточка, снизу сходится углом.
  const cx = 150, cw = W - 300, cy = y + 90, ch = 560;
  g = c.createLinearGradient(cx, cy, cx + cw, cy + ch);
  g.addColorStop(0, tok("--gold-light")); g.addColorStop(0.4, tok("--gold")); g.addColorStop(1, tok("--gold-dark"));
  c.fillStyle = g;
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + cw, cy); c.lineTo(cx + cw, cy + ch * 0.86); c.lineTo(cx + cw / 2, cy + ch); c.lineTo(cx, cy + ch * 0.86); c.closePath(); c.fill();
  c.fillStyle = tok("--on-gold"); c.textAlign = "left";
  c.font = `italic 800 210px ${head}`;
  c.fillText(String(s.rating), cx + 60, cy + 220);
  const rw = c.measureText(String(s.rating)).width;
  c.font = `800 46px ${head}`;
  c.fillText("РЕЙТИНГ", cx + 90 + rw, cy + 160);
  c.fillText(L.club(p.club).name.toUpperCase(), cx + 90 + rw, cy + 212);
  c.font = `italic 800 96px ${head}`;
  c.fillText(p.name.toUpperCase(), cx + 60, cy + 340, cw - 120);
  c.font = `800 56px ${head}`;
  c.fillText(d.line.toUpperCase(), cx + 60, cy + 420, cw - 120);

  // Три цифры.
  const ny = cy + ch + 70, nw = (W - 300 - 40) / 3;
  [[d.nums.w, "Побед"], [d.nums.gf, "Забито"], [d.nums.ga, "Пропущено"]].forEach(([v, n], i) => {
    const x = 150 + i * (nw + 20);
    c.fillStyle = "rgba(12,28,40,.85)"; cut(c, x, ny, nw, 230, 24); c.fill();
    c.textAlign = "center"; c.fillStyle = tok("--text"); c.font = `italic 800 110px ${head}`;
    c.fillText(String(v), x + nw / 2, ny + 130);
    c.fillStyle = tok("--text-2"); c.font = `500 40px ${body}`;
    c.fillText(n, x + nw / 2, ny + 190);
  });
  c.textAlign = "center"; c.fillStyle = tok("--text-2"); c.font = `600 42px ${head}`;
  c.fillText("ТУРНИРЫ И ТАБЛИЦЫ: КАНАЛ ЛИГИ В TELEGRAM", W / 2, H - 120);
  return cv;
}

export function storis(L, id) {
  if (!L.player(id)) return bar() + '<div class="empty">Игрок не найден</div>';
  return bar(`#/igrok/${id}`) + title("Карточка для сторис", "Картинка 9:16 для Telegram и Instagram") +
    `<img class="story-img" id="story" alt="Карточка для сторис">
    <div class="btns"><button class="btn b1" data-act="share">${icon("share", 20)}Поделиться</button>
    <a class="btn b2" id="dl" download="liga-fc.png">Сохранить картинку</a></div>`;
}

export async function bindStoris(root, L, id) {
  const img = root.querySelector("#story");
  if (!img) return;
  const cv = await drawStory(L, id);
  const blob = await new Promise((ok) => cv.toBlob(ok, "image/png"));
  const url = URL.createObjectURL(blob);
  img.src = url;
  root.querySelector("#dl").href = url;
  root.querySelector('[data-act="share"]').addEventListener("click", async () => {
    const file = new File([blob], "liga-fc.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Лига FC" }); } catch { /* человек закрыл окно */ }
    } else {
      toast("Нажмите «Сохранить картинку» и выложите её в сторис");
    }
  });
}

