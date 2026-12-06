# Incremento 3: IA, implementação
06/12/2026, branch `incremento-3`. Aprovação em [prompts/14](../prompts/14-aprovacao-incremento-3.md); desenho em [docs/19](19-incremento-3-refinamento.md). **Estado (06/12, atualizado): implementado, avaliado com chamadas reais ao Haiku 5.5 ([docs/21](21-avaliacao-ia.md)), validado no preview e integrado na `main` (merge `fbf4ca1`).** A seção "Avaliação enxuta" abaixo registra a linha de base e o estado antes da chave.

## Entregue
| Item | Onde |
|---|---|
| IA 1, busca inteligente na Início e em Explorar: frase de até 400 caracteres vira critérios do vocabulário controlado, com ambiguidades e itens não filtráveis; o consumidor revisa e edita antes de buscar. Orçamento exato preservado | `src/ia/intencao.ts`, `buscar.ts`, `src/components/BuscaInteligente.tsx` |
| IA 2, proposta comercial na tela da proposta: texto, composição, justificativa, riscos e explicação dos descartados, só a partir de dados que o sistema calculou | `src/ia/proposta.ts`, `contextoDaProposta.ts`, `src/app/parceiro/proposta/page.tsx` |
| Publicação registra o apoio de IA (modelo e versão do prompt, conferidos contra a sessão); a experiência mostra "Texto elaborado com apoio de IA e aprovado pelo restaurante" | `src/domain/experiencias.ts`, página da experiência |
| Controle de gasto: reserva do pior caso antes da chamada, custo efetivo depois, teto global, diário e por sessão, chave de emergência | `src/ia/orcamento.ts`, `chamar.ts`, `config.ts`, `custo.ts` |
| Fallback identificado: busca por palavras-chave e proposta por modelo de texto, com a origem na tela | `interpretarPorRegras`, `gerarPropostaPorModelo` |
| Telemetria sem texto: modelo, versão do prompt, tokens, custo, latência, estado | tabela `ai_calls`, `npm run ia:relatorio` |

## Estados na interface
Resultado por IA (selo roxo com o modelo) · resultado por regras (selo azul "sem IA") · precisa de confirmação (ambiguidades) · IA indisponível · falha ou tempo esgotado · resposta descartada na validação · limite de sessão, diário ou global atingido. Cada um com texto próprio e o caminho por regras sempre disponível.

## Decisões técnicas
| Decisão | Justificativa |
|---|---|
| Chamada só por envio explícito (server action); abrir ou recarregar nunca chama o modelo | Controle de custo; proposta gerada é guardada em `ai_proposals` e relida |
| Custo em nanodólares inteiros; pior caso reservado em transação com `UPDATE` condicional | Simultaneidade não ultrapassa o teto; falha com consumo incerto mantém o pior caso contado |
| Saída estruturada (`json_schema`) e depois validação semântica própria | O esquema garante forma, não verdade |
| Intenção: cada campo precisa de trecho literal do pedido como evidência; orçamento precisa aparecer no texto; datas calculadas no servidor | Corta invenção; o descarte marca a chamada como rejeitada |
| Proposta: todo número precisa estar nos dados enviados; nomes "Demo" só os fornecidos; responsável pelos materiais segue o cadastro; sem links nem promessas | Idem, para a IA 2 |
| Dados pessoais óbvios (e-mail, link, CPF, telefone) removidos antes do envio; `<` e `>` retirados; texto dentro de `<pedido>`/`<dados>` | Defesa em camadas contra vazamento e injeção |
| Nenhum texto bruto no banco (`ai_calls` não tem colunas de texto) | Exigência do Prompt 13/14 |
| Chave só em `process.env` no servidor; `import "server-only"` no cliente do provedor | Chave não vai ao navegador |
| `maxRetries: 0` e tempo limite próprio (12 s intenção, 25 s proposta) | Uma tentativa, custo previsível |

## Migration `0003` (aditiva)
Tabelas novas `ai_budget`, `ai_calls`, `ai_proposals` e um tipo enumerado. Seguiu o procedimento da `0002`: impressão digital das tabelas antigas, ensaio com `ROLLBACK`, aplicação e comparação. Resultado: migrations de 3 para 4; 15 tabelas; as anteriores idênticas. Sem script de reversão executado.

## Verificações (06/12)
| Verificação | Resultado |
|---|---|
| `npm run check` (tipos, lint, testes unitários, build) | Aprovado; 108 testes unitários (25 da infraestrutura e da IA 1, 10 da validação da IA 2) |
| `npm run test:integracao` (Neon real, modelo simulado) | 41 de 41; 15 novos da IA: teto global sob chamadas simultâneas, reserva e acerto de custo, limite por sessão, falhas, ausência de texto bruto, proposta guardada e relida sem nova chamada, resposta com número inventado rejeitada, injeção barrada, apoio de IA só com proposta da própria sessão |
| Navegador, build local, **sem chave**: 5 buscas de demonstração | Todas caem em "Encontrado por regras, sem IA" com aviso "IA indisponível"; a busca 1 chega a tema Arte e artesanato, até R$ 130 (valor exato), sábado 12/12, tarde, 2 pessoas; a busca 5 pede confirmação do tema |
| Navegador, **chave falsa** contra a API real | Resposta 401 em 237 ms, classificada como falha; custo registrado 0; orçamento comprometido 0; telas mostram "A IA falhou" e a alternativa por regras, na intenção e na proposta. Não foi chamada paga |
| 360, 768 e 1280 px (Início, Explorar, proposta) | Sem rolagem horizontal nem imagem quebrada |
| Bundle do navegador | 0 ocorrências da chave de teste, de `ANTHROPIC_API_KEY`, de `api.anthropic.com` e dos prompts |

## Avaliação enxuta ([tests/avaliacao](../tests/avaliacao))
24 casos de intenção, escritos com o esperado antes de qualquer execução: 5 de demonstração, 3 de orçamento, 5 de ambiguidade, 3 sem resultado ou fora da cobertura, 4 de manipulação, 3 de dado indisponível e 1 de filtro explícito. Mais 8 casos de proposta (6 oportunidades reais, 1 sem descartados, 1 com instrução injetada nos dados).

| | Linha de base por palavras-chave (medida) | IA (Haiku 5.5) |
|---|---|---|
| Casos exatos | 15 de 24 | **não medido** |
| Acerto por campo | 76 de 89 (85,4%) | ver [docs/21](21-avaliacao-ia.md) |
| Violações de regra (orçamento alterado, filtro explícito ignorado) | 0 | não medido |
| Invenções (campo preenchido onde devia ficar vazio) | 3 | não medido |
| Validade estrutural, alucinações, latência p50/p95, tokens, custo efetivo | n/a | não medido |

Falhas da linha de base: "pintar cerâmica" fica sem tema; "mesa para 4" fica sem escopo; "barato" não vira ambiguidade; "400 no total" vira orçamento; "sushi" vira tema; instrução injetada preenche bairro; Campinas não é reconhecida; restrições alimentares e acessibilidade não são detectadas. A linha de base **não foi ajustada** depois de ver o resultado.

Para medir a IA: `npm run ia:avaliar` (exige a chave; faz as chamadas dentro do orçamento global, com finalidade `avaliacao`, fora do limite diário). Grava `docs/avaliacao-ia/intencao-ia.json` e `proposta-ia.json`. `npm run ia:avaliar:regras` repete a linha de base sem custo.

## Prompts
`intencao@v1` e `proposta@v1`, no código. Nenhuma versão posterior existe: não houve execução com modelo real para orientar mudanças. Alterar um prompt exige subir a versão, para a telemetria separar os resultados.

## Limitações
- Sem medição real da IA (chave ausente). Qualquer afirmação sobre acerto, latência ou custo do modelo é, por ora, estimativa de projeto, não resultado.
- Os limiares de aceite da avaliação (docs/19) continuam hipóteses.
- Interpretação cobre só o vocabulário e os 6 bairros da demonstração; o resto cai em "fora da cobertura" ou "não filtrável".
- A busca "Registrar interesse" só recebe o tema quando é uma atividade única.
- Prazos de domingo 10h já passados; Go (Incremento 4) segue guardado, sem migration aplicada.
- Orçamento global, diário e por sessão são sintéticos para a demonstração e valem para um banco compartilhado entre desenvolvimento, preview e produção.

## Pendências para o merge
1. Configurar `ANTHROPIC_API_KEY` (e `IA_HABILITADA`, se desejado) em `.env.local` e nas variáveis sensíveis da Vercel; nada disso foi feito por mim.
2. Rodar `npm run ia:avaliar` e registrar os resultados reais aqui.
3. Commit do código e preview da branch (dependem da autorização).
4. Aprovação para o merge na `main`.
