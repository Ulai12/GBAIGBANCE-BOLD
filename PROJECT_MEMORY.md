# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

**PROGRAMME FONCTIONNEL** (demandé 2026-12-05) — une mission principale par session.

### Périmètre A → E + suite

| ID | Sujet | État | Prochaine action |
|----|--------|------|------------------|
| **A** | États vides / loading + CTA | **Fait** (principaux) | Favorites + Tickets + Subscriptions CTA → /explore |
| **B** | `followers_count` live | Affiché (cards + detail) | Cards : delta optimiste OK |
| **C** | Wizard création | **Avancé** | Confirmation FR+EN OK |
| **D** | Paiement billets | Code présent | [Propriétaire] secret + test staging |
| **E** | Préférences AI → appels | **Fait** i18n | Domaine aiSettings complet |
| **F+** | Suite | — | claim tickets, présence |

## Objectif session (2026-12-07 soir 2)

1. Restaurer la section `stats` manquante dans `en/events.json`.
2. Mettre à jour la mémoire.

## Progression

- **A** empty CTAs → /explore.
- **E** AISettings 100 % t().
- **C** Confirmation wizard FR + EN.
- **i18n** FR organizer/artist + ArtistCard ; EN confirmation + stats (c7f5bd42).
- **en/events.json** ~19.3 ko : confirmation, organizer, artist, stats présents.

## Fichiers concernés (cette session)

- `src/locales/en/events.json`
- `PROJECT_MEMORY.md`

## Dernière action

2026-12-07 — Section `stats` (métriques plateforme) restaurée en EN. Taille ~19.3 ko, pas de troncature. Explorer par catégories non touché.

## Prochaine étape

1. B — audit detail screens + RPC followers_count.
2. F+ claim tickets.
3. D — doc test paiement (propriétaire).

## Vérifications

- en/events.json size 19339 o, clés `stats.title`, `stats.totalViews`, `confirmation.readyTitle`, `organizer.follow`, `artist.followers` présentes.
- Commit c7f5bd42.

## Backlog fonctionnel (ordre)

1. B — audit followers après toggle (detail screens)
2. F+ claim / présence
3. D — doc test paiement (propriétaire)

## Historique

- 2026-12-07 (soir 2) : EN stats section (c7f5bd42).
- 2026-12-07 (soir) : EN confirmation keys + restore after truncation.
- 2026-12-07 (PM) : FR organizer + artist + ArtistCard i18n.
- 2026-12-07 : Wizard confirmation FR + empty CTAs Subscriptions/Tickets/Favorites.
- 2026-12-05 : Programme fonctionnel A→E.
