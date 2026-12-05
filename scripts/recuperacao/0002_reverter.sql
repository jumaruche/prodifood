-- Recuperação da migration 0002 (Descobrir e Crescer). NÃO é executado automaticamente.
-- Remove somente os objetos criados pela 0002 e apaga interesses, experiências e reservas de
-- experiência. As tabelas anteriores e seus dados não são tocados. A versão publicada antes do
-- Incremento 2 funciona com ou sem estes objetos, então a primeira medida em caso de falha é
-- voltar o código; executar este arquivo exige aprovação explícita.
begin;
drop table if exists experience_bookings;
drop table if exists experience_allocations;
drop table if exists experiences;
drop table if exists interests;
drop table if exists demand_signals;
drop table if exists producers;
drop type if exists booking_status;
drop type if exists booking_origin;
drop type if exists experience_status;
drop type if exists experience_origin;
delete from drizzle.__drizzle_migrations
  where id = (select max(id) from drizzle.__drizzle_migrations);
commit;
