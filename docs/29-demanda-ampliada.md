# Demanda ampliada (enriquecimento da base sintética)
06/12/2026. Branch `demanda-ampliada`. Ponto de recuperação: tag `estavel-incremento-5` (`9e99d6d`). **Estado: implementada, testada em banco isolado (PGlite) e aguardando autorização; NADA foi gravado no banco compartilhado.** A gravação depende de autorização explícita e os testes isolados **não substituem** a validação final no Neon.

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

## Efeito esperado (sessão nova, caminho real banco → painel, 15 restaurantes)
Medido em banco isolado com o código real do painel (`carregarPainel`), uma sessão nova com as 8 experiências do catálogo.

| | Antes (58) | Depois (186) |
|---|---|---|
| Combinações restaurante+atividade | 38 | 116 |
| Restaurantes com oportunidade viável ou apertada | 7 (2 bairros) | 15 (6 bairros) |
| Viáveis | 27 | 79 |
| Apertadas | 0 | 5 |
| Inviáveis financeiramente | 8 | 15 |
| Sem produtor compatível | 3 | 15 |
| Em cartaz (já ofertadas pelo catálogo) | 0 | 2 |
| Potencial menor que o mínimo econômico | 15 | 46 |

As 38 combinações originais ficam **idênticas** (classificação, produtor, mínimo, interesses, potencial, mediana e vagas), lidas na mesma sessão antes e depois (teste isolado `sessão nova`). Os cenários positivos e negativos estão em `tests/demanda-ampliada.test.ts` (simulação sem banco) e `tests/isolado/demanda.iso.ts` (caminho real).

**Divergência registrada entre as duas medições.** A simulação sem banco usada nos testes unitários aproxima a ocupação das vagas e classifica 2 das 38 combinações originais de forma diferente do caminho real (Massas na casa `jequitiba`: viável na simulação, inviável no painel; Jazz na casa `pitanga`: apertada na simulação, inviável no painel). Isso ocorre também com apenas os 58 sinais, ou seja, não vem da demanda nova; vale o caminho real, e é ele que as sessões anônimas na produção devem reproduzir (27 viáveis e 8 inviáveis antes; 79 viáveis, 15 inviáveis, 5 apertadas depois). Os testes unitários seguem válidos para o que garantem: a demanda das 38 combinações não muda, e as combinações novas e os cenários nomeados coincidem nas duas medições.

## Recuperação dos dados
`git revert`, rollback do código ou promoção do deployment anterior **não removem** o que já foi gravado no banco: a tabela `demand_signals` é compartilhada e a gravação independe do código publicado. A recuperação dos dados é separada:

| Passo | Comando | Efeito |
|---|---|---|
| Conferir | `npm run db:seed-demanda` (padrão `--verificar`) | Transação somente leitura. Mostra quantos dos 58 e dos 128 existem, valida o SQL com `EXPLAIN` e não grava |
| Gravar | `npm run db:seed-demanda -- --gravar --confirmar-banco-compartilhado` | Uma transação. Aborta se um original faltar ou divergir, ou se um id novo existir com outro conteúdo. Insere só o que falta (`on conflict do nothing`). Confere o resultado e desfaz tudo se a conferência falhar |
| Reverter | `npm run db:seed-demanda -- --reverter --confirmar-banco-compartilhado` | Uma transação. Remove **somente** os ids novos cujo conteúdo inteiro ainda é o declarado, aborta se algum original não estiver íntegro e confere que os 58 originais e qualquer outra linha permanecem. Um sinal novo alterado depois da gravação é **preservado**, listado e o comando sai com código 3 |
| Restaurar originais | `npm run db:seed` | Reescreve os 58 originais (upsert) se algum divergir |

Nenhuma tabela de sessão é referenciada nem alterada: `demand_signals` não tem chaves estrangeiras de entrada. Sessões abertas não têm linha apagada nem alterada; elas passam a ver a demanda nova (ou deixam de ver, após reverter) na próxima leitura.

## Plano de execução após a autorização de gravação
1. `npm run db:seed-demanda` (confirma 58/58 e 0/128; nada mudou desde a verificação).
2. `npm run db:seed-demanda -- --gravar --confirmar-banco-compartilhado`; repetir o comando padrão para confirmar 58/58 e 128/128; repetir `--gravar` e confirmar 0 inseridos.
3. `npm run test:integracao` contra o banco já com os 186 sinais (cria e remove só as próprias sessões), **antes das 20:30 de Brasília**; esta é a validação final de concorrência e transações que o PGlite não faz.
4. Sessões anônimas novas na produção: jornada prioritária (Cerâmica em Pinheiros), roteiro 1 (MPB à mesa na Aroeira), um cenário positivo e um negativo em cada um dos cinco bairros que ganham demanda, painel de Pinheiros e dos bairros novos, Radar e regressão geral.
5. Em caso de problema crítico: `--reverter` e nova verificação. Em seguida repetir os passos 3 e 4 com os 58 originais.
6. Atualizar evidências definitivas (painel do restaurante, docs/18 e docs/27, README) e registrar o resultado.

## Revisão da reversão: registros alterados depois da gravação
Pergunta: a reversão pode apagar um registro que alguém modificou depois? **Na primeira versão, sim**: apagava por id. Corrigido: o `delete` agora casa pelo id **e** por todos os campos declarados (região, atividade, perfil, pessoas, orçamento, dia, período, sintético). Uma linha nova alterada deixa de casar, não é apagada, é listada em `preservadosPorDivergencia` e o comando termina com código 3 e um aviso. A conferência final exige que as linhas presentes depois sejam exatamente as preservadas. `gravar` já recusava (`novos_divergentes`) um id novo existente com outro conteúdo. Cobertura: testes com cliente simulado e com SQL real (`NÃO apaga um sinal novo modificado…`, `não remove linhas alheias`, `recusa agir se um original estiver alterado`). Linhas fora dos 186 ids nunca são consideradas. Limite conhecido: uma alteração que devolva exatamente o conteúdo declarado é indistinguível do original e será apagada; nenhuma coluna de auditoria foi adicionada porque não há migration.

## Ambiente isolado (PGlite) e resultado
Dependência de desenvolvimento `@electric-sql/pglite` na versão exata `0.6.1` (WebAssembly; sem uso em produção, sem importação em `src/`, sem rede, sem `DATABASE_URL` real: o preparo troca a variável por um valor inerte). Os adaptadores de `tests/isolado/` só são usados pelas configurações `vitest.isolado*.config.ts`. O código da aplicação e os testes de integração existentes **não foram alterados**.

| Execução (SQL real, migrations 0000 a 0006 pelo migrador do drizzle) | Resultado |
|---|---|
| Migrations aplicadas; catálogo (15 restaurantes, 90 pratos, 17 produtores) e 58 sinais carregados | 7 migrations; 58 originais idênticos aos declarados |
| `--verificar` | Nada gravado; `EXPLAIN` de inserir e remover aceito; transação somente leitura recusa escrita |
| Inserir os 128 novos | 186 registros: 36/38/36/28/22/26 por bairro; originais e novos idênticos ao declarado |
| Reexecutar o seed (3 vezes) | 0 inseridos, estado idêntico, sem ids duplicados |
| Inserção parcial (40 de 128 já gravados) | Completa 88, sem duplicar |
| Falha no meio (conexão perdida após o `insert`) | Transação desfeita (58); nova tentativa grava 128 |
| Conferência final falha (gatilho que apaga uma linha inserida) | `verificacao_final`, transação desfeita (58) |
| Original alterado / id novo com outro conteúdo | `originais_alterados` / `novos_divergentes`, nada gravado |
| Reversão exclusiva | 128 removidos; 58 originais íntegros; resumo md5 de **todas** as outras tabelas (sessão completa criada antes) idêntico antes e depois de gravar e de reverter |
| Gravar, reverter, gravar de novo | Mesmo estado |
| Linha alheia / sinal novo alterado depois | Preservados |
| Jornadas e cenários com o código real do painel | 38 combinações originais idênticas com 58 e com 186; 116 depois; 7 para 15 restaurantes; cenários nomeados confirmados; reverter volta exatamente às 38 |
| Integração existente (80 testes) em PGlite com 58, com 186 e com o estado revertido | 80/80 nos três estados |

Testes unitários: 189 (153 anteriores, 18 de dados e cenários, 18 de operações). Tipos, lint e build sem erros. `npm run db:seed-demanda` no banco compartilhado: 58/58 originais, 0/128 novos, nada gravado.

### Achado fora do escopo: teste de integração depende da hora
`tests/integracao/visita.int.ts` usa 14 datas distintas, mas a janela de datas perde o dia de hoje depois do último horário (20:30, horário local). Depois disso o teste "outra sessão não enxerga nem altera a visita" falha com `Invalid time value`. Reproduzido no PGlite com o relógio real às 22:52 nos estados 58 e 186; é falha de dado de teste, não do banco nem da demanda. Para a execução isolada, o preparo fixa o relógio (apenas `Date`) às 09:00 do dia (`ISOLADO_RELOGIO_REAL=1` desativa). **Para a validação no Neon, rodar `npm run test:integracao` antes das 20:30 (horário de Brasília)**, ou o mesmo teste falhará. Não foi alterado, por estar fora do escopo.

## Diferenças entre o PGlite e o Neon (por que o isolado não substitui a validação final)
| Aspecto | Neon (real) | PGlite (isolado) | Consequência |
|---|---|---|---|
| Conexões | Pool via WebSocket; várias conexões concorrentes e sessões Postgres distintas | **Uma** conexão em processo, mutex interno | Todas as consultas e transações são **serializadas**; não existe disputa real |
| Testes de concorrência (19 usos de `Promise.all` em 5 arquivos: reservas, vagas, convites, Radar) | Exercitam bloqueios (`for update`, `for no key update`), restrições e `on conflict` sob disputa real | Passam por serialização, de modo quase trivial | **Não provam** a correção dos bloqueios nem a ausência de corridas. Só o Neon valida |
| Transações | Cada `begin`/`commit` é de uma conexão; duas gravações simultâneas não se misturam | `begin`/`commit` enviados por `query` na mesma conexão: duas gravações simultâneas do seed se misturariam na mesma transação | O seed é executado uma vez por vez (CLI); no Neon usa conexão própria. Concorrência do seed não foi testada |
| Impasse (deadlock) | Código dentro de `transaction` que usa o cliente externo apenas espera outra conexão | Trava a única conexão (impasse total) | Nenhum ocorreu; seria falha de teste, não de produção |
| Níveis de isolamento e `SKIP LOCKED`/esperas | Comportamento real do servidor | Aceitos, sem competição | Não exercitado |
| Driver e tipos | `@neondatabase/serverless` + `drizzle-orm/neon-serverless` | `drizzle-orm/pglite` (adaptadores em `tests/isolado/`) | Mapeamento de tipos (datas, inteiros, jsonb) é do driver; nenhuma divergência observada nas 80 + 14 execuções |
| Versão e extensões | Postgres gerenciado, `gen_random_uuid()` nativo | Postgres em WebAssembly, mesmas migrations | Migrations aplicaram sem alteração |
| Relógio | Hora real do servidor | `Date` fixado às 09:00 só na integração isolada | Ver achado acima |
| Latência, limites, timeouts, WebSocket | Reais | Inexistentes | Não avaliados |
| Dados | Banco compartilhado com sessões reais | Vazio, só catálogo e 58 sinais | Efeito sobre sessões existentes só se confirma no Neon |

**Os testes isolados não são substitutos da validação final no Neon.** Eles reduzem o risco da lógica e do SQL (provam a sintaxe, a atomicidade, a idempotência e a exclusividade da reversão com SQL real), mas a validação final continua obrigatória: `npm run test:integracao` contra o Neon (antes das 20:30) após a gravação e as sessões anônimas na produção.

## Decisão: o seed ampliado fica separado do `db:seed`
`npm run db:seed` continua carregando só o catálogo e os 58 sinais originais. A demanda ampliada vive em `npm run db:seed-demanda`, com modo padrão somente leitura e travas para gravar e reverter. Motivos: (1) `db:seed` é executado em fluxos rotineiros (instalação, recuperação do catálogo) e o banco é compartilhado com a produção, então um comando comum não pode alterar a demanda publicada; (2) a reversão exige poder separar os 128 ids novos dos originais, e um seed único misturaria os dois e daria a falsa impressão de que `db:seed` desfaz a ampliação; (3) a gravação precisa de autorização explícita e de conferência prévia; (4) `db:seed` reescreve (upsert) os originais e continua sendo o caminho para restaurá-los. Reavaliar a incorporação ao `db:seed` somente depois da validação em produção, com autorização.

## Riscos residuais
- O banco é compartilhado: gravar vale na hora para a produção e para o preview. Mitigação: gravação só após autorização, idempotente e reversível por ids.
- A simulação sem banco aproxima a ocupação das vagas (2 das 38 combinações originais diferem do caminho real); os números oficiais são os do caminho real. A confirmação definitiva vem das sessões anônimas na produção após a gravação.
- O PGlite não reproduz concorrência nem bloqueios do Neon: gravação e testes de concorrência só se validam no Neon.
- `visita.int.ts` falha depois das 20:30 (horário local) por dado de teste; rodar a integração no Neon antes desse horário.
- Sessões de teste abertas (até 7 dias) passam a ver os números novos do painel. Nenhuma linha delas muda.
- As capturas de evidência do painel (Pinheiros: 22 para 38 interesses) e o docs/18 (58 sinais) ficam defasados até a atualização final.
- O comando de gravação exige `--confirmar-banco-compartilhado`, mas continua sendo uma ação manual sobre dado compartilhado.
