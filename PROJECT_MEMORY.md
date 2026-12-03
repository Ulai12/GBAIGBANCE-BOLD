# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

P2 : Polish a11y (cibles ≥44px + focus-visible) sur AISettingsScreen.

## Objectif

Améliorer l'expérience tactile et clavier sur l'écran des réglages de l'assistant IA : zones de toucher suffisantes (≥44px) et focus visible sur tous les contrôles interactifs (boutons, toggles, segments, champs).

## Progression

- Lecture PROJECT_MEMORY + BACKEND_MEMORY + FRONTEND_MEMORY.
- NotificationSettingsScreen a11y considéré terminé.
- Identification de AISettingsScreen comme prochain écran (hardcodes présents, contrôles sans min-h/focus complet).
- Ajout constante AI_SETTINGS_FOCUS_RING.
- Application min-h-[44px] + focus-visible + rôles ARIA améliorés sur Segmented, Toggle, bouton retour, statut, œil clé, enregistrer/supprimer.

## Fichiers concernés

- src/screens/AISettingsScreen.tsx
- PROJECT_MEMORY.md

## Dernière action

2026-12-03 — Début polish a11y AISettingsScreen (constante focus, min-h sur principaux contrôles).

## Prochaine étape

Finaliser les boutons restants (FAQ, reset, etc.) si nécessaire. Vérifier taille post-commit. Puis tester focus clavier / cibles sur Preview. Ensuite harmoniser empty states ou localiser les hardcodes de cet écran.

## Vérifications

- Modifications locales appliquées. À confirmer après push (taille ~24ko attendue, présence AI_SETTINGS_FOCUS_RING et min-h-[44px]).

## Backlog

- Harmonisation états loading/empty restants (autres écrans).
- Tests runtime switch langue sur Preview.
- Localisation progressive AISettingsScreen (hardcodes FR).
- [Propriétaire] PAYMENT_WEBHOOK_SECRET + tests like/follow non-démo.
- Vérification visuelle FavoritesScreen / NotificationsScreen / NotificationSettings a11y.

## Historique

- 2026-12-03 : Début polish a11y AISettingsScreen.
- 2026-12-02 : Polish a11y NotificationSettingsScreen (min-h44 + focus-visible). Commit d06b97b6.
- 2026-12-01 : Polish a11y NotificationsScreen (min-h44 + focus-visible + keyboard) + restauration P0. Commit a68a8b53.
- 2026-11-30 : Polish a11y FavoritesScreen (min-h44 + focus-visible) + restauration P0 placeholder. Commit edaec34f.
- 2026-11-30 : Restauration NotificationsScreen (73812d68).
- 2026-11-29 : Début a11y ProfileScreen (min-h44 + focus-visible). Classes confirmées présentes.
- 2026-11-28 : Restauration P0 OrganizerDashboard + finalisation i18n create/collab (872f7e43).
- 2026-11-26 : Localisation formulaire + collab.
- 2026-11-25 : TicketScannerModal final.
- 2026-11-24 : Metrics, Refunds, EventManagementModal.
- 2026-11-23 : OrganizerDashboard principal + Explore + Notifications + perf CSS.
