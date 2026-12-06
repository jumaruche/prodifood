-- Reverte somente o que a 0005 criou. Nao executado; exige aprovacao explicita.
BEGIN;
ALTER TABLE "visit_plans" DROP COLUMN IF EXISTS "prep_planned_start_at";
DELETE FROM drizzle.__drizzle_migrations WHERE created_at = 1796578721034;
COMMIT;
