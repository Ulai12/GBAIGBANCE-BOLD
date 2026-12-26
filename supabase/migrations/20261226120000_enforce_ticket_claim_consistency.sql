-- Migration: enforce consistency between is_claimed and claimed_at on tickets
-- Applied 2026-12-26 on project lwwiolbofrqakvrdvbbj
-- Rollback:
--   ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_claimed_requires_claimed_at;
--   ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_claimed_at_requires_claimed;

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_claimed_requires_claimed_at
  CHECK (NOT is_claimed OR claimed_at IS NOT NULL);

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_claimed_at_requires_claimed
  CHECK (claimed_at IS NULL OR is_claimed = true);
