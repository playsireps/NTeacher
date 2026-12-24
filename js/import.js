/* Lecture d'une liste d'élèves (Pronote, École Directe, tableur). Tout se passe sur l'appareil.
   Seules quatre colonnes peuvent être reprises ; le reste n'est jamais conservé. Démarche reprise de Prof Pilote. */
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
/* Lecteur .xlsx minimal : première feuille, textes et nombres. */
L.xlsx = octets => {
  if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('Ce navigateur ne sait pas lire les fichiers Excel. Copiez le tableau et collez-le ici, ou enregistrez-le au format CSV.'));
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
const REC = { np: /^(eleves?|nom (et |de l eleve )?prenoms?|nom complet|nom de l eleve|nom prenom.*|prenom nom)$/, nom: /^(nom|noms|nom de famille|nom d usage)$/, prenom: /^(prenoms?|prenom (usuel|d usage))$/, classe: /^(classes?|division|classe de rattachement)$/ };
L.reconnaitre = lignes => {
  let t = -1, col = {};
  for (let i = 0; i < Math.min(10, lignes.length) && t < 0; i++) { const c = {}; lignes[i].forEach((v, j) => { const n = net(v); Object.keys(REC).forEach(k => { if (c[k] === undefined && REC[k].test(n)) c[k] = j; }); });
    if (c.np !== undefined || c.nom !== undefined || c.prenom !== undefined) { t = i; col = c; } }
  if (t < 0) col = { np: 0 };
  if (col.np === undefined && col.nom !== undefined && col.prenom === undefined) { col.np = col.nom; delete col.nom; }
  if (col.prenom !== undefined && col.nom !== undefined) delete col.np;
  const larg = Math.max.apply(null, lignes.map(l => l.length)), titres = []; for (let j = 0; j < larg; j++) titres.push((t >= 0 && lignes[t][j]) || 'Colonne ' + (j + 1));
  return { titres: titres, col: col, corps: lignes.slice(t + 1) };
};
const maj = m => m.length > 1 && m === m.toUpperCase() && m !== m.toLowerCase();
L.separer = s => { // « NOM Prénom », « Prénom NOM », « Nom, Prénom »
  s = s.replace(/\s+/g, ' ').trim(); if (s.indexOf(',') > 0) { const p = s.split(','); return { nom: p[0].trim(), prenom: p[1].trim() }; }
  const m = s.split(' '); if (m.length < 2) return { nom: '', prenom: s };
  if (maj(m[0])) { let i = 0; while (i < m.length - 1 && maj(m[i])) i++; return { nom: m.slice(0, i).join(' '), prenom: m.slice(i).join(' ') }; }
  if (maj(m[m.length - 1])) { let i = m.length; while (i > 1 && maj(m[i - 1])) i--; return { nom: m.slice(i).join(' '), prenom: m.slice(0, i).join(' ') }; }
  return { nom: m[0], prenom: m.slice(1).join(' ') };
};
/* format « court » : prénom et initiale, allongée seulement si deux élèves se confondent. */
L.eleves = (corps, col, format) => {
  const g = (l, k) => (col[k] === undefined || col[k] === '' ? '' : NT.texte(l[col[k]], 80));
  const l = corps.map(x => { const p = col.np !== undefined && col.np !== '' ? L.separer(g(x, 'np')) : { nom: g(x, 'nom'), prenom: g(x, 'prenom') }; p.classe = g(x, 'classe').slice(0, 40); return p; }).filter(p => p.nom || p.prenom);
  const court = (p, n) => (p.prenom || p.nom) + (p.prenom && p.nom ? ' ' + p.nom.slice(0, n) + (n < p.nom.length ? '.' : '') : '');
  l.forEach(p => { if (format === 'complet') { p.aff = (p.prenom + ' ' + p.nom).trim(); return; }
    let n = 1; const meme = l.filter(q => q !== p && q.classe === p.classe && q.prenom === p.prenom && q.nom !== p.nom);
    while (n < p.nom.length && meme.some(q => q.nom.slice(0, n) === p.nom.slice(0, n))) n++; p.aff = court(p, n); });
  return l.sort((a, b) => (a.nom + a.prenom).localeCompare(b.nom + b.prenom, 'fr')).map(p => ({ nom: NT.texte(p.aff, 60), classe: p.classe }));
};
}
