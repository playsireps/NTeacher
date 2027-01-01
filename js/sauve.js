/* Sauvegarde régulière, sur le modèle d'EPPCS, et copies de secours sur l'appareil.
   Sur ordinateur (Chrome, Edge), l'application écrit seule dans le dossier choisi. Sur iPad, le navigateur l'interdit : l'accueil la propose.
   Fichiers et copies sont le coffre déjà chiffré : rien ne s'ouvre sans le code. */
{
const F = NT.O, e = NT.esc, btn = F.btn, $ = i => document.getElementById(i), D = () => NT.d, MAX = 8, JOURS = 30;
const S = NT.S = {};
S.FREQ = [[7, 'Chaque semaine'], [14, 'Toutes les 2 semaines'], [30, 'Chaque mois'], [0, 'Jamais']];
/* Empreinte du contenu utile : sert à ne rien demander quand rien n'a changé. */
S.emp = d => { const o = NT.validerEtat(JSON.parse(JSON.stringify(d))); ['journal', 'sauve', 'svF', 'svH', 'rappel'].forEach(k => delete o[k]); const t = JSON.stringify(o); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h; };
S.jours = (d, j) => (d.sauve ? Math.round((NT.jour(j) - NT.jour(d.sauve)) / 864e5) : null);
S.due = (d, j) => { if (!d || d.demo || !d.svF || !d.classes.length) return false; const n = S.jours(d, j); return n === null || n < 0 || (n >= d.svF && S.emp(d) !== d.svH); };
const auj = () => NT.iso(new Date()), nom = () => 'NTeacher-sauvegarde-' + auj() + '.txt';
S.quand = () => { const n = S.jours(D(), auj()); return n === null ? 'Aucune sauvegarde pour le moment.' : 'Dernière sauvegarde : ' + (n === 0 ? 'aujourd’hui' : n === 1 ? 'hier' : NT.dateLongue(D().sauve)) + '.'; };

/* --- Petites bases locales : le dossier choisi et les copies --- */
const base = (n, t) => new Promise((ok, non) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => r.result.createObjectStore(t, t === 'copies' ? { keyPath: 'id', autoIncrement: true } : undefined); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
const faire = (n, t, mode, f) => base(n, t).then(b => new Promise((ok, non) => { const x = b.transaction(t, mode), q = f(x.objectStore(t)); x.oncomplete = () => { b.close(); ok(q && q.result); }; x.onerror = x.onabort = () => { b.close(); non(x.error); }; }));
const dos = (mode, f) => faire('nteacher-dossier', 'd', mode, f), cop = (mode, f) => faire('nteacher-secours', 'copies', mode, f);
S.dossier = () => dos('readonly', o => o.get('dossier')).then(d => d || null, () => null);
S.copies = () => cop('readonly', o => o.getAll()).then(l => l.reverse(), () => []);
S.vider = () => Promise.all([cop('readwrite', o => o.clear()).catch(() => {}), dos('readwrite', o => o.clear()).catch(() => {})]);

/* Garde une copie du coffre chiffré. Répond true si elle existe bien. */
S.garder = (txt, pourquoi, d) => { if (!txt || !d || d.demo || !d.classes.length) return Promise.resolve(false); return S.copies().then(l => { if (l[0] && l[0].d === txt) return true; const el = d.classes.reduce((a, c) => a + c.eleves.length, 0), n = Date.now(); return cop('readwrite', o => { o.add({ le: n, v: NT.VERSION, p: pourquoi, c: d.classes.length, e: el, d: txt }); l.forEach((x, i) => { if (i >= MAX - 1 || n - x.le > JOURS * 864e5) o.delete(x.id); }); }).then(() => true); }).catch(() => false); };
/* À l'ouverture : les données telles qu'elles étaient, une fois par jour et avant chaque nouvelle version. */
S.ouverture = (txt, d) => S.copies().then(l => { const z = l[0]; if (!z || z.v !== NT.VERSION) return S.garder(txt, z ? 'avant la mise à jour' : 'première copie', d); if (NT.iso(new Date(z.le)) !== auj()) return S.garder(txt, 'copie du jour', d); return true; });
/* Au démarrage : les copies suivent la même règle d'effacement que les données. */
S.menage = () => S.copies().then(l => { const v = l.filter(x => NT.coffre.perime(x.d, +NT.r.purge, Date.now())); return v.length ? cop('readwrite', o => { v.forEach(x => o.delete(x.id)); }) : 0; }).catch(() => {});
const quandL = t => { const d = new Date(t); return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' à ' + NT.heure(d.toTimeString().slice(0, 5)); };
const sel = t => { try { return JSON.parse(t).s; } catch (x) { return ''; } };

/* --- Affichage --- */
S.accueil = () => { if (!NT.cle || !S.due(D(), auj())) return ''; const n = S.jours(D(), auj()); return '<section class="etat svA" aria-label="Sauvegarde"><p><b>Sauvegarde à faire</b>' + (n === null ? 'Aucune pour le moment' : n === 1 ? 'Dernière hier' : 'Dernière il y a ' + n + ' jours') + '</p><div class="acts">' + btn('svFaire', 'Enregistrer', 'plein') + '<a class="b nu" href="#partager">Régler</a></div></section>'; };
S.page = () => '<section id="sv"><h2>Sauvegarde</h2>' + (NT.cle ? '<p><b>' + e(S.quand()) + '</b></p><div class="acts">' + btn('svFaire', 'Sauvegarder maintenant', 'plein') + '</div><fieldset><legend>Me la proposer</legend><div class="seg lar">' + S.FREQ.map(f => btn('svFreq', f[1], '', String(f[0]), 'id="sv-' + f[0] + '" aria-pressed="' + (D().svF === f[0]) + '"')).join('') + '</div></fieldset><div id="sv-d"></div><p class="note">Le fichier contient toutes vos données et ne s’ouvre qu’avec votre code actuel. Rangez-le hors de cet appareil, dans un espace autorisé par votre établissement.</p><details><summary>Copier la sauvegarde en texte</summary>' + (NT.ui.sauv ? F.ch('z-c', 'Sauvegarde', F.zone('z-c', NT.ui.sauv, 4, 'readonly')) + btn('copier', 'Copier la sauvegarde', '', 'z-c') : btn('sauver', 'Préparer le texte')) + '</details>' : '<p>Choisissez d’abord un code dans les <a href="#reglages">réglages</a> : une sauvegarde n’est jamais créée en clair.</p>') + '</section>';
S.pageCopies = () => '<section><h2>Copies de secours</h2><p class="note">N’Teacher en garde une par jour d’utilisation et une avant chaque mise à jour : ' + MAX + ' au plus, pendant ' + JOURS + ' jours environ. Elles restent sur cet appareil, chiffrées. Elles servent à revenir en arrière après une erreur, pas à remplacer un fichier de sauvegarde. Un élève supprimé y reste jusqu’à leur effacement.</p><div id="sv-l"></div></section>';
S.apres = () => { const a = $('sv-d'), b = $('sv-l');
  if (a) S.dossier().then(d => { if (!$('sv-d')) return; $('sv-d').innerHTML = !D().svF ? '' : d ? '<p>N’Teacher enregistre seul dans le dossier <b>' + e(d.name || 'choisi') + '</b>, à l’ouverture.</p>' + btn('svStop', 'Ne plus utiliser ce dossier') : window.showDirectoryPicker ? '<p>Choisissez un dossier : N’Teacher y enregistrera seul, à l’ouverture.</p>' + btn('svDossier', 'Choisir un dossier') : '<p>Sur cet appareil, N’Teacher ne peut pas enregistrer un fichier sans vous. Quand c’est le moment, l’accueil affiche « Sauvegarde à faire » : touchez « Enregistrer », puis « Enregistrer dans Fichiers ».</p>'; });
  if (b) S.copies().then(l => { if (!$('sv-l')) return; const s = NT.cle ? sel(NT.stock.lire(NT.K_COFFRE)) : ''; $('sv-l').innerHTML = l.length ? '<ul class="dem svL">' + l.map(x => { const q = quandL(x.le), meme = s && sel(x.d) === s; return '<li><div><b>' + e(q[0].toUpperCase() + q.slice(1)) + '</b><small>' + x.c + (x.c > 1 ? ' classes, ' : ' classe, ') + x.e + (x.e > 1 ? ' élèves, ' : ' élève, ') + e(x.p) + '</small></div>' + (NT.ui.cop === x.id ? '<form data-f="svRep" data-v="' + x.id + '">' + (meme ? '' : F.ch('sv-co', 'Code utilisé ce jour-là', '<input id="sv-co" type="password" autocomplete="off" required>')) + '<p>Tout reviendra à l’état de ce jour. L’état actuel sera gardé dans les copies.</p><p class="err" id="err3" role="alert"></p><button class="b plein" id="sv-ok">Reprendre</button>' + btn('svCop', 'Annuler', 'nu', '0') + '</form>' : btn('svCop', 'Reprendre cette copie', '', String(x.id))) + '</li>'; }).join('') + '</ul>' + F.suppr('svVider', 'x', 'Effacer les copies') : '<p>Aucune copie pour le moment.</p>'; }); };

/* --- Actions --- */
NT.actionsV = (A, G, o) => { const { rendre, dire, erreur, garder, noterJ, fichier, adopter, va } = o;
  const fait = h => { D().sauve = auj(); D().svH = h; noterJ('Sauvegarde chiffrée créée'); return garder(); };
  /* Le texte est lu après la dernière écriture en attente, pour contenir la saisie la plus récente. */
  const texte = () => garder().then(() => NT.stock.lire(NT.K_COFFRE) || '');
  const ecrire = d => { const w = { mode: 'readwrite' }, h = S.emp(D()); let t; return Promise.resolve(d.queryPermission ? d.queryPermission(w) : 'granted').then(p => (p === 'granted' ? p : d.requestPermission(w))).then(p => { if (p !== 'granted') throw new Error('refus'); return texte(); }).then(x => { t = x; return d.getFileHandle(nom(), { create: true }); }).then(f => f.createWritable().then(s => s.write(t).then(() => s.close())).then(() => f.getFile())).then(f => { if (!t || f.size !== new Blob([t]).size) throw new Error('incomplet'); return fait(h); }).then(() => true, () => false); };
  const main = () => { const h = S.emp(D()), ok = () => fait(h).then(() => { rendre(1); dire('Sauvegarde créée. Vérifiez qu’elle est bien rangée.'); }); return texte().then(t => { if (!t) return dire('Sauvegarde impossible sur cet appareil.'); const tel = () => Promise.resolve(fichier(nom(), t)).then(r => (r ? ok() : undefined));
    if (navigator.maxTouchPoints > 1 && navigator.canShare && window.File && !window.claude) { const f = new File([t], nom(), { type: 'text/plain' }); if (navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).then(ok, x => (x && x.name === 'AbortError' ? dire('Sauvegarde annulée') : tel())); } return tel(); }); };
  S.auto = () => { if (!NT.cle || !S.due(D(), auj())) return Promise.resolve(); return S.dossier().then(d => d && ecrire(d).then(r => { if (r) rendre(1); dire(r ? 'Sauvegarde enregistrée dans « ' + (d.name || 'votre dossier') + ' »' : 'Le dossier de sauvegarde n’est pas accessible. Enregistrez depuis l’accueil.'); })); };
  const prendre = (r, pourquoi, t) => { const av = NT.cle && D(), lu = av ? texte() : Promise.resolve(''); return lu.then(x => (av && av.classes.length && !av.demo ? S.garder(x, pourquoi, av) : true)).then(s => { if (!s) throw new Error('copie'); adopter(r); NT.neuf = false; noterJ(t); return garder(); }); };
  Object.assign(A, {
    svFaire: () => { if (navigator.maxTouchPoints > 1 || !window.showDirectoryPicker) return main(); S.dossier().then(d => d ? ecrire(d).then(r => (r ? (rendre(1), dire('Sauvegarde enregistrée dans « ' + (d.name || 'votre dossier') + ' »')) : main())) : main()); },
    svFreq: f => { D().svF = +f; garder(); rendre(1); },
    svDossier: () => { window.showDirectoryPicker({ id: 'nteacher', mode: 'readwrite' }).then(d => ecrire(d).then(r => { if (!r) return dire('Impossible d’écrire dans ce dossier.'); return dos('readwrite', s => s.put(d, 'dossier')).then(() => { rendre(1); dire('Dossier choisi, et première sauvegarde enregistrée'); }); }), () => {}); },
    svStop: () => dos('readwrite', s => s.delete('dossier')).then(() => { rendre(1); dire('Le dossier n’est plus utilisé. Vos fichiers y restent.'); }),
    svCop: i => { NT.ui.cop = +i; S.apres(); }, svVider: () => cop('readwrite', s => s.clear()).then(() => { noterJ('Copies de secours effacées'); garder(); rendre(1); dire('Copies de secours effacées'); })
  });
  Object.assign(G, {
    svRep: id => { const c = $('sv-co') ? $('sv-co').value : null; $('sv-ok').disabled = true; S.copies().then(l => l.filter(x => x.id === +id)[0]).then(x => (c === null ? NT.coffre.ouvrirCle(x.d, NT.cle) : NT.coffre.ouvrir(x.d, c))).then(r => prendre(r, 'avant une reprise', 'Copie de secours reprise').then(() => { NT.ui.cop = 0; dire('Copie reprise'); va('#accueil'); }, () => { $('sv-ok').disabled = false; erreur('err3', 'L’état actuel n’a pas pu être gardé : rien n’a été modifié.'); }), () => { if ($('sv-ok')) { $('sv-ok').disabled = false; erreur('err3', 'Ce code n’ouvre pas cette copie. Rien n’a été modifié.'); } }); },
    restaurer: () => NT.coffre.ouvrir($('w-c').value.trim(), $('w-p').value).then(r => prendre(r, 'avant une restauration', 'Sauvegarde restaurée').then(() => { dire('Sauvegarde restaurée. Son code protège maintenant cet appareil.'); va('#accueil'); }, () => erreur('err2', 'L’état actuel n’a pas pu être gardé : rien n’a été modifié.')), () => erreur('err2', 'Sauvegarde ou code incorrect. Rien n’a été modifié.'))
  });
};
}
