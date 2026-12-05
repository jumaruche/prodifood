# Prompt 10 — refinamento aprovado e autorização para prototipação
05/12/2026. Ferramenta: Claude Code (Claude Sonnet 5.5). A mensagem foi intitulada "Prompt 07 — Revisado"; aqui é o registro 10, porque o número 07 já estava em uso.

## Comentário que acompanhou o prompt (resumo)
- Dar mais importância à reserva convencional: nem todo consumidor quer uma experiência especial.
- Três intenções: algo diferente (experiências), viagem (gastronomia local) e praticidade (reserva, pedido, pagamento e transporte).
- Revisão das 14 decisões e inclusão da decisão 15, reserva inteligente.
- Horários das experiências sugeridos pela ociosidade, com tabela ilustrativa de ocupação (reproduzida em [docs/17](../docs/17-incremento-2-refinamento.md)).
- Exemplos de Início, catálogo de experiências, modo viagem, checkout integrado, acompanhamento e simulador financeiro.
- Separação entre o que será real e o que será simulado no MVP: reserva, pratos, cálculo, pedido na cozinha e atualização por atraso no próprio sistema; pagamento simulado e persistido; transporte simulado; link para a Uber opcional; cobrança e corrida fora do MVP.

## Prompt (texto integral)
````markdown
# Incremento 2 — Refinamento aprovado e autorização para prototipação

Avaliei o refinamento apresentado. A análise foi aprovada, considerando as decisões, ajustes e ampliações descritas abaixo.

O objetivo é desenvolver uma evolução do iFood Comer Fora que trabalhe três pilares integrados:

- **Descobrir:** experiências personalizadas, ocasiões, interesses e gastronomia local.
- **Planejar:** reserva convencional, pedido antecipado, pagamento e transporte.
- **Crescer:** inteligência de demanda, ociosidade, produtores e viabilidade financeira.

O nome do produto permanece iFood Comer Fora.

Não queremos criar três produtos independentes. Queremos uma experiência integrada, em que o consumidor consiga descobrir, escolher, reservar e aproveitar sua saída, enquanto o restaurante encontra oportunidades de crescimento e organiza sua operação.

## 1. Respostas às decisões de refinamento

### Decisão 1 — Prazo e escopo

Opção B: escopo enxuto, preservando os diferenciais estratégicos de Discover, Growth e Go.

Realizar uma rodada principal de prototipação e uma rodada de ajustes, salvo identificação de problemas críticos.

O prazo oficial informado é 07/12, sem horário especificado no e-mail. Manter domingo à noite como prazo interno para o produto funcional.

Não sacrificar o funcionamento das jornadas em favor de funcionalidades complementares ou excesso de acabamento.

### Decisão 2 — Demanda agregada

Opção A: base sintética global somada aos registros da sessão.

Diferenciar visualmente:

- Demanda sintética inicial.
- Novos interesses registrados.
- Consumidores únicos.
- Participantes potenciais.
- Reservas realizadas.

Não tratar interesse registrado como venda ou intenção de compra garantida.

### Decisão 3 — Confirmação de eventos

Opção A: permitir simular outras reservas no ambiente do restaurante.

A ação deve estar identificada explicitamente como simulação e respeitar as mesmas regras de capacidade, confirmação e cancelamento.

Quero demonstrar a transição de evento pendente para confirmado ao atingir o mínimo de participantes.

### Decisão 4 — Horários das experiências

Não limitar as experiências previamente às 10h ou às 15h.

Os horários deverão ser sugeridos a partir dos momentos de baixa movimentação do restaurante.

A identificação da oportunidade deverá considerar:

- Histórico sintético de ocupação.
- Capacidade disponível durante toda a duração da experiência.
- Interesses registrados pelos consumidores.
- Datas e períodos desejados pelos consumidores.
- Disponibilidade do produtor.
- Viabilidade financeira.
- Conflitos com reservas convencionais.

O sistema poderá utilizar janelas estruturadas de horários para simplificar a implementação, desde que contemple manhã, tarde e noite quando houver disponibilidade.

Uma experiência de jazz, por exemplo, poderá ser sugerida para uma segunda-feira à noite, quando o restaurante possui menor ocupação.

Não sugerir experiências que prejudiquem horários de alta demanda ou ultrapassem a capacidade existente.

Não comprometer as reservas convencionais implementadas no Incremento 1.

### Decisão 5 — Ociosidade

Manter o parâmetro de 40% de vagas livres como referência inicial configurável e hipótese não validada.

Melhorar os padrões sintéticos das novas janelas e destacar oportunidades pela intensidade da ociosidade.

Não alterar desnecessariamente a lógica de ocupação das reservas convencionais.

### Decisão 6 — Interesses e categorias

Trabalhar com seis categorias principais:

1. Arte e artesanato.
2. Música ao vivo.
3. Oficinas culinárias.
4. Degustação.
5. Cultura e gastronomia.
6. Jogos e socialização.

Associar atividades específicas a essas categorias.

Exemplos:

- Arte e artesanato: cerâmica, pintura, crochê e bordado.
- Música ao vivo: jazz, MPB e apresentações acústicas.
- Oficinas culinárias: massas, pizzas e doces.
- Degustação: cafés, chocolates, queijos e harmonizações.
- Cultura e gastronomia: gastronomia regional e tradições locais.
- Jogos e socialização: jogos de tabuleiro e atividades coletivas.

Utilizar vocabulário controlado para matching e deduplicação, preparando a interpretação de linguagem natural pela IA no Incremento 3.

Não criar uma taxonomia excessivamente complexa.

### Decisão 7 — Materiais

Opção C: priorizar produtores que forneçam os materiais necessários, mantendo a possibilidade de avaliar alternativas.

A responsabilidade pelos materiais deverá estar explícita.

Considerar custos, capacidade e complexidade operacional.

O restaurante não deverá assumir a compra de materiais especializados por padrão.

### Decisão 8 — Valores sugeridos

Opção A: valores hipotéticos editáveis.

Cachê e materiais devem vir preferencialmente dos registros do produtor selecionado.

O preço sugerido pode utilizar a mediana dos orçamentos do grupo de demanda como referência, sem tratar essa mediana como disposição de pagamento comprovada.

O simulador deverá permitir ajustes e identificar propostas inviáveis.

### Decisão 9 — Restaurante

Opção A: seletor de restaurante fictício no ambiente parceiro.

A seleção deverá atualizar indicadores, disponibilidade, demanda relevante e oportunidades.

### Decisão 10 — Ciclo de vida do evento

Opção A:

- Prazo padrão de confirmação de 48 horas antes do evento, editável e compatível com a data atual.
- Publicação.
- Acompanhamento de participantes.
- Confirmação ao atingir o mínimo.
- Cancelamento automático na avaliação do prazo quando o mínimo não for atingido.
- Cancelamento manual pelo parceiro.
- Sem edição após publicação nesta versão.

O cancelamento deve atualizar reservas e liberar capacidade uma única vez.

### Decisão 11 — Catálogo inicial

Preferencialmente seis a oito experiências funcionais e diversificadas, caso isso represente apenas ampliação do seed.

Sugestões:

- Jazz à luz de velas.
- Mão na massa.
- Café & Crochê.
- Entre taças e sabores.
- Mesa de jogos.
- Sabores de São Paulo.
- Brunch & Pintura.
- Do grão à xícara.

Caso haja impacto relevante no prazo, reduzir a quantidade de registros.

Não incluir inicialmente a experiência específica de cerâmica utilizada no roteiro de demanda não atendida.

### Decisão 12 — Registro de interesse

Opção B.

Permitir registrar interesse:

- Quando não houver resultados.
- Quando houver resultados, mas nenhuma opção atender completamente ao desejo do consumidor.

Incluir Meus interesses.

Indicar quando surgir uma experiência compatível, sem implementar notificações reais neste momento.

### Decisão 13 — Viagem e produtores

O modo viagem deverá ser uma experiência visual de descoberta gastronômica local, e não apenas um filtro.

Reutilizar o catálogo e os componentes existentes.

Apresentar:

- Sabores tradicionais.
- Restaurantes e cantinas.
- Cafés e padarias.
- Experiências culturais.
- Descoberta por região, interesses e orçamento.

Não implementar GPS real ou roteiros turísticos completos.

Produtores serão apresentados dentro das oportunidades e do matching, sem necessidade de um portal independente.

### Decisão 14 — Artifact

Utilizar uma nova página no canvas editável existente.

Preservar telas anteriores, identidade visual e minhas alterações.

O Artifact deverá ser navegável, editável e comentável.

## 2. Nova decisão — Evolução da reserva convencional

A reserva de mesa já existe no Comer Fora atual e também foi implementada no Incremento 1.

Não quero que essa funcionalidade perca destaque diante das experiências personalizadas.

A reserva inteligente será um dos principais diferenciais do produto.

O objetivo é permitir que o consumidor organize sua saída com poucos cliques:

1. Escolher o restaurante.
2. Reservar mesa.
3. Escolher antecipadamente os pratos, se desejar.
4. Optar pelo pagamento antecipado.
5. Planejar ou solicitar transporte por meio da Uber.
6. Chegar com a mesa reservada e a refeição pronta ou em fase final de preparo, conforme a operação do restaurante.

Não transformar essa jornada em um formulário longo.

O consumidor deve conseguir realizar apenas a reserva convencional, sem ser obrigado a selecionar pratos, pagar antecipadamente ou contratar transporte.

### Checkout integrado

Quero visualizar uma jornada curta, preferencialmente em até três etapas:

1. Reserva de mesa: data, horário e participantes.
2. Pedido antecipado e pagamento opcional.
3. Confirmação e planejamento do transporte.

Avalie a possibilidade de apresentar pedido, pagamento e transporte em uma única tela de revisão, quando isso melhorar a experiência.

O cardápio deverá possuir fotografias, preços, disponibilidade e seleção de quantidades.

O total deverá diferenciar alimentação e transporte.

### Pagamento antecipado

Apresentar duas opções:

- Pagar antecipadamente.
- Pagar no restaurante.

Para o MVP, propor pagamento simulado, com estado de pagamento persistido no banco.

Não coletar dados de cartão, não realizar cobranças financeiras e não integrar gateways de pagamento neste momento.

Identificar claramente o pagamento como simulado.

Considerar cancelamento e eventual estorno simulado.

O pagamento antecipado é uma ampliação do PRD. Avalie seu impacto técnico antes da implementação.

### Transporte

Apresentar duas opções:

- Vou por conta própria.
- Planejar meu Uber.

Exibir estimativa de duração, horário sugerido de saída e custo demonstrativo.

A proposta futura é permitir contratar ou agendar o Uber diretamente na jornada do Comer Fora.

No MVP, utilizar transporte simulado e, se viável, um link externo para a Uber com destino preenchido.

Não solicitar corrida real, não utilizar localização pessoal e não apresentar uma corrida como efetivamente contratada.

### Sincronização com a cozinha

O restaurante deverá receber:

- Horário da reserva.
- Pratos selecionados.
- Quantidades.
- Estado do pagamento.
- Previsão de chegada.
- Horário sugerido de início do preparo.
- Alertas de atraso.

O início do preparo deverá ser confirmado pelo restaurante.

Caso a chegada prevista seja alterada antes do preparo, recalcular a programação.

Caso o preparo já tenha começado, alertar o restaurante, preservando o registro original.

Não prometer que toda refeição estará pronta exatamente no momento da chegada.

### Acompanhamento pelo consumidor

Apresentar uma tela simples e intuitiva com:

- Mesa reservada.
- Pedido antecipado.
- Pagamento.
- Transporte planejado.
- Horário sugerido de saída.
- Previsão de chegada.
- Andamento da refeição.
- Possibilidade de informar atraso.

A experiência deve transmitir tranquilidade e conveniência, sem expor detalhes técnicos desnecessários.

## 3. Ajustes adicionais de produto e engenharia

- Corrigir a lógica de cancelamento para distinguir reservas convencionais e experiências.
- Evitar dupla contagem de capacidade.
- Validar capacidade durante toda a duração do evento.
- Validar disponibilidade e conflitos de produtores.
- Diferenciar interesses, consumidores únicos, participantes potenciais e reservas.
- Não tratar demanda registrada como receita.
- Não apresentar templates como propostas geradas por IA.
- Garantir coerência de preços, vagas, horários e indicadores entre as telas.
- Utilizar o banco de imagens disponibilizado.
- Preservar a identidade visual atual.
- Registrar a evolução das decisões sem apagar o histórico.
- Corrigir inconsistências documentais relativas ao estado real da aplicação.

## 4. Etapa autorizada — Artifact de alta fidelidade

Crie um Artifact navegável, editável e comentável para que eu possa aprovar a experiência antes da implementação.

O Artifact deverá representar a visão integrada de Discover, Growth e Go, embora a implementação continue dividida nos incrementos aprovados.

Não redesenhar desnecessariamente as telas já aprovadas e implementadas.

### Ambiente do consumidor

Apresente:

1. Home atualizada com acesso destacado a reserva de mesa, experiências, almoço sem espera e viagens.
2. Explorar restaurantes e experiências.
3. Filtros e categorias de interesses.
4. Descoberta gastronômica local para viajantes.
5. Estado sem resultados.
6. Registro de interesse.
7. Confirmação do interesse.
8. Meus interesses.
9. Detalhes da experiência.
10. Reserva de experiência.
11. Acompanhamento de evento pendente e confirmado.
12. Experiência compatível com interesse anteriormente registrado.
13. Detalhes do restaurante e cardápio.
14. Reserva convencional.
15. Seleção antecipada de pratos.
16. Checkout integrado com pagamento e transporte opcionais.
17. Confirmação da reserva inteligente.
18. Acompanhamento da jornada e andamento do pedido.
19. Simulação de atraso.
20. Conclusão da visita e avaliação.

Reutilizar telas e componentes sempre que possível. O inventário não significa que cada item precisa ser uma página independente.

### Ambiente do restaurante

Apresente:

1. Dashboard profissional com menu lateral.
2. Indicadores de ocupação, demanda e reservas.
3. Mapa de calor de ocupação.
4. Radar de demanda por categoria, região, horário e orçamento.
5. Oportunidades comerciais baseadas na ociosidade.
6. Produtores compatíveis e rejeitados, com justificativas.
7. Proposta de experiência.
8. Simulador financeiro interativo.
9. Revisão e publicação.
10. Gestão das experiências publicadas.
11. Participantes, progresso até o mínimo e prazo.
12. Cancelamentos e alertas.
13. Reservas convencionais.
14. Pedidos antecipados.
15. Estado do pagamento.
16. Painel da cozinha.
17. Previsão de chegada e alertas de atraso.
18. Registro de chegada e conclusão da visita.

## 5. Interatividade esperada

O Artifact deverá permitir simular duas jornadas completas.

### Jornada A — Criação de demanda

- Consumidor procura uma experiência.
- Não encontra uma opção compatível.
- Registra interesse.
- O restaurante visualiza a demanda atualizada.
- O sistema identifica um horário ocioso.
- O restaurante avalia produtores compatíveis.
- Gera uma proposta por template.
- Altera os parâmetros financeiros.
- Analisa a viabilidade.
- Publica a experiência.
- O consumidor encontra a experiência.
- Realiza uma reserva.
- O restaurante simula outras reservas.
- O evento atinge o mínimo e passa a confirmado.

Incluir também uma proposta inviável que não possa ser publicada.

### Jornada B — Reserva inteligente

- Consumidor encontra um restaurante.
- Seleciona data, horário e participantes.
- Escolhe antecipadamente os pratos.
- Seleciona pagamento antecipado simulado.
- Planeja o transporte.
- Confirma a reserva.
- O restaurante visualiza a reserva e o pré-pedido.
- O sistema calcula o horário sugerido de preparo.
- Ocorre um atraso simulado.
- O sistema atualiza o planejamento ou gera um alerta.
- O restaurante registra o andamento do preparo.
- Registra chegada e conclusão da visita.
- O consumidor realiza uma avaliação.

Os dados do Artifact são ilustrativos e não representam persistência no PostgreSQL.

## 6. Simulador financeiro

Quero que o simulador permita alterar:

- Preço por participante.
- Participantes esperados.
- Capacidade máxima.
- Alimentação por participante.
- Materiais por participante.
- Cachê do produtor.
- Outros custos incrementais.
- Taxa hipotética da plataforma.

Exibir:

- Receita bruta.
- Custos totais.
- Contribuição estimada.
- Margem estimada.
- Ponto de equilíbrio.
- Número mínimo de participantes.
- Cenário viável ou inviável.

O mínimo econômico deverá ser calculado deterministicamente.

Não permitir publicação quando a contribuição unitária for negativa ou nula, ou quando o mínimo necessário ultrapassar a capacidade disponível.

Diferenciar contribuição estimada de lucro líquido.

Não duplicar custos de materiais quando já estiverem incluídos no cachê.

## 7. Direção visual

### Consumidor

- Interface inspiracional e comercial.
- Fotografias atrativas.
- Cards bem estruturados.
- Linguagem familiar ao Comer Fora.
- Destaque equilibrado entre restaurantes e experiências.
- Acesso evidente à reserva convencional.
- Reserva inteligente resolvida com poucos cliques.
- Modo viagem visualmente atrativo.
- Informações técnicas apresentadas de maneira simples.
- Etapas complementares sempre opcionais.

### Restaurante

- Dashboard profissional e visualmente robusto.
- Navegação lateral.
- Hierarquia clara de indicadores.
- Gráficos e mapa de calor legíveis.
- Justificativas comerciais.
- Oportunidades priorizadas pela demanda e ociosidade.
- Simulador financeiro intuitivo.
- Painel operacional da cozinha.
- Estados, riscos e alertas destacados.

Não utilizar números decorativos ou resultados comerciais sem correspondência com dados demonstrativos coerentes.

## 8. Restrições desta etapa

- Não implementar código na aplicação real.
- Não alterar o banco.
- Não executar migrations.
- Não executar chamadas pagas de IA.
- Não realizar merge ou deploy.
- Não modificar a implementação do Incremento 1.
- Não contratar corridas reais.
- Não realizar pagamentos financeiros.
- Não avançar para desenvolvimento sem minha aprovação do Artifact.

O Go continuará sendo implementado no incremento previsto. Sua inclusão no Artifact serve para aprovar a jornada integrada antecipadamente e evitar retrabalho.

Ao finalizar, apresente:

1. Link do Artifact.
2. Telas criadas ou alteradas.
3. Decisões incorporadas.
4. Fluxos navegáveis.
5. Limitações.
6. Impacto técnico da ampliação de escopo, especialmente pagamento simulado e sincronização.
7. Dúvidas restantes que precisam da minha aprovação.

Autorizo registrar as decisões e os prompts utilizados em documentação versionada, em uma branch de trabalho.

Não publicar na main nesta etapa.
````

## Resultado
Protótipo de 33 telas em página nova do canvas editável e registro em [docs/17](../docs/17-incremento-2-refinamento.md). Nenhum código da aplicação, banco, migration, chamada paga, merge ou deploy.

Erros e correções durante a execução: um rótulo repetido ("Ver no consumidor") desviou o teste de navegador para a tela errada; o mapa usava "livre" ao lado do percentual ocupado, o que invertia a leitura, e passou a usar "ociosa".
