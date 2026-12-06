# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

**PROGRAMME FONCTIONNEL** (demandé 2026-12-05) — une mission principale par session.

### Périmètre A → E + suite

| ID | Sujet | État | Prochaine action |
|----|--------|------|------------------|
| **A** | États vides / loading + CTA | En cours | CTA Favorites events **fait** (75429c4). Enchaîner Tickets / Subscriptions |
| **B** | `followers_count` live | Déjà affiché (cards, detail, Favorites) | Vérifier update après toggle RPC |
| **C** | Wizard création | Validations OK | Feedback succès + polish étapes |
| **D** | Paiement billets | Code présent | [Propriétaire] secret + test staging |
| **E** | Préférences AI → appels | Branché (stream + generate + location) | i18n AISettings **avancée** (domaine aiSettings) |
| **F+** | Suite | — | claim tickets, présence, empty autres écrans |

## Objectif session

1. Brancher CTA empty Favorites events → /explore.
2. Préparer la suite empty states.

## Progression

- Audit A–E (2026-12-05).
- **E** client : préférences déjà envoyées ; i18n AISettings en cours (commits 882943a…).
- **A** : `EmptyState` + `actionLabel` / `onAction` / min-h 44px (commit 9abd35af).
- **A** Favorites : CTA « Découvrir des événements » sur empty principal (hors recherche) → navigate('/explore') (commit 75429c4).

## Fichiers concernés

- `src/screens/FavoritesScreen.tsx`
- `src/components/EmptyState.tsx`
- `PROJECT_MEMORY.md`

## Dernière action

2026-12-06 — CTA empty events Favorites → /explore (commit 75429c4). Incident placeholder temporaire restauré via git local. Explorer par catégories non touché.

## Prochaine étape

Brancher un CTA similaire sur TicketsScreen (empty tickets → explorer ou home) **sans toucher Explorer par catégories**.

## Vérifications

- FavoritesScreen distant : import useNavigate + onAction navigate('/explore') présents, taille ~44.5 ko (pas de troncature). Commit 75429c4 OK.

## Backlog fonctionnel (ordre)

1. A — CTA empty Tickets / Subscriptions
2. E — finaliser i18n AISettings + test switch langue
3. C — polish wizard succès
4. B — audit followers après toggle
5. D — doc test paiement (propriétaire)

## Historique

- 2026-12-06 : CTA empty Favorites events → /explore (75429c4).
- 2026-12-05 : Programme fonctionnel A→E. EmptyState CTA. i18n AISettings.
- 2026-12-04 : a11y AISettings final. Commit b4f647f9.
