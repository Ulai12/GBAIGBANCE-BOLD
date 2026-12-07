# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

**PROGRAMME FONCTIONNEL** (demandé 2026-12-05) — une mission principale par session.

### Périmètre A → E + suite

| ID | Sujet | État | Prochaine action |
|----|--------|------|------------------|
| **A** | États vides / loading + CTA | **Fait** | Favorites + Tickets + Subscriptions → /explore |
| **B** | `followers_count` live | **Fait** | Cards + Detail : delta baseline (plus de double-count) |
| **C** | Wizard création | **Avancé** | Confirmation FR+EN OK |
| **D** | Paiement billets | Code présent | [Propriétaire] secret + test staging |
| **E** | Préférences AI | **Fait** i18n | — |
| **F+** | Claim tickets | **Déjà branché** | Modal + `#claim=` + RPC claim/regenerate |

## Objectif session (2026-12-07 B+F)

1. **B** — Corriger le double-comptage `followers_count` sur ArtistDetail + OrganizerDetail.
2. **F+** — Auditer le flux claim (déjà présent).

## Progression

- **B** : `displayFollowers = count + (following ? 1 : 0)` → **delta** via `useRef(initialFollowing)` (comme ArtistCard/OrganizerCard).
- **F+** : `claimTicketByToken`, `regenerateClaimLink`, deep link `#claim=`, modal TicketsScreen déjà en place. Aucune UI manquante critique.

## Commits

- `f63d617` ArtistDetailScreen delta baseline
- `6b233e3` OrganizerDetailScreen delta baseline

## Prochaine étape

1. D — doc/test paiement (propriétaire)
2. Polish claim UX si besoin (toasts, empty states claim)
3. Presence badges / défis présence

## Vérifications

- ArtistDetail + OrganizerDetail : `followDelta` + `initialFollowingRef` présents, plus de `+ (following ? 1 : 0)` naïf.
- Claim : service + RPC + TicketsScreen modal + hash `#claim=`.

## Historique

- 2026-12-07 : B followers delta detail screens ; F+ claim déjà live.
- 2026-12-07 : EN stats + confirmation keys.
- 2026-12-07 : FR organizer/artist + ArtistCard i18n ; empty CTAs.
