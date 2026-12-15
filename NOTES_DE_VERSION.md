# Notes de version Pedimed

Textes prêts à copier pour annoncer une nouvelle version aux utilisateurs. La version la plus récente
est en haut.

- **Envoi** : Administration → onglet « Annonces ». Coller l'objet et le texte à la place du modèle
  CGU (le brouillon est gardé sur cet appareil), puis « Ouvrir dans ma messagerie » : les comptes
  actifs sont en copie cachée. Un texte de cette longueur dépasse la limite d'un lien de messagerie :
  l'onglet propose alors trois boutons « Copier » (adresses à mettre en copie cachée, objet, texte).
- **Avant d'envoyer** : back puis front déployés, et le numéro affiché en bas de page de
  l'application est celui annoncé dans l'objet.
- **Règles d'écriture** : le point de vue de l'utilisateur (ce qu'il voit, où le trouver), pas de
  vocabulaire technique, aucun nom de client ni donnée patient. Une ligne par changement, chaque
  paragraphe sur une seule ligne (la messagerie fait elle-même les retours à la ligne).
- **Après l'envoi** : remplacer « à publier » par la date d'envoi, puis ouvrir la section suivante.

## Version 1.4.0 · à publier

Contenu : B-001, B-003, B-004, B-005, B-010, B-011, B-012, B-013, B-014, B-015.

**Objet**

```text
Pedimed 1.4.0 : modifier un soin, nouvelles cases dans l'examen des pieds
```

**Texte**

```text
Bonjour,

Une nouvelle version de Pedimed (1.4.0) est en ligne. Plusieurs de ces changements viennent de vos suggestions : merci !

Historique des soins
- Un soin enregistré peut maintenant être corrigé ou supprimé. Dans la fiche du patient, dépliez le soin dans l'historique : « Modifier » ouvre le soin tel qu'il a été encodé, « Supprimer » le retire après confirmation. Un soin modifié porte la mention « modifié le … ».

Patients
- Nouvelle liste « Provenance », juste avant « Conseillé par » : notez comment le patient a connu votre cabinet (bouche-à-oreille, médecin, autre professionnel de santé, Facebook, Instagram, Google, site internet, passage devant le cabinet, autre). « Conseillé par » reste là pour préciser le nom de la personne ou du médecin.
- La provenance se choisit à la création du patient, lors de l'encodage d'un soin ou avec « Modifier » dans la liste des patients. Elle s'affiche dans l'onglet « Coordonnées » de la fiche.
- Statistiques, onglet « Patientèle » : nouvelle carte « Provenance des patients ». Les patients déjà encodés y sont comptés en « Non renseignée » tant que vous n'avez pas complété leur provenance avec « Modifier ».

Carte
- Le repère de votre adresse et les cercles de la zone de chalandise (5, 10 et 15 km) se placent à l'adresse indiquée dans Préférences (roue dentée en haut à droite).
- Après un changement d'adresse dans Préférences, la carte suit en quelques instants, sans devoir vous reconnecter.
- Si votre adresse n'est pas encore renseignée ou n'a pas été trouvée, la carte est centrée sur Namur et un message vous propose de la vérifier dans Préférences.

Examen des pieds
- « Peau » et « Pieds » se cochent comme les autres rubriques : vous pouvez choisir plusieurs types (par exemple une peau sèche et fine, un pied plat et grec). « Normale » (ou « Normal » pour les pieds) reste seule : la cocher décoche les autres cases.
- Nouveau type de peau : « Fine ».
- Circulation : nouvelle case « Normale ».
- Remarques : nouvelle case « Cicatrice », avec son emplacement comme pour les autres remarques.
- Les orteils R1 et R5 s'appellent désormais « Hallux » et « Quintus ».
- À savoir : une ancienne fiche où le type de peau ou de pied n'avait pas été choisi n'affiche plus « Normale » par défaut, mais un tiret.

Saisie
- Onglet « Informations médicales » : « Maladies » et « Opérations » ne sont plus des interrupteurs oui / non, mais des zones de texte comme les allergies et les médicaments. Ce que vous y écrivez est repris au soin suivant.
- Une ancienne fiche où « Oui » était coché pour les maladies ou les opérations affiche « Oui, sans précision ». Au soin suivant, la zone vide indique « À préciser » : écrivez-y ce qu'il en est, sinon ce « Oui » n'est pas repris.
- Onglet « Soins prodigués » : nouvelle zone « Remarque sur le soin », pour noter une remarque propre à la séance. Elle est vide à chaque nouveau soin, s'affiche dans la fiche du patient et dans l'historique des soins, et se corrige avec « Modifier ».
- Les champs de texte libre (soins, produits, conseils, allergies, médicaments, commentaires…) acceptent plusieurs lignes et s'agrandissent pendant la frappe. Les retours à la ligne sont conservés dans la fiche et dans l'historique des soins.

Vous avez une idée ou une remarque ? Le bouton « Envoyer une suggestion », en bas de la page d'accueil, me l'envoie directement.

Bonne journée,
[signature]
```
