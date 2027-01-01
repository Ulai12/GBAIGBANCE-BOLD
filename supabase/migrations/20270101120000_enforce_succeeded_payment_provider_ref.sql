-- Enforce that succeeded payments with real providers (not free/manual) have a non-empty provider_ref.
-- Improves auditability and reconciliation for Mobile Money / card payments.
-- Table is empty: 0 violations verified before applying.

ALTER TABLE public.payments
ADD CONSTRAINT payments_succeeded_real_provider_requires_provider_ref
CHECK (
  status <> 'succeeded'
  OR provider IN ('free', 'manual')
  OR (provider_ref IS NOT NULL AND length(TRIM(BOTH FROM provider_ref)) > 0)
);

-- Rollback:
-- ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_succeeded_real_provider_requires_provider_ref;
