/* Noyau : outils, état, chiffrement, chronomètre. Aucune requête réseau. */
var NT = (typeof window !== 'undefined' ? window : globalThis).NT = {};

/* --- Outils --- */
NT.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
NT.id = () => { const a = new Uint8Array(8); crypto.getRandomValues(a); return Array.from(a, x => ('0' + x.toString(16)).slice(-2)).join(''); };
const deux = n => ('0' + n).slice(-2);
NT.nomE = x => x.nom || x.code;
NT.iso = d => d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
NT.jour = s => { const p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); };
NT.plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
NT.lundi = d => NT.plus(d, -((d.getDay() + 6) % 7));
NT.dateLongue = s => NT.jour(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
NT.heure = h => h.replace(':', ' h ');
NT.texte = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max);
NT.entier = (v, min, max, sinon) => { const n = parseInt(v, 10); return isNaN(n) ? sinon : Math.min(max, Math.max(min, n)); };

/* --- Réglages d'affichage (seule écriture automatique sur l'appareil) --- */
NT.CHOIX = { theme: ['clair', 'sombre'], taille: ['100', '120', '140'], contraste: ['standard', 'renforce'], animations: ['normales', 'reduites'], son: ['oui', 'non'], veille: ['5', '15', '60'], purge: ['30', '90', '365'] };
NT.DEFAUT = { theme: 'clair', taille: '100', contraste: 'standard', animations: 'normales', son: 'oui', veille: '15', purge: '90' };
NT.validerReglages = b => { const r = {}; Object.keys(NT.CHOIX).forEach(k => { const v = b && b[k]; r[k] = NT.CHOIX[k].indexOf(v) >= 0 ? v : NT.DEFAUT[k]; }); return r; };
NT.stock = {
  lire: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  ecrire: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  effacer: k => { try { localStorage.removeItem(k); } catch (e) { /* stockage indisponible */ } }
};
NT.K_REG = 'nteacher.reglages'; NT.K_COFFRE = 'nteacher.coffre';

const JOUR = /^\d{4}-\d\d-\d\d$/;
/* Fin d'année scolaire : prochain 31 août. */
NT.finAnnee = d => (d.getMonth() < 7 || (d.getMonth() === 7 && d.getDate() < 31) ? d.getFullYear() : d.getFullYear() + 1) + '-08-31';

/* --- Chiffrement : PBKDF2-SHA-256 puis AES-GCM 256 --- */
const b64 = u => { let s = ''; u.forEach(x => { s += String.fromCharCode(x); }); return btoa(s); };
const deb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
NT.ITER = 600000;
NT.coffre = {
  possible: () => !!(typeof crypto !== 'undefined' && crypto.subtle),
  cle: (code, sel, iter) => crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey'])
    .then(k => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: iter }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])),
  fermer: (obj, cle, sel, iter) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, cle, new TextEncoder().encode(JSON.stringify(obj)))
      .then(c => JSON.stringify({ f: 'nteacher-coffre-1', i: iter, s: b64(sel), n: b64(iv), c: b64(new Uint8Array(c)), vu: Date.now(), fin: obj.fin || '' }));
  },
  ouvrir: (txt, code) => Promise.resolve().then(() => {
    const e = JSON.parse(txt);
    if (e.f !== 'nteacher-coffre-1' || !(e.i >= 100000 && e.i <= 2000000)) throw new Error('format');
    const sel = deb64(e.s);
    return NT.coffre.cle(code, sel, e.i).then(cle => crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(e.n) }, cle, deb64(e.c))
      .then(d => ({ donnees: NT.validerEtat(JSON.parse(new TextDecoder().decode(d))), cle: cle, sel: sel, iter: e.i })));
  }),
  ouvrirCle: (txt, cle) => Promise.resolve().then(() => { const e = JSON.parse(txt); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(e.n) }, cle, deb64(e.c)).then(d => ({ donnees: NT.validerEtat(JSON.parse(new TextDecoder().decode(d))), cle: cle, sel: deb64(e.s), iter: e.i })); }),
  /* Fichiers échangés : même chiffrement, contenu contrôlé ensuite par le lecteur concerné. */
  ouvrirBrut: (txt, code) => Promise.resolve().then(() => { const e = JSON.parse(txt); if (!(e.i >= 100000 && e.i <= 2000000)) throw new Error('format'); return NT.coffre.cle(code, deb64(e.s), e.i).then(cle => crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(e.n) }, cle, deb64(e.c))).then(d => JSON.parse(new TextDecoder().decode(d))); }),
  perime: (txt, jours, maintenant) => { try { const e = JSON.parse(txt); return maintenant - e.vu > jours * 864e5 || (JOUR.test(e.fin) && NT.iso(new Date(maintenant)) >= e.fin); } catch (e) { return false; } }
};

/* --- Contrôle des données entrantes : seuls les champs connus sont repris --- */
const T = NT.texte, N = NT.entier, liste = (a, max) => (Array.isArray(a) ? a.slice(0, max) : []);
const okId = s => (/^[a-z0-9-]{1,32}$/i.test(s) ? s : NT.id());
NT.validerLecon = l => ({
  id: okId(l.id), titre: T(l.titre, 80) || 'Leçon sans titre', apsa: T(l.apsa, 60),
  je: T(l.je, 200), pour: T(l.pour, 200), sens: T(l.sens, 200), materiel: T(l.materiel, 400),
  temps: liste(l.temps, 12).map(x => ({ nom: T(x && x.nom, 60), min: N(x && x.min, 1, 180, 5) })).filter(x => x.nom)
});
NT.validerFiche = f => ({ id: okId(f.id), titre: T(f.titre, 80) || 'Fiche sans titre', theme: T(f.theme, 40), texte: T(f.texte, 4000) });
NT.validerEtat = b => {
  const e = { v: 3, classes: [], lecons: [], seances: [], evals: [], fiches: [], demandes: [], journal: [], accord: null, vue: { sexe: true, ne: true, cl: true, gr: true, opt: true, inf: true }, adapt: { on: false, types: [] }, rappel: false, demo: false, fin: '', sauve: '', svF: 7, svH: 0 };
  if (NT.K) NT.K.valider(e, b && typeof b === 'object' ? b : {});
  if (NT.C) { NT.C.valider(e, {}); NT.X.valider(e, {}); }
  if (!b || typeof b !== 'object') return e;
  if (b.adapt && b.adapt.on === true) e.adapt = { on: true, types: liste(b.adapt.types, 20).map(t => ({ id: okId(t.id), nom: T(t.nom, 40) || 'Adaptation', ico: /^(reglage|sansimpact|jauge|oeil|sifflet|pause|marche|duo)$/.test(t.ico) ? t.ico : 'reglage' })) };
  Object.keys(e.vue).forEach(k => { if (b.vue && b.vue[k] === false) e.vue[k] = false; });
  e.demo = b.demo === true; e.rappel = b.rappel === true; e.fin = JOUR.test(b.fin) ? b.fin : ''; e.sauve = JOUR.test(b.sauve) ? b.sauve : ''; e.svF = [0, 7, 14, 30].indexOf(b.svF) >= 0 ? b.svF : 7; e.svH = typeof b.svH === 'number' ? b.svH : 0;
  if (b.accord && T(b.accord.resp, 120) && JOUR.test(b.accord.le)) e.accord = { resp: T(b.accord.resp, 120), dpo: T(b.accord.dpo, 160), base: T(b.accord.base, 200), le: b.accord.le };
  e.demandes = liste(b.demandes, 200).filter(x => JOUR.test(x.recue)).map(x => ({ id: okId(x.id), type: T(x.type, 40), recue: x.recue, faite: JOUR.test(x.faite) ? x.faite : '' }));
  e.journal = liste(b.journal, 200).map(x => ({ le: T(x.le, 20), quoi: T(x.quoi, 120) }));
  e.classes = liste(b.classes, 40).map(c => ({
    id: okId(c.id), nom: T(c.nom, 40) || 'Classe', ton: NT.K ? NT.K.vTon(c.ton) : '', ico: NT.K ? NT.K.vIco(c.ico) : '', demo: c.demo === true, ong: T(c.ong, 32), cache: liste(c.cache, 60).map(okId), groupes: liste(c.groupes, 20).map(g => liste(g, 60).map(okId)),
    eleves: liste(c.eleves, 60).map(x => ({ id: okId(x.id), code: T(x.code, 12), nom: T(x.nom, 60),
      sexe: x.sexe === 'F' || x.sexe === 'M' ? x.sexe : '', ne: /^\d{4}(-\d\d-\d\d)?$/.test(x.ne) ? x.ne : '', cl: T(x.cl, 40), gr: T(x.gr, 40),
      opt: liste(x.opt, 12).map(o => T(o, 40)).filter(Boolean), inf: liste(x.inf, 12).map(o => ({ k: T(o && o.k, 40), v: T(o && o.v, 80) })).filter(o => o.k && o.v),
      ad: liste(x.ad, 10).filter(a => a && JOUR.test(a.du) && JOUR.test(a.au) && a.au >= a.du).map(a => ({ id: okId(a.id), t: okId(a.t), src: a.src === 'mot' ? 'mot' : 'certif', du: a.du, au: a.au })) })),
    appels: Object.keys(c.appels || {}).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).reduce((o, d) => {
      o[d] = {}; Object.keys(c.appels[d] || {}).forEach(k => { const s = c.appels[d][k]; if (NT.K ? e.statuts.some(z => z.id === s) : 'par'.indexOf(s) >= 0) o[d][okId(k)] = s; }); return o; }, {})
  }));
  e.lecons = liste(b.lecons, 300).map(NT.validerLecon);
  e.fiches = liste(b.fiches, 300).map(NT.validerFiche);
  e.seances = liste(b.seances, 2000).filter(s => /^\d{4}-\d\d-\d\d$/.test(s.date) && /^\d\d:\d\d$/.test(s.h))
    .map(s => ({ id: okId(s.id), date: s.date, h: s.h, duree: N(s.duree, 15, 240, 55), classe: okId(s.classe), lecon: s.lecon ? okId(s.lecon) : '', cycle: s.cycle ? okId(s.cycle) : '' }));
  e.evals = liste(b.evals, 500).map(v => { const n = {}; Object.keys(v.notes || {}).forEach(k => { if ([0, 1, 2, 3].indexOf(v.notes[k]) >= 0) n[okId(k)] = v.notes[k]; });
    return { id: okId(v.id), classe: okId(v.classe), critere: T(v.critere, 100), apsa: T(v.apsa, 60), cycle: v.cycle ? okId(v.cycle) : '', date: /^\d{4}-\d\d-\d\d$/.test(v.date) ? v.date : NT.iso(new Date()), notes: n }; });
  if (NT.C) { NT.C.valider(e, b); NT.X.valider(e, b); }
  return e;
};

/* --- Élèves : un identifiant aléatoire, un numéro et, seulement si l'enseignant l'ajoute, un nom affiché --- */
NT.eleves = (n, deb) => Array.from({ length: n }, (_, i) => ({ id: NT.id(), code: 'Élève ' + deux((deb || 0) + i + 1), nom: '', sexe: '', ne: '', cl: '', gr: '', opt: [], inf: [], ad: [] }));
NT.eleveSuivant = c => c.eleves.reduce((m, x) => Math.max(m, parseInt(x.code.replace(/\D/g, ''), 10) || 0), 0);
/* Tout ce qui concerne un élève, sans rien révéler des autres (droit d'accès). */
NT.dossier = (d, c, x) => { const P = i => (i && i.pts !== null && i.pts !== undefined ? ' (' + NT.K.signe(i.pts) + ' point)' : ''), S = i => { const s = d.statuts.filter(z => z.id === i)[0]; return s ? s.nom + P(s) : ''; };
  return ['Données enregistrées dans N’Teacher', 'Élève : ' + NT.nomE(x), 'Classe : ' + c.nom, 'Extrait du : ' + NT.iso(new Date())].concat(NT.lignesE ? NT.lignesE(x) : [], ['', 'Présences'])
    .concat(Object.keys(c.appels).sort().filter(j => c.appels[j][x.id]).map(j => j + ' : ' + S(c.appels[j][x.id])), ['', 'Évaluations'],
      d.evals.filter(v => v.classe === c.id).map(v => v.date + ' : ' + (v.apsa ? v.apsa + ', ' : '') + v.critere + ' : ' + NT.DEGRES[v.notes[x.id] === undefined ? 4 : v.notes[x.id]]),
      ['', 'Carnet'], NT.C ? d.cols.filter(k => d.vals[k.id] && d.vals[k.id][x.id] !== undefined).map(k => k.nom + ' : ' + NT.C.aff(k, d.vals[k.id][x.id]) + (k.type === 'icone' ? P(NT.K.it(k, d.vals[k.id][x.id])) : '') + (d.rem[k.id] && d.rem[k.id][x.id] ? ', commentaire : ' + d.rem[k.id][x.id] : '')) : [],
      ['', 'Groupes'], NT.C ? d.cfgs.reduce((a, g) => a.concat(g.mem.filter(m => m.e === x.id).map(m => g.nom + ' : ' + ((g.groupes.filter(y => y.id === m.g)[0] || {}).nom || 'groupe supprimé') + ', depuis le ' + m.du + (m.au ? ' jusqu’au ' + m.au : ''))), []) : [], NT.lignesA ? NT.lignesA(x) : [], ['', 'Ce document contient des données personnelles.']).join('\n'); };
/* CSV pour tableur : point-virgule, et formules neutralisées. */
NT.csv = l => '\ufeff' + l.map(r => r.map(c => { c = String(c == null ? '' : c); if (/^[=+\-@\t]/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"'; }).join(';')).join('\r\n');
NT.unMois = s => { const d = NT.jour(s), n = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate(); return NT.iso(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), n))); };
/* genre : fonction facultative ; les élèves de même valeur sont alors distribués à tour de rôle, donc équilibrés. */
NT.repartir = (ids, nb, alea, genre) => {
  const a = ids.slice(), g = Array.from({ length: nb }, () => []);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((alea || Math.random)() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
  if (genre) { const o = a.map((x, i) => ({ x: x, i: i, k: genre(x) })).sort((p, q) => (p.k < q.k ? -1 : p.k > q.k ? 1 : p.i - q.i)); o.forEach((y, i) => { a[i] = y.x; }); }
  a.forEach((x, i) => g[i % nb].push(x)); return g;
};
NT.bilan = (ev, eleves) => { const b = [0, 0, 0, 0, 0]; eleves.forEach(x => { const n = ev.notes[x.id]; b[n === undefined ? 4 : n]++; }); return b; };

/* --- Partage sans élève : une leçon ou une fiche --- */
NT.enCode = (type, o) => { const d = type === 'lecon' ? NT.validerLecon(o) : NT.validerFiche(o); delete d.id;
  return 'NTEACHER1:' + b64(new TextEncoder().encode(JSON.stringify({ type: type, d: d }))); };
NT.deCode = s => { s = String(s).replace(/\s/g, ''); if (s.indexOf('NTEACHER1:') !== 0 || s.length > 40000) throw new Error('format');
  const o = JSON.parse(new TextDecoder().decode(deb64(s.slice(10))));
  if (o.type === 'lecon') return { type: 'lecons', d: NT.validerLecon(o.d) };
  if (o.type === 'fiche') return { type: 'fiches', d: NT.validerFiche(o.d) };
  throw new Error('format'); };

/* --- Temps --- */
NT.ch = { mode: 'chrono', debut: 0, acquis: 0, marche: false, tours: [], effort: 45, recup: 15, series: 6 };
NT.ecoule = (c, t) => c.acquis + (c.marche ? t - c.debut : 0);
NT.mmss = (ms, dix) => { const d = Math.floor(ms / 100); const s = Math.floor(d / 10); return deux(Math.floor(s / 60)) + ':' + deux(s % 60) + (dix ? ',' + d % 10 : ''); };
/* La dernière récupération est supprimée : la série se termine sur l'effort. */
NT.phase = (c, ms) => {
  const E = c.effort * 1000, R = c.recup * 1000, total = c.series * E + (c.series - 1) * R;
  if (ms >= total) return { nom: 'Terminé', reste: 0, serie: c.series, part: 1, fin: true };
  const k = Math.floor(ms / (E + R)), r = ms - k * (E + R);
  return r < E ? { nom: 'Effort', reste: E - r, serie: k + 1, part: r / E } : { nom: 'Récupération', reste: E + R - r, serie: k + 1, part: (r - E) / R };
};
if (typeof module !== 'undefined') module.exports = NT;
