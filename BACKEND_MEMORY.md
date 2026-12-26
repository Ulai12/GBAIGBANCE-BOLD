# BACKEND_MEMORY.md

Branche : FRONTEND-iA.
Projet Supabase : lwwiolbofrqakvrdvbbj (ACTIVE_HEALTHY)

## Tâche active
Enforce consistency is_claimed ↔ claimed_at on tickets (gift claim integrity).

## Objectif
Empêcher les états incohérents sur le claim des billets cadeaux (is_claimed true sans date, ou date sans flag).

## Progression
- Contraintes CHECK ajoutées et appliquées en base (0 violations, table vide).
- Migration 20261226120000_enforce_ticket_claim_consistency versionnée sur FRONTEND-iA (commit 24c5dcc4).
- Vérifiée distante (taille 601 o, contenu complet).

## Fichiers concernés
- supabase/migrations/20261226120000_enforce_ticket_claim_consistency.sql
- BACKEND_MEMORY.md

## Dernière action
2026-12-26 — Migration claim consistency appliquée et versionnée. Incident troncature temporaire sur ce fichier restauré.

## Prochaine étape
- [Propriétaire] Tester un like / follow non-démo et observer le compteur.
- Confirmer proxy Vercel AI et secret PAYMENT_WEBHOOK_SECRET.
- Décider si profiles doit avoir des compteurs (A VALIDER).
- pg_net ne supporte pas SET SCHEMA (warning advisor restant).

## Vérifications
- Migration appliquée (success). OK.
- Contraintes tickets_claimed_* présentes en base. OK.
- Fichier migration distant vérifié (contenu complet, taille 601 o). OK.
- Commit 24c5dcc4 dans l'historique. OK.

## Cartographie des données (domaine social)
[... contenu précédent conservé dans historique ...]

## Historique
- 2026-12-26 : CHECK cohérence claim billets (is_claimed true ⇒ claimed_at non NULL, et inverse). Migration 20261226120000 appliquée et versionnée.
- 2026-12-24 : Fix search_path sur is_non_empty_trimmed_text_array.

## Pour les autres automatisations
- Branche unique FRONTEND-iA.
- Billets claim : maintenir cohérence is_claimed ↔ claimed_at.
