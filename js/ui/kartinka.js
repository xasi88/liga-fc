// Общее для картинок 1080x1920 (0.5.4): фон стадиона, шапка со знаком, плитки, флаг, кнопка «Поделиться».
// Карточка игрока: js/ui/storis.js. Сравнение двух игроков: js/ui/sravnenie-k.js.

import { toast } from "./vid.js?v=f2d06991";

export const W = 1080, H = 1920;

export const tok = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// Прямоугольник со срезанным углом (брендбук).
export function cut(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - r); c.lineTo(x + w - r, y + h); c.lineTo(x, y + h); c.lineTo(x, y + r);
  c.closePath();
}

const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// Холст с фоном и шапкой «Лига FC». Возвращает { cv, c, head, body }.
export async function holst() {
  const head = tok("--font-head"), body = tok("--font-body");
  await Promise.all([document.fonts.load(`italic 800 40px ${head}`), document.fonts.load(`600 40px ${body}`)]).catch(() => {});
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
  c.textAlign = "center"; c.fillStyle = tok("--text"); c.font = `800 54px ${head}`;
  if (logo) c.drawImage(logo, W / 2 - 190, 90, 96, 96);
  c.fillText("ЛИГА FC", W / 2 + 50, 158);
  return { cv, c, head, body };
}

// Плитка с цифрой и подписью.
export function plitka(k, x, y, w, h, v, n) {
  const { c, head, body } = k;
  c.fillStyle = "rgba(12,28,40,.85)"; cut(c, x, y, w, h, 24); c.fill();
  c.textAlign = "center"; c.fillStyle = tok("--text"); c.font = `italic 800 96px ${head}`;
  c.fillText(String(v), x + w / 2, y + h / 2 + 20, w - 30);
  c.fillStyle = tok("--text-2"); c.font = `500 36px ${body}`;
  c.fillText(n, x + w / 2, y + h - 30, w - 30);
}

// Флажок чемпиона зала (как значок flag в приложении), золотой.
export function flag(c, x, y, s) {
  c.strokeStyle = tok("--gold"); c.fillStyle = tok("--gold"); c.lineWidth = s / 10;
  c.beginPath(); c.moveTo(x, y + s); c.lineTo(x, y); c.stroke();
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.7, y); c.lineTo(x + s * 0.56, y + s * 0.22); c.lineTo(x + s * 0.7, y + s * 0.44); c.lineTo(x, y + s * 0.44); c.closePath(); c.fill();
}

// Подпись внизу.
export function podval(k) {
  const { c, head } = k;
  c.textAlign = "center"; c.fillStyle = tok("--text-2"); c.font = `600 42px ${head}`;
  c.fillText("ТУРНИРЫ И ТАБЛИЦЫ: КАНАЛ ЛИГИ В TELEGRAM", W / 2, H - 90);
}

// Экран картинки: показать, сохранить, поделиться (navigator.share с файлом).
export async function pokazatKartinku(root, cv, imya) {
  const img = root.querySelector("#story");
  if (!img) return;
  const blob = await new Promise((ok) => cv.toBlob(ok, "image/png"));
  const url = URL.createObjectURL(blob);
  img.src = url;
  const dl = root.querySelector("#dl");
  dl.href = url; dl.download = imya;
  root.querySelector('[data-act="share"]').addEventListener("click", async () => {
    const file = new File([blob], imya, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Лига FC" }); } catch { /* человек закрыл окно */ }
    } else {
      toast("Нажмите «Сохранить картинку» и выложите её в сторис");
    }
  });
}
