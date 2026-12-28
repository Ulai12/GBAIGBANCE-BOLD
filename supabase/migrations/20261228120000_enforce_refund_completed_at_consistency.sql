-- Enforce consistency: completed_at set exactly when status = 'refunded'
-- Safe: 0 violations verified before apply (table empty).

ALTER TABLE public.ticket_refunds
ADD CONSTRAINT ticket_refunds_completed_at_consistency
CHECK (
  (completed_at IS NULL AND status <> 'refunded') OR
  (completed_at IS NOT NULL AND status = 'refunded')
);

-- Rollback:
-- ALTER TABLE public.ticket_refunds DROP CONSTRAINT ticket_refunds_completed_at_consistency;
