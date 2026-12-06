# Prompt 16: aprovação do Incremento 3 e autorização do Incremento 4 (06/12/2026)

Aprovo os resultados da avaliação real da IA.

## 1. Decisões sobre a IA

- Manter Claude Haiku 5.5.
- Manter intencao@v1.
- Adotar proposta@v2.
- Não realizar novas rodadas extensas de otimização.
- Não testar Sonnet neste momento.
- Preservar todos os resultados, incluindo as tentativas malsucedidas.
- Registrar as limitações da amostra e a ausência de avaliação humana da qualidade comercial das propostas.
- Não apresentar os melhores resultados isoladamente. Utilizar as duas rodadas na documentação e apresentação.

A comparação com a baseline e a evolução dos prompts serão evidências centrais do case.

## 2. Configuração e publicação

Estou finalizando a configuração das variáveis na Vercel.

Verifique a presença de:

- ANTHROPIC_API_KEY.
- ANTHROPIC_WORKSPACE_ID.

Ambas devem estar configuradas corretamente nos ambientes necessários.

Não imprimir valores sensíveis.

Após confirmar:

1. Realizar o redeploy do preview.
2. Executar as duas jornadas com chamadas reais.
3. Verificar persistência, fallback, limites de gasto e ausência de chamadas duplicadas.
4. Registrar as evidências.
5. Realizar merge e deploy em produção, condicionado ao sucesso das verificações.
6. Testar o domínio público em sessão anônima.
7. Atualizar README e documentação.

Autorizo o merge do Incremento 3 após a validação bem-sucedida do preview, sem necessidade de uma nova rodada de aprovação visual.

## 3. Incremento 4 — Go

Autorizo o início imediato da implementação da reserva inteligente, utilizando as telas e jornadas anteriormente aprovadas.

Não criar outro Artifact ou documento extenso de planejamento.

### Decisões técnicas

- Migration 0004: autorizada desde que aditiva, retrocompatível e seguindo o protocolo de segurança das migrations anteriores.
- Branch: criar incremento-4 a partir do Incremento 3 validado, mantendo rastreabilidade e evitando divergências.
- Pagamento: simulado, persistido e opcional. Não coletar cartão nem integrar gateway financeiro.
- Transporte: aprovo tabela separada vinculada à reserva, caso seja a arquitetura mais simples e consistente.
- Capacidade da cozinha: impedir pré-pedidos acima da capacidade, oferecendo ao consumidor outro horário ou a possibilidade de reservar apenas a mesa.
- Almoço: reutilizar os componentes da reserva inteligente com filtros e contexto de almoço. Uma página independente não é obrigatória.

Caso existam detalhes técnicos nessas seis decisões que não estejam contemplados acima, apresente apenas as dúvidas realmente impeditivas.

## 4. Jornada obrigatória

O consumidor deverá conseguir:

1. Escolher um restaurante.
2. Reservar mesa.
3. Selecionar pratos antecipadamente.
4. Visualizar o preço total.
5. Selecionar pagamento antecipado simulado ou pagamento no local.
6. Planejar o Uber simulado ou selecionar transporte próprio.
7. Confirmar a reserva.
8. Visualizar horário de saída e chegada prevista.
9. Acompanhar o andamento do preparo.
10. Informar um atraso.
11. Visualizar a atualização do planejamento.
12. Avaliar a visita após a conclusão.

Pedido antecipado, pagamento antecipado e transporte são opcionais.

A reserva convencional deve continuar funcionando.

## 5. Ambiente do restaurante

Implementar painel operacional que permita visualizar:

- Reservas.
- Pedidos antecipados.
- Pratos e quantidades.
- Estado do pagamento.
- Horário original da reserva.
- Previsão atualizada de chegada.
- Horário sugerido de início do preparo.
- Andamento da cozinha.
- Alertas de atraso.
- Cancelamentos e estornos simulados.

O restaurante deverá conseguir:

- Confirmar início do preparo.
- Marcar pedido como pronto.
- Registrar chegada.
- Registrar entrega da refeição.
- Concluir a visita.
- Avaliar solicitações de cancelamento e estorno conforme as regras aprovadas.

## 6. Regras essenciais

- O horário reservado representa o horário previsto de chegada ao restaurante.
- Não sobrescrever o horário original quando houver atraso.
- Calcular o início sugerido de preparo pela chegada prevista menos o maior tempo de preparo entre os pratos.
- Informar que o cálculo considera preparo paralelo e não garante que todos os pratos estarão prontos exatamente na chegada.
- Antes do início do preparo, atraso recalcula a programação.
- Após o início, atraso gera alerta ao restaurante.
- Validar capacidade, disponibilidade, quantidades e preços no servidor.
- Proteger operações contra concorrência e duplicidade.
- Manter isolamento por workspace.
- Diferenciar claramente pagamentos e transportes simulados de operações reais.

## 7. Simplificações autorizadas

Considerando a proximidade da entrega:

- Manter somente UberX, se necessário.
- Utilizar painel de cozinha em formato de lista.
- Integrar o almoço ao fluxo existente.
- Remover recomendação pós-visita.
- Simplificar gráficos e refinamentos visuais secundários.

Não remover pedido antecipado, pagamento simulado, transporte simulado, sincronização, atraso, conclusão e avaliação.

## 8. Testes

Validar:

- Reserva apenas de mesa.
- Reserva com pré-pedido.
- Preços adulterados.
- Pratos indisponíveis.
- Capacidade da cozinha.
- Pagamento e cancelamento.
- Estorno simulado.
- Atraso antes e depois do início do preparo.
- Transições de estados da cozinha.
- Persistência após recarregar.
- Isolamento de sessões.
- Regressão das funcionalidades anteriores e das duas aplicações de IA.

## 9. Entrega

Priorizar a implementação funcional sobre novos refinamentos.

Ao concluir, apresente:

- Link do preview.
- Funcionalidades entregues.
- Testes executados.
- Evidências da jornada.
- Limitações.
- Commits.
- Pendências críticas.

Não realizar o merge do Incremento 4 sem aprovação.

Estamos na reta final. Não ampliar o escopo.
