# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

P2 : Polish a11y (cibles ≥44px + focus-visible) sur FavoritesScreen.

## Objectif

Améliorer l'expérience tactile et clavier sur l'écran Favoris sans casser l'existant. Boutons de filtre et connexion avec zones de toucher suffisantes et focus visible.

## Progression

- Lecture PROJECT_MEMORY + BACKEND_MEMORY.
- ProfileScreen a11y considéré terminé (classes présentes, taille saine ~32ko).
- Préparation et application des classes sur FavoritesScreen (FAV_FOCUS_RING + min-h-[44px] sur filtres et login).
- Incident de troncature temporaire via connecteur (placeholder) — restauration immédiate effectuée via API gh (taille 44312 o, commit edaec34f).

## Fichiers concernés

- src/screens/FavoritesScreen.tsx
- PROJECT_MEMORY.md

## Dernière action

2026-11-30 — Restauration + polish a11y FavoritesScreen. Taille distante confirmée 44312 octets. SHA 07e0ca6f.

## Prochaine étape

Vérifier sur Preview le rendu des boutons (taille tactile, focus clavier) et clôturer si OK. Puis harmoniser empty/loading si besoin.

## Vérifications

- Distante post-restauration : taille 44312 o, contient FAV_FOCUS_RING. OK.
- Aucun PLACEHOLDER.

## Backlog

- Harmonisation états loading/empty restants (autres écrans).
- Tests runtime switch langue sur Preview.
- Autres écrans non localisés si découverts.
- [Propriétaire] PAYMENT_WEBHOOK_SECRET + tests like/follow non-démo.

## Historique

- 2026-11-30 : Polish a11y FavoritesScreen (min-h44 + focus-visible) + restauration P0 placeholder. Commit edaec34f.
- 2026-11-30 : Restauration NotificationsScreen (73812d68).
- 2026-11-29 : Début a11y ProfileScreen (min-h44 + focus-visible). Classes confirmées présentes.
- 2026-11-28 : Restauration P0 OrganizerDashboard + finalisation i18n create/collab (872f7e43).
- 2026-11-26 : Localisation formulaire + collab.
- 2026-11-25 : TicketScannerModal final.
- 2026-11-24 : Metrics, Refunds, EventManagementModal.
- 2026-11-23 : OrganizerDashboard principal + Explore + Notifications + perf CSS.
