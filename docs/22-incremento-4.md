# Incremento 4: Go, reserva inteligente
06/12/2026, branch `incremento-4` (a partir da `incremento-3`). Autorização em [prompts/16](../prompts/16-aprovacao-incremento-3-e-inicio-do-4.md). Telas e regras aprovadas em [docs/17](17-incremento-2-refinamento.md) e [docs/09](09-prd.md). **Estado (06/12, atualizado): implementado, verificado em preview e em produção; integrado na `main` (merge `c1d0879`) depois da aprovação do [prompt 17](../prompts/17-aprovacao-incremento-4-qa-e-release.md). Resultado final em [docs/23](23-entrega-final.md).**

## Entregue
| Consumidor | Restaurante |
|---|---|
| Restaurante → data, grupo e horário → **Incluir pratos e transporte** ou **Confirmar reserva** (só a mesa, como antes) | Painel **Cozinha e chegadas** (`/parceiro/cozinha`), em lista, com contadores por estado |
| Pratos com preço e preparo, total, pagamento simulado (antecipado ou no restaurante), transporte (conta própria, UberX ou Comfort simulados) | Pedido com pratos, quantidades, total, estado do pagamento e pratos já pedidos no horário contra o limite da cozinha |
| Planejamento: saída sugerida, início sugerido do preparo e chegada prevista, com o aviso de que o cálculo assume preparo em paralelo | Confirmar início do preparo, marcar pronto, registrar chegada, marcar entregue, concluir a visita |
| Botão **Confirmar a saída**; reserva confirmada com acompanhamento Aguardando → Preparando → Pronto → Entregue | Alerta quando o atraso é informado **depois** do início do preparo; o planejamento vigente na confirmação não é alterado |
| Atraso 0, 10, 20 ou 30 min: antes do preparo recalcula a programação; depois, avisa o restaurante | Aprovar ou recusar estorno quando o cancelamento vem depois do início do preparo |
| Cancelamento: antes do preparo, estorno simulado automático; depois, em avaliação pelo restaurante | |
| Avaliação de 1 a 5 depois da conclusão | |

Almoço: o contexto de almoço entra pelos filtros de ocasião e período e usa a mesma reserva inteligente (a frase "pouco tempo para almoçar…" na busca por IA leva a `explorar?periodo=almoco&ocasiao=almoco-rapido`). Não há página própria.

## Regras implementadas
O horário reservado é a chegada prevista e nunca é sobrescrito; chegada prevista = reservado + atraso; início sugerido = chegada − maior tempo de preparo; preço e preparo são copiados do cardápio no servidor; capacidade da cozinha por horário, em pratos (`restaurants.kitchen_limit`), protegida pela trava do horário; pedido acima da capacidade é recusado e oferece **outro horário** ou **reservar só a mesa**; reserva, pedido, planejamento e capacidade numa única transação com reversão; envio repetido com a mesma chave não duplica; tudo isolado por sessão.

## Decisões técnicas
| Decisão | Justificativa |
|---|---|
| Tabelas novas `visit_plans` (1 por reserva de mesa) e `order_items`; a tabela `reservations` não muda | Migration 100% aditiva; reserva só de mesa continua igual e não cria linha nova |
| Pagamento e transporte guardam estado e estimativas fictícias; nenhum cartão, gateway, API ou localização | Regra do projeto |
| Transporte: duração entre 12 e 35 min derivada do restaurante, custo por tabela simples; UberX e Comfort | Reproduzível; sem dependência externa |
| O painel mostra o planejamento **vigente na confirmação** (`prep_planned_start_at`) e, à parte, o registro efetivo da ação (`prep_started_at`, relógio do clique) | Reservas são de datas futuras; o relógio real confundiria. Ver a correção abaixo |

## Migration `0004` (aditiva), seguindo o protocolo da `0002`
Revisão do SQL (11 comandos: 3 tipos, 2 tabelas, chaves e índices; nada destrutivo) → impressão digital das tabelas antigas → ensaio com `ROLLBACK` (17 tabelas durante, 15 depois) → `npm run db:migrate` → comparação: seis tabelas antigas e suas colunas idênticas, migrations de 4 para 5, tabelas de 15 para 17. `scripts/recuperacao/0004_reverter.sql` remove só o que a `0004` criou; não foi executado e exige aprovação. O código das versões anteriores continua funcionando com ou sem as tabelas novas.

## Verificações (06/12)
| Verificação | Resultado |
|---|---|
| Testes unitários | 115 aprovados (7 novos do cálculo do planejamento e da leitura dos pratos) |
| Testes de integração, Neon real, arquivos em sequência | 53 de 53; 12 são da reserva inteligente: preço e preparo copiados do servidor, só mesa sem planejamento, prato indisponível ou de outra casa recusado, envio repetido, capacidade da cozinha sob concorrência, atraso antes e depois do início, cancelamento e estorno uma única vez, ordem chegada → entrega → conclusão → nota, isolamento entre sessões |
| Navegador, build local, 12 passos da jornada | Aroeira → 10/12 19h30, 2 pessoas → 2 Prato do dia + 1 Risoto (R$ 140,00) → pagamento antecipado simulado + UberX (R$ 34,50) → saída sugerida 19:00, início do preparo 19:05, chegada 19:30 → confirmada → +20 min: chegada 19:50, início atualizado 19:25 → cozinha confirma o início (planejamento vigente 19:25) → +30 min: alerta no painel com chegada 20:00; o planejamento vigente continua 19:25 (**até a correção da seção abaixo, o sistema voltava a mostrar 19:05**) → pronto, chegada, entregue, concluída → nota 5 gravada e mantida ao recarregar |
| Cozinha cheia (24 pratos contra o limite de 20) | Mensagem com **Escolher outro horário** e **Reservar só a mesa**; este último abre a reserva normal |
| Cancelamento depois do início | "Estorno em avaliação" → restaurante aprova → "Estorno simulado de R$ 34,00" nos dois lados |
| Busca por IA "pouco tempo para almoçar" | Critérios de almoço e link para as mesas do almoço |

### Preview da Vercel (06/12, deployment `prodifood-c4ck7t7gb`, branch `incremento-4`, banco compartilhado)
Acesso pelo token de desenvolvimento do próprio projeto, via um proxy local que só acrescenta o cabeçalho de autenticação (nenhum dado de produção alterado além das reservas de teste, todas sintéticas e isoladas pela sessão).
| Passo | Resultado |
|---|---|
| `/api/saude` | `{"banco":"conectado"}` |
| Aroeira, 11/12 19h30, 2 pessoas, 2 Prato do dia + 1 Risoto, pagamento antecipado simulado, UberX | Saída 19:00, início do preparo 19:05, chegada 19:30, total de alimentação R$ 140,00, transporte R$ 34,50; reserva **Confirmada** com o pedido, "Pago · simulação" e "UberX simulado" |
| +20 min antes do preparo | Chegada 19:50, início sugerido 19:25 (horário reservado preservado) |
| Painel da cozinha, restaurante Aroeira | Pedido listado; confirmar início do preparo → "Preparando" |
| +30 min depois do início | Consumidor: chegada 20:00; painel: "Atraso informado depois do início do preparo: nova chegada prevista às 20:00. O início planejado era 19:05." **Esta verificação do preview acusou o erro de horário corrigido a seguir: o texto correto é 19:25, o planejamento vigente na confirmação.** |
| Pronto → chegada → entregue → concluir | Todos os estados avançam na ordem; botões somem ao concluir |
| Avaliação 5 e recarga | "Avaliação registrada. Obrigado!" persiste depois de recarregar |
| Reserva só da mesa (12/12) | Confirmada com estimativa de R$ 110,00, sem plano nem pedido |
Não repetido no preview (já cobertos localmente e pelos testes de integração): cozinha cheia, cancelamento com estorno em avaliação, isolamento entre sessões. Um primeiro envio do formulário falhou com erro 500 porque o proxy local não repassava a origem correta da requisição (verificação de origem das ações do Next); corrigido no proxy, sem alteração no código da aplicação.

Evidências em [docs/evidencias-incremento-4](evidencias-incremento-4) (`go-*` do build local, `prev-*` do preview).

## Correção da sincronização do preparo (06/12, migration `0005`)
O roteiro acima expôs um erro: depois da confirmação do início, o texto mostrava o horário de 19:05 (cálculo sobre o horário original), e não o planejamento realmente vigente, 19:25. O sistema agora separa cinco conceitos:
| Conceito | Origem | Muda? |
|---|---|---|
| Planejamento original | horário reservado − maior preparo (19:05) | nunca |
| Planejamento atualizado antes do preparo | chegada prevista com o último atraso − maior preparo (19:25 após +20) | a cada atraso, enquanto o preparo não começou |
| Planejamento vigente na confirmação | gravado em `visit_plans.prep_planned_start_at` no mesmo comando que muda o estado para "Preparando" (cálculo no banco, sem janela entre leitura e gravação) | nunca depois de gravado |
| Registro efetivo da ação do restaurante | `prep_started_at` (relógio real do clique) | nunca |
| Previsão atualizada de chegada | reservado + atraso atual (20:00 após +30) | a cada atraso |
Depois da confirmação, novos atrasos só atualizam a previsão de chegada e acendem o alerta; nunca reescrevem o planejamento vigente. A migration `0005` é uma coluna nula adicional (protocolo: digital das tabelas antigas, ensaio com `ROLLBACK`, aplicação, comparação; idênticas), com reversão não executada em `scripts/recuperacao/0005_reverter.sql`. Testes: um unitário (original × atualizado × confirmado × vigente) e um de integração com atrasos sucessivos 10 → 20 → confirmação → 30 → 10 → 0 e confirmação repetida, contra o banco real. Reservas confirmadas antes da correção (só de teste) mostram "horário não registrado" no lugar do planejamento vigente.

## Responsividade (06/12, build local, 360, 768 e 1280 px)
Em cada largura, numa sessão nova: restaurante, cardápio, quantidades, pagamento, transporte, confirmação, atraso, painel da cozinha, cancelamento com estorno em avaliação, aprovação do estorno, visita completa até a avaliação. Verificações automáticas em cada tela (rolagem horizontal, elementos fora da janela, imagens quebradas, alvos de toque menores que 32 px) sem ocorrências, e inspeção visual das capturas de checkout, confirmação, cozinha e avaliação. Capturas `r360-*`, `r768-*` e `r1280-*` em [evidencias-incremento-4](evidencias-incremento-4). Não houve teste em aparelho físico.

## Limitações
- Transporte, pagamento, atrasos e estornos são simulações. A saída é sempre a **sugestão original** (horário reservado menos a duração estimada) e não é reagendada com o atraso; as telas a identificam assim e informam que não há novo agendamento de transporte. Só a chegada prevista e o início do preparo são recalculados.
- O cálculo assume preparo em paralelo e ignora a fila; não garante comida pronta na chegada.
- Capacidade da cozinha é por horário, em pratos; não distingue estação nem prato.
- Atraso fixo em 0, 10, 20 ou 30 minutos.
- Sem recomendação pós-visita; painel de cozinha em lista, sem gráficos.
- Sem teste com usuários nem em aparelho físico.

## Verificação integrada no preview (06/12, Incremento 3 + 4 + correção `0005`)
Preview `prodifood-rgkz0n0y6` da branch `incremento-4` (já com `main` e o Incremento 3 incorporados), banco compartilhado, chamadas reais de IA.
| Verificação | Resultado |
|---|---|
| Atrasos sucessivos +10, +20 antes do preparo; confirmação; +30 depois | Início sugerido 19:25 (original 19:05, exibido junto); confirmação grava 19:25; depois do +30 o consumidor vê "O preparo já começou conforme o planejamento das 19:25 … nova chegada às 20:00" e o painel mostra o alerta com o planejamento vigente 19:25 |
| Saída | Rotulada "Saída sugerida original (simulada, sem novo agendamento de transporte)" depois do atraso |
| Pronto → chegada → entrega → conclusão → nota 5, com recarga | Persistiu |
| Cozinha cheia (24 pratos contra 20) | Mensagem com **Escolher outro horário** e **Reservar só a mesa**; este abre e confirma a reserva só da mesa |
| Cancelamento antes do preparo | "Estorno simulado" |
| Cancelamento depois do início; restaurante recusa | "Estorno em avaliação" → "Estorno recusado · pagamento mantido", nos dois lados |
| Outra sessão | Painel da cozinha vazio; reserva alheia responde 404 |
| IA 1 e IA 2 neste preview | "Pouco tempo para almoçar" → "Interpretado por IA · Claude Haiku 5.5" com link para `explorar?periodo=almoco&ocasiao=almoco-rapido` (4,0 s); proposta "Gerada por IA · Claude Haiku 5.5" (8,8 s) |
