# Prompt 13 — aprovação do Incremento 2 e início do refinamento do Incremento 3
05/12/2026. Ferramenta: Claude Code (Claude Sonnet 5.5). Correções e publicação em [docs/18](../docs/18-incremento-2.md). Esta entrada cobre também o início do refinamento do Incremento 3, sem implementação.

## Prompt (texto integral)
````markdown
# Aprovação do Incremento 2 e início do refinamento do Incremento 3

Aprovo a arquitetura e as funcionalidades entregues no Incremento 2, considerando as correções e verificações abaixo.

## 1. Decisões solicitadas

- Aprovo a utilização de uma tabela separada para reservas de experiências, considerando as diferenças nas regras de negócio e a segurança da migration aditiva.
- O consumidor deverá continuar visualizando reservas convencionais e experiências em uma interface unificada.
- Aprovo o merge e deploy do Incremento 2 após as correções obrigatórias e validação do preview.
- Autorizo um orçamento total inicial de até US$ 5 para desenvolvimento, avaliação e demonstração da IA.
- Configurarei a chave diretamente nas variáveis de ambiente, sem compartilhá-la no chat ou no repositório.

## 2. Correções obrigatórias do Incremento 2

### Capacidade das experiências iniciais

As experiências iniciais precisam respeitar a capacidade compartilhada com as reservas convencionais.

Ao materializar uma experiência inicial, garantir alocação transacional de vagas nos horários sobrepostos, sem permitir overbooking.

Verificar conflitos com produtores e experiências existentes.

Não alterar datas de experiências que já possuam registros persistidos.

Adicionar testes de integração específicos.

### Oportunidades já aproveitadas

Identificar oportunidades que já foram convertidas em experiências publicadas.

Não remover indiscriminadamente a demanda, pois ela poderá gerar outras oportunidades em horários diferentes.

Evitar sugerir a mesma oportunidade indisponível como se fosse nova.

### Indicadores

Verificar a distinção entre:

- Interesses sintéticos iniciais.
- Novos interesses registrados.
- Experiências do catálogo inicial.
- Experiências originadas de demanda registrada.
- Reservas do consumidor.
- Reservas adicionais simuladas.

Não tratar reservas simuladas como adesão comercial real.

## 3. Publicação

Após as correções:

- Executar os testes de regressão.
- Verificar a integridade do banco.
- Validar o preview.
- Realizar merge e deploy conforme autorização.
- Verificar o domínio público em sessão anônima.
- Testar a jornada de registro de interesse, publicação e reserva.
- Testar a reserva convencional.
- Verificar exposição de documentos internos e credenciais.
- Atualizar README e documentação.

## 4. Incremento 3 — Refinamento da inteligência artificial

Após a publicação, iniciar o refinamento do Incremento 3.

Não implementar a integração antes de apresentar seu entendimento, decisões técnicas, dúvidas e proposta de funcionamento.

Teremos duas aplicações principais de IA.

### IA 1 — Interpretador de intenção do consumidor

Responsabilidades:

- Interpretar linguagem natural.
- Identificar ocasiões e interesses.
- Extrair região, orçamento, datas, períodos e participantes quando informados.
- Associar atividades ao vocabulário controlado.
- Identificar informações ausentes e ambiguidades.
- Apresentar critérios estruturados para confirmação do consumidor.
- Preparar a busca determinística no catálogo.

A IA não poderá inventar restaurantes, disponibilidade, experiências ou preços.

Respeitar os filtros explícitos selecionados pelo consumidor.

Não persistir texto bruto que possa conter informações pessoais.

Quando não houver resultados, permitir registrar o interesse estruturado mediante confirmação.

### IA 2 — Gerador de propostas comerciais

Responsabilidades:

- Interpretar os dados estruturados da oportunidade.
- Considerar demanda, interesses, horários e produtores compatíveis.
- Sugerir nome, descrição e composição da experiência.
- Explicar por que a oportunidade faz sentido.
- Apresentar limitações e riscos.
- Explicar as alternativas descartadas.

A IA deverá utilizar exclusivamente os dados fornecidos pelo sistema.

O matching, os cálculos financeiros, a validação de disponibilidade e as decisões de publicação continuarão determinísticos.

O restaurante terá a decisão final.

## 5. Estratégia de implementação da IA

Apresente:

- Modelos candidatos e justificativas.
- Custos estimados, consultando documentação oficial vigente.
- Estrutura dos prompts.
- Schemas de entrada e saída.
- Estratégia de validação.
- Exemplos de chamadas e respostas esperadas.
- Estratégia de fallback.
- Controle de alucinações.
- Proteção contra prompt injection.
- Limites por chamada e por sessão.
- Controle global de gasto.
- Estratégia de testes e avaliação.
- Telemetria de latência, tokens, custo e versão do prompt.

Manter o limite global de US$ 5. Não depender apenas de alertas de gasto; implementar proteção contra consumo excessivo.

Nunca expor a chave ao cliente.

## 6. Experiência do usuário

A interface deverá deixar claro quando utiliza IA e quando utiliza regras ou filtros.

Não apresentar respostas de fallback como se tivessem sido geradas pela IA.

Preparar os estados de:

- Carregamento.
- Resposta válida.
- Informação ambígua.
- Falha da API.
- Limite de utilização atingido.
- Ausência de resultados.

Como as telas principais já foram aprovadas, não precisamos criar um novo Artifact completo.

Apresente somente os estados novos da busca inteligente e da geração de propostas, preferencialmente reaproveitando o canvas existente.

## 7. Controle de prazo

A reserva inteligente e o Go continuam obrigatórios.

Não gastar tempo excessivo comparando modelos antes de garantir uma integração funcional.

Priorizar:

1. Escolha inicial fundamentada do modelo.
2. Integração segura.
3. Validação estrutural e semântica.
4. Testes essenciais.
5. Avaliação comparativa adicional, conforme disponibilidade.

## 8. Próxima entrega

Apresente:

- Resultado das correções do Incremento 2.
- Link público atualizado.
- Resultados dos testes.
- Entendimento do Incremento 3.
- Proposta técnica.
- Dúvidas e decisões necessárias.
- Estimativa de custo da IA.
- Telas ou estados novos.

Não executar chamadas pagas enquanto a chave não estiver configurada.

Não implementar o Incremento 3 sem aprovação do refinamento.

Preservar os registros de governança e evitar novos documentos extensos desnecessários.
````
