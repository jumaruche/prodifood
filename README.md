# iFood Comer Fora

Projeto individual de avaliação GenAI 2027 — AI Builder. Proposta conceitual independente de evolução do Comer Fora, sem integração oficial com iFood.

**Link:** https://prodifood.vercel.app

**Status (05/12/2026):** Incrementos 0 e 1 publicados. O consumidor filtra restaurantes fictícios, consulta cardápio e horários, reserva e cancela; o restaurante consulta as reservas da própria sessão. Também publicados um acervo de imagens ilustrativas e a nova Início. Experiências, demanda, IA, pré-pedido, transporte e cozinha ainda não foram construídos: o protótipo do Incremento 2 foi ajustado e aguarda aprovação final ([docs/17](docs/17-incremento-2-refinamento.md)). Nenhuma hipótese comercial foi validada. Detalhes e limitações em [docs/15](docs/15-incremento-1.md).

## Como executar
Node 24. `npm install`, copiar `.env.example` para `.env.local` com as variáveis do Neon, `npm run db:migrate`, `npm run dev`. Verificações: `npm run check` e `npm run verificar:exposicao`.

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
- [17 Incremento 2: refinamento e protótipo](docs/17-incremento-2-refinamento.md)
- [Histórico de uso de IA](prompts/historico.md)

Entrega: 07/12/2026. Usar somente dados sintéticos ou públicos permitidos, sem dados pessoais reais, dados internos ou segredos. Resultados simulados não constituem validação de negócio.
