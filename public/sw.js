// Service worker do Top BR: torna o site instalável como aplicativo.
// Não guarda rankings em cache (os dados mudam a cada coleta): tudo vem da rede.
// Sem internet, abre a última versão da página inicial salva na instalação.
const CACHE = "topbr-v1";
const BASE = new URL("./", self.location).pathname; // "/top-br/" no GitHub Pages

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.add(BASE))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(BASE).then((r) => r || Response.error())),
  );
});
