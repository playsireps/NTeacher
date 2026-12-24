/* Lecture d'une liste d'élèves (Pronote, École Directe, tableur). Tout se passe sur l'appareil.
   L'enseignant choisit chaque colonne ; les colonnes interdites ne sont jamais reprises. Démarche reprise de Prof Pilote. */
{
const L = NT.listes = {};
const net = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
L.decoder = octets => { // UTF-8, sinon Windows-1252 (exports Excel et Pronote)
  const u = new Uint8Array(octets);
  if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(u);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (x) { return new TextDecoder('windows-1252').decode(u); }
};
L.tableau = txt => {
  txt = String(txt).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'); const tete = txt.split('\n').slice(0, 10).join('\n');
  const sep = ['\t', ';', ','].map(s => [s, tete.split(s).length]).sort((a, b) => b[1] - a[1])[0], S = sep[1] > 1 ? sep[0] : '\t';
  const out = []; let l = [], c = '', q = false;
  for (let i = 0; i < txt.length; i++) { const x = txt[i];
    if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"' && !c) q = true; else if (x === S) { l.push(c.trim()); c = ''; } else if (x === '\n') { l.push(c.trim()); out.push(l); l = []; c = ''; } else c += x; }
  l.push(c.trim()); out.push(l);
  return out.filter(r => r.some(Boolean)).slice(0, 2000);
};
/* Export .xls des logiciels de vie scolaire : souvent une page web ou un texte renommé. */
L.xls = octets => { const u = new Uint8Array(octets); if (u[0] === 0xd0 && u[1] === 0xcf) throw new Error('Cet ancien format Excel n’est pas lu. Ouvrez-le et enregistrez-le en .xlsx ou CSV, ou copiez-collez le tableau.');
  if (u[0] === 0x50 && u[1] === 0x4b) return L.classeur(octets);
  const t = L.decoder(octets); if (!/<table/i.test(t)) return L.tableau(t);
  return Array.from(new DOMParser().parseFromString(t, 'text/html').querySelectorAll('tr')).slice(0, 2000).map(r => Array.from(r.children).map(c => c.textContent.replace(/\s+/g, ' ').trim())).filter(r => r.some(Boolean)); };
/* Lecteur .xlsx et .ods minimal : première feuille, textes et nombres. */
L.classeur = octets => {
  if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('Ce navigateur ne sait pas lire ce type de fichier. Copiez le tableau et collez-le ici, ou enregistrez-le au format CSV.'));
  const d = new DataView(octets), u = new Uint8Array(octets); let f = octets.byteLength - 22;
  while (f >= 0 && d.getUint32(f, true) !== 0x06054b50) f--;
  if (f < 0) return Promise.reject(new Error('Ce fichier Excel n’est pas lisible.'));
  const z = {}; let p = d.getUint32(f + 16, true);
  for (let n = d.getUint16(f + 10, true); n > 0 && d.getUint32(p, true) === 0x02014b50; n--) {
    const a = d.getUint16(p + 28, true), nom = new TextDecoder().decode(u.subarray(p + 46, p + 46 + a));
    z[nom] = { m: d.getUint16(p + 10, true), t: d.getUint32(p + 20, true), brut: d.getUint32(p + 24, true), o: d.getUint32(p + 42, true) };
    p += 46 + a + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  const lire = nom => { const e = z[nom]; if (!e) return Promise.resolve(null); if (e.brut > 2e7) return Promise.reject(new Error('Ce fichier Excel est trop volumineux.'));
    const deb = e.o + 30 + d.getUint16(e.o + 26, true) + d.getUint16(e.o + 28, true), b = u.slice(deb, deb + e.t);
    const s = e.m === 0 ? new Blob([b]) : new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Response(s).text().then(t => new DOMParser().parseFromString(t, 'application/xml')); };
  if (z['content.xml']) return lire('content.xml').then(x => { const f = x.getElementsByTagName('table:table')[0]; if (!f) throw new Error('Aucune feuille lisible dans ce fichier.');
    return Array.from(f.getElementsByTagName('table:table-row')).slice(0, 2000).map(l => { const o = []; Array.from(l.children).forEach(c => { if (!/table-cell$/.test(c.nodeName)) return; const n = Math.min(+(c.getAttribute('table:number-columns-repeated') || 1), 60), v = c.getAttribute('office:date-value') || Array.from(c.getElementsByTagName('text:p')).map(p => p.textContent).join(' '); for (let i = 0; i < n && o.length < 200; i++) o.push(String(v).trim()); }); while (o.length && !o[o.length - 1]) o.pop(); return o; }).filter(r => r.some(Boolean)); });
  const feuille = Object.keys(z).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1))[0];
  if (!feuille) return Promise.reject(new Error('Aucune feuille lisible dans ce fichier.'));
  const tx = n => Array.from(n.getElementsByTagName('t')).filter(t => t.parentNode.nodeName !== 'rPh').map(t => t.textContent).join('');
  return Promise.all([lire(feuille), lire('xl/sharedStrings.xml')]).then(r => {
    const ss = r[1] ? Array.from(r[1].getElementsByTagName('si')).map(tx) : [];
    return Array.from(r[0].getElementsByTagName('row')).slice(0, 2000).map(l => { const o = [];
      Array.from(l.getElementsByTagName('c')).forEach(c => { const m = /^[A-Z]+/.exec(c.getAttribute('r') || ''), i = m ? m[0].split('').reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : o.length; if (i > 200) return;
        const v = c.getElementsByTagName('v')[0], t = c.getAttribute('t'); o[i] = (t === 's' ? ss[+(v && v.textContent)] : t === 'inlineStr' ? tx(c) : v ? v.textContent : '') || ''; });
      return Array.from(o, x => String(x || '').trim()); }).filter(x => x.some(Boolean)); });
};
/* Champs proposés. « multi » : plusieurs colonnes possibles. */
L.CHAMPS = [['', 'Ne pas importer'], ['np', 'Nom et prénom (même colonne)'], ['nom', 'Nom de famille'], ['prenom', 'Prénom'], ['classe', 'Classe'], ['groupe', 'Groupe'], ['sexe', 'Sexe'], ['ne', 'Date de naissance'], ['an', 'Naissance, année seulement'], ['opt', 'Option ou spécialité'], ['inf', 'Autre information']];
L.MULTI = ['', 'opt', 'inf'];
L.SOURCES = [['auto', 'Détection automatique', 'Les colonnes sont reconnues d’après leurs intitulés. Vérifiez la correspondance avant d’importer.', 'auto'],
  ['pronote', 'Pronote', 'Affichez la liste des élèves, puis exportez-la en CSV, ou copiez la liste et collez-la ici. Les noms sont souvent écrits « NOM Prénom » dans une seule colonne.', 'np'],
  ['ed', 'École Directe', 'Exportez la liste de la classe en Excel ou CSV, ou copiez le tableau et collez-le ici.', 'np'],
  ['autre', 'Autre logiciel ou tableur', 'Tout tableau avec une ligne d’intitulés et une ligne par élève.', 'auto']];
const REC = [['np', /^(eleves?|nom (et |de l eleve )?prenoms?.*|nom complet|nom de l eleve|identite|prenom (et )?nom)$/], ['nom', /^(nom|noms|nom de famille|nom d usage|nom eleve)$/], ['prenom', /^(prenoms?|prenom (usuel|d usage|eleve))$/],
  ['classe', /^(classes?|division|classe (de rattachement|actuelle)|structure)$/], ['groupe', /^(groupes?|demi groupe|groupe(s)? .*)$/], ['sexe', /^(sexe|genre|civilite|[fgmh] ?[fgmh])$/], ['ne', /^(ne e? ?le|nee le|ne le|naissance|(date|jour) (de )?(naissance|naiss).*|date naiss)$/], ['opt', /^(options?.*|enseignements? optionnels?.*|specialites?.*|langues?.*|lv ?[abc123].*)$/]];
const INTERDIT = /\b(ine|securite sociale|nir|responsables?|parents?|mere|pere|tuteur|adresse|rue|code postal|ville|commune|telephone|tel|portable|mobile|mail|mel|courriel|email|nationalite|pays|origine|boursier|bourse|pai|pap|pps|ppre|ulis|segpa|handicap|sante|medical|medecin|allergie|vaccin|inapte|inaptitude|dispense|religion|regime alimentaire)\b/;
L.interdite = t => INTERDIT.test(net(t));
L.analyser = (lignes, source) => {
  let t = -1;
  for (let i = 0; i < Math.min(12, lignes.length) && t < 0; i++) if (lignes[i].some(v => /^(np|nom|prenom)$/.test((REC.filter(r => r[1].test(net(v)))[0] || [])[0]))) t = i;
  const m = { etape: 2, source: source || 'auto', lignes: lignes, tete: t, map: [], ordre: ((L.SOURCES.filter(s => s[0] === source)[0]) || L.SOURCES[0])[3], format: 'court', par: 'classe', noms: {}, off: {}, offC: {} };
  L.titrer(m); return m;
};
L.titrer = m => { const l = m.lignes, larg = Math.max.apply(null, l.map(x => x.length)), pris = {}; m.titres = []; m.map = [];
  for (let j = 0; j < larg; j++) { const v = m.tete >= 0 ? l[m.tete][j] || '' : ''; m.titres.push(v || 'Colonne ' + (j + 1)); const r = !v || L.interdite(v) ? null : REC.filter(x => x[1].test(net(v)) && (L.MULTI.indexOf(x[0]) >= 0 || !pris[x[0]]))[0]; m.map.push(r ? r[0] : ''); if (r) pris[r[0]] = 1; }
  if (m.tete < 0) m.map[0] = 'np';
  if (pris.nom && !pris.prenom && !pris.np) m.map[m.map.indexOf('nom')] = 'np'; else if (pris.nom && pris.prenom && pris.np) m.map[m.map.indexOf('np')] = '';
  m.noms = {}; m.off = {}; m.offC = {}; };
L.corps = m => m.lignes.slice(m.tete + 1);
L.sexe = s => { s = net(s); return /^(f|fille|feminin|femme|mme|mlle|madame|mademoiselle)$/.test(s) ? 'F' : /^(m|g|h|garcon|masculin|homme|monsieur|mr)$/.test(s) ? 'M' : ''; };
L.date = s => { s = String(s || '').trim(); let m, a, b, c; const D = new Date();
  if (/^(19|20)\d\d$/.test(s)) return s;
  if (/^\d{5}(\.\d+)?$/.test(s) && +s > 20000 && +s < 60000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5); return d.toISOString().slice(0, 10); } // date Excel
  if ((m = /^(\d{4})-(\d\d?)-(\d\d?)/.exec(s))) { a = +m[1]; b = +m[2]; c = +m[3]; } else if ((m = /^(\d\d?)[/.\- ](\d\d?)[/.\- ](\d{4}|\d\d)$/.exec(s))) { a = +m[3]; b = +m[2]; c = +m[1]; if (a < 100) a += a + 2000 > D.getFullYear() ? 1900 : 2000; } else return '';
  const d = new Date(a, b - 1, c); return a > 1900 && a <= D.getFullYear() && d.getMonth() === b - 1 && d.getDate() === c ? NT.iso(d) : ''; };
L.options = s => String(s || '').split(/[,;|/\n]+/).map(o => NT.texte(o, 40)).filter(Boolean);
const maj = m => m.length > 1 && m === m.toUpperCase() && m !== m.toLowerCase();
L.separer = (s, ordre) => { // « NOM Prénom », « Prénom NOM », « Nom, Prénom »
  s = s.replace(/\s+/g, ' ').trim(); if (s.indexOf(',') > 0) { const p = s.split(','); return { nom: p[0].trim(), prenom: p[1].trim() }; }
  const m = s.split(' '); if (m.length < 2) return { nom: '', prenom: s };
  if (maj(m[0])) { let i = 0; while (i < m.length - 1 && maj(m[i])) i++; return { nom: m.slice(0, i).join(' '), prenom: m.slice(i).join(' ') }; }
  if (maj(m[m.length - 1])) { let i = m.length; while (i > 1 && maj(m[i - 1])) i--; return { nom: m.slice(i).join(' '), prenom: m.slice(0, i).join(' ') }; }
  if (ordre === 'pn') return { nom: m.slice(1).join(' '), prenom: m[0] };
  return { nom: m[0], prenom: m.slice(1).join(' ') };
};
/* format « court » : prénom et initiale, allongée seulement si deux élèves se confondent. */
L.eleves = m => {
  const idx = k => m.map.reduce((a, x, j) => (x === k ? a.concat(j) : a), []), un = k => idx(k)[0], g = (l, k) => (un(k) === undefined ? '' : NT.texte(l[un(k)], 80));
  const l = L.corps(m).map((x, n) => { const p = un('np') !== undefined ? L.separer(g(x, 'np'), m.ordre) : { nom: g(x, 'nom'), prenom: g(x, 'prenom') };
    const d = L.date(g(x, un('ne') !== undefined ? 'ne' : 'an')), gr = g(x, 'groupe').slice(0, 40), cl = g(x, 'classe').slice(0, 40), parG = m.par === 'groupe' && un('groupe') !== undefined;
    return Object.assign(p, { n: n, cle: parG ? gr : cl, cl: parG ? cl : '', gr: parG ? '' : gr, sexe: L.sexe(g(x, 'sexe')), ne: un('ne') !== undefined ? d : d.slice(0, 4),
      opt: idx('opt').reduce((a, j) => a.concat(L.options(x[j])), []).filter((o, i, a) => a.indexOf(o) === i).slice(0, 12), inf: idx('inf').map(j => ({ k: NT.texte(m.titres[j], 40), v: NT.texte(x[j], 80) })).filter(o => o.v).slice(0, 12) }); }).filter(p => p.nom || p.prenom);
  l.forEach(p => { if (m.format === 'complet') p.aff = (p.prenom + ' ' + p.nom).trim(); else if (m.format === 'prenom') p.aff = p.prenom || p.nom; else {
    let n = 1; const meme = l.filter(q => q !== p && q.cle === p.cle && q.prenom === p.prenom && q.nom !== p.nom);
    while (n < p.nom.length && meme.some(q => q.nom.slice(0, n) === p.nom.slice(0, n))) n++;
    p.aff = (p.prenom || p.nom) + (p.prenom && p.nom ? ' ' + p.nom.slice(0, n) + (n < p.nom.length ? '.' : '') : ''); } p.aff = NT.texte(p.aff, 60); });
  return l.sort((a, b) => (a.nom + ' ' + a.prenom).localeCompare(b.nom + ' ' + b.prenom, 'fr'));
};
}
