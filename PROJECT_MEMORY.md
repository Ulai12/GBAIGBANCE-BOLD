# PROJECT_MEMORY

Mémoire de travail de GBAIGBANCE-BOLD.

## Tâche active

**PROGRAMME FONCTIONNEL** (demandé 2026-12-05) — une mission principale par session.

### Périmètre A → E + suite

| ID | Sujet | État | Prochaine action |
|----|--------|------|------------------|
| **A** | États vides / loading + CTA | **Fait** (principaux) | Favorites + Tickets + Subscriptions CTA → /explore |
| **B** | `followers_count` live | Affiché (cards + detail) | Cards : delta optimiste OK. Vérifier RPC count si besoin |
| **C** | Wizard création | **Avancé** | Validations + confirmation i18n (readyTitle/stats) |
| **D** | Paiement billets | Code présent | [Propriétaire] secret + test staging |
| **E** | Préférences AI → appels | **Fait** i18n | Domaine aiSettings complet, screen 100 % t() |
| **F+** | Suite | — | claim tickets, présence |

## Objectif session (2026-12-07 PM)

1. Restaurer les clés FR manquantes `events.organizer.*` et `events.artist.*` (présentes en EN).
2. Localiser ArtistCard (follow / following / followers / share) comme OrganizerCard.
3. Mettre à jour la mémoire.

## Progression

- **A** Favorites / Tickets / Subscriptions empty CTA → /explore.
- **E** AISettingsScreen entièrement sur `t('aiSettings', …)`.
- **C** Confirmation wizard (readyTitle, readySubtitle, stats, publish) i18n FR.
- **i18n cartes** : FR `organizer` + `artist` restaurés ; ArtistCard utilise les clés (commit 4b77d68f).

## Fichiers concernés (cette session)

- `src/locales/fr/events.json` (ajout blocs organizer + artist)
- `src/components/ArtistCard.tsx`
- `PROJECT_MEMORY.md`

## Dernière action

2026-12-07 — Restauration des objets `organizer` et `artist` dans fr/events.json (alignés sur EN) + localisation complète de ArtistCard. OrganizerCard était déjà correct ; sans les clés FR il affichait les paths bruts. Explorer par catégories non touché.

## Prochaine étape

- Compléter les clés `creation.wizard.confirmation.*` manquantes côté EN si besoin.
- Ou audit B (detail screens + RPC followers_count).
- Ou F+ claim tickets.

## Vérifications

- fr/events.json : size ~22 ko, clés `organizer.follow` / `artist.followers` présentes.
- ArtistCard : `t('events', 'artist.follow|following|followers|shareTitle|shareDescription|shareProfile')`.
- Pas de hardcode « Suivre / Suivi / followers » restant dans ArtistCard.

## Backlog fonctionnel (ordre)

1. EN confirmation wizard keys (alignement FR)
2. B — audit followers après toggle (detail screens)
3. D — doc test paiement (propriétaire)
4. F+ claim / présence

## Historique

- 2026-12-07 (PM) : FR organizer + artist keys + ArtistCard i18n (0cc89927, 4b77d68f).
- 2026-12-07 : Wizard confirmation FR keys + restore events.json.
- 2026-12-07 : CTA empty Subscriptions → /explore (aef26ba4).
- 2026-12-07 : CTA empty Tickets my_tickets → /explore (925fbcde).
- 2026-12-06 : CTA empty Favorites events → /explore (75429c4).
- 2026-12-05 : Programme fonctionnel A→E. EmptyState CTA. i18n AISettings.
