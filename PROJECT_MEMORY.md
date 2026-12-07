# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

**PROGRAMME FONCTIONNEL** (demandé 2026-12-05) — une mission principale par session.

### Périmètre A → E + suite

| ID | Sujet | État | Prochaine action |
|----|--------|------|------------------|
| **A** | États vides / loading + CTA | **Fait** | → /explore |
| **B** | `followers_count` live | **Fait** | delta baseline cards + detail |
| **C** | Wizard création | **Avancé** | Confirmation FR+EN |
| **D** | Paiement billets | Code présent | [Propriétaire] secret + staging |
| **E** | Préférences AI | **Fait** | — |
| **F+** | Claim tickets | **Fait + polish** | normalize URL + login guard |

## Dernière action (2026-12-07)

Polish claim UX :
- `normalizeClaimToken()` extrait le token depuis une URL collée (`#claim=`, `claim_token=`).
- Deep link hash utilise le même helper.
- Guard login + clé `toastClaimLoginRequired` FR/EN.

Commits : `b8f90c25` (TicketsScreen), `f725921` / `0af0c9b` (i18n).

## Prochaine étape

1. D — test paiement (propriétaire)
2. Presence badges polish si besoin
3. Audit ESLint / typecheck léger

## Historique

- 2026-12-07 : Claim normalize + login guard.
- 2026-12-07 : B followers delta detail ; F+ claim base.
- 2026-12-07 : EN stats, confirmation, organizer/artist i18n, empty CTAs.
