# Séquences — mission entretiens-01KYJ0QN

## Flux internes propres à cette mission

![Séquences — entretiens-01KYJ0QN](assets/sequence.svg)

Diagramme généré via le skill `/illustre`. Source régénérable : `kitty-specs/entretiens-01KYJ0QN/docs/assets/sequence.excalidraw`.

#### Repli Mermaid (si le rendu de l'image ci-dessus est indisponible)

```mermaid
sequenceDiagram
    actor Chercheur
    participant Page as candidatures/[id]/page.tsx (Client Component)
    participant API as POST /api/entretiens
    participant EntretienSvc as entretien-service.ts
    participant CandidatureSvc as candidature-service.ts (existant)
    participant DB as SQLite (Prisma)

    Chercheur->>Page: Ajoute un entretien (candidature, date/heure, mode, lien/adresse)
    Page->>API: fetch POST (client-side)
    API->>EntretienSvc: creerEntretien(...)
    EntretienSvc->>EntretienSvc: Valide mode/lien/adresse (FR-002)
    EntretienSvc->>DB: INSERT Entretien
    EntretienSvc->>CandidatureSvc: changerStatut(candidatureId, "ENTRETIEN_PLANIFIE")
    CandidatureSvc->>DB: UPDATE statutActif + INSERT StatutHistorique (transaction existante)
    DB-->>CandidatureSvc: OK
    CandidatureSvc-->>EntretienSvc: Statut mis à jour
    EntretienSvc-->>API: Entretien créé
    API-->>Page: 201 Created
    Page-->>Chercheur: Entretien visible + statut "Entretien planifié" (re-fetch client)
```

**Note de fidélité (post-implémentation)** : contrairement à l'hypothèse initiale
du plan (page pouvant être un Server Component), `candidatures/[id]/page.tsx`
est confirmé être un Client Component (`"use client"`, déjà le cas depuis
`relances-candidatures-01KYHV1Q`) — le diagramme ci-dessus reflète le vrai
chemin (fetch client → route API → service), pas un appel direct page→service.

## Flux transverses auxquels cette mission participe (référence, pas dupliqué)
Voir `docs/05-sequence-diagrams.md`, flux "Consulter qu'est-ce que je dois
faire aujourd'hui" — cette mission fournit la source de données "entretiens
du jour" que ce flux global consommera (mission Tableau de bord), mais
n'implémente pas elle-même cette vue agrégée.

## Nécessaire pour cette mission ? Oui — le réemploi de `changerStatut` d'une autre mission est un point d'intégration important à documenter (évite qu'un futur agent réimplémente le changement de statut en double).
## Complet ? Oui — mergée et vérifiée ; diagramme corrigé pour refléter le vrai chemin (Client Component → route API → service) plutôt que l'hypothèse initiale du plan.
## Validé par : atrona8@gmail.com le 2026-07-27
