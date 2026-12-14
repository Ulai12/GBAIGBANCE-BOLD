-- Migration: 20261214120000_enforce_ticket_checkin_and_payment_confirmation_consistency
-- Enforce lifecycle consistency for tickets (check-in), payments (confirmation) and refunds (review).
-- Tables are empty (verified), so no data violation possible.
--
-- Rollback:
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_used_requires_checked_in_at;
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_checked_in_requires_used_status;
-- ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_succeeded_requires_confirmed_at;
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT IF EXISTS ticket_refunds_reviewed_requires_reviewed_at;

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_used_requires_checked_in_at
  CHECK ((status <> 'used') OR (checked_in_at IS NOT NULL));

ALTER TABLE public.tickets
  ADD CONSTRAINT tickets_checked_in_requires_used_status
  CHECK ((checked_in_at IS NULL) OR (status = 'used'));

ALTER TABLE public.payments
  ADD CONSTRAINT payments_succeeded_requires_confirmed_at
  CHECK ((status <> 'succeeded') OR (confirmed_at IS NOT NULL));

ALTER TABLE public.ticket_refunds
  ADD CONSTRAINT ticket_refunds_reviewed_requires_reviewed_at
  CHECK ((status NOT IN ('approved', 'rejected', 'refunded')) OR (reviewed_at IS NOT NULL));
