# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

P2 : Harmonisation états loading/empty + accessibilité (cibles ≥44px + focus-visible) sur ProfileScreen.

## Objectif

Améliorer l'expérience tactile et clavier sur l'écran Profil sans casser l'existant. Boutons et onglets avec zones de toucher suffisantes et focus visible.

## Progression

- Lecture PROJECT_MEMORY + BACKEND_MEMORY.
- Analyse ProfileScreen.tsx (localisé, dark mode déjà présent).
- Modifications locales : min-h-[44px], focus-visible:ring sur settings, banner créateur, onglets, boutons empty/invitations/login.
- Incident de troncature temporaire via connecteur (placeholder) — restauration immédiate requise depuis commit précédent sain (52116ba).

## Fichiers concernés

- src/screens/ProfileScreen.tsx
- PROJECT_MEMORY.md

## Dernière action

2026-11-29 — Début polish a11y ProfileScreen. Changements préparés localement. Incident placeholder détecté et à restaurer.

## Prochaine étape

Restaurer le fichier complet + appliquer les classes a11y, vérifier taille distante (>25ko), puis tester sur Preview.

## Vérifications

- Locale : fichier ~29ko, pas de PLACEHOLDER dans la version locale.
- À faire : relecture distante post-restauration.

## Backlog

- Harmonisation états loading/empty restants (Favorites, autres).
- Tests runtime switch langue sur Preview.
- Autres écrans non localisés si découverts.
- [Propriétaire] PAYMENT_WEBHOOK_SECRET + tests like/follow non-démo.

## Historique

- 2026-11-29 : Début a11y ProfileScreen (min-h44 + focus-visible). Incident troncature noté.
- 2026-11-28 : Restauration P0 OrganizerDashboard + finalisation i18n create/collab (872f7e43).
- 2026-11-26 : Localisation formulaire + collab.
- 2026-11-25 : TicketScannerModal final.
- 2026-11-24 : Metrics, Refunds, EventManagementModal.
- 2026-11-23 : OrganizerDashboard principal + Explore + Notifications + perf CSS.
