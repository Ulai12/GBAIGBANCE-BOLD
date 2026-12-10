# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Intégrité programme / sponsors / liens live — CHECK non-vides + cohérence dates.

## Objectif
Empêcher des entrées de programme, sponsors ou liens live avec textes vides ou dates incohérentes (end_time < start_time).

## Progression
- Vérification : 0 ligne dans event_schedule, event_sponsors, event_live_links.
- Migration 20261209120000_enforce_schedule_sponsors_links_integrity créée, appliquée et versionnée.
- Contraintes confirmées en base (title/day/stage non vides, end >= start, sponsor name, url/platform non vides).

## Fichiers concernés
- supabase/migrations/20261209120000_enforce_schedule_sponsors_links_integrity.sql
- BACKEND_MEMORY.md

## Dernière action
2026-12-09 — CHECK non-vides + end_after_start sur event_schedule, name sponsors, url/platform live_links.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contraintes event_schedule_*_not_empty, end_after_start, sponsors_name_not_empty, live_links_*_not_empty présentes. OK.
- Fichier migration distant vérifié (contenu complet, taille 1422 o, pas de troncature). OK.
- Aucune troncature cette session.

## Cartographie des données (domaine social)
- event_likes (PK event_id+user_id) → events.likes_count via toggle_event_like + resync
- artist_follows (PK artist_id+user_id) → artists.followers_count via toggle_artist_follow + resync
- organization_follows (unique org+user) → organizations.followers_count via toggle_organization_follow + resync
- user_follows (unique follower+following, CHECK no self) → pas de compteur dénormalisé sur profiles
- event_reports (UNIQUE event_id+reporter_id, CHECK reason non vide) → submit_event_report + notifs
- RLS : SELECT public, INSERT/DELETE own (authenticated) sur les 4 tables social
- Realtime : publication supabase_realtime sur les 4 tables + notifications

Conventions : montants entiers XOF (enforced), currency forcée à 'XOF' (CHECK), dates UTC, numéros E.164 (+228/+229…) enforced par CHECK, access_type coherence enforced, dates/capacity cohérence enforced, quantités billets/inventaire enforced, fenêtre vente options + free=0 + refund ≥0 enforced, price_min ≤ price_max, labels/comment body non vides, reason signalement non vide + unique, titres/noms/questions non vides (trim), claim_token unique + non vide, free tickets price_paid=0, cohérence frais paiements enforced (fee_payer), programme/sponsors/liens live non vides + dates cohérentes, RLS sur tables exposées.

## Liaisons front/back
- OK favoris événements : toggle_event_like (COUNT + is_demo)
- OK abonnements artistes/orgs : toggles alignés (following + followers_count + code FOLLOWED/UNFOLLOWED)
- OK user_follows : toggle_user_follow (following bool + code) — pas de compteur profil
- OK signalements : submit_event_report (raison trim, unique maintenant enforced)
- Client : FavoritesContext + interactions ; à confirmer que le front lit bien followers_count renvoyé
- À confirmer : proxy Vercel /api/ai/assistant/stream, secret PAYMENT_WEBHOOK_SECRET

## Migrations appliquées récentes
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
- Remboursements : amount_xof >= 0.
- Commentaires : body non vide (trim).
- Signalements : reason non vide (trim) ; un seul signalement par utilisateur et par événement (UNIQUE). Le front doit gérer l'erreur de doublon.
- Questions : question non vide (trim) ; answer non vide si renseignée.
- Notifications : title non vide (trim).
- Artistes / Organisations / Profils : name non vide (trim).
- Billets : claim_token unique (index partiel) et non vide si présent ; type free ⇒ price_paid = 0. Le front doit générer des tokens uniques non vides et respecter le prix 0 pour free.
- Paiements : cohérence frais enforced (fee_payer buyer ⇒ charged = face + platform_fee ; organizer ⇒ charged = face et payout = max(face - platform_fee, 0)). Le front / RPC doit envoyer des montants cohérents.
- Programme : title, day_label, stage_name non vides (trim) ; end_time >= start_time si renseigné.
- Sponsors : name non vide (trim).
- Liens live : url et platform non vides (trim).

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
- [Automatisation frontend] Notifications : title non vide.
- [Automatisation frontend] Noms d'artistes, organisations et profils : non vides (trim).
- [Automatisation frontend] claim_token : unique et non vide ; billets free : price_paid = 0.
- [Automatisation frontend / RPC] Paiements : respecter la cohérence fee_payer (buyer paie face+platform, organizer reçoit face-platform).
- [Automatisation frontend] Programme : title/day_label/stage_name non vides ; end_time >= start_time.
- [Automatisation frontend] Sponsors : name non vide.
- [Automatisation frontend] Liens live : url et platform non vides.

## 2026-12-03 — Note pour automatisations
- [Automatisation frontend] CreateEventWizardScreen mis à jour (commit f320d09e) : feedback live E.164 sur WhatsApp + filtre entier sur prix. Aucune action backend.
- [Automatisation frontend] Incident placeholder temporaire sur le wizard — restauré via gh api. Continuer à préférer gh api pour fichiers >25ko.
- [Backend] CHECK quantités billets/inventaire appliquées (matin).
- [Backend] CHECK fenêtre vente options + free price = 0 + refund amount ≥ 0 appliquées (après-midi).
- [Backend] CHECK price_min ≤ price_max + label option non vide + body commentaire non vide (soir).

## 2026-12-04 — Note pour automatisations
- [Automatisation frontend] CreateEventWizardScreen mis à jour (commit f97a034d) : messages de validation localisés (E.164, dates, billets, URLs, capacité) + feedback live sur dateOrder et E.164. Aucune action backend.
- [Automatisation frontend] Incident placeholder temporaire sur events.json — restauré via gh api. Continuer à préférer gh api pour fichiers >25ko.
- [Backend] CHECK reason signalement non vide + UNIQUE (event_id, reporter_id) sur event_reports (commit migration fb1a8e3). Le front doit gérer le cas doublon.
- [Automatisation frontend] Polish a11y AISettingsScreen finalisé (commit b4f647f9) : cibles ≥44px + focus-visible sur input clé API, lien externe et range température. Aucune action backend.
- [Automatisation frontend] Prochaine étape côté front : localisation des hardcodes de AISettingsScreen.

## 2026-12-05 — Note pour automatisations
- [Automatisation frontend] CreateEventWizardScreen i18n finalisé (commit 9eb76ec) : tous les toasts/erreurs de validation (géoloc, galerie, titres, dates, programme, succès partiel) utilisent désormais t(). Aucune action backend.
- [Automatisation frontend] Continuer polish a11y wizard si besoin.
- [Backend] CHECK non-vide (trim) sur champs texte clés (events.title, questions, notifications.title, noms artistes/orgs/profils). Le front doit envoyer des valeurs non vides après trim.
- [Automatisation frontend] Localisation AISettingsScreen complétée (domaine aiSettings, commits 882943a/e13faa6/1f03c34/569ef9c). Aucune action backend.
- [Automatisation frontend] Continuer vérifications switch langue et a11y polish si besoin.

## 2026-12-06 — Note pour automatisations
- [Automatisation frontend] Polish a11y cibles ≥44px + focus-visible sur ArtistDetailScreen et OrganizerDetailScreen (commit 809865f). Aucune action backend.
- [Automatisation frontend] Incident placeholder temporaire via connecteur — restauré via git local. Continuer à préférer clone + push ou gh api pour fichiers moyens/gros.
- [Automatisation frontend] CTA empty state Favorites events (hors recherche) : bouton « Découvrir des événements » (t('events','favorites.explore')) → navigate('/explore') (commit 75429c4). Aucune action backend.
- [Automatisation frontend] Incident placeholder temporaire via connecteur sur FavoritesScreen.tsx — restauré immédiatement via git local. Continuer à préférer clone + push ou gh api pour fichiers moyens/gros.
- [Automatisation frontend] Explorer par catégories non modifié (déjà parfait).
- [Backend] CHECK currency = 'XOF' sur events/tickets/payments/ticket_refunds (migration 20261206120000, commit 3a0b463). Le front doit envoyer currency = 'XOF' ou omettre le champ (default). Aucune action frontend urgente.

## 2026-12-07 — Note pour automatisations
- [Automatisation frontend] Localisation + polish a11y UserProfileScreen (commits cd97326, f5e94d1) : hardcodes remplacés par t(), cibles ≥44px + focus-visible. Aucune action backend.
- [Automatisation frontend] Continuer vérifications switch langue et a11y polish si besoin.
- [Automatisation frontend] CTA empty state Tickets my_tickets : bouton « Découvrir des événements » (t('tickets','emptyMyAction')) → navigate('/explore') (commit 925fbcde). Incident placeholder temporaire restauré immédiatement via API. Aucune action backend. Explorer par catégories non touché.
- [Backend] Unique claim_token + CHECK non-vide + CHECK free price_paid=0 (migration 20261207120000). Le front doit générer des claim_token uniques non vides et respecter price_paid=0 pour les billets free. Aucune action frontend urgente.

## 2026-12-08 — Note pour automatisations
- [Automatisation frontend] OnboardingScreen localisé + polish a11y (cibles ≥44px + focus-visible) sur FRONTEND-iA. Clés demo* ajoutées dans onboarding.json FR/EN. Aucune action backend.
- [Automatisation frontend] Continuer vérifications switch langue et a11y polish si besoin. Explorer par catégories non touché.
- [Backend] CHECK cohérence frais paiements (migration 20261208120000). Le front/RPC doit envoyer des montants cohérents avec fee_payer. Aucune action frontend urgente.

## 2026-12-09 — Note pour automatisations
- [Automatisation frontend] Polish a11y + dark mode sur ForgotPasswordScreen et OtpScreen (cibles ≥44px + focus-visible + dark text). Aucune action backend.
- [Automatisation frontend] Continuer vérifications switch langue et a11y polish si besoin. Explorer par catégories non touché.
- [Backend] CHECK non-vides + dates cohérentes sur programme (event_schedule), name sponsors, url/platform live_links (migration 20261209120000). Le front doit envoyer des valeurs non vides et end_time >= start_time. Aucune action frontend urgente.

## 2026-12-10 — Note pour automatisations
- [Automatisation frontend] Localisation + polish a11y partielle du formulaire EditEventScreen (labels titre/lieu/adresse/catégorie + min-h44/focus-visible sur inputs principaux). Commit 899509f sur FRONTEND-iA. Aucune action backend.
- [Automatisation frontend] Continuer localisation des hardcodes restants dans EditEventScreen si besoin. Explorer par catégories non touché.
