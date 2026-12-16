-- Migration: enforce non-empty identifiers for payments and tickets when present
-- Idempotency key and provider_ref must be non-empty if set (critical for payments)
-- QR code must be non-empty if set (critical for ticket validation)

ALTER TABLE public.payments
  ADD CONSTRAINT payments_idempotency_key_not_empty_if_present
  CHECK (idempotency_key IS NULL OR length(TRIM(BOTH FROM idempotency_key)) > 0);

ALTER TABLE public.payments
  ADD CONSTRAINT payments_provider_ref_not_empty_if_present
  CHECK (provider_ref IS NULL OR length(TRIM(BOTH FROM provider_ref)) > 0);

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_qr_code_not_empty_if_present
  CHECK (qr_code IS NULL OR length(TRIM(BOTH FROM qr_code)) > 0);

-- Rollback:
-- ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_idempotency_key_not_empty_if_present;
-- ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_provider_ref_not_empty_if_present;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_qr_code_not_empty_if_present;
