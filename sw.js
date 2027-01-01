/* cache: 'reload' : toujours reprendre les fichiers du site, jamais une copie périmée du navigateur. */
/* Garde les fichiers de l'application pour l'usage hors connexion. Aucune donnée d'élève ne passe ici. */
const V = 'nteacher-5e6479310342', F = ["app.css","assets/LICENCE-POLICE.txt","assets/atkinson-next.woff2","assets/logo-petit.png","assets/logo.png","icone-180.png","icone-192.png","icone-512.png","index.html","js/adaptations.js","js/annee.js","js/app.js","js/cadre.js","js/carnet-noyau.js","js/carnet.js","js/depuisdf.js","js/donnees.js","js/eleves.js","js/icones.js","js/import.js","js/menus.js","js/nconnect.js","js/noyau.js","js/sauve.js","js/suggestions.js","js/vues.js","manifest.webmanifest"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.indexOf('nteacher-') === 0 && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
