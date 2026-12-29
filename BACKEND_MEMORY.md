# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Enforce consistency reviewed_at ↔ review statuses on ticket_refunds.

## Objectif
Empêcher les états incohérents sur la revue des remboursements (reviewed_at présent sans status approved/rejected/refunded, ou inverse via contrainte existante).

## Progression
- Contrainte CHECK ajoutée et appliquée en base (0 violations, table vide).
- Migration 20261229120000_enforce_refund_reviewed_at_consistency versionnée sur FRONTEND-iA (commit aa94eaf).
- Vérifiée distante (taille 517 o, contenu complet).

## Fichiers concernés
- supabase/migrations/20261229120000_enforce_refund_reviewed_at_consistency.sql
- BACKEND_MEMORY.md

## Dernière action
2026-12-29 — Migration refund reviewed_at consistency appliquée et versionnée.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contrainte ticket_refunds_reviewed_at_requires_review_status présente en base. OK.
- Fichier migration distant vérifié (contenu complet, taille 517 o). OK.
- Commit aa94eaf dans l'historique. OK.

## Cartographie des données (domaine remboursements)
- Table ticket_refunds : status, completed_at, reviewed_at, montants XOF. Cohérence renforcée (reviewed_at + completed_at).

## Historique
- 2026-12-29 : CHECK cohérence reviewed_at ⇒ status in (approved, rejected, refunded) sur ticket_refunds. Migration 20261229120000 appliquée et versionnée.
- 2026-12-28 : CHECK cohérence completed_at ⇔ status = 'refunded' sur ticket_refunds. Migration 20261228120000 appliquée et versionnée.
- 2026-12-27 : CHECK cohérence confirmed_at ⇒ status = 'succeeded' sur payments. Migration 20261227120000 appliquée et versionnée.
- 2026-12-26 : CHECK cohérence claim billets (is_claimed true ⇒ claimed_at non NULL, et inverse). Migration 20261226120000 appliquée et versionnée.

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Billets claim : maintenir cohérence is_claimed ↔ claimed_at.
- Paiements : maintenir cohérence confirmed_at ↔ status=succeeded.
- Remboursements : maintenir cohérence completed_at ↔ status=refunded et reviewed_at ↔ status review.
