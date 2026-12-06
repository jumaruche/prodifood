# Prompt 14 — aprovação do Incremento 3 e início da implementação da IA
06/12/2026. Ferramenta: Claude Code (Claude Sonnet 5.5). Refinamento em [docs/19](../docs/19-incremento-3-refinamento.md). Autoriza também o commit da documentação do Incremento 3 e migrations aditivas de controle de gasto e telemetria. O texto abaixo é o recebido, sem alterações.

## Prompt (texto integral)
````markdown
# Aprovação do Incremento 3 — Inteligência Artificial

Aprovo as correções e a publicação do Incremento 2.

Aprovo o refinamento do Incremento 3 e autorizo o início imediato da implementação, considerando as decisões abaixo.

## 1. Respostas às decisões

1. Modelo inicial: aprovo Claude Haiku 5.5 nas duas aplicações. Utilizar Sonnet 5.5 somente se necessário, mediante avaliação fundamentada.

2. Orçamento: autorizo até US$ 5 em créditos, sem recarga automática. Aprovo o limite global de US$ 4,50 na aplicação. Manter limites por sessão, controle concorrente de consumo e proteção global. Reservar parte do orçamento para a demonstração e avaliação do case. Permitir configurar o limite diário sem alterar código.

3. Fallback: aprovo busca por palavras-chave e filtros, além de propostas por regras e templates. Identificar explicitamente a origem de cada resposta.

4. Orçamento do consumidor: não reduzir automaticamente um orçamento informado para uma faixa inferior. Preservar o valor exato na busca e no interesse registrado. Agrupar por faixas apenas para análise comercial.

5. Conteúdo com IA: aprovo informar que a experiência recebeu apoio de IA e foi aprovada pelo restaurante.

6. Busca inteligente: aprovo sua presença na Home e em Explorar.

7. Prazo: o horário de domingo às 10h já passou. Priorizar imediatamente uma integração funcional, segura e testada. Não planejar entregar o case com a IA desligada. Se houver falhas críticas, preservar o fallback e apresentar o problema e as alternativas.

8. Após a entrega: manter a IA disponível, respeitando os limites de consumo. Preservar créditos suficientes para os avaliadores.

Autorizo o commit da documentação do Incremento 3.

## 2. IA do consumidor

Implementar a interpretação de intenção em linguagem natural.

Exemplos de buscas que quero demonstrar:

- Quero fazer alguma coisa criativa com uma amiga no sábado à tarde, gastando até R$ 130 por pessoa.
- Estou viajando para São Paulo e gostaria de experimentar comidas tradicionais.
- Quero comemorar meu aniversário em um lugar diferente.
- Tenho pouco tempo para almoçar e gostaria de organizar tudo antes.
- Quero aprender a pintar cerâmica enquanto tomo um café.

A IA deverá extrair critérios estruturados, respeitar os filtros explícitos e identificar informações ausentes.

Não inventar restaurantes, preços, experiências ou disponibilidade.

O resultado deverá alimentar o mecanismo determinístico de busca existente.

O consumidor deverá conseguir revisar os critérios antes de registrar um interesse.

## 3. IA do restaurante

Implementar geração de propostas comerciais fundamentadas nos registros do sistema.

A entrada deverá conter apenas informações necessárias e previamente validadas:

- Demanda agregada.
- Interesses registrados.
- Região.
- Horário sugerido.
- Capacidade disponível.
- Produtores compatíveis.
- Produtores rejeitados e motivos.
- Custos conhecidos.
- Restrições operacionais.

A IA deverá gerar:

- Nome da experiência.
- Descrição comercial.
- Composição da experiência.
- Justificativa da oportunidade.
- Limitações e riscos.
- Explicação das alternativas descartadas.

Não permitir que a IA invente valores, produtores, capacidades ou disponibilidades.

Os cálculos financeiros, as regras de matching, a publicação e a confirmação continuam determinísticos.

## 4. Segurança e controle de gasto

- Chave disponível exclusivamente no servidor.
- Nenhuma chave em arquivos versionados.
- Limites de tamanho de entrada e saída.
- Timeout.
- Validação estrutural e semântica.
- Proteção contra prompt injection.
- Controle por sessão e global.
- Reserva concorrente do custo máximo antes da chamada.
- Registro do custo efetivo e reconciliação após a resposta.
- Tratamento de falhas e chamadas cujo consumo não pôde ser confirmado.
- Fallback identificado.
- Não persistir textos brutos potencialmente pessoais.
- Não utilizar dados internos do iFood.

Garantir que recarregar a página não dispare novas chamadas automaticamente.

## 5. Avaliação da IA

Executar uma avaliação objetiva e enxuta, suficiente para demonstrar a qualidade da solução.

Registrar:

- Modelo utilizado.
- Versão do prompt.
- Casos de teste.
- Respostas esperadas.
- Respostas obtidas.
- Acurácia dos campos extraídos.
- Validade estrutural.
- Violações de regras.
- Alucinações.
- Latência.
- Tokens consumidos.
- Custo efetivo.
- Comportamento em falhas.

Incluir casos de ambiguidade, orçamento, ausência de resultados, tentativa de manipulação das instruções e dados não disponíveis.

Preservar a avaliação comparativa mais aprofundada para depois, caso o Haiku cumpra os critérios essenciais.

Não apresentar estimativas como resultados medidos.

## 6. Interface

Aprovo os estados de IA descritos no refinamento.

Não criar outro Artifact completo.

Reutilizar as telas existentes, mantendo a identidade visual do produto.

Diferenciar claramente:

- Resultado gerado por IA.
- Resultado encontrado por regras.
- Informação que precisa ser confirmada.
- Falha ou indisponibilidade da IA.
- Limite de utilização atingido.

## 7. Infraestrutura

Autorizo migrations aditivas necessárias ao controle de gasto e telemetria, seguindo o procedimento de segurança adotado no Incremento 2.

Não alterar destrutivamente tabelas existentes.

Trabalhar na branch incremento-3.

Aguardar aprovação antes do merge na main.

## 8. Prazo e prioridade

O Go continua obrigatório.

Não ampliar o escopo do Incremento 3 com chatbot genérico, RAG, agentes autônomos, banco vetorial ou funcionalidades não necessárias às duas aplicações propostas.

Priorizar a integração funcional, qualidade mínima, segurança e testes.

Se houver necessidade de simplificação, apresentar o impacto imediatamente.

## 9. Próxima entrega

Ao concluir, apresente:

- Link do preview.
- Evidências das duas aplicações de IA funcionando.
- Prompts utilizados e suas evoluções.
- Resultados reais da avaliação.
- Custo efetivo.
- Latência.
- Testes de segurança.
- Limitações conhecidas.
- Commits.
- Pendências para merge.

Não avance para o Incremento 4 sem apresentar os resultados.

Concentre-se na implementação. Não precisamos de outra rodada extensa de planejamento.
````
