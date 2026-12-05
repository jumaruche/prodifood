# Incremento 2 — refinamento e protótipo

> **Registro histórico.** O protótipo foi aprovado e o Incremento 2 implementado em 05/12: estado atual em [docs/18](18-incremento-2.md). A regra de horário do almoço descrita abaixo **foi rejeitada**; vale a revisão 1.4 do [PRD](09-prd.md). A correção do AS IS foi aprovada e aplicada.

05/12/2026. Branch `incremento-2-refinamento`. **Nada deste documento está implementado.** O protótipo passou por uma última rodada de ajustes e aguarda aprovação final antes de qualquer desenvolvimento. Autorizações em [prompts/09](../prompts/09-aprovacao-incremento-1-refinamento-2.md), [prompts/10](../prompts/10-incremento-2-refinamento-aprovado.md) e [prompts/11](../prompts/11-revisao-final-artifact.md); decisões em [docs/03](03-decisoes.md).

## Processo em etapas
1 refinamento (concluída) · 2 decisões (concluída) · 3 Artifact navegável (entregue e ajustado) · **4 aprovação final das telas (aguardando)** · 5 implementação · 6 testes · 7 aprovação, merge e deploy.

## Direção aprovada
Três pilares integrados, em um único produto: **Descobrir** (experiências, ocasiões, interesses, gastronomia local), **Planejar** (reserva, pedido antecipado, pagamento e transporte) e **Crescer** (demanda, ociosidade, produtores e viabilidade). A reserva convencional passa a ter protagonismo: reservar só a mesa continua possível, e pedido, pagamento e transporte são opcionais. O Go continua no incremento previsto; entrou no protótipo para aprovar a jornada integrada.

## Constatações do refinamento (verificadas no código)
- Há um consumidor por sessão e no máximo 8 pessoas por reserva: um evento com mínimo maior que 8 não confirmaria sem simular outras reservas.
- Simulação da ocupação sintética atual (3 restaurantes, 28 dias, capacidade 24, limiar de 40% livre): ficam ociosos 81% dos horários de almoço em dia útil, 63% dos jantares em dia útil, 65% dos almoços e 45% dos jantares de fim de semana. Não há horários à tarde.
- O [cancelamento atual](../src/domain/reservas.ts) sempre devolve vagas a `reservedSeats`. Reservas de experiência exigem um caminho próprio.
- A busca de sessão usa o primeiro consumidor da sessão: perfis sintéticos não podem ser inseridos em `consumers`.

## Protótipo
Canvas editável (privado), página "Incremento 2 — protótipo": https://claude.ai/artifact/3r7fqdVNrQtZZT7Zdbo2Rj. As 10 telas anteriores seguem na página "Como está no ar". Dados ilustrativos, sem persistência.

| Grupo | Telas (44, contando "Comece aqui") |
|---|---|
| Descoberta | C1 Início, C2 Explorar e filtros, C3 Viagem, C4 Sem resultado, C5 Registrar interesse, C6 Confirmação, C7 Meus interesses |
| Experiência (jornada de demanda) | C8 Compatível, C9 Catálogo após publicar, C10 Detalhe, C11 Reservar, C12 Pendente, C13 Confirmada, C14 Cancelada, C15 Minhas reservas |
| Catálogo em modelo único | E1 a E8: Jazz, Mão na massa, Brunch & Pintura, Entre taças e sabores, Café & Crochê, Sabores de São Paulo, Mesa de jogos, Do grão à xícara |
| Reserva inteligente | S1 Mesa, S2 Pratos, pagamento e transporte, S3 Só a mesa, S4 Confirmação, S5 Acompanhamento, S6 Atraso antes do preparo, S7 Atraso após o início, S8 Avaliação |
| Almoço sem perder tempo | A1 Intervalo e opções, A2 Prato e horários, A3 Almoço organizado |
| Restaurante | R1 Painel, mapa e radar, R2 Oportunidades, R3 Produtores, R4 Proposta e simulador, R5 Proposta inviável, R6 Experiências e alertas, R7 Participantes e prazo, R8 Reservas e pagamentos, R9 Cozinha |

Várias telas são estados de uma mesma tela: C11 a C14 e E1 a E8 derivam de C10; S2 a S8, A2 e A3 derivam de S1.

### Ajustes da última rodada
- Início: destaque da reserva inteligente; atalho renomeado para "Almoço sem perder tempo", agora com tela própria.
- Transporte: bloco "Uber · simulação" com partida e destino demonstrativos, horários, duas opções com valores hipotéticos, chegada estimada, "Simular agendamento" e confirmação. Escolhido o agendamento, a saída só é confirmada depois dele.
- Cancelamento após o início do preparo: estorno em avaliação, com aprovação ou recusa pelo restaurante.
- Experiências: um modelo de detalhe para as oito do catálogo e a de cerâmica.
- Restaurante: resumo de oportunidades e operação no painel; regra das 24h e verificação de disponibilidade na publicação; reservas abertas após o prazo; transporte nas reservas e na cozinha.

### Regras de horário usadas no protótipo
| Situação | Saída | Chegada prevista |
|---|---|---|
| Jantar com transporte agendado | Sugerida: horário reservado − duração; a pessoa pode escolher outra | Saída escolhida + duração + atraso |
| Jantar por conta própria | Não calculada | Horário reservado + atraso |
| Almoço | Horário escolhido para sair do trabalho | Saída + trajeto (10 min fictícios) + atraso |

Início sugerido do preparo = chegada prevista − maior tempo de preparo; iniciado o preparo, o horário original é preservado. No almoço, o protótipo estima refeição 5 min após a chegada, 30 min à mesa e o mesmo trajeto na volta. **A linha do almoço e a saída escolhida pela pessoa diferem do GO-03 atual e precisam de aprovação.**

### Relações obrigatórias na aplicação real
Interesse atualiza a demanda; proposta publicada usa os valores aprovados no simulador; experiência publicada aparece no catálogo; reserva reduz a disponibilidade; atingir o mínimo atualiza evento e reservas; pré-pedido aparece na cozinha; pagamento simulado visível nos dois ambientes; escolha de transporte persistida e usada na chegada prevista; atraso altera a programação ou gera alerta; dados permanecem após recarregar. O protótipo não demonstra nenhuma dessas relações entre telas.

### Verificação do protótipo
Feita com um interpretador local escrito para o formato do canvas, **não no ambiente real do canvas**: as 44 telas abriram sem campo sem valor, imagem quebrada, link sem destino, erro de página ou rolagem horizontal além da barra do navegador. Foram exercitados por cliques o almoço, a reserva com agendamento, atraso e estorno, a reserva só de mesa, experiências confirmadas e pendentes, os links do catálogo, o painel, a cozinha, a publicação e o evento após o prazo. Depois de dois retoques finais, as telas foram reabertas e o cancelamento, o interesse, a avaliação e a proposta inviável foram testados. Nenhum teste de usabilidade foi feito.

### Limitações do protótipo
- Cada tela guarda o próprio estado: valores alterados em uma não aparecem em outra. As telas do consumidor mostram o cenário base de Café & Cerâmica.
- A visão do restaurante sobre eventos está demonstrada só em Café & Cerâmica.
- No almoço, só a Cantina Demo Jatobá abre a reserva, sempre com saída às 12h00.
- No jantar, todos os horários dos cards de restaurante levam à Cantina Demo Jatobá.
- A margem do exemplo é 6,75%; o protótipo exibe 6,8%.

### Imagens que faltam
Há espaço neutro no lugar; nenhuma foto de outro assunto foi usada. As imagens atuais têm baixa resolução; o ideal são arquivos com pelo menos 1200 px de largura.

| Falta | Arquivo sugerido em public/fotos/acervo |
|---|---|
| Experiências Café & Crochê, Mesa de jogos, Do grão à xícara | experiencias/cafe-croche.webp, experiencias/mesa-de-jogos.webp, experiencias/do-grao-a-xicara.webp |
| Produtores que conduzem experiências: Ateliê Demo Aquarela, Coletivo Demo Adega, Ateliê Demo Ponto, Coletivo Demo Memória, Clube Demo Tabuleiro, Torra Demo Aurora | produtores/ |
| Produtores comparados em cerâmica: Ceramista Demo Terra, Oficina Demo Torno Livre, Coletivo Demo Argila, Estúdio Demo Forma | produtores/ |
| Restaurantes Jequitibá, Embaúba, Cedro e Buriti | restaurantes/ |

## Correção proposta para a análise AS IS (aguarda aprovação)
- Onde: [docs/05](05-analise-as-is.md), item 5, "Recomendações por ocasião não identificadas."
- Evidência: captura da própria candidata, de 04/12/2026, da tela inicial do Comer Fora (arquivo pessoal, não versionado). Mostra a seção "Seleção especial", com o texto "Explore a curadoria de quem entende!!!" e os cartões "Aniversário" e "Premiados".
- Texto proposto, acrescentado sem apagar o original: "Correção de 05/12/2026: capturas da candidata mostram a seção 'Seleção especial', com os cartões 'Aniversário' e 'Premiados'. Há, portanto, ao menos uma curadoria por ocasião. O item 5 registra o que não foi percebido na exploração, não a ausência do recurso. Não foi verificado se há outras ocasiões, se a seleção é personalizada ou o que cada cartão abre."
- Efeito proposto na interpretação: a oportunidade deixa de ser "criar busca por ocasião" e passa a ser ligar a ocasião a interesses, orçamento, disponibilidade e experiências. Continua sendo hipótese.

## Ocupação habitual ilustrativa (Casa Demo Pitanga)
Percentual ocupado, fornecido no Prompt 10. Dados fictícios.

| Hora | Seg | Ter | Qua | Qui | Sex | Sáb | Dom |
|---|---|---|---|---|---|---|---|
| 10h | 35 | 28 | 35 | 40 | 55 | 80 | 85 |
| 12h | 75 | 78 | 80 | 85 | 90 | 95 | 90 |
| 15h | 25 | 18 | 22 | 32 | 45 | 70 | 75 |
| 18h | 30 | 26 | 35 | 48 | 65 | 85 | 68 |
| 20h | 48 | 42 | 55 | 60 | 90 | 98 | 85 |

## Impacto técnico previsto
| Área | Mudança | Cuidado |
|---|---|---|
| Banco, Incremento 2 | Migration aditiva: `producers`, `demand_baseline`, `interests`, `experiences`; `reservations.experience_id` opcional, com chave composta pela sessão | Produção, preview e desenvolvimento usam o mesmo banco: a migration atinge produção ao ser executada |
| Banco, Incremento 4 | `orders`, `order_items`, `reviews`; transporte, atraso, chegada e conclusão na reserva | Preços e totais calculados no servidor, em centavos, com cópia do preço no pedido |
| Capacidade por duração | Janela de 18h ou 20h se sobrepõe às mesas de 19h00 a 20h30: alocar em todas as faixas sobrepostas, na mesma transação | Falha em uma faixa desfaz tudo; sem contar vaga duas vezes |
| Cancelamento | Separar reserva de mesa de reserva de experiência; evento cancelado libera a alocação uma vez | Teste de regressão do Incremento 1 |
| Mapa x disponibilidade | O mapa é histórico habitual sintético; a disponibilidade das mesas por data vem de `ocupacaoBase` | A publicação precisa validar a data real, não só o mapa |
| Pagamento simulado | Estados propostos: não se aplica → pago (simulado) → estornado (simulado) ou estorno em avaliação | Idempotência; mudança junto com o estado do pedido; sem campo de cartão; rótulo de simulação em todas as telas |
| Sincronização | Consumidor e restaurante leem os mesmos registros da sessão; a tela atualiza ao abrir ou recarregar, sem tempo real | Transições condicionais no servidor: iniciar preparo e informar atraso ao mesmo tempo não podem se sobrescrever |
| Atraso | Antes do preparo recalcula a sugestão; depois gera alerta e preserva o horário original | Guardar o horário planejado e o início real |
| Cozinha | Limite de pratos por faixa, conferido na transação; cancelamento devolve uma vez | O cálculo de início não considera fila: não prometer comida pronta |
| Propostas | Geradas por regras e modelo de texto, identificadas como tal | GRO-04 (IA) só é atendido no Incremento 3 |

## Estimativa e corte
Ordem vigente: Incremento 2 (Descobrir e Crescer determinísticos), 3 (IA essencial), 4 (reserva inteligente e cozinha), 5 (comparação de IA e testes finais), 6 (apresentação e entrega). Horas de sessão, **baixa confiança**: a estimativa anterior, de 19 a 25, passa a 20 a 27 com o almoço e a persistência do transporte. **Risco considerável** para o prazo interno de domingo à noite.

Alternativas de simplificação, a apresentar para decisão antes de retirar qualquer item P0:

| Alternativa | O que se mantém | O que se perde |
|---|---|---|
| Almoço como filtro de horários mais linha do tempo na própria reserva, sem tela dedicada | Cenário de almoço coerente | Comparação entre restaurantes |
| Uma única opção de transporte | Agendamento simulado e chegada prevista | Escolha entre categorias |
| Estorno apenas "em avaliação", sem aprovar ou recusar | Regra aprovada | Desfecho do estorno |
| Seis experiências no lugar de oito | Modelo único e catálogo | Variedade |
| Cozinha em lista com estados; painel sem refinamento visual de mapa e radar | Operação e inteligência de demanda | Acabamento |
| Sem recomendação pós-visita (GO-08, condicional) | Fluxo principal | Recorrência demonstrada |

## Pendente de aprovação
1. Aprovação final das telas.
2. Autorização para implementar o Incremento 2, incluindo migration em banco compartilhado com produção.
3. Regras de horário: chegada derivada da saída escolhida e linha do tempo do almoço.
4. Estados do estorno depois da avaliação: aprovado (simulado) ou recusado com pagamento mantido.
5. Correção da análise AS IS.
6. Chave e limite de gasto da IA antes do Incremento 3.
