/* NConnect par fichier, sans connexion. Format provisoire « version 0 », à aligner sur la spécification commune.
   Les élèves y portent une référence propre à chaque échange ; la correspondance reste dans NTeacher. */
{
const X = NT.X = {}, T = NT.texte, par = (l, id) => l.filter(x => x.id === id)[0];
/* Emplacements prévus. NStudio : rien n'est transmis tant que « actif » est faux. */
X.LIENS = { nstudio: { nom: 'NStudio', actif: false } };
X.valider = (e, b) => { e.echanges = (Array.isArray(b.echanges) ? b.echanges.slice(0, 200) : []).filter(x => x && x.refs).map(x => { const r = {}; Object.keys(x.refs).slice(0, 200).forEach(k => { if (/^[a-f0-9]{16}$/.test(k)) r[k] = T(x.refs[k], 32); }); return { id: T(x.id, 32), cycle: T(x.cycle, 32), le: T(x.le, 10), refs: r }; }); };
X.creer = (d, cy, o) => { const c = par(d.classes, cy.classe), refs = {}, inv = {}, j = NT.iso(new Date()); c.eleves.forEach(x => { const r = NT.id(); refs[r] = x.id; inv[x.id] = r; }); const ech = { id: NT.id(), cycle: cy.id, le: j, refs: refs };
  const f = { format: 'nconnect', version: 0, sens: 'aller', echange: ech.id, emetteur: 'NTeacher', cree: j, activite: { apsa: cy.apsa, champ: cy.ca, debut: cy.du, fin: cy.au }, eleves: c.eleves.map(x => ({ ref: inv[x.id], etiquette: o.noms ? NT.nomE(x) : x.code })) };
  if (o.groupes) f.groupes = d.cfgs.filter(g => !g.archive && g.classes.indexOf(c.id) >= 0 && (!g.cycle || g.cycle === cy.id)).map(g => { const m = NT.C.membres(g, j); return { nom: g.nom, groupes: g.groupes.map(x => ({ nom: x.nom, eleves: Object.keys(m).filter(e => m[e] === x.id && inv[e]).map(e => inv[e]) })) }; });
  if (o.seances) f.seances = NT.C.seances(cy).map(s => { const l = par(d.lecons, s.lecon); return { date: s.date, heure: s.h, duree: s.duree, titre: l ? l.titre : '', objectif: l ? (l.je + (l.pour ? ' pour ' + l.pour : '')) : '' }; });
  if (o.cols) f.attendus = d.cols.filter(k => k.cycle === cy.id && ['formule', 'bareme'].indexOf(k.type) < 0).map(k => ({ cle: k.id, nom: k.nom, type: k.type, max: k.type === 'note' ? k.max : undefined }));
  d.echanges.push(ech); d.echanges = d.echanges.slice(-200); return f; };
const TY = ['note', 'nombre', 'temps', 'distance', 'pourcent', 'comp', 'texte', 'case', 'date'];
/* Résultats reçus : { format:'nconnect', sens:'retour', echange, resultats:[{ ref, cle?, nom, type, max?, valeur }] } */
X.analyser = (d, f) => { if (!f || f.format !== 'nconnect') throw new Error('Ce fichier n’est pas un fichier NConnect.'); if (f.version !== 0) throw new Error('Cette version de NConnect n’est pas encore prise en charge.'); if (f.sens !== 'retour') throw new Error('Ce fichier contient une préparation, pas des résultats.');
  const e = d.echanges.filter(x => x.id === f.echange)[0]; if (!e) throw new Error('Ce fichier ne correspond à aucun envoi fait depuis cet appareil.'); const cy = par(d.cycles, e.cycle); if (!cy) throw new Error('Le cycle de cet envoi a été supprimé.');
  const cols = {}, r = { cycle: cy, cols: [], ok: 0, refuses: 0, change: 0 }; (Array.isArray(f.resultats) ? f.resultats.slice(0, 20000) : []).forEach(x => { const el = x && e.refs[x.ref], cl = el && NT.C.classeE(el); if (!cl || cl.id !== cy.classe) { r.refuses++; return; }
    const k0 = x.cle && par(d.cols, x.cle), nom = T(x.nom, 50), key = k0 && k0.cycle === cy.id ? k0.id : 'n:' + nom.toLowerCase(); if (key === 'n:') { r.refuses++; return; }
    if (!cols[key]) { const deja = key.slice(0, 2) === 'n:' ? d.cols.filter(c => c.cycle === cy.id && c.nom.toLowerCase() === nom.toLowerCase() && c.type === x.type)[0] : k0; if (!deja && TY.indexOf(x.type) < 0) { r.refuses++; return; } cols[key] = { col: deja || NT.C.vCol({ id: NT.id(), classe: cy.classe, cycle: cy.id, sous: x.type === 'comp' ? 'comp' : x.type === 'note' ? 'eval' : x.type === 'texte' ? 'obs' : 'perf', nom: nom, type: x.type, max: x.max }), neuve: !deja, vals: {} }; r.cols.push(cols[key]); }
    const c = cols[key].col, v = NT.C.vVal(c, x.valeur); if (v === undefined || (c.type === 'note' && typeof v === 'number' && (v < 0 || v > c.max))) { r.refuses++; return; } const av = (d.vals[c.id] || {})[el]; if (av !== undefined && av !== v) r.change++; cols[key].vals[el] = v; r.ok++; }); r.cols = r.cols.filter(c => Object.keys(c.vals).length); return r; };
X.appliquer = (d, r) => r.cols.forEach(x => { if (x.neuve) d.cols.push(x.col); d.vals[x.col.id] = Object.assign(d.vals[x.col.id] || {}, x.vals); });
}
