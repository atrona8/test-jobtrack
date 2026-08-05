# Quickstart — Vérification manuelle

> Ces 7 scénarios sont la checklist de vérification manuelle référencée par
> le Charter Check de `plan.md` pour tout ce qui n'est pas automatisable en
> test unitaire (haute disponibilité réelle, comportement multi-processus).
> Prérequis : `docker compose up --build` depuis la racine du projet, avec au
> moins 2 instances applicatives définies dans `docker-compose.yml`.

## Scénario 1 — Inscription et connexion (US1)

1. `docker compose up --build`, attendre que tous les services soient
   `healthy`.
2. Ouvrir la page d'inscription via le port exposé de la passerelle (pas
   celui d'une instance).
3. Créer un compte avec un identifiant et un mot de passe.
4. **Attendu** : redirection vers une liste de candidatures vide, cookie de
   session posé.
5. Se déconnecter, puis se reconnecter avec les mêmes identifiants.
6. **Attendu** : accès restauré aux mêmes données (vides à ce stade).
7. Tenter une connexion avec un mauvais mot de passe.
8. **Attendu** : refus, message générique ne précisant pas identifiant vs
   mot de passe (Acceptance Scenario 3, User Story 1).

## Scénario 2 — Isolation des données entre deux comptes (US2, SC-001)

1. Créer deux comptes distincts (A et B) via le Scénario 1.
2. Sous le compte A, ajouter 2 candidatures avec des noms d'entreprise
   distincts.
3. Sous le compte B, ajouter 1 candidature avec un nom d'entreprise
   différent.
4. **Attendu** : la liste du compte A n'affiche que ses 2 candidatures ; la
   liste du compte B n'affiche que sa 1 candidature ; le tableau de bord de
   chaque compte ne reflète que ses propres compteurs.
5. Sous le compte A, noter l'identifiant d'une candidature de B (si visible
   par un moyen quelconque, ex. F12/outils dev) et tenter d'y accéder
   directement par URL.
6. **Attendu** : accès refusé, aucune donnée du compte B n'apparaît.

## Scénario 3 — Routage via la passerelle vers plusieurs instances (US3)

1. Se connecter (compte du Scénario 1).
2. Envoyer une dizaine de requêtes successives (rafraîchir la liste de
   candidatures plusieurs fois, ou script `curl` en boucle vers le port de
   la passerelle).
3. **Attendu** : toutes les requêtes aboutissent normalement ; consulter les
   logs des conteneurs d'instance (`docker compose logs app-1 app-2 …`) pour
   confirmer que plusieurs instances différentes ont effectivement traité des
   requêtes (pas systématiquement la même).
4. Envoyer une requête vers une route protégée sans cookie de session (ex.
   `curl` sans cookie).
5. **Attendu** : réponse `401` immédiate, aucune entrée correspondante dans
   les logs d'une instance applicative (la passerelle a bloqué avant de
   router).

## Scénario 4 — Haute disponibilité : perte d'une instance (US4, SC-002, NFR-002)

1. Avec au moins 2 instances saines et une session active, envoyer une
   requête toutes les secondes en arrière-plan (petit script) vers une route
   protégée via la passerelle.
2. Identifier l'instance qui traite actuellement le trafic (logs), puis
   l'arrêter : `docker compose stop app-2` (par exemple).
3. **Attendu** : aucune requête en échec après la bascule ; chronométrer le
   délai entre l'arrêt et la dernière requête éventuellement échouée — doit
   rester sous 10 secondes (NFR-002).
4. Relancer l'instance : `docker compose start app-2`.
5. **Attendu** : après le prochain cycle de contrôle de santé, les logs de
   `app-2` recommencent à recevoir des requêtes (FR-012).
6. Arrêter **toutes** les instances applicatives.
7. **Attendu** : la passerelle répond `503` explicitement (pas de blocage
   silencieux ni de timeout indéfini) — cf. Edge Cases de spec.md.

## Scénario 5 — Débit total mesurable à N instances (US3, SC-003)

1. Avec 1 seule instance active (`docker compose stop app-2 app-3`, ne garder
   que `app-1`), lancer un petit test de charge (ex. `autocannon` ou une
   boucle `curl` chronométrée) sur une route protégée, noter le débit
   (requêtes/s).
2. Relancer les instances arrêtées, refaire le même test de charge avec N
   instances actives.
3. **Attendu** : débit mesurablement supérieur avec N instances qu'avec 1
   seule, à script de charge identique.

## Scénario 6 — Limitation de débit (US5, SC-005)

1. Se connecter, puis envoyer rapidement un grand nombre de requêtes
   (au-delà de 120/minute) vers une route protégée via la passerelle.
2. **Attendu** : au-delà du seuil, réponse `429` explicite en moins d'1
   seconde, et les logs des instances applicatives ne montrent aucune trace
   des requêtes excédentaires (bloquées avant router, pas juste rejetées
   après coup).
3. Attendre la fin de la fenêtre (1 minute), renvoyer une requête.
4. **Attendu** : la requête aboutit à nouveau normalement.

## Scénario 7 — Migration des données existantes (SC-004)

> À exécuter une seule fois, sur une copie de la base SQLite existante
> avant cette mission (pas sur l'environnement docker-compose vierge des
> scénarios précédents).

1. Prendre une copie de `data/jobtrack.db` (SQLite) contenant des
   candidatures réelles d'avant cette mission.
2. Exécuter le script de migration vers Postgres (voir tasks.md une fois
   généré pour la commande exacte).
3. Se connecter avec le compte de migration créé automatiquement (voir
   Assumptions de spec.md pour son origine).
4. **Attendu** : toutes les candidatures, entretiens et historiques de
   statuts présents dans la base SQLite d'origine sont retrouvés à
   l'identique sous ce compte, aucune perte ni doublon.
