# iFood Comer Fora

Projeto individual de avaliação GenAI 2027 — AI Builder. Proposta conceitual independente de evolução do Comer Fora, sem integração oficial com iFood.

**Link:** https://prodifood.vercel.app

**Status (07/12/2026): entrega final (tag `entrega-final`, merge `d2ec8fc`).** Em produção, na `main`, os Incrementos 0 a 5 com a demanda ampliada (186 sinais) e o lote 1 do refinamento visual, desenvolvimento encerrado ([estado, arquitetura, testes e limites](docs/23-entrega-final.md)): descobrir (filtros, reserva, busca por IA com critérios confirmados, interesse não atendido), crescer (demanda e ociosidade, produtores, proposta por IA, simulador, publicação, experiências com mínimo de participantes), Go (pedido antecipado, pagamento e transporte **simulados**, planejamento de saída e preparo, atraso, cozinha, estorno simulado, avaliação) e Orquestração e engajamento (terceiro perfil, o produtor de experiências; detecção automática de oportunidades, convites, proposta comercial, aprovação do restaurante e confirmação do produtor, notificações "Seu interesse virou realidade!" e Radar Comer Fora **simulado**). A IA (Claude Haiku 5.5) interpreta pedidos e escreve propostas; cálculos, capacidade, convites e decisões são regras determinísticas, com fallback identificado e teto de gasto. Dados sintéticos; nenhuma hipótese comercial foi validada. **283 testes** (203 unitários + 80 de integração no Neon); custo acumulado da IA US$ 0,0905 de US$ 5 (158 chamadas). Roteiros (incluindo a versão de 4 a 5 minutos): [docs/24](docs/24-roteiros-de-demonstracao.md). Índice de capturas: [docs/27](docs/27-indice-de-evidencias.md); capturas definitivas em `docs/evidencias-entrega-final`; limitações visuais em [docs/16](docs/16-acervo-de-imagens.md#limitações-visuais-restantes).

## Como executar
Node 24. `npm install`, copiar `.env.example` para `.env.local` com as variáveis do Neon (e, para a IA, `ANTHROPIC_API_KEY` e `ANTHROPIC_WORKSPACE_ID`; sem elas a IA fica indisponível e o fallback é usado), `npm run db:migrate`, `npm run db:seed`, `npm run dev`. Demanda ampliada (já gravada no banco compartilhado em 06/12/2026: 186 sinais = 58 originais + 128 sintéticos novos, nos seis bairros e nas 18 atividades): `npm run db:seed-demanda` só verifica; gravar e reverter exigem `--gravar` ou `--reverter` com `--confirmar-banco-compartilhado`, e a reversão remove somente os 128 ids novos (docs/29). `npm run db:seed` continua carregando só os 58 originais. Verificações: `npm run check` (203 testes unitários), `npm run test:integracao` (80 testes no banco real; rodar a qualquer hora, o teste de visita não depende mais do horário), `npm run test:isolado` e `npm run test:isolado:demanda` (os mesmos 80 testes e 14 de demanda em PGlite, sem rede e sem tocar no banco compartilhado; não substituem o Neon), `npm run verificar:exposicao` (rodar uma vez: o firewall da Vercel reage a varreduras) e `npm run ia:avaliar` (consome crédito real).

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
- [22 Incremento 4: Go, reserva inteligente](docs/22-incremento-4.md)
- [23 Entrega final: estado, arquitetura, testes, limites e riscos](docs/23-entrega-final.md)
- [24 Roteiros de demonstração](docs/24-roteiros-de-demonstracao.md)
- [25 Incremento 5: refinamento](docs/25-incremento-5-refinamento.md)
- [26 Incremento 5: orquestração e engajamento, implementação e validação](docs/26-incremento-5.md)
- [27 Índice consolidado de evidências (Incrementos 0 a 5)](docs/27-indice-de-evidencias.md)
- [Histórico de uso de IA](prompts/historico.md)

Entrega: 07/12/2026. Usar somente dados sintéticos ou públicos permitidos, sem dados pessoais reais, dados internos ou segredos. Resultados simulados não constituem validação de negócio.
