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

```mermaid
sequenceDiagram
    actor Chercheur
    participant IHM
    participant API
    participant DB

    Chercheur->>IHM: Ouvre la vue "Aujourd'hui"
    IHM->>API: GET /aujourdhui
    API->>DB: Candidatures "Candidature envoyée" depuis > 10 jours sans changement
    DB-->>API: Liste des candidatures à relancer
    API->>DB: Entretiens planifiés dont la date = aujourd'hui
    DB-->>API: Liste des entretiens du jour
    API-->>IHM: { aRelancer: [...], entretiensDuJour: [...] }
    IHM-->>Chercheur: Badge "à relancer" + liste des entretiens du jour
```

## Index des flux couverts

| Flux | Domaines traversés | Mission(s) source |
|---|---|---|
| Ajouter et faire évoluer une candidature | IHM, API, DB | candidatures-01KY7EF3 (mergée — voir `kitty-specs/candidatures-01KY7EF3/docs/sequence.md` pour la version alignée sur le code réel) |
| Consulter "qu'est-ce que je dois faire aujourd'hui" | IHM, API, DB | (à définir — dépend des missions Relances [mergée], Entretiens [plan], Tableau de bord [à venir]) |

## Flux local notable référencé (pas un flux transverse global)

La mission `entretiens-01KYJ0QN` (plan) documente dans son propre
`kitty-specs/entretiens-01KYJ0QN/docs/sequence.md` un flux d'intégration
notable : l'ajout d'un entretien appelle directement le service
`changerStatut` déjà livré par `candidatures-01KY7EF3` pour mettre à jour le
statut de la candidature. Ce n'est pas un des 2 flux critiques du PRD, donc
il ne duplique pas un diagramme ici — seulement référencé pour traçabilité.

## Questions de nécessité/complétude posées lors de la dernière révision
- Nécessaire pour ce projet ? Oui — confirmé pour les 2 flux critiques identifiés dans le PRD.
- Complet au vu des flux transverses réellement implémentés à ce jour ? Partiel — le premier flux est mergé et vérifié (détail réel dans le doc local de candidatures-01KY7EF3) ; le second reste une intention PRD, sa mission de tableau de bord n'est pas encore mergée. Les missions relances-candidatures-01KYHV1Q (mergée) et entretiens-01KYJ0QN (plan) alimentent ce second flux mais n'introduisent pas de nouvel échange inter-composant transverse elles-mêmes (voir leurs docs locaux respectifs).
- Validé par : atrona8@gmail.com le 2026-07-27
