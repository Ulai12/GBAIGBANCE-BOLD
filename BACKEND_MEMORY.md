# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Intégrité champs texte optionnels artistes / organisations / profils — CHECK non-vide si présent pour bio, URLs sociales, avatars, emails, etc.

## Objectif
Empêcher les chaînes vides (espaces uniquement) sur les champs descriptifs, d'identité et d'URLs optionnels des artistes, organisations et profils.

## Progression
- Vérification : 0 violation (tables vides).
- Migration 20261218120000_enforce_artist_org_optional_text_integrity créée, appliquée et versionnée.
- Contraintes confirmées en base (artists_*, organizations_*, profiles_avatar_url_*, etc.).

## Fichiers concernés
- supabase/migrations/20261218120000_enforce_artist_org_optional_text_integrity.sql
- BACKEND_MEMORY.md

## Dernière action
2026-12-18 — CHECK non-vide si présent sur artists.bio / photo_url / cover_url / city / country / instagram_url / twitter_url / youtube_url / spotify_url, organizations.description / logo_url / cover_url / website / email / city / country, profiles.avatar_url, event_sponsors.logo_url / website_url, notifications.entity_type, tickets.recipient_email.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contraintes artists_bio_not_empty_if_present, artists_photo_url_not_empty_if_present, artists_cover_url_not_empty_if_present, artists_city_not_empty_if_present, artists_country_not_empty_if_present, artists_instagram_url_not_empty_if_present, artists_twitter_url_not_empty_if_present, artists_youtube_url_not_empty_if_present, artists_spotify_url_not_empty_if_present, organizations_description_not_empty_if_present, organizations_logo_url_not_empty_if_present, organizations_cover_url_not_empty_if_present, organizations_website_not_empty_if_present, organizations_email_not_empty_if_present, organizations_city_not_empty_if_present, organizations_country_not_empty_if_present, profiles_avatar_url_not_empty_if_present, event_sponsors_logo_url_not_empty_if_present, event_sponsors_website_url_not_empty_if_present, notifications_entity_type_not_empty_if_present, tickets_recipient_email_not_empty_if_present présentes. OK.
- Fichier migration distant vérifié (contenu complet, taille 3614 o, pas de troncature). OK.
- Commit 5d222121 dans l'historique. OK.
- Aucune troncature cette session.

## Cartographie des données (domaine social)
- event_likes (PK event_id+user_id) → events.likes_count via toggle_event_like + resync
- artist_follows (PK artist_id+user_id) → artists.followers_count via toggle_artist_follow + resync
- organization_follows (unique org+user) → organizations.followers_count via toggle_organization_follow + resync
- user_follows (unique follower+following, CHECK no self) → pas de compteur dénormalisé sur profiles
- event_reports (UNIQUE event_id+reporter_id, CHECK reason non vide) → submit_event_report + notifs
- RLS : SELECT public, INSERT/DELETE own (authenticated) sur les 4 tables social
- Realtime : publication supabase_realtime sur les 4 tables + notifications

Conventions : montants entiers XOF (enforced), currency forcée à 'XOF' (CHECK), dates UTC, numéros E.164 (+228/+229…) enforced par CHECK, access_type coherence enforced, dates/capacity cohérence enforced, quantités billets/inventaire enforced, fenêtre vente options + free=0 + refund ≥0 enforced, price_min ≤ price_max, labels/comment body non vides, reason signalement non vide + unique, titres/noms/questions non vides (trim), claim_token unique + non vide, free tickets price_paid=0, cohérence frais paiements enforced (fee_payer), programme/sponsors/liens live non vides + dates cohérentes, notifications title non vide + body non vide si présent, réactions emoji non vide, badges présence name/icon/challenge_type non vides, raisons remboursement details/rejection non vides si présentes, AI rate limit identifier non vide, compteurs d'engagement non-négatifs (CHECK), cohérence check-in billets (used ↔ checked_in_at), confirmation paiements (succeeded → confirmed_at), review remboursements (approved/rejected/refunded → reviewed_at), cohérence statuts événements (cancelled/suspended/postponed require fields), identifiants paiements/billets non vides si présents (idempotency_key, provider_ref, qr_code), champs texte optionnels descriptifs/identité non vides si présents (description, address, city, country, cover/video url, whatsapp_message, bio, buyer/recipient name, seat_info, artists/orgs URLs/avatars/emails), RLS sur tables exposées.

## Liaisons front/back
- OK favoris événements : toggle_event_like (COUNT + is_demo)
- OK abonnements artistes/orgs : toggles alignés (following + followers_count + code FOLLOWED/UNFOLLOWED)
- OK user_follows : toggle_user_follow (following bool + code) — pas de compteur profil
- OK signalements : submit_event_report (raison trim, unique maintenant enforced)
- Client : FavoritesContext + interactions ; à confirmer que le front lit bien followers_count renvoyé
- À confirmer : proxy Vercel /api/ai/assistant/stream, secret PAYMENT_WEBHOOK_SECRET

## Migrations appliquées récentes
- 20261218120000_enforce_artist_org_optional_text_integrity (appliquée 2026-12-18)
- 20261217120000_enforce_optional_text_fields_not_empty (appliquée 2026-12-17)
- 20261216120000_enforce_payment_and_ticket_identifier_integrity (appliquée 2026-12-16)
- 20261215120000_enforce_event_status_reason_consistency (appliquée 2026-12-15)
- 20261214120000_enforce_ticket_checkin_and_payment_confirmation_consistency (appliquée 2026-12-14)
- 20261213120000_enforce_non_negative_counters (appliquée 2026-12-13)
- 20261211120000_enforce_refund_reasons_and_ai_identifier_integrity (appliquée 2026-12-11)
- 20261210130000_enforce_reactions_and_badges_integrity (appliquée 2026-12-10)
- 20261210120000_enforce_notification_body_not_empty (appliquée 2026-12-10)
- 20261209120000_enforce_schedule_sponsors_links_integrity (appliquée 2026-12-09)
- 20261208120000_enforce_payment_fee_consistency (appliquée 2026-12-08)
- 20261207120000_enforce_claim_token_and_free_ticket_integrity (appliquée 2026-12-07)
- 20261206120000_enforce_currency_xof (appliquée 2026-12-06)
- 20261205120000_enforce_non_empty_key_text_fields (appliquée 2026-12-05)
- 20261204120000_enforce_event_report_integrity (appliquée 2026-12-04)
- 20261203160000_enforce_price_range_labels_and_comment_body (appliquée 2026-12-03)
- 20261203150000_enforce_ticket_option_sales_and_free_price (appliquée 2026-12-03)
- 20261203120000_enforce_ticket_quantity_consistency (appliquée 2026-12-03)
- 20261202120000_enforce_event_date_and_capacity_consistency (appliquée 2026-12-02)
- 20261201120000_enforce_access_type_required_fields (appliquée 2026-12-01)
- 20261130120000_enforce_e164_phone_numbers (appliquée 2026-11-30)
- 20261129120000_enforce_integer_xof_amounts (appliquée 2026-11-29)
- 20261128120000_add_resync_social_counters (appliquée 2026-11-28)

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
- 2026-12-18 : CHECK non-vide si présent sur champs optionnels artistes/orgs/profils (bio, URLs, avatars, emails, city/country, entity_type, recipient_email).
- 2026-12-17 : CHECK non-vide si présent sur champs texte optionnels descriptifs/identité (events description/address/city/country/cover/video/whatsapp_message, profiles.bio, ticket_options.description, tickets buyer/recipient name + seat_info).
- 2026-12-16 : CHECK non-vide si présent sur payments.idempotency_key / provider_ref et tickets.qr_code.
- 2026-12-15 : CHECK cohérence statuts événements (cancelled → cancellation_reason, suspended → suspension_reason, postponed → postponed_to).
- 2026-12-14 : CHECK cohérence check-in billets (used ↔ checked_in_at), confirmation paiements (succeeded → confirmed_at), review remboursements (approved/rejected/refunded → reviewed_at).
- 2026-12-13 : CHECK >=0 sur compteurs d'engagement (likes/views/attendees/followers/events) + challenge_attempts.
- 2026-12-11 : CHECK non-vides sur reason_details / rejection_reason (si présents) de ticket_refunds + identifier non vide sur ai_rate_limits.
- 2026-12-10 (PM) : CHECK emoji non vide sur event_reactions + comment_reactions ; badge_name / badge_icon / challenge_type non vides sur event_presence_badges.
- 2026-12-10 (AM) : CHECK body non vide si présent sur notifications.
- 2026-12-09 : CHECK non-vides + end_time >= start_time sur event_schedule, name sponsors, url/platform live_links.
- 2026-12-08 : CHECK cohérence frais paiements (fee_payer vs amount_charged / organizer_payout).
- 2026-12-07 : Unique claim_token (index partiel) + CHECK non-vide + CHECK free tickets price_paid=0.
- 2026-12-06 : CHECK currency = 'XOF' sur events, tickets, payments, ticket_refunds.
- 2026-12-05 : CHECK non-vide (trim) sur events.title, event_questions.question/answer, notifications.title, artists/organizations/profiles.name.
- 2026-12-04 : CHECK reason signalement non vide + UNIQUE (event_id, reporter_id) sur event_reports.
- 2026-12-03 (soir) : CHECK price_min ≤ price_max, label option non vide, body commentaire non vide.
- 2026-12-03 (PM) : CHECK fenêtre vente options, free price = 0, montant remboursement ≥ 0.
- 2026-12-03 (AM) : Contraintes CHECK quantités positives sur tickets et cohérence inventaire (sold ≤ total) sur ticket_options.
- 2026-12-02 : Contraintes CHECK cohérence dates (ends_at, sales) et capacity positive si limitée.
- 2026-12-01 : Contraintes CHECK access_type required fields (external/whatsapp).
- 2026-11-30 : Contraintes CHECK E.164 sur les colonnes téléphone clés.
- 2026-11-29 : Contraintes CHECK integer XOF sur price_min/max, price, price_paid.
- 2026-11-28 : Ajout resync_social_counters (service_role, non-démo only).

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Ne pas toucher aux fichiers visuels ni FRONTEND_MEMORY.md.
- Favoris événements : RPC toggle_event_like OK.
- Follows artistes/orgs : réponses JSON enrichies (`following`, `followers_count`, `code`). Rétrocompat si le front ne lisait que `following`.
- user_follows inchangé (pas de compteur profil).
- Nouvelle RPC interne : resync_social_counters (service_role only).
- Montants prix : forcés en entiers XOF ≥0 (CHECK). Le front doit envoyer des entiers.
- Currency : forcée à 'XOF' (CHECK) sur events/tickets/payments/refunds. Le front doit envoyer currency = 'XOF' (ou laisser le default).
- Numéros de téléphone : forcés au format E.164 (`+` + 8-15 chiffres). Le front doit normaliser avant envoi.
- Événements external/whatsapp : champs requis enforced (URL non vide, numéro E.164). Le front doit les remplir avant publish.
- Événements : ends_at >= starts_at, sales_end >= sales_start, capacity > 0 si non unlimited, price_min ≤ price_max, title non vide (trim). Le front doit respecter ces règles avant sauvegarde.
- Billets : quantity > 0. Options : quantity_total > 0 ou null, quantity_sold ≥ 0 et ≤ total, label non vide. Le front doit envoyer des quantités/libellés valides.
- Options de billets : sales_end_at >= sales_start_at si les deux sont renseignés ; type free ⇒ price = 0.
- Remboursements : amount_xof >= 0 ; reason_details non vide si présent ; rejection_reason non vide si présent.
- Commentaires : body non vide (trim).
- Signalements : reason non vide (trim) ; un seul signalement par utilisateur et par événement (UNIQUE). Le front doit gérer l'erreur de doublon.
- Questions : question non vide (trim) ; answer non vide si renseignée.
- Notifications : title non vide (trim) ; body non vide si présent (ou NULL).
- Artistes / Organisations / Profils : name non vide (trim).
- Billets : claim_token unique (index partiel) et non vide si présent ; type free ⇒ price_paid = 0. Le front doit générer des tokens uniques non vides et respecter le prix 0 pour free.
- Paiements : cohérence frais enforced (fee_payer buyer ⇒ charged = face + platform_fee ; organizer ⇒ charged = face et payout = max(face - platform_fee, 0)). Le front / RPC doit envoyer des montants cohérents.
- Programme : title, day_label, stage_name non vides (trim) ; end_time >= start_time si renseigné.
- Sponsors : name non vide (trim).
- Liens live : url et platform non vides (trim).
- Réactions (event + comment) : emoji non vide (trim).
- Badges de présence : badge_name, badge_icon, challenge_type non vides (trim).
- AI rate limits : identifier non vide (trim).
- Compteurs d'engagement : likes_count, views_count, attendees_count, followers_count, events_count >= 0 (CHECK). challenge_attempts >= 0.
- Billets check-in : statut 'used' exige checked_in_at non NULL ; checked_in_at exige statut 'used'. Le front / RPCs de scan doivent maintenir cette cohérence.
- Paiements : statut 'succeeded' exige confirmed_at non NULL.
- Remboursements : statuts approved / rejected / refunded exigent reviewed_at non NULL.
- Événements : statut 'cancelled' exige cancellation_reason non NULL ; 'suspended' exige suspension_reason non NULL ; 'postponed' exige postponed_to non NULL. Le front / RPCs de changement de statut doivent renseigner ces champs.
- Paiements : idempotency_key et provider_ref non vides (trim) si présents. Billets : qr_code non vide (trim) si présent. Le front / RPCs doivent envoyer des valeurs non vides ou omettre/NULL.
- Champs texte optionnels : description, location_address, city, country, cover_url, video_url, whatsapp_message (events), bio (profiles), description (ticket_options), buyer_name / recipient_name / seat_info (tickets), artists/orgs bio/URLs/avatars/emails/city/country non vides (trim) si présents. Le front doit envoyer des valeurs non vides ou omettre/NULL.

## Taches À faire
- [Propriétaire] Configurer PAYMENT_WEBHOOK_SECRET et tester le flux paiements en staging.
- [Propriétaire] Tester like + follow non-démo (compteurs).
- [Backend] Aucune action immédiate requise sur les compteurs.
- [Automatisation frontend] Utiliser `followers_count` renvoyé par les RPCs follow si l'UI affiche le nombre.
- [Automatisation frontend] S'assurer que les prix envoyés sont des entiers (pas de float) et price_min ≤ price_max.
- [Automatisation frontend] Currency doit être 'XOF' (ou omettre pour utiliser le default).
- [Automatisation frontend] Normaliser les numéros de téléphone au format E.164 avant envoi (ex. +228...).
- [Automatisation frontend] Pour access_type external/whatsapp, remplir les champs requis avant sauvegarde.
- [Automatisation frontend] S'assurer que ends_at >= starts_at et sales_end >= sales_start, capacity positive si limitée, title non vide.
- [Automatisation frontend] Envoyer quantity > 0 pour les billets et respecter sold ≤ total sur les options.
- [Automatisation frontend] Pour options free : price = 0 ; fenêtre sales_end >= sales_start si les deux dates sont présentes ; label non vide.
- [Automatisation frontend] Commentaires : body non vide.
- [Automatisation frontend] Signalements : reason non vide ; gérer l'erreur si l'utilisateur a déjà signalé l'événement.
- [Automatisation frontend] Questions : question non vide (trim) ; answer non vide si fournie.
- [Automatisation frontend] Notifications : title non vide ; body non vide si fourni (ou omettre pour NULL).
- [Automatisation frontend] Noms d'artistes, organisations et profils : non vides (trim).
- [Automatisation frontend] claim_token : unique et non vide ; billets free : price_paid = 0.
- [Automatisation frontend / RPC] Paiements : respecter la cohérence fee_payer (buyer paie face+platform, organizer reçoit face-platform).
- [Automatisation frontend] Programme : title/day_label/stage_name non vides ; end_time >= start_time.
- [Automatisation frontend] Sponsors : name non vide.
- [Automatisation frontend] Liens live : url et platform non vides.
- [Automatisation frontend] Réactions : emoji non vide.
- [Automatisation frontend] Badges de présence : badge_name, badge_icon et challenge_type non vides.
- [Automatisation frontend] Remboursements : reason_details et rejection_reason non vides si fournis (ou omettre/NULL).
- [Automatisation frontend / backend] AI rate limits : identifier non vide.
- [Automatisation frontend / backend] Compteurs : ne jamais envoyer de valeurs négatives (déjà empêché côté base).
- [Automatisation frontend / RPC] Check-in billets : maintenir cohérence status='used' ↔ checked_in_at.
- [Automatisation frontend / RPC] Paiements : confirmer avec confirmed_at si status='succeeded'.
- [Automatisation frontend / RPC] Remboursements : renseigner reviewed_at lors du passage à approved/rejected/refunded.
- [Automatisation frontend / RPC] Statuts événements : renseigner cancellation_reason pour cancelled, suspension_reason pour suspended, postponed_to pour postponed.
- [Automatisation frontend / RPC] Paiements : idempotency_key et provider_ref non vides si fournis. Billets : qr_code non vide si fourni (ou omettre/NULL).
- [Automatisation frontend] Champs optionnels : description, adresse, ville, pays, URLs, message WhatsApp, bio, noms acheteur/destinataire, info siège, URLs sociales, avatars, emails non vides si fournis (ou omettre/NULL).

## 2026-12-10 — Note pour automatisations
- [Backend] CHECK body non vide si présent sur notifications (migration 20261210120000). Le front doit envoyer un body non vide ou NULL. Aucune action frontend urgente.
- [Backend] CHECK emoji non vide sur event_reactions et comment_reactions + badge_name/icon/challenge_type non vides sur event_presence_badges (migration 20261210130000). Le front doit envoyer des valeurs non vides pour ces champs.
- [Automatisation frontend] Continuer localisation EditEventScreen si besoin. Explorer par catégories non touché.

## 2026-12-11 — Note pour automatisations
- [Automatisation frontend] Localisation progressive EditEventScreen poursuivie (onglets, statuts, modale). Continuer les labels restants si besoin. Explorer par catégories non touché.
- [Automatisation frontend] Les toasts et labels du formulaire d'édition doivent utiliser les clés t('events', 'edit.*') nouvellement ajoutées.
- [Backend] CHECK reason_details et rejection_reason non vides si présents sur ticket_refunds + identifier non vide sur ai_rate_limits (migration 20261211120000). Le front doit envoyer des textes non vides ou omettre/NULL pour les raisons optionnelles.

## 2026-12-13 — Note pour automatisations
- [Automatisation frontend] Localisation de EditEventScreen quasiment complète (media, tickets, modale suppression, toasts souvenirs). Clés `edit.loading`, `edit.memoriesToast`, `edit.deleteModal*`, `edit.video*`, `edit.addPhotos`, etc. disponibles en FR/EN. Explorer par catégories non touché.
- [Automatisation frontend] Les boutons de la modale de suppression et le bouton retour de EditEventScreen ont désormais des cibles ≥44px + focus-visible.
- [Backend] CHECK >=0 sur compteurs d'engagement (likes_count, views_count, attendees_count, followers_count, events_count) et challenge_attempts (migration 20261213120000). Le front / RPCs ne doivent jamais produire de valeurs négatives (déjà protégé).

## 2026-12-14 — Note pour automatisations
- [Backend] CHECK cohérence cycle de vie : billets used ↔ checked_in_at, paiements succeeded → confirmed_at, remboursements reviewed → reviewed_at (migration 20261214120000). Le front / RPCs de scan, confirmation paiement et review remboursement doivent maintenir ces champs en cohérence. Aucune action frontend urgente tant que les flux existants le font déjà.

## 2026-12-15 — Note pour automatisations
- [Backend] CHECK cohérence statuts événements : cancelled exige cancellation_reason, suspended exige suspension_reason, postponed exige postponed_to (migration 20261215120000). Le front / RPCs de changement de statut (set_event_status etc.) doivent renseigner ces champs. Aucune action frontend urgente si les flux existants le font déjà.

## 2026-12-16 — Note pour automatisations
- [Backend] CHECK non-vide si présent sur payments.idempotency_key, payments.provider_ref et tickets.qr_code (migration 20261216120000). Le front / RPCs doivent envoyer des valeurs non vides (trim) ou omettre/NULL pour ces identifiants optionnels. Aucune action frontend urgente si les flux existants le font déjà.

## 2026-12-17 — Note pour automatisations
- [Backend] CHECK non-vide si présent sur champs texte optionnels (events description/address/city/country/cover_url/video_url/whatsapp_message, profiles.bio, ticket_options.description, tickets buyer_name/recipient_name/seat_info) — migration 20261217120000. Le front doit envoyer des valeurs non vides (trim) ou omettre/NULL. Aucune action frontend urgente si les flux existants le font déjà.

## 2026-12-18 — Note pour automatisations
- [Backend] CHECK non-vide si présent sur artists.bio/photo_url/cover_url/city/country/instagram_url/twitter_url/youtube_url/spotify_url, organizations.description/logo_url/cover_url/website/email/city/country, profiles.avatar_url, event_sponsors.logo_url/website_url, notifications.entity_type, tickets.recipient_email (migration 20261218120000). Le front doit envoyer des valeurs non vides (trim) ou omettre/NULL. Aucune action frontend urgente si les flux existants le font déjà.
