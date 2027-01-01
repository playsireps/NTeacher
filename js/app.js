/* Démarrage, navigation, actions, verrouillage. */
{
const $ = i => document.getElementById(i), V = NT.V, doc = document.documentElement;
NT.ui = { conf: '', sem: 0, q: '', code: '', quoi: '', sauv: '', vers: 'd', filtre: '', hors: '', src: 'mot', typA: '', filE: '', infoO: false, eq: false, srcL: 'auto' };
NT.imp = null; NT.neuf = false; NT.poser = null;
NT.r = (() => { try { return NT.validerReglages(JSON.parse(NT.stock.lire(NT.K_REG))); } catch (x) { return NT.validerReglages(null); } })();
NT.d = null; NT.cle = null;
let sel = null, iter = 0, ferme = false, page = '', arg = '', dernier = Date.now(), essais = 0, file = Promise.resolve(), projette = false, avant = null;
const par = (l, id) => l.filter(x => x.id === id)[0];
const dire = t => { const p = $('dit'); p.textContent = t; p.className = 'vu'; clearTimeout(dire.t); dire.t = setTimeout(() => { p.className = ''; }, 3500); };

const habiller = () => { doc.className = ['th-' + NT.r.theme, 'ta-' + NT.r.taille, 'co-' + NT.r.contraste, 'an-' + NT.r.animations].join(' '); };
const garder = () => { // écrit seulement si un code protège les données
  NT.change = true;
  if (!NT.cle) return Promise.resolve();
  const d = NT.d, k = NT.cle, s = sel, i = iter;
  file = file.then(() => NT.coffre.fermer(d, k, s, i)).then(t => { if (!NT.stock.ecrire(NT.K_COFFRE, t)) dire('Enregistrement impossible sur cet appareil.'); });
  return file;
};
const rendre = (garde) => {
  brouillon();
  const act = document.activeElement && document.activeElement.id, y = window.pageYOffset;
  const nu = ferme || (NT.neuf && page === 'accueil');
  $('tete').innerHTML = nu ? '' : V.tete(); $('nav').innerHTML = nu ? '' : V.nav({ classe: 'classes', eleve: 'classes', importer: 'classes', carnet: 'classes', onglet: 'classes', nouvonglet: 'classes', colonne: 'classes', nouvcolonne: 'classes', lier: 'classes', config: 'classes', nouvconfig: 'classes', nconnect: 'classes', menuappel: 'classes', icones: 'classes', jeu: 'classes', annee: 'classes', programme: 'classes', apsa: 'classes', seance: 'agenda', lecon: 'concevoir', eval: 'evaluer', fiche: 'ressources' }[page] || page);
  document.body.className = nu ? 'ferme' : 'p-' + page;
  $('vue').innerHTML = ferme ? V.verrou() : nu ? V.bienvenue() : V[page](arg);
  if (garde) { window.scrollTo(0, y); if (act && $(act)) $(act).focus(); }
  const c = document.querySelector('#nav [aria-current]'); if (c && c.parentNode.scrollWidth > c.parentNode.clientWidth) c.parentNode.scrollLeft = c.offsetLeft - 40;
  if (page === 'carnet' && !nu) NT.apresC(); if (page === 'suggestions' && !nu) NT.apresS();
  tic();
};
/* Une leçon ou une fiche en cours de saisie est enregistrée avant de quitter la page ou de verrouiller. */
const brouillon = () => { if (!NT.d) return; const f = document.querySelector('form[data-f=lecon][data-sale],form[data-f=fiche][data-sale]'); if (f) { f.removeAttribute('data-sale'); F[f.dataset.f](f.dataset.v, true); } };
const noterJ = q => { const m = new Date(); NT.d.journal.push({ le: NT.iso(m) + ' ' + m.toTimeString().slice(0, 5), quoi: q }); NT.d.journal = NT.d.journal.slice(-200); };
/* Téléchargement : par la page Claude quand elle le permet, sinon par le navigateur. */
NT.dl = null; if (window.claude && window.claude.use) window.claude.use('downloads').then(x => { NT.dl = x; }, () => {});
const fichier = (nom, txt, quoi) => { const fait = () => { if (quoi) { noterJ(quoi); garder(); } dire('Fichier créé : ' + nom); };
  if (NT.dl) return NT.dl.save({ filename: nom, data: txt }).then(fait, () => dire('Téléchargement annulé ou refusé. Vous pouvez copier le texte.'));
  if (window.claude && window.claude.use) return dire('Téléchargement indisponible ici. Copiez le texte, ou utilisez l’application depuis son dossier.');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); fait(); };
const nomF = s => NT.texte(s, 60).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'export';
NT.installee = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const PAGES = ['accueil'].concat(NT.ESPACES.map(x => x[0]), ['classe', 'seance', 'lecon', 'eval', 'fiche', 'reglages', 'confidentialite', 'conformite', 'adaptations', 'accord', 'importer', 'eleve', 'documents', 'droits', 'journal', 'carnet', 'onglet', 'nouvonglet', 'colonne', 'nouvcolonne', 'lier', 'config', 'nouvconfig', 'nconnect', 'envoyer', 'depuisdf', 'suggestions', 'menuappel', 'icones', 'jeu', 'annee', 'programme', 'apsa']);
const aller = () => {
  const m = /^#([a-z]+)(?:-([a-z0-9_:-]+))?$/i.exec(location.hash) || [];
  if (m[1] === 'suggestions' && page !== 'suggestions') NT.vientDe(page);
  page = PAGES.indexOf(m[1]) >= 0 ? m[1] : 'accueil'; arg = m[2] || '';
  NT.fermerFe(); NT.uC.rev = false; NT.uC.ed = ''; if (page !== 'annee') NT.uC.an = null; if (page !== 'apsa') NT.uC.ap = null; if (page !== 'carnet') NT.uC.ch = {};
  NT.ui.conf = ''; NT.ui.filE = ''; NT.uC.prop = null; NT.uC.pris = ''; if (page !== 'carnet' && page !== 'lier') NT.uC.col = ''; NT.uC.el = ''; NT.uC.aj = false; if (page !== 'nouvcolonne') NT.uC.dernier = {}; if (page !== 'nconnect' && page !== 'envoyer') NT.uC.recu = null; if (page !== 'depuisdf') NT.uD.p = null; NT.ui.sauv = ''; if (page !== 'partager') NT.ui.code = '';
  rendre(); window.scrollTo(0, 0);
  const h = $('vue').querySelector('h1'); document.title = (page === 'accueil' || ferme ? '' : h.textContent + ' – ') + 'N’Teacher';
  if (aller.fait) { $('vue').focus(); window.scrollTo(0, 0); } aller.fait = 1;
};
const va = h => { if (location.hash === h) aller(); else location.hash = h; };

/* Chronomètre */
let audio = null;
const bip = f => { if (NT.r.son !== 'oui' || !audio) return; const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; o.connect(g); g.connect(audio.destination); g.gain.setValueAtTime(.25, audio.currentTime); g.gain.linearRampToValueAtTime(0, audio.currentTime + .4); o.start(); o.stop(audio.currentTime + .4); };
const tic = () => {
  const c = NT.ch, ms = NT.ecoule(c, Date.now()); let t, ph = '', se = '', part = 0, ton = '';
  if (c.mode === 'inter') { const p = NT.phase(c, ms); t = NT.mmss(Math.ceil(p.reste / 1000) * 1000); ph = p.nom; se = 'Série ' + p.serie + ' sur ' + c.series; part = p.part; ton = p.fin ? 'fin' : p.nom === 'Effort' ? 'eff' : 'rec';
    const clef = p.nom + p.serie; if (c.marche && avant && clef !== avant) bip(p.nom === 'Effort' ? 880 : 520); avant = clef;
    if (p.fin && c.marche) { c.acquis = ms; c.marche = false; rendre(1); }
  } else { t = NT.mmss(ms, 1); }
  if ($('gd')) { $('gd').textContent = t; $('ph').textContent = ph; $('se').textContent = se; $('jau').style.width = part * 100 + '%'; $('cadr').className = 'cadr ' + ton; }
  const q = $('tps'); if (q) { q.hidden = !(c.marche && page !== 'animer'); q.textContent = (ph ? ph + ' ' : '') + t; }
  if (projette && $('p-gd')) { $('p-gd').textContent = t; $('p-ph').textContent = ph; $('p-se').textContent = se; $('proj').className = 'proj ' + ton; $('p-go').textContent = c.marche ? 'Pause' : ms ? 'Reprendre' : 'Démarrer'; }
};
setInterval(() => { if (NT.ch.marche) tic(); }, 100);
const projection = on => {
  projette = on; $('tete').inert = $('nav').inert = $('vue').inert = on;
  $('couche').innerHTML = on ? '<div class="proj" id="proj" role="dialog" aria-modal="true" aria-label="Projection du chrono"><p id="p-ph"></p><div id="p-gd"></div><p id="p-se"></p><div class="acts centre">' + NT.btn('go', 'Démarrer', 'clair gros', undefined, 'id="p-go"') + NT.btn('finProj', 'Quitter la projection', 'clair gros', undefined, 'id="p-q"') + '</div></div>' : '';
  if (on) { tic(); $('p-go').focus(); } else if ($('b-pro') || $('code')) ($('b-pro') || $('code')).focus();
};

/* Verrouillage */
const verrouiller = () => { if (!NT.cle) return; brouillon(); const fin = garder(); NT.imp = null; NT.uC.annule = []; NT.uC.prop = NT.uC.recu = null; // la projection du chrono continue : elle ne montre aucune donnée
 
  NT.fermerFe(); NT.uC.rev = false; NT.uC.ch = {}; NT.cle = null; NT.d = null; sel = null; ferme = true; NT.ui.code = NT.ui.sauv = NT.ui.q = ''; $('vue').innerHTML = ''; fin.then(() => { rendre(); if ($('code') && !projette) $('code').focus(); }); };
['pointerdown', 'touchstart', 'keydown'].forEach(x => document.addEventListener(x, () => { dernier = Date.now(); }, true));
const veiller = () => { if (NT.cle && Date.now() - dernier > NT.r.veille * 6e4) verrouiller(); };
setInterval(veiller, 5000); document.addEventListener('visibilitychange', veiller);
NT.simulerInactivite = () => { dernier = 0; veiller(); };

const oter = (k, id) => { NT.d[k] = NT.d[k].filter(x => x.id !== id); };
const maj = t => { NT.neuf = false; NT.ui.conf = ''; garder(); if (t) dire(t); };
const sansDemo = () => { const x = NT.d.classes.filter(c => c.demo).map(c => c.id); x.forEach(i => NT.C.oterClasse(NT.d, i)); NT.d.classes = NT.d.classes.filter(c => !c.demo); ['seances', 'evals'].forEach(k => { NT.d[k] = NT.d[k].filter(s => x.indexOf(s.classe) < 0); }); NT.d.demo = false; };
const A = {
  demander: v => { NT.ui.conf = v.replace('|', ''); rendre(1); }, annuler: () => { NT.ui.conf = ''; rendre(1); },
  supClasse: id => { noterJ('Classe supprimée'); NT.C.oterClasse(NT.d, id); NT.uC.annule = []; oter('classes', id); ['seances', 'evals'].forEach(k => { NT.d[k] = NT.d[k].filter(x => x.classe !== id); }); maj('Classe, séances et évaluations supprimées'); va('#classes'); },
  supSeance: id => { oter('seances', id); maj('Séance supprimée'); va('#agenda'); },
  supLecon: id => { oter('lecons', id); NT.d.seances.forEach(s => { if (s.lecon === id) s.lecon = ''; }); maj('Leçon supprimée'); va('#concevoir'); },
  supEval: id => { oter('evals', id); maj('Évaluation supprimée'); va('#evaluer'); }, supFiche: id => { oter('fiches', id); maj('Fiche supprimée'); va('#ressources'); },
  toutEffacer: () => { NT.cle = null; NT.imp = null; NT.change = false; file = file.then(() => { NT.stock.effacer(NT.K_COFFRE); NT.stock.effacer(NT.K_REG); NT.r = NT.validerReglages(null); NT.d = NT.validerEtat(null); NT.neuf = true; ferme = false; NT.ui.conf = ''; habiller(); dire('Données et réglages effacés'); va('#accueil'); }); },
  pointer: v => { const [c, d, x, p] = v.split('|'), a = par(NT.d.classes, c).appels, j = a[d] || (a[d] = {}); if (j[x] === p) delete j[x]; else j[x] = p; maj(); rendre(1); },
  tousP: v => { const [c, d] = v.split('|'), k = par(NT.d.classes, c); k.appels[d] = k.appels[d] || {}; NT.vus(k).forEach(x => { if (!k.appels[d][x.id]) k.appels[d][x.id] = 'p'; }); maj(); rendre(1); },
  noter: v => { const [id, x, n] = v.split('|'), ev = par(NT.d.evals, id); if (ev.notes[x] === +n) delete ev.notes[x]; else ev.notes[x] = +n; maj(); rendre(1); },
  sem: v => { NT.ui.sem = +v ? NT.ui.sem + +v : 0; rendre(1); },
  nouvLecon: () => { const l = NT.validerLecon({ id: NT.id(), titre: 'Nouvelle leçon' }); NT.d.lecons.push(l); maj(); va('#lecon-' + l.id); },
  nouvFiche: () => { const f = NT.validerFiche({ id: NT.id(), titre: 'Nouvelle fiche' }); NT.d.fiches.push(f); maj(); va('#fiche-' + f.id); },
  mode: v => { NT.ch.mode = v; A.zero(); },
  go: () => { const c = NT.ch, t = Date.now(); try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (x) { audio = null; }
    if (c.marche) { c.acquis = NT.ecoule(c, t); c.marche = false; } else { if (c.mode === 'inter' && NT.phase(c, c.acquis).fin) c.acquis = 0; c.debut = t; c.marche = true; if (!c.acquis) bip(880); }
    if (projette) { tic(); if ($('b-go')) { $('b-go').textContent = c.marche ? 'Pause' : 'Reprendre'; } } else rendre(1); },
  tour: () => { const c = NT.ch; if (c.marche) { c.tours.push(NT.ecoule(c, Date.now())); rendre(1); } },
  zero: () => { const c = NT.ch; c.marche = false; c.acquis = 0; c.tours = []; avant = null; rendre(1); },
  pre: v => { const p = v.split('|'); NT.ch.effort = +p[0]; NT.ch.recup = +p[1]; NT.ch.series = +p[2]; A.zero(); },
  projeter: () => projection(true), finProj: () => projection(false),
  coder: v => { brouillon(); const p = v.split('|'); NT.ui.quoi = v; NT.ui.code = NT.enCode(p[0], par(NT.d[p[0] + 's'], p[1])); if (page === 'partager') rendre(1); else va('#partager'); },
  copier: id => { const z = $(id); z.focus(); z.select(); const ok = () => dire('Copié'), non = () => dire('Texte sélectionné : copiez-le avec votre appareil'); if (navigator.clipboard) navigator.clipboard.writeText(z.value).then(ok, non); else if (document.execCommand('copy')) ok(); else non(); },
  sauver: () => garder().then(() => { NT.ui.sauv = NT.stock.lire(NT.K_COFFRE) || ''; NT.d.sauve = NT.iso(new Date()); noterJ('Sauvegarde chiffrée créée'); garder(); rendre(1); }),
  sauvFichier: () => fichier('NTeacher-sauvegarde-' + NT.iso(new Date()) + '.txt', NT.ui.sauv),
  regler: v => { const p = v.split('|'); NT.r[p[0]] = p[1]; NT.r = NT.validerReglages(NT.r); NT.stock.ecrire(NT.K_REG, JSON.stringify(NT.r)); habiller(); rendre(1); },
  srcA: v => { NT.ui.typA = val('ad-t'); const d = val('ad-du'); NT.ui.src = v; rendre(1); $('ad-du').value = d; },
  supA: v => { const p = v.split('_'); NT.d.classes.forEach(c => { const x = par(c.eleves, p[0]); if (x) x.ad = x.ad.filter(a => a.id !== p[1]); }); maj('Adaptation supprimée'); rendre(1); },
  supTypeA: id => { NT.d.adapt.types = NT.d.adapt.types.filter(t => t.id !== id); NT.d.classes.forEach(c => c.eleves.forEach(x => { x.ad = x.ad.filter(a => a.t !== id); })); maj('Type supprimé, avec ses adaptations'); rendre(1); },
  couperA: () => { NT.d.adapt = { on: false, types: [] }; NT.d.classes.forEach(c => c.eleves.forEach(x => { x.ad = []; })); noterJ('Adaptations désactivées et effacées'); maj('Adaptations effacées'); rendre(); },
  essayer: () => { NT.neuf = false; NT.d = NT.exemples(); aller(); }, quitterEssai: () => { NT.neuf = true; NT.change = false; NT.d = NT.validerEtat(null); va('#accueil'); },
  rappelVu: () => { NT.d.rappel = true; maj(); rendre(1); },
  installer: () => { const p = NT.poser; if (!p) return; NT.poser = null; p.prompt(); p.userChoice.then(() => rendre(1)); },
  viderDemo: () => { sansDemo(); maj('Classes d’exemple retirées'); rendre(); },
  retirerAccord: () => { NT.d.accord = null; noterJ('Accord retiré'); maj('Accord retiré'); va('#accord'); },
  imAnnuler: () => { NT.imp = null; rendre(); }, imSource: v => { NT.ui.srcL = v; const x = val('m-tx'); rendre(1); $('m-tx').value = x; },
  imRetour: () => { if (NT.imp.etape === 3) NT.imp.etape = 2; else NT.imp = null; rendre(); window.scrollTo(0, 0); }, imVerifier: () => { NT.imp.etape = 3; rendre(); window.scrollTo(0, 0); },
  imTout: () => { const m = NT.imp; m.map = m.map.map((k, j) => (k || NT.listes.interdite(m.titres[j]) ? k : 'inf')); rendre(1); },
  voirE: k => { NT.d.vue[k] = !NT.d.vue[k]; NT.ui.infoO = true; maj(); rendre(1); },
  supEleve: id => { let c; NT.d.classes.forEach(k => { if (par(k.eleves, id)) c = k; }); c.eleves = c.eleves.filter(x => x.id !== id); NT.C.oterEleve(NT.d, id); NT.uC.annule = []; Object.keys(c.appels).forEach(j => delete c.appels[j][id]); NT.d.evals.forEach(v => delete v.notes[id]); noterJ('Données d’un élève supprimées'); maj('Élève supprimé, avec ses présences et ses évaluations'); if (location.hash.indexOf('#carnet-') === 0) { NT.uC.el = ''; rendre(1); } else va('#classe-' + c.id); },
  dossier: id => NT.d.classes.forEach(c => { const x = par(c.eleves, id); if (x) fichier('Donnees-' + nomF(NT.nomE(x)) + '.txt', NT.dossier(NT.d, c, x), 'Données d’un élève extraites'); }),
  csvClasse: id => { const c = par(NT.d.classes, id), j = Object.keys(c.appels).sort(), inf = c.eleves.some(x => NT.texteE(x).length); fichier(nomF(c.nom) + '-appels.csv', NT.csv([['Élève', 'Groupes'].concat(inf ? ['Informations affichées'] : [], j)].concat(c.eleves.map(x => [NT.nomE(x), NT.C.groupesE(x.id, NT.iso(new Date())).join(' ; ')].concat(inf ? [NT.texteE(x).join(' · ')] : [], j.map(d => NT.K.nomS(c.appels[d][x.id])))))), 'Export des appels d’une classe'); },
  csvEval: id => { const v = par(NT.d.evals, id), c = par(NT.d.classes, v.classe); fichier(nomF(c.nom + ' ' + v.critere) + '.csv', NT.csv([['Élève', v.critere]].concat(c.eleves.map(x => [NT.nomE(x), NT.DEGRES[v.notes[x.id] === undefined ? 4 : v.notes[x.id]]]))), 'Export d’une évaluation'); },
  docFichier: k => fichier('NTeacher-' + k + '.txt', $('doc').value), demFaite: id => { par(NT.d.demandes, id).faite = NT.iso(new Date()); maj('Demande traitée'); rendre(1); }, supDem: id => { oter('demandes', id); maj('Demande supprimée'); rendre(1); },
  vers: v => { NT.ui.vers = v; rendre(1); }, filtrer: v => { NT.ui.filtre = v; rendre(1); }, verrouiller: verrouiller
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v); });
$('saut').addEventListener('click', ev => { ev.preventDefault(); $('vue').focus(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { if (projette) projection(false); else NT.fermerFe(1); } });
const lireListe = p => p.then(l => { if (!l.length) throw new Error('Ce tableau est vide.'); NT.imp = NT.listes.analyser(l, NT.ui.srcL); rendre(); window.scrollTo(0, 0); }).catch(x => { if ($('err')) $('err').textContent = x.message; });
document.addEventListener('change', ev => { if (NT.changeC(ev)) return; const c = ev.target, f = c.files && c.files[0];
  if (c.id === 'm-fi' && f) { if (f.size > 5e6) return erreur('err', 'Ce fichier dépasse 5 Mo.'); 
    const x = new FileReader(); x.onload = () => lireListe(Promise.resolve().then(() => (/\.(xlsx|ods)$/i.test(f.name) ? NT.listes.classeur(x.result) : /\.xls$/i.test(f.name) ? NT.listes.xls(x.result) : NT.listes.tableau(NT.listes.decoder(x.result))))); x.onerror = () => erreur('err', 'Ce fichier n’a pas pu être lu.'); x.readAsArrayBuffer(f); }
  if (c.id === 'w-f' && f) { const x = new FileReader(); x.onload = () => { $('w-c').value = x.result; }; x.readAsText(f); }
  const m = NT.imp, D = c.dataset;
  if (c.id === 'fil') { NT.ui.filE = c.value; rendre(1); }
  if (m && D.im === 'tete') { m.tete = +c.value; NT.listes.titrer(m); rendre(1); } else if (m && D.im) { m[D.im] = c.value; m.noms = {}; m.offC = {}; rendre(1); }
  if (m && D.mc !== undefined) { const k = c.value, seul = { np: ['np', 'nom', 'prenom'], nom: ['nom', 'np'], prenom: ['prenom', 'np'], ne: ['ne', 'an'], an: ['ne', 'an'] }[k] || (NT.listes.MULTI.indexOf(k) < 0 ? [k] : []); m.map = m.map.map((x, j) => (j === +D.mc ? k : seul.indexOf(x) >= 0 ? '' : x)); rendre(1); }
  if (m && D.mk !== undefined) { m.offC[D.mk] = !c.checked; rendre(1); } if (m && D.ml !== undefined) { m.off[D.ml] = !c.checked; rendre(1); } if (m && D.mn !== undefined) { m.noms[D.mn] = c.value; } });
window.addEventListener('beforeunload', ev => { if (NT.change && !NT.cle && NT.d && !NT.d.demo) { ev.preventDefault(); ev.returnValue = ''; } });
document.addEventListener('input', ev => { if (ev.target.form) ev.target.form.setAttribute('data-sale', ''); if (ev.target.id === 'q') { NT.ui.q = ev.target.value; const q = NT.ui.q.toLowerCase(); $('res').innerHTML = V.fiches(NT.d.fiches.filter(f => (f.titre + ' ' + f.theme + ' ' + f.texte).toLowerCase().indexOf(q) >= 0)); } });

const val = i => $(i).value, erreur = (i, t) => { $(i).textContent = t; };
const attendre = (b, t) => { if (b) { b.disabled = true; b.textContent = t; } };
const adopter = o => { NT.d = o.donnees; NT.finirA(NT.d, NT.iso(new Date())); NT.cle = o.cle; sel = o.sel; iter = o.iter; dernier = Date.now(); };
const F = {
  activerA: () => { if (!NT.cle) return; NT.d.adapt = { on: true, types: NT.typesDefaut() }; noterJ('Adaptations activées'); maj('Adaptations activées'); rendre(); },
  typeA: v => { const t = par(NT.d.adapt.types, v); t.nom = NT.texte(val('ty-' + v), 40) || t.nom; t.ico = val('ti-' + v); maj('Type enregistré'); rendre(1); },
  nouvTypeA: () => { if (NT.d.adapt.types.length >= 20) return dire('Vingt types au maximum.'); NT.d.adapt.types.push({ id: NT.id(), nom: NT.texte(val('nt-n'), 40), ico: val('nt-i') }); maj('Type ajouté'); rendre(1); },
  ajoutA: v => { const s = NT.ui.src, du = val('ad-du'), au = s === 'mot' ? du : val('ad-au'), auj = NT.iso(new Date()); if (au < du) return erreur('err', 'La date de fin est avant la date de début.'); if (au < auj) return erreur('err', 'Cette période est déjà terminée.');
    NT.d.classes.forEach(c => { const x = par(c.eleves, v); if (x && x.ad.length < 10) x.ad.push({ id: NT.id(), t: val('ad-t'), src: s, du: du, au: au }); }); maj('Adaptation ajoutée'); rendre(1); },
  coller: () => { const v = val('m-tx'); lireListe(Promise.resolve().then(() => NT.listes.tableau(v))); },
  importer: () => { const m = NT.imp, g = NT.groupesI(NT.listes.eleves(m)); let aj = 0, mj = 0, trop = 0, der = '', nc = 0;
    if (NT.d.demo) sansDemo();
    Object.keys(g).filter(k => !m.offC[k]).forEach(k => { const l = g[k].filter(x => !m.off[x.n]); if (!l.length) return; const n = NT.texte(m.noms[k] === undefined ? k : m.noms[k], 40) || 'Classe'; let c = NT.classeN(n);
      if (!c) { c = { id: NT.id(), nom: n, eleves: [], groupes: [], appels: {}, demo: false }; NT.d.classes.push(c); } nc++; der = der || c.id;
      const dispo = c.eleves.slice(); // un élève déjà présent n'est rapproché qu'une fois
      l.forEach(x => { let y = dispo.filter(z => z.nom === x.aff)[0]; if (y) { dispo.splice(dispo.indexOf(y), 1); mj++; } else { if (c.eleves.length >= 60) { trop++; return; } y = NT.eleves(1, NT.eleveSuivant(c))[0]; y.nom = x.aff; c.eleves.push(y); aj++; }
        ['sexe', 'ne', 'cl', 'gr'].forEach(q => { if (x[q]) y[q] = x[q]; }); if (x.opt.length) y.opt = x.opt; if (x.inf.length) y.inf = x.inf; }); });
    NT.imp = null; noterJ('Import : ' + aj + ' ajoutés, ' + mj + ' mis à jour'); maj(aj + (aj > 1 ? ' élèves importés' : ' élève importé') + (mj ? ', ' + mj + ' mis à jour' : '') + (trop ? '. Limite de 60 par classe : ' + trop + ' non importés' : '')); va(nc > 1 ? '#classes' : '#classe-' + der); },
  accord: () => { NT.d.accord = { resp: NT.texte(val('a-re'), 120), dpo: NT.texte(val('a-dp'), 160), base: NT.texte(val('a-ba'), 200), le: val('a-le') }; noterJ('Accord de l’établissement déclaré'); maj('Accord enregistré'); va('#conformite'); },
  eleve: v => { let t = ''; NT.d.classes.forEach(c => { const x = par(c.eleves, v); if (x) t = NT.enrE(x, val); }); if (t) return erreur('errE', t); maj('Informations enregistrées'); rendre(1); },
  ajoutEleve: v => { const c = par(NT.d.classes, v); if (c.eleves.length >= 60) return dire('Une classe contient au plus 60 élèves.'); const x = NT.eleves(1, NT.eleveSuivant(c))[0]; x.nom = NT.texte(val('c-el'), 60); c.eleves.push(x); maj('Élève ajouté'); rendre(1); },
  renommer: v => { const c = par(NT.d.classes, v); c.nom = NT.texte(val('c-re'), 40) || 'Classe'; c.ton = NT.K.vTon(NT.K.lu('c-to')); c.ico = NT.K.vIco(NT.K.lu('c-ic')); maj('Classe enregistrée'); rendre(1); },
  modSeance: v => { const s = par(NT.d.seances, v); s.lecon = val('t-le'); if ($('t-cy')) s.cycle = val('t-cy'); s.date = val('t-da'); s.h = val('t-he'); s.duree = NT.entier(val('t-du'), 15, 240, 55); maj('Séance modifiée'); rendre(1); },
  fin: () => { NT.d.fin = val('n-fi'); maj('Date d’effacement enregistrée'); rendre(1); },
  demande: () => { NT.d.demandes.push({ id: NT.id(), type: val('q-ty'), recue: val('q-da'), faite: '' }); maj('Demande notée'); rendre(1); },
  classe: () => { const c = NT.validerEtat({ classes: [{ id: NT.id(), nom: val('c-nom'), eleves: NT.eleves(NT.entier(val('c-nb'), 1, 60, 24)) }] }).classes[0]; NT.d.classes.push(c); maj('Classe créée'); va('#classe-' + c.id); },
  seance: () => { const pas = +val('s-re'), fin = val('s-ju'); let j = val('s-da'), n = 0;
    do { NT.d.seances.push({ id: NT.id(), date: j, h: val('s-he'), duree: NT.entier(val('s-du'), 15, 240, 55), classe: val('s-cl'), lecon: val('s-le') }); n++; j = NT.iso(NT.plus(NT.jour(j), pas)); } while (pas && fin && j <= fin && n < 60);
    NT.ui.sem = Math.round((NT.lundi(NT.jour(val('s-da'))) - NT.lundi(new Date())) / 6048e5); maj(n > 1 ? n + ' séances ajoutées' : 'Séance ajoutée'); rendre(); },
  lecon: (v, muet) => { const i = NT.d.lecons.indexOf(par(NT.d.lecons, v)); if (i < 0) return; NT.d.lecons[i] = NT.validerLecon({ id: v, titre: val('l-ti'), apsa: val('l-ap'), je: val('l-je'), pour: val('l-po'), sens: val('l-se'), materiel: val('l-ma'),
    temps: val('l-te').split('\n').filter(x => x.trim()).map(x => { const m = /^\s*(\d+)\s*(?:min\b|')?\s*(.*)$/.exec(x); return m ? { min: m[1], nom: m[2] || 'Étape' } : { min: 5, nom: x }; }) }); maj('Leçon enregistrée'); if (!muet) rendre(1); },
  fiche: (v, muet) => { const i = NT.d.fiches.indexOf(par(NT.d.fiches, v)); if (i < 0) return; NT.d.fiches[i] = NT.validerFiche({ id: v, titre: val('f-ti'), theme: val('f-th'), texte: val('f-tx') }); maj('Fiche enregistrée'); if (!muet) rendre(1); },
  eval: () => { const v = { id: NT.id(), classe: val('e-cl'), critere: NT.texte(val('e-cr'), 100), apsa: NT.texte(val('e-ap'), 60), date: NT.iso(new Date()), notes: {} }; NT.d.evals.unshift(v); maj(); va('#eval-' + v.id); },
  inter: () => A.pre([NT.entier(val('i-e'), 5, 1800, 45), NT.entier(val('i-r'), 0, 1800, 15), NT.entier(val('i-s'), 1, 50, 6)].join('|')),
  coder: () => A.coder(val('x-q')),
  recevoir: () => { let o; try { o = NT.deCode(val('y-c')); } catch (x) { return erreur('err', 'Ce code n’est pas lisible. Vérifiez qu’il est complet et commence par NTEACHER1.'); }
    o.d.id = NT.id(); NT.d[o.type].push(o.d); maj('Ajouté : ' + o.d.titre); va(o.type === 'lecons' ? '#lecon-' + o.d.id : '#fiche-' + o.d.id); },
  proteger: () => { const c = val('n-1'); if (c.length < 8) return erreur('err', 'Le code doit contenir au moins 8 caractères.'); if (c !== val('n-2')) return erreur('err', 'Les deux codes sont différents.');
    const debut = NT.neuf; if (NT.d.demo) sansDemo(); NT.d.fin = val('n-3'); attendre($('b-prot'), 'Protection en cours…'); const s = crypto.getRandomValues(new Uint8Array(16));
    NT.coffre.cle(c, s, NT.ITER).then(k => { adopter({ donnees: NT.d, cle: k, sel: s, iter: NT.ITER }); NT.stock.ecrire(NT.K_REG, JSON.stringify(NT.r)); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return garder(); }).then(() => { const ok = NT.stock.lire(NT.K_COFFRE); if (!ok) NT.cle = null; NT.neuf = false; if (!(debut && ok)) rendre(); dire(ok ? 'Données chiffrées et enregistrées' : 'Cet appareil refuse l’enregistrement.'); if (ok && (NT.imp || debut)) va('#importer'); }); },
  ouvrir: () => { attendre($('b-ouv'), 'Ouverture…'); const pause = essais >= 3 ? Math.min(30, 5 * (essais - 2)) * 1000 : 0, c = val('code');
    setTimeout(() => NT.coffre.ouvrir(NT.stock.lire(NT.K_COFFRE), c).then(o => { essais = 0; adopter(o); ferme = false; garder(); aller(); },
      () => { essais++; $('b-ouv').disabled = false; $('b-ouv').textContent = 'Ouvrir'; $('code').value = ''; $('code').focus(); erreur('err', 'Ce code n’ouvre pas les données.' + (essais >= 3 ? ' La prochaine réponse sera retardée.' : '')); }), pause); },
  restaurer: () => { NT.coffre.ouvrir(val('w-c').trim(), val('w-p')).then(o => { adopter(o); NT.neuf = false; noterJ('Sauvegarde restaurée'); garder(); dire('Sauvegarde restaurée. Son code protège maintenant cet appareil.'); va('#accueil'); }, () => erreur('err2', 'Sauvegarde ou code incorrect. Rien n’a été modifié.')); }
};
document.addEventListener('submit', ev => { ev.preventDefault(); F[ev.target.dataset.f](ev.target.dataset.v); });
window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); NT.poser = ev; if ((NT.neuf && page === 'accueil' && !(document.activeElement && document.activeElement.form)) || page === 'reglages') rendre(1); });
window.addEventListener('appinstalled', () => { NT.poser = null; dire('N’Teacher est installée. Ouvrez-la par son icône.'); });
window.addEventListener('hashchange', aller);
/* Hors connexion : le service worker ne garde que les fichiers de l'application, jamais les données. */
if (document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator && /^http/.test(location.protocol)) { NT.ui.hors = 'Préparation du mode hors connexion…';
  const suivi = !!navigator.serviceWorker.controller; let relu = false; // mise à jour : recharge seulement s'il n'y a rien à perdre
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (suivi && !relu && (NT.neuf || ferme)) { relu = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).then(() => { NT.ui.hors = 'Prête à fonctionner hors connexion.'; if (page === 'reglages') rendre(1); }, () => { NT.ui.hors = 'Mode hors connexion indisponible dans ce navigateur.'; }); }
else NT.ui.hors = location.protocol === 'file:' ? 'Ouverte depuis un fichier : elle fonctionne déjà sans connexion.' : 'Cet aperçu en ligne a besoin d’une connexion.';

NT.actionsC(A, F, { maj, rendre, va, dire, erreur, fichier, noterJ, garder, attendre }); NT.actionsM(A, F, { maj, rendre, va, dire, erreur }); NT.actionsS(A, { rendre, dire }); NT.actionsD(A, F, { maj, rendre, va, noterJ, sansDemo }); NT.actionsA(A, F, { maj, rendre, va, dire, erreur });
const c0 = NT.stock.lire(NT.K_COFFRE);
if (c0 && NT.coffre.perime(c0, +NT.r.purge, Date.now())) { NT.stock.effacer(NT.K_COFFRE); NT.d = NT.validerEtat(null); NT.neuf = true; setTimeout(() => dire('Données effacées à la date ou après la durée que vous aviez choisie.'), 300); }
else if (c0) ferme = true; else { NT.d = NT.validerEtat(null); NT.neuf = true; }
habiller(); aller();
}
