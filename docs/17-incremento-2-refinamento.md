# Incremento 2 — refinamento e protótipo

05/12/2026. Branch `incremento-2-refinamento`. **Nada deste documento está implementado.** O protótipo aguarda aprovação antes de qualquer desenvolvimento. Autorizações em [prompts/09](../prompts/09-aprovacao-incremento-1-refinamento-2.md) e [prompts/10](../prompts/10-incremento-2-refinamento-aprovado.md); decisões em [docs/03](03-decisoes.md).

## Processo em etapas
1 refinamento (concluída) · 2 decisões (concluída) · 3 Artifact navegável (entregue) · **4 aprovação das telas e jornadas (aguardando)** · 5 implementação · 6 testes · 7 aprovação, merge e deploy.

## Direção aprovada
Três pilares integrados, em um único produto: **Descobrir** (experiências, ocasiões, interesses, gastronomia local), **Planejar** (reserva, pedido antecipado, pagamento e transporte) e **Crescer** (demanda, ociosidade, produtores e viabilidade). A reserva convencional passa a ter protagonismo: reservar só a mesa continua possível, e pedido, pagamento e transporte são opcionais. O Go continua no incremento previsto; entrou no protótipo para aprovar a jornada integrada.

## Constatações do refinamento (verificadas no código)
- Há um consumidor por sessão e no máximo 8 pessoas por reserva: um evento com mínimo maior que 8 não confirmaria sem simular outras reservas.
- Simulação da ocupação sintética atual (3 restaurantes, 28 dias, capacidade 24, limiar de 40% livre): ficam ociosos 81% dos horários de almoço em dia útil, 63% dos jantares em dia útil, 65% dos almoços e 45% dos jantares de fim de semana. Não há horários à tarde.
- O [cancelamento atual](../src/domain/reservas.ts) sempre devolve vagas a `reservedSeats`. Reservas de experiência exigem um caminho próprio.
- A busca de sessão usa o primeiro consumidor da sessão: perfis sintéticos não podem ser inseridos em `consumers`.

## Protótipo
Canvas editável (privado), página "Incremento 2 — protótipo": https://claude.ai/artifact/3r7fqdVNrQtZZT7Zdbo2Rj. As 10 telas anteriores seguem na página "Como está no ar". Dados ilustrativos, sem persistência.

| Grupo | Telas |
|---|---|
| Descoberta | C1 Início, C2 Explorar e filtros, C3 Viagem, C4 Sem resultado, C5 Registrar interesse, C6 Confirmação, C7 Meus interesses |
| Experiência | C8 Compatível, C9 Catálogo após publicar, C10 Detalhe, C11 Reservar, C12 Pendente, C13 Confirmada, C14 Cancelada, C15 Minhas reservas |
| Reserva inteligente | S1 Mesa, S2 Pratos, pagamento e transporte, S3 Só a mesa, S4 Confirmação, S5 Acompanhamento, S6 Atraso antes do preparo, S7 Atraso após o início, S8 Avaliação |
| Restaurante | R1 Painel, mapa e radar, R2 Oportunidades, R3 Produtores, R4 Proposta e simulador, R5 Proposta inviável, R6 Experiências e alertas, R7 Participantes e prazo, R8 Reservas e pagamentos, R9 Cozinha |

Há também uma tela "Comece aqui". Várias telas são estados de uma mesma tela (por exemplo, C11 a C14 derivam de C10, e S2 a S8 de S1).

### Verificação do protótipo
Feita com um interpretador local escrito para o formato do canvas, **não no ambiente real do canvas**: as 33 telas abriram sem campo sem valor, imagem quebrada, link sem destino, erro de página ou rolagem horizontal além da barra do navegador. Foram exercitados por cliques os dois roteiros (interesse até evento confirmado; mesa até avaliação), a proposta inviável, o mínimo e o prazo, o cancelamento e a cozinha. Depois dos testes houve ajustes de texto e layout; as telas voltaram a ser abertas, e os links da tela do evento foram retestados. Nenhum teste de usabilidade foi feito.

### Limitações do protótipo
- Cada tela guarda o próprio estado: valores alterados em uma não aparecem em outra.
- Só Café & Cerâmica tem detalhe completo; os demais cards apenas expandem.
- Os horários exibidos nos cards de restaurante levam sempre à Cantina Demo Jatobá.
- O atalho "Almoço sem espera" abre a mesma jornada, com o exemplo de sábado às 19h30.
- Não há foto correspondente para Café & Crochê, Mesa de jogos e Do grão à xícara; há poucos retratos de produtores. Usam espaço neutro. As imagens têm baixa resolução.
- Não há link externo para a Uber.
- A margem do exemplo é 6,75%; o protótipo exibe 6,8%.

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
Horas de sessão, **baixa confiança**: Incremento 2 ampliado 10 a 13; IA (Incremento 3) 2 a 3; Go com pagamento simulado (Incremento 4) 5 a 7; testes finais e publicação cerca de 2. Total de 19 a 25, apertado para o prazo interno de domingo à noite. Ordem de corte sugerida, se necessário: recomendação pós-visita; link externo; refinamentos do mapa e do radar; filtros extras do modo viagem; reduzir de 8 para 6 experiências. Corte em item P0 exige aprovação.

## Pendente de aprovação
1. Telas e jornadas do protótipo.
2. Pagamento antecipado só com pedido antecipado; experiências sem pagamento antecipado.
3. Cancelamento após o início do preparo: "estorno em avaliação", decidido pelo restaurante.
4. Link externo da Uber fora do MVP, porque os restaurantes são fictícios e não têm endereço.
5. Manter o nome "Almoço sem espera", com o texto "Reserve e peça antes", sem prometer prato pronto.
6. Publicação valida a disponibilidade da data real, além do mapa habitual.
7. Antecedência mínima: publicar só se o prazo de confirmação ficar pelo menos 24h no futuro.
8. Evento já confirmado aceita reservas depois do prazo enquanto houver vagas.
9. Ordem IA (Incremento 3) antes do Go (Incremento 4), com tempo limitado para a IA, e ativação de chave e orçamento.
10. Correção proposta para a análise AS IS ([docs/05](05-analise-as-is.md)), ainda sem decisão.

Itens 2 a 8 são propostas incorporadas ou assumidas no protótipo; não são decisões aprovadas.
