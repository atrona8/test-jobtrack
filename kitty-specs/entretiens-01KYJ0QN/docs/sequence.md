# Séquences — mission entretiens-01KYJ0QN

## Flux internes propres à cette mission

```mermaid
sequenceDiagram
    actor Chercheur
    participant Page as Next.js (page/API)
    participant EntretienSvc as entretien-service.ts
    participant CandidatureSvc as candidature-service.ts (existant)
    participant DB as SQLite (Prisma)

    Chercheur->>Page: Ajoute un entretien (candidature, date/heure, mode, lien/adresse)
    Page->>EntretienSvc: creerEntretien(...)
    EntretienSvc->>EntretienSvc: Valide mode/lien/adresse (FR-002)
    EntretienSvc->>DB: INSERT Entretien
    EntretienSvc->>CandidatureSvc: changerStatut(candidatureId, "ENTRETIEN_PLANIFIE")
    CandidatureSvc->>DB: UPDATE statutActif + INSERT StatutHistorique (transaction existante)
    DB-->>CandidatureSvc: OK
    CandidatureSvc-->>EntretienSvc: Statut mis à jour
    EntretienSvc-->>Page: Entretien créé
    Page-->>Chercheur: Entretien visible + statut "Entretien planifié"
```

## Flux transverses auxquels cette mission participe (référence, pas dupliqué)
Voir `docs/05-sequence-diagrams.md`, flux "Consulter qu'est-ce que je dois
faire aujourd'hui" — cette mission fournit la source de données "entretiens
du jour" que ce flux global consommera (mission Tableau de bord), mais
n'implémente pas elle-même cette vue agrégée.

## Nécessaire pour cette mission ? Oui — le réemploi de `changerStatut` d'une autre mission est un point d'intégration important à documenter (évite qu'un futur agent réimplémente le changement de statut en double).
## Complet ? Partiel — reflète le plan, pas encore le code implémenté ; à confirmer après `/spec-kitty.review`.
## Validé par : atrona8@gmail.com le 2026-07-27
