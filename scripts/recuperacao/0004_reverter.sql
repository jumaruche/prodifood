-- Reverte somente o que a migration 0004 (reserva inteligente) criou. NÃO foi executado e exige aprovação.
-- Apaga os pedidos antecipados e os planejamentos de visita de todas as sessões.
-- A primeira medida de recuperação é voltar o código: ele funciona com ou sem estes objetos.
BEGIN;
DROP TABLE IF EXISTS "order_items";
DROP TABLE IF EXISTS "visit_plans";
DROP TYPE IF EXISTS "public"."payment_state";
DROP TYPE IF EXISTS "public"."prep_state";
DROP TYPE IF EXISTS "public"."transport_mode";
-- Remove também o registro da migration, para que ela possa ser reaplicada.
DELETE FROM drizzle.__drizzle_migrations WHERE created_at = 1796576582527;
COMMIT;
