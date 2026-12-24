/* Carnet : modèle et calculs, sans affichage. Les profils élèves ne sont jamais copiés : tout renvoie à leur identifiant.
   cycles   : une APSA pratiquée par une classe pendant une période
   onglets  : des vues sur les colonnes ; cols : définitions ; vals[colonne][élève] : résultats
   cfgs     : configurations de groupes ; mem : appartenances datées
   Colonnes calculées à la volée : ev:<évaluation>, ap:<date d'appel>, mg:<regroupement>:<clé> */
{
const C = NT.C = {}, T = NT.texte;
const JOUR = /^\d{4}-\d\d-\d\d$/, okId = s => (/^[a-z0-9-]{1,32}$/i.test(s) ? s : NT.id()), li = (a, m) => (Array.isArray(a) ? a.slice(0, m) : []);
const par = (l, id) => l.filter(x => x.id === id)[0];
C.TYPES = [['note', 'Note'], ['nombre', 'Nombre'], ['temps', 'Temps'], ['distance', 'Distance (m)'], ['pourcent', 'Pourcentage'], ['comp', 'Degré de maîtrise'], ['texte', 'Texte'], ['icone', 'Icônes'], ['liste', 'Liste de choix'], ['compteur', 'Compteur'], ['grille', 'Grille de critères'], ['case', 'Oui ou non'], ['date', 'Date'], ['formule', 'Formule'], ['bareme', 'Barème de conversion'], ['auto', 'Calcul guidé']];
C.NUM = ['note', 'nombre', 'temps', 'distance', 'pourcent', 'compteur', 'grille', 'formule', 'bareme', 'auto'];
C.CALC = ['formule', 'bareme', 'auto'];
/* Une icône ou un choix de liste ne devient un nombre que si l'enseignant lui a donné des points. */
C.estNum = c => C.NUM.indexOf(c.type) >= 0 || (c.type === 'icone' && !!NT.K.jeu(c) && NT.K.jeu(c).items.some(i => i.pts !== null)) || (c.type === 'liste' && c.lp.some(p => p !== null));
C.maxi = c => { let m = c.max || 20; if (c.type === 'pourcent') m = 100; if (c.type === 'icone') m = Math.max.apply(null, NT.K.jeu(c).items.map(i => i.pts || 0)); if (c.type === 'liste') m = Math.max.apply(null, c.lp.map(p => p || 0)); if (c.type === 'grille') m = c.crit.reduce((a, k) => a + Math.max.apply(null, k.niv.map(n => n[1])), 0); return m > 0 ? m : 20; };
/* Calculs guidés, pensés pour l'EPS : aucune formule à écrire. */
C.OPS = [['meilleur', 'Meilleur résultat', 'Le plus petit pour un temps, le plus grand sinon.'], ['progres', 'Progrès', 'Du premier au dernier résultat présent. Positif si l’élève progresse.'], ['ecart', 'Écart au projet', 'Différence entre le réalisé et l’annoncé, dans cet ordre.'], ['vitesse', 'Vitesse en km/h', 'Une distance et un temps.'], ['allure', 'Allure par kilomètre', 'Une distance et un temps.'], ['vma', 'Pourcentage de VMA', 'Une distance, un temps et une VMA en km/h.'], ['moyenne', 'Moyenne', 'Des résultats de même nature.'], ['sansmin', 'Moyenne sans le moins bon', 'À partir de deux résultats.'], ['moycoef', 'Moyenne sur 20 avec coefficients', 'Chaque colonne compte selon son coefficient.'], ['somme', 'Total', ''], ['nb', 'Nombre de résultats', 'Compte les cases remplies.']];
C.SOUS = [['seances', 'Séances'], ['perf', 'Performances'], ['eval', 'Évaluations'], ['comp', 'Compétences'], ['obs', 'Observations'], ['groupes', 'Groupes'], ['bilan', 'Bilans']];
C.CA = [['', 'Non précisé'], ['1', 'CA1, performance'], ['2', 'CA2, déplacement et environnement'], ['3', 'CA3, prestation artistique ou acrobatique'], ['4', 'CA4, affrontement'], ['5', 'CA5, entretien de soi']];
C.PER = [['', 'Non précisée'], ['T1', 'Trimestre 1'], ['T2', 'Trimestre 2'], ['T3', 'Trimestre 3'], ['S1', 'Semestre 1'], ['S2', 'Semestre 2']];
C.GENRES = [['apsa', 'APSA ou cycle'], ['libre', 'Onglet libre'], ['assid', 'Assiduité'], ['comp', 'Toutes les compétences'], ['eval', 'Toutes les évaluations'], ['ca', 'Un champ d’apprentissage'], ['per', 'Une période'], ['synth', 'Synthèse']];
C.VUES = [['tableur', 'Tableur'], ['trombi', 'Trombinoscope'], ['groupes', 'Groupes'], ['terrain', 'Terrain'], ['stats', 'Statistiques']];
C.ICONES = ['★', '▲', '●', '■', '♥', '✓', '✗', '!', '?'];
C.TONS = ['marine', 'bleu', 'turquoise', 'vert', 'orange', 'rouge', 'gris'];

/* --- Validation --- */
const dansV = (l, v, d) => (l.some(x => (Array.isArray(x) ? x[0] : x) === v) ? v : d);
C.vueD = () => ({ vue: 'tableur', tri: '', sens: 1, fil: '', cfg: '', masq: [], larg: {}, fig: 0, ord: [], foc: '' });
const vVue = p => { const v = C.vueD(), idc = s => T(s, 60); if (!p) return v; v.vue = dansV(C.VUES, p.vue, 'tableur'); v.tri = idc(p.tri); v.sens = p.sens === -1 ? -1 : 1; v.fil = T(p.fil, 90); v.cfg = idc(p.cfg); v.foc = idc(p.foc); v.masq = li(p.masq, 300).map(idc); v.ord = li(p.ord, 300).map(idc); v.fig = NT.entier(p.fig, 0, 3, 0);
  Object.keys(p.larg || {}).slice(0, 300).forEach(k => { v.larg[idc(k)] = NT.entier(p.larg[k], 4, 24, 7); }); return v; };
C.vCol = c => ({ id: okId(c.id), classe: okId(c.classe), cycle: T(c.cycle, 32), onglet: T(c.onglet, 32), sous: dansV(['perf', 'eval', 'comp', 'obs'], c.sous, 'eval'), nom: T(c.nom, 50) || 'Colonne', type: dansV(C.TYPES, c.type, 'texte'), cat: T(c.cat, 30),
  max: +c.max > 0 && +c.max <= 100000 ? +c.max : 20, coef: +c.coef >= 0 && +c.coef <= 100 ? +c.coef : 1, arr: dansV(['', '1', '0.5', '0.1', '0.01'], String(c.arr || ''), ''), date: JOUR.test(c.date) ? c.date : '', liste: li(c.liste, 30).map(x => T(x, 40)).filter(Boolean),
  jeu: T(c.jeu, 32), lp: li(c.lp, 30).map(p => (p === null || p === '' || !isFinite(p) ? null : +p)), crit: li(c.crit, 12).map(k => ({ nom: T(k.nom, 60) || 'Critère', niv: li(k.niv, 6).filter(n => Array.isArray(n) && isFinite(n[1])).map(n => [T(n[0], 40) || 'Niveau', +n[1]]) })).filter(k => k.niv.length), op: dansV(C.OPS, c.op, 'meilleur'), srcs: li(c.srcs, 30).map(s => T(s, 60)).filter(Boolean), disc: c.disc === true, coul: li(c.coul, 6).filter(p => Array.isArray(p) && isFinite(p[0]) && NT.K.TONS.indexOf(p[1]) >= 0).map(p => [+p[0], p[1]]).sort((a, b) => a[0] - b[0]),
  f: T(c.f, 500), src: T(c.src, 60), pts: li(c.pts, 60).filter(p => Array.isArray(p) && isFinite(p[0]) && isFinite(p[1])).map(p => [+p[0], +p[1]]).sort((a, b) => a[0] - b[0]), lin: c.lin === true });
C.vVal = (col, v) => { if (v === '#A' || v === '#N') return v; if (['note', 'nombre', 'temps', 'distance', 'pourcent', 'compteur'].indexOf(col.type) >= 0) return typeof v === 'number' && isFinite(v) ? v : undefined;
  if (col.type === 'comp') return [0, 1, 2, 3].indexOf(v) >= 0 ? v : undefined; if (col.type === 'case') return v === true || v === false ? v : undefined; if (col.type === 'date') return JOUR.test(v) ? v : undefined; if (C.CALC.indexOf(col.type) >= 0) return undefined; if (col.type === 'grille') return /^(-|\d)(,(-|\d))*$/.test(v) ? v : undefined; return T(v, 300) || undefined; };
C.vOnglet = o => { const r = { id: okId(o.id), classe: okId(o.classe), nom: T(o.nom, 40) || 'Onglet', genre: dansV(C.GENRES, o.genre, 'libre'), cycle: T(o.cycle, 32), cle: T(o.cle, 10), ton: dansV(C.TONS, o.ton, 'marine'), ico: NT.K.vIco(o.ico), masque: o.masque === true, epingle: o.epingle === true, archive: o.archive === true, sous: dansV(C.SOUS, o.sous, 'eval'), liens: li(o.liens, 200).map(l => ({ c: T(l && l.c, 60), s: T(l && l.s, 10) })).filter(l => l.c), cache: li(o.cache, 60).map(okId), sans: li(o.sans, 7).filter(s => dansV(C.SOUS, s, '')), par: dansV(['cycle', 'per', 'ca', 'an'], o.par, 'cycle'), vues: {} };
  Object.keys(o.vues || {}).forEach(k => { if (/^[a-z_]{1,8}$/.test(k)) r.vues[k] = vVue(o.vues[k]); }); return r; };
C.vCfg = g => ({ id: okId(g.id), nom: T(g.nom, 40) || 'Groupes', classes: li(g.classes, 12).map(okId), cycle: T(g.cycle, 32), duree: dansV(['perm', 'temp', 'dyn'], g.duree, 'perm'), usage: dansV(['equipe', 'atelier', 'role', 'niveau', 'seance', 'autre'], g.usage, 'equipe'), fin: JOUR.test(g.fin) ? g.fin : '', archive: g.archive === true,
  groupes: li(g.groupes, 30).map(x => ({ id: okId(x.id), nom: T(x.nom, 30) || 'Groupe' })), mem: li(g.mem, 20000).filter(m => JOUR.test(m.du)).map(m => ({ e: okId(m.e), g: okId(m.g), du: m.du, au: JOUR.test(m.au) ? m.au : '' })), fixe: li(g.fixe, 300).map(okId),
  contr: li(g.contr, 100).map(x => ({ a: okId(x.a), b: okId(x.b), t: x.t === 'avec' ? 'avec' : 'sans' })), excl: li(g.excl, 200).filter(x => JOUR.test(x.au)).map(x => ({ e: okId(x.e), au: x.au })), ateliers: li(g.ateliers, 20).map(x => T(x, 40)).filter(Boolean), crit: { c: T(g.crit && g.crit.c, 60), s: li(g.crit && g.crit.s, 10).map(Number).filter(isFinite).sort((a, b) => a - b) } });
C.valider = (e, b) => {
  e.cycles = li(b.cycles, 400).map(c => ({ id: okId(c.id), classe: okId(c.classe), apsa: T(c.apsa, 40) || 'APSA', nom: T(c.nom, 40), ca: dansV(C.CA, c.ca, ''), per: dansV(C.PER, c.per, ''), du: JOUR.test(c.du) ? c.du : '', au: JOUR.test(c.au) ? c.au : '' }));
  e.onglets = li(b.onglets, 1000).map(C.vOnglet); e.cols = li(b.cols, 5000).map(C.vCol); e.cfgs = li(b.cfgs, 500).map(C.vCfg); e.vals = {};
  e.cols.forEach(c => { const v = b.vals && b.vals[c.id]; if (!v) return; const o = {}, jx = c.type === 'icone' && c.jeu && par(e.jeux, c.jeu); Object.keys(v).slice(0, 100).forEach(k => { const x = C.vVal(c, v[k]); if (jx && x !== undefined && x[0] !== '#' && !par(jx.items, x)) return; if (x !== undefined && /^[a-z0-9-]{1,32}$/i.test(k)) o[k] = x; }); e.vals[c.id] = o; }); e.rem = {}; e.cols.forEach(c => { const r = b.rem && b.rem[c.id]; if (!r) return; e.rem[c.id] = {}; Object.keys(r).slice(0, 100).forEach(k => { const x = T(r[k], 300); if (x) e.rem[c.id][okId(k)] = x; }); });
  e.modeles = li(b.modeles, 60).map(m => ({ id: okId(m.id), nom: T(m.nom, 40) || 'Modèle', o: C.vOnglet(Object.assign({}, m.o, { classe: 'x' })), cols: li(m.cols, 100).map(c => C.vCol(Object.assign({}, c, { classe: 'x' }))) }));
  // Reprise des groupes simples des versions précédentes
  e.classes.forEach(c => { if (!c.groupes.length) return; const j = NT.iso(new Date()), g = c.groupes.map((x, i) => ({ id: NT.id(), nom: 'Groupe ' + (i + 1), l: x })); e.cfgs.push(C.vCfg({ id: NT.id(), nom: 'Groupes de la classe', classes: [c.id], groupes: g, mem: g.reduce((a, x) => a.concat(x.l.map(i => ({ e: i, g: x.id, du: j }))), []) })); c.groupes = []; });
};
/* Masquer un élève : dans un onglet, ou dans tout le carnet de sa classe. Ses résultats sont conservés. */
C.caches = (c, o) => c.eleves.filter(x => (c.cache || []).indexOf(x.id) >= 0 || o.cache.indexOf(x.id) >= 0);
/* Suppressions en cascade */
C.oterCols = (d, f) => { const x = d.cols.filter(f).map(c => c.id); d.cols = d.cols.filter(c => x.indexOf(c.id) < 0); x.forEach(i => { delete d.vals[i]; delete d.rem[i]; }); d.onglets.forEach(o => { o.liens = o.liens.filter(l => x.indexOf(l.c) < 0); }); };
C.oterClasse = (d, id) => { const c = par(d.classes, id), el = c ? c.eleves.map(x => x.id) : []; C.oterCols(d, x => x.classe === id); ['cycles', 'onglets'].forEach(k => { d[k] = d[k].filter(x => x.classe !== id); });
  d.cfgs.forEach(g => { g.classes = g.classes.filter(x => x !== id); el.forEach(e => C.oterE(g, e)); }); d.cfgs = d.cfgs.filter(g => g.classes.length); };
C.oterE = (g, e) => { g.mem = g.mem.filter(m => m.e !== e); g.fixe = g.fixe.filter(x => x !== e); g.contr = g.contr.filter(x => x.a !== e && x.b !== e); g.excl = g.excl.filter(x => x.e !== e); };
C.oterEleve = (d, e) => { d.onglets.concat(d.classes).forEach(o => { if (o.cache) o.cache = o.cache.filter(x => x !== e); }); Object.keys(d.vals).forEach(k => delete d.vals[k][e]); Object.keys(d.rem).forEach(k => delete d.rem[k][e]); d.cfgs.forEach(g => C.oterE(g, e)); };

/* --- Saisie et affichage --- */
const nb = s => { s = String(s).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'); return /^[+-]?\d+(\.\d+)?$/.test(s) ? +s : null; };
C.lire = (col, s) => { s = String(s).trim(); if (!s) return { v: undefined }; const m = s.toLowerCase();
  if (col.type !== 'texte' && col.type !== 'liste') { if (m === 'abs' || m === 'a') return { v: '#A' }; if (m === 'nn' || m === 'non noté') return { v: '#N' }; }
  let n;
  switch (col.type) {
    case 'note': n = nb(s.replace(/\/\s*\d+$/, '')); return n === null ? { err: 'Écrivez un nombre, ABS ou NN.' } : n < 0 || n > col.max ? { err: 'La note doit être entre 0 et ' + String(col.max).replace('.', ',') + '.' } : { v: n };
    case 'liste': { const l = (col.liste || []).filter(x => x.toLowerCase() === m)[0]; return l ? { v: l } : { err: 'Ce choix n’est pas dans la liste.' }; }
    case 'icone': { const j = NT.K.jeu(col), i = j && j.items.filter(x => x.nom.toLowerCase() === m)[0]; return !j ? { v: T(s, 30) } : i ? { v: i.id } : { err: 'Cette icône n’existe pas dans le jeu.' }; }
    case 'compteur': case 'nombre': n = nb(s); return n === null ? { err: 'Écrivez un nombre, ABS ou NN.' } : { v: n };
    case 'pourcent': n = nb(s.replace('%', '')); return n === null || n < 0 || n > 100 ? { err: 'Écrivez un pourcentage entre 0 et 100.' } : { v: n };
    case 'distance': { const k = /km$/i.test(s); n = nb(s.replace(/k?m$/i, '')); return n === null || n < 0 ? { err: 'Écrivez une distance, par exemple 850 ou 1,2 km.' } : { v: Math.round(n * (k ? 1000 : 1) * 1000) / 1000 }; }
    case 'temps': { const p = /^(?:(\d+)\s*(?:h|:))?\s*(\d+)\s*(?:min|'|:|m)\s*(\d+(?:[.,]\d+)?)?\s*(?:s|''|")?$/i.exec(s); if (p) { if (+(p[3] || '0').replace(',', '.') >= 60) return { err: 'Les secondes vont de 0 à 59.' }; return { v: +(p[1] || 0) * 3600 + p[2] * 60 + +(p[3] || '0').replace(',', '.') }; } n = nb(s.replace(/s$/i, '')); return n === null || n < 0 ? { err: 'Écrivez un temps, par exemple 3:25,4 ou 12,8.' } : { v: n }; }
    case 'date': n = NT.listes.date(s); return n.length === 10 ? { v: n } : { err: 'Écrivez une date, par exemple 12/03/2027.' };
    case 'comp': return /^[0-3]$/.test(s) ? { v: +s } : { err: 'Choisissez un degré.' };
    case 'case': return { v: /^(1|oui|vrai|true|x|✓)$/i.test(s) ? true : /^(0|non|faux|false)$/i.test(s) ? false : undefined };
    default: return { v: T(s, 300) || undefined };
  } };
const arr = (n, a) => (a ? Math.round(Math.round(n / +a) * +a * 100) / 100 : Math.round(n * 100) / 100);
C.mmss = s => { if (s < 0) return '−' + C.mmss(-s); const d = Math.round(s * 10), h = Math.floor(d / 36000), m = Math.floor(d % 36000 / 600), r = d % 600, z = x => ('0' + x).slice(-2); return (h ? h + ':' + z(m) : m) + ':' + z(Math.floor(r / 10)) + (r % 10 ? ',' + r % 10 : ''); };
C.aff = (col, v) => { if (v === undefined || v === null) return ''; if (v === '#A') return 'ABS'; if (v === '#N') return 'NN'; if (v && v.err) return '⚠';
  switch (col.type) { case 'temps': return C.mmss(v); case 'comp': return NT.DEGRES[v]; case 'case': return v ? 'Oui' : 'Non'; case 'date': return v.split('-').reverse().join('/'); case 'pres': return NT.K.nomS(v); case 'icone': { const j = NT.K.jeu(col), i = j && NT.K.it(col, v); return j ? (i ? i.nom : '') : v; } case 'grille': { const n = String(v).split(','), f = n.filter(x => x !== '-').length, t = C.total(col, v); return t === null ? f + ' sur ' + col.crit.length + ' critères' : String(arr(t, '')).replace('.', ','); } case 'auto': { const r = C.rendu(col), p = col.op === 'progres' && v > 0 ? '+' : ''; return p + (r === 'temps' ? C.mmss(v) : String(arr(v, col.arr || (col.op === 'vitesse' ? '0.1' : col.op === 'vma' ? '1' : ''))).replace('.', ',') + (r === 'pourcent' ? ' %' : '')); } case 'texte': case 'liste': return v; default: return String(C.NUM.indexOf(col.type) >= 0 ? arr(v, col.arr) : v).replace('.', ',') + (col.type === 'pourcent' ? ' %' : ''); } };

/* --- Formules : analyseur dédié, aucun code exécuté --- */
C.FONCTIONS = { MOYENNE: 'moyenne des résultats présents', MOYCOEF: 'moyenne sur 20 avec les coefficients', SOMME: 'somme', MIN: 'plus petit', MAX: 'plus grand', NB: 'nombre de résultats', ARRONDI: 'arrondi, puis nombre de décimales', SI: 'condition ; si vrai ; si faux' };
C.analyser = f => { const j = []; const re = /\s*(?:(\d+(?:[.,]\d+)?)|\{([^}]+)\}|([A-ZÉ]+)(?=\s*\()|(<=|>=|<>|[-+*\/();<>=]))/gy; let m, p = 0;
  while (p < f.length && f.slice(p).trim()) { re.lastIndex = p; m = re.exec(f); if (!m) throw new Error('Je ne comprends pas « ' + f.slice(p, p + 12).trim() + ' ».'); p = re.lastIndex; j.push(m[1] ? { n: +m[1].replace(',', '.') } : m[2] ? (m[2].slice(0, 4) === 'cat:' ? { k: m[2].slice(4) } : { r: m[2] }) : m[3] ? { f: m[3] } : { o: m[4] }); }
  let i = 0; const op = l => j[i] && j[i].o && l.indexOf(j[i].o) >= 0, attend = o => { if (!op([o])) throw new Error('Il manque « ' + o + ' ».'); i++; };
  const cmp = () => { let a = add(); while (op(['<', '>', '=', '<=', '>=', '<>'])) { const o = j[i++].o; a = { o: o, a: a, b: add() }; } return a; };
  const add = () => { let a = mul(); while (op(['+', '-'])) { const o = j[i++].o; a = { o: o, a: a, b: mul() }; } return a; };
  const mul = () => { let a = una(); while (op(['*', '/'])) { const o = j[i++].o; a = { o: o, a: a, b: una() }; } return a; };
  const una = () => { if (op(['-'])) { i++; return { o: '-', a: { n: 0 }, b: una() }; } const t = j[i++]; if (!t) throw new Error('La formule est incomplète.'); if (t.o === '(') { const a = cmp(); attend(')'); return a; }
    if (t.f) { if (!C.FONCTIONS[t.f]) throw new Error('La fonction ' + t.f + ' n’existe pas.'); attend('('); const l = []; if (!op([')'])) { l.push(cmp()); while (op([';'])) { i++; l.push(cmp()); } } attend(')'); return { f: t.f, l: l }; } if (t.o) throw new Error('« ' + t.o + ' » est mal placé.'); return t; };
  const r = cmp(); if (i < j.length) throw new Error('La fin de la formule n’est pas comprise.'); return r; };
/* [Nom] affiché, {identifiant} enregistré : renommer une colonne ne casse pas la formule. */
C.versId = (f, cols) => f.replace(/\[([^\]]+)\]/g, (x, n) => { n = n.trim(); if (/^cat(égorie)?\s*:/i.test(n)) return '{cat:' + n.split(':').slice(1).join(':').trim() + '}'; const l = cols.filter(c => c.nom.toLowerCase() === n.toLowerCase()); if (!l.length) throw new Error('La colonne « ' + n + ' » n’existe pas.'); if (l.length > 1) throw new Error('Plusieurs colonnes s’appellent « ' + n + ' ». Renommez-en une.'); return '{' + l[0].id + '}'; });
C.versNom = f => f.replace(/\{([^}]+)\}/g, (x, i) => (i.slice(0, 4) === 'cat:' ? '[Catégorie : ' + i.slice(4) + ']' : '[' + ((C.col(i) || {}).nom || 'colonne supprimée') + ']'));
let memo = {}; C.vider = () => { memo = {}; };
const D = () => NT.d;
C.col = id => { if (!id) return undefined; if (id.slice(0, 3) === 'ev:') { const v = par(D().evals, id.slice(3)); return v && { id: id, nom: v.critere, type: 'comp', virt: 1, classe: v.classe, cycle: v.cycle || '', date: v.date, sous: 'comp' }; }
  if (id.slice(0, 3) === 'ap:') return { id: id, nom: NT.jour(id.slice(3)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), type: 'pres', virt: 1, date: id.slice(3) };
  if (id.slice(0, 3) === 'as:') { const k = id.slice(3); return { id: id, nom: k === 'pts' ? 'Points de suivi' : 'Total : ' + NT.K.nomS(k), type: 'formule', virt: 1, calc: 1, arr: '', disc: k === 'pts', coul: [] }; }
  if (id.slice(0, 3) === 'mg:') { const p = id.split(':'); return { id: id, nom: C.nomCle(p[1], p.slice(2).join(':')), type: 'formule', virt: 1, arr: '0.01', max: 20, calc: 1, coul: [] }; }
  return par(D().cols, id); };
const err = t => ({ err: t });
C.classeE = e => D().classes.filter(c => c.eleves.some(x => x.id === e))[0];
C.val = (id, e, pile) => { const k = id + '|' + e; if (k in memo) return memo[k]; pile = pile || []; if (pile.indexOf(id) >= 0) return err('Cette formule se renvoie à elle-même.');
  const c = C.col(id); let v; if (!c) v = err('Une colonne utilisée n’existe plus.');
  else if (c.virt && c.type === 'comp') v = par(D().evals, id.slice(3)).notes[e]; else if (c.type === 'pres') v = ((C.classeE(e) || { appels: {} }).appels[c.date] || {})[e];
  else if (id.slice(0, 3) === 'mg:') v = C.moyCoef(C.colsCle(id.split(':')[1], id.split(':').slice(2).join(':'), (C.classeE(e) || {}).id), e, pile);
  else if (id.slice(0, 3) === 'as:') { const a = (C.classeE(e) || { appels: {} }).appels, l = Object.keys(a).map(j => a[j][e]).filter(Boolean), k = id.slice(3); v = !l.length ? undefined : k === 'pts' ? l.reduce((s, x) => s + ((NT.K.statut(x) || {}).pts || 0), 0) : l.filter(x => x === k).length; }
  else if (c.type === 'auto') v = C.auto(c, e, pile.concat(id));
  else if (c.type === 'formule') { try { const r = C.eval(C.analyser(c.f), e, c, pile.concat(id)); v = r === null || typeof r === 'boolean' ? (r === null ? undefined : +r) : isFinite(r) ? r : err('Division par zéro.'); } catch (x) { v = err(x.message); } }
  else if (c.type === 'bareme') { const s = C.num(c.src, e, pile.concat(id)); v = s === null ? undefined : s && s.err ? s : C.convertir(s, c.pts, c.lin); }
  else v = (D().vals[id] || {})[e];
  if (!pile.length) memo[k] = v; return v; };
/* Valeur numérique, ou null quand il n'y a pas de résultat : jamais zéro par défaut. */
C.num = (id, e, pile) => { const c = C.col(id); if (!c) return err('Une colonne utilisée n’existe plus.'); if (c.type === 'comp') return err('Un degré de maîtrise n’est pas un nombre : il ne peut pas entrer dans une moyenne.'); if (c.type === 'case') { const b = C.val(id, e, pile); return b === undefined ? null : +b; } if (!C.estNum(c)) return err('« ' + c.nom + ' » ne contient pas de nombres.');
  if (c.type === 'icone' || c.type === 'liste' || c.type === 'grille') { const w = C.val(id, e, pile); if (w === undefined || w === '#A' || w === '#N') return null; if (c.type === 'grille') return C.total(c, w); const p = c.type === 'icone' ? (NT.K.it(c, w) || {}).pts : c.lp[c.liste.indexOf(w)]; return p === undefined ? null : p; }
  const v = C.val(id, e, pile); return v === undefined || v === '#A' || v === '#N' ? null : v && v.err ? v : typeof v === 'number' ? arrC(c, v) : null; };
const arrC = (c, v) => (c.arr && (c.type === 'formule' || c.type === 'bareme') ? arr(v, c.arr) : v);
const leve = v => { if (v && v.err) throw new Error(v.err); return v; };
C.eval = (n, e, col, pile) => { const ev = x => C.eval(x, e, col, pile), cat = k => D().cols.filter(c => c.classe === col.classe && c.id !== col.id && c.cat.toLowerCase() === k.toLowerCase());
  if (n.n !== undefined) return n.n; if (n.r) return leve(C.num(n.r, e, pile)); if (n.k !== undefined) throw new Error('Une catégorie s’utilise dans MOYENNE, SOMME, MIN, MAX, NB ou MOYCOEF.');
  if (n.o) { const a = ev(n.a), b = ev(n.b); if (a === null || b === null) return null; switch (n.o) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '<': return a < b; case '>': return a > b; case '=': return a === b; case '<=': return a <= b; case '>=': return a >= b; default: return a !== b; } }
  if (n.f === 'SI') { if (n.l.length !== 3) throw new Error('SI attend trois parties séparées par « ; ».'); const c = ev(n.l[0]); return c === null ? null : ev(n.l[c ? 1 : 2]); }
  if (n.f === 'ARRONDI') { const a = ev(n.l[0]), p = Math.pow(10, n.l[1] ? ev(n.l[1]) : 0); return a === null ? null : Math.round(a * p) / p; }
  if (n.f === 'MOYCOEF') { const l = n.l.reduce((a, x) => a.concat(x.k !== undefined ? cat(x.k) : x.r ? [C.col(x.r)] : []), []); const r = leve(C.moyCoef(l, e, pile)); return r === undefined ? null : r; }
  const v = n.l.reduce((a, x) => a.concat(x.k !== undefined ? cat(x.k).map(c => leve(C.num(c.id, e, pile))) : [ev(x)]), []).filter(x => x !== null).map(Number);
  if (n.f === 'NB') return v.length; if (!v.length) return null; const s = v.reduce((a, b) => a + b, 0); return n.f === 'SOMME' ? s : n.f === 'MOYENNE' ? s / v.length : Math[n.f.toLowerCase()].apply(null, v); };
C.moyCoef = (cols, e, pile) => { let s = 0, p = 0; for (let i = 0; i < cols.length; i++) { const c = cols[i]; if (!c) return err('Une colonne utilisée n’existe plus.'); if (!(c.coef > 0)) continue; const v = C.num(c.id, e, pile); if (v && v.err) return v; if (v === null) continue; s += v / C.maxi(c) * 20 * c.coef; p += c.coef; } return p ? s / p : undefined; };
/* Grille : le total n'existe que lorsque tous les critères sont renseignés. */
C.total = (c, v) => { const n = String(v).split(','); let t = 0; for (let i = 0; i < c.crit.length; i++) { const k = c.crit[i].niv[n[i]]; if (n[i] === undefined || n[i] === '-' || !k) return null; t += k[1]; } return t; };
C.rendu = c => { const t = c.srcs.map(C.col).filter(Boolean).map(x => (x.type === 'auto' ? C.rendu(x) : x.type)); if (c.op === 'allure') return 'temps'; if (c.op === 'vma') return 'pourcent'; if (['vitesse', 'nb', 'moycoef'].indexOf(c.op) >= 0) return 'nombre'; return t.length && t.every(x => x === 'temps') ? 'temps' : t.length && t.every(x => x === 'distance') ? 'distance' : 'nombre'; };
C.auto = (c, e, pile) => { const s = c.srcs.map(C.col); if (s.some(x => !x)) return err('Une colonne utilisée n’existe plus.'); if (!s.length) return err('Choisissez au moins une colonne.'); if (c.op === 'nb') { let n = 0; for (const x of s) { const w = C.val(x.id, e, pile); if (w && w.err) return w; if (w !== undefined && w !== '#A' && w !== '#N') n++; } return n; }
  if (c.op === 'moycoef') return C.moyCoef(s, e, pile); const l = []; for (const x of s) { const w = C.num(x.id, e, pile); if (w && w.err) return w; l.push(w); } const ty = x => (x.type === 'auto' ? C.rendu(x) : x.type), tp = s.map(ty), ok = l.filter(x => x !== null), som = a => a.reduce((x, y) => x + y, 0);
  if (['vitesse', 'allure', 'vma'].indexOf(c.op) >= 0) { const q = t => l[tp.findIndex(x => t.indexOf(x) >= 0)], d = q(['distance']), t = q(['temps']), v = q(['nombre', 'note', 'compteur']); if (tp.indexOf('distance') < 0 || tp.indexOf('temps') < 0 || (c.op === 'vma' && v === undefined)) return err(c.op === 'vma' ? 'Il faut une distance, un temps et une VMA.' : 'Il faut une distance et un temps.'); if (d === null || t === null || (c.op === 'vma' && v === null)) return undefined; if (!t || !d || (c.op === 'vma' && !v)) return undefined; return c.op === 'allure' ? t / d * 1000 : c.op === 'vitesse' ? d / t * 3.6 : d / t * 3.6 / v * 100; }
  if (tp.indexOf('temps') >= 0 && !tp.every(x => x === 'temps')) return err('Un temps ne se mélange pas avec un autre type de résultat.'); if (tp.indexOf('distance') >= 0 && !tp.every(x => x === 'distance')) return err('Une distance ne se mélange pas avec un autre type de résultat.'); const petit = tp[0] === 'temps';
  if (c.op === 'ecart') { if (s.length !== 2) return err('Choisissez deux colonnes : le réalisé et le projet.'); return l[0] === null || l[1] === null ? undefined : Math.abs(l[0] - l[1]); } if (!ok.length) return undefined;
  if (c.op === 'progres') return ok.length < 2 ? undefined : (petit ? -1 : 1) * (ok[ok.length - 1] - ok[0]); if (c.op === 'somme') return som(ok); if (c.op === 'moyenne') return som(ok) / ok.length; if (c.op === 'sansmin') { if (ok.length < 2) return ok[0]; const m = petit ? Math.max.apply(null, ok) : Math.min.apply(null, ok); return (som(ok) - m) / (ok.length - 1); } return petit ? Math.min.apply(null, ok) : Math.max.apply(null, ok); };
/* Couleur selon le résultat : dernier seuil atteint. */
C.ton = (c, e) => { if (!c.coul || !c.coul.length) return ''; const v = C.num(c.id, e); if (typeof v !== 'number') return ''; const p = c.coul.filter(x => v >= x[0]); return p.length ? p[p.length - 1][1] : ''; };
C.convertir = (x, pts, lin) => { if (!pts.length) return err('Ce barème est vide.'); const d = pts[pts.length - 1]; if (x <= pts[0][0]) return pts[0][1]; if (x >= d[0]) return d[1]; for (let i = 1; i < pts.length; i++) if (x < pts[i][0]) { const a = pts[i - 1], b = pts[i]; return lin ? a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1]) : a[1]; } return d[1]; };

/* --- Colonnes d'un onglet, sans duplication --- */
C.nomCycle = c => c.apsa + (c.nom ? ', ' + c.nom : '');
C.annee = c => { const j = c.du ? NT.jour(c.du) : null; if (!j) return ''; const a = j.getMonth() >= 7 ? j.getFullYear() : j.getFullYear() - 1; return a + '-' + (a + 1); };
C.cleCycle = (par_, c) => (par_ === 'cycle' ? c.id : par_ === 'per' ? c.per : par_ === 'ca' ? c.ca : C.annee(c));
C.nomCle = (p, k) => { if (p === 'cycle') { const c = par(D().cycles, k); return c ? C.nomCycle(c) : 'Cycle supprimé'; } if (p === 'tout') return 'Ensemble'; if (!k) return 'Non précisé'; const l = (p === 'per' ? C.PER : p === 'ca' ? C.CA : []).filter(x => x[0] === k)[0]; return l ? l[1] : k; };
C.colsCle = (p, k, classe) => { const cy = D().cycles.filter(c => c.classe === classe && (p === 'tout' || C.cleCycle(p, c) === k)).map(c => c.id); return D().cols.filter(c => c.sous === 'eval' && cy.indexOf(c.cycle) >= 0 && C.estNum(c) && ['temps', 'distance', 'nombre', 'compteur'].indexOf(c.type) < 0 && !(c.type === 'auto' && ['temps', 'distance'].indexOf(C.rendu(c)) >= 0) && c.coef > 0); };
C.evalDe = (v, cy) => (v.cycle ? v.cycle === cy.id : v.classe === cy.classe && !!v.apsa && v.apsa.toLowerCase() === cy.apsa.toLowerCase() && D().cycles.filter(x => x.classe === cy.classe && x.apsa.toLowerCase() === cy.apsa.toLowerCase())[0] === cy);
C.colonnes = (o, s) => { const d = D(), cl = o.classe, ids = [], aj = l => l.forEach(i => { if (ids.indexOf(i) < 0 && C.col(i)) ids.push(i); }), cy = o.cycle && par(d.cycles, o.cycle);
  const cyc = f => d.cycles.filter(c => c.classe === cl && f(c)).map(c => c.id), deC = (l, f) => aj(d.cols.filter(c => l.indexOf(c.cycle) >= 0 && f(c)).map(c => c.id)), ev = l => aj(d.evals.filter(v => v.classe === cl && (!l || l.some(i => C.evalDe(v, par(d.cycles, i))))).map(v => 'ev:' + v.id));
  if (o.genre === 'apsa' && cy) { deC([cy.id], c => c.sous === s); if (s === 'comp') ev([cy.id]); }
  else if (o.genre === 'libre') aj(d.cols.filter(c => c.onglet === o.id).map(c => c.id));
  else if (o.genre === 'assid') { const a = (par(d.classes, cl) || { appels: {} }).appels, us = {}; Object.keys(a).forEach(j => Object.keys(a[j]).forEach(x => { us[a[j][x]] = 1; })); if (Object.keys(a).length) { aj(d.statuts.filter(s => s.id !== 'p' && (us[s.id] || s.id === 'a' || s.id === 'r')).map(s => 'as:' + s.id)); if (d.statuts.some(s => s.pts !== null)) aj(['as:pts']); } }
  if (o.genre === 'assid') aj(Object.keys((par(d.classes, cl) || { appels: {} }).appels).sort().map(j => 'ap:' + j));
  else if (o.genre === 'comp') { aj(d.cols.filter(c => c.classe === cl && c.type === 'comp').map(c => c.id)); ev(); }
  else if (o.genre === 'eval') deC(cyc(() => true), c => c.sous === 'eval');
  else if (o.genre === 'ca' || o.genre === 'per') { const l = cyc(c => c[o.genre] === o.cle); deC(l, c => c.sous === 'eval' || c.sous === 'comp'); ev(l); }
  else if (o.genre === 'synth') { const k = []; d.cycles.filter(c => c.classe === cl).forEach(c => { const x = C.cleCycle(o.par, c); if (k.indexOf(x) < 0) k.push(x); }); aj(k.map(x => 'mg:' + o.par + ':' + x)); if (k.length) aj(['mg:tout:']); }
  aj(o.liens.filter(l => !l.s || l.s === s).map(l => l.c));
  const ord = C.vue(o, s).ord; return ids.map((x, i) => ({ x: x, k: ord.indexOf(x) < 0 ? 1000 + i : ord.indexOf(x) })).sort((a, b) => a.k - b.k).map(x => x.x); };
C.vue = (o, s) => { const k = o.genre === 'apsa' ? s : '_'; return o.vues[k] || (o.vues[k] = C.vueD()); };
C.seances = cy => D().seances.filter(s => s.classe === cy.classe && (s.cycle ? s.cycle === cy.id : (() => { const l = par(D().lecons, s.lecon); return l && l.apsa.toLowerCase() === cy.apsa.toLowerCase() && (!cy.du || s.date >= cy.du) && (!cy.au || s.date <= cy.au); })())).sort((a, b) => (a.date + a.h < b.date + b.h ? -1 : 1));

/* --- Groupes --- */
C.membres = (g, j) => { const o = {}; g.mem.forEach(m => { if (m.du <= j && (!m.au || j < m.au)) o[m.e] = m.g; }); return o; };
/* Changer de groupe ferme l'appartenance en cours et en ouvre une autre : l'historique reste intact. */
C.affecter = (g, e, gr, j) => { const a = g.mem.filter(m => m.e === e && !m.au)[0]; if (a && a.g === gr) return; if (a) { if (a.du >= j) g.mem.splice(g.mem.indexOf(a), 1); else a.au = j; } if (gr) g.mem.push({ e: e, g: gr, du: j, au: '' }); };
C.elevesCfg = g => D().classes.filter(c => g.classes.indexOf(c.id) >= 0).reduce((a, c) => a.concat(c.eleves), []);
C.viol = (contr, ou) => contr.filter(x => ou[x.a] !== undefined && ou[x.b] !== undefined && (x.t === 'avec') !== (ou[x.a] === ou[x.b]));
C.former = p => { const al = p.alea || Math.random, n = p.n, ou = {}, fixe = p.fixe || {}, tous = p.ids.slice(), t = tous.map(() => 0), taille = [], cpt = [];
  for (let i = 0; i < n; i++) { taille.push(Math.floor(tous.length / n) + (i < tous.length % n ? 1 : 0)); cpt.push(0); }
  Object.keys(fixe).forEach(e => { if (tous.indexOf(e) >= 0 && fixe[e] < n) { ou[e] = fixe[e]; cpt[fixe[e]]++; } });
  let lib = NT.repartir(tous.filter(e => ou[e] === undefined), 1, al, p.mode === 'alea' ? p.genre : null)[0];
  const place = i => { ou[lib[i]] = undefined; }, reste = () => cpt.map((c, i) => i).filter(i => cpt[i] < taille[i]), dispo = () => { const r = reste(); return r.length ? r : cpt.map((c, i) => i); };
  if (p.mode === 'homo' || p.mode === 'hetero') { const v = e => p.val(e); lib = lib.filter(e => v(e) !== null).sort((a, b) => v(b) - v(a)).concat(lib.filter(e => v(e) === null)); }
  if (p.mode === 'homo') { let g = 0; lib.forEach(e => { while (g < n - 1 && cpt[g] >= taille[g]) g++; ou[e] = g; cpt[g]++; }); }
  else { let i = 0; while (i < lib.length) { let r = dispo(); if (p.mode === 'hetero' && Math.floor(i / n) % 2) r = r.reverse(); const debut = i; for (let k = 0; k < r.length && i < lib.length; k++) { ou[lib[i]] = r[k]; cpt[r[k]]++; i++; } if (i === debut) break; } }
  const contr = p.contr || []; let nv = C.viol(contr, ou).length;
  for (let k = 0; k < 6000 && nv; k++) { const x = C.viol(contr, ou)[0], a = al() < .5 ? x.a : x.b, e = fixe[a] === undefined ? a : a === x.a ? x.b : x.a; if (fixe[e] !== undefined) { if (C.viol(contr, ou).every(y => fixe[y.a] !== undefined && fixe[y.b] !== undefined)) break; continue; }
    const c = lib.filter(y => ou[y] !== ou[e]); if (!c.length) break; const f = c[Math.floor(al() * c.length)], q = ou[e]; ou[e] = ou[f]; ou[f] = q; const m = C.viol(contr, ou).length; if (m > nv || (m === nv && al() < .7)) { ou[f] = ou[e]; ou[e] = q; } else nv = m; }
  const g = Array.from({ length: n }, () => []); tous.forEach(e => g[ou[e]].push(e)); return { g: g, viol: C.viol(contr, ou) }; };
/* Groupes dynamiques : une colonne et des seuils explicites. Sans résultat, l'élève n'est pas classé. */
C.dynamique = (g, ids) => { const c = C.col(g.crit.c); if (!c) return null; const deg = c.type === 'comp', s = g.crit.s, noms = deg ? NT.DEGRES.slice(0, 4) : s.length ? s.map((x, i) => (i ? 'De ' + C.aff(c, s[i - 1]) + ' à moins de ' + C.aff(c, x) : 'Moins de ' + C.aff(c, x))).concat('À partir de ' + C.aff(c, s[s.length - 1])) : []; if (!noms.length) return null;
  const r = noms.map(() => []), sans = []; ids.forEach(e => { const v = deg ? C.val(c.id, e) : C.num(c.id, e); if (v === undefined || v === null || v.err || v === '#A' || v === '#N') { sans.push(e); return; } r[deg ? v : s.filter(x => v >= x).length].push(e); }); return { noms: noms, g: r, sans: sans }; };
C.rotation = (gr, at) => { const m = Math.max(gr.length, at.length); return at.length ? Array.from({ length: m }, (_, t) => gr.map((g, i) => at[(i + t) % m] || 'Pause')) : []; };
C.groupesE = (e, j) => D().cfgs.map(g => { const m = C.membres(g, j)[e], x = m && par(g.groupes, m); return x ? g.nom + ' : ' + x.nom : ''; }).filter(Boolean);

/* --- Statistiques --- */
C.stats = (col, ids) => { const v = ids.map(e => C.val(col.id, e)), ok = v.filter(x => x !== undefined && x !== '#A' && x !== '#N' && !(x && x.err)); const r = { n: ok.length, vide: v.filter(x => x === undefined).length, abs: v.filter(x => x === '#A').length, nn: v.filter(x => x === '#N').length };
  if (C.NUM.indexOf(col.type) >= 0) { const s = (col.type === 'grille' ? ids.map(e => C.num(col.id, e)).filter(x => typeof x === 'number') : ok.slice()).sort((a, b) => a - b); if (s.length) { r.moy = s.reduce((a, b) => a + b, 0) / s.length; r.med = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; r.min = s[0]; r.max = s[s.length - 1]; const k = Math.min(6, Math.max(1, Math.ceil(Math.sqrt(s.length)))), p = (r.max - r.min) / k || 1; r.hist = Array.from({ length: r.max === r.min ? 1 : k }, (_, i) => ({ a: r.min + i * p, b: r.min + (i + 1) * p, n: 0 })); s.forEach(x => { r.hist[Math.min(r.hist.length - 1, Math.floor((x - r.min) / p))].n++; }); } }
  else { const o = {}; ok.forEach(x => { const k = C.aff(col, x); o[k] = (o[k] || 0) + 1; }); r.rep = (col.type === 'comp' ? NT.DEGRES.slice(0, 4) : col.type === 'pres' ? D().statuts.map(s => s.nom) : col.type === 'icone' && NT.K.jeu(col) ? NT.K.jeu(col).items.map(i => i.nom) : Object.keys(o).sort()).map(k => [k, o[k] || 0]); } return r; };
C.fiche = e => { const c = C.classeE(e), d = D(); return c ? d.cols.filter(x => x.classe === c.id).map(x => x.id).concat(d.evals.filter(v => v.classe === c.id).map(v => 'ev:' + v.id)).map(i => ({ c: C.col(i), v: C.val(i, e) })).filter(x => x.v !== undefined && !(x.v && x.v.err)) : []; };

/* --- Création --- */
C.PRETS = { vide: ['Vide', []], mesure: ['Performance mesurée', [['perf', 'Essai 1', 'temps'], ['perf', 'Essai 2', 'temps'], ['eval', 'Performance', 'note', { max: 8 }], ['eval', 'Projet', 'note', { max: 12 }], ['comp', 'Gérer son effort', 'comp'], ['obs', 'À retenir', 'texte']]], jeu: ['Jeu et affrontement', [['perf', 'Matchs gagnés', 'nombre'], ['eval', 'Efficacité', 'note'], ['comp', 'Se démarquer', 'comp'], ['comp', 'Arbitrer', 'comp'], ['obs', 'À retenir', 'texte']]], prod: ['Production artistique ou acrobatique', [['eval', 'Composition', 'note', { max: 8 }], ['eval', 'Réalisation', 'note', { max: 12 }], ['comp', 'Tenir son rôle', 'comp'], ['obs', 'À retenir', 'texte']]] };
C.creerCol = (d, x) => { const c = C.vCol(Object.assign({ id: NT.id() }, x)); d.cols.push(c); d.vals[c.id] = {}; return c; };
C.creerApsa = (d, cl, x, pret, ton) => { const cy = { id: NT.id(), classe: cl, apsa: T(x.apsa, 40) || 'APSA', nom: T(x.nom, 40), ca: x.ca || '', per: x.per || '', du: x.du || '', au: x.au || '' }; d.cycles.push(cy); const o = C.vOnglet({ id: NT.id(), classe: cl, nom: x.titre || cy.apsa, genre: 'apsa', cycle: cy.id, ton: ton, sous: 'eval' }); d.onglets.push(o);
  const cr = (C.PRETS[pret] || C.PRETS.vide)[1].map(p => C.creerCol(d, Object.assign({ classe: cl, cycle: cy.id, sous: p[0], nom: p[1], type: p[2] }, p[3] || {}))); return { cy: cy, o: o, cols: cr }; };
C.exemple = d => { const c = d.classes[1], al = i => ((i * 7919 + 13) % 101) / 101, j = NT.lundi(new Date()); const a = C.creerApsa(d, c.id, { apsa: 'Handball', ca: '4', per: 'T1', du: NT.iso(NT.plus(j, -21)), au: NT.iso(NT.plus(j, 28)) }, 'jeu', 'bleu'), b = C.creerApsa(d, c.id, { apsa: 'Course en durée', ca: '5', per: 'T2', du: NT.iso(NT.plus(j, -70)), au: NT.iso(NT.plus(j, -28)) }, 'mesure', 'vert');
  c.eleves.forEach((x, i) => { const r = al(i + 1), s = (k, v) => { d.vals[k.id][x.id] = v; }; if (i % 11 !== 5) { s(a.cols[0], Math.round(r * 5)); s(a.cols[1], Math.round((8 + r * 11) * 2) / 2); s(a.cols[2], Math.floor(r * 4)); } else s(a.cols[1], '#A'); s(b.cols[0], Math.round(1500 - r * 420)); if (i % 9 !== 4) { s(b.cols[1], Math.round(1470 - r * 430)); s(b.cols[2], Math.round((3 + r * 5) * 2) / 2); } s(b.cols[3], Math.round((6 + al(i + 40) * 6) * 2) / 2); });
  d.onglets.push(C.vOnglet({ id: NT.id(), classe: c.id, nom: 'Synthèse', genre: 'synth', ton: 'marine', epingle: true }), C.vOnglet({ id: NT.id(), classe: c.id, nom: 'Assiduité', genre: 'assid', ton: 'turquoise' }));
  a.o.ico = 'ballon'; b.o.ico = 'coureur'; const en = NT.K.creer('Engagement'); d.jeux.push(en); const ke = C.creerCol(d, { classe: c.id, cycle: a.cy.id, sous: 'obs', nom: 'Engagement', type: 'icone', jeu: en.id, coef: 0 }); c.eleves.forEach((x, i) => { if (i % 5) d.vals[ke.id][x.id] = en.items[Math.floor(al(i + 9) * 4)].id; });
  const g = ['Rouges', 'Bleus', 'Verts', 'Jaunes'].map(n => ({ id: NT.id(), nom: n })); d.cfgs.push(C.vCfg({ id: NT.id(), nom: 'Équipes de handball', classes: [c.id], cycle: a.cy.id, groupes: g, mem: c.eleves.map((x, i) => ({ e: x.id, g: g[i % 4].id, du: NT.iso(NT.plus(j, -7)) })), ateliers: ['Match', 'Tir', 'Arbitrage', 'Passe à dix'] })); };
}
