# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

**PROGRAMME FONCTIONNEL** (demandé 2026-12-05) — une mission principale par session.

### Périmètre A → E + suite

| ID | Sujet | État | Prochaine action |
|----|--------|------|------------------|
| **A** | États vides / loading + CTA | **Avancé** | Favorites + Tickets + Subscriptions CTA faits. Autres empty si besoin |
| **B** | `followers_count` live | Déjà affiché (cards, detail, Favorites) | Vérifier update après toggle RPC |
| **C** | Wizard création | Validations OK | Feedback succès + polish étapes |
| **D** | Paiement billets | Code présent | [Propriétaire] secret + test staging |
| **E** | Préférences AI → appels | Branché (stream + generate + location) | i18n AISettings **avancée** (domaine aiSettings) |
| **F+** | Suite | — | claim tickets, présence |

## Objectif session

1. CTA empty Subscriptions (artistes / organisateurs / particuliers) → /explore.
2. Mettre à jour la mémoire.

## Progression

- **A** Favorites empty events → /explore (75429c4).
- **A** Tickets empty my_tickets → /explore (925fbcde).
- **A** Subscriptions : EmptyState partagé + CTA discoverArtists / discoverOrganizers / discoverPeople → /explore (commit aef26ba4). Abonnés sans CTA (logique différente).

## Fichiers concernés

- `src/screens/SubscriptionsScreen.tsx`
- `src/locales/fr/settings.json`
- `src/locales/en/settings.json`
- `PROJECT_MEMORY.md`

## Dernière action

2026-12-07 — CTA empty Subscriptions (artistes, organisateurs, particuliers) → /explore. EmptyState local remplacé par le composant partagé. Explorer par catégories non touché.

## Prochaine étape

Passer à **E** (finaliser i18n AISettings + test switch langue) ou **C** (polish wizard succès), selon priorité.

## Vérifications

- SubscriptionsScreen distant : taille ~22.4 ko, useNavigate + 3 CTA present, pas de fonction EmptyState locale. Commit aef26ba4 OK.
- Clés discoverArtists / discoverOrganizers / discoverPeople FR/EN présentes.

## Backlog fonctionnel (ordre)

1. E — finaliser i18n AISettings + test switch langue
2. C — polish wizard succès
3. B — audit followers après toggle
4. D — doc test paiement (propriétaire)

## Historique

- 2026-12-07 : CTA empty Subscriptions → /explore (aef26ba4).
- 2026-12-07 : CTA empty Tickets my_tickets → /explore (925fbcde).
- 2026-12-06 : CTA empty Favorites events → /explore (75429c4).
- 2026-12-05 : Programme fonctionnel A→E. EmptyState CTA. i18n AISettings.
