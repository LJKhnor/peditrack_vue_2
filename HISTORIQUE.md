# Historique Pedimed

Évolution des développements back et front depuis le premier commit, avec les allers-retours, les
redondances et les incohérences repérés en chemin. Fichier versionné, tenu à jour à chaque release.

- Dernière mise à jour : **2026-12-15** (release front v1.4.0 ; back déployé sans nouvelle version,
  toujours v1.1.0, voir C-13)
- Constats ouverts : **10** sur 16

## À quoi sert ce fichier, et à quoi il ne sert pas

| Fichier | Rôle |
|---|---|
| `HISTORIQUE.md` (ici) | Le **passé** : ce qui a été fait, quand, des deux côtés, et les constats qui en ressortent |
| `BACKLOG.md` | L'**avenir** : besoins à traiter. Sa section « Fait » donne la version ; ici on y renvoie par l'id B-xxx sans recopier le besoin |
| `CLAUDE.md` (front et back) | L'**état actuel** du code, sans histoire |
| `git log` | La matière brute, un dépôt à la fois |

La page visuelle (deux couloirs back / front, mêmes données) est un artefact privé, « Historique
Pedimed » : https://claude.ai/artifact/C62Jjp6ach73Y2uKrg6EkL (slug
`59c80c81-d6d9-44bb-ac56-36ee063d49fd`). Ce fichier fait foi ; la page est régénérée à partir de lui.

### Sources et limites

- Reconstitué le 2026-12-14 à partir des commits des deux dépôts (front 170, back 201 merges
  compris), des fichiers ajoutés, supprimés et renommés, des 25 migrations Flyway du back et des
  tags. Les deux premiers fronts (`peditrack_vue`, `peditrack_vuetify`) sont des dépôts à part.
- Avant décembre 2026, environ 40 % des messages de commit ne disent rien (« fix », « build »,
  « cpanel », « .. », « divers ») : le contenu est déduit des fichiers touchés. Le **pourquoi**
  d'une décision n'est noté que lorsqu'il est connu ; sinon « Pourquoi : à compléter ».
- Depuis le 2026-12-04, les commits suivent le libellé `jalon N B-xxx : …`, identique front et
  back : la précision est bonne.

### Mettre à jour

À chaque release, au moment où la version est reportée dans « Fait » du backlog :

1. Ajouter une ligne par jalon livré dans la phase en cours (date, côté, ce qui change, id B-xxx,
   migration éventuelle). Pas de recopie du besoin.
2. Une nouvelle phase commence quand le sujet dominant change.
3. Relire les constats : en ajouter si la release défait ou double quelque chose de déjà fait,
   changer le statut de ceux qu'elle règle, mettre à jour les compteurs en tête.
4. Régénérer la page visuelle.

Côtés : `back`, `front`, `les deux`. Hash entre parenthèses quand le message ne suffit pas à
retrouver le commit.

## Vue d'ensemble

| Phase | Période | Back | Front | Version |
|---|---|---|---|---|
| 0. Fondations | 2023-05 → 2024-09 | Spring Boot, Flyway, tests d'intégration, premier CI | Deux essais : `peditrack_vue`, `peditrack_vuetify` | — |
| 1. Premier front et fiche patient | 2024-09 → 2024-10 | Modèle patient / soin, enums | Fiche patient, calendrier Google | — |
| 2. Connexion et premier déploiement | 2024-10 → 2024-12 | JWT, déploiement Apache + Docker | Login / inscription, GitHub Actions | — |
| 3. Géolocalisation | 2025-03 → 2025-05 | Nominatim, points de la carte | Carte et marqueurs | — |
| 4. Clés d'inscription, premier client | 2025-07 → 2025-11 | Clé d'inscription, mise en ligne difficile | Demande de clé, refonte CSS | — |
| 5. Mise en production | 2026-02 → 2026-03 | Conteneur Postgres, CI/CD | o2switch / cPanel, Données, CGU | — |
| 6. Revue et sécurité | 2026-05 → 2026-06 | Secrets sortis, sécurité de connexion | Revue d'interface, tests, versions | 1.0.1 front |
| 7. Corrections et chiffrement | 2026-08 → 2026-10 | Chiffrement des données médicales | RDV désactivés, historique des soins | — |
| 8. Contrat d'API, soin, statistiques | 2026-11 | Contrat d'API, schéma aligné, 11 migrations | Données, examen des pieds, statistiques, thème | 1.1.0 → 1.2.2 front, 1.0.0 → 1.1.0 back |
| 9. Administration et abonnement | 2026-12-04 → 06 | Suspension, abonnement, clés, export | Page Administration, CGU, annonces | 1.3.0 front |
| 10. Pilotage par le backlog | depuis 2026-12-06 | B-010, B-012 à B-015, B-003, B-005, B-011, 6 migrations | Les mêmes, plus B-001 et B-004 | 1.4.0 front |

## Chronologie

### Phase 0 · Fondations (mai 2023 → septembre 2024)

Le back démarre seul ; deux fronts sont essayés puis abandonnés.

- 2023-05-01 · back · Premier commit du dépôt `peditrack`.
- 2023-06-07 → 2023-11-09 · back · Script SQL initial puis Flyway ; la migration initiale est
  renommée deux fois (`V1.0__initials_tables` → `V1.0__initial_version` → `V1_0__initial_version`)
  avant de démarrer.
- 2023-07-18 → 2024-06-16 · front · Premier essai `peditrack_vue` (11 commits) : accueil, patient,
  base de données, login « de dev ».
- 2023-11-21 → 2024-05-07 · back · Environnement de tests d'intégration (4 commits sur 6 mois).
- 2024-05-10 → 2024-05-25 · back · Table utilisateur, CORS, contrôleur utilisateur.
- 2024-05-28 → 2024-06-05 · back · Premier CI GitHub et essais de déploiement (une dizaine de
  commits « test deploy prod », « test multi actions files »).
- 2024-06-19 → 2024-09-18 · front · Deuxième essai `peditrack_vuetify` (5 commits) : pages,
  Pinia, dialogues.
- 2024-09-15 → 2024-09-17 · back · CRUD d'une entité `Person`.

### Phase 1 · Premier front et fiche patient (septembre → octobre 2024)

- 2024-09-28 · front · Premier commit de `peditrack_vue_2` : il arrive avec les vues Carte,
  Données et Rendez-vous déjà présentes (reprises des essais précédents).
- 2024-09-29 → 2024-10-02 · front · Calendrier synchronisé avec Google Calendar (le commit
  « add map » du 29 septembre touche en fait les rendez-vous et la fiche patient).
- 2024-10-02 → 2024-10-22 · front · Formulaire de la fiche patient, lecture et mise à jour d'un
  patient, mise en forme.
- 2024-10-08 · back · Refonte « en tenant compte des besoins du front » : l'entité `Person` et
  son CRUD sont supprimés trois semaines après leur création, au profit de patient / soin.
- 2024-10-16 → 2024-10-22 · back · Enums de la fiche (types de peau, de pied…). La migration
  initiale `V1_0` est modifiée à chaque étape (normal avant toute mise en production).

### Phase 2 · Connexion et premier déploiement (octobre → décembre 2024)

- 2024-10-31 → 2024-11-23 · les deux · Pages login et inscription, JWT, maintien du jeton Google
  pour le calendrier ; « le logout est toujours problématique » (23 novembre).
- 2024-12-04 · back · Déploiement sur serveur Apache, variables d'environnement, Docker
  (5 commits « configure to deploy on apache serveur »), premières pull requests develop → master.
- 2024-12-06 · back · Workflow de déploiement master (10 commits « master workflow » le même jour).
- 2024-12-06 → 2024-12-13 · front · Variables d'environnement dev / prod et premier workflow
  GitHub Actions ; un client API (`apiClient`) généralisé à tous les appels.
- 2024-12-13 · back · CORS pour `pedimed.ddns.net`.

### Phase 3 · Géolocalisation (mars → mai 2025)

- 2025-03-13 → 2025-04-23 · back · Géocodage des adresses patients avec Nominatim, tâche
  planifiée, endpoint des points de la carte, tests d'intégration (branche
  `JLEJ-ajout-recup-liste-de-point-pour-web`). Migration `V1_1` (points) d'abord nommée `V_1_1`,
  renommée six jours plus tard.
- 2025-04-03 · front · Onglets sur le formulaire de la fiche patient.
- 2025-04-09 → 2025-04-22 · front · Carte : marqueur du cabinet, points géolocalisés, cadrage
  automatique, couches.
- 2025-05-01 · back · Adresse de l'utilisateur (migration nommée `V_1__…`, renommée `V1_2` le
  30 août).
- 2025-05-18 · les deux · Journal des échecs de connexion ; bouton d'inscription revu.

### Phase 4 · Clés d'inscription, premier client (juillet → novembre 2025)

- 2025-07-03 → 2025-07-11 · front · Dépendances mises à jour, « ajustement pour un déploiement
  client ».
- 2025-08-30 · les deux · Remise en route après la réinstallation du PC ; back : colonne
  `user.activation_code` (`V1_3`).
- 2025-09-30 → 2025-10-07 · back · Tests du contrôleur utilisateur ; clé d'enregistrement
  obligatoire à l'inscription (migration `V1_2__create_table_activation_key`, qui réutilise le
  numéro `V1_2`).
- 2025-10-08 · front · Lien de demande de clé sur l'inscription.
- 2025-10-14 → 2025-10-19 · front · Refonte CSS (barre de navigation, login).
- 2025-10-21 → 2025-10-24 · back · Merge de la branche géolocalisation dans develop, 3 commits
  « fix problem » : des migrations sont supprimées puis réapparaissent, et la série du 1er mai et
  du 30 août est réécrite (commits en double, voir C-11).
- 2025-11-08 · front · `dist/` versionné pour la production.
- 2025-11-10 → 2025-11-11 · back · CORS `pedimed-pro.be`, un test désactivé, « fix flyway »,
  « tentative de fix de la prod » : la migration `V1_2__create_table_activation_key` est supprimée
  et les migrations déjà appliquées `V1_0` à `V1_3` sont modifiées (voir C-05).

### Phase 5 · Mise en production (février → mars 2026)

- 2026-02-08 · back · Tests désactivés pour pouvoir déployer.
- 2026-02-10 → 2026-02-27 · back · Conteneur Postgres de production (7 commits « change postgres
  container for prod »), CI/CD.
- 2026-02-28 · front · Mise à niveau, page CGU.
- 2026-03-04 → 2026-03-05 · back · Corrections Nominatim.
- 2026-03-05 · front · Page Données avec modales.
- 2026-03-06 → 2026-03-09 · front · Déploiement sur o2switch par cPanel (6 commits), `.htaccess`.
- 2026-03-09 · back · Dernier commit sur la branche `develop` ; la suite se fait sur `master`.
- 2026-03-12 · front · Services passés de JavaScript à TypeScript, URL de production, carte,
  rechargement (8 commits « fix » / « build » le même jour).
- 2026-03-17 · les deux · Mise à jour du compte utilisateur, politique de confidentialité ; back :
  coordonnées de l'utilisateur (`V1_4`).

### Phase 6 · Revue et sécurité (mai → juin 2026)

- 2026-05-08 → 2026-05-12 · back · Test Nominatim instable, CI/CD sans déploiement automatique,
  géocodage de l'adresse de l'utilisateur (12 mai), **secrets sortis du dépôt** (`.env` et mots de
  passe de `application.yml`, commit « fix secret » 04ea9f0), limitation des tentatives de connexion.
- 2026-05-09 · front · Revue de l'interface (24 fichiers), `.env` retirés du dépôt (ils ne
  contenaient que l'URL de l'API), suppression de l'ancien client `api.ts` au profit de `axios.ts`.
- 2026-05-10 → 2026-05-11 · front · Page Tarifs, CGU ; le workflow GitHub est supprimé.
- 2026-05-12 → 2026-05-14 · front · `dist/` retiré du dépôt « pour ne plus exposer le build »,
  nouveau workflow GitHub Actions (build + FTP), tests unitaires dans le CI, fonds de carte
  (3 corrections), versions (1.0.1), puis **`dist/` remis** et build (voir C-03, C-04).
- 2026-05-13 → 2026-05-16 · back · Tests d'intégration réactivés, expiration du JWT en
  production, clé d'inscription à la création du compte.
- 2026-06-05 · back · Branche `fix/auth` : secret JWT, mot de passe, tentatives de connexion
  (`V1_5`), expiration des clés (`V1_6`, modifiée le jour même), audit des connexions (`V1_7`),
  activation des comptes (`V1_8`), CORS.
- 2026-06-06 · front · Message d'erreur à la création de compte.
- 2026-06-16 · back · Sécurité et identifiants Docker (6 commits).

### Phase 7 · Corrections et chiffrement (août → octobre 2026)

- 2026-08-29 · back · Tri alphabétique des patients, nom et prénom sur la carte.
- 2026-08-29 → 2026-09-08 · front · Liste déroulante des patients, petits écrans, carte avec
  regroupement des marqueurs (`leaflet.markercluster`), OpenStreetMap.
- 2026-10-07 · front · 4 corrections tracées `[FIX]` (modale bloquée, liste qui ne se charge pas,
  « Oui, type null », valeurs vides).
- 2026-10-10 · back · **Chiffrement des données médicales** (`V1_9` colonnes élargies, migration
  Java `V1_10` qui chiffre l'existant), informations pour l'historique des soins.
- 2026-10-10 · front · Commit « fixes » (4aaa8c1) : historique des soins (`CareTimeline`),
  **rendez-vous désactivés** (marqueurs `RDV-DESACTIVE`), tarifs. Pourquoi les RDV : à compléter.

### Phase 8 · Contrat d'API, soin, statistiques (novembre 2026) · front 1.1.0 → 1.2.2, back 1.0.0 → 1.1.0

- 2026-11-03 · les deux · Journée de refonte (10 commits back, 13 front ; côté back le contrat
  d'API est dans « fix base code », 333a4c5) :
  - back : suppression logique des patients (`V1_11`), schéma aligné sur les entités et Hibernate
    passé en `validate` (`V1_12`, fin du `ddl-auto: update` hors dev), précision du géocodage
    (`V1_13`), point `(0, 0)` ignoré ;
  - les deux : contrat d'API (erreurs ProblemDetail), page Données chargée d'un seul appel
    (`/patients/summary`), côté des prothèses (`V1_14`), orteils R1 à R5 (`V1_15`), date du soin
    du jour par défaut ;
  - front : script de démo, affichage du mot de passe ;
  - versions : back 1.0.0 puis 1.1.0 (script `release.sh`), front 1.1.0 (`npm run release`).
- 2026-11-04 · les deux · Déformations du pied et affections unguéales en choix multiple
  (`V1_16`) · front 1.1.1.
- 2026-11-06 · les deux · Choix multiples pour transpiration, remarques, circulation, dermatoses
  (`V1_17`), puis déformations et affections **par pied** (`V1_18`) (voir C-09).
- 2026-11-09 → 2026-11-10 · les deux · Statistiques en 4 sections (patientèle, activité,
  patients à relancer, profil clinique), mode jour / nuit, clés d'inscription uniques (`V1_19`),
  index pour les statistiques (`V1_20`) · front 1.2.0, puis bouton « Envoyer une suggestion »
  · front 1.2.1.
- 2026-11-17 · les deux · Emplacement de la remarque (`V1_21`), examen des pieds en cartes
  · front 1.2.2.

### Phase 9 · Administration et abonnement (4 → 6 décembre 2026) · front 1.3.0

Huit jalons, back puis front, déployés le 2026-12-06. Le back n'a pas reçu de nouvelle version.

- 2026-12-04 · les deux · Jalons 1-2 : page Administration, suspension de compte.
- 2026-12-04 · les deux · Jalon 3 : délais d'abonnement, délai de grâce (`V1_22`).
- 2026-12-04 · les deux · Jalon 4 : gestion des clés d'inscription, suivi de leur utilisation
  (`V1_23`).
- 2026-12-04 · les deux · Jalon 5 : création de compte par l'administrateur.
- 2026-12-04 · les deux · Jalon 6 : export des données patient d'un compte.
- 2026-12-04 · front · Jalon 7 : CGU et politique de confidentialité.
- 2026-12-06 · front · Jalon 8 : annonces par mail aux comptes actifs.

### Phase 10 · Pilotage par le backlog (depuis le 6 décembre 2026) · front 1.4.0

Chaque besoin vient de `BACKLOG.md` (id B-xxx) et se livre en jalons, back puis front. Release
1.4.0 le 2026-12-15 ; le back est déployé sans nouvelle version (voir C-13).

- 2026-12-06 → 2026-12-07 · front · `BACKLOG.md` créé et trié.
- 2026-12-08 · les deux · B-010 jalon 1 : suppression logique d'un soin (`V1_24`).
- 2026-12-08 · les deux · B-010 jalon 2 : modification d'un soin (`V1_25`).
- 2026-12-10 · front · B-012 ajouté au backlog.
- 2026-12-14 · front · `HISTORIQUE.md` créé ; B-001 : orteils R1 « Hallux » et R5 « Quintus »
  (84477a9).
- 2026-12-14 · front · B-004 : zones de texte sur plusieurs lignes dans la fiche de soin (a7afd10).
- 2026-12-14 · les deux · B-012, B-013, B-014 : peau et pieds en choix multiple (`V1_26`, qui
  supprime les colonnes à valeur unique `health.skin` / `feet`), circulation « Normale », remarque
  « Cicatrice » (voir C-09).
- 2026-12-14 · les deux · B-003 : remarque sur le soin (`V1_27`).
- 2026-12-14 · les deux · B-005 : provenance du patient (`V1_28`).
- 2026-12-15 · les deux · B-011 : repère du domicile sur la carte, lu sur le compte (pas de
  migration ; règle la dernière ligne de C-15).
- 2026-12-15 · les deux · B-015 : maladies et opérations en texte libre (`V1_29`, voir C-16).
- 2026-12-15 · front · Release 1.4.0 (B-001, B-003, B-004, B-005, B-010 à B-015) ; back déployé
  sans nouvelle version.

## Constats

Nature : **aller-retour** (une décision défaite puis refaite), **redondance** (la même chose faite
ou stockée deux fois), **incohérence** (deux sources qui se contredisent), **dette** (resté en
plan). Statut : `ouvert` (à vérifier ou à décider), `assumé` (choix conscient, on n'y touche
pas), `clos` (réglé ou sans effet aujourd'hui). Seul l'utilisateur fait passer un constat
`ouvert` à `assumé`.

### C-01 · Trois fronts successifs · redondance · clos
`peditrack_vue` (juillet 2023 → juin 2024), `peditrack_vuetify` (juin → septembre 2024), puis
`peditrack_vue_2` depuis septembre 2024, qui reprend dès son premier commit les vues Carte,
Données et Rendez-vous. Un an et demi d'essais avant le front actuel ; sans effet aujourd'hui.

### C-02 · Entité `Person` créée puis supprimée · aller-retour · clos
Back : CRUD `Person` les 16-17 septembre 2024, supprimé le 8 octobre 2024 quand le front a
défini ses besoins. Le back a été modélisé avant le front.

### C-03 · Déploiement du front : quatre stratégies, deux encore présentes · aller-retour + incohérence · ouvert
GitHub Actions (décembre 2024) → cPanel o2switch (mars 2026) → GitHub Actions build + FTP
(12 mai 2026) → retour à cPanel avec `dist/` versionné (14 mai 2026). Mais
`.github/workflows/deploy.yml` existe toujours : à chaque push sur `main`, il build et envoie par
FTP vers `/public_html_pedimed-pro.be/` avec `dangerous-clean-slate: true`, pendant que
`.cpanel.yml` copie `dist/` vers `public_html`. `CLAUDE.md` ne parle que de cPanel.
**À vérifier** : le workflow tourne-t-il encore (secrets FTP présents sur GitHub) ? S'il tourne,
deux déploiements concurrents à chaque push.

### C-04 · `dist/` versionné, retiré, remis · aller-retour · ouvert
Versionné le 8 novembre 2025, retiré le 12 mai 2026 « to stop exposing build artifacts », remis
le 14 mai 2026 parce que cPanel copie `dist/` depuis le dépôt. La raison du retrait n'a pas été
réglée, elle a été abandonnée. À décider : assumer (le build ne contient que du code public) et
l'écrire, ou revoir le déploiement.

### C-05 · Migrations Flyway modifiées ou renommées après coup · incohérence · ouvert
- Renommages : `V_1_1` → `V1_1` (avril 2025), `V_1__…` → `V1_2` (août 2025).
- `V1_2__create_table_activation_key` (octobre 2025) réutilise un numéro déjà pris, puis est
  supprimée le 11 novembre 2025.
- 11 novembre 2025 (« fix problem in DB table column ») : `V1_0` à `V1_3`, déjà appliquées,
  sont modifiées (`IF NOT EXISTS`, index commenté) pour faire passer la production.
- `V1_6` modifiée le jour de sa création (5 juin 2026, sans doute avant tout déploiement).
Selon la base, l'historique Flyway et les fichiers n'ont pas les mêmes sommes de contrôle
(`baselineOnMigrate: true`). Règle à retenir : ne plus modifier une migration publiée. **À
vérifier** : `flyway validate` passe-t-il sur la base de production ?

### C-06 · Schéma complété par Hibernate jusqu'en novembre 2026 · incohérence · clos
Jusqu'au 3 novembre 2026, `ddl-auto: update` créait ce que les migrations ne créaient pas
(`patient.user_id`, et la table `registration_key`, dont aucune migration n'a jamais fait la
création propre : `V1_6` la recrée « si absente »). Corrigé par `V1_12` et `ddl-auto: validate`
(le profil dev garde `update`).

### C-07 · Clé d'inscription enregistrée deux fois · redondance · ouvert
`user.activation_code` (`V1_3`, août 2025, la clé en clair) et `registration_key.used_by_user_id`
(`V1_23`, décembre 2026) disent la même chose. `V1_23` s'est servie de la première pour remplir
la seconde, et `UserService.createUser` écrit toujours les deux. À décider : cesser d'écrire
`activation_code` (puis supprimer la colonne), ou la garder comme trace.

### C-08 · Clés d'inscription reprises six fois en seize mois · aller-retour · clos
Août 2025 (`activation_code`), octobre 2025 (validation), mai 2026 (à la création du compte),
juin 2026 (génération corrigée deux fois, expiration), novembre 2026 (valeurs uniques,
`generateKeys` corrigé), décembre 2026 (jalon 4 : gestion et suivi). Stabilisé par le jalon 4 ;
il reste C-07.

### C-09 · Examen des pieds : trois modèles en quatre jours · aller-retour · ouvert
3 novembre 2026 : côté des prothèses (`V1_14`) ; 4 novembre : déformations et affections en
choix multiple (`V1_16`) ; 6 novembre : autres choix multiples (`V1_17`), puis tout par pied
(`V1_18`). Il en reste des champs « côté non précisé » (`hasHipProsthesis`, `hasKneeProsthesis`,
`footDeformityTypes`, `nailConditionTypes`) que le formulaire doit gérer à part. À confirmer
comme assumé (données anciennes conservées) ou à reprendre (migration des anciennes valeurs).
Suite le 14 décembre 2026 : peau et pieds passent à leur tour en choix multiple (B-012, `V1_26`),
cette fois avec reprise des anciennes valeurs et suppression des colonnes à valeur unique.

### C-10 · Tests du back désactivés pour pouvoir déployer · dette · clos
10 novembre 2025 (un test), 8 février 2026 (« disabled tests for prod deploy »), 8 mai 2026
(Nominatim instable). Réactivés le 13 mai 2026 ; aucun `@Disabled` dans les tests au 2026-12-14.

### C-11 · Commits en double dans l'historique du back · incohérence · clos
Les commits du 1er mai 2025 (adresse de l'utilisateur) et du 30 août 2025 figurent deux fois,
après le merge du 21 octobre 2025. Sans effet sur le code ; à savoir en lisant `git log`.

### C-12 · Secrets dans l'historique git du back · dette · ouvert
Jusqu'au 12 mai 2026, `.env` (identifiants des bases dev et prod) et les mots de passe et le
secret JWT de `application.yml` étaient versionnés. Ils restent lisibles dans l'historique.
**À vérifier** : ont-ils été changés depuis (les changements Docker du 16 juin 2026 en font
peut-être partie) ? Le dépôt GitHub est-il privé ? (Côté front, les `.env` retirés ne
contenaient que l'URL de l'API.)

### C-13 · Versions front et back désalignées · incohérence · ouvert
Front : 8 versions taguées (1.0.1 → 1.4.0). Back : 1.0.0 et 1.1.0 le même jour (3 novembre
2026), puis plus rien alors que les statistiques, l'administration et les entrées de la 1.4.0 y
ont été livrés.
`BACKLOG.md` demande la version front **et** back dans « Fait ». À décider : versionner le back
à chaque livraison (son `scripts/release.sh` existe), ou une seule version commune.
Point du 2026-12-15 (release 1.4.0) : le back n'est plus versionné pour le moment, parce qu'une
version du back fait planter le service une fois déployé. Cause : à compléter. « Fait » note
« back non versionné ».

### C-14 · Branches mortes dans le back · dette · ouvert
`develop` (dernier commit le 9 mars 2026), `develop-for-deploy` (novembre 2025), `fix/auth`
(juin 2026) et `JLEJ-ajout-recup-liste-de-point-pour-web` restent, localement et sur GitHub ; le
CI se déclenche encore sur `develop`. Le travail se fait sur `master`.

### C-15 · Fonctions mises de côté qui restent dans le code · redondance · ouvert
- Rendez-vous désactivés depuis le 10 octobre 2026 : `AppointmentView`, `vue-cal`, `gapi-script`
  et les variables Google restent (choix documenté, `RDV-DESACTIVE`).
- `ag-grid-vue3` installé, plus utilisé depuis le 3 novembre 2026.
- Store Pinia `counter.ts` (gabarit, jamais utilisé).
- `vitest.config.ts.timestamp-….mjs`, fichier temporaire versionné le 28 février 2026.
- ~~Coordonnées de l'utilisateur : le back les géocode (`V1_4` en mars 2026, tâche planifiée en mai
  2026) mais ne les renvoie pas (`UserDto`), si bien que la carte du front utilise toujours le
  point par défaut.~~ Branché par B-011 (2026-12-15) : `UserDto` les renvoie, la carte les lit.

### C-16 · Maladies et opérations : un booléen et un texte · redondance · ouvert
Depuis `V1_0`, maladies et opérations récentes sont deux oui / non (`has_recent_diseases`,
`has_recent_operation`). B-015 (`V1_29`, 2026-12-15) les remplace par du texte libre chiffré
(`recent_diseases`, `recent_operations`), qu'une migration SQL ne peut pas remplir : les booléens
restent en base, calculés à partir du texte, pour garder les anciens « Oui » (affichés « Oui, sans
précision »). Décision validée dans le backlog le 2026-12-14. Les deux colonnes disent la même
chose pour tout soin récent ; un « Oui » sans texte ne disparaît qu'au soin suivant. À confirmer
comme assumé.
