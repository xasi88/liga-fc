// Обратный отсчёт до турнира с открытой записью (0.9.0, как в Jumma TT): дни, часы, минуты, секунды.
// Время начала: дата и time турнира. Без time отсчёт идёт до начала дня турнира.
// Один таймер на всё приложение: раз в секунду обновляет все отсчёты на экране.

const pad = (n) => String(n).padStart(2, "0");

export function nachalo(t) {
  const [y, m, d] = String(t.date || "").split("-").map(Number);
  const [h, min] = /^\d\d:\d\d$/.test(t.time || "") ? t.time.split(":").map(Number) : [0, 0];
  return y ? new Date(y, m - 1, d, h, min).getTime() : NaN;
}

// Части отсчёта: [[число, подпись], ...]. Дни только когда есть. null: время вышло.
export function chasti(do_, now) {
  const s = Math.floor((do_ - now) / 1000);
  if (!(s > 0)) return null;
  const dn = Math.floor(s / 86400);
  return [...(dn > 0 ? [[dn, "дн"]] : []), [Math.floor((s % 86400) / 3600), "ч"], [Math.floor((s % 3600) / 60), "мин"], [s % 60, "сек"]];
}

const vnutri = (do_, now) => {
  const c = chasti(do_, now);
  return c ? c.map(([v, l]) => `<div><b class="num">${pad(v)}</b><span>${l}</span></div>`).join("") : '<p class="otschet-vse">Турнир начинается</p>';
};

export function otschet(t, now = Date.now()) {
  const do_ = nachalo(t);
  if (!Number.isFinite(do_)) return "";
  return `<div class="otschet" data-do="${do_}">${vnutri(do_, now)}</div>`;
}

let idet = false;
export function zapustitOtschet() {
  if (idet || typeof document === "undefined") return;
  idet = true;
  setInterval(() => {
    const now = Date.now();
    document.querySelectorAll(".otschet[data-do]").forEach((el) => { el.innerHTML = vnutri(+el.dataset.do, now); });
  }, 1000);
}
