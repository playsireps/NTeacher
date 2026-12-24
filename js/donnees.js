/* Exemples entièrement fictifs et dossier de conformité (source unique, exportée dans docs/AUDIT.md). */
NT.exemples = () => {
  const cl = [['6e Azur', 24], ['5e Corail', 26], ['4e Indigo', 22]].map(c => ({ id: NT.id(), nom: c[0], eleves: NT.eleves(c[1]), groupes: [], appels: {}, demo: true }));
  const le = [
    { titre: 'Une allure régulière', apsa: 'Course en durée', je: 'Je cours 3 fois 6 minutes à l’allure que j’ai choisie', pour: 'apprendre à régler ma vitesse', sens: 'Savoir durer sans m’épuiser, seul ou avec d’autres.', materiel: '12 plots tous les 25 mètres\nUn sifflet\nUne fiche d’allure par binôme', temps: [['Échauffement', 10], ['Trois courses de 6 min et relais', 26], ['Échange en binôme', 6], ['Retour au calme', 5]] },
    { titre: 'Conserver la balle à trois', apsa: 'Handball', je: 'Je me démarque dès que j’ai passé la balle', pour: 'offrir une solution au porteur', sens: 'Comprendre que l’on aide son équipe surtout sans ballon.', materiel: '8 ballons\nChasubles de deux couleurs', temps: [['Échauffement avec ballon', 12], ['Passe à dix', 15], ['Matchs à thème', 20], ['Bilan', 5]] },
    { titre: 'Voler et s’équilibrer', apsa: 'Acrosport', je: 'Je tiens une pyramide à trois pendant 3 secondes', pour: 'construire un enchaînement sûr', sens: 'Faire confiance et mériter la confiance des autres.', materiel: 'Tapis\nCartes des figures', temps: [['Échauffement articulaire', 10], ['Montage et démontage', 18], ['Création en groupe', 20], ['Présentation volontaire', 7]] }
  ].map(l => NT.validerLecon(Object.assign({}, l, { id: NT.id(), temps: l.temps.map(t => ({ nom: t[0], min: t[1] })) })));
  const s = [], l0 = NT.lundi(new Date());
  [[0, '08:30', 0, 0], [0, '10:30', 1, 1], [1, '13:30', 2, 2], [3, '09:30', 1, 1], [3, '14:00', 0, 0], [4, '10:30', 2, 2]].forEach(x => [0, 7, 14].forEach(sem =>
    s.push({ id: NT.id(), date: NT.iso(NT.plus(l0, x[0] + sem)), h: x[1], duree: 55, classe: cl[x[2]].id, lecon: le[x[3]].id })));
  const notes = {}; cl[1].eleves.forEach((e, i) => { const n = [2, 1, 3, 2, 2, 0, 1, 2, 3, 2, 1, 2, null][i % 13]; if (n !== null) notes[e.id] = n; });
  return { v: 2, demo: true, accord: null, adapt: { on: false, types: [] }, rappel: false, fin: '', sauve: '', demandes: [], journal: [], classes: cl, lecons: le, seances: s,
    evals: [{ id: NT.id(), classe: cl[1].id, critere: 'Se démarquer après la passe', apsa: 'Handball', date: NT.iso(new Date()), notes: notes }],
    fiches: [
      { id: NT.id(), titre: 'Échauffement en 8 minutes', theme: 'Terrain', texte: '1. Trottiner deux tours en parlant.\n2. Mobiliser chevilles, genoux, hanches et épaules.\n3. Montées de genoux et talons-fesses sur 15 mètres.\n4. Trois accélérations progressives, retour en marchant.' },
      { id: NT.id(), titre: 'Rôle de l’observateur', theme: 'Élève', texte: 'Je regarde un seul critère à la fois.\nJe note ce que je vois, pas ce que je pense de la personne.\nJe commence mon retour par ce qui a réussi.' },
      { id: NT.id(), titre: 'Sécurité en acrosport', theme: 'Sécurité', texte: 'On monte et on descend par étapes, sans sauter.\nLes appuis se font sur le bassin ou les épaules, jamais sur le milieu du dos.\nUn pareur se place à côté de chaque pyramide.\nTout le monde peut dire stop.' }
    ] };
};
NT.DEGRES = ['Insuffisante', 'Fragile', 'Satisfaisante', 'Très bonne', 'Non observé'];
NT.ESPACES = [
  ['classes', 'Mes classes', 'Classes, appel et groupes'], ['agenda', 'Mon agenda', 'Les séances de la semaine'], ['concevoir', 'Je conçois', 'Leçons et situations'],
  ['animer', 'J’anime', 'Chrono et intervalles'], ['evaluer', 'J’évalue', 'Degrés de maîtrise'], ['ressources', 'Mes ressources', 'Fiches à garder'], ['partager', 'Je partage', 'Leçons, fiches, sauvegarde']
];
NT.infos = () => { const a = NT.d.accord, M = 'À compléter avec l’établissement.', f = NT.d.fin; return [
  ['Responsable du traitement', a ? NT.esc(a.resp) : M, !a], ['Délégué à la protection des données', a ? NT.esc(a.dpo) : M, !a],
  ['Finalités', 'Préparer les cours, faire l’appel, former des groupes et suivre les acquis en EPS.'],
  ['Base légale', a ? NT.esc(a.base) : 'À fixer par le responsable du traitement. Une case à cocher ne suffit pas.', !a],
  ['Données concernées', 'Nom affiché (par défaut prénom et initiale) ou numéro, classe, présence, groupe et degrés de maîtrise.' + (NT.d.adapt.on ? ' Adaptations du cours : type, dates et origine (mot des parents ou certificat), sans motif.' : '') + ' Aucun champ ne demande l’adresse, la date de naissance ou un motif médical.'],
  ['Destinataires', 'L’enseignant. L’application n’envoie rien. Les fichiers exportés sont sous sa responsabilité.'],
  ['Prestataires', 'Aucun pour les données d’élèves. Si l’application est consultée en ligne, l’hébergeur de la page peut traiter des données de connexion, comme l’adresse IP.'],
  ['Conservation', NT.cle ? 'Effacement prévu ' + (f ? 'le ' + NT.dateLongue(f) + ' ' + f.slice(0, 4) : 'à une date à fixer') + ', ou après ' + NT.r.purge + ' jours sans ouverture. L’effacement a lieu à l’ouverture suivante.' : 'Aucune : tout disparaît à la fermeture tant qu’aucun code n’est choisi.'],
  ['Transferts hors de l’Union européenne', 'Aucun par l’application. Le lieu d’hébergement de la page reste à vérifier.'],
  ['Droits', 'Accès, rectification, limitation et, selon le cas, effacement, opposition et portabilité. Les demandes s’adressent à l’établissement ou au DPO.'],
  ['Intelligence artificielle', 'Aucune.'], ['Réclamation', 'Auprès de la CNIL, sur www.cnil.fr.']]; };
NT.SIMPLE = [
  ['Mon nom est-il dans l’application ?', 'Ton professeur peut utiliser un numéro ou, avec l’accord de l’établissement, ton prénom et l’initiale de ton nom.'],
  ['Qu’est-ce qui peut être noté ?', 'Ta présence, ton groupe et ce que tu sais faire en EPS. Si l’établissement l’a permis, aussi une adaptation du cours et ses dates, sans la raison.'],
  ['Est-ce que je suis filmé, suivi ou classé ?', 'Non. Pas de photo, pas de position, pas de publicité, pas de classement.'],
  ['Une machine décide-t-elle à la place du professeur ?', 'Non. Il n’y a pas d’intelligence artificielle.'],
  ['Puis-je voir ou faire corriger ce qui me concerne ?', 'Oui. Demande à ton professeur ou à un adulte de l’établissement. Tes parents peuvent aussi le demander.']
];
NT.ETATS = { ok: 'Vérifié par un test', non: 'Non vérifié', na: 'Sans objet', ext: 'Validation externe' };
/* exigence, texte, état, constat, fonctionnalité, risque, mesure, test, non-conformité, action, validation externe, bloquant */
NT.AUDIT = [
  ['Accord avant les vrais élèves', 'RGPD, art. 5.2, 6 et 24', 'ext', 'L’application rappelle de demander l’accord, sans bloquer. C’est un assouplissement voulu par rapport à la politique du projet.', 'Accueil, Documents', 'Traitement sans cadre', 'Rappel à l’accueil et message prérédigé', 'T16', 'Aucun contrôle technique de l’accord', 'Obtenir et garder la réponse écrite', 'Responsable du traitement', 1],
  ['Journal des opérations', 'RGPD, art. 5.2 et 32', 'ok', 'Imports, exports, sauvegardes et suppressions sont notés sans nom d’élève.', 'Journal', 'Export non tracé', 'Journal local de 200 lignes', 'T18', 'Journal local, donc effaçable', 'Aucune', 'Non', 0],
  ['Minimisation des données', 'RGPD, art. 5.1.c', 'ok', 'À l’import, seuls le nom affiché et la classe sont repris. Le prénom et l’initiale sont proposés par défaut.', 'Import, Mes classes', 'Collecte excessive', 'Quatre colonnes reconnues, les autres écartées avant enregistrement', 'T16, U09, U10', 'Champs libres non contrôlables', 'Garder les rappels à l’écran', 'Justification de chaque donnée par le responsable', 0],
  ['Protection par défaut', 'RGPD, art. 25', 'ok', 'Sans code choisi par l’enseignant, seuls les réglages d’affichage sont écrits sur l’appareil.', 'Stockage', 'Données laissées sur un appareil partagé', 'Session en mémoire par défaut', 'T04', 'Aucune constatée', 'Rejouer à chaque version', 'Non', 0],
  ['Chiffrement local', 'RGPD, art. 32', 'ok', 'Avec un code, les données enregistrées sont chiffrées (AES-GCM 256, clé PBKDF2). Le test prouve le fonctionnement, pas la résistance à une attaque.', 'Code et sauvegarde', 'Lecture par un tiers', 'Clé jamais enregistrée, verrouillage après inactivité', 'T05, T06', 'Résistance non évaluée', 'Audit de sécurité indépendant', 'Expert sécurité', 0],
  ['Aucun service externe', 'RGPD, art. 5.1.f et 25', 'ok', 'Aucune requête vers un autre site pendant le parcours de test.', 'Toute l’application', 'Traçage, fuite d’adresse IP', 'Police, images et code embarqués', 'T02', 'Aucune constatée', 'Rejouer à chaque version', 'Examen de l’hébergeur', 0],
  ['Partage sans élève', 'RGPD, art. 5.1.c', 'ok', 'Un code de partage ne contient que les champs d’une leçon ou d’une fiche. Ce qui est reçu est contrôlé.', 'Je partage', 'Diffusion de données d’élèves', 'Liste blanche de champs à l’envoi et à la réception', 'T07, U05', 'Texte libre non contrôlable', 'Relire avant d’envoyer', 'Non', 0],
  ['Pas de classement ni de moyenne', 'Principe pédagogique du projet', 'ok', 'L’ordre des élèves suit leur numéro. Le degré non observé reste distinct.', 'J’évalue', 'Exposition publique d’un élève', 'Répartition de classe, projection limitée au temps', 'T08, U03', 'Aucune constatée', 'Aucune', 'Non', 0],
  ['Photos, vidéos, micro, position', 'Code civil, art. 9 ; RGPD, art. 25', 'na', 'Fonctions absentes.', 'Aucune', 'Droit à l’image', 'Non développé', 'U07', 'Aucune', 'Cadre à valider avant tout ajout', 'Selon ajout', 0],
  ['Intelligence artificielle', 'Règlement (UE) 2024/1689', 'na', 'Aucune IA intégrée.', 'Aucune', 'Décision automatisée', 'Non développé', 'Sans objet', 'Aucune', 'Qualifier avant tout ajout', 'Juridique, si ajout', 0],
  ['Adaptations et santé', 'RGPD, art. 6 et 9', 'ext', 'Option désactivée par défaut, réservée aux données chiffrées. Type, dates et origine, sans motif ni document. La distinction entre mot et certificat peut révéler l’état de santé.', 'Adaptations', 'Révélation d’un état de santé', 'Activation explicite, effacement après la date de fin, exclusion du partage, de la projection et des tableurs', 'T26, U14', 'Base légale non validée ; libellés libres non contrôlables', 'Faire valider l’usage au titre des articles 6 et 9', 'Responsable et DPO', 1],
  ['Information des personnes', 'RGPD, art. 12 à 14', 'ext', 'Notice en deux versions, complétée par l’accord déclaré. Son contenu doit être validé puis remis aux familles.', 'Documents, Confidentialité', 'Information incomplète', 'Notice adaptée aux données réellement traitées, manques affichés', 'T17', 'Contenu juridique non relu', 'Faire valider et diffuser la notice', 'Responsable et DPO', 1],
  ['Demandes de droits', 'RGPD, art. 12 et 15 à 22', 'ok', 'Extraction, correction et suppression par élève, et suivi des échéances. Le test porte sur l’outil ; la décision revient à l’établissement.', 'Fiche élève, Demandes', 'Demande sans réponse', 'Dossier limité à un élève, échéance à un mois', 'T18, U11', 'Limitation non automatisée', 'Vérifier l’identité avec l’établissement', 'Responsable et DPO', 0],
  ['Durées de conservation', 'RGPD, art. 5.1.e', 'ext', 'Date d’effacement fixée dès le choix du code, fin août par défaut. L’effacement a lieu à l’ouverture suivante. La durée reste à valider.', 'Réglages', 'Conservation excessive', 'Date d’effacement et durée d’inactivité', 'U04, T19', 'Même durée pour toutes les données ; copies exportées non effacées', 'Faire valider la durée', 'Responsable et DPO', 1],
  ['Rôles et établissements', 'RGPD, art. 32', 'na', 'Usage individuel, sans compte ni serveur. À traiter si une synchronisation est ajoutée.', 'Aucune', 'Accès croisé', 'Pas de serveur', 'Sans objet', 'Aucune', 'Réévaluer avec un serveur', 'Selon ajout', 0],
  ['Hébergement', 'RGPD, art. 28 et 44 à 49', 'ext', 'Aucune donnée d’élève n’est hébergée. L’hébergeur du code reste à choisir et à examiner.', 'Mise en ligne', 'Accès depuis un pays tiers', 'Fichiers statiques seuls', 'T02', 'Hébergeur non choisi', 'Préférer un hébergement de l’établissement ou européen', 'Responsable, DPO, juridique', 1],
  ['Analyse d’impact', 'RGPD, art. 35', 'ext', 'Nécessité à apprécier par le DPO avant l’usage avec de vrais élèves. La question figure dans la demande d’accord.', 'Ensemble', 'Risque élevé non identifié', 'Fiche de registre fournie', 'Non exécuté', 'Évaluation non faite', 'À trancher avec le DPO', 'Responsable et DPO', 1],
  ['Incidents de sécurité', 'RGPD, art. 33 et 34', 'ext', 'Conduite à tenir et message d’alerte prêts, avec le délai de 72 heures. Le circuit d’alerte reste à fixer.', 'Documents', 'Violation non signalée', 'Procédure et message prérédigé', 'T17 (affichage)', 'Circuit d’alerte non validé', 'Noter les contacts d’urgence', 'Responsable et DPO', 1]
];
