/* Nexus — service worker do projeto final.
   Rede primeiro, cache como reserva offline. Ao alterar arquivos do app,
   incremente a versão do cache. */
const CACHE = 'nexus-app-v11';
const ARQUIVOS = [
  "./",
  "./index.html",
  "./nexus.css",
  "./hoje.css",
  "./calendario.css",
  "./tarefas.css",
  "./treinos.css",
  "./investimentos.css",
  "./mercado.css",
  "./tema.js",
  "./nexus.js",
  "./manifest.json",
  "./icon.svg"
];
const TEMPO_LIMITE_MS = 4000;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ARQUIVOS.map((a) => c.add(new Request(a, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function redeOuCache(req) {
  const rede = fetch(req, { cache: 'no-cache' }).then((resp) => {
    if (resp && resp.ok) {
      const copia = resp.clone();
      caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {});
    }
    return resp;
  });
  rede.catch(() => {});
  try {
    return await Promise.race([
      rede,
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), TEMPO_LIMITE_MS)),
    ]);
  } catch (err) {
    const guardado = await caches.match(req, { ignoreSearch: true });
    return guardado || rede;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(redeOuCache(req));
});
