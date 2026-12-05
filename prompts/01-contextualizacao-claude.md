# Prompt 01 — contextualização e revisão crítica
Data: 04/12/2026. Ferramenta: Claude Code; modelo efetivo não confirmado. Resposta enviada pela candidata na conversa. Nenhuma alteração de código ou arquivo foi realizada pelo Claude nesta execução, segundo seu relato.

## Prompt fornecido à candidata
Você atuará como meu assistente de engenharia de software no desenvolvimento de uma proposta de evolução do iFood Comer Fora para o case GenAI 2027 — AI Builder.

Antes de implementar qualquer código:
1. Leia o README.md e todos os documentos das pastas docs/ e prompts/.
2. Compreenda o objetivo estratégico, os requisitos, as decisões de produto, as regras de negócio e as restrições do desafio.
3. Considere o PRD e as decisões mais recentes como referência principal.
4. Identifique inconsistências, ambiguidades, riscos técnicos e possíveis excessos de escopo.
5. Analise o ambiente de desenvolvimento atual.
6. Proponha uma estrutura de implementação incremental.

Stack tecnológica definida: Next.js com App Router, TypeScript, Tailwind CSS, PostgreSQL via Neon integrado à Vercel, Drizzle ORM, Vercel, GitHub.

Princípios: manter nome iFood Comer Fora; dados sintéticos; não inventar requisitos, testes ou evidências; proteger credenciais; separar regras determinísticas de IA; priorizar fluxos completos; responsividade; não alterar decisões sem aprovação; registrar decisões, limitações, testes e aprendizados; não realizar commits/deploys sem autorização; respeitar escopo aprovado.

Neste primeiro momento, não escreva código nem altere arquivos. Apresente seu entendimento do produto, os riscos identificados, eventuais inconsistências na documentação e um plano técnico incremental para minha aprovação. Seja crítico. Não concorde automaticamente com as decisões documentadas.

Nota: registro do prompt fornecido, com lista de princípios condensada; não há confirmação independente de que foi colado literalmente.

## Texto literal recebido pelo Claude Code
Acrescentado em 04/12/2026 a partir da própria sessão. Modelo: Claude Sonnet 5.5.

```text
Você atuará como meu assistente de engenharia de software no desenvolvimento de uma proposta de evolução do iFood Comer Fora para o case GenAI 2027 — AI Builder.

Antes de implementar qualquer código:

1. Leia o README.md e todos os documentos das pastas docs/ e prompts/.
2. Compreenda o objetivo estratégico, os requisitos, as decisões de produto, as regras de negócio e as restrições do desafio.
3. Considere o PRD e as decisões mais recentes como referência principal.
4. Identifique inconsistências, ambiguidades, riscos técnicos e possíveis excessos de escopo.
5. Analise o ambiente de desenvolvimento atual.
6. Proponha uma estrutura de implementação incremental.

Stack tecnológica definida:
- Next.js com App Router
- TypeScript
- Tailwind CSS
- PostgreSQL via Neon, integrado à Vercel
- Drizzle ORM
- Vercel para hospedagem
- GitHub para versionamento

Princípios obrigatórios:
- O nome do produto deve permanecer iFood Comer Fora.
- Utilizar exclusivamente dados sintéticos no ambiente demonstrativo.
- Não inventar requisitos, resultados de testes ou evidências.
- Não expor credenciais.
- Separar regras determinísticas de funcionalidades de IA generativa.
- Priorizar fluxos completos e funcionais.
- Desenvolver uma interface responsiva, mobile first para consumidores e desktop first para restaurantes.
- Não alterar decisões de produto sem minha aprovação.
- Registrar decisões técnicas, limitações, testes e aprendizados.
- Não realizar commits ou deploys sem minha autorização.
- Não implementar funcionalidades fora do escopo aprovado.

Neste primeiro momento, não escreva código nem altere arquivos. Apresente seu entendimento do produto, os riscos identificados, eventuais inconsistências na documentação e um plano técnico incremental para minha aprovação.

Seja crítico. Não concorde automaticamente com as decisões documentadas.
```

## Resultado observado (relato fornecido)
Claude afirmou ter lido 13 documentos, sem alterar arquivos. Identificou nove inconsistências (README desatualizado, stack, aprovação Go, status discovery, tempo de pitch, estados de pedido, prazo de eventos, conclusão de visita e restrições alimentares), ambiguidades de schema, riscos de concorrência, abuso de API, isolamento, latência e autenticação. Relatou contas CLI distintas da proprietária do repositório; identidades de terceiros omitidas aqui. Propôs deploy inicial, ciclo determinístico antes da IA, avaliação com cerca de 20 frases e Go por último.

## Avaliação e melhoria proposta
Resposta útil e crítica. Manter Go como P0 enxuto conforme preferência anterior da candidata; preservar métrica abrangente de visitas concluídas e medir reservas de experiências como indicador auxiliar; incluir conclusão de visita e retorno mínimo se aprovado. Aceitar correção do tempo: 8 minutos incluem apresentação do case e demonstração. Resolver contas antes de provisionar ou fazer push. Revisar compatibilidade e preços nas fontes oficiais antes de fixar versão/modelo. Não declarar pesquisa primária ou testes concluídos. As novas sugestões ainda aguardam decisão da candidata. Próximo prompt deve fechar ambiguidades e autorizar somente fundação depois de verificar autenticação, orçamento e prazo.
