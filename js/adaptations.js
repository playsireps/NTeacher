/* Adaptations : option désactivée par défaut. Jamais de motif ni de document, seulement ce qui aide à organiser le cours. */
{
const V = NT.V, F = NT.O, e = NT.esc;
const I = NT.ICO_A = {
  reglage: ['Curseurs', '<path d="M5 4v7M5 15v5M12 4v3M12 11v9M19 4v9M19 17v3"/><circle cx="5" cy="13" r="2"/><circle cx="12" cy="9" r="2"/><circle cx="19" cy="15" r="2"/>'],
  sansimpact: ['Sans saut', '<path d="M12 3v11M8 10l4 4 4-4M4 20h16"/><path d="M4 4l16 13"/>'],
  jauge: ['Jauge', '<path d="M3 18a9 9 0 0 1 18 0M12 18l-4-5"/><path d="M3 18h18"/>'],
  oeil: ['Œil', '<path d="M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'],
  sifflet: ['Sifflet', '<circle cx="9" cy="14" r="6"/><path d="M9 8h12v4h-6.300M9 5V2.500M13 5l1-2"/>'],
  pause: ['Pause', '<circle cx="12" cy="12" r="9"/><path d="M9.500 8.500v7M14.500 8.500v7"/>'],
  marche: ['Marche', '<circle cx="13" cy="4" r="1.800"/><path d="M12.500 8l-1.500 6 4 3 1 5M11 14l-3 7M12.500 8L8 11M12.500 8l3 4h3"/>'],
  duo: ['Binôme', '<circle cx="8" cy="7" r="3"/><circle cx="16" cy="7" r="3"/><path d="M2.500 20c0-5 2-8 5.500-8s5.500 3 5.500 8M14 12.500c4-1.500 7.500 1.500 7.500 7.500"/>']
};
const S = { mot: ['Mot des parents', '<rect x="2.500" y="5" width="19" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'], certif: ['Certificat médical', '<path d="M5 2.500h9l5 5v14H5z"/><path d="M12 10v7M8.500 13.500h7"/>'] };
const svg = p => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
NT.typesDefaut = () => [['Pratique adaptée', 'reglage'], ['Sans impact', 'sansimpact'], ['Intensité limitée', 'jauge'], ['Sans pratique physique', 'pause'], ['Rôle d’observateur', 'oeil'], ['Arbitre ou organisateur', 'sifflet']].map(x => ({ id: NT.id(), nom: x[0], ico: x[1] }));
const type = id => NT.d.adapt.types.filter(t => t.id === id)[0] || { nom: 'Adaptation', ico: 'reglage' };
const actives = (x, j) => (NT.d.adapt.on ? x.ad.filter(a => a.du <= j && j <= a.au) : []);
const court = d => NT.jour(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const quand = a => (a.du === a.au ? 'le ' + court(a.du) : 'du ' + court(a.du) + ' au ' + court(a.au));
NT.pastille = (x, j) => actives(x, j).map(a => { const t = type(a.t), l = S[a.src][0] + ' : ' + t.nom + ', ' + quand(a); return '<a class="pas p-' + a.src + '" href="#eleve-' + x.id + '" title="' + e(l) + '" aria-label="' + e(l) + '">' + svg(S[a.src][1]) + svg(I[t.ico][1]) + '</a>'; }).join('');
NT.recapA = (c, j) => { const l = c.eleves.filter(x => actives(x, j).length); if (!l.length) return '';
  return '<details class="recA"><summary>' + l.length + (l.length > 1 ? ' élèves avec une adaptation' : ' élève avec une adaptation') + '</summary><ul>' + l.map(x => actives(x, j).map(a => '<li><b>' + e(NT.nomE(x)) + '</b> ' + e(type(a.t).nom) + ' <span class="note">' + S[a.src][0] + ', ' + quand(a) + '</span></li>').join('')).join('') + '</ul></details>'; };
/* Retire les adaptations terminées : elles ne servent plus à organiser le cours. */
NT.finirA = (d, j) => { let n = 0; d.classes.forEach(c => c.eleves.forEach(x => { const k = x.ad.filter(a => a.au >= j); n += x.ad.length - k.length; x.ad = k; })); return n; };
V.blocA = x => { if (!NT.d.adapt.on) return ''; const s = NT.ui.src, auj = NT.iso(new Date());
  return '<section><h2>Adaptations</h2>' + (x.ad.length ? '<ul class="lig dem">' + x.ad.map(a => { const t = type(a.t); return '<li><div class="lad"><span class="pas p-' + a.src + '">' + svg(S[a.src][1]) + svg(I[t.ico][1]) + '</span><span><b>' + e(t.nom) + '</b><br>' + S[a.src][0] + ', ' + quand(a) + '</span></div>' + F.suppr('supA', x.id + '_' + a.id) + '</li>'; }).join('') + '</ul>' : '<p>Aucune adaptation en cours ou à venir.</p>') +
    '<form class="cad" data-f="ajoutA" data-v="' + x.id + '"><h2>Ajouter une adaptation</h2><fieldset><legend>Origine</legend><div class="seg lar">' + Object.keys(S).map(k => F.btn('srcA', svg(S[k][1]) + '<span>' + S[k][0] + '</span>', 'avi', k, 'id="src-' + k + '" aria-pressed="' + (s === k) + '"')).join('') + '</div></fieldset>' +
    '<div class="g2">' + F.ch('ad-t', 'Pendant le cours', F.sel('ad-t', NT.d.adapt.types.map(t => [t.id, t.nom]), NT.ui.typA)) + (s === 'mot' ? F.ch('ad-du', 'Cours du', F.inp('ad-du', auj, 'type="date" required')) : F.ch('ad-du', 'Début', F.inp('ad-du', auj, 'type="date" required')) + F.ch('ad-au', 'Fin', F.inp('ad-au', '', 'type="date" required'))) + '</div>' +
    '<p class="note">N’indiquez jamais le motif. ' + (s === 'mot' ? 'Un mot des parents vaut ici pour une seule date.' : 'Le certificat lui-même n’est pas enregistré.') + ' L’adaptation s’efface après sa date de fin.</p><p class="err" id="err" role="alert"></p><button class="b plein">Ajouter</button></form></section>'; };
V.adaptations = () => { const a = NT.d.adapt; return '<a class="ret" href="#reglages">Réglages</a>' + F.titre('Adaptations et inaptitudes') + (!a.on ?
  '<p>Affiche une icône à côté des élèves concernés pendant la période indiquée. L’origine reste visible : mot des parents ou certificat médical.</p><p class="att">Même sans motif, ces informations peuvent révéler l’état de santé d’un élève. Elles demandent une base légale renforcée, à faire valider par l’établissement et son DPO.</p>' +
    (NT.cle ? '<form data-f="activerA"><label class="cas"><input type="checkbox" id="a-san" required> <span>L’établissement a validé cet usage, ou j’essaie avec des élèves fictifs.</span></label><button class="b plein">Activer les adaptations</button></form>' : '<p>Cette option demande un code : ces données doivent être chiffrées.</p><a class="b plein" href="#reglages">Choisir un code</a>')
  : '<h2>Types proposés</h2><ul class="lig dem">' + a.types.map(t => '<li class="typ"><span class="pas">' + svg(I[t.ico][1]) + '</span><form data-f="typeA" data-v="' + t.id + '">' + F.inp('ty-' + t.id, t.nom, 'required maxlength="40" aria-label="Nom du type"') + F.sel('ti-' + t.id, Object.keys(I).map(k => [k, I[k][0]]), t.ico, 'aria-label="Icône"') + '<button class="b">Enregistrer</button></form>' + (a.types.length > 1 ? F.suppr('supTypeA', t.id) : '') + '</li>').join('') + '</ul>' +
    '<form class="cad" data-f="nouvTypeA"><h2>Ajouter un type</h2><div class="g2">' + F.ch('nt-n', 'Nom', F.inp('nt-n', '', 'required maxlength="40" aria-describedby="nt-n-a"'), 'Ce que l’élève fait en cours, jamais une maladie ou une blessure.') + F.ch('nt-i', 'Icône', F.sel('nt-i', Object.keys(I).map(k => [k, I[k][0]]))) + '</div><button class="b plein">Ajouter le type</button></form>' +
    '<section><h2>Désactiver</h2><p>Toutes les adaptations enregistrées seront effacées.</p>' + F.suppr('couperA', 'x', 'Désactiver et effacer') + '</section>'); };
NT.lignesA = x => (x.ad.length ? ['', 'Adaptations'].concat(x.ad.map(a => type(a.t).nom + ' : ' + S[a.src][0].toLowerCase() + ', ' + a.du + (a.au !== a.du ? ' au ' + a.au : ''))) : []);
}
