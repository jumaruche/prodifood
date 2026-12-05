# PRD — iFood Comer Fora — MVP 1.0
Data: 04/12/2026. Escopo de referência após a candidata pedir inclusão de Go e autorizar avançar. Proposta independente, dados sintéticos, sem integração oficial. Pesquisa primária e validação comercial pendentes. Nome oficial da proposta: iFood Comer Fora.

## Objetivo
Criar, capturar e otimizar demanda presencial. Dois ambientes (consumidor e restaurante), dados compartilhados; produtores pré-cadastrados, sem portal próprio. São Paulo como recorte. Requisitos de referência: briefing pp. 6–8; entrega pública funcional até 07/12, construção individual, dados persistidos, IA com propósito, slide de prompts/APIs/riscos, demo de 8 minutos. Não usar dados pessoais reais ou internos.

## Discover
- DIS-01 P0: intenção em linguagem natural; LLM extrai ocasião, interesses e termos de busca em JSON validado. Campos explícitos prevalecem; usuário confirma ambiguidades.
- DIS-02 P0: região, orçamento por pessoa, data/horário, quantidade de pessoas; filtros obrigatórios determinísticos.
- DIS-03/04 P0: recomendações por intenção e contexto de viagem usando tags cadastradas; sem GPS ou itinerário.
- DIS-05/06 P0: catálogo de restaurantes e experiências publicadas, preço, disponibilidade, detalhes; explicação fundamentada.
- DIS-07 P0: interesse não atendido persistido apenas mediante confirmação, deduplicado por perfil demo e critérios; demanda agregada não equivale a venda.
- DIS-08/09 P1: surpresa e passaporte; só após P0.
Aceite: busca dentro do orçamento e região retorna apenas registros compatíveis; sem resultados, permite registrar interesse; após recarregar, registro permanece e aparece na agregação. Restrições alimentares declaradas são filtros de dados cadastrados, não garantia de segurança alimentar.

## Growth
- GRO-01 P0: painel de ocupação sintética por faixa horária; capacidade e reservas existentes; sem previsão externa.
- GRO-02 P0: demanda agregada por região, interesse, orçamento e horário, com contagens calculadas por código.
- GRO-03 P0: matching de produtor por atividade, região, disponibilidade, capacidade e responsabilidade por materiais; dados simulados.
- GRO-04 P0: IA gera proposta estruturada apenas com candidatos e dados validados; mostra justificativa, limitações e alternativa inviável.
- GRO-05 P0: simulador determinístico; receita = preço * participantes; contribuição estimada = receita - custos variáveis - cachê fixo - taxa hipotética - outros custos incrementais informados. Mínimo = teto(custos fixos / contribuição unitária positiva); inviável quando contribuição unitária <=0 ou mínimo > capacidade. Não chamar de lucro líquido. Produtor fornece materiais; custos não duplicados.
- GRO-06 P0: parceiro revisa e publica; valida capacidade, conflito de horários, produtor, preço, mínimo e disponibilidade; catálogo atualizado; reserva pendente até mínimo, confirmado ao atingir mínimo; prazo de confirmação e cancelamento de evento explícitos, sem pagamentos reais. Não reduzir status automaticamente após cancelamento sem regra: reavaliar mínimo antes do prazo, depois sinalizar parceiro.
Aceite: interesse registrado muda contagem; proposta válida pode ser publicada e encontrada; inviável não publica; estoque de vagas protegido atomicamente.

## Go
- GO-01 P0: reserva comum ou de experiência, data, hora, pessoas; experiências com menu fixo não exigem pré-pedido. Reserva comum usa capacidade sintética por slot.
- GO-02 P0: cardápio sintético com preço, disponibilidade e minutos de preparo; pré-pedido opcional persistido, quantidade positiva, preço snapshot no servidor.
- GO-03 P0: planejamento de transporte simulado com duração e custo explicitamente fictícios; saída sugerida = horário reservado - duração; chegada prevista = horário reservado + atraso. Não pedir endereço pessoal.
- GO-04 P0: início sugerido = chegada prevista - duração de preparo; MVP assume pratos em paralelo e capacidade validada pelo parceiro; não garante comida pronta.
- GO-05 P0: painel cozinha com aguardando, preparando, pronto, entregue/cancelado; início exige confirmação do parceiro, não automático; atraso antes do início recalcula, após início gera alerta. Alteração/cancelamento antes do início; após início requer tratamento pelo parceiro. Reserva cancelada devolve capacidade uma única vez.
- GO-06 P1: link Uber opcional, destino demo, sem corrida real; P2 agendamento/rastreamento real, pagamentos e integração de cozinha.
Aceite: reservar, selecionar itens, persistir, recalcular atraso, atualizar estados no parceiro e visualizar no consumidor. Impedir overbooking e pedidos indisponíveis. Preços/capacidade validados no servidor.

## Dados e segurança
Entidades: sessões demo, restaurantes, slots, histórico ocupação, produtores, interesses, experiências, reservas, cardápio, pedidos/itens, eventos de telemetria e execuções IA. IDs sintéticos; isolamento por sessão ou workspace demo compartilhado explicitamente entre papéis, sem acesso cruzado indevido. Transações para capacidade/cancelamento; chaves somente servidor; limites de chamadas e validação de entrada/saída. Não enviar dados pessoais à IA. Fallback explícito de filtros e templates quando IA falhar; não simular sucesso de API. Log de versão do prompt, latência, status e violações sem segredos.

## Métricas
North Star futura: consumidores únicos com experiência presencial concluída no mês (proxy própria). MVP mede reservas e entregas/check-in apenas se registrados; não equivale a impacto real. Funil busca→interesse→publicação→reserva; ocupação e contribuição estimadas; tempo chegada→serviço se timestamps registrados; guardrails cancelamentos, desperdício, violações, esforço operacional. Piloto futuro com comparação e controle de canibalização.

## Definition of done
Link em janela anônima; dados persistem; fluxo Discover→Growth→publicação→reserva e Go→cozinha→atraso funcionam; testes de filtros, preço, margem, capacidade concorrente, cancelamento, falha IA e segurança; dados simulados identificados; slide prompts/APIs/riscos e demo em 8 minutos.

## Plano de entrega e cortes
Incremento 1: dados, catálogo, reserva. Incremento 2: intenção, demanda, Growth, publicação. Incremento 3: pré-pedido, ETA simulado, cozinha. Incremento 4: testes, publicação e documentação. P1 somente após P0. Se prazo ameaçado, cortar gamificação, link externo, gráficos sofisticados, notificações e automações de fundo; manter ciclo principal e Go mínimo. Match coletivo, fidelidade delivery, portal produtor, laboratório completo e APIs reais de transporte ficam fora. Nenhum teste executado ou código entregue nesta etapa.
