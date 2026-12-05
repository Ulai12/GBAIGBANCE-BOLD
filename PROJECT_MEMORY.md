# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

**PROGRAMME FONCTIONNEL** (demandé 2026-12-05) — une mission principale par session.

### Périmètre A → E + suite

| ID | Sujet | État | Prochaine action |
|----|--------|------|------------------|
| **A** | États vides / loading + CTA | En cours | Brancher `actionLabel`/`onAction` sur Favorites, Tickets, Subscriptions |
| **B** | `followers_count` live | Déjà affiché (cards, detail, Favorites) | Vérifier update après toggle RPC |
| **C** | Wizard création | Validations OK | Feedback succès + polish étapes |
| **D** | Paiement billets | Code présent | [Propriétaire] secret + test staging |
| **E** | Préférences AI → appels | Branché (stream + generate + location) | i18n AISettings **avancée** (domaine aiSettings) |
| **F+** | Suite | — | claim tickets, présence, empty autres écrans |

## Objectif session

1. Enrichir EmptyState pour guider l'utilisateur (CTA).
2. Poursuivre i18n AISettings si restes.
3. Enchaîner les empty states écran par écran.

## Progression

- Audit A–E (2026-12-05).
- **E** client : préférences déjà envoyées ; i18n AISettings en cours (commits 882943a…).
- **A** : `EmptyState` + `actionLabel` / `onAction` / min-h 44px (commit 9abd35af).

## Fichiers concernés

- `src/components/EmptyState.tsx`
- `src/screens/AISettingsScreen.tsx` + locales aiSettings
- `PROJECT_MEMORY.md`

## Dernière action

2026-12-05 — EmptyState CTA (9abd35af) + programme fonctionnel documenté. i18n AISettings déjà avancée en parallèle.

## Prochaine étape

Brancher un CTA sur Favorites (empty events → explorer) **sans toucher Explorer par catégories**.

## Vérifications

- EmptyState 2419 o, commit 9abd35af, API rétrocompatible.

## Backlog fonctionnel (ordre)

1. A — CTA empty Favorites / Tickets / Subscriptions
2. E — finaliser i18n AISettings + test switch langue
3. C — polish wizard succès
4. B — audit followers après toggle
5. D — doc test paiement (propriétaire)

## Historique

- 2026-12-05 : Programme fonctionnel A→E. EmptyState CTA. i18n AISettings.
- 2026-12-04 : a11y AISettings final. Commit b4f647f9.
