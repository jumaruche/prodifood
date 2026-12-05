# Prompt 12 — aprovação final do Artifact e autorização do Incremento 2
05/12/2026. Ferramenta: Claude Code (Claude Sonnet 5.5). Resultado, evidências e limitações em [docs/18](../docs/18-incremento-2.md).

## Prompt (texto integral)
````markdown
# Aprovação final do Artifact e autorização do Incremento 2

Aprovo a direção visual, as telas e as jornadas apresentadas no Artifact.

Encerramos a etapa de prototipação e estamos autorizados a iniciar a implementação, considerando as decisões abaixo.

## 1. Correção da análise AS IS

Aprovo a correção proposta para o docs/05.

Preserve o registro original e acrescente a nova evidência identificada nas capturas do aplicativo.

Atualize a interpretação estratégica: nossa proposta não é introduzir descoberta por ocasião onde ela inexiste, mas evoluir essa descoberta para uma experiência contextual baseada em interesses, orçamento, disponibilidade, demanda e personalização.

Não generalizar conclusões além das evidências disponíveis.

## 2. Regra de horários — correção obrigatória

Não aprovo que o horário reservado represente a saída do trabalho.

O horário da reserva deverá representar sempre o horário previsto de chegada ao restaurante, independentemente da ocasião ou do meio de transporte.

Diferenciar:

- Horário original da reserva.
- Horário sugerido de saída.
- Duração estimada do transporte.
- Previsão atualizada de chegada.
- Horário sugerido de início do preparo.
- Horário efetivo de início do preparo.
- Horário efetivo de chegada.

Exemplo de almoço:

- Saída do trabalho: 12h00.
- Duração estimada do trajeto: 10 minutos.
- Reserva: 12h10.
- Chegada prevista: 12h10.

Exemplo de jantar:

- Reserva: 19h30.
- Duração estimada do trajeto: 30 minutos.
- Saída sugerida: 19h00.
- Chegada prevista: 19h30.

O cálculo do horário sugerido de preparo deverá considerar a chegada prevista e os tempos de preparo dos pratos, respeitando as limitações já documentadas.

Em caso de atraso, atualizar a previsão de chegada sem sobrescrever o horário original da reserva.

O início do preparo permanece condicionado à confirmação do restaurante.

## 3. Pagamento e estorno

Aprovo o pagamento antecipado exclusivamente para pedidos de pratos realizados antes da chegada.

Aprovo os estados simulados:

- Pagamento no local.
- Pagamento antecipado simulado.
- Estornado.
- Estorno em avaliação.
- Estorno recusado.

Após o início do preparo, o restaurante deverá avaliar o cancelamento e eventual estorno.

Não realizar transações financeiras reais nem coletar dados de cartão.

## 4. Transporte

Preservar a experiência de agendamento simulado do Uber.

O transporte deverá ser opcional e integrado à reserva inteligente.

Não utilizar API real, localização pessoal ou solicitar corridas.

Se necessário simplificar, manter apenas UberX, sem Comfort.

A escolha do transporte e seus parâmetros deverão ser persistidos e utilizados na programação da visita.

## 5. Datas e horários

Aprovo a geração de datas relativas ao dia de acesso para os dados demonstrativos iniciais.

As experiências não podem vencer durante o período de avaliação do case.

Entretanto, experiências criadas e publicadas pelo restaurante, interesses registrados e reservas efetivadas deverão preservar suas datas persistidas. Não alterar datas de registros existentes automaticamente.

Manter as sugestões de horários de experiências baseadas na baixa movimentação dos restaurantes, considerando capacidade durante toda a atividade, demanda e disponibilidade dos produtores.

## 6. Banco e migrations

Autorizo a migration aditiva necessária ao Incremento 2, considerando que produção e desenvolvimento compartilham o banco.

Antes de executar:

- Revisar a migration.
- Verificar compatibilidade com o código atualmente publicado.
- Preservar reservas, sessões e registros existentes.
- Não executar operações destrutivas.
- Preparar estratégia de recuperação em caso de falha.

Após executar:

- Verificar a integridade dos dados.
- Executar testes de regressão do Incremento 1.
- Validar o funcionamento da versão atualmente publicada.

Manter isolamento por workspace.

## 7. Implementação do Incremento 2

Autorizo a implementação de Discover e Growth determinísticos, conforme PRD revisado e Artifact aprovado.

Priorizar a seguinte jornada:

1. Consumidor encontra ou procura uma experiência.
2. Registra interesse não atendido.
3. O interesse é persistido.
4. O restaurante identifica a demanda.
5. O sistema identifica horários ociosos.
6. O sistema apresenta produtores compatíveis e rejeitados.
7. O restaurante analisa uma proposta.
8. Simula a viabilidade financeira.
9. Aprova e publica a experiência.
10. O consumidor encontra a experiência publicada.
11. Realiza uma reserva.
12. O sistema atualiza vagas e participantes.
13. O mínimo é atingido por reservas demonstrativas.
14. A experiência é confirmada.

Todos os estados deverão ser compartilhados e persistidos na aplicação real.

Não reproduzir a limitação de estados independentes existente no Artifact.

## 8. Ordem de desenvolvimento

Dentro do Incremento 2:

1. Regras de negócio e testes unitários.
2. Schema, migrations e dados sintéticos.
3. Registro de interesses e agregação de demanda.
4. Identificação de ociosidade e matching.
5. Proposta e simulador financeiro.
6. Publicação.
7. Catálogo e reserva de experiências.
8. Gestão de estados, participantes e cancelamento.
9. Dashboard, home e integração visual.
10. Testes de integração e regressão.

A estrutura deverá estar preparada para receber a IA no Incremento 3.

Não antecipar a implementação do Go neste incremento, exceto adaptações estruturais indispensáveis e devidamente justificadas.

## 9. Controle de escopo e prazo

O prazo oficial permanece 07/12, sem horário especificado.

Se houver risco de atraso, priorizar simplificações nesta ordem:

1. Remover recomendação pós-visita.
2. Reduzir de oito para seis experiências iniciais.
3. Manter somente UberX.
4. Simplificar o desfecho de estorno.
5. Reduzir o acabamento dos gráficos e do mapa de calor.
6. Integrar almoço à reserva existente, sem uma página independente.
7. Utilizar painel de cozinha em formato de lista.

Apresente os impactos antes de aplicar cortes.

Não remover funcionalidades essenciais sem minha aprovação.

Priorizar o funcionamento integrado das jornadas sobre acabamento excessivo.

## 10. Imagens

Utilizar o acervo existente e placeholders neutros para os arquivos ausentes.

A ausência de imagens não deverá bloquear a implementação.

Novas fotografias poderão ser adicionadas posteriormente, preservando a estrutura de dados.

Não associar imagens incorretas a restaurantes, produtores ou experiências.

## 11. Governança

- Trabalhar na branch incremento-2, incorporando o refinamento aprovado.
- Preservar a main.
- Registrar prompts e decisões.
- Versionar código, migrations e seeds.
- Atualizar a documentação conforme o progresso real.
- Evitar novos documentos extensos de planejamento.
- Executar testes unitários, integração, navegação e regressão.
- Proteger documentos internos e credenciais.

Não realizar merge na main sem aprovação.

## 12. Critérios de aceite

Considerarei o Incremento 2 concluído quando:

- O fluxo completo de interesse até reserva funcionar.
- O interesse persistir após recarregar.
- A demanda do restaurante refletir o interesse registrado.
- O matching apresentar justificativas.
- O simulador impedir propostas inviáveis.
- A experiência publicada aparecer no catálogo.
- A reserva atualizar a disponibilidade.
- O evento mudar de estado corretamente.
- Cancelamentos liberarem capacidade uma única vez.
- O isolamento entre sessões funcionar.
- As reservas convencionais continuarem funcionando.
- Os testes forem executados e seus resultados registrados.

## 13. Próxima apresentação

Ao concluir, apresente:

- Link do preview.
- Funcionalidades implementadas.
- Evidências dos fluxos funcionando.
- Testes executados e resultados.
- Limitações e pendências.
- Riscos encontrados.
- Commits realizados.
- Próximas decisões necessárias.

Não avance para o Incremento 3 sem apresentar esses resultados.

A integração paga de IA continua sujeita à configuração segura da chave e à aprovação explícita do orçamento.

A etapa de refinamento visual está encerrada. A partir de agora, concentre-se na implementação funcional.
````
