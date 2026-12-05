# Prompt 11 — última rodada de ajustes do Artifact
05/12/2026. Ferramenta: Claude Code (Claude Sonnet 5.5). Nas mensagens, é o "Prompt 08 — Revisão final do Artifact"; aqui é o registro 11, porque o número 08 já estava em uso.

## Comentários que acompanharam o prompt (resumo)
- Avaliação das dez decisões pendentes, com recomendações.
- Exemplos de tela para a simulação de transporte e para o almoço.
- Tabela de estados que precisam ser compartilhados entre consumidor e restaurante.
- Nova ordem de incrementos, com a IA essencial antes do Go e a comparação de modelos depois dos fluxos.
- Alerta de risco de prazo e recomendação de que esta seja a última rodada visual.

## Prompt (texto integral)
````markdown
Avaliei o relatório do Artifact do Incremento 2. Aprovo a direção geral do produto, mas gostaria de uma última rodada de ajustes antes de autorizar a implementação.

## 1. Decisões

1. Aprovo a estrutura geral das telas e jornadas, condicionada aos ajustes abaixo.

2. Pagamento antecipado somente para reservas convencionais com pedido antecipado de pratos. Experiências serão pagas no local nesta versão.

3. Após o início do preparo, eventual cancelamento com pagamento antecipado simulado deverá entrar no estado de estorno em avaliação, sujeito à decisão do restaurante.

4. Podemos retirar o link externo para a Uber, mas não retirar a experiência de planejamento e agendamento simulado do transporte.

5. Alterar "Almoço sem espera" para "Almoço sem perder tempo", evitando prometer ausência completa de espera.

6. Aprovo a validação da disponibilidade na data e durante toda a duração real do evento, além do histórico sintético de ocupação.

7. Aprovo o prazo mínimo de confirmação de 24 horas no futuro como parâmetro inicial configurável. O prazo padrão permanece 48 horas antes do evento.

8. Eventos confirmados poderão receber novas reservas após o prazo de confirmação, enquanto houver vagas e antes do início do evento.

9. Manter a integração essencial de IA antes do Go, mas garantir que a reserva inteligente seja implementada. Se necessário, aprofundar a comparação de modelos após os dois fluxos estarem funcionando. Não eliminar os testes essenciais de qualidade e segurança da IA.

10. O prazo oficial informado continua sendo 07/12, sem horário especificado. Manter domingo à noite como prazo interno. Quanto à análise AS IS, apresente a correção específica e sua evidência antes de alterar conclusões da pesquisa.

## 2. Ajustes na reserva inteligente

A reserva inteligente é um dos principais diferenciais do produto e deverá receber destaque na Home.

Quero uma jornada simples, com poucos cliques:

- Escolher restaurante.
- Reservar mesa.
- Escolher pratos antecipadamente, opcionalmente.
- Selecionar pagamento antecipado simulado ou pagamento no local.
- Planejar e simular o agendamento do transporte, opcionalmente.
- Confirmar a saída.
- Acompanhar o preparo e a previsão de chegada.

Evitar telas independentes desnecessárias. Reutilizar a estrutura da reserva existente.

Preservar a possibilidade de reservar apenas a mesa.

## 3. Transporte

Mesmo sem endereço real dos restaurantes, quero representar a experiência de agendamento de transporte.

Apresentar:

- Origem fictícia previamente preenchida.
- Destino demonstrativo.
- Horário sugerido de saída.
- Duração estimada.
- Custo hipotético.
- Opção de agendar transporte ou ir por conta própria.
- Confirmação explicitamente simulada.

Não solicitar localização pessoal, não contratar corridas reais e não realizar chamadas à API da Uber.

Na implementação futura do Go, persistir essa escolha e utilizar a previsão de chegada para orientar o horário de preparo.

Não utilizar a falta de integração real como motivo para remover a proposta de valor do produto.

## 4. Almoço sem perder tempo

Corrigir o atalho que atualmente direciona para uma reserva às 19h30.

Apresentar um cenário coerente de almoço, especialmente para consumidores com intervalo limitado.

Reutilizar catálogo, filtros, reserva e pedido antecipado existentes, sem criar um sistema separado.

Mostrar como o consumidor pode organizar a refeição antecipadamente e reduzir o tempo de espera.

Não garantir horários exatos de serviço.

## 5. Coerência das jornadas

Entendo que o Artifact possui estados independentes entre as telas.

Não quero investir tempo reconstruindo toda a arquitetura do protótipo. Entretanto, os cenários demonstrativos devem apresentar informações coerentes entre si.

Na aplicação real, será obrigatório que:

- O interesse registrado atualize a demanda.
- A proposta publicada utilize os valores aprovados no simulador.
- A experiência publicada apareça no catálogo.
- A reserva reduza a disponibilidade.
- O mínimo atingido atualize o estado do evento e das reservas.
- O pedido antecipado apareça na cozinha.
- O pagamento simulado esteja visível nos dois ambientes.
- O atraso altere o planejamento ou gere um alerta.
- Os dados permaneçam após recarregar.

## 6. Experiências e imagens

Não é necessário criar manualmente uma tela diferente para cada experiência. Utilize um template reutilizável de detalhes, preparado para receber qualquer experiência cadastrada.

Para as fotografias ausentes, identifique quais arquivos adicionais seriam necessários. Utilize temporariamente imagens adequadas ou placeholders neutros, sem associar fotografias incorretas.

Manter a identidade visual do Comer Fora.

## 7. Restaurante

Preservar:

- Radar de demanda.
- Mapa de calor.
- Oportunidades em horários de baixa movimentação.
- Matching com produtores.
- Justificativa de aceitação e rejeição.
- Simulador financeiro.
- Publicação e gestão de experiências.
- Reservas convencionais.
- Painel da cozinha.
- Pagamento simulado e alertas operacionais.

Quero que o restaurante consiga perceber claramente como a plataforma pode ajudá-lo a gerar novas oportunidades comerciais e organizar a operação.

## 8. Controle de escopo

Esta deverá ser a última rodada de refinamento visual, salvo problemas críticos.

Não criar novas funcionalidades fora do escopo.

Priorizar os dois fluxos principais e a reserva inteligente.

Se o prazo estiver ameaçado, apresentar alternativas de simplificação antes de retirar qualquer funcionalidade P0.

## 9. Autorização

Autorizo o push da branch incremento-2-refinamento, desde que sejam preservadas as proteções de publicação da documentação e que nenhum merge seja realizado na main.

Autorizo exclusivamente os ajustes finais no Artifact e o registro das decisões.

Ainda não autorizo:

- Implementação do Incremento 2.
- Migrations.
- Alterações no banco.
- Merge na main.
- Deploy em produção.
- Chamadas pagas de IA.

Ao finalizar, apresente os ajustes realizados, o link atualizado e as eventuais pendências críticas.

Após minha aprovação final das telas, iniciaremos imediatamente a implementação.
````

## Resultado
Protótipo atualizado de 33 para 44 telas no mesmo canvas, decisões registradas em [docs/03](../docs/03-decisoes.md) e detalhes em [docs/17](../docs/17-incremento-2-refinamento.md). Nenhum código da aplicação, banco, migration, chamada paga, merge ou deploy de produção.

Erros e correções durante a execução: na revisão das capturas, a jornada cancelada ainda oferecia informar atraso e a cozinha mostrava "Cliente a caminho" em pedido cancelado; os dois foram corrigidos antes da publicação. Uma edição feita pela candidata no canvas (título "Parecidas:") foi preservada.
