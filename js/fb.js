// Firebase без библиотеки: вход и база через REST, как в Рамбургере (js/live.js).
// Вход: анонимный аккаунт Firebase. Ключ обновления хранится в localStorage телефона:
// по нему роль узнаёт этот же человек при следующем открытии.
// Работает в браузере и в Node (тесты, скрипты): нужен только fetch.

import { FIREBASE } from "./firebase-config.js?v=4a4fc587";

const KEY = FIREBASE.apiKey;
const BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents`;
const STORE = "liga-fc-auth";

let auth = null; // { uid, idToken, refresh, until }

// В Node 25 localStorage есть, но без файла не работает: тогда держим в памяти.
const mem = new Map();
export const LS = (() => { try { return typeof localStorage.getItem === "function" ? localStorage : null; } catch { return null; } })();
const store = {
  get: (k) => (LS ? LS.getItem(k) : mem.get(k) ?? null),
  set: (k, v) => (LS ? LS.setItem(k, v) : mem.set(k, v)),
};

async function post(url, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || "HTTP " + r.status);
  return j;
}

function keep(uid, idToken, refresh, sec) {
  auth = { uid, idToken, refresh, until: Date.now() + (Number(sec) - 60) * 1000 };
  store.set(STORE, JSON.stringify({ uid, refresh }));
  return auth;
}

// Уже входил на этом телефоне: вернуть аккаунт. Не входил: null (новый аккаунт не создаём).
export async function vhodBylo() {
  if (auth && auth.until > Date.now()) return auth;
  const s = JSON.parse(store.get(STORE) || "null");
  if (!s || !s.refresh) return null;
  let j;
  try {
    j = await post(`https://securetoken.googleapis.com/v1/token?key=${KEY}`, { grant_type: "refresh_token", refresh_token: s.refresh });
  } catch (e) {
    // Ключ мёртвый (аккаунт удалён или ключ отозван): забыть его, человек войдёт заново по ссылке.
    if (/USER_NOT_FOUND|INVALID_REFRESH_TOKEN|TOKEN_EXPIRED|USER_DISABLED/.test(e.message)) { store.set(STORE, "null"); auth = null; return null; }
    throw e;
  }
  return keep(j.user_id, j.id_token, j.refresh_token, j.expires_in);
}

// Ключ входа как строка (0.5.6): его копия лежит в облаке Telegram (js/oblako.js),
// чтобы роль шла за аккаунтом Telegram на любое устройство.
export const klyuchVhoda = () => { const v = store.get(STORE); return v && v !== "null" ? v : null; };
export function postavitKlyuch(v) { store.set(STORE, v); auth = null; }

// Вход с созданием аккаунта, если его ещё нет.
export async function vhod() {
  const a = await vhodBylo();
  if (a) return a;
  const j = await post(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`, { returnSecureToken: true });
  return keep(j.localId, j.idToken, j.refreshToken, j.expiresIn);
}

export const uid = () => (auth ? auth.uid : null);

// Значение Firestore в обычное и обратно.
export function izFs(v) {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(izFs);
  if ("mapValue" in v) return polya(v.mapValue.fields);
  return null;
}
export const polya = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, izFs(v)]));

export function vFs(x) {
  if (x === null || x === undefined) return { nullValue: null };
  if (typeof x === "boolean") return { booleanValue: x };
  if (typeof x === "number") return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (typeof x === "string") return { stringValue: x };
  if (x instanceof Date) return { timestampValue: x.toISOString() };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(vFs) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).map(([k, v]) => [k, vFs(v)])) } };
}

const idOf = (name) => name.slice(name.lastIndexOf("/") + 1);

// Документы коллекции, изменённые позже since (строка времени ISO). since пустой: все.
// Каждый документ получает поле upd при записи (время сервера), по нему и идёт догрузка.
export async function izmeneniya(col, since) {
  const q = { from: [{ collectionId: col }] };
  if (since) q.where = { fieldFilter: { field: { fieldPath: "upd" }, op: "GREATER_THAN", value: { timestampValue: since } } };
  const token = auth && auth.until > Date.now() ? auth.idToken : null;
  const res = await post(`${BASE}:runQuery?key=${KEY}`, { structuredQuery: q }, token);
  // _t: время последней записи документа. По нему правка целого списка матчей проверяет,
  // что за это время турнир не менял никто другой.
  return res.filter((r) => r.document).map((r) => ({ id: idOf(r.document.name), ...polya(r.document.fields), _t: r.document.updateTime }));
}

// Один документ или null.
export async function doc(path) {
  // Вход живёт час: устарел, берём новый по ключу обновления.
  if (auth && auth.until <= Date.now()) await vhodBylo().catch(() => {});
  const headers = auth ? { Authorization: "Bearer " + auth.idToken } : {};
  const r = await fetch(`${BASE}/${path}?key=${KEY}`, { headers });
  if (r.status === 404) return null;
  const j = await r.json();
  if (!r.ok) throw new Error((j.error && j.error.message) || "HTTP " + r.status);
  return { id: idOf(j.name), ...polya(j.fields) };
}

// Убрать документ. Вход не обязателен: правила решают, кому можно (перенос входа, js/perenos.js).
export async function udalit(path) {
  const headers = auth && auth.until > Date.now() ? { Authorization: "Bearer " + auth.idToken } : {};
  const r = await fetch(`${BASE}/${path}?key=${KEY}`, { method: "DELETE", headers });
  if (!r.ok) throw new Error("HTTP " + r.status);
}

// Запись нескольких документов разом: всё или ничего.
// ops: [{ path, data, est, t, chast, dob }]:
//   est false: документа не должно быть, true: должен быть;
//   t: время записи документа (_t), с которым мы его читали: изменён кем-то ещё, запись отклоняется;
//   chast: true: записать только поля из data, остальные не трогать;
//   dob: { поле: [значения] }: добавить в конец списка, не переписывая его (матч в турнир).
// Каждому документу ставится upd = время сервера.
export function zapisi(ops) {
  const name = (p) => `projects/${FIREBASE.projectId}/databases/(default)/documents/${p}`;
  return ops.map((o) => {
    const fields = o.data ? vFs(o.data).mapValue.fields : {};
    const w = { update: { name: name(o.path), fields }, updateTransforms: [] };
    if (o.chast || o.dob) w.updateMask = { fieldPaths: Object.keys(fields) };
    for (const [f, vals] of Object.entries(o.dob || {})) w.updateTransforms.push({ fieldPath: f, appendMissingElements: { values: vals.map(vFs) } });
    w.updateTransforms.push({ fieldPath: "upd", setToServerValue: "REQUEST_TIME" });
    if (o.t) w.currentDocument = { updateTime: o.t };
    else if (o.est !== undefined) w.currentDocument = { exists: o.est };
    return w;
  });
}

// Вход живёт час (0.5.5): приложение открыто дольше, перед записью берём новый по ключу обновления.
// Пробная лига (1.0.0): запись идёт в память вкладки, а не в базу (js/proba-baza.js).
let podmena = null;
export const podmenitZapis = (fn) => { podmena = fn; };

export async function zapis(ops) {
  if (podmena) return podmena(ops);
  if (!auth) throw new Error("нет входа");
  const a = await vhodBylo();
  if (!a) throw new Error("нет входа");
  return post(`${BASE}:commit?key=${KEY}`, { writes: zapisi(ops) }, a.idToken);
}
