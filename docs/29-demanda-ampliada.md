# Demanda ampliada (enriquecimento da base sintética)
06/12/2026. Branch `demanda-ampliada`. Ponto de recuperação: tag `estavel-incremento-5` (`9e99d6d`). **Estado: implementada e testada; NADA foi gravado no banco compartilhado.** A gravação depende de autorização explícita.

## Escopo e restrições
Somente dados. Sem migration, sem alteração de regra de negócio, sem alteração de nenhum registro de sessão. Os 58 sinais originais (`scripts/dados/crescer.mjs`) permanecem como estão. Os 128 sinais novos ficam em `scripts/dados/demanda-ampliada.mjs`, em um espaço de identificadores próprio (`sinal-ampliado:<bairro>:<atividade>:<posição>`).

## Distribuição (58 originais + 128 novos = 186)
| Bairro | Originais | Novos | Total | Novos por atividade |
|---|---|---|---|---|
| Vila Madalena | 36 | 0 (congelado) | 36 | — |
| Pinheiros | 22 | 16 | 38 | Harmonizações 5, Cafés 4, Pintura 4, Doces 3 |
| Vila Mariana | 0 | 36 | 36 | Cerâmica 6, Jazz 5, Queijos 5, Massas 4, Pizzas 4, Tradições locais 4, Pintura 3, Jogos de tabuleiro 3, Harmonizações 2 |
| Moema | 0 | 28 | 28 | Acústico 5, Harmonizações 5, Chocolates 4, Jazz 4, Atividades coletivas 4, Doces 3, Gastronomia regional 3 |
| Itaim Bibi | 0 | 22 | 22 | Cerâmica 4, Queijos 4, MPB 4, Harmonizações 4, Jazz 3, Tradições locais 2, Pintura 1 |
| Santana | 0 | 26 | 26 | Crochê 4, Cerâmica 4, Cafés 4, Queijos 3, Jogos de tabuleiro 3, Bordado 3, Jazz 3, Atividades coletivas 2 |

Por atividade (originais + novos): Cerâmica 26, Jazz 24, Queijos 20, Harmonizações 16, Jogos de tabuleiro 13, Pintura 8, Cafés 12, Massas 10, MPB 9, Pizzas 7, Doces 6, Atividades coletivas 6, Tradições locais 6, Gastronomia regional 5, Bordado 5, Acústico 5, Chocolates 4, Crochê 4. As 18 atividades estão cobertas, cada uma com pelo menos 4 sinais.

Quando: noite 60, tarde 39, manhã 29; quarta 35, quinta 26, sábado 25, sexta 20, terça 9, segunda 7, domingo 6. Orçamentos coerentes com o perfil de cada bairro (Moema de R$ 110 a R$ 220; Itaim Bibi de R$ 100 a R$ 180; Vila Mariana e Pinheiros de R$ 70 a R$ 160; Santana de R$ 50 a R$ 130). 1 a 4 pessoas por pedido. 103 perfis fictícios para 128 interesses (algumas pessoas registraram mais de um).

## O que foi congelado, e por quê
| Congelado | Motivo |
|---|---|
| Vila Madalena inteira | `tests/integracao/crescer.int.ts` fixa 36 sinais da base e 31 consumidores |
| Os 11 pares região+atividade dos 58 originais | Preserva as 38 combinações comerciais (classificação, janela, produtor, mediana) |
| Cerâmica em Pinheiros | Jornada prioritária: depende de um único interesse da sessão |
| Cerâmica em Moema e Jazz em Pinheiros | Testes "produtor de outra região ou atividade não é convidado" exigem estes pares vazios |

O motor de oportunidades não tem limite mínimo de demanda: a viabilidade vem do orçamento mediano, da janela preferida, da agenda, da região e do cachê do produtor, e das vagas ociosas da casa. Por isso "demanda insuficiente" é representada por potencial menor que o mínimo econômico. Nenhuma regra foi criada.

## Efeito esperado (sessão nova, regras reais, 15 restaurantes)
| | Antes | Depois |
|---|---|---|
| Combinações restaurante+atividade | 38 | 116 |
| Restaurantes com oportunidade viável ou apertada | 7 (2 bairros) | 15 (6 bairros) |
| Viáveis | 28 | 81 |
| Apertadas | 1 | 5 |
| Inviáveis financeiramente | 6 | 13 |
| Sem produtor compatível | 3 | 15 |
| Em cartaz (já ofertadas pelo catálogo) | 0 | 2 |
| Potencial menor que o mínimo econômico | 15 | 46 |

As 38 combinações originais ficam idênticas, linha a linha (teste `as 38 combinações comerciais originais não mudam`). Os cenários negativos e positivos estão em `tests/demanda-ampliada.test.ts`.

## Recuperação dos dados
`git revert`, rollback do código ou promoção do deployment anterior **não removem** o que já foi gravado no banco: a tabela `demand_signals` é compartilhada e a gravação independe do código publicado. A recuperação dos dados é separada:

| Passo | Comando | Efeito |
|---|---|---|
| Conferir | `npm run db:seed-demanda` (padrão `--verificar`) | Transação somente leitura. Mostra quantos dos 58 e dos 128 existem, valida o SQL com `EXPLAIN` e não grava |
| Gravar | `npm run db:seed-demanda -- --gravar --confirmar-banco-compartilhado` | Uma transação. Aborta se um original faltar ou divergir, ou se um id novo existir com outro conteúdo. Insere só o que falta (`on conflict do nothing`). Confere o resultado e desfaz tudo se a conferência falhar |
| Reverter | `npm run db:seed-demanda -- --reverter --confirmar-banco-compartilhado` | Uma transação. Remove **somente** os 128 ids novos e confere que os 58 originais e qualquer outra linha permanecem |
| Restaurar originais | `npm run db:seed` | Reescreve os 58 originais (upsert) se algum divergir |

Nenhuma tabela de sessão é referenciada nem alterada: `demand_signals` não tem chaves estrangeiras de entrada. Sessões abertas não têm linha apagada nem alterada; elas passam a ver a demanda nova (ou deixam de ver, após reverter) na próxima leitura.

## Plano de execução após a autorização de gravação
1. `npm run db:seed-demanda` (confirma 58/58 e 0/128; nada mudou desde a verificação).
2. `npm run db:seed-demanda -- --gravar --confirmar-banco-compartilhado`; repetir o comando padrão para confirmar 58/58 e 128/128; repetir `--gravar` e confirmar 0 inseridos.
3. `npm run test:integracao` contra o banco já com os 186 sinais (cria e remove só as próprias sessões).
4. Sessões anônimas novas na produção: jornada prioritária (Cerâmica em Pinheiros), roteiro 1 (MPB à mesa na Aroeira), um cenário positivo e um negativo em cada um dos cinco bairros que ganham demanda, painel de Pinheiros e dos bairros novos, Radar e regressão geral.
5. Em caso de problema crítico: `--reverter` e nova verificação. Em seguida repetir os passos 3 e 4 com os 58 originais.
6. Atualizar evidências definitivas (painel do restaurante, docs/18 e docs/27, README) e registrar o resultado.

## Validação executada nesta branch
- Testes unitários: 188 (153 anteriores + 18 de dados e cenários + 17 de operações). Tipos, lint e build sem erros.
- `npm run db:seed-demanda` (verificar) no banco compartilhado: 58/58 originais íntegros, 0/128 novos, 128 a inserir; `EXPLAIN` do `insert` e do `delete` aceito pelo esquema real; nada gravado.
- Não executado, aguardando autorização: gravação, reversão real, testes de integração contra o banco com a demanda nova, validação em sessões anônimas na produção.
- Limitação do ambiente: a reversão com SQL real em banco isolado ainda não foi executada. O módulo é testado com cliente SQL simulado (lógica de gravar, repetir, completar parcial, abortar, desfazer, reverter e isolamento) e o SQL é validado por `EXPLAIN`. O banco isolado exige uma dependência de desenvolvimento (PGlite) ou um Postgres local em contêiner, e a instalação não foi autorizada.

## Riscos residuais
- O banco é compartilhado: gravar vale na hora para a produção e para o preview. Mitigação: gravação só após autorização, idempotente e reversível por ids.
- A simulação de "sessão nova" aproxima as 8 experiências do catálogo já gravadas. A confirmação definitiva vem das sessões anônimas na produção após a gravação.
- Sessões de teste abertas (até 7 dias) passam a ver os números novos do painel. Nenhuma linha delas muda.
- As capturas de evidência do painel (Pinheiros: 22 para 38 interesses) e o docs/18 (58 sinais) ficam defasados até a atualização final.
- O comando de gravação exige `--confirmar-banco-compartilhado`, mas continua sendo uma ação manual sobre dado compartilhado.
