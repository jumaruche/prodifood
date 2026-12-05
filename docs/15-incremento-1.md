# Incremento 1 — sessões, catálogo e reservas
05/12/2026. Desenvolvido na branch `incremento-1`; merge em `main` (`7d4ed90`) aprovado e publicado no mesmo dia. Autorizações: prompts/05-conclusao-incremento-0.md e prompts/06-merge-incremento-1.md.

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

## Produção (05/12, após o merge)
| Verificação | Resultado |
|---|---|
| Navegador automatizado em https://prodifood.vercel.app, celular 390 px | Sem sessão redireciona; cookie HttpOnly, Secure e Lax; filtro com 4 restaurantes; reserva confirmada e mantida após recarregar; vagas 16, 14 e 16; restaurante vê 1 reserva; outra sessão recebe 404 e lista vazia; cancelamento; horário adulterado recusado |
| Larguras 360, 768 e 1280 px em sete rotas | Sem rolagem horizontal ou imagem quebrada; um 403 no console, da proteção descrita abaixo |
| `npm run verificar:exposicao`, 86 caminhos | Nenhum exposto; 53 responderam 404 e 33 responderam 403 da proteção, portanto inconclusivos |
| Senha e host do banco nos 22 arquivos de cliente do build local | Não encontrados |

### Bloqueio automático da Vercel
A varredura de exposição foi executada ao mesmo tempo que o teste de navegador. Em seguida a Vercel passou a responder `403` com `X-Vercel-Mitigated: challenge` a clientes sem navegador, inclusive em consulta feita de fora desta máquina. Um navegador real passa pela verificação e abre o site, com "Banco de dados conectado". A varredura é a causa provável, não confirmada. Em consulta posterior, às 11:49, `/api/saude` voltou a responder 200 com `{"banco":"conectado"}` e os cabeçalhos de não indexação, `DENY`, `nosniff` e referrer. Nenhuma proteção foi desativada. Evitar repetir a varredura completa perto de demonstrações.

## Limitações
- Produção, preview e desenvolvimento usam o mesmo banco; os testes criam sessões próprias, e as de navegador permanecem até expirar.
- Não há limite de criação de sessões nem limpeza automática das expiradas.
- Fotografias são recortes de baixa resolução e se repetem entre restaurantes.
- Experiências, interesse não atendido, demanda, IA, pré-pedido, transporte e cozinha não fazem parte deste incremento.
- Teste em aparelho físico pendente.

## Erros durante a execução
- Verificador de segurança da ferramenta recusou um comando longo de criação de arquivos que não conseguiu interpretar; os arquivos foram escritos um a um.
- Script de navegador usava `URL`, indisponível naquele ambiente; corrigido.
