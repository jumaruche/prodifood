# PRD — iFood Comer Fora — MVP 1.3
Versão 1.0: 04/12/2026. Versão 1.1: 04/12/2026, após revisão crítica e decisões do Prompt 02 (ver docs/03-decisoes.md). Referência principal do MVP. Proposta conceitual independente, dados sintéticos, sem integração oficial. Pesquisa primária e validação comercial pendentes. Nome oficial da proposta: iFood Comer Fora.

## Revisão 1.7 — 06/12/2026 (estado final; prevalece sobre as anteriores)
Incrementos 0 a 5 implementados, integrados na `main` (merge `1707c89`) e validados em produção em https://prodifood.vercel.app (docs/23 e docs/26). Atendidos todos os itens P0 da revisão 1.6, inclusive a jornada completa consumidor → produtor → restaurante → publicação → aviso → reserva → mínimo, o Radar simulado e a regressão dos incrementos anteriores. Os itens P1 (contrapropostas, agenda visual avançada, contextos avançados do Radar, personalização extra) e o futuro (geolocalização real, push, pagamento real de cachê, contratos, integrações oficiais) não foram implementados. Desenvolvimento de funcionalidades encerrado. Mínimo, prazo de confirmação e cancelamento das experiências não mudaram. Nada neste produto é resultado comercial real.

## Revisão 1.6 — 06/12/2026 (Incremento 5, escopo aprovado; implementado e em produção, ver revisão 1.7 e [docs/26](26-incremento-5.md))
Ecossistema de três partes: consumidor, restaurante e produtor de experiências ([prompt 18](../prompts/18-incremento-5-orquestracao-e-engajamento.md); refinamento em [docs/25](25-incremento-5-refinamento.md)). Revoga, para o Incremento 5, o corte "portal do produtor" da revisão 1.5. Os Incrementos 0 a 4 permanecem como estão e a produção não muda até a aprovação.
- **P0:** terceiro perfil "Sou produtor de experiências"; cadastro, edição e visualização do perfil (reaproveita `producers`, um produtor por sessão); produtor cadastrado entra no matching; detecção automática de oportunidades (por eventos e por "Rodar radar de oportunidades"); convite à caixa do produtor (interesse, recusa ou pedido de ajuste; condicionado à aprovação do restaurante; próximo produtor compatível em caso de recusa; sem convites duplicados); proposta estruturada gerada pela IA existente somente depois de haver produtor interessado (valores, datas, capacidade e cálculos pelo sistema); caixa de propostas do restaurante com aprovar, recusar ou pedir ajuste e simulação financeira; reaprovação do produtor quando o restaurante muda termos que o afetam; confirmação definitiva do produtor e publicação só com as duas confirmações, com revalidação de capacidade, agenda, conflitos e condições financeiras; central de notificações do consumidor ("Seu interesse virou realidade!") com link e sem duplicatas; Radar Comer Fora com localização e horário simulados; persistência e isolamento por sessão.
- **P1:** contrapropostas; agenda visual e ganhos estimados detalhados; contextos avançados do Radar; personalização extra.
- **Futuro:** geolocalização real, push, pagamento real de cachê e taxas, contratos digitais, integrações oficiais.
- **Regras:** aceite do produtor não é contrato; o evento depende do mínimo de participantes (aviso explícito ao produtor); mínimo, prazo de confirmação e cancelamento existentes não mudam; sem pagamento real, sem documentos pessoais, dados sintéticos; "simulação" sempre rotulada, sem promessa de push nem monitoramento em segundo plano. Responsabilidades: demanda, ociosidade, matching e cálculo financeiro = regras; convites e notificações = automações; disponibilidade e valores = produtor; texto da proposta = IA; aprovação comercial = restaurante; confirmação definitiva = produtor; publicação = sistema.

## Revisão 1.5 — 06/12/2026 (estado final; prevalece sobre as anteriores, exceto a 1.6 quando aprovada)
Incrementos 0 a 4 implementados, integrados na `main` e em produção em https://prodifood.vercel.app (docs/23). Atendidos: filtros, cardápio, reserva e cancelamento; busca por IA com confirmação dos critérios; interesse, demanda, ociosidade, produtores, proposta por IA, simulador, publicação, experiências com mínimo; reserva inteligente com pedido antecipado, pagamento e transporte simulados, planejamento, atraso, painel da cozinha, estorno simulado e avaliação. Cortes aplicados: recomendação pós-visita; só UberX e Comfort simulados; cozinha em lista; almoço sem página própria (usa filtros e a mesma reserva). Fora do escopo e não implementados: match coletivo, fidelidade delivery, portal do produtor, laboratório de cenários, integrações reais. Regra de horários do Go (docs/22): o horário reservado é a chegada prevista; o planejamento vigente na confirmação do preparo nunca é sobrescrito por atrasos posteriores. Nada neste produto é resultado comercial real.

## Revisão 1.4 — 05/12/2026 (aprovação final e Incremento 2; prevalece sobre as anteriores)
Direção, telas e jornadas aprovadas; implementação autorizada.
- GO-03 (substitui a regra do texto abaixo e a linha de almoço do protótipo): o horário reservado é sempre a chegada prevista ao restaurante. Distinguir horário original, saída sugerida (= horário reservado − duração), duração estimada, chegada prevista atualizada, início sugerido e início efetivo do preparo e chegada efetiva. Atraso atualiza a chegada prevista sem sobrescrever o horário original. O preparo só começa com confirmação do restaurante.
- Pagamento e estorno simulados: pagamento no local, antecipado simulado, estornado, estorno em avaliação, estorno recusado. Antecipado somente para pratos pedidos antes.
- Transporte opcional e simulado; pode ser reduzido a só UberX.
- Datas relativas apenas nos dados demonstrativos iniciais; registros publicados, interesses e reservas mantêm as datas gravadas.
- Cortes sob risco de prazo, nesta ordem e com impacto apresentado antes: recomendação pós-visita; 8 para 6 experiências; só UberX; desfecho do estorno; acabamento de gráficos e mapa; almoço sem página própria; cozinha em lista.
- Estado: Incremento 2 implementado na branch `incremento-2`, sem merge nem produção (docs/18).

## Revisão 1.3 — 05/12/2026 (revisão final do Artifact; prevalece sobre a 1.2 e o texto abaixo)
Direção aprovada com ajustes; implementação ainda não autorizada.
- Reserva inteligente em destaque na Início: restaurante, mesa, pré-pedido opcional, pagamento antecipado simulado ou no restaurante, transporte opcional, "Confirmar a saída", acompanhamento do preparo e da chegada. Reserva só de mesa permanece.
- Pagamento antecipado simulado apenas com pratos pedidos antes. Experiências: pagamento no local. Cancelamento após o início do preparo: "estorno em avaliação", decidido pelo restaurante.
- GO-03: transporte com origem demonstrativa preenchida, destino demonstrativo, saída sugerida, duração e custo hipotéticos, agendamento ou ida por conta própria, e confirmação identificada como simulada. A escolha é persistida e a chegada prevista orienta o preparo.
- GO-06: link externo da Uber retirado. Sem localização pessoal, corrida real ou chamada à API da Uber.
- "Almoço sem perder tempo": filtros e horários de almoço sobre o mesmo catálogo, reserva e pré-pedido; tempos estimados, sem garantia.
- GRO-06: validar a disponibilidade na data e em toda a duração; prazo de confirmação pelo menos 24h no futuro (configurável; padrão 48h antes); evento confirmado aceita reservas até o início enquanto houver vagas.
- DIS-06: detalhe de experiência em modelo único para qualquer experiência cadastrada.

## Revisão 1.2 — 05/12/2026 (refinamento do Incremento 2; prevalece sobre o texto abaixo)
Aprovada para prototipação; a implementação depende da aprovação do Artifact (docs/17).
- Pilares integrados: Descobrir, Planejar e Crescer. A reserva convencional tem destaque próprio na Início.
- DIS-07: interesse pode ser registrado também quando há resultados que não atendem; incluir Meus interesses e indicação de experiência compatível, sem notificações reais. Seis categorias com atividades em vocabulário controlado.
- Demanda: base sintética global somada aos registros da sessão, com contagens separadas. A base passou de 58 para 186 sinais em 06/12/2026, sem mudança de regra (docs/29).
- GRO-01/02: janelas de manhã, tarde e noite sugeridas pela ocupação habitual sintética; capacidade validada durante toda a duração, sem comprometer reservas de mesa.
- GRO-03: priorizar produtor que fornece materiais, com responsabilidade explícita.
- GRO-04: no Incremento 2 a proposta é gerada por regras e modelo de texto, sem se apresentar como IA; o requisito de IA permanece no Incremento 3.
- GRO-06: prazo padrão de 48h antes, editável; cancelamento manual pelo parceiro; sem edição após publicar; ação identificada para simular outras reservas.
- GO (Incremento 4): pagamento antecipado **simulado** com estado persistido é ampliação deste MVP; sem cartão, cobrança ou gateway; considerar cancelamento e estorno simulado. Transporte segue simulado; corrida real fora do MVP.

## Objetivo
Criar, capturar e otimizar demanda presencial. O consumidor é o usuário primário. O restaurante é o viabilizador da oferta e também recebe valor direto. Dois ambientes (consumidor e restaurante), dados compartilhados; produtores pré-cadastrados, sem portal próprio. São Paulo como recorte. Requisitos de referência: briefing pp. 6–8; entrega pública funcional até 07/12, construção individual, dados persistidos, IA com propósito, slide de prompts/APIs/riscos. A entrevista reserva 8 minutos para apresentação do case e demonstração somadas; a demonstração é planejada para cerca de 5 minutos. Não usar dados pessoais reais ou internos.

## Identificação e acesso
- Aviso discreto e permanente de proposta conceitual independente, sem vínculo oficial com o iFood. Sem indexação em mecanismos de busca.
- Consumidor e parceiro compartilham dados somente dentro da mesma sessão demonstrativa (mesmo navegador). A interface informa isso. Sem compartilhamento entre dispositivos nesta versão.

## Discover
- DIS-01 P0: intenção em linguagem natural; LLM extrai ocasião, interesses e termos de busca em JSON validado. Campos explícitos prevalecem; usuário confirma ambiguidades.
- DIS-02 P0: região, orçamento por pessoa, data/horário, quantidade de pessoas; filtros obrigatórios determinísticos.
- DIS-03/04 P0: recomendações por intenção e contexto de viagem usando tags cadastradas; sem GPS ou itinerário.
- DIS-05/06 P0: catálogo de restaurantes e experiências publicadas, preço, disponibilidade, detalhes; explicação fundamentada.
- DIS-07 P0: interesse não atendido persistido apenas mediante confirmação, deduplicado por perfil demo e campos estruturados (região, data, faixa horária, pessoas, orçamento e tags de vocabulário controlado), nunca por texto gerado pela IA. Demanda agregada não equivale a venda.
- DIS-08/09 P1: surpresa e passaporte; só após P0.

Aceite: busca dentro do orçamento e região retorna apenas registros compatíveis; sem resultados, permite registrar interesse; após recarregar, registro permanece e aparece na agregação. Restrições alimentares estão fora do escopo inicial.

## Growth
- GRO-01 P0: painel de ocupação sintética por faixa horária; capacidade alocada a experiências exibida separadamente das vagas efetivamente reservadas; sem previsão externa.
- GRO-02 P0: demanda agregada por região, interesse, orçamento e horário, com contagem de interesses e de consumidores únicos calculada por código; interesses vencidos excluídos. Horário ocioso: pelo menos 40% de vagas livres, parâmetro configurável e hipótese sem validação.
- GRO-03 P0: matching de produtor por atividade, região, disponibilidade, capacidade e responsabilidade por materiais; dados simulados.
- GRO-04 P0: IA gera proposta estruturada apenas com candidatos e dados validados; mostra justificativa, limitações e ao menos um candidato rejeitado com a regra violada, quando houver.
- GRO-05 P0: simulador determinístico em centavos. Custos separados: alimentação por participante, materiais por participante (zero quando incluídos no cachê; sem duplicar), cachê fixo do produtor, outros custos fixos incrementais e taxa hipotética sobre a receita. Receita = preço × participantes. Contribuição unitária = preço − alimentação − materiais − taxa por participante. Contribuição estimada = contribuição unitária × participantes − cachê − outros fixos. Mínimo econômico = máximo(1, teto((cachê + outros fixos) / contribuição unitária)). Inviável quando contribuição unitária ≤ 0 ou mínimo > capacidade. O parceiro pode elevar o mínimo, nunca reduzi-lo abaixo do econômico. Não chamar de lucro líquido; a estimativa não considera canibalização nem a margem de vagas que seriam vendidas de qualquer forma.
- GRO-06 P0: parceiro revisa e publica; valida capacidade, conflito de horários, produtor, preço, mínimo e disponibilidade; catálogo atualizado; reserva pendente até mínimo, confirmado ao atingir mínimo; prazo de confirmação e cancelamento de evento explícitos, sem pagamentos reais. Antes do prazo, queda abaixo do mínimo volta o evento a pendente. Evento que não atinge o mínimo dentro do prazo é cancelado, libera a alocação uma única vez e é sinalizado ao parceiro. Queda abaixo do mínimo depois do prazo, em evento já confirmado, apenas sinaliza o parceiro.

Aceite: interesse registrado muda contagem; proposta válida pode ser publicada e encontrada; inviável não publica; estoque de vagas protegido atomicamente.

## Go
- GO-01 P0: reserva comum ou de experiência, data, hora, pessoas. Pré-pedido somente em reservas convencionais. Reserva comum usa capacidade sintética por slot.
- GO-02 P0: cardápio sintético com preço, disponibilidade e minutos de preparo; pré-pedido opcional persistido, quantidade positiva, preço snapshot no servidor. Capacidade da cozinha medida em pratos por faixa horária.
- GO-03 P0: planejamento de transporte simulado com duração e custo explicitamente fictícios; saída sugerida = horário reservado − duração; chegada prevista = horário reservado + atraso. O atraso pertence à reserva e funciona mesmo sem transporte. Não pedir endereço pessoal.
- GO-04 P0: início sugerido = chegada prevista − maior tempo de preparo entre os pratos. Limitação exibida: o cálculo assume pratos em paralelo e não considera quantidade nem fila; não garante comida pronta.
- GO-05 P0: painel cozinha com aguardando, preparando, pronto, entregue e cancelado; início exige confirmação do parceiro; atraso antes do início recalcula, após início gera alerta. Alteração/cancelamento antes do início; após início, sujeito à avaliação do parceiro. Reserva cancelada devolve capacidade uma única vez.
- GO-06 P1: link Uber opcional, destino demo, sem corrida real; P2 agendamento/rastreamento real, pagamentos e integração de cozinha.
- GO-07 P0: registro de chegada, conclusão da visita e avaliação simples (nota, sem texto livre). O restaurante registra chegada e conclusão em modo simulado, identificado como tal e permitido antes do horário reservado na demonstração; o consumidor avalia depois da conclusão.
- GO-08 condicional: após a conclusão, uma recomendação relacionada por regras sobre tags; incluir somente se não comprometer o fluxo principal.

Aceite: reservar, selecionar itens, persistir, recalcular atraso, atualizar estados no parceiro e visualizar no consumidor; concluir visita e avaliar. Impedir overbooking e pedidos indisponíveis. Preços/capacidade validados no servidor.

## IA
Provedor: Anthropic. Modelo escolhido após comparação medida (docs/14-avaliacao-modelos.md). Nenhuma chamada paga sem chave configurada e orçamento autorizado. O ciclo determinístico é construído antes da integração. IA não decide preço, capacidade, viabilidade ou estados.

## Dados e segurança
Entidades: sessões demo, restaurantes, slots, histórico ocupação, produtores, interesses, experiências, reservas, cardápio, pedidos/itens, avaliações, eventos de telemetria e execuções IA. IDs sintéticos; isolamento por sessão demo. Transações para capacidade/cancelamento; chaves somente servidor; limites de chamadas e validação de entrada/saída. Não solicitar dados pessoais; avisar no campo livre, limitar tamanho e não persistir o texto bruto (não há garantia de que o usuário não digite dados pessoais). Fallback explícito de filtros e templates quando IA falhar; não simular sucesso de API. Log de versão do prompt, latência, status e violações sem segredos.

## Métricas
| Nível | Métrica |
|---|---|
| Objetivo estratégico | Crescimento de usuários ativos do Comer Fora |
| North Star proposta | Consumidores únicos com visitas presenciais concluídas no mês |
| Discover | Conversão de descoberta em reserva |
| Growth | Reservas originadas de experiências criadas a partir de interesses registrados |
| Go | Tempo entre chegada e serviço da refeição |
| Retenção | Percentual de consumidores que realizam nova visita |

A North Star é proxy própria; a definição oficial de usuário ativo não foi fornecida. No MVP, os indicadores refletem ações registradas no ambiente demonstrativo, não impacto comercial. Com um consumidor por sessão, a retenção é apenas definição, sem leitura estatística. Guardrails: cancelamentos, desperdício, violações de regras, esforço operacional. Piloto futuro com comparação e controle de canibalização.

## Definition of done
Link em janela anônima; dados persistem; fluxo Discover→Growth→publicação→reserva e Go→cozinha→atraso→conclusão→avaliação funcionam; testes de filtros, preço, margem, capacidade concorrente, cancelamento, falha IA e segurança; dados simulados identificados; aviso de proposta independente e não indexação; slide prompts/APIs/riscos e apresentação com demonstração dentro de 8 minutos.

## Plano de entrega e cortes
Ordem vigente desde 05/12 (Prompt 11). Incremento 0: fundação e primeiro deploy (docs/13-incremento-0.md). 1: dados, catálogo e reservas. 2: Descobrir e Crescer determinísticos (interesse→demanda→proposta por template→simulação→publicação). 3: IA essencial integrada. 4: reserva inteligente e cozinha. 5: avaliação comparativa de IA e testes finais. 6: apresentação e entrega. Reservar tempo para teste e correção. Se o prazo estiver ameaçado, cortar nesta ordem: GO-08, gamificação, link externo, gráficos sofisticados, notificações e automações de fundo; qualquer corte em item P0 exige aprovação. Match coletivo, fidelidade delivery, portal produtor, laboratório completo e APIs reais de transporte ficam fora.

## Pendências
Estado em 05/12: Incrementos 0 e 1 publicados (docs/13, docs/15 e docs/16). Incremento 2, Descobrir e Crescer determinísticos, implementado e verificado na branch `incremento-2`, aguardando aprovação de merge e deploy (docs/18). Não implementados: IA (Incremento 3), pré-pedido, pagamento e transporte simulados, almoço, cozinha e avaliação (Incremento 4). Pendente a ativação do orçamento de IA e a escolha do modelo.
