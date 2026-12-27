# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Enforce consistency confirmed_at ↔ status=succeeded on payments.

## Objectif
Empêcher les états incohérents sur la confirmation des paiements (confirmed_at présent sans status succeeded).

## Progression
- Contrainte CHECK ajoutée et appliquée en base (0 violations, table vide).
- Migration 20261227120000_enforce_payment_confirmed_at_consistency versionnée sur FRONTEND-iA (commit 9ede070d).
- Vérifiée distante (taille 389 o, contenu complet).

## Fichiers concernés
- supabase/migrations/20261227120000_enforce_payment_confirmed_at_consistency.sql
- BACKEND_MEMORY.md

## Dernière action
2026-12-27 — Migration payment confirmed_at consistency appliquée et versionnée.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contrainte payments_confirmed_at_requires_succeeded présente en base. OK.
- Fichier migration distant vérifié (contenu complet, taille 389 o). OK.
- Commit 9ede070d dans l'historique. OK.

## Cartographie des données (domaine paiements)
- Table payments : status, confirmed_at, montants XOF entiers, fee_payer, etc. Cohérence renforcée.

## Historique
- 2026-12-27 : CHECK cohérence confirmed_at ⇒ status = 'succeeded' sur payments. Migration 20261227120000 appliquée et versionnée.
- 2026-12-26 : CHECK cohérence claim billets (is_claimed true ⇒ claimed_at non NULL, et inverse). Migration 20261226120000 appliquée et versionnée.
- 2026-12-24 : Fix search_path sur is_non_empty_trimmed_text_array.

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Billets claim : maintenir cohérence is_claimed ↔ claimed_at.
- Paiements : maintenir cohérence confirmed_at ↔ status=succeeded.
