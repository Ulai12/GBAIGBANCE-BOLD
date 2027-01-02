# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Enforce that paid tickets (price_paid > 0) require a non-null payment_id for auditability and Mobile Money reconciliation.

## Objectif
Renforcer la liaison billets ↔ paiements : tout billet payant doit pointer vers un enregistrement de paiement.

## Progression
- Contrainte CHECK tickets_paid_requires_payment_id ajoutée et appliquée en base (0 violations, table vide).
- Migration 20270102120000_enforce_paid_ticket_requires_payment versionnée sur FRONTEND-iA (commit bb199ac).
- Vérifiée distante (contenu complet, taille 632 o).

## Fichiers concernés
- supabase/migrations/20270102120000_enforce_paid_ticket_requires_payment.sql
- BACKEND_MEMORY.md

## Dernière action
2027-01-02 — Migration paid tickets require payment_id appliquée et versionnée.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contrainte tickets_paid_requires_payment_id présente en base. OK.
- Fichier migration distant vérifié (contenu complet, taille 632 o). OK.
- Commit bb199ac dans l'historique. OK.

## Cartographie des données (domaine billets/paiements)
- Table tickets : price_paid, payment_id. Cohérence renforcée (price_paid > 0 ⇒ payment_id non null).
- Table payments : status, provider, provider_ref. Cohérence déjà renforcée (succeeded + real provider ⇒ provider_ref non vide).

## Historique
- 2027-01-02 : CHECK paid tickets require payment_id sur tickets. Migration 20270102120000 appliquée et versionnée.
- 2027-01-01 : CHECK succeeded real provider ⇒ provider_ref non vide sur payments. Migration 20270101120000 appliquée et versionnée.
- 2026-12-31 : CHECK rejected ⇒ rejection_reason IS NOT NULL sur ticket_refunds. Migration 20261231120000 appliquée et versionnée.
- 2026-12-30 : CHECK used ⇒ checked_in_by IS NOT NULL sur tickets. Migration 20261230120000 appliquée et versionnée.
- 2026-12-29 : CHECK cohérence reviewed_at ⇒ status in (approved, rejected, refunded) sur ticket_refunds. Migration 20261229120000 appliquée et versionnée.
- 2026-12-28 : CHECK cohérence completed_at ⇔ status = 'refunded' sur ticket_refunds. Migration 20261228120000 appliquée et versionnée.

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Billets : maintenir cohérence status='used' ↔ checked_in_at et checked_in_by, et price_paid > 0 ⇒ payment_id.
- Paiements : maintenir cohérence confirmed_at ↔ status=succeeded, et succeeded + real provider ⇒ provider_ref.
- Remboursements : maintenir cohérence completed_at ↔ status=refunded, reviewed_at ↔ status review, et rejected ⇒ rejection_reason.
