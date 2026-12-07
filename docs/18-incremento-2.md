# Incremento 2 — Descobrir e Crescer
05/12/2026. Autorização em [prompts/12](../prompts/12-aprovacao-artifact-incremento-2.md). Aprovado com correções em [prompts/13](../prompts/13-aprovacao-incremento-2-refinamento-ia.md), integrado à `main` (`83a31d2`) e publicado em https://prodifood.vercel.app.

## Entregue
- Consumidor: Início com atalhos e experiências; catálogo de experiências com filtros; detalhe, reserva, estado do grupo e cancelamento; registro de interesse e Meus interesses, com indicação de experiência compatível; modo viagem; Minhas reservas com experiências e mesas.
- Restaurante: seletor de casa fictícia; painel com indicadores, mapa de ocupação, funil e radar de demanda; oportunidades; produtores compatíveis e rejeitados com a regra; proposta, simulador e publicação; experiências, participantes, simulação de outras reservas, fim de prazo e cancelamento; reservas recebidas.
- Dados: 17 produtores e 58 sinais de demanda sintéticos; 8 experiências iniciais. (Posição de 05/12; em 06/12 a demanda foi ampliada para 186 sinais, ver [docs/29](29-demanda-ampliada.md).)

Todos os estados ficam no banco, compartilhados entre consumidor e restaurante da mesma sessão.

## Decisões técnicas
| Decisão | Justificativa |
|---|---|
| Reservas de experiência em `experience_bookings`, em vez de `reservations.experience_id` (previsto em docs/17) | Migration 100% aditiva: o código publicado continua funcionando e o cancelamento de mesa não muda |
| Experiência inicial é um modelo calculado (próximo dia da semana previsto, com pelo menos 3 dias; prazo 48h antes) e só vira registro quando usada | Não vence durante a avaliação; registro gravado nunca tem a data alterada |
| Prazos são processados quando alguém consulta ou age | Sem processo em segundo plano |
| Publicação confere data, produtor, mesas já reservadas e capacidade na duração inteira, em uma transação, e aloca os lugares nos horários sobrepostos | Falha em um horário desfaz tudo |
| Cancelamento do evento libera a alocação uma única vez | Marca de liberação na própria alocação |
| Idempotência por tela em reserva, simulação e publicação | Envio repetido não duplica |
| Proposta por regras e modelo de texto, com o mesmo formato previsto para a IA (`origem: "modelo" \| "ia"`) | Incremento 3 troca a origem sem refazer simulador e publicação |
| Oportunidade não escolhe produtor já ocupado no horário | Evita sugerir proposta que a publicação recusaria |
| Reserva simulada identificada como simulação e sujeita às mesmas regras | Demonstrar a formação do grupo sem consumidores falsos |

## Migration `0002` em banco compartilhado com produção
| Momento | Verificação | Resultado |
|---|---|---|
| Antes | Revisão do SQL | 21 comandos: criação de tipos, tabelas, índices e chaves das tabelas novas; nada destrutivo |
| Antes | Cópia local e impressão digital das tabelas | Feita; a cópia não é versionada |
| Antes | Ensaio dos 21 comandos com `ROLLBACK` | Sem erro; 12 tabelas durante, 6 depois |
| Antes | `/api/saude` em produção | 200 |
| Depois | `npm run db:migrate` | Aplicada; migrations de 2 para 3; 12 tabelas |
| Depois | 6 tabelas anteriores | Estrutura e conteúdo idênticos (13 sessões, 13 consumidores, 15 restaurantes, 90 pratos, 4 horários, 4 reservas) |
| Depois | `npm run db:seed` | 17 produtores e 58 sinais; tabelas anteriores idênticas (o `db:seed` segue carregando só estes 58; os 128 adicionais vêm de `db:seed-demanda`, docs/29) |
| Depois | Testes de integração do Incremento 1 | 7 de 7 |
| Depois | Produção publicada, no navegador | Reserva de mesa criada, vista pelo restaurante e cancelada; sem erro de página |

**Recuperação:** a primeira medida é voltar o código, que funciona com ou sem os objetos novos. [`scripts/recuperacao/0002_reverter.sql`](../scripts/recuperacao/0002_reverter.sql) remove só o que a `0002` criou, apaga os dados do Incremento 2, não foi executado e exige aprovação.

## Verificações do código final (05/12)
| Verificação | Resultado |
|---|---|
| `npm run check` (tipos, lint, testes unitários, build) | Aprovado; 64 testes unitários |
| `npm run test:integracao` (Neon real) | 20 de 20: 7 do Incremento 1 e 13 novos |
| Navegador, build de produção local: interesse → painel → produtores → simulador → publicação → catálogo → reserva → confirmação → cancelamento → fim de prazo | Interesses da região 36 → 37; preço de R$ 60 bloqueia a publicação; grupo confirmado com 14 de 20; cancelamento volta a 12 e a pendente; fim do prazo cancela o evento |
| Reserva de mesa convencional no mesmo roteiro | Confirmada e cancelada |
| Outra sessão | Experiência e reserva da primeira respondem 404; lista de interesses vazia |
| 16 rotas em 360, 768 e 1280 px | Sem rolagem horizontal, imagem quebrada ou erro de página |

Os testes de integração cobrem ainda concorrência por vagas, envio repetido, conflito de produtor, alocação liberada uma vez, publicação sobre mesas reservadas e prazo vencido.

## Erros encontrados e corrigidos
- Painel do restaurante estourava a largura no celular (texto oculto do mapa de calor fora da área de rolagem).
- Após publicar, a oportunidade continuava indicando o produtor já ocupado no horário.
- Textos no singular ("faltam 1") e selo quebrando linha.
- Modo viagem (decisão 13) ainda não tinha tela própria na primeira rodada de implementação.

## Correções após a aprovação (Prompt 13)
05/12/2026. Substituem, nos pontos citados, as decisões e limitações registradas acima.

| Correção | Como ficou |
|---|---|
| Experiências iniciais fora da capacidade das mesas | São gravadas no primeiro acesso da sessão, na mesma transação que retira os lugares dos horários sobrepostos. Antes eram calculadas e só gravadas no uso: consultar passa a gravar |
| Horário sem lugares suficientes | A capacidade reduz até o necessário para o grupo; abaixo disso, ou com o produtor ocupado, a experiência vai para a semana seguinte (até 4) |
| Datas gravadas | Nunca mudam; data cancelada não é recriada |
| Ocupação sintética de horário ainda sem registro | Gerada já descontando a experiência inicial |
| Prazos vencidos | Passam a ser resolvidos também antes de consultar ou reservar mesas |
| Oportunidade já publicada | O mesmo dia da semana e período não é sugerido de novo. A demanda continua no radar; há novo horário só se algum interesse ainda sem oferta couber em outra janela ociosa; senão o cartão fica como "Já em cartaz" |
| Produtor compatível ocupado na data | A sugestão avança até 4 semanas; sem data, o cartão diz que o produtor está ocupado, em vez de "sem produtor compatível" |
| Indicadores | Interesses sintéticos e da sessão separados; publicações separadas do catálogo inicial; lugares do consumidor sem somar os simulados; grupos que só fecharam com simulação são apontados |

### Verificações das correções (05/12)
| Verificação | Resultado |
|---|---|
| `npm run check` | Aprovado; 73 testes unitários |
| `npm run test:integracao` (Neon real) | 26 de 26; 6 novos cobrem registro simultâneo, mesas contra experiência sob concorrência, redução de capacidade, mudança de semana, produtor ocupado e cancelamento |
| Integridade do banco (somente leitura) | Nenhum horário acima da capacidade nem divergente das alocações ou reservas; restaurantes e pratos idênticos aos semeados; 3 migrations; nenhuma migration nova |
| Navegador, build de produção local | Roteiro completo aprovado; após publicar cerâmica, a nova sugestão é outro dia, para os 5 interesses sem oferta; cancelada a publicação, a oportunidade original reabre |

Resta 1 sessão de teste anterior com experiência inicial gravada sem alocação; afeta somente ela e expira sozinha. Nada foi apagado.

## Publicação (05/12)
| Etapa | Resultado |
|---|---|
| Preview protegido do commit `d60992b` | Acesso direto redireciona para login; jornada completa e 16 rotas em 3 larguras aprovadas por um proxy local com o token temporário do projeto, depois apagado. Os 404 de arquivos estáticos vistos ali vinham do proxy: o redirecionamento interno não levava o token |
| Merge e deploy | `main` em `83a31d2`; deploy de produção pronto |
| Produção, sessão anônima | Interesse → oportunidade → produtores → simulador → publicação → catálogo → reserva → confirmação com 3 simulações → cancelamento → fim de prazo; reserva de mesa criada e cancelada; 16 rotas em 360, 768 e 1280 px; outra sessão recebe 404. Únicas respostas de erro: os 404 esperados; nenhum erro de página |
| Tempo observado | Primeiro acesso da sessão 0,7 s; recarga 0,3 s |
| Integridade do banco depois dos testes | Nenhum horário acima da capacidade nem divergente; restaurantes e pratos idênticos aos semeados; 3 migrations |
| Arquivos internos | 142 caminhos pedidos de dentro de um navegador: 142 respostas 404 |
| Credenciais | 14 arquivos JavaScript e 6 páginas sem string de conexão, chave ou token; no repositório, só o exemplo fictício de um teste; `/api/saude` informa apenas o estado do banco |

Depois das rodadas automatizadas, o firewall da Vercel passou a responder 403 com desafio ao IP usado nos testes. Um navegador resolve o desafio sozinho e abre o app; clientes sem navegador ficam bloqueados. Nenhuma configuração do firewall foi alterada. O script `verificar:exposicao` passa a tratar essas respostas como inconclusivas, em vez de contá-las como não expostas.

## Limitações
- O primeiro acesso de cada sessão grava as experiências iniciais e fica mais lento que os seguintes.
- Não há IA: intenção em linguagem natural (DIS-01) e proposta gerada por IA (GRO-04) ficam para o Incremento 3.
- Go não implementado: pré-pedido, pagamento e estorno simulados, transporte, almoço, cozinha e avaliação. Regras aprovadas em [docs/09](09-prd.md).
- A comparação de oferta considera dia da semana e período; não distingue preço nem tamanho de grupo.
- Publicação não tem edição.
- Ocupação, demanda, custos e taxa são sintéticos; o limiar de 40% não foi validado.
- Imagens ausentes aparecem como espaço neutro (lista em [docs/17](17-incremento-2-refinamento.md)).
- Produção, preview e desenvolvimento usam o mesmo banco; sessões de teste no navegador permanecem, sem limpeza automática.
- Sem teste com usuários e sem teste em aparelho físico.
