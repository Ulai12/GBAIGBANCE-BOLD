-- Migration: enforce consistency between status and confirmed_at on payments
-- Applied 2026-12-27 on project lwwiolbofrqakvrdvbbj
-- Rollback:
--   ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_confirmed_at_requires_succeeded;

ALTER TABLE public.payments
  ADD CONSTRAINT payments_confirmed_at_requires_succeeded
  CHECK (confirmed_at IS NULL OR status = 'succeeded');
