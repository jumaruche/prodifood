# iFood Comer Fora

Projeto individual de avaliação GenAI 2027 — AI Builder. Proposta conceitual independente de evolução do Comer Fora, sem integração oficial com iFood.

**Link:** https://prodifood.vercel.app

**Status (05/12/2026):** em produção estão os Incrementos 0, 1 e 2: filtros, cardápio, reserva de mesa e cancelamento; interesse não atendido, demanda e ociosidade, produtores, simulador, publicação, experiências com mínimo de participantes e modo viagem ([docs/18](docs/18-incremento-2.md)). IA (implementada na branch `incremento-3`, avaliada com o modelo real: [docs/21](docs/21-avaliacao-ia.md)), o Go (pré-pedido, pagamento e transporte simulados, cozinha e atraso) está implementado na branch `incremento-4`, ainda sem merge ([docs/22](docs/22-incremento-4.md)). Dados sintéticos; nenhuma hipótese comercial foi validada.

## Como executar
Node 24. `npm install`, copiar `.env.example` para `.env.local` com as variáveis do Neon, `npm run db:migrate`, `npm run db:seed`, `npm run dev`. Verificações: `npm run check`, `npm run test:integracao` e `npm run verificar:exposicao`.

Hipótese central: conectar interesses de consumidores à capacidade ociosa de restaurantes por meio de experiências gastronômicas, eventualmente com produtores externos, e reduzir a espera em refeições com reserva e pré-pedido.

## Documentação
Referência vigente: [PRD](docs/09-prd.md) e [registro de decisões](docs/03-decisoes.md).

- [01 Briefing e critérios](docs/01-briefing.md)
- [02 Discovery e hipóteses](docs/02-discovery.md)
- [03 Decisões](docs/03-decisoes.md)
- [04 Alinhamento estratégico](docs/04-alinhamento-estrategico.md)
- [05 Análise AS IS](docs/05-analise-as-is.md)
- [06 Benchmarking](docs/06-benchmarking.md)
- [07 Definição e priorização (histórico)](docs/07-definicao-e-priorizacao.md)
- [08 Revisão de escopo Go (histórico)](docs/08-revisao-escopo-jornada-go.md)
- [09 PRD](docs/09-prd.md)
- [10 UX e arquitetura da informação](docs/10-ux-arquitetura-informacao.md)
- [11 Infraestrutura](docs/11-arquitetura-infraestrutura.md)
- [12 Modelagem de dados](docs/12-modelagem-dados.md)
- [13 Incremento 0](docs/13-incremento-0.md)
- [14 Avaliação de modelos](docs/14-avaliacao-modelos.md)
- [15 Incremento 1](docs/15-incremento-1.md)
- [16 Acervo de imagens](docs/16-acervo-de-imagens.md)
- [17 Incremento 2: refinamento e protótipo (histórico)](docs/17-incremento-2-refinamento.md)
- [18 Incremento 2: implementação](docs/18-incremento-2.md)
- [19 Incremento 3: refinamento da IA](docs/19-incremento-3-refinamento.md)
- [20 Incremento 3: IA, implementação](docs/20-incremento-3.md)
- [21 Avaliação real da IA (baseline × Haiku 5.5, prompts, custo)](docs/21-avaliacao-ia.md)
- [22 Incremento 4: Go, reserva inteligente (branch, sem merge)](docs/22-incremento-4.md)
- [Histórico de uso de IA](prompts/historico.md)

Entrega: 07/12/2026. Usar somente dados sintéticos ou públicos permitidos, sem dados pessoais reais, dados internos ou segredos. Resultados simulados não constituem validação de negócio.
