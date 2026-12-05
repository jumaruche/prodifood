# Avaliação de modelos — protocolo
04/12/2026. Protocolo proposto. Nenhuma chamada à API foi feita e não há resultados.

## Referência oficial consultada em 04/12/2026
| Modelo | ID | Entrada / saída por milhão de tokens | Esforço padrão |
|---|---|---|---|
| Claude Haiku 5.5 | `claude-haiku-5-5` | US$ 0,10 / 0,50 (prompts até 100 mil tokens) | medium |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | US$ 2 / 10 | high |
| Claude Opus 5.5 | `claude-opus-5-5` | US$ 4 / 20 | não consultado |

Os três constam como compatíveis com saída estruturada (`output_config.format`, JSON Schema). Limitações, obtidas de resumo de página truncada: sem restrições numéricas ou de tamanho de texto no schema, e objetos com `additionalProperties: false`. Essas validações ficam no servidor, com Zod.

Fontes: https://platform.claude.com/docs/en/about-claude/pricing , https://platform.claude.com/docs/en/about-claude/models/overview , https://platform.claude.com/docs/en/build-with-claude/structured-outputs

## Comparação
Candidatos: Haiku 5.5 e Sonnet 5.5. Cerca de 20 frases sintéticas por tarefa (intenção e proposta), com resposta esperada escrita antes da execução, incluindo ambiguidade, orçamento impossível, ausência de candidatos e tentativa de injeção de instruções.

| Critério | Medida | Limiar proposto |
|---|---|---|
| Acurácia | Campos de intenção corretos | ≥ 85% |
| Estrutura | JSON válido no schema | 100% |
| Restrições | Violações de orçamento ou disponibilidade aceitas pela validação | 0; registrar também quantas o modelo tentou |
| Fundamentação | IDs ou fatos fora dos registros | 0 |
| Latência | p95 por tarefa | intenção ≤ 4 s; proposta ≤ 10 s |
| Custo | Tokens reais × preço | registrar por execução |

Regra de escolha: o modelo mais barato que cumprir os limiares. Amostra pequena: indica, não prova.

## Orçamento
Estimativa com premissa de até 3 mil tokens de entrada e 2 mil de saída por chamada, 40 chamadas por modelo: cerca de US$ 0,05 (Haiku) e US$ 1,04 (Sonnet) por rodada. Teto proposto: US$ 5 para avaliação e demonstração, com limite de gasto no console e teto diário no aplicativo. Pendente de autorização; requer chave de API da conta pessoal.
