# Research: Tableau de bord et vue Aujourd'hui

Aucune inconnue technologique ne subsiste — la mission réutilise
intégralement la stack et les services déjà livrés par les 3 missions
précédentes. Ce document consigne les décisions de conception issues de la
discovery, pas des choix technologiques nouveaux.

## Decision: Réutiliser `estARelancer` et les fonctions de lecture d'entretiens existantes

- **Decision**: `dashboard-service.ts` importe `estARelancer` depuis
  `src/app/candidatures/_lib/relance.ts` et réutilise la logique de lecture
  déjà écrite dans `src/lib/entretien-service.ts` (ou une requête Prisma
  équivalente) plutôt que de réimplémenter ces calculs.
- **Rationale**: Ces deux calculs sont déjà testés et approuvés en review ;
  les dupliquer introduirait un second chemin de code pour les mêmes règles
  métier (seuil des 10 jours pour la relance, filtre "entretien du jour").
- **Alternatives considered**: Recalculer indépendamment dans
  `dashboard-service.ts` (rejeté — risque de divergence si la règle de
  relance change plus tard sans que ce service soit mis à jour en même
  temps).

## Decision: "Candidature active" = tous statuts sauf Refusé et Sans réponse (Offre reçue incluse)

- **Decision**: Le compte de candidatures actives (FR-001) exclut
  uniquement `REFUSE` et `SANS_REPONSE` ; `OFFRE_RECUE` est comptée comme
  active.
- **Rationale**: Résolu explicitement avec l'utilisateur en discovery — le
  PRD original ne mentionne que Refusé/Sans réponse/archivée comme exclus,
  et le statut "archivée" n'existe pas encore (voir C-001 du spec). Une
  offre reçue reste une candidature "en cours" tant que l'utilisateur ne l'a
  pas explicitement clôturée.
- **Alternatives considered**: Traiter `OFFRE_RECUE` comme terminale/inactive
  au même titre que Refusé/Sans réponse (rejeté par l'utilisateur —
  contredirait le PRD qui ne l'exclut pas explicitement).

## Decision: Dénominateur du taux de réponse basé sur `dateCandidature` (fallback `creeLe`)

- **Decision**: Les candidatures comptant dans le dénominateur du taux de
  réponse sont celles dont `dateCandidature` (ou `creeLe` si non renseignée)
  tombe dans la période sélectionnée.
- **Rationale**: `dateCandidature` est le champ sémantiquement correct
  ("quand ai-je postulé"), mais il est optionnel (mission Candidatures) —
  le fallback sur `creeLe` garantit qu'aucune candidature n'est exclue du
  calcul faute d'avoir renseigné ce champ optionnel.
- **Alternatives considered**: Utiliser uniquement `creeLe` (rejeté — moins
  fidèle à l'intention de l'utilisateur quand `dateCandidature` est
  renseignée) ; exiger `dateCandidature` (rejeté — pénaliserait les
  candidatures créées sans ce champ optionnel, contredisant FR-001 de la
  mission Candidatures qui le rend explicitement facultatif).

## Decision: "A eu une réponse" = au moins une entrée d'historique différente de CANDIDATURE_ENVOYEE

- **Decision**: Une candidature est considérée comme "ayant eu une réponse"
  si `StatutHistorique` contient au moins une entrée avec un `statut`
  différent de `CANDIDATURE_ENVOYEE`.
- **Rationale**: Le statut initial de toute candidature est
  `CANDIDATURE_ENVOYEE` (garanti par la mission Candidatures) ; tout
  changement ultérieur signifie qu'une action/réponse a fait évoluer le
  dossier, ce qui correspond à l'intention du PRD ("candidatures ayant eu
  au moins une réponse").
- **Alternatives considered**: Ne compter que les statuts positifs
  (`REPONSE_RECUE` et suivants) en excluant les changements manuels vers des
  statuts terminaux directs (rejeté — FR-007 de la mission Candidatures
  autorise explicitement les sauts directs vers un statut terminal, qui
  représentent bien une "réponse" reçue de l'entreprise, même négative).

## Decision: Semaine calendaire ISO (lundi-dimanche) pour "entretiens cette semaine"

- **Decision**: `entretiensCetteSemaine` filtre `Entretien.dateHeure` entre
  le lundi 00:00 et le dimanche 23:59:59 de la semaine en cours.
- **Rationale**: Résolu comme Assumption dans le spec — cohérent avec un
  usage personnel où "cette semaine" s'entend classiquement du
  lundi au dimanche, pas une fenêtre glissante de 7 jours qui se
  chevaucherait de façon confuse d'un jour à l'autre.
- **Alternatives considered**: Fenêtre glissante des 7 prochains jours
  (rejeté — moins intuitif, et changerait de contenu à chaque jour sans
  rapport clair avec "cette semaine").
