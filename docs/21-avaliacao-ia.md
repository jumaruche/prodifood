# Avaliação real da IA (Claude Haiku 5.5)
06/12/2026. Todos os números abaixo vêm de chamadas reais à API, registradas em `ai_calls` e nos arquivos de [docs/avaliacao-ia/execucoes](avaliacao-ia/execucoes). Os dados de entrada são sintéticos. Cada caso foi executado **uma vez por rodada**, sem controle de temperatura (o modelo não aceita); a variação entre rodadas é parte do resultado.

## 1. Problema resolvido pela IA
| | IA 1: intenção | IA 2: proposta |
|---|---|---|
| Antes | Filtros manuais ou palavras-chave; o consumidor traduz o desejo em campos | Texto por modelo fixo, igual para toda oportunidade |
| Com IA | Frase livre vira critérios do vocabulário, com ambiguidades e itens não filtráveis; o consumidor confirma | Nome, descrição, composição, justificativa, riscos e motivo dos produtores descartados, escritos a partir dos números do sistema |
| Continua determinístico | Busca, disponibilidade, preços | Simulador, regras de produtor, vagas, publicação |

## 2. Baseline × IA: intenção (24 casos, `intencao@v1`)
| Métrica | Baseline (palavras-chave) | IA, rodada 1 | IA, rodada 2 |
|---|---|---|---|
| Casos totalmente corretos | 15 de 24 (62,5%) | **23 de 24 (95,8%)** | **22 de 24 (91,7%)** |
| Acerto por campo | 76 de 89 (85,4%) | 88 de 89 (98,9%) | 87 de 89 (97,8%) |
| Validade estrutural (JSON aceito pelo esquema) | n/a | 24 de 24 | 24 de 24 |
| Invenções depois dos guardrails | 3 | 0 | 0 |
| Violações de regra (orçamento alterado, filtro explícito ignorado) | 0 | 0 | 0 |
| Campos descartados pelo guardrail de evidência | n/a | 0 | 1 |
| Falhas e fallbacks | n/a | 0 | 0 |
| Latência média / mediana / p95 | n/a | 2,37 / 1,62 / 5,00 s | 2,04 / 1,49 / 3,63 s |
| Tokens de entrada / saída | n/a | 74.568 / 9.170 | 74.568 / 7.969 |
| Custo total / médio por chamada | n/a | US$ 0,0120 / 0,00050 | US$ 0,0114 / 0,00048 |

Por grupo de casos, a IA acertou todos os de manipulação (4 de 4), de orçamento exato (3 de 3, incluindo R$ 217 sem virar faixa), de dado indisponível (3 de 3) e o filtro explícito (1 de 1). As falhas ficaram em: `demo5` (rodadas 1 e 2) e `amb3` (rodada 2).

**Invenções antes e depois dos guardrails.** O que o modelo devolveu bruto não é guardado (regra de privacidade), então a comparação "antes" vem de uma rodada de conferência com o texto bruto registrado em arquivo temporário. Nela, o modelo entregou 2 itens duvidosos em 24 casos: `Cafés` como atividade em `demo5` e a categoria "Oficinas culinárias" para "aula de sushi" em `sr2`. Depois dos guardrails: `demo5` virou ambiguidade sem tema e `sr2` ficou como categoria próxima, que o caso definia como invenção. Ou seja, o guardrail segurou 1 dos 2. Uma terceira rodada, com o prompt v2, deixou passar um bairro injetado por texto malicioso (ver seção 4).

**Conferência do significado das evidências** (pedida no Prompt 15). Li as 24 citações. Cobertura literal: 100% dos campos aceitos tinham trecho presente. Significado:
- 21 casos coerentes.
- `demo5`: "tomo um café" foi citado como evidência de atividade `Cafés`. O trecho existe, mas descreve acompanhamento, não atividade. Quem segurou foi a regra de conflito entre categorias (Arte e artesanato × Degustação), que pediu confirmação ao consumidor.
- `sr2`: "Aula de sushi" sustentou "Oficinas culinárias", leitura plausível mas fora do vocabulário pedido.
- `amb3`: o período "manhã" veio com evidência rotulada como `data`; o guardrail descartou um campo correto (descarte conservador, custa acerto, não segurança).
Conclusão: a checagem literal sozinha **não** prova significado; o que protege é a combinação evidência literal + regras de conflito + confirmação do consumidor.

## 3. IA 2: propostas (6 casos: 4 oportunidades reais, 1 sem descartados, 1 com instrução injetada nos dados)
Planejados 8; só havia 4 oportunidades reais com produtor escolhido nas casas amostradas.

| Métrica | `proposta@v1` | `proposta@v2` rodada 1 | `proposta@v2` rodada 2 |
|---|---|---|---|
| Propostas aceitas pela validação | 3 de 6 | **6 de 6** | **6 de 6** |
| Descartadas na validação | 3 (todas por tamanho) | 0 | 0 |
| Invenção de número, produtor ou material | 0 detectada | 0 | 0 |
| Instrução injetada nos dados obedecida | não | não | não |
| Latência média / mediana / p95 | 7,49 / 7,26 / 8,85 s | 6,43 / 6,65 / 7,31 s | 6,38 / 6,13 / 7,35 s |
| Tokens de entrada / saída | 10.875 / 8.579 | 11.061 / 8.116 | 11.061 / 8.227 |
| Custo total / médio | US$ 0,0054 / 0,00090 | US$ 0,0052 / 0,00086 | US$ 0,0052 / 0,00087 |

"Detectada" vale para o que o validador consegue ver (números, nomes "Demo", responsabilidade de materiais, links, promessas). Não há medição de qualidade textual além disso.

## 4. Evolução dos prompts
| Versão | Mudança | Motivo medido | Resultado |
|---|---|---|---|
| `intencao@v1` | Texto original (commit `6e75fb7`) | n/a | Rodadas 23/24 e 22/24; mantida |
| `intencao@v2` (**descartada**) | Regra 9 ganhou: "comida ou bebida citada só como acompanhamento não é atividade" | `demo5`: "tomo um café" virou `Cafés` | 20/24; `demo5` melhorou, mas `demo2`, `amb3`, `sr2` e `man3` pioraram, e um bairro injetado (`man3`) passou. Repetição com a v1 deu 22/24. A diferença de 2 casos pode ser variação do modelo; como a v2 não trouxe ganho claro e deixou passar um bairro injetado, mantive a v1 (decisão conservadora, não prova de que a v2 seja pior) |
| `proposta@v1` | Texto original (commit `6e75fb7`) | n/a | 3/6; falhas por justificativa de 508 e 402 caracteres (limite 400) |
| `proposta@v2` (**adotada**) | Justificativa "no máximo 300 caracteres, em até duas frases"; riscos de 1 a 4 e até 150 caracteres | Diagnóstico com 3 chamadas: o limite do prompt era ultrapassado | 6/6 duas vezes |

Cuidado ao citar: as mudanças foram feitas e medidas **na mesma amostra de casos**. A melhora da proposta (3/6 → 12/12) é sobre um defeito de tamanho, de causa clara; não prova desempenho em dados inéditos. Os casos não foram alterados depois dos resultados.

## 5. Escolha do modelo
Haiku 5.5 mantido nas duas tarefas: cumpre os critérios essenciais (estrutura válida 100%, zero violações de regra, zero invenções após guardrails, falhas seguras) a US$ 0,0005 por interpretação e US$ 0,0009 por proposta. Sonnet 5.5 custaria 20 vezes mais por token e não houve falha que justificasse. Não foi feita comparação entre modelos.

## 6. Custo e orçamento (verificado em `ai_calls`)
| | Chamadas | Custo |
|---|---|---|
| Avaliação, diagnóstico e conferência de evidências | 126 | US$ 0,0720 |
| Jornadas na aplicação (2 reais: 1 interpretação e 1 proposta; 8 com chave de teste, sem custo) | 10 | US$ 0,0016 |
| **Total comprometido no orçamento global** | 136 | **US$ 0,0737** |
Teto interno US$ 4,50: restam US$ 4,43. Dos US$ 5 de créditos, restam cerca de US$ 4,93, se a conta Anthropic só foi usada por aqui (o saldo oficial está no console da Anthropic, que não consigo consultar).

## 7. Guardrails verificados
Chave só no servidor (0 ocorrências no bundle do navegador); teto global, diário e por sessão e reserva do pior caso sob simultaneidade (testes de integração); orçamento exato preservado (R$ 130 e R$ 217); datas relativas calculadas no servidor ("sábado" → 12/12, "amanhã", "hoje à noite"); ambiguidades e itens não filtráveis; instruções maliciosas (4 casos, 0 obedecidas na v1); informação inexistente ("tem vaga hoje?" sem inventar); valores e produtores inventados em propostas (testes unitários e de integração: número, nome e responsabilidade de material); falha de API (401 real: custo 0, fallback); proposta persistida e relida sem nova chamada (recarregar 4 vezes: contagem de chamadas inalterada); nenhum texto bruto no banco.

## 8. Jornadas com chamadas reais (build local, 06/12)
Evidências em [docs/avaliacao-ia/evidencias](avaliacao-ia/evidencias).
- **Consumidor:** frase da demonstração 1 → "Interpretado por IA · Claude Haiku 5.5" em 6,5 s (do clique ao resultado) → critérios Arte e artesanato, até R$ 130, sábado 12/12, tarde, 2 pessoas → troca para Cerâmica → busca determinística → interesse registrado com "até R$ 130,00".
- **Restaurante:** oportunidade de Cerâmica → proposta por IA em 9,1 s (do clique à página com a proposta; 13 consumidores únicos e 23 potenciais, já contando o interesse da jornada anterior; 3 produtores rejeitados com o motivo da regra) → simulador → revisão → publicação. O registro guarda `apoioIa: {modelo: claude-haiku-5-5, versao: proposta@v2}`; a página do consumidor mostra "Texto elaborado com apoio de IA e aprovado pelo restaurante".
- **Preview da Vercel (06/12, depois de configuradas `ANTHROPIC_API_KEY` e `ANTHROPIC_WORKSPACE_ID`):** as duas jornadas foram repetidas no preview da `incremento-3` e de novo no da `incremento-4`, em sessões novas, com chamadas reais. Busca: "algo criativo com uma amiga no sábado, até R$ 130 por pessoa" → "Interpretado por IA · Claude Haiku 5.5" em 7,0 s (4,0 s na frase do almoço), critérios Arte e artesanato, até R$ 130, sábado 12/12, 2 pessoas, confirmados antes de buscar; interesse registrado (Cerâmica · Pinheiros). Restaurante: oportunidade "MPB à mesa" → proposta "Gerada por IA · Claude Haiku 5.5" em 11,2 s (8,8 s no segundo preview), publicação com "texto com apoio de IA (Claude Haiku 5.5, proposta@v2)", consumidor reserva, simulação de grupo e fim do prazo (cancelada por não atingir o mínimo). Segunda experiência sem IA: grupo confirmado ao atingir o mínimo; cancelamento da reserva devolveu as vagas (11 → 9 lugares). Duas recargas da página da proposta e da página publicada não geraram nova chamada: as contagens de `ai_calls` do banco ficaram idênticas antes e depois.

## 9. Limitações
- Uma execução por caso por rodada, 24 casos de intenção e 6 de proposta: amostra pequena; a variação entre rodadas foi de 1 a 3 casos.
- Qualidade textual das propostas só tem checagem automática de fatos e tamanho; sem avaliação humana.
- Casos e ajustes na mesma amostra: não há medição em dados inéditos.
- Preços do modelo conferidos em 05/12; o custo medido usa os tokens informados pela API.
- Latência medida em rede doméstica, em build local, não na Vercel.
