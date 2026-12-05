# Registro de decisões
## 04/12/2026
- Confirmado pela candidata: explorar a opção Comer Fora e organizar o projeto com etapas de produto; repositório como fonte de documentação.
- Direção preferida, ainda sujeita ao discovery: combinar Momentos, Além do cardápio, Radar e viabilidade financeira, com orçamento e reserva.
- Nome definido pela candidata: iFood Comer Fora.
- Proposta de fluxo: interesse → oportunidade → simulação → aprovação/publicação → reserva persistida.
- Propostas adiadas: transporte real, pagamentos, fidelidade integrada, votação coletiva e laboratório completo; evitar dependência de APIs internas.
- Stack sugerida, não aprovada definitivamente: Next.js, Supabase, Vercel e API de LLM.
- Risco principal levantado pela candidata: restaurante não deve assumir compra de materiais ou produção especializada. Alternativa a avaliar: produtor externo responsável por atividade e materiais.

## Governança
Registrar decisão, data, alternativas, justificativa, evidência, status e impacto. Distinguir proposta de IA, escolha da candidata e resultado observado. Não marcar testes como executados sem evidência. Priorizar fluxo funcional sobre quantidade de funcionalidades.

## Revisão de naming — 04/12/2026
A candidata decidiu manter o nome Comer Fora, preservando a identidade da vertical existente. A proposta é uma evolução conceitual do produto, não uma nova marca. Discover, Go e Growth são rótulos internos de módulos, não marcas independentes.

## Infraestrutura — 04/12/2026
Candidata escolheu Vercel para hospedagem e banco integrado. Recomendação: PostgreSQL via Neon Marketplace, substituindo a sugestão anterior de Supabase. Provisionamento pendente; detalhes em docs/11-arquitetura-infraestrutura.md.
