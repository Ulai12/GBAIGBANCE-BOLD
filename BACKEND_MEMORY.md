# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Enforce that succeeded payments with real providers require a non-empty provider_ref for auditability and reconciliation.

## Objectif
Améliorer la piste d'audit des paiements Mobile Money / carte : un paiement réussi (status=succeeded) avec un provider réel doit avoir une référence opérateur (provider_ref).

## Progression
- Contrainte CHECK payments_succeeded_real_provider_requires_provider_ref ajoutée et appliquée en base (0 violations, table vide).
- Migration 20270101120000_enforce_succeeded_payment_provider_ref versionnée sur FRONTEND-iA (commit 10835e0).
- Vérifiée distante (contenu complet, taille 614 o).

## Fichiers concernés
- supabase/migrations/20270101120000_enforce_succeeded_payment_provider_ref.sql
- BACKEND_MEMORY.md

## Dernière action
2027-01-01 — Migration succeeded real-provider payments require provider_ref appliquée et versionnée.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contrainte payments_succeeded_real_provider_requires_provider_ref présente en base. OK.
- Fichier migration distant vérifié (contenu complet, taille 614 o). OK.
- Commit 10835e0 dans l'historique. OK.

## Cartographie des données (domaine paiements)
- Table payments : status, provider, provider_ref. Cohérence renforcée (succeeded + real provider ⇒ provider_ref non vide).

## Historique
- 2027-01-01 : CHECK succeeded real provider ⇒ provider_ref non vide sur payments. Migration 20270101120000 appliquée et versionnée.
- 2026-12-31 : CHECK rejected ⇒ rejection_reason IS NOT NULL sur ticket_refunds. Migration 20261231120000 appliquée et versionnée.
- 2026-12-30 : CHECK used ⇒ checked_in_by IS NOT NULL sur tickets. Migration 20261230120000 appliquée et versionnée.
- 2026-12-29 : CHECK cohérence reviewed_at ⇒ status in (approved, rejected, refunded) sur ticket_refunds. Migration 20261229120000 appliquée et versionnée.
- 2026-12-28 : CHECK cohérence completed_at ⇔ status = 'refunded' sur ticket_refunds. Migration 20261228120000 appliquée et versionnée.

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Billets : maintenir cohérence status='used' ↔ checked_in_at et checked_in_by.
- Paiements : maintenir cohérence confirmed_at ↔ status=succeeded, et succeeded + real provider ⇒ provider_ref.
- Remboursements : maintenir cohérence completed_at ↔ status=refunded, reviewed_at ↔ status review, et rejected ⇒ rejection_reason.
