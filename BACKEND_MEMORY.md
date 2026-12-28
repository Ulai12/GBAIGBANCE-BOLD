# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Enforce consistency completed_at ↔ status=refunded on ticket_refunds.

## Objectif
Empêcher les états incohérents sur la complétion des remboursements (completed_at présent sans status refunded, ou inverse).

## Progression
- Contrainte CHECK ajoutée et appliquée en base (0 violations, table vide).
- Migration 20261228120000_enforce_refund_completed_at_consistency versionnée sur FRONTEND-iA (commit 1b33da3).
- Vérifiée distante (taille 448 o, contenu complet).

## Fichiers concernés
- supabase/migrations/20261228120000_enforce_refund_completed_at_consistency.sql
- BACKEND_MEMORY.md

## Dernière action
2026-12-28 — Migration refund completed_at consistency appliquée et versionnée.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contrainte ticket_refunds_completed_at_consistency présente en base. OK.
- Fichier migration distant vérifié (contenu complet, taille 448 o). OK.
- Commit 1b33da3 dans l'historique. OK.

## Cartographie des données (domaine remboursements)
- Table ticket_refunds : status, completed_at, reviewed_at, montants XOF. Cohérence renforcée.

## Historique
- 2026-12-28 : CHECK cohérence completed_at ⇔ status = 'refunded' sur ticket_refunds. Migration 20261228120000 appliquée et versionnée.
- 2026-12-27 : CHECK cohérence confirmed_at ⇒ status = 'succeeded' sur payments. Migration 20261227120000 appliquée et versionnée.
- 2026-12-26 : CHECK cohérence claim billets (is_claimed true ⇒ claimed_at non NULL, et inverse). Migration 20261226120000 appliquée et versionnée.

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Billets claim : maintenir cohérence is_claimed ↔ claimed_at.
- Paiements : maintenir cohérence confirmed_at ↔ status=succeeded.
- Remboursements : maintenir cohérence completed_at ↔ status=refunded.
