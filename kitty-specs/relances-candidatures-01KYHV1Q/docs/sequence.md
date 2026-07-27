# Séquences — mission relances-candidatures-01KYHV1Q

## Flux internes propres à cette mission

Pas de diagramme de séquence dédié — voir justification ci-dessous.

## Flux transverses auxquels cette mission participe (référence, pas dupliqué)
Le calcul "à relancer" enrichit visuellement le flux déjà documenté dans
`docs/05-sequence-diagrams.md` ("Ajouter rapidement une candidature puis faire
évoluer son statut") sans ajouter de nouvel échange réseau ou inter-composant :
c'est un calcul en mémoire au moment du rendu de la page, à l'intérieur du
Server Component qui affiche déjà la candidature.

## Nécessaire pour cette mission ? Non — mission sans interaction inter-composants nouvelle (calcul pur interne à un seul Server Component, pas d'appel réseau dédié), cf. exemple donné par le gabarit lui-même pour ce cas.
## Complet ? Non applicable (document jugé non nécessaire pour cette mission).
## Validé par : atrona8@gmail.com le 2026-07-27
