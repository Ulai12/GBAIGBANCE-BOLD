# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

**PROGRAMME FONCTIONNEL** (demandé 2026-12-05) — une mission principale par session.

### Périmètre A → E + suite

| ID | Sujet | État | Prochaine action |
|----|--------|------|------------------|
| **A** | États vides / loading + CTA | **Fait** (principaux) | Favorites + Tickets + Subscriptions CTA → /explore |
| **B** | `followers_count` live | Affiché (cards + detail) | Cards : delta optimiste OK. Vérifier RPC count si besoin |
| **C** | Wizard création | **Avancé** | Confirmation FR+EN (readyTitle/stats/publish) |
| **D** | Paiement billets | Code présent | [Propriétaire] secret + test staging |
| **E** | Préférences AI → appels | **Fait** i18n | Domaine aiSettings complet |
| **F+** | Suite | — | claim tickets, présence |

## Objectif session (2026-12-07 soir)

1. Compléter `creation.wizard.confirmation.*` côté EN (readyTitle, readySubtitle, stats, publish).
2. Ajouter `continue` / `cancelQuit` sous wizard EN.
3. Restaurer en/events.json après incident de troncature.

## Progression

- **A** Favorites / Tickets / Subscriptions empty CTA → /explore.
- **E** AISettings 100 % t().
- **C** Confirmation wizard i18n FR + EN.
- **i18n cartes** : FR organizer + artist + ArtistCard (commits 0cc89927, 4b77d68f).
- **EN events.json** : confirmation + organizer + artist + continue/cancelQuit (commit feef1ba). Section `stats` encore absente (à compléter si écran metrics EN).

## Fichiers concernés (cette session)

- `src/locales/en/events.json`
- `PROJECT_MEMORY.md`

## Dernière action

2026-12-07 — Clés EN `creation.wizard.confirmation.*` + `continue`/`cancelQuit` ajoutées. Incident de troncature (fichier réduit à ~37 o puis ~11 ko) restauré vers version fonctionnelle (~17.6 ko) contenant confirmation, organizer, artist, explore, favorites. Explorer par catégories non touché.

## Prochaine étape

1. Restaurer la section `stats` manquante dans en/events.json (si l'écran metrics est utilisé en EN).
2. B — audit detail screens + RPC followers_count.
3. F+ claim tickets.

## Vérifications

- en/events.json : confirmation.readyTitle / publish / organizer.follow / artist.followers présents.
- Taille ~17.6 ko (stats absente par rapport à la version ~39 ko historique).
- ArtistCard + OrganizerCard OK FR/EN.

## Backlog fonctionnel (ordre)

1. Compléter section stats EN events.json
2. B — audit followers après toggle (detail screens)
3. D — doc test paiement (propriétaire)
4. F+ claim / présence

## Historique

- 2026-12-07 (soir) : EN confirmation keys + restore après troncature (feef1ba).
- 2026-12-07 (PM) : FR organizer + artist keys + ArtistCard i18n (0cc89927, 4b77d68f).
- 2026-12-07 : Wizard confirmation FR + CTA Subscriptions/Tickets/Favorites.
- 2026-12-05 : Programme fonctionnel A→E.
