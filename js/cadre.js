/* Passage aux vrais élèves : accord, import, documents, droits, incident, installation. */
{
const e = NT.esc, V = NT.V, F = NT.O; // F : fabriques de formulaire partagées par vues.js
const R = () => (NT.d.accord ? NT.d.accord : { resp: '[responsable du traitement à indiquer]', dpo: '[coordonnées du DPO à indiquer]', base: '[base légale à confirmer]' });
const DON = () => 'nom affiché de l’élève (par défaut prénom et initiale), classe, présence, groupe et degrés de maîtrise' + (NT.d.adapt.on ? ', adaptations du cours (type, dates et origine : mot des parents ou certificat médical, sans motif)' : '');
const fin = () => (NT.d.fin ? NT.dateLongue(NT.d.fin) + ' ' + NT.d.fin.slice(0, 4) : 'date à fixer dans les réglages');

NT.DOCS = {
  accord: ['Demande d’accord au chef d’établissement', () => `Objet : demande d’accord pour utiliser l’application N’Teacher en EPS

Bonjour,

Je souhaite utiliser N’Teacher pour préparer mes cours d’EPS, faire l’appel et suivre les acquis de mes élèves. Comme l’application enregistre des données d’élèves, j’ai besoin de votre accord avant de commencer, et de l’avis du délégué à la protection des données.

Ce qui serait enregistré : ${DON()}. ${NT.d.adapt.on ? 'Les adaptations peuvent révéler l’état de santé : j’ai besoin de votre validation expresse et de l’avis du DPO sur l’exception de l’article 9 du RGPD. Aucun motif, aucun certificat numérisé' : 'Aucune donnée de santé'}, aucune donnée de famille, d’adresse ou de naissance, aucune photo.

Où : uniquement sur mon appareil professionnel, chiffré par un code que je suis seul à connaître. L’application n’a ni compte, ni serveur de données, ni publicité, ni intelligence artificielle.

Combien de temps : jusqu’à la date d’effacement réglée dans l’application, au plus tard à la fin de l’année scolaire.

Pourriez-vous m’indiquer :
1. si vous donnez votre accord et, si besoin, à quelles conditions ;
2. la base légale retenue et les coordonnées du DPO à faire figurer dans l’information des familles ;
3. si une analyse d’impact est nécessaire ;
4. si le traitement peut être inscrit au registre de l’établissement ?

Je vous joins un projet de fiche de registre et de notice pour les familles. L’application n’a pas fait l’objet d’un audit de sécurité indépendant ; je peux vous la montrer quand vous le souhaitez.

Bien cordialement,
[Nom]
Professeur d’EPS`],
  notice: ['Notice pour les élèves et les familles', () => `Suivi des élèves en EPS : information sur les données personnelles
Projet à faire valider par l’établissement

L’enseignant d’EPS utilise l’application N’Teacher pour organiser ses cours.

Responsable du traitement : ${R().resp}
Délégué à la protection des données : ${R().dpo}
Pourquoi : préparer les cours, faire l’appel, former des groupes et suivre les acquis.
Base légale : ${R().base}
Données utilisées : ${DON()}.
D’où elles viennent : de la liste de classe de l’établissement et des observations de l’enseignant.
Qui les voit : l’enseignant. Elles restent sur son appareil, chiffrées. Une copie n’est transmise que si l’établissement l’autorise.
Durée : effacement prévu le ${fin()}.
Transfert hors de l’Union européenne : l’application n’en effectue aucun.
Décision automatisée : aucune. Il n’y a pas d’intelligence artificielle.

Vos droits : vous pouvez demander à voir, corriger ou limiter ces données et, selon le cas, les effacer ou vous opposer à leur utilisation. Adressez-vous à l’établissement ou au délégué à la protection des données. La réponse est due en principe dans le mois.
Si la réponse ne vous convient pas, vous pouvez saisir la CNIL sur www.cnil.fr.`],
  registre: ['Fiche pour le registre des traitements', () => `Fiche de registre : suivi des élèves en EPS avec N’Teacher
Projet à compléter et valider par le responsable du traitement et le DPO

Responsable du traitement : ${R().resp}
DPO : ${R().dpo}
Finalités : préparation des cours, appel, constitution de groupes, suivi des acquis.
Base légale : ${R().base}
Personnes concernées : élèves des classes de l’enseignant, le plus souvent mineurs.
Données : ${DON()} ; suivi des demandes de droits ; journal des exports et suppressions.
Données sensibles : ${NT.d.adapt.on ? 'les adaptations peuvent révéler l’état de santé. Exception de l’article 9 : [à déterminer avec le DPO]. Effacement après la date de fin.' : 'aucune prévue.'} Des textes libres existent (critères, fiches, noms de classe) : consigne de ne rien y inscrire de personnel.
Destinataires : l’enseignant. Exports sous sa responsabilité.
Sous-traitants : aucun pour les données d’élèves. Hébergeur de la page (code seul) : [à compléter].
Transferts hors UE : aucun par l’application ; hébergeur de la page à vérifier.
Conservation : effacement prévu le ${fin()}, et effacement si l’application reste ${NT.r.purge} jours sans être ouverte. L’effacement a lieu à l’ouverture suivante.
Sécurité : chiffrement AES-GCM 256, clé dérivée du code par PBKDF2 (600 000 itérations) et jamais enregistrée, verrouillage après ${NT.r.veille} minutes, sauvegardes chiffrées.
Limites connues : pas d’audit indépendant ; un appareil infecté ou une extension de navigateur peut lire l’écran ouvert ; un code oublié rend les données illisibles.
Analyse d’impact : nécessité à apprécier par le DPO.`],
  incident: ['Alerte en cas de perte, de vol ou d’accès', () => `Objet : URGENT, incident possible sur des données d’élèves

Bonjour,

Je vous signale un incident dont j’ai pris connaissance le [date] à [heure].

Ce qui s’est passé : [perte, vol, appareil laissé ouvert, fichier envoyé par erreur…]
Appareil ou fichier concerné : [à préciser]
Données : ${DON()}.
Classes concernées : ${NT.d.classes.map(c => c.nom + ' (' + c.eleves.length + ' élèves)').join(', ') || '[à préciser]'}
Protection : ${NT.cle ? 'données chiffrées par un code' : '[code activé ou non]'}. Application ouverte au moment des faits : [oui ou non].
Déjà fait : [appareil verrouillé à distance, fichier supprimé…]

Le responsable du traitement doit évaluer le risque avec le DPO. Si une notification à la CNIL est nécessaire, elle doit être faite au plus tard 72 heures après la prise de connaissance.

Bien cordialement,
[Nom]`]
};

/* Premier lancement : un code, puis la liste. */
V.bienvenue = () => '<section class="bien"><img src="assets/logo.png" alt="N’Teacher" width="300" height="300"><div><h1>Bienvenue</h1>' + V.poser(true) +
  (NT.coffre.possible() ? '<form data-f="proteger"><input class="invisible" type="text" autocomplete="username" value="N’Teacher" tabindex="-1" aria-hidden="true" readonly>' +
    F.ch('n-1', 'Choisissez un code', '<input id="n-1" type="password" autocomplete="new-password" minlength="8" required aria-describedby="n-1-a">', 'Au moins 8 caractères. Il chiffre vos données sur cet appareil. Un code oublié ne peut pas être retrouvé.') +
    F.ch('n-2', 'Répétez-le', '<input id="n-2" type="password" autocomplete="new-password" required>') + '<input id="n-3" type="hidden" value="' + NT.finAnnee(new Date()) + '"><p class="err" id="err" role="alert"></p><button class="b plein gros" id="b-prot">Commencer</button></form>' : '<p class="att">Ce navigateur ne permet pas le chiffrement. Vous pouvez seulement essayer les exemples.</p>') +
  '<div class="acts haut">' + F.btn('essayer', 'Essayer avec des exemples') + '<a class="b nu" href="#partager">Restaurer une sauvegarde</a></div><p class="note">Vos données restent sur cet appareil. Elles seront effacées le ' + NT.dateLongue(NT.finAnnee(new Date())) + ', date modifiable dans les réglages.</p></div></section>';
/* Installation : bouton quand le navigateur le propose, consigne sur iPad et iPhone. */
V.poser = court => { const pwa = !!document.querySelector('link[rel=manifest]') && /^http/.test(location.protocol), ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (NT.installee()) return court ? '' : '<p>N’Teacher est installée sur cet appareil. ' + NT.ui.hors + '</p>';
  if (!pwa) return court ? '' : '<p>' + NT.ui.hors + ' L’installation se fait depuis l’adresse où vous déposez N’Teacher.</p>';
  if (NT.poser) return '<div class="pose"><p>Installez N’Teacher pour l’ouvrir comme une application, même sans connexion.</p>' + F.btn('installer', 'Installer l’application', 'vert') + '</div>';
  if (ios) return '<div class="pose"><p><b>Installez d’abord l’application</b>, puis ouvrez-la par son icône pour choisir votre code :</p><ol class="inc"><li>touchez Partager dans Safari ;</li><li>choisissez « Sur l’écran d’accueil ».</li></ol></div>';
  return court ? '' : '<p>Ouvrez le menu du navigateur, puis « Installer » ou « Ajouter à l’écran d’accueil ». ' + NT.ui.hors + '</p>'; };
V.accord = () => { const a = NT.d.accord || { resp: '', dpo: '', base: '', le: NT.iso(new Date()) };
  return '<a class="ret" href="#conformite">Confidentialité et conformité</a>' + F.titre('Accord de l’établissement', NT.d.accord ? F.suppr('retirerAccord', 'x', 'Retirer l’accord') : '') + '<p>Facultatif dans l’application : notez ici la réponse de l’établissement. Elle complète la notice aux familles et la fiche de registre.</p><form data-f="accord"><div class="g2">' +
    F.ch('a-re', 'Responsable du traitement', F.inp('a-re', a.resp, 'required maxlength="120" aria-describedby="a-re-a"'), 'Par exemple : le chef d’établissement, avec le nom de l’établissement.') + F.ch('a-dp', 'Contact du DPO', F.inp('a-dp', a.dpo, 'required maxlength="160"')) +
    F.ch('a-ba', 'Base légale retenue', F.inp('a-ba', a.base, 'required maxlength="200" aria-describedby="a-ba-a"'), 'À reprendre de la réponse de l’établissement. Selon la CNIL, ce peut être la mission d’intérêt public.') + F.ch('a-le', 'Date de l’accord', F.inp('a-le', a.le, 'type="date" required')) + '</div>' +
    '<label class="cas"><input type="checkbox" id="a-ok" required> <span>J’ai reçu cet accord.</span></label><button class="b plein">Enregistrer l’accord</button></form><p class="note">C’est votre déclaration. L’application ne la vérifie pas et n’affiche aucun label de conformité.</p>'; };

V.importer = () => { const m = NT.imp; if (!m) return '<a class="ret" href="#classes">Mes classes</a>' + F.titre('Importer une liste') + '<div class="deux"><section class="cad"><h2>Coller un tableau</h2><form data-f="coller">' + F.ch('m-tx', 'Tableau copié', F.zone('m-tx', '', 8, 'required aria-describedby="m-tx-a"'), 'Dans Pronote, École Directe ou un tableur : sélectionnez la liste avec ses titres de colonnes, copiez, puis collez ici.') + '<button class="b plein">Lire le tableau</button></form></section>' +
      '<section class="cad"><h2>Choisir un fichier</h2>' + F.ch('m-fi', 'Fichier CSV, TXT ou Excel (.xlsx)', '<input type="file" id="m-fi" accept=".csv,.txt,.tsv,.xlsx">') + '<p class="note">Le fichier est lu sur cet appareil. Les dates de naissance, adresses, responsables et autres colonnes ne sont jamais reprises.</p></section></div><p class="err" id="err" role="alert"></p>';
  const el = NT.listes.eleves(m.corps, m.col, m.format), g = {}; el.forEach(x => { const c = x.classe || ''; (g[c] = g[c] || []).push(x); });
  const op = [['', 'Aucune']].concat(m.titres.map((t, i) => [String(i), t])), s = (k, l) => F.ch('m-' + k, l, F.sel('m-' + k, op, m.col[k] === undefined ? '' : String(m.col[k]), 'data-m="' + k + '"'));
  const pris = Object.keys(m.col).map(k => m.col[k]).filter(x => x !== undefined && x !== ''), ign = m.titres.filter((t, i) => pris.indexOf(i) < 0), sans = !!g[''];
  return F.titre('Vérifier la liste', F.btn('imAnnuler', 'Recommencer')) + '<div class="g2">' + s('np', 'Nom et prénom (une colonne)') + s('nom', 'Nom') + s('prenom', 'Prénom') + s('classe', 'Classe') + '</div>' + (ign.length ? '<p class="note">Colonnes ignorées : ' + e(ign.join(', ')) + '</p>' : '') +
    '<fieldset><legend>Affichage des élèves</legend><div class="seg lar">' + [['court', 'Prénom et initiale'], ['complet', 'Prénom et nom']].map(x => F.btn('imFormat', x[1], '', x[0], 'id="mf-' + x[0] + '" aria-pressed="' + (m.format === x[0]) + '"')).join('') + '</div></fieldset>' +
    '<section><h2>' + el.length + (el.length > 1 ? ' élèves reconnus' : ' élève reconnu') + '</h2>' + (el.length ? Object.keys(g).map(k => '<p><b>' + e(k || 'Sans classe indiquée') + ' (' + g[k].length + ')</b> ' + g[k].map(x => e(x.nom)).join(', ') + '</p>').join('') : '<p class="att">Aucun élève trouvé. Vérifiez la colonne qui contient les noms.</p>') + '</section>' +
    (el.length ? '<form class="cad" data-f="importer">' + (sans ? F.ch('m-no', 'Classe pour les élèves sans classe indiquée', F.inp('m-no', m.cible, 'required maxlength="40" list="m-cl"') + '<datalist id="m-cl">' + NT.d.classes.map(c => '<option value="' + e(c.nom) + '">').join('') + '</datalist>') : '') +
      '<p class="note">Une classe du même nom est complétée, sans doublon.' + (NT.d.demo ? ' Les classes d’exemple seront retirées.' : '') + '</p>' + (NT.cle ? '' : '<p class="att">Sans <a href="#reglages">code</a>, la liste disparaît à la fermeture.</p>') + '<button class="b plein">Importer ' + el.length + ' élève' + (el.length > 1 ? 's' : '') + '</button></form>' : ''); };

V.eleve = id => { let c, x; NT.d.classes.forEach(k => k.eleves.forEach(y => { if (y.id === id) { c = k; x = y; } })); if (!x) return V.perdu();
  const a = Object.keys(c.appels).filter(j => c.appels[j][id]), n = k => a.filter(j => c.appels[j][id] === k).length, ev = NT.d.evals.filter(v => v.classe === c.id);
  return '<a class="ret" href="#classe-' + c.id + '">' + e(c.nom) + '</a>' + F.titre(e(NT.nomE(x)), F.suppr('supEleve', id, 'Supprimer l’élève')) + '<form class="lg" data-f="eleve" data-v="' + id + '">' + F.ch('v-no', 'Nom affiché', F.inp('v-no', x.nom, 'maxlength="60" placeholder="' + e(x.code) + '"')) + '<button class="b">Enregistrer</button></form>' +
    V.blocA(x) + '<section><h2>Présences</h2><p>' + (a.length ? n('p') + ' présent, ' + n('a') + ' absent, ' + n('r') + ' en retard, sur ' + a.length + ' appel' + (a.length > 1 ? 's' : '') : 'Aucun appel enregistré.') + '</p></section><section><h2>Acquis</h2>' +
    (ev.length ? '<ul class="lig">' + ev.map(v => { const k = v.notes[id] === undefined ? 4 : v.notes[id]; return '<li><a href="#eval-' + v.id + '"><b>' + e(v.critere) + '</b><span class="deg"><i class="d' + k + '"></i>' + NT.DEGRES[k] + '</span></a></li>'; }).join('') + '</ul>' : '<p>Aucune évaluation pour cette classe.</p>') +
    '</section><section><h2>Demande de la famille</h2><p>Le document contient uniquement les données de cet élève. Faites-le relire par l’établissement avant de le remettre.</p>' + F.btn('dossier', 'Extraire ses données', '', id) + '</section>'; };

V.documents = q => { const k = NT.DOCS[q] ? q : 'accord', t = NT.DOCS[k][1]();
  return '<a class="ret" href="#conformite">Confidentialité et conformité</a>' + F.titre('Documents à transmettre') + '<nav class="seg lar" aria-label="Documents">' + Object.keys(NT.DOCS).map(x => '<a class="b" href="#documents-' + x + '"' + (x === k ? ' aria-current="page"' : '') + '>' + NT.DOCS[x][0] + '</a>').join('') + '</nav>' +
    (k === 'incident' ? '<ol class="inc"><li>Verrouillez l’application et, si possible, l’appareil à distance.</li><li>Prévenez tout de suite le chef d’établissement et le DPO.</li><li>Notez les faits et l’heure à laquelle vous les avez découverts.</li><li>Ne supprimez rien qui aiderait à comprendre ce qui s’est passé.</li></ol>' : '') +
    F.ch('doc', NT.DOCS[k][0], F.zone('doc', t, 22, '')) + '<div class="acts">' + F.btn('copier', 'Copier le texte', 'plein', 'doc') + F.btn('docFichier', 'Télécharger', '', k) + '</div><p class="note">Projet à relire : complétez les passages entre crochets. L’application n’envoie rien. Vos changements dans ce cadre ne sont pas enregistrés.</p>'; };
V.droits = () => { const l = NT.d.demandes, auj = NT.iso(new Date()); return '<a class="ret" href="#conformite">Confidentialité et conformité</a>' + F.titre('Demandes des familles') + '<p>Transmettez chaque demande à l’établissement, qui vérifie l’identité et décide de la suite. La réponse est due en principe dans le mois.</p>' +
  (l.length ? '<ul class="lig dem">' + l.map(x => { const lim = NT.unMois(x.recue); return '<li><b>' + e(x.type) + '</b><span>Reçue le ' + e(NT.dateLongue(x.recue)) + '. ' + (x.faite ? 'Traitée le ' + e(NT.dateLongue(x.faite)) : (lim < auj ? 'Échéance dépassée depuis le ' : 'À traiter avant le ') + e(NT.dateLongue(lim))) + '.</span><div class="acts">' + (x.faite ? '' : F.btn('demFaite', 'Marquer comme traitée', '', x.id)) + F.suppr('supDem', x.id) + '</div></li>'; }).join('') + '</ul>' : F.vide('Aucune demande en cours.')) +
  '<form class="cad" data-f="demande"><h2>Noter une demande</h2><div class="g2">' + F.ch('q-ty', 'Demande', F.sel('q-ty', ['Accès aux données', 'Rectification', 'Effacement', 'Limitation', 'Opposition', 'Portabilité'].map(x => [x, x]))) + F.ch('q-da', 'Reçue le', F.inp('q-da', auj, 'type="date" required')) + '</div><p class="note">Ne notez pas le nom ici. Pour répondre, ouvrez la fiche de l’élève : extraire, corriger ou supprimer.</p><button class="b plein">Ajouter la demande</button></form>'; };
V.journal = () => '<a class="ret" href="#conformite">Confidentialité et conformité</a>' + F.titre('Journal des opérations') + '<p>Les 200 dernières opérations sensibles, sans nom d’élève. Il est effacé avec vos données.</p>' + (NT.d.journal.length ? '<ul class="lig dem">' + NT.d.journal.slice().reverse().map(x => '<li><b>' + e(x.quoi) + '</b><span>' + e(x.le) + '</span></li>').join('') + '</ul>' : F.vide('Aucune opération pour le moment.'));
}
