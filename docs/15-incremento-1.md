# Incremento 1 — sessões, catálogo e reservas
05/12/2026. Branch `incremento-1`, aguardando aprovação para merge. Autorização: prompts/05-conclusao-incremento-0.md.

## Entregue
- Schema e migration `drizzle/0001`: consumers, restaurants, menu_items, restaurant_slots, reservations.
- Sessão demonstrativa anônima: cookie HttpOnly, somente o hash no banco, validade de 7 dias.
- Dataset fictício e determinístico: 15 restaurantes, 6 bairros, 90 pratos (`npm run db:seed`, idempotente).
- Consumidor: início, explorar com filtros obrigatórios, restaurante com cardápio e horários, revisão, confirmação, lista, detalhe e cancelamento.
- Restaurante: consulta das reservas recebidas na sessão.

## Decisões técnicas
| Decisão | Justificativa |
|---|---|
| A linha do horário nasce na primeira reserva; antes disso a disponibilidade é calculada | Consultar não grava dados |
| Ocupação sintética reproduzível por restaurante, data e hora | Demonstração estável, sem previsão |
| Capacidade protegida por UPDATE condicional na mesma transação da reserva | Impede overbooking |
| Chave de idempotência por tela de revisão | Envio repetido não duplica |
| Chaves estrangeiras compostas com workspace_id | O banco recusa cruzar sessões |
| Cancelamento permitido até o horário reservado; início do preparo passa a valer no Incremento 4 | Ainda não há cozinha |
| Visão do restaurante limitada à lista de reservas | Mostra o dado compartilhado sem antecipar o Incremento 2 |

## Verificações (05/12)
| Verificação | Resultado |
|---|---|
| `npm run check` | Aprovado; 23 testes |
| `npm run test:integracao` (Neon real) | 7 de 7: 8 pedidos simultâneos para 6 lugares resultaram em 3 reservas; envio repetido gerou 1; 4 cancelamentos simultâneos devolveram as vagas 1 vez; isolamento entre sessões |
| Navegador, build local com o banco real | Filtrar, reservar, recarregar, ver no restaurante, cancelar: vagas 16, 14 e 16; outra sessão recebe 404 e lista vazia; horário adulterado é recusado |
| Larguras 360, 768 e 1280 px em sete rotas | Sem rolagem horizontal, imagem quebrada ou erro no console |

## Limitações
- Produção, preview e desenvolvimento usam o mesmo banco; os testes criam sessões próprias, e as de navegador permanecem até expirar.
- Não há limite de criação de sessões nem limpeza automática das expiradas.
- Fotografias são recortes de baixa resolução e se repetem entre restaurantes.
- Experiências, interesse não atendido, demanda, IA, pré-pedido, transporte e cozinha não fazem parte deste incremento.
- Teste em aparelho físico pendente.

## Erros durante a execução
- Verificador de segurança da ferramenta recusou um comando longo de criação de arquivos que não conseguiu interpretar; os arquivos foram escritos um a um.
- Script de navegador usava `URL`, indisponível naquele ambiente; corrigido.
