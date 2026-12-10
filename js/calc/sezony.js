// Сезоны лиги (0.4.5, решение автора 2026-12-10): четыре сезона по временам года, сами по календарю.
// Зима с 1 декабря, весна с 1 марта, лето с 1 июня, осень с 1 сентября. Никто их не закрывает и не начинает.
// Турнир попадает в сезон по своей дате. Код сезона: год начала и время года (2026-zima: декабрь 2026 - февраль 2027).

const VREMENA = [
  { k: "zima", name: "Зима", m: 12 },
  { k: "vesna", name: "Весна", m: 3 },
  { k: "leto", name: "Лето", m: 6 },
  { k: "osen", name: "Осень", m: 9 },
];
const KONEC = { zima: "-02-", vesna: "-05-31", leto: "-08-31", osen: "-11-30" };

const dvaZnaka = (n) => String(n).padStart(2, "0");
const posledniyFevral = (y) => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28);

// Сезон по дате "ГГГГ-ММ-ДД": { id, name, from, to }.
export function sezonPoDate(date) {
  const y = +date.slice(0, 4), m = +date.slice(5, 7);
  const v = m === 12 || m <= 2 ? VREMENA[0] : m <= 5 ? VREMENA[1] : m <= 8 ? VREMENA[2] : VREMENA[3];
  const god = v.k === "zima" && m <= 2 ? y - 1 : y;
  const from = `${god}-${dvaZnaka(v.m)}-01`;
  const to = v.k === "zima" ? `${god + 1}-02-${posledniyFevral(god + 1)}` : `${god}${KONEC[v.k]}`;
  const name = v.k === "zima" ? `Зима ${god}/${String(god + 1).slice(2)}` : `${v.name} ${god}`;
  return { id: `${god}-${v.k}`, name, from, to };
}

// Следующий сезон: с первого дня после конца этого.
export function sleduyushiy(s) {
  const d = new Date(s.to + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return sezonPoDate(d.toISOString().slice(0, 10));
}

// Все сезоны, где были турниры, и текущий. От старых к новым.
export function vseSezony(dates, segodnya) {
  const m = new Map();
  for (const d of [...dates, segodnya]) if (d) { const s = sezonPoDate(d); m.set(s.id, s); }
  return [...m.values()].sort((a, b) => (a.from < b.from ? -1 : 1));
}

// Пробный режим (?proba&den=ГГГГ-ММ-ДД): своя дата «сегодня» для снимков окна Лиги чемпионов.
export const segodnyaMestnoe = () => globalThis.LIGA_DEN || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// Лига чемпионов (0.5.4, решение автора 2026-12-10): последние 10 дней сезона, до начала следующего.
export const DNEY_LCH = 10;
const sdvig = (date, n) => { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// Окно Лиги чемпионов в сезоне s: { from, to } включительно.
export const oknoLCh = (s) => ({ from: sdvig(s.to, 1 - DNEY_LCH), to: s.to });

// Можно ли провести Лигу чемпионов в эту дату.
export function vOkneLCh(date) {
  const o = oknoLCh(sezonPoDate(date));
  return date >= o.from && date <= o.to;
}
