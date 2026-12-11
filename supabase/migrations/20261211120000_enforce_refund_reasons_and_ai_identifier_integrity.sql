-- Migration: 20261211120000_enforce_refund_reasons_and_ai_identifier_integrity
-- Applied on Supabase project lwwiolbofrqakvrdvbbj
-- Ensures refund reason texts are non-empty when present, and AI rate limit identifiers are non-empty.
-- Safe: 0 rows in both tables at application time.

ALTER TABLE public.ticket_refunds
  ADD CONSTRAINT ticket_refunds_reason_details_not_empty
  CHECK (reason_details IS NULL OR length(TRIM(reason_details)) > 0);

ALTER TABLE public.ticket_refunds
  ADD CONSTRAINT ticket_refunds_rejection_reason_not_empty
  CHECK (rejection_reason IS NULL OR length(TRIM(rejection_reason)) > 0);

ALTER TABLE public.ai_rate_limits
  ADD CONSTRAINT ai_rate_limits_identifier_not_empty
  CHECK (length(TRIM(identifier)) > 0);

-- Rollback:
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT IF EXISTS ticket_refunds_reason_details_not_empty;
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT IF EXISTS ticket_refunds_rejection_reason_not_empty;
-- ALTER TABLE public.ai_rate_limits DROP CONSTRAINT IF EXISTS ai_rate_limits_identifier_not_empty;
