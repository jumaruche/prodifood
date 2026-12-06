# Prompt 18: Incremento 5, orquestração e engajamento (06/12/2026)

Durante a revisão final do produto, identifiquei três lacunas importantes na proposta de valor:

1. Os produtores de experiências não possuem uma interface própria.
2. O produto depende excessivamente de iniciativas do consumidor, em vez de gerar oportunidades proativamente.
3. O restaurante ainda precisa procurar oportunidades e selecionar produtores, quando o iFood poderia entregar uma proposta comercial estruturada, com um produtor previamente interessado.

Quero evoluir o produto para um ecossistema de três participantes: consumidor, restaurante e produtor de experiências.

Preserve todas as funcionalidades existentes.

## 1. Portal do produtor de experiências

Adicionar um terceiro perfil na tela inicial:

- Sou consumidor.
- Sou restaurante.
- Sou produtor de experiências.

O produtor deverá conseguir se cadastrar, consultar e editar seu perfil.

### Cadastro

- Nome profissional ou nome do negócio.
- Foto.
- Descrição.
- Categorias de atuação.
- Atividades oferecidas.
- Regiões atendidas.
- Dias e horários disponíveis.
- Duração das atividades.
- Capacidade mínima e máxima de participantes.
- Cachê fixo.
- Custo variável por participante.
- Responsabilidade pelo fornecimento dos materiais.
- Infraestrutura necessária.
- Disponibilidade para receber propostas.

Reutilizar a estrutura de produtores existente, evitando duplicidade de dados.

Os produtores cadastrados deverão participar efetivamente do algoritmo de matching.

### Ambiente do produtor

Criar uma interface contendo:

- Visão geral.
- Meu perfil.
- Oportunidades recebidas.
- Propostas aguardando aprovação.
- Eventos confirmados.
- Agenda.
- Ganhos previstos.

O produtor deverá conseguir aceitar, recusar ou solicitar ajustes em uma oportunidade.

Não implementar pagamentos reais nem coleta de documentos pessoais.

Manter todos os dados sintéticos e isolados por sessão.

## 2. Orquestração proativa de oportunidades

Quero reduzir o esforço necessário para o restaurante criar experiências.

O sistema deverá identificar oportunidades automaticamente, sem depender de o restaurante solicitar manualmente uma análise.

### Etapa 1 — Identificação da oportunidade

Cruzar:

- Interesses dos consumidores.
- Concentração de demanda.
- Região.
- Orçamento.
- Datas e horários.
- Capacidade ociosa dos restaurantes.
- Infraestrutura necessária.
- Disponibilidade dos produtores.
- Custos conhecidos.

Reutilizar os algoritmos determinísticos existentes.

### Etapa 2 — Matching de produtores

Identificar produtores compatíveis com a oportunidade.

Considerar categoria, atividade, região, disponibilidade, duração, capacidade, custos, infraestrutura e materiais.

Manter a explicação dos motivos de seleção e rejeição.

### Etapa 3 — Convite ao produtor

Enviar uma oportunidade para a caixa de entrada do produtor.

O convite deverá apresentar:

- Restaurante.
- Região.
- Atividade sugerida.
- Data.
- Horário de início e término.
- Quantidade mínima e máxima de participantes.
- Cachê fixo.
- Custos variáveis.
- Responsabilidade pelos materiais.
- Remuneração estimada.
- Infraestrutura necessária.

Informar que se trata de uma oportunidade condicionada à aprovação do restaurante.

O produtor poderá:

- Manifestar interesse.
- Recusar.
- Solicitar ajustes.

Se o produtor recusar, o sistema poderá consultar o próximo produtor compatível.

Não disparar convites duplicados.

### Etapa 4 — Confirmação do interesse

Quando o produtor manifestar interesse, registrar sua disponibilidade e as condições comerciais aceitas.

Esse aceite não representa uma contratação definitiva.

A disponibilidade e os valores confirmados deverão alimentar a elaboração da proposta comercial.

### Etapa 5 — Geração da proposta comercial

Somente após existir um produtor interessado, elaborar uma proposta consolidada para o restaurante.

Reutilizar a integração de IA existente.

A proposta deverá conter:

- Nome da experiência.
- Descrição.
- Justificativa da oportunidade.
- Demanda identificada.
- Capacidade ociosa.
- Data e horário sugeridos.
- Produtor interessado.
- Atividade oferecida.
- Composição gastronômica.
- Materiais necessários.
- Capacidade máxima.
- Quantidade mínima de participantes.
- Preço sugerido por pessoa.
- Receita bruta estimada.
- Custo de alimentação.
- Custo de materiais.
- Cachê.
- Taxas estimadas.
- Contribuição estimada.
- Riscos e limitações.

A IA será responsável pela elaboração textual e explicação da oportunidade.

Os valores, datas, horários, capacidades e cálculos deverão continuar sendo determinados e validados pelo sistema.

Não permitir que a IA invente informações.

### Etapa 6 — Envio ao restaurante

Criar uma caixa de propostas recebidas no ambiente do restaurante.

O restaurante deverá receber uma oportunidade praticamente pronta para aprovação.

Mostrar claramente:

- Produtor interessado.
- Condições comerciais.
- Demanda identificada.
- Disponibilidade.
- Simulação financeira.
- Justificativa da oportunidade.
- Próximos passos.

Permitir:

- Aprovar.
- Recusar.
- Solicitar ajustes.

Se o restaurante modificar condições que afetam o produtor, exigir uma nova aprovação do produtor.

Reutilizar o simulador financeiro existente.

### Etapa 7 — Confirmação e publicação

Após a aprovação do restaurante, solicitar confirmação definitiva ao produtor.

Somente após a confirmação das condições pelas duas partes, permitir a publicação.

Revalidar capacidade, disponibilidade, conflitos de agenda e condições financeiras antes da publicação.

Evitar:

- Dupla contratação do produtor.
- Publicação sem aprovação.
- Publicação acima da capacidade.
- Utilização de condições comerciais desatualizadas.
- Duplicidade de experiências.

Preservar as regras existentes de mínimo de participantes, prazo de confirmação e cancelamento.

Deixar explícito para o produtor que a realização do evento depende do mínimo de participantes.

## 3. Notificações aos consumidores

Criar uma central de notificações persistida no banco.

Quando uma experiência publicada corresponder a um interesse registrado, notificar o consumidor.

A notificação deverá permitir acessar diretamente a experiência.

Exemplo:

"Seu interesse virou realidade! Uma oficina de pintura em cerâmica está disponível em Pinheiros, dentro do orçamento que você informou."

Considerar compatibilidade de atividade, região, orçamento, período, data e vagas disponíveis.

Não prometer compatibilidade quando os critérios não forem atendidos.

Evitar notificações duplicadas.

Permitir marcar como lida.

## 4. Radar Comer Fora

Quero que o produto seja capaz de despertar o desejo de comer fora.

Quando o consumidor chegar a uma região, o sistema deverá identificar restaurantes e experiências próximos, com disponibilidade e compatíveis com seus interesses.

### Modalidades

- Tem lugar para você: restaurantes com mesas disponíveis.
- Explore onde você está: gastronomia típica e experiências locais.
- Almoço sem perder tempo: restaurantes com reserva inteligente no horário de almoço.
- Uma experiência para hoje: experiências próximas com vagas.

### MVP

Não utilizar localização real em segundo plano.

Implementar uma simulação funcional de localização, horário e contexto.

O consumidor deverá conseguir selecionar uma região ou simular a chegada a um local.

Utilizar coordenadas fictícias ou pontos sintéticos, caso seja necessário calcular distâncias.

Considerar:

- Proximidade.
- Disponibilidade real dentro do banco sintético.
- Horário.
- Preferências.
- Orçamento.
- Capacidade.
- Quantidade de notificações recebidas.

Gerar notificações dentro do aplicativo, com links funcionais para restaurantes e experiências.

Implementar controle para ativar ou desativar o Radar.

Evitar mensagens repetidas ou excessivas.

Identificar claramente a simulação de localização e notificações.

Não afirmar que existem notificações push reais ou monitoramento em segundo plano.

## 5. Arquitetura da orquestração

Quero que a inteligência artificial seja utilizada onde agrega valor.

As responsabilidades deverão permanecer separadas:

- Identificação de demanda: regras.
- Identificação de ociosidade: regras.
- Matching: regras.
- Convites e notificações: automações.
- Confirmação de disponibilidade e valores: produtor.
- Elaboração da proposta: IA.
- Cálculos financeiros: regras.
- Aprovação comercial: restaurante.
- Confirmação definitiva: produtor.
- Publicação: sistema.
- Notificação de consumidores: automação.

A identificação automática de oportunidades deverá ser demonstrável no MVP.

Proponha um mecanismo simples e reproduzível, acionado por eventos relevantes ou por uma simulação explícita de execução do radar, sem depender de infraestrutura complexa de processamento em segundo plano.

Não executar chamadas de IA desnecessárias.

Reutilizar propostas já geradas quando os dados não tiverem mudado.

Preservar os limites de gasto, guardrails, fallback e telemetria existentes.

## 6. Jornada principal que quero demonstrar

Quero uma história completa e consistente:

1. Uma consumidora procura uma oficina de cerâmica.
2. Não encontra uma experiência compatível.
3. Registra seu interesse.
4. O sistema identifica demanda por cerâmica.
5. Identifica um restaurante com capacidade ociosa.
6. Encontra um produtor compatível.
7. Envia uma oportunidade ao produtor.
8. O produtor manifesta interesse e confirma as condições.
9. A IA elabora uma proposta comercial.
10. O restaurante recebe a proposta completa.
11. Avalia a viabilidade financeira e aprova.
12. O produtor confirma definitivamente.
13. A experiência é publicada.
14. A consumidora recebe uma notificação.
15. A consumidora realiza a reserva.
16. O grupo atinge o mínimo e o evento é confirmado.

A jornada deverá ser reproduzível em uma sessão nova e utilizar dados sintéticos, sem depender de registros de outras sessões ou datas fixas.

## 7. Jornada do Radar

Quero demonstrar também:

1. Consumidor simula chegada a uma região.
2. Sistema identifica restaurantes e experiências compatíveis.
3. Consumidor recebe uma notificação.
4. Abre a oportunidade.
5. Realiza uma reserva convencional ou inteligente.

## 8. Prioridades e simplificações

Todas as funcionalidades acima fazem parte da visão aprovada.

Entretanto, considerando o prazo, priorizar:

P0 — Obrigatório:
- Terceiro perfil.
- Cadastro funcional do produtor.
- Participação dos novos produtores no matching.
- Convite ao produtor.
- Aceite e recusa.
- Proposta estruturada ao restaurante.
- Aprovação das duas partes.
- Publicação.
- Notificação de interesse atendido.
- Radar com localização simulada.
- Persistência e isolamento.

P1 — Se houver disponibilidade:
- Contrapropostas.
- Agenda visual.
- Ganhos previstos.
- Contextos avançados do Radar.
- Personalização adicional.

Futuro:
- Geolocalização real em segundo plano.
- Notificações push reais.
- Pagamentos de cachês.
- Contratos digitais.
- Integrações oficiais.

## 9. Refinamento e governança

Antes de implementar:

1. Analise o código e as tabelas existentes.
2. Identifique o que pode ser reutilizado.
3. Atualize o PRD.
4. Defina os estados das propostas e convites.
5. Proponha migrations exclusivamente aditivas.
6. Identifique riscos de concorrência e duplicidade.
7. Apresente as dúvidas em uma única rodada.
8. Atualize o Artifact existente com as novas telas e estados.

Não recrie o produto inteiro no Artifact.

Quero visualizar principalmente o portal do produtor, convite, caixa de propostas do restaurante, central de notificações e Radar.

Mantenha a identidade visual existente.

Trabalhe em uma branch incremento-5, a partir da main atual.

Preserve a versão estável em produção.

Não execute migrations nem faça merge sem aprovação.

Considerando a proximidade da entrega, faça um refinamento objetivo e não repita decisões que já estão aprovadas neste prompt.
