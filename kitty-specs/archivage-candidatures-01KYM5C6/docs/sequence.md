# Séquences — mission archivage-candidatures-01KYM5C6

## Flux internes propres à cette mission

![Séquences — archivage-candidatures-01KYM5C6](assets/sequence.svg)

Diagramme généré via le skill `/illustre`. Source régénérable : `kitty-specs/archivage-candidatures-01KYM5C6/docs/assets/sequence.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
sequenceDiagram
    actor Chercheur
    participant Page as page.tsx (liste ou détail)
    participant API as POST /api/candidatures/:id/archive
    participant Svc as candidature-service.ts
    participant DB as SQLite (Prisma)

    Chercheur->>Page: Clique "Archiver" (ou "Désarchiver")
    Page->>API: POST { archivee: true|false }
    API->>Svc: archiverCandidature(id) / desarchiverCandidature(id)
    Svc->>DB: UPDATE Candidature SET archivee = ...
    DB-->>Svc: Candidature mise à jour
    Svc-->>API: Candidature (avec historique)
    API-->>Page: 200 OK
    Page-->>Chercheur: Candidature disparaît/réapparaît sans rechargement complet
```

## Flux transverses auxquels cette mission participe (référence, pas dupliqué)

Cette mission modifie `dashboard-service.ts` (mission tableau-de-bord-01KYJ716,
déjà mergée) pour exclure les candidatures archivées de
`compterCandidaturesActives` — un point d'intégration ponctuel avec le flux
"Consulter qu'est-ce que je dois faire aujourd'hui" documenté dans
`docs/05-sequence-diagrams.md`, sans le remplacer ni le dupliquer ici (seule
la requête Prisma sous-jacente change, pas le flux Client Component → API →
service).

## Nécessaire pour cette mission ? Oui — touche un module d'une autre mission déjà mergée (`dashboard-service.ts`), point d'intégration à tracer.
## Complet ? Oui — le code implémenté confirme exactement le flux planifié, vérifié bout en bout avec des données réelles (archivage/désarchivage, filtre, exclusion du tableau de bord). Aucun écart entre plan et implémentation.
## Validé par : atrona8@gmail.com le 2026-07-28
