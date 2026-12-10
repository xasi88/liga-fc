// Лига FC: служба работы без сети (0.6.0). Приложение ставится на телефон и открывается без связи.
// Правило: сначала сеть (человек сразу видит новую версию), нет сети: сохранённая копия.
// Хранилище копий общее у всех приложений адреса xasi88.github.io: трогаем только своё, имя с «liga-fc-».

const IMYA = "liga-fc-v1";
const KOREN = new URL(self.registration.scope).pathname;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("liga-fc-") && k !== IMYA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Сохранить ответ. У файла с номером версии (?v=) прежние номера убрать, чтобы копии не копились.
async function sohranit(req, resp) {
  const c = await caches.open(IMYA);
  const u = new URL(req.url);
  if (u.search) {
    for (const k of await c.keys()) {
      const x = new URL(k.url);
      if (x.pathname === u.pathname && x.search !== u.search) await c.delete(k);
    }
  }
  await c.put(req, resp);
}

self.addEventListener("fetch", (e) => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith(KOREN)) return;
  // Страница: одна на все адреса (?inv=, ?proba), копию держим без хвоста адреса.
  const klyuch = r.mode === "navigate" ? new Request(KOREN) : r;
  e.respondWith(
    fetch(r, r.mode === "navigate" ? undefined : { cache: "no-cache" })
      .then((resp) => {
        if (resp.ok && resp.type === "basic") e.waitUntil(sohranit(klyuch, resp.clone()).catch(() => {}));
        return resp;
      })
      .catch(() => caches.open(IMYA).then((c) => c.match(klyuch)).then((x) => x || Response.error())),
  );
});
