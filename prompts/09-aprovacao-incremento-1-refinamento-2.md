# Prompt 09 — aprovação do Incremento 1 e refinamento do Incremento 2
05/12/2026. Ferramenta: Claude Code (Claude Sonnet 5.5). Texto integral.

## Prompt
````markdown
Aprovo o Incremento 1. Vamos iniciar o refinamento do Incremento 2 — Discover e Growth.

A partir deste incremento, adotaremos um processo com etapas obrigatórias de aprovação:

1. Entendimento e refinamento dos requisitos.
2. Resolução de dúvidas e decisões de produto.
3. Criação de Artifact navegável e comentável de alta fidelidade.
4. Aprovação das telas e jornadas.
5. Implementação.
6. Testes e validação.
7. Aprovação, merge e deploy.

Neste momento, estamos exclusivamente na etapa 1.

## Contextualização

Leia novamente:

- README.md.
- PRD vigente.
- Registro de decisões.
- Documentação de UX.
- Modelagem do banco de dados.
- Documentação do Incremento 1.
- Histórico de prompts.
- Código-fonte e estrutura atual do banco.

Verifique o estado atual do GitHub e identifique quais componentes e funcionalidades existentes poderão ser reutilizados.

Também disponibilizei um banco de 57 imagens geradas por IA. Analise o LEIA-ME.md e o manifesto-imagens.json, caso já estejam na pasta do projeto. Esse acervo deverá orientar o próximo protótipo visual e a implementação.

## Escopo esperado do Incremento 2

### Consumidor — Discover

- Home inspiracional.
- Descoberta por ocasião, interesses e contexto.
- Modo viagem e gastronomia local.
- Filtros de orçamento, região e disponibilidade.
- Catálogo de experiências.
- Detalhes das experiências.
- Registro de interesses não atendidos.
- Reserva de experiências.
- Acompanhamento de reservas pendentes e confirmadas.
- Preparação da estrutura para integração de IA no Incremento 3.

### Restaurante — Growth

- Dashboard de indicadores.
- Mapa de calor de ocupação.
- Demanda agregada.
- Identificação de horários ociosos.
- Base de produtores de experiências.
- Matching entre demanda, restaurante e produtor.
- Identificação de oportunidades comerciais.
- Criação de propostas por regras e templates.
- Simulador de viabilidade financeira.
- Aprovação e publicação de experiências.
- Gestão de vagas, participantes e reservas.

## Jornada principal

O consumidor manifesta um interesse que ainda não é atendido.

O sistema registra essa demanda.

O restaurante identifica uma oportunidade, encontra produtores compatíveis, avalia a capacidade disponível e simula a viabilidade financeira.

O restaurante aprova e publica a experiência.

A experiência aparece no ambiente do consumidor, que consegue reservá-la.

As informações deverão ser persistidas e compartilhadas entre os dois ambientes dentro do mesmo workspace.

## O que espero da sua análise

Apresente:

1. Seu entendimento do Incremento 2 e seu objetivo estratégico.
2. Funcionalidades existentes que serão reaproveitadas.
3. Requisitos funcionais detalhados.
4. Inventário das novas telas e telas existentes que precisam mudar.
5. Jornada completa do consumidor.
6. Jornada completa do restaurante.
7. Alterações necessárias no banco de dados.
8. Regras de negócio e critérios de aceitação.
9. Estados de sucesso, erro, carregamento e ausência de dados.
10. Riscos técnicos, operacionais e de negócio.
11. Inconsistências ou ambiguidades na documentação.
12. Dependências e possíveis regressões no Incremento 1.
13. Estratégia de testes.
14. Sugestão de ordem de implementação.
15. Estimativa de esforço e possíveis simplificações.

## Postura esperada

Seja crítico. Não concorde automaticamente com todas as propostas.

Questione funcionalidades que não agreguem valor suficiente, regras pouco claras, excessos de complexidade e decisões que possam comprometer o prazo.

Diferencie fatos, hipóteses, recomendações e decisões já aprovadas.

Não tome novas decisões de produto sem minha aprovação.

Ao final, reúna todas as dúvidas que precisam de uma decisão minha em uma única seção numerada.

Para cada dúvida, apresente:

- Contexto.
- Alternativas.
- Sua recomendação.
- Justificativa.
- Impacto da decisão.

## Restrições desta etapa

- Não implementar código.
- Não alterar o banco.
- Não executar migrations.
- Não modificar arquivos.
- Não criar o Artifact ainda.
- Não realizar commits ou deploys.
- Não executar chamadas pagas de IA.

Aguarde minha aprovação do refinamento antes de avançar para a prototipação.
````

## Resultado
Análise com 15 itens e 14 decisões numeradas, sem alterar arquivos, banco ou Artifact. Resumo das constatações em [docs/17](../docs/17-incremento-2-refinamento.md).
