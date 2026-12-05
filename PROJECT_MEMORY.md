# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

P2 : Localisation des hardcodes FR de AISettingsScreen (domaine aiSettings) — EN COURS / PROGRESSION MAJEURE.

## Objectif

Rendre l'écran des réglages de l'assistant IA pleinement multilingue (FR/EN) en remplaçant tous les textes en dur par des appels à t('aiSettings', ...).

## Progression

- Création de src/locales/fr/aiSettings.json et src/locales/en/aiSettings.json avec ~50 clés.
- Enregistrement du domaine aiSettings dans src/locales/index.ts.
- Mise à jour de AISettingsScreen.tsx : extraction de t depuis useApp, remplacement de tous les toasts, labels, aria-labels, placeholders, titres et descriptions.
- Incident de placeholder temporaire sur le TSX résolu immédiatement via gh api (restauration + push propre).

## Fichiers concernés

- src/screens/AISettingsScreen.tsx
- src/locales/fr/aiSettings.json
- src/locales/en/aiSettings.json
- src/locales/index.ts
- PROJECT_MEMORY.md

## Dernière action

2026-12-05 — Localisation principale de AISettingsScreen (commits 882943a, e13faa6, 1f03c34, 569ef9c).

## Prochaine étape

Vérifier visuellement le switch FR/EN sur Preview. Harmoniser d'éventuels empty/loading restants sur d'autres écrans si besoin. Continuer a11y polish si des cibles <44px apparaissent.

## Vérifications

- Fichiers JSON valides, index mis à jour, TSX relecture distante taille 22138 o (pas de troncature). Commits sur FRONTEND-iA.

## Backlog

- Tests runtime switch langue sur Preview pour AISettings.
- Harmonisation états loading/empty restants.
- [Propriétaire] PAYMENT_WEBHOOK_SECRET + tests like/follow non-démo.
- Vérification visuelle a11y sur écrans récents.

## Historique

- 2026-12-05 : Localisation AISettingsScreen (domaine aiSettings).
- 2026-12-04 : Finalisation polish a11y AISettingsScreen. Commit b4f647f9.
- 2026-12-03 : Début polish a11y AISettingsScreen.
- 2026-12-02 : Polish a11y NotificationSettingsScreen.
- 2026-12-01 : Polish a11y NotificationsScreen.
- 2026-11-30 : Polish a11y FavoritesScreen.
