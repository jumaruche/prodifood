-- Reverte somente o que a 0006 criou. Nao executado; exige aprovacao explicita.
-- Perde convites, propostas, notificacoes e ajustes do Radar; produtores cadastrados em sessoes sao removidos antes.
BEGIN;
DROP TABLE IF EXISTS "radar_settings";
DROP TABLE IF EXISTS "notifications";
DROP TABLE IF EXISTS "experience_proposals";
DROP TABLE IF EXISTS "producer_invitations";
DELETE FROM "experiences" WHERE "producer_id" IN (SELECT "id" FROM "producers" WHERE "workspace_id" IS NOT NULL);
DELETE FROM "producers" WHERE "workspace_id" IS NOT NULL;
DROP INDEX IF EXISTS "producers_um_por_sessao";
ALTER TABLE "producers" DROP CONSTRAINT IF EXISTS "producers_workspace_id_workspaces_id_fk";
ALTER TABLE "producers" DROP COLUMN IF EXISTS "workspace_id";
ALTER TABLE "producers" DROP COLUMN IF EXISTS "description";
ALTER TABLE "producers" DROP COLUMN IF EXISTS "capacity_min";
ALTER TABLE "producers" DROP COLUMN IF EXISTS "duration_min";
ALTER TABLE "producers" DROP COLUMN IF EXISTS "infrastructure";
ALTER TABLE "producers" DROP COLUMN IF EXISTS "accepts_proposals";
ALTER TABLE "producers" DROP COLUMN IF EXISTS "updated_at";
DELETE FROM drizzle.__drizzle_migrations WHERE created_at = 1796584379995;
COMMIT;
