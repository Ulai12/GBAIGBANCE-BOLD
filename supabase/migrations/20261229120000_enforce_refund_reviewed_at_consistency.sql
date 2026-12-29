-- Enforce consistency: reviewed_at present only for review statuses
-- Complements ticket_refunds_reviewed_requires_reviewed_at (which requires reviewed_at when status in approved/rejected/refunded)

ALTER TABLE public.ticket_refunds
  ADD CONSTRAINT ticket_refunds_reviewed_at_requires_review_status
  CHECK (
    (reviewed_at IS NULL) OR
    (status IN ('approved', 'rejected', 'refunded'))
  );

-- Rollback:
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT ticket_refunds_reviewed_at_requires_review_status;
