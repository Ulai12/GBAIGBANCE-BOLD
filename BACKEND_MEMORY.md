# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Enforce that tickets with status 'used' require checked_in_by for auditability.

## Objectif
Améliorer la piste d'audit des check-ins : un billet utilisé doit avoir l'identifiant de la personne qui a validé le QR.

## Progression
- Contrainte CHECK tickets_used_requires_checked_in_by ajoutée et appliquée en base (0 violations, table vide).
- Migration 20261230120000_enforce_ticket_used_requires_checked_in_by versionnée sur FRONTEND-iA (commit b8a17bef).
- Vérifiée distante (taille 366 o, contenu complet).

## Fichiers concernés
- supabase/migrations/20261230120000_enforce_ticket_used_requires_checked_in_by.sql
- BACKEND_MEMORY.md

## Dernière action
2026-12-30 — Migration used tickets require checked_in_by appliquée et versionnée.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contrainte tickets_used_requires_checked_in_by présente en base. OK.
- Fichier migration distant vérifié (contenu complet, taille 366 o). OK.
- Commit b8a17bef dans l'historique. OK.

## Cartographie des données (domaine billets)
- Table tickets : status, checked_in_at, checked_in_by. Cohérence renforcée (used ⇒ checked_in_by non NULL).

## Historique
- 2026-12-30 : CHECK used ⇒ checked_in_by IS NOT NULL sur tickets. Migration 20261230120000 appliquée et versionnée.
- 2026-12-29 : CHECK cohérence reviewed_at ⇒ status in (approved, rejected, refunded) sur ticket_refunds. Migration 20261229120000 appliquée et versionnée.
- 2026-12-28 : CHECK cohérence completed_at ⇔ status = 'refunded' sur ticket_refunds. Migration 20261228120000 appliquée et versionnée.
- 2026-12-27 : CHECK cohérence confirmed_at ⇒ status = 'succeeded' sur payments. Migration 20261227120000 appliquée et versionnée.

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Billets : maintenir cohérence status='used' ↔ checked_in_at et checked_in_by.
- Paiements : maintenir cohérence confirmed_at ↔ status=succeeded.
- Remboursements : maintenir cohérence completed_at ↔ status=refunded et reviewed_at ↔ status review.
