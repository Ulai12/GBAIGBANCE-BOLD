# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Intégrité des numéros de téléphone — contraintes CHECK format E.164.

## Objectif
Garantir que les champs téléphone clés (profiles.phone, organizations.phone, payments.payment_phone, tickets.recipient_phone, ticket_refunds.refund_phone) sont au format E.164 (`+` suivi de 8 à 15 chiffres), aligné avec « numéros normalisés (+228, +229…) ».

## Progression
- Vérification : tables vides de données utilisateur (0 lignes) → aucune violation possible.
- Migration 20261130120000_enforce_e164_phone_numbers créée, poussée et appliquée.
- 5 contraintes confirmées en base.

## Fichiers concernés
- supabase/migrations/20261130120000_enforce_e164_phone_numbers.sql
- BACKEND_MEMORY.md

## Dernière action
2026-11-30 — Ajout et application des CHECK E.164 sur les colonnes téléphone (commit 2b24d9b2).

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contraintes présentes : profiles_phone_e164_check, organizations_phone_e164_check, payments_payment_phone_e164_check, tickets_recipient_phone_e164_check, ticket_refunds_refund_phone_e164_check. OK.
- Fichier migration distant 1396 o, SHA 500879e2. OK.
- Aucune troncature cette session.

## Cartographie des données (domaine social)
- event_likes (PK event_id+user_id) → events.likes_count via toggle_event_like + resync
- artist_follows (PK artist_id+user_id) → artists.followers_count via toggle_artist_follow + resync
- organization_follows (unique org+user) → organizations.followers_count via toggle_organization_follow + resync
- user_follows (unique follower+following, CHECK no self) → pas de compteur dénormalisé sur profiles
- RLS : SELECT public, INSERT/DELETE own (authenticated) sur les 4 tables
- Realtime : publication supabase_realtime sur les 4 tables + notifications

Conventions : montants entiers XOF (enforced), dates UTC, numéros E.164 (+228/+229…) désormais enforced par CHECK, RLS sur tables exposées.

## Liaisons front/back
- OK favoris événements : toggle_event_like (COUNT + is_demo)
- OK abonnements artistes/orgs : toggles alignés (following + followers_count + code FOLLOWED/UNFOLLOWED)
- OK user_follows : toggle_user_follow (following bool + code) — pas de compteur profil
- Client : FavoritesContext + interactions ; à confirmer que le front lit bien followers_count renvoyé
- À confirmer : proxy Vercel /api/ai/assistant/stream, secret PAYMENT_WEBHOOK_SECRET

## Migrations appliquées récentes
- 20261130120000_enforce_e164_phone_numbers (appliquée 2026-11-30)
- 20261129120000_enforce_integer_xof_amounts (appliquée 2026-11-29)
- 20261128120000_add_resync_social_counters (appliquée 2026-11-28)
- 20261127160000_align_follow_toggles_followers_count (appliquée 2026-11-27)
- 20261127120000_add_tickets_checked_in_by_index (appliquée 2026-11-27)
- 20261126120000_fix_remaining_multiple_permissive_and_internal_tables_rls (appliquée 2026-11-26)

## ACTIONS REQUISES DU PROPRIÉTAIRE
- Configurer PAYMENT_WEBHOOK_SECRET dans le dashboard Supabase.
- Confirmer le proxy Vercel AI en production.
- Tester flux complet initiate/confirm/webhook en staging.
- Tester un like événement non-démo + follow artiste/org non-démo (compteurs).
- Appeler resync_social_counters si besoin de recalcul manuel (service_role).

## Dette backend
- SECURITY DEFINER callable par authenticated (volontaire pour RPC front).
- Extension pg_net in public (ne supporte pas SET SCHEMA).
- Indexes unused (info, faible trafic).
- Compteurs is_demo (likes/followers) = seed marketing, non synchronisés (volontaire).
- profiles sans followers_count / following_count.

## Incidents
- Troncature BACKEND_MEMORY.md à PLACEHOLDER3 (détectée et restaurée session précédente).

## Backlog
- Décider si profiles doit avoir des compteurs (A VALIDER).
- Audit notifications liées aux follows (déjà partiellement fait via create_notification).
- Déplacer pg_net hors public (non supporté nativement).

## Historique
- 2026-11-30 : Contraintes CHECK E.164 sur les colonnes téléphone clés.
- 2026-11-29 : Contraintes CHECK integer XOF sur price_min/max, price, price_paid.
- 2026-11-28 : Ajout resync_social_counters (service_role, non-démo only).
- 2026-11-27 (soir) : Alignement toggle_artist_follow / toggle_organization_follow (COUNT + is_demo + followers_count dans la réponse).
- 2026-11-27 (midi) : Index tickets.checked_in_by.
- 2026-11-26 : Consolidation policies permissives multiples + service_role tables internes.

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Ne pas toucher aux fichiers visuels ni FRONTEND_MEMORY.md.
- Favoris événements : RPC toggle_event_like OK.
- Follows artistes/orgs : réponses JSON enrichies (`following`, `followers_count`, `code`). Rétrocompat si le front ne lisait que `following`.
- user_follows inchangé (pas de compteur profil).
- Nouvelle RPC interne : resync_social_counters (service_role only).
- Montants prix : forcés en entiers XOF ≥0 (CHECK). Le front doit envoyer des entiers.
- Numéros de téléphone : forcés au format E.164 (`+` + 8-15 chiffres). Le front doit normaliser avant envoi.

## Taches À faire
- [Propriétaire] Configurer PAYMENT_WEBHOOK_SECRET et tester le flux paiements en staging.
- [Propriétaire] Tester like + follow non-démo (compteurs).
- [Backend] Aucune action immédiate requise sur les compteurs.
- [Automatisation frontend] Utiliser `followers_count` renvoyé par les RPCs follow si l'UI affiche le nombre.
- [Automatisation frontend] S'assurer que les prix envoyés sont des entiers (pas de float).
- [Automatisation frontend] Normaliser les numéros de téléphone au format E.164 avant envoi (ex. +228...
).

## 2026-11-28 — Note pour automatisations
- [Backend] resync_social_counters disponible pour maintenance. Aucun changement UI.
- [Automatisation frontend] Ne pas réécrire les gros fichiers TSX en entier via connecteur (risque troncature >25ko). Petites modifs ciblées uniquement.

## 2026-11-29 — Note pour automatisations
- [Automatisation frontend] Polish responsive/dark mode OrganizerDashboard livré (commit 07aa2c6f). Aucune action backend requise.
- [Propriétaire] QA manuelle du formulaire de création en dark mode + FR/EN recommandée.
- [Automatisation frontend] ProfileScreen.tsx peut être tronqué (placeholder détecté session 29/11). Restaurer depuis 52116ba si taille <20ko. Polish a11y (min-h44 + focus-visible) en cours. Ne pas toucher Explorer par catégories.
- [Backend] Contraintes CHECK integer XOF appliquées. Aucun impact UI si les montants sont déjà entiers.

## 2026-11-30 — Note pour automatisations
- [Automatisation frontend] Polish a11y FavoritesScreen livré (min-h44 + focus-visible, commit edaec34f). Aucune action backend. Ne pas toucher Explorer par catégories.
- [Automatisation frontend] Attention aux troncatures sur fichiers >25ko : utiliser API gh directe pour restauration immédiate.
- [Backend] Contraintes CHECK E.164 téléphone appliquées. Le front doit envoyer des numéros déjà normalisés (+228…).

## 2026-12-01 — Note pour automatisations
- [Automatisation frontend] Polish a11y/responsive TicketsScreen livré (cibles ≥44px, focus-visible, tabs petits écrans). Commit b12b883d. Aucune action backend.
- [Automatisation frontend] Incident troncature temporaire sur TicketsScreen.tsx (placeholder) — restauré immédiatement via API. Continuer à préférer gh api pour fichiers moyens/grands.
- [Automatisation frontend] Polish a11y NotificationsScreen livré (min-h44 + focus-visible + support clavier sur items, commit a68a8b53). Aucune action backend. Ne pas toucher Explorer par catégories.
- [Automatisation frontend] Incident troncature temporaire sur NotificationsScreen.tsx (placeholder) — restauré immédiatement. Préférer petites modifs ou vérifier taille post-commit.
