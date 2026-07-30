# Diagrammes de séquence (message) — flux transverses clés

> Statut de complétude : voir `06-docs-status.md`. Un diagramme par flux critique
> qui traverse plusieurs composants (les flux internes à un seul composant vivent
> dans le détail local de la mission concernée).
>
> Les deux flux ci-dessous sont les flux critiques identifiés explicitement
> dans le PRD (section 6). Les participants reprennent le placeholder
> d'architecture de `04-architecture-diagram.md` (IHM / API / DB) — à ajuster
> dès qu'une stack réelle sera choisie.

## Flux : Ajouter rapidement une candidature puis faire évoluer son statut

![Flux : ajouter rapidement une candidature puis faire évoluer son statut](assets/sequence-flow1-candidature.svg)

Diagramme généré via le skill `/illustre`. Source régénérable :
`docs/assets/sequence-flow1-candidature.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
sequenceDiagram
    actor Chercheur
    participant IHM
    participant API
    participant DB

    Chercheur->>IHM: Saisit entreprise + poste (champs minimaux)
    IHM->>API: POST /candidatures (entreprise, poste)
    API->>DB: Créer candidature (statut initial = "Candidature envoyée")
    DB-->>API: Candidature créée
    API-->>IHM: 201 Created
    IHM-->>Chercheur: Candidature visible dans la liste (< 30s)

    Note over Chercheur,DB: Plus tard, complétion optionnelle (lien offre, salaire, notes)
    Chercheur->>IHM: Complète les champs optionnels
    IHM->>API: PATCH /candidatures/:id
    API->>DB: Mettre à jour candidature
    DB-->>API: OK
    API-->>IHM: 200 OK

    Note over Chercheur,DB: Évolution du statut au fil du temps
    Chercheur->>IHM: Change le statut (ex: Réponse reçue)
    IHM->>API: PATCH /candidatures/:id/statut
    API->>DB: Enregistrer nouveau statut + historiser l'ancien avec sa date
    DB-->>API: Historique mis à jour
    API-->>IHM: 200 OK
    IHM-->>Chercheur: Statut à jour, historique conservé
```

## Flux : Consulter "qu'est-ce que je dois faire aujourd'hui"

> Mise à jour (mission tableau-de-bord-01KYJ716, mergée) : remplace le
> placeholder IHM/API/DB générique par l'architecture réellement implémentée
> et vérifiée (Client Component → route API → service d'agrégation). Diagramme
> confirmé conforme au code produit — aucun écart détecté lors de la review.

![Flux : consulter «qu'est-ce que je dois faire aujourd'hui»](assets/sequence-flow2-tableau-de-bord.svg)

Diagramme généré via le skill `/illustre`. Source régénérable :
`docs/assets/sequence-flow2-tableau-de-bord.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
sequenceDiagram
    actor Chercheur
    participant Page as page.tsx (Client Component, page d'accueil)
    participant API as GET /api/tableau-de-bord?periode=N
    participant DashSvc as dashboard-service.ts
    participant RelanceLib as relance.ts (mission Relances)
    participant EntretienSvc as entretien-service.ts (mission Entretiens)
    participant DB as SQLite (Prisma)

    Chercheur->>Page: Ouvre la page d'accueil
    Page->>API: fetch GET (client-side)
    API->>DashSvc: obtenirTableauDeBord(periodeJours)
    DashSvc->>DB: Candidatures actives, taux de réponse (période)
    DB-->>DashSvc: Données agrégées
    DashSvc->>RelanceLib: estARelancer(candidature) pour chaque candidature
    RelanceLib-->>DashSvc: Candidatures à relancer
    DashSvc->>EntretienSvc: Entretiens du jour + de la semaine
    EntretienSvc->>DB: Requête Entretien
    DB-->>EntretienSvc: Entretiens
    EntretienSvc-->>DashSvc: Entretiens du jour / de la semaine
    DashSvc-->>API: TableauDeBord agrégé
    API-->>Page: 200 OK
    Page-->>Chercheur: Métriques + vue "Aujourd'hui" (relances + entretiens du jour)
```

## Index des flux couverts

| Flux | Domaines traversés | Mission(s) source |
|---|---|---|
| Ajouter et faire évoluer une candidature | IHM, API, DB | candidatures-01KY7EF3 (mergée — voir `kitty-specs/candidatures-01KY7EF3/docs/sequence.md` pour la version alignée sur le code réel) |
| Consulter "qu'est-ce que je dois faire aujourd'hui" | IHM, API, service d'agrégation, DB | tableau-de-bord-01KYJ716 (mergée — implémente ce flux en réutilisant relances-candidatures-01KYHV1Q et entretiens-01KYJ0QN, toutes deux mergées) |

## Flux local notable référencé (pas un flux transverse global)

La mission `entretiens-01KYJ0QN` (mergée) documente dans son propre
`kitty-specs/entretiens-01KYJ0QN/docs/sequence.md` un flux d'intégration
notable : l'ajout d'un entretien appelle directement le service
`changerStatut` déjà livré par `candidatures-01KY7EF3` pour mettre à jour le
statut de la candidature. Ce n'est pas un des 2 flux critiques du PRD, donc
il ne duplique pas un diagramme ici — seulement référencé pour traçabilité.

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — confirmé pour les 2 flux critiques identifiés dans le PRD.
- Complet au vu des flux transverses réellement implémentés à ce jour ? Oui — les 2 flux critiques du PRD sont maintenant mergés et vérifiés (candidatures-01KY7EF3 et tableau-de-bord-01KYJ716), chaque diagramme confirmé conforme au code produit.
- Validé par : atrona8@gmail.com le 2026-07-28
