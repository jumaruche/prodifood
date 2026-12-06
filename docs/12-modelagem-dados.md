# Modelagem de dados — Comer Fora
> **Estado final (06/12/2026):** 17 tabelas e 6 migrations aplicadas (`0000` a `0005`). Tabelas acrescentadas depois deste documento: `ai_budget`, `ai_calls`, `ai_proposals` (IA, migration `0003`), `visit_plans` e `order_items` (Go, `0004`), e a coluna `visit_plans.prep_planned_start_at` (`0005`). Detalhes em [docs/20](20-incremento-3.md), [docs/22](22-incremento-4.md) e [docs/23](23-entrega-final.md).

04/12/2026. Proposta de schema PostgreSQL/Neon, ainda não implementada. Candidata confirmou preparação inicial da Vercel/GitHub; provisionamento e deploy não verificados. PRD 09 e UX 10 orientam a modelagem.

## Revisão 1.2 — 05/12/2026 (proposta, não executada)
Estado do banco: migrations 0000 e 0001 aplicadas; nada abaixo desta nota foi criado. Mudanças previstas para os Incrementos 2 e 4, com cuidados de transação, em docs/17: `demand_baseline` (demanda sintética global, fora de `consumers`), disponibilidade de produtor por recorrência semanal (em vez de datas fixas), experiência com duração alocada em todas as faixas sobrepostas e estado de pagamento simulado no pedido. O trecho "Sem pagamento" de Integridade segue válido para pagamento real.

## Revisão 1.1 — 04/12/2026 (prevalece sobre o texto abaixo)
- experiences: substituir fixed_cost_cents e variable_cost_cents por food_cost_cents_per_person, material_cost_cents_per_person, producer_fee_cents, other_fixed_cost_cents e fee_bps; taxa por participante arredondada para cima em centavos (decisão técnica, conservadora). Registrar a origem em demanda (grupo de interesses) para a métrica de Growth.
- interests: dedupe_key formada só por campos estruturados e tags de vocabulário controlado.
- restaurant_slots: kitchen_limit em pratos por faixa horária; vagas alocadas a experiências distintas das reservadas.
- reservations: delay_minutes (movido de journeys), arrived_at e completed_at. orders: prep_minutes_snapshot é o maior tempo entre os itens; estado `scheduled` corresponde a "aguardando" na interface.
- reviews (nova): reservation_id unique, rating, created_at; sem texto livre.
- orders apenas para reservas sem experience_id.
- experiences: cancelamento no prazo abaixo do mínimo aprovado; acrescentar partner_alert para sinalizar o parceiro.
- Implementado até agora: apenas workspaces (migration drizzle/0000), aplicada no Neon em 05/12. A migration 0001 (Incremento 1) acrescentou consumers, restaurants, menu_items, restaurant_slots (com base_booked para a ocupação sintética e reserved_seats) e reservations; detalhes em docs/15.

## Convenções
UUID, timestamps timestamptz, timezone de exibição America/Sao_Paulo, dinheiro em centavos inteiros BRL, quantidades inteiras positivas. Workspace demo identificado por token opaco em cookie HttpOnly, validado no servidor; ambos os papéis compartilham apenas seu workspace. FKs compostas com workspace_id quando dados mutáveis; catálogo base sintético pode ser somente leitura e compartilhado. Nenhum nome, endereço, contato ou GPS pessoal real.

## Entidades propostas (PK id; workspace_id nas entidades mutáveis)
- workspaces: id, created_at, expires_at; token armazenado como hash.
- consumers: id, workspace_id, alias sintético, interests/tags.
- restaurants: id, name, neighborhood, city, cuisine, tags, description, price_per_person_cents, amenities, synthetic.
- restaurant_slots: id, workspace_id, restaurant_id, starts_at, ends_at, capacity, allocated_seats, kitchen_limit; unicidade por workspace/restaurante/faixa; não sobrepor slots de um mesmo restaurante no MVP.
- occupancy_history: restaurant_id, weekday, hour, date, capacity, occupied; dados históricos sintéticos, não previsão.
- menu_items: restaurant_id, name, price_cents, prep_minutes, available, tags.
- producers: id, alias comercial fictício, activity_tags, neighborhoods, max_people, fixed_fee_cents, material_cost_cents_per_person, provides_materials.
- producer_availability: producer_id, starts_at, ends_at.
- interests: workspace_id, consumer_id, normalized_intent, tags, neighborhood, budget_cents, desired_slot/date, party_size, confirmed_at, dedupe_key; unique(workspace_id,consumer_id,dedupe_key).
- experiences: workspace_id, restaurant_slot_id, producer_id, title, description, tags, price_cents, capacity, min_participants, deadline, fixed_cost_cents, variable_cost_cents, fee_bps, status (draft/published/confirmed/cancelled/completed), ai_execution_id. Validação de conflito de produtor no workspace.
- reservations: workspace_id, consumer_id, restaurant_slot_id, experience_id nullable, party_size, status (pending/confirmed/cancelled/completed), price_snapshot_cents, idempotency_key, timestamps. Reserva de experiência consome vagas do evento, já alocadas no slot ao publicar, sem dupla contagem.
- orders: workspace_id, reservation_id unique, status (scheduled/preparing/ready/served/cancelled), suggested_start_at, actual_start_at, ready_at, served_at, prep_minutes_snapshot, alert.
- order_items: order_id, menu_item_id, quantity, price_cents_snapshot, prep_minutes_snapshot.
- journeys: reservation_id unique, simulated=true, duration_minutes, estimated_cost_cents, delay_minutes, departure_at, eta_at, arrival_at nullable.
- analytics_events: workspace_id, event_type, entity_id, timestamp, metadata allowlist; sem texto pessoal livre.
- ai_executions: workspace_id, purpose, prompt_version, provider/model, status, latency_ms, token_count nullable, validation_result, error_category; sem segredos nem prompts contendo dados pessoais.

## Integridade e transações
Reserva comum: UPDATE condicional de capacidade do slot e INSERT reserva na mesma transação. Publicação de experiência aloca capacidade do slot e valida conflitos do produtor. Reserva de experiência bloqueia registro do evento e verifica soma de participantes ativos antes de inserir; confirma ao atingir mínimo. Cancelamento idempotente; liberar vaga uma vez, não liberar capacidade do slot de evento a cada cancelamento individual. Após prazo, reavaliar pendentes ao consultar/operar (sem worker obrigatório); cancelar evento abaixo do mínimo e liberar alocação uma vez. Após confirmação e antes do prazo, queda abaixo do mínimo volta a pendente; após prazo sinalizar parceiro. Bloquear mutações incompatíveis e validar prazo/estado no servidor. Testar concorrência real no banco. Sem pagamento.
Pré-pedido: validar restaurante, disponibilidade, quantidades, capacidade de cozinha, preço snapshot. Antes de preparar, atraso recalcula horário; depois, preserva início real e gera alerta. Transições de estado autorizadas no servidor.

## Seed proposto
15 restaurantes, 6 bairros, 20 produtores, 100 perfis fictícios, 300 interesses, 120 pratos, 20 experiências, 30 dias de ocupação, 200 reservas históricas. Quantidades alvo ajustáveis; priorizar seed mínimo coerente e determinístico, com casos limite. Seed idempotente, datas futuras relativas ao momento de criação do workspace; histórico anterior separado. Não usar nomes de pessoas/estabelecimentos reais nem inventar resultados de negócio.

## Próximos passos
Implementar migrations e seed versionados após configurar projeto Next.js e Neon. Validar transações e isolamento. Provedor LLM pendente. Nenhum código, banco ou teste executado neste registro. Se prazo apertar, reduzir volume de seed e consolidar telas, não remover integridade.

## Revisão 1.3 — 05/12/2026 (proposta, sem migration)
- Reserva (Incremento 4): modo de transporte, saída escolhida, opção, duração e custo hipotéticos, indicação de agendamento simulado e chegada prevista. Sem endereço ou localização pessoal.
- Pagamento simulado: não se aplica, pago, estornado, estorno em avaliação e, se aprovados os estados do protótipo, estorno aprovado ou recusado.
- Experiências iniciais (Incremento 2): participantes sintéticos de base, separados das reservas da sessão, como `baseBooked` nas mesas; datas e prazos relativos à criação da sessão, para não vencerem durante a avaliação.

## Estado implementado (06/12/2026, Incrementos 0 a 5)
Fonte da verdade: `src/db/schema.ts` e `drizzle/` (7 migrations, `0000` a `0006`). 21 tabelas; o desenho acima é o registro da proposta original e foi ajustado na implementação. Todo dado de sessão tem `workspace_id` e nenhuma consulta cruza sessões; valores em centavos.
- **Base:** `workspaces`, `consumers`, `restaurants`, `menu_items`, `restaurant_slots`, `reservations`.
- **Crescer:** `producers` (base sintética com `workspace_id` nulo; produtor da sessão, um por sessão, com índice parcial único, `material_cost_cents`, `fee_cents`, `supplies_materials`), `demand_signals`, `interests`, `experiences`, `experience_allocations`, `experience_bookings`.
- **IA:** `ai_budget` (livro-razão global em nanodólares), `ai_calls` (telemetria sem texto do usuário), `ai_proposals` (texto guardado e reaproveitado por impressão digital da entrada).
- **Go:** `visit_plans` (um por reserva de mesa; planejamento original, atualizado, vigente e registro efetivo; pagamento e transporte simulados) e `order_items`.
- **Incremento 5 (migration `0006`, aditiva):** `producer_invitations` (convite por oportunidade e produtor; estados enviado, visto, interessado, recusado, ajuste solicitado, expirado, substituído; validade; um convite ativo por oportunidade e produtor), `experience_proposals` (estados aguardando restaurante, reaprovação do produtor, aguardando produtor, publicada, recusada pelo restaurante ou pelo produtor, bloqueada, expirada; `terms_version`, `content`, `ai_proposal_id`, `block_reason`; uma proposta viva por oportunidade; publicação idempotente), `notifications` (deduplicação por sessão e chave; público consumidor ou produtor; lida ou não) e `radar_settings` (ligado, região e hora simuladas). Reversão não executada: `scripts/recuperacao/0006_reverter.sql`.
- Não foi criada a coluna `variable_cost_cents`: o custo variável por participante é o `material_cost_cents` já existente, tratado como reembolso (repasse de custo), contado uma única vez.
