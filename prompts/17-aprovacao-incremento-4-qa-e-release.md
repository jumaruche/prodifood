# Prompt 17: aprovação do Incremento 4, QA final e release (06/12/2026)

Aprovo a entrega funcional do Incremento 4, condicionada às verificações e correções abaixo.

Estamos entrando na etapa de congelamento de funcionalidades. Não adicionar novas funcionalidades nem ampliar o escopo.

## 1. Configuração da IA

Estou finalizando a configuração das variáveis na Vercel.

Verifique se ANTHROPIC_API_KEY e ANTHROPIC_WORKSPACE_ID estão disponíveis em Production e Preview, incluindo as branches incremento-3 e incremento-4.

Não imprimir valores sensíveis.

Realizar os redeploys necessários e confirmar chamadas reais das duas aplicações de IA.

## 2. Correção obrigatória — sincronização do preparo

Identifiquei uma possível inconsistência no docs/22.

O roteiro registra:

- Reserva original às 19h30.
- Início sugerido do preparo às 19h05.
- Atraso de 20 minutos antes do preparo.
- Nova chegada prevista às 19h50.
- Novo início sugerido às 19h25.
- Restaurante confirma início do preparo.
- Novo atraso de 30 minutos.
- Chegada prevista às 20h00.
- Sistema volta a exibir início planejado às 19h05.

Verifique essa lógica.

O sistema deve preservar o último horário planejado vigente no momento em que o restaurante confirma o início do preparo, neste exemplo 19h25.

Diferenciar:

- Planejamento original.
- Planejamento atualizado antes do preparo.
- Planejamento vigente na confirmação do início.
- Registro efetivo da ação do restaurante.
- Previsão atualizada de chegada.

Após o início do preparo, novos atrasos devem gerar alertas, sem sobrescrever o planejamento vigente no início.

Adicionar teste específico para atrasos sucessivos antes e depois do início.

Verificar também a apresentação do horário de saída, deixando claro quando se trata da sugestão original e não de um novo agendamento de transporte.

## 3. Responsividade

Executar os testes pendentes do Incremento 4 nas larguras:

- 360 px.
- 768 px.
- 1280 px.

Verificar:

- Cardápio.
- Seleção de quantidades.
- Checkout.
- Pagamento.
- Transporte.
- Confirmação.
- Acompanhamento.
- Painel da cozinha.
- Cancelamento e estorno.
- Avaliação.

Corrigir problemas de rolagem horizontal, sobreposição, imagens quebradas e botões inacessíveis.

## 4. Testes de regressão

Executar npm run check e os testes de integração no banco real.

Validar os fluxos dos incrementos anteriores.

### Jornada A — Discover e Growth

- Busca com IA real.
- Confirmação dos critérios.
- Busca determinística.
- Registro de interesse.
- Atualização da demanda.
- Oportunidade em horário ocioso.
- Matching de produtores.
- Proposta gerada por IA.
- Simulador financeiro.
- Publicação.
- Experiência disponível no consumidor.
- Reserva.
- Confirmação por participantes simulados.
- Cancelamento e atualização de capacidade.

### Jornada B — Go

- Restaurante e cardápio.
- Reserva de mesa.
- Pedido antecipado.
- Pagamento antecipado simulado.
- Uber simulado.
- Confirmação.
- Atraso antes do preparo.
- Recalcular planejamento.
- Início confirmado pelo restaurante.
- Novo atraso.
- Alerta operacional.
- Pedido pronto.
- Chegada.
- Entrega.
- Conclusão.
- Avaliação persistida.

### Cenários alternativos

- Reserva somente de mesa.
- Cozinha sem capacidade.
- Cancelamento antes do preparo.
- Estorno em avaliação após início do preparo.
- Aprovação ou recusa do estorno.
- Isolamento entre sessões.
- Falha de IA.
- Limite de consumo da IA.
- Persistência após recarregar.
- Operações duplicadas.

## 5. Merge e deploy

Autorizo o merge do Incremento 3 após a validação das chamadas reais no preview.

Autorizo o merge do Incremento 4 após:

- Correção ou esclarecimento da inconsistência de horários.
- Validação da responsividade.
- Aprovação dos testes de regressão.
- Verificação da integração com o Incremento 3.

A branch incremento-4 foi criada a partir da incremento-3. Verifique a ancestralidade e incorpore eventuais correções realizadas posteriormente, evitando conflitos ou perda de funcionalidades.

Garantir que a main contenha a versão integrada e final do produto.

## 6. Validação de produção

Após o deploy:

- Abrir o domínio público em sessão anônima.
- Verificar conexão com o PostgreSQL.
- Testar as duas aplicações de IA com chamadas reais.
- Testar as duas jornadas principais.
- Testar a reserva convencional.
- Verificar persistência.
- Verificar proteção de documentos e credenciais.
- Verificar o consumo restante da IA.
- Confirmar que o domínio não exige login.

Respostas 403 causadas pelo firewall devem ser registradas como inconclusivas, e não como evidência de proteção dos documentos.

Evitar varreduras excessivas que possam ativar o firewall antes da avaliação.

## 7. Documentação final

Atualizar:

- README.
- Status do PRD.
- Histórico de decisões.
- Histórico de prompts.
- Arquitetura efetivamente implementada.
- Funcionalidades entregues.
- Resultados finais dos testes.
- Limitações.
- Configuração necessária para execução.
- Link público.
- Riscos conhecidos.

Diferenciar funcionalidades implementadas, integrações simuladas e hipóteses comerciais ainda não validadas.

Não apresentar resultados comerciais fictícios como resultados reais.

## 8. Preparação da demonstração

Preparar dois roteiros curtos e reproduzíveis:

Roteiro 1: consumidor manifesta interesse, restaurante identifica oportunidade, IA gera proposta, restaurante publica e consumidor reserva.

Roteiro 2: consumidor reserva mesa, seleciona pratos, simula pagamento e transporte, informa atraso, restaurante organiza o preparo e conclui a visita.

Os roteiros devem utilizar datas válidas durante o período de avaliação e sessões isoladas.

Registrar capturas finais das telas mais importantes.

Não depender de dados criados em uma sessão específica que o avaliador não conseguirá acessar.

## 9. Entrega final

Apresente:

- Link público definitivo.
- Commit final da main.
- Total de testes unitários.
- Total de testes de integração.
- Resultado das jornadas em produção.
- Estado da IA.
- Custo consumido.
- Limitações conhecidas.
- Problemas encontrados e corrigidos.
- Pendências críticas, se existirem.
- Roteiros de demonstração.

Não iniciar um novo incremento.

A partir de agora, a prioridade é estabilidade, qualidade e entrega.
