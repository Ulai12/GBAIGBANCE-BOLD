-- Migration: enforce that tickets with status 'used' must have checked_in_by set.
-- Improves audit trail for check-ins.
-- Rollback:
-- ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_used_requires_checked_in_by;

ALTER TABLE public.tickets
ADD CONSTRAINT tickets_used_requires_checked_in_by
CHECK ((status <> 'used') OR (checked_in_by IS NOT NULL));
