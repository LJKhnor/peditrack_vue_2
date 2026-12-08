# Backlog Pedimed

Retours clients et idées à traiter, front et back confondus. Une entrée = un besoin.

- Prochain numéro libre : **B-012**
- Suggestions reçues via l'app (bouton « Envoyer une suggestion ») : **4**

## Légende

- **Identifiant** : `B-001`, `B-002`… attribué une fois pour toutes, jamais réutilisé (même pour une
  entrée écartée). Le prochain numéro libre est indiqué en tête du fichier.
- **Type** : bug, amélioration, idée.
- **Priorité** : P1 (gêne le travail quotidien), P2 (utile), P3 (un jour).
- **Taille** : S (moins d'une heure), M (une session), L (un jalon ou plus).
- **Zone** : front, back, front + back.
- **Personnes** : nombre de personnes différentes qui ont fait la même demande, dont combien via
  l'app. Une même personne qui relance ne compte qu'une fois (la date de relance est ajoutée à côté
  de ses initiales). Un retour oral d'une personne non identifiée compte pour une personne de plus.
- **Canal** de chaque demande, sur la ligne « Demandé par » :
  - `app` : mail envoyé par le bouton « Envoyer une suggestion » de l'accueil (objet « Suggestion
    PediMed », ligne « Compte : … » à la fin du texte) ;
  - `mail` : mail écrit directement ;
  - `oral` : retour de vive voix (`oral, non identifié` si on ne sait pas qui) ;
  - `éditeur` : idée ou constat interne, sans client (`Personnes : 0`).
- **Ordre de traitement** dans « Prêt » : par priorité, puis par nombre de personnes venues via
  l'app, puis par nombre total de personnes ; à égalité, la plus petite taille d'abord, puis la plus ancienne.
- **Clients** : désignés par leurs initiales ou un code, jamais par leur nom.
- **Aucune donnée patient** dans ce fichier : pas de nom de patient ni de détail médical dans les
  citations.
- Une même demande venant d'une autre personne n'est pas recopiée : on ajoute ses initiales à
  l'entrée existante et on met à jour le compteur de personnes.

### Modèle d'entrée

```markdown
### B-000 · Titre court du besoin
- Type : amélioration · Priorité : P2 · Taille : M · Zone : front · Personnes : 1 (dont 1 via l'app)
- Demandé par : V.D. (AAAA-MM-JJ, app) · oral, non identifié (AAAA-MM-JJ)
- Besoin : reformulation en une ou deux phrases
- Retour du client : « citation courte »
- Analyse : ce qui existe déjà dans l'app, fichiers concernés, pistes
- Critères d'acceptation : ce qu'on vérifiera à la main
```

## En cours

### B-010 · Modifier ou supprimer un soin passé depuis l'historique
- Type : amélioration · Priorité : P1 · Taille : L · Zone : front + back · Personnes : 1 (dont 0
  via l'app)
- Demandé par : oral, non identifié (2026-12-06)
- Besoin : corriger ou supprimer un soin déjà enregistré, depuis l'historique des soins de la fiche
  patient (timeline). Aujourd'hui une erreur de saisie ne peut pas être corrigée.
- Retour du client : « la possibilité de modifier ou supprimer un ancien soin, via la timeline par
  exemple »
- Analyse : le back ne sait que créer une fiche santé (`POST /patients/{id}/health`), sans `PUT`
  ni `DELETE`, et `HealthDto` n'a pas d'`id` ; `CareTimeline.vue` n'affiche que la date et les
  soins prodigués, sans action. Choix validés le 2026-12-06 : on modifie **tout le soin**,
  suppression **logique**, P1.
  - back : `id` dans `HealthDto` ; `PUT /patients/{id}/health/{healthId}` avec les mêmes règles
    que la création (choix multiples, précisions « Autres », champs chiffrés) ;
    `DELETE /patients/{id}/health/{healthId}` en suppression logique comme les patients
    (`@SQLDelete` + filtre, obligation de conservation du dossier) ; un soin supprimé disparaît
    partout : dernière fiche, `/patients/summary` (alertes, `careInterval`), statistiques
    d'activité et profil clinique, historique, export — vérifier une à une les requêtes et
    projections de `HealthRepository` (`CareRecord`, `HealthOverview`, `HealthChoice`) ; colonne
    `updated_at` pour la mention « modifié le … » ; `404` si la fiche n'appartient pas à ce
    patient ou à ce compte ; migration ;
  - front : boutons « Modifier » et « Supprimer » dans chaque soin de la timeline
    (`PatientDetail` / `CareTimeline`) ; « Modifier » ouvre le formulaire de « Encoder le soin »
    (onglets informations médicales, examen des pieds, soins prodigués ; les informations
    personnelles gardent leur propre « Modifier ») pré-rempli avec **ce** soin et non avec le
    dernier, par exemple `/patient?mode=modification&patientId=…&healthId=…`, et enregistre par
    `PUT` sans créer de soin ; « Supprimer » après confirmation (`BaseModal`, rappel de la date et
    du soin) ; « modifié le … » affiché sur un soin corrigé ;
  - corriger le dernier soin change aussi les alertes de la liste et ce que reprend le soin
    suivant : voulu ;
  - à prévoir avec B-002 et B-003 : le dessin et la remarque sur le soin se modifient de la même
    façon.
- Critères d'acceptation : corriger un soin ancien, la timeline montre la correction et « modifié
  le … », aucun soin n'est ajouté ; corriger le dernier soin, les alertes de la liste suivent ;
  supprimer un soin, il disparaît de la fiche, de la liste, des statistiques et de l'export mais
  reste en base ; un autre compte ne peut ni modifier ni supprimer ce soin (`403` via son
  patient, `404` via un autre patient).
- Découpage en jalons (validé le 2026-12-08) :
  1. **Supprimer un soin** (validé le 2026-12-08) — back : `id` dans
     `HealthDto`, migration `V1_24` (`health.deleted_at`), `@Where` sur `Health` mais pas de
     `@SQLDelete` (Hibernate effacerait les choix multiples liés) : `HealthService.softDelete` ;
     `DELETE /patients/{id}/health/{healthId}` (`204` ; `404` si autre patient, inexistant ou déjà
     supprimé ; `403` si le patient est à un autre compte, comme les autres routes patient) ; filtre
     explicite dans `findCareRecordsByUserId` ; tests d'intégration sur fiche, historique,
     `/patients/summary`, statistiques et export ; front : `deleteCare` (`PatientService.ts`),
     bouton « Supprimer » dans le détail déplié d'un soin de `CareTimeline`, confirmation
     `BaseModal` par-dessus la fiche (date et soin ; Échap ne ferme que la confirmation), fiche et
     liste rechargées. Cas limites : la fiche sans date créée avec le patient n'est pas dans la
     timeline, donc pas supprimable ; supprimer le dernier soin fait du précédent la référence
     (alertes, « Encoder le soin ») ;
  2. **Modifier un soin** (développé le 2026-12-08, en attente de validation) — back : migration
     `V1_25` (`health.updated_at`, `updatedAt` dans `HealthDto`),
     `PUT /patients/{id}/health/{healthId}` avec les règles de la création (`HealthService.applyBody`
     partagé ; tout le soin est remplacé, une précision « Autres » ou un emplacement sans objet est
     effacé, la date est gardée si elle n'est pas envoyée), mêmes `404` / `403`, `400` sans rien
     écrire ; front : « Modifier » dans la timeline vers
     `/patient?mode=modification&patientId=…&healthId=…`, nouveau composant `EditCareRecord`
     (pré-rempli avec ce soin, date modifiable, onglets médical / examen / soins prodigués, ouvert
     sur les soins prodigués, titre « Modifier le soin du … », `PUT`), mention « modifié le … ».
     Retour après enregistrement (choix par défaut) : Données, fiche du patient rouverte.

## Prêt (dans l'ordre de traitement)

### B-001 · Nommer les orteils R1 « Hallux » et R5 « Quintus »
- Type : amélioration · Priorité : P2 · Taille : S · Zone : front · Personnes : 1 (dont 1 via l'app)
- Demandé par : V.L. (2026-12-06, app)
- Besoin : dans l'examen des pieds et la fiche patient, afficher « Hallux » à la place de R1 et
  « Quintus » à la place de R5 ; R2 à R4 restent tels quels.
- Retour du client : « Modifier appellation R1 par hallux et R5 par quitus » (« quintus », confirmé)
- Analyse : libellés seulement, les champs de l'API (`leftToeR1`…`rightToeR5`) ne changent pas, ni
  back ni migration. Endroits : `PatientMedicalTypeInformations.vue` (en-tête du tableau des
  orteils, nom de l'orteil affiché sur mobile, aide « (R1 = hallux … R5 = petit orteil) » à revoir,
  texte pour lecteur d'écran « Orteil R1 »), `toesSummary` dans `src/utils/patient.ts` (fiche
  `PatientDetail`) et leurs tests. Une constante de libellés partagée par les deux. Vérifier que les
  colonnes « Hallux » / « Quintus » tiennent dans le tableau sur grand écran, et les captures du
  flyer si elles montrent « R1 ».
- Critères d'acceptation : Encoder le soin → Examen des pieds : colonnes Hallux, R2, R3, R4,
  Quintus, sur grand écran et sur mobile ; fiche patient : « Hallux : … · Quintus : … » ; les notes
  déjà encodées s'affichent sous le nouveau nom.

### B-004 · Zones de texte sur plusieurs lignes dans la fiche de soin
- Type : amélioration · Priorité : P2 · Taille : S · Zone : front · Personnes : 1 (dont 1 via
  l'app)
- Demandé par : V.L. (2026-12-06, app)
- Besoin : pouvoir écrire sur plusieurs lignes dans les champs de texte libre de la fiche de soin,
  et retrouver ces retours à la ligne à l'affichage.
- Retour du client : « Zone de texte encodable multilignes »
- Analyse : presque tous les champs libres sont des `<input type="text">` (seuls « Commentaire pied
  gauche / droit » et « Commentaires » de la fenêtre « Modifier » sont déjà des zones de texte). Les
  colonnes sont toutes en `TEXT` côté back : rien à changer côté serveur.
  - champs qui passent en zone de texte (liste validée le 2026-12-06) :
    - Soins Prodigués : Soins, Produits utilisés, Matériels utilisés, Blessures possibles, Conseils
      donnés (`PatientCareProvidedInformations.vue`) ;
    - Informations médicales : Allergies, Médicaments (`PatientMedicalHealthInformations.vue`) ;
    - Informations personnelles : Commentaires (`PatientPersonalInformations.vue`) ;
    - Examen des pieds : Emplacement des remarques et les deux précisions « Autres »
      (`PatientMedicalTypeInformations.vue`) ;
  - restent sur une ligne : nom, téléphone, adresse, médecin, mutuelle, groupe et cases des orteils
    (valeurs courtes, cases trop étroites) ;
  - la zone s'agrandit à la frappe, 2 lignes au départ, redimensionnable à la main ; quelques lignes
    de code partagées, pas de librairie (`field-sizing: content` n'est pas encore pris en charge par
    tous les navigateurs) ;
  - affichage : `white-space: pre-line` dans `PatientDetail` et `CareTimeline` pour garder les
    retours à la ligne ;
  - le futur « Remarque sur le soin » (B-003) suivra la même règle.
- Critères d'acceptation : sur téléphone et sur ordinateur, taper plusieurs lignes dans chacun des
  champs listés, la zone s'agrandit ; après enregistrement, la fiche patient et l'historique des
  soins affichent les retours à la ligne ; au soin suivant, les champs recopiés du soin précédent
  (Allergies, Médicaments…) gardent leurs retours à la ligne.

### B-003 · Ajouter un champ « Remarque sur le soin » aux soins prodigués
- Type : amélioration · Priorité : P2 · Taille : M · Zone : front + back · Personnes : 1 (dont 1
  via l'app)
- Demandé par : V.L. (2026-12-06, app)
- Besoin : dans l'onglet « Soins Prodigués », un champ texte libre « Remarque sur le soin » pour
  noter une remarque sur le soin du jour, vide à chaque nouveau soin.
- Retour du client : « Dans l'onglet soin prodigué rajouter une case "remarque" »
- Analyse : l'onglet a Date, Soins, Produits utilisés, Matériels utilisés, Blessures possibles et
  Conseils donnés (`PatientCareProvidedInformations.vue`), pas de champ libre. Deux champs proches
  ne conviennent pas : « Commentaires » (informations personnelles, une note sur le patient qui ne
  change pas d'un soin à l'autre) et « Remarques » de l'examen des pieds (cases à cocher et
  emplacement) ; d'où le libellé « Remarque sur le soin », choisi pour ne pas les confondre.
  - back : un champ `careRemark` sur la fiche santé, colonne `TEXT` chiffrée
    (`EncryptedStringConverter`), nouvelle migration ; présent dans l'export admin sans travail en
    plus (`PatientRecordDto`) ;
  - front : type `Health` (`PatientService.ts`), zone de texte sur plusieurs lignes dans l'onglet,
    ajout à `CARE_FIELDS` (`src/utils/patient.ts`) pour que `toNewCareForm` le laisse vide,
    affichage dans `PatientDetail` et `CareTimeline` ;
  - modifiable aussi par la modification d'un soin (`PUT /patients/{id}/health/{healthId}`, B-010).
- Critères d'acceptation : encoder un soin avec une remarque, elle s'affiche dans la fiche et dans
  l'historique des soins ; le soin suivant s'ouvre avec la remarque vide ; un ancien soin sans
  remarque s'affiche normalement ; en base, la colonne est chiffrée.

### B-005 · Provenance du patient (réseau, site, médecin…) et statistiques
- Type : amélioration · Priorité : P2 · Taille : M · Zone : front + back · Personnes : 1 (dont 1
  via l'app)
- Demandé par : V.L. (2026-12-06, app)
- Besoin : noter comment le patient a connu la praticienne (Facebook, Google, médecin, une
  personne…), en plus du nom de la personne qui l'a conseillé, et voir la répartition dans les
  statistiques.
- Retour du client : « "Recommander par" Facebook, Google, médecin pour les statistiques »
- Analyse : aujourd'hui « Conseillé par » (`referenceBy`) est un texte libre d'une ligne, affiché
  dans la fiche, absent des statistiques ; le libellé varie (« Conseillés par » à la création). Un
  texte libre se prête mal aux statistiques, d'où une liste de choix plus le texte en précision.
  - choix (un seul par patient, validé le 2026-12-06) : Bouche-à-oreille (patient, proche),
    Médecin, Autre professionnel de santé, Facebook, Instagram, Google, Site internet, Passage
    devant le cabinet, Autre ;
  - back : un champ `referralSource` sur le patient, valeur de cette liste (enum, libellé ↔ valeur
    comme les autres listes de choix), nouvelle migration ; `referenceBy` reste le texte libre de
    précision (nom de la personne, du médecin…) ; renvoyé par `GET /patients`, `GET /patients/{id}`
    et `GET /patients/summary`, présent dans l'export admin sans travail en plus ;
  - front : liste déroulante « Provenance » à côté de « Conseillé par » dans
    `PatientPersonalInformations` (création et soin) et `PatientForm` (« Modifier »), affichée dans
    `PatientDetail` ; options dans `src/constants/patientOptions.ts` ; libellé « Conseillé par »
    identique partout ;
  - stats : carte « Provenance des patients » (`BarList`) dans l'onglet Patientèle
    (`PatientsSection`), calculée côté front depuis `/patients/summary`, avec une ligne « Non
    renseignée » ;
  - patients existants : provenance vide, comptés en « Non renseignée », leur « Conseillé par »
    reste tel quel ; la praticienne complète au besoin par « Modifier ».
- Critères d'acceptation : choisir une provenance et une précision à la création puis dans
  « Modifier », les deux s'affichent dans la fiche ; vider la provenance fonctionne ; les
  statistiques montrent la répartition par provenance avec les « Non renseignée » ; un ancien
  patient garde son « Conseillé par ».

### B-002 · Dessiner et annoter des schémas de pieds dans la fiche de soin
- Type : amélioration · Priorité : P2 · Taille : L · Zone : front + back · Personnes : 1 (dont 1
  via l'app)
- Demandé par : V.L. (2026-12-06, app)
- Besoin : dans la fiche de soin, dessiner à main levée et poser du texte tapé au clavier sur un
  schéma des pieds : pied gauche et pied droit, vus du dessus et du dessous (4 vues). Un nouveau soin
  réaffiche le dessin du soin précédent, modifiable comme les autres champs.
- Retour du client : « Préparer une carte des pieds avec indications des différentes anomalies »,
  précisé de vive voix (2026-12-06) :
  - appareil : surtout le téléphone, sinon la tablette et parfois l'ordinateur portable ;
  - annotations : texte tapé au clavier, posé sur une zone du dessin ;
  - nouveau soin : on repart du dessin du soin précédent, modifiable ;
  - une seule couleur pour le moment.
- Analyse :
  - **Format** : des tracés et des textes en JSON plutôt qu'une image, pour pouvoir modifier le
    dessin repris du soin précédent (effacer un trait, corriger ou supprimer un texte) et le
    redessiner net sur n'importe quel écran. Coordonnées relatives à la vue (0 à 1), pour qu'un
    dessin fait sur téléphone reste en place sur ordinateur. Par exemple
    `{ "version": 1, "views": { "leftTop": { "strokes": [[[x, y], …]], "notes": [{ "x", "y",
    "text" }] }, "leftBottom": …, "rightTop": …, "rightBottom": … } }`. Les points d'un trait sont
    simplifiés à l'enregistrement pour limiter la taille.
  - **Back** : un champ `footDrawing` (texte JSON) sur la fiche santé, colonne `TEXT` chiffrée
    (`EncryptedStringConverter`, donnée de santé), nouvelle migration, taille maximale contrôlée
    (`400` au-delà). Rendu tel quel par `GET /patients/{id}`, donc présent sans travail en plus dans
    l'export admin (`PatientRecordDto`).
  - **Front, saisie** : nouvel onglet « Schéma des pieds » dans « Encoder le soin »
    (`EditPatientRecord.vue`) seulement : pas dans « Nouveau patient » (décidé le 2026-12-06, le
    dessin appartient au soin). Pensé d'abord pour le téléphone : une vue à la
    fois, choisie par 4 boutons (Gauche dessus, Gauche dessous, Droit dessus, Droit dessous), qui
    prend toute la largeur ; outils Crayon, Texte, Gomme (efface un trait ou un texte touché),
    Annuler, Effacer la vue. Dessin sur `<canvas>` ou SVG avec les Pointer Events (doigt, stylet,
    souris), `touch-action: none` sur la zone de dessin pour ne pas faire défiler la page en
    dessinant. Texte : toucher un endroit ouvre un champ de saisie, le texte s'affiche à cet
    endroit, on le modifie ou on le supprime en le touchant. Le dessin est repris du soin précédent
    par `toNewCareForm`.
  - **Front, lecture** : les 4 vues avec leurs tracés et textes, en SVG, dans la fiche
    `PatientDetail` (onglet ou section du soin) ; rien si le soin n'a pas de dessin.
  - **Fonds des 4 vues** : contours de pieds en SVG dessinés pour l'app (le pied droit est le
    miroir du gauche), aucune image reprise ailleurs, aucune librairie ajoutée. Si la cliente
    utilise déjà un schéma papier, il peut servir de modèle.
  - **Modification d'un soin passé** (B-010) : le dessin se modifie aussi par
    `PUT /patients/{id}/health/{healthId}` et par l'onglet en mode modification.
  - **Découpage en jalons** : 1) stockage back + onglet de dessin à main levée (Crayon, Gomme,
    Annuler, Effacer) avec reprise du soin précédent ; 2) annotations texte ; 3) affichage en
    lecture dans la fiche patient.
- Critères d'acceptation :
  - sur téléphone, dessiner du doigt sur chacune des 4 vues sans que la page défile ; même chose à
    la souris sur ordinateur ;
  - poser un texte tapé sur une zone d'une vue, le modifier, le supprimer ;
  - Gomme, Annuler et Effacer la vue fonctionnent ;
  - enregistrer le soin, rouvrir « Encoder le soin » pour le même patient : le dessin du soin
    précédent est réaffiché et modifiable ; le soin précédent garde son dessin d'origine ;
  - un dessin fait sur téléphone s'affiche au même endroit des pieds sur ordinateur ;
  - la fiche patient montre le dessin du soin en lecture ; un soin sans dessin n'affiche rien ;
  - l'export admin contient le dessin ; en base, la colonne est chiffrée.

### B-006 · Accord RGPD du patient : modèle imprimable et suivi dans la fiche
- Type : amélioration · Priorité : P2 · Taille : L · Zone : front + back · Personnes : 1 (dont 0
  via l'app)
- Demandé par : oral, non identifié (2026-12-06)
- Besoin : chaque pédicure fait signer un accord RGPD à sa façon. Pedimed fournit un modèle commun
  d'information et d'accord, lisible par des personnes âgées, pré-rempli et imprimable, et la fiche
  patient note que l'accord a été signé (date, par qui), avec un rappel quand il manque.
- Retour du client : « un patient qui vient pour la première fois se voit présenter une demande
  d'accord à signer pour le RGPD ; chaque pédicure fait un peu à sa sauce »
- Analyse :
  - base légale (pas un avis juridique) : les utilisatrices sont pédicures médicales, a priori pas
    une profession de santé au sens de la loi coordonnée de 2015, donc l'exception « soins de
    santé » (RGPD art. 9.2.h) est incertaine ; voie sûre : consentement explicite écrit
    (art. 9.2.a) avec l'information obligatoire (art. 13) ; texte du modèle à faire relire par la
    fédération professionnelle ou l'APD avant diffusion ;
  - modèle pour des personnes âgées : une page A4, gros caractères (14 pt au moins), phrases
    courtes, l'essentiel en haut (qui garde les données, pourquoi, combien de temps, droits dont le
    retrait de l'accord, qui contacter) ; expliqué à voix haute, un exemplaire pour le patient ;
  - choix validés le 2026-12-06 : signature sur papier gardé par la praticienne, l'app note la
    date et le signataire ; signature par un représentant possible ; accord principal seul (pas
    d'accord facultatif) ; pas de signature à l'écran ; nouvelle signature seulement si le modèle
    change vraiment (numéro de version) ; la fiche signée pourra être numérisée et jointe au
    patient (B-008), une signature itsme est à l'étude (B-007) ;
  - back : sur le patient, `consentDate` (jour), `consentSignedBy` (enum PATIENT /
    REPRESENTATIVE), `consentRepresentative` (texte chiffré), `consentVersion` (numéro du modèle
    signé) ; migration ; renvoyés par `GET /patients/{id}` et `GET /patients/summary` (rappel dans
    la liste) ; présents dans l'export admin (`PatientRecordDto`) ;
  - front, suivi : bloc « Accord RGPD » dans la création (`PatientPersonalInformations`) et
    « Modifier » (`PatientForm`), affiché dans `PatientDetail` ; rappel « Accord RGPD à faire
    signer » dans « Encoder le soin » quand le patient choisi n'en a pas ; repère dans la liste
    `DataView` ;
  - front, modèle : page d'impression pré-remplie (nom et adresse de la praticienne depuis son
    compte, nom du patient, date, version), A4 en gros caractères, `window.print()` et CSS
    `@media print`, sans librairie ; texte dans une constante versionnée ;
  - patients existants : aucun accord noté, rappel au prochain soin ;
  - CGU et politique de confidentialité à mettre en cohérence (l'app propose un modèle, la
    praticienne reste responsable du traitement), avec mise à jour de la date et annonce aux
    utilisatrices.
- Découpage en jalons : 1) suivi de l'accord (champs, saisie, affichage, rappels) ; 2) modèle
  imprimable pré-rempli (après relecture du texte).
- Critères d'acceptation : imprimer l'accord d'un patient, pré-rempli, sur une page A4 lisible ;
  noter « signé le … par le patient » ou « par un représentant (nom) » ; la fiche l'affiche ; un
  patient sans accord déclenche le rappel dans « Encoder le soin » et se repère dans la liste ;
  l'export contient l'accord ; en base, le nom du représentant est chiffré.

### B-008 · Documents numérisés : bibliothèque du compte et documents du patient
- Type : amélioration · Priorité : P2 · Taille : L · Zone : front + back · Personnes : 1 (dont 0
  via l'app)
- Demandé par : oral, non identifié (2026-12-06)
- Besoin : la praticienne ajoute des documents numérisés (PDF ou photo prise au téléphone) :
  - dans son compte, sans lien avec un patient : par exemple les documents de remboursement des
    mutuelles qu'elle imprime pour ses patients ;
  - dans la fiche d'un patient : par exemple la fiche de consentement RGPD signée (B-006).
- Retour du client : « possibilité pour le praticien d'ajouter des documents numérisés dans son
  compte »
- Analyse : aucun envoi de fichier n'existe aujourd'hui (ni front ni back).
  - limite validée le 2026-12-06 : **10 Mo au total par compte**, tous documents confondus (budget
    de stockage du VPS) ; limite gardée par compte en base (10 Mo par défaut) pour pouvoir
    l'augmenter plus tard sans redéployer ; jauge « 3,2 Mo sur 10 Mo utilisés » et refus clair
    quand un fichier dépasse la place restante ;
  - avec 10 Mo, une photo de téléphone (2 à 5 Mo) doit être réduite avant l'envoi : redimensionnée
    et recompressée en JPEG dans le navigateur (`<canvas>`, sans librairie), autour de 300 Ko par
    page ; un PDF est envoyé tel quel ;
  - back : envoi `multipart` (PDF, JPG, PNG ; type vérifié côté serveur), fichiers chiffrés sur le
    disque du VPS (même clé et même logique que `FieldEncryptor`), informations en base (nom,
    type, taille, date, compte, patient facultatif) ; liste, téléchargement, suppression ; place
    utilisée calculée par compte ; un document de patient suit la suppression logique du patient ;
    migration ;
  - export admin : à compléter avec les documents (le JSON actuel ne suffit pas, sans doute un
    zip) ; sauvegardes du dossier des fichiers à prévoir sur le VPS ;
  - front : une page « Mes documents » (bibliothèque du compte, ouverture dans un nouvel onglet
    pour imprimer) et un onglet « Documents » dans la fiche patient (`PatientDetail`) ; bouton
    d'ajout qui ouvre l'appareil photo sur téléphone (`accept="image/*,application/pdf"`) ;
    aperçu, téléchargement, suppression après confirmation (`BaseModal`) ;
  - lien avec B-006 : la fiche de consentement signée se numérise et se joint au patient ;
  - CGU et politique de confidentialité à compléter (stockage de documents, limite), mise à jour
    de la date et annonce aux utilisatrices.
- Découpage en jalons : 1) stockage back (envoi, chiffrement, limite, liste, téléchargement,
  suppression) + bibliothèque du compte ; 2) documents du patient ; 3) export et textes légaux.
- Critères d'acceptation : ajouter un PDF et une photo prise au téléphone dans « Mes documents »
  puis dans la fiche d'un patient ; la photo est réduite avant l'envoi ; la jauge suit la place
  utilisée ; un envoi qui dépasse 10 Mo est refusé avec un message clair ; ouvrir et imprimer un
  document ; le supprimer libère la place ; un autre compte ne voit pas les documents ; sur le
  disque, les fichiers sont illisibles sans la clé.

### B-011 · Carte : repère du domicile de la praticienne à son adresse
- Type : bug · Priorité : P2 · Taille : M · Zone : front + back · Personnes : 0 (idée de
  l'éditeur)
- Demandé par : éditeur (2026-12-07, réflexion)
- Besoin : le repère « domicile » et les cercles de la zone de chalandise (5 / 10 / 15 km) sont à
  l'adresse encodée par la praticienne dans Préférences ; au centre de Namur si elle n'a pas
  d'adresse ou si l'adresse est introuvable ; un changement d'adresse est repris rapidement. Le
  cadrage de la carte sur tous les points est déjà fait par Leaflet (`fitBounds`), hors sujet.
- Analyse (état vérifié le 2026-12-07) :
  - le back géocode bien l'adresse des utilisateurs (`NominatimScheduler`, toutes les 4 h, pour
    ceux sans coordonnées) dans `user.pointX` / `pointY` ;
  - le front ne reçoit jamais ce point : `AuthService.ts` lit `pointX` / `pointY` dans
    `GET /users/{id}/info` à la connexion, mais `UserDto` ne les contient pas (la réponse de
    connexion `JwtResponse.location` les contient, ignorée) ; `MapView.vue` prend donc toujours le
    point par défaut `[50.4526514, 4.8884249]`, dans Namur mais pas au centre ;
  - un changement d'adresse n'est jamais repris : `UserService.updateUser` garde les anciennes
    coordonnées et le scheduler ne traite que les utilisateurs sans coordonnées (le patient, lui,
    a `Patient.resetGeolocation`) ;
  - le point est gardé en localStorage : même corrigé, il ne changerait qu'à la reconnexion ;
  - choix validé le 2026-12-07 : géocodage tout de suite, en arrière-plan ;
  - back : `UserDto` expose la position (`pointX` / `pointY`, `null` si pas géocodé) ;
    `updateUser` efface les coordonnées quand la rue, le code postal ou la localité changent ;
    géocodage asynchrone de cet utilisateur juste après l'enregistrement (`@Async`, déjà utilisé
    par `LoginAuditService`), une seule requête Nominatim, sans adresse dans les logs ; le
    scheduler de 4 h reste le filet de sécurité ;
  - front : `MapView` lit la position par `getAccount` (`AccountService.ts`) au chargement de la
    carte, plus par le localStorage ; lecture de `pointX` retirée de `AuthService.ts` ; point par
    défaut = centre de Namur (constante nommée, coordonnées à vérifier) ; sans position, message
    sous la carte « Votre adresse n'est pas encore localisée » avec un lien vers Préférences
    (`/update`) ; après enregistrement de l'adresse dans `EditUserAccountView`, « Votre position
    sur la carte sera mise à jour dans quelques instants ».
- Critères d'acceptation : encoder son adresse dans Préférences, le repère domicile et les cercles
  s'y placent après quelques instants, sans reconnexion ; changer d'adresse, le repère suit ; un
  compte sans adresse (ou avec une adresse introuvable) a son repère au centre de Namur et voit le
  message ; en base, les coordonnées sont effacées puis remplies à chaque changement d'adresse.

## À trier

Retours notés, pas encore qualifiés.

### B-007 · Signer l'accord RGPD via itsme (à étudier)
- Type : idée · Priorité : P3 · Taille : L · Zone : front + back · Personnes : 1 (dont 0 via
  l'app)
- Demandé par : oral, non identifié (2026-12-06)
- Besoin : faire signer l'accord RGPD (B-006) par itsme : le patient scanne un QR code avec son
  application itsme et confirme, l'accord est signé numériquement, sans papier.
- Retour du client : « un scan via itsme serait peut-être intéressant »
- Analyse (à vérifier auprès d'itsme) : signature électronique qualifiée (eIDAS), même valeur
  qu'une signature à la main ; demande un contrat de partenaire itsme ou un prestataire de
  signature qui le propose, **payant** (à l'unité ou par abonnement) avec une procédure
  d'inscription ; le patient doit avoir itsme sur son téléphone, ce qui manquera souvent chez les
  plus âgés : une option en plus du papier, pas un remplacement ; le document signé est à
  stocker (B-008).
- À étudier : coût par signature rapporté à l'abonnement (35 €/mois), conditions pour devenir
  partenaire, part des patients qui ont itsme.
- Dépend de : B-006 (modèle d'accord), B-008 (stockage).

## En attente

Question posée au client, ou décision attendue (budget, mesure…), avant de pouvoir avancer.

### B-009 · Photos des pieds jointes à un soin
- Type : amélioration · Priorité : P2 · Taille : M · Zone : front + back · Personnes : 1 (dont 0
  via l'app)
- Demandé par : oral, non identifié (2026-12-06)
- Besoin : prendre au téléphone une photo du pied d'un patient et la joindre à un soin précis (par
  exemple avant / après).
- Retour du client : « la possibilité de prendre une photo du pied, attachée à un patient pour un
  soin »
- En attente (décidé le 2026-12-06) : de voir la consommation de stockage de B-008 ; pas de
  budget pour augmenter le stockage du VPS pour l'instant.
- Analyse : réutilise le stockage de B-008 (chiffrement, réduction de la photo avant l'envoi,
  limite par compte), avec en plus le lien vers la fiche santé du soin ; affichage dans
  l'historique des soins (`CareTimeline`) et la fiche (`PatientDetail`). Des photos de pieds
  remplissent vite 10 Mo : la limite par compte est à revoir avant de lancer ce point.
- Dépend de : B-008.

## Fait

Format : `B-000 · titre : version, date, client prévenu oui/non`.

_Aucune entrée._

## Écarté

Format : `B-000 · titre : raison`.

_Aucune entrée._
