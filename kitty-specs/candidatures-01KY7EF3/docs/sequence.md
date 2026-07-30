# Séquences — mission candidatures-01KY7EF3

## Flux internes propres à cette mission

![Séquences — candidatures-01KY7EF3](assets/sequence.svg)

Diagramme généré via le skill `/illustre`. Source régénérable : `kitty-specs/candidatures-01KY7EF3/docs/assets/sequence.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
sequenceDiagram
    actor Chercheur
    participant Page as Next.js Server Component
    participant API as Route API Next.js
    participant Prisma as Prisma Client
    participant DB as SQLite

    Chercheur->>Page: Ouvre /candidatures/nouvelle, saisit entreprise + poste
    Page->>API: POST /api/candidatures
    API->>Prisma: create(Candidature, statutActif = CANDIDATURE_ENVOYEE)
    Prisma->>DB: INSERT
    DB-->>Prisma: OK
    Prisma-->>API: Candidature créée
    API-->>Page: 201 Created
    Page-->>Chercheur: Redirection vers /candidatures, candidature visible

    Note over Chercheur,DB: Changement de statut ultérieur
    Chercheur->>Page: Choisit un nouveau statut sur /candidatures/:id
    Page->>API: PATCH /api/candidatures/:id/statut
    API->>Prisma: $transaction([update statutActif, create StatutHistorique])
    Prisma->>DB: UPDATE + INSERT (atomique)
    DB-->>Prisma: OK
    Prisma-->>API: Historique + statut à jour
    API-->>Page: 200 OK
    Page-->>Chercheur: Nouveau statut affiché, historique conservé
```

## Flux transverses auxquels cette mission participe (référence, pas dupliqué)
Voir `docs/05-sequence-diagrams.md`, flux "Ajouter rapidement une candidature puis faire évoluer son statut" — ce diagramme local en est l'implémentation réelle (participants alignés sur le code produit, pas sur le placeholder IHM/API/DB générique).

## Nécessaire pour cette mission ? Oui — flux critique n°1 du PRD, traverse Server Component / route API / Prisma / SQLite.
## Complet ? Oui — correspond au code réellement mergé (`src/app/api/candidatures/route.ts`, `src/app/api/candidatures/[id]/statut/route.ts`, `src/lib/candidature-service.ts`).
## Validé par : atrona8@gmail.com le 2026-07-27
