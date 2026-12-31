# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Enforce that ticket_refunds with status 'rejected' require rejection_reason for auditability.

## Objectif
Améliorer la piste d'audit des remboursements : un remboursement rejeté doit avoir une raison de rejet.

## Progression
- Contrainte CHECK ticket_refunds_rejected_requires_reason ajoutée et appliquée en base (0 violations, table vide).
- Migration 20261231120000_enforce_refund_rejected_requires_reason versionnée sur FRONTEND-iA (commit 9d1f504).
- Vérifiée distante (contenu complet, taille ~450 o).

## Fichiers concernés
- supabase/migrations/20261231120000_enforce_refund_rejected_requires_reason.sql
- BACKEND_MEMORY.md

## Dernière action
2026-12-31 — Migration rejected refunds require rejection_reason appliquée et versionnée.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contrainte ticket_refunds_rejected_requires_reason présente en base. OK.
- Fichier migration distant vérifié (contenu complet). OK.
- Commit 9d1f504 dans l'historique. OK.

## Cartographie des données (domaine remboursements)
- Table ticket_refunds : status, rejection_reason. Cohérence renforcée (rejected ⇒ rejection_reason non NULL).

## Historique
- 2026-12-31 : CHECK rejected ⇒ rejection_reason IS NOT NULL sur ticket_refunds. Migration 20261231120000 appliquée et versionnée.
- 2026-12-30 : CHECK used ⇒ checked_in_by IS NOT NULL sur tickets. Migration 20261230120000 appliquée et versionnée.
- 2026-12-29 : CHECK cohérence reviewed_at ⇒ status in (approved, rejected, refunded) sur ticket_refunds. Migration 20261229120000 appliquée et versionnée.
- 2026-12-28 : CHECK cohérence completed_at ⇔ status = 'refunded' sur ticket_refunds. Migration 20261228120000 appliquée et versionnée.
- 2026-12-27 : CHECK cohérence confirmed_at ⇒ status = 'succeeded' sur payments. Migration 20261227120000 appliquée et versionnée.

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Billets : maintenir cohérence status='used' ↔ checked_in_at et checked_in_by.
- Paiements : maintenir cohérence confirmed_at ↔ status=succeeded.
- Remboursements : maintenir cohérence completed_at ↔ status=refunded, reviewed_at ↔ status review, et rejected ⇒ rejection_reason.
