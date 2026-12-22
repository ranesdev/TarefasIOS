/* Nexus — service worker único da raiz (shell etapa 2, sem iframe).
   Rede primeiro, cache como reserva offline. Ao alterar arquivos do app,
   incremente a versão do cache. */
const CACHE = 'nexus-app-v9';
const ARQUIVOS = [
  './', './index.html', './home.css', './home.js', './abas.js', './shell.js',
  './js/raiz.js', './js/common.js', './css/modulo.css', './nexus-theme.css',
  './manifest.json', './icon.svg',
  './tarefas/index.html', './tarefas/tarefas.css', './tarefas/script.js',
  './treinos/index.html', './treinos/treinos.css', './treinos/treinos.js',
  './investimentos/index.html', './investimentos/leipzig.css',
  './investimentos/leipzig.js', './investimentos/secoes.js',
  './mercado/index.html', './mercado/mercado.css', './mercado/mercado.js',
  './calendario/index.html', './calendario/calendario.css', './calendario/calendario.js'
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
