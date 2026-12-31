-- Enforce that rejected refunds must have a rejection_reason for auditability.
-- Verified 0 violations before application (table empty).

ALTER TABLE public.ticket_refunds
  ADD CONSTRAINT ticket_refunds_rejected_requires_reason
  CHECK (status <> 'rejected' OR rejection_reason IS NOT NULL);

-- Rollback:
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT ticket_refunds_rejected_requires_reason;
