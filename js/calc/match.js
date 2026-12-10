// Один матч: кто играл, кто победил. Храним только матчи, остальное считаем (спецификация).
// Матч: { id, n, t, date, club, kind, stage, g, a, b, ga, gb, pw }
//   n: порядковый номер для хронологии; t: турнир; kind: club | league | cl | battle;
//   stage: group | qf | sf | 3rd | f | b; g: буква группы; pw: победитель по пенальти (id игрока) при ничьей в плей-офф.

export const STAGES = { group: "Группа", r32: "1/16 финала", r16: "1/8 финала", qf: "1/4 финала", sf: "1/2 финала", "3rd": "Матч за 3-е место", f: "Финал", b: "Битва чемпионов" };

export function plays(m, pid) {
  return m.a === pid || m.b === pid;
}

export function opp(m, pid) {
  return m.a === pid ? m.b : m.a;
}

// Голы игрока и соперника в матче.
export function goals(m, pid) {
  return m.a === pid ? [m.ga, m.gb] : [m.gb, m.ga];
}

// Итог для статистики и Эло: w, d, l. Пенальти не меняют ничью.
export function result(m, pid) {
  const [f, a] = goals(m, pid);
  return f > a ? "w" : f < a ? "l" : "d";
}

// Кто прошёл дальше: победитель по счёту или по пенальти. Ничья в группе: null.
export function winner(m) {
  if (m.ga > m.gb) return m.a;
  if (m.gb > m.ga) return m.b;
  return m.pw || null;
}

export function loser(m) {
  const w = winner(m);
  return w ? opp(m, w) : null;
}

// Хронология: по дате, внутри дня по порядковому номеру.
export function byTime(x, y) {
  return x.date < y.date ? -1 : x.date > y.date ? 1 : x.n - y.n;
}

export function scoreText(m) {
  const s = m.ga + ":" + m.gb;
  if (m.ga === m.gb && m.pw) return s + " (пен.)";
  return s;
}
