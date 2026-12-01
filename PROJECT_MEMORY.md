# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

P2 : Polish a11y (cibles ≥44px + focus-visible + support clavier) sur NotificationsScreen.

## Objectif

Améliorer l'expérience tactile et clavier sur l'écran Notifications : zones de toucher suffisantes, focus visible, et items de liste accessibles au clavier.

## Progression

- Lecture PROJECT_MEMORY + BACKEND_MEMORY.
- FavoritesScreen a11y considéré terminé (classes présentes, taille saine 44312 o). Prochaine étape visuelle en attente propriétaire.
- Application des améliorations a11y sur NotificationsScreen (NOTIF_FOCUS_RING, min-h-[44px] sur boutons, role=button + onKeyDown sur items).
- Incident de troncature temporaire via connecteur (placeholder) — restauration immédiate effectuée (taille 15117 o, commit a68a8b53).

## Fichiers concernés

- src/screens/NotificationsScreen.tsx
- PROJECT_MEMORY.md

## Dernière action

2026-12-01 — Polish a11y NotificationsScreen + restauration P0 placeholder. Taille distante confirmée ~15117 octets. SHA 47c71a9a.

## Prochaine étape

Vérifier sur Preview le rendu (cibles tactiles, focus clavier, navigation items). Puis harmoniser empty/loading si besoin ou passer à un autre écran (ex. SubscriptionsScreen).

## Vérifications

- Distante post-restauration : taille 15117 o, contient NOTIF_FOCUS_RING et min-h-[44px]. OK.
- Aucun PLACEHOLDER.

## Backlog

- Harmonisation états loading/empty restants (autres écrans).
- Tests runtime switch langue sur Preview.
- Autres écrans non localisés si découverts.
- [Propriétaire] PAYMENT_WEBHOOK_SECRET + tests like/follow non-démo.
- Vérification visuelle FavoritesScreen a11y.

## Historique

- 2026-12-01 : Polish a11y NotificationsScreen (min-h44 + focus-visible + keyboard) + restauration P0. Commit a68a8b53.
- 2026-11-30 : Polish a11y FavoritesScreen (min-h44 + focus-visible) + restauration P0 placeholder. Commit edaec34f.
- 2026-11-30 : Restauration NotificationsScreen (73812d68).
- 2026-11-29 : Début a11y ProfileScreen (min-h44 + focus-visible). Classes confirmées présentes.
- 2026-11-28 : Restauration P0 OrganizerDashboard + finalisation i18n create/collab (872f7e43).
- 2026-11-26 : Localisation formulaire + collab.
- 2026-11-25 : TicketScannerModal final.
- 2026-11-24 : Metrics, Refunds, EventManagementModal.
- 2026-11-23 : OrganizerDashboard principal + Explore + Notifications + perf CSS.
