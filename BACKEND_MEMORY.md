# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Intégrité options de billets + remboursements — fenêtre de vente, prix gratuit, montant remboursement.

## Objectif
Empêcher : sales_end < sales_start sur ticket_options, billet free avec prix ≠ 0, montant de remboursement négatif.

## Progression
- Vérification : 0 lignes ticket_options / ticket_refunds → aucune violation.
- Migration 20261203150000_enforce_ticket_option_sales_and_free_price créée, appliquée et versionnée.
- 3 contraintes confirmées en base.

## Fichiers concernés
- supabase/migrations/20261203150000_enforce_ticket_option_sales_and_free_price.sql
- BACKEND_MEMORY.md

## Dernière action
2026-12-03 (PM) — CHECK sales window + free price zero + refund amount ≥ 0.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contraintes présentes : ticket_options_sales_end_after_start, ticket_options_free_price_zero, ticket_refunds_amount_xof_non_negative. OK.
- Fichier migration distant vérifié (contenu complet, pas de troncature). OK.
- Aucune troncature cette session.

## Cartographie des données (domaine social)
- event_likes (PK event_id+user_id) → events.likes_count via toggle_event_like + resync
- artist_follows (PK artist_id+user_id) → artists.followers_count via toggle_artist_follow + resync
- organization_follows (unique org+user) → organizations.followers_count via toggle_organization_follow + resync
- user_follows (unique follower+following, CHECK no self) → pas de compteur dénormalisé sur profiles
- RLS : SELECT public, INSERT/DELETE own (authenticated) sur les 4 tables
- Realtime : publication supabase_realtime sur les 4 tables + notifications

Conventions : montants entiers XOF (enforced), dates UTC, numéros E.164 (+228/+229…) enforced par CHECK, access_type coherence enforced, dates/capacity cohérence enforced, quantités billets/inventaire enforced, fenêtre vente options + free=0 + refund ≥0 enforced, RLS sur tables exposées.

## Liaisons front/back
- OK favoris événements : toggle_event_like (COUNT + is_demo)
- OK abonnements artistes/orgs : toggles alignés (following + followers_count + code FOLLOWED/UNFOLLOWED)
- OK user_follows : toggle_user_follow (following bool + code) — pas de compteur profil
- Client : FavoritesContext + interactions ; à confirmer que le front lit bien followers_count renvoyé
- À confirmer : proxy Vercel /api/ai/assistant/stream, secret PAYMENT_WEBHOOK_SECRET

## Migrations appliquées récentes
- 20261203150000_enforce_ticket_option_sales_and_free_price (appliquée 2026-12-03)
- 20261203120000_enforce_ticket_quantity_consistency (appliquée 2026-12-03)
- 20261202120000_enforce_event_date_and_capacity_consistency (appliquée 2026-12-02)
- 20261201120000_enforce_access_type_required_fields (appliquée 2026-12-01)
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
- 2026-12-03 (PM) : CHECK fenêtre vente options, free price = 0, montant remboursement ≥ 0.
- 2026-12-03 (AM) : Contraintes CHECK quantités positives sur tickets et cohérence inventaire (sold ≤ total) sur ticket_options.
- 2026-12-02 : Contraintes CHECK cohérence dates (ends_at, sales) et capacity positive si limitée.
- 2026-12-01 : Contraintes CHECK access_type required fields (external/whatsapp).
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
- Événements external/whatsapp : champs requis enforced (URL non vide, numéro E.164). Le front doit les remplir avant publish.
- Événements : ends_at >= starts_at, sales_end >= sales_start, capacity > 0 si non unlimited. Le front doit respecter ces règles avant sauvegarde.
- Billets : quantity > 0. Options : quantity_total > 0 ou null, quantity_sold ≥ 0 et ≤ total. Le front doit envoyer des quantités valides.
- Options de billets : sales_end_at >= sales_start_at si les deux sont renseignés ; type free ⇒ price = 0.
- Remboursements : amount_xof >= 0.

## Taches À faire
- [Propriétaire] Configurer PAYMENT_WEBHOOK_SECRET et tester le flux paiements en staging.
- [Propriétaire] Tester like + follow non-démo (compteurs).
- [Backend] Aucune action immédiate requise sur les compteurs.
- [Automatisation frontend] Utiliser `followers_count` renvoyé par les RPCs follow si l'UI affiche le nombre.
- [Automatisation frontend] S'assurer que les prix envoyés sont des entiers (pas de float).
- [Automatisation frontend] Normaliser les numéros de téléphone au format E.164 avant envoi (ex. +228...).
- [Automatisation frontend] Pour access_type external/whatsapp, remplir les champs requis avant sauvegarde.
- [Automatisation frontend] S'assurer que ends_at >= starts_at et sales_end >= sales_start, capacity positive si limitée.
- [Automatisation frontend] Envoyer quantity > 0 pour les billets et respecter sold ≤ total sur les options.
- [Automatisation frontend] Pour options free : price = 0 ; fenêtre sales_end >= sales_start si les deux dates sont présentes.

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
- [Backend] Contraintes CHECK access_type required fields appliquées. Le front doit fournir URL non vide (external) ou numéro E.164 (whatsapp) avant publish.

## 2026-12-02 — Note pour automatisations
- [Automatisation frontend] Polish a11y EventDetailScreen livré (cibles ≥44px + focus-visible, commit b194f91). Aucune action backend. Ne pas toucher Explorer par catégories.
- [Automatisation frontend] ESLint errors nettoyées (3 → 0). Continuer à préférer petites modifs ciblées pour éviter troncatures.
- [Automatisation frontend] Polish a11y NotificationSettingsScreen livré (cibles ≥44px + focus-visible sur back/toggles/test, commit d06b97b6). Aucune action backend. Ne pas toucher Explorer par catégories.
- [Backend] Contraintes CHECK cohérence dates et capacity appliquées. Le front doit valider ends_at >= starts_at etc. avant sauvegarde.

## 2026-12-03 — Note pour automatisations
- [Automatisation frontend] CreateEventWizardScreen mis à jour (commit f320d09e) : feedback live E.164 sur WhatsApp + filtre entier sur prix. Aucune action backend.
- [Automatisation frontend] Incident placeholder temporaire sur le wizard — restauré via gh api. Continuer à préférer gh api pour fichiers >25ko.
- [Backend] CHECK quantités billets/inventaire appliquées (matin).
- [Backend] CHECK fenêtre vente options + free price = 0 + refund amount ≥ 0 appliquées (après-midi). Le front doit respecter ces règles sur le formulaire d'options de billets.
