# Registro de decisões
## 04/12/2026
- Confirmado pela candidata: explorar a opção Comer Fora e organizar o projeto com etapas de produto; repositório como fonte de documentação.
- Direção preferida, ainda sujeita ao discovery: combinar Momentos, Além do cardápio, Radar e viabilidade financeira, com orçamento e reserva.
- Nome definido pela candidata: iFood Comer Fora.
- Proposta de fluxo: interesse → oportunidade → simulação → aprovação/publicação → reserva persistida.
- Propostas adiadas: transporte real, pagamentos, fidelidade integrada, votação coletiva e laboratório completo; evitar dependência de APIs internas.
- Stack sugerida, não aprovada definitivamente: Next.js, Supabase, Vercel e API de LLM.
- Risco principal levantado pela candidata: restaurante não deve assumir compra de materiais ou produção especializada. Alternativa a avaliar: produtor externo responsável por atividade e materiais.

## Governança
Registrar decisão, data, alternativas, justificativa, evidência, status e impacto. Distinguir proposta de IA, escolha da candidata e resultado observado. Não marcar testes como executados sem evidência. Priorizar fluxo funcional sobre quantidade de funcionalidades.

## Revisão de naming — 04/12/2026
A candidata decidiu manter o nome Comer Fora, preservando a identidade da vertical existente. A proposta é uma evolução conceitual do produto, não uma nova marca. Discover, Go e Growth são rótulos internos de módulos, não marcas independentes.

## Infraestrutura — 04/12/2026
Candidata escolheu Vercel para hospedagem e banco integrado. Recomendação: PostgreSQL via Neon Marketplace, substituindo a sugestão anterior de Supabase. Provisionamento pendente; detalhes em docs/11-arquitetura-infraestrutura.md.

## Refinamento — 04/12/2026 (Prompt 02)
Origem: revisão crítica do Claude Code (proposta de IA), comentários de apoio e Prompt 02 enviado pela candidata ao Claude Code. Evidência disponível para todas as linhas: documentação e análise; não há pesquisa primária nem teste de produto. Confirmação final por revisão deste diff antes do commit.

| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| PRD 09 é a referência do MVP | Manter documentos como propostas paralelas | Uma fonte de verdade | Aprovada | PRD 1.1 |
| Consumidor primário; restaurante viabilizador com valor direto | Restaurante primário | Briefing exige usuário claro | Aprovada | Narrativa e telas |
| North Star: consumidores únicos com visita concluída no mês | Só reservas originadas de interesses | A alternativa excluiria Go e reservas convencionais | Aprovada como proposta | Exige registrar conclusão |
| Go permanece P0, com transporte simulado | P2 (docs/07); pendente (docs/08); reduzir ou cortar (revisão crítica) | Conveniência pode contribuir para frequência e retenção (hipótese) | Aprovada | Maior pressão de prazo |
| Conclusão de visita e avaliação simples; recomendação relacionada condicional | Passaporte completo; sem retorno | Jornada do briefing inclui retorno | Aprovada | GO-07 e GO-08 |
| Restrições alimentares fora do escopo | Filtro por dados cadastrados | Risco e dados insuficientes | Aprovada | DIS revisado |
| Regras de mínimo, custos, demanda, capacidade, cozinha, preparo, pré-pedido e cancelamento | Texto ambíguo do PRD 1.0 | Fechar ambiguidades antes do schema | Aprovada | PRD e modelo de dados |
| Sem compartilhamento entre dispositivos | Link de workspace | Conter escopo | Aprovada | Aviso na interface |
| Ciclo determinístico antes da IA; incrementos | IA junto com Growth | Reduzir risco | Aprovada | Plano de entrega |
| Anthropic como provedor; priorizar modelo econômico após comparação | Fixar modelo sem medição | Escolha por evidência | Provedor aprovado; modelo pendente | docs/14 |
| Stack: Next.js, TypeScript, Tailwind, Neon, Drizzle, Vercel, GitHub | Supabase (sugestão anterior) | Definida pela candidata no Prompt 01 | Aprovada | docs/11 |
| Aviso permanente de proposta independente e não indexação | Sem aviso | Evitar aparência de produto oficial | Aprovada | Fundação |
| Discovery preliminar encerrado para construção do MVP | Continuar discovery | Prazo | Aprovada; hipóteses comerciais seguem sem validação primária | docs/02 |
| Demonstração de cerca de 5 minutos dentro dos 8 | Demo de 8 minutos | Os 8 minutos incluem apresentação | Aprovada | Roteiro |
| Usar somente contas pessoais no projeto | Contas já autenticadas na máquina | Não usar recursos de terceiros | Aprovada | docs/11 |

Estados do pedido: prevalece o PRD (aguardando, preparando, pronto, entregue, cancelado); "liberado", citado em docs/08, não será implementado.

## Autorização do Incremento 0 — 04/12/2026 (Prompt 03)
| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| Corrigir a exposição com prioridade e verificar deploys antigos | Corrigir junto com o código | Documentos estavam públicos (docs/13) | Executada e verificada | `.vercelignore` em lista de permissão |
| Trabalhar em branches, com commits pequenos | Commits na `main` | Governança; push na `main` publica | Aprovada | Fluxo de trabalho |
| Neon no plano gratuito, contas pessoais, sem serviços pagos | Outro banco | Suficiente para o MVP, dentro dos limites do plano | Aprovada; aguarda aceite dos termos | Incremento 0 |
| Restaurante registra chegada e conclusão, em modo simulado, inclusive antes do horário; avaliação após conclusão | Consumidor registra; sem conclusão | Permite demonstrar a jornada completa | Aprovada | GO-07 |
| Horário ocioso: pelo menos 40% de vagas livres, configurável | Outro percentual | Parâmetro inicial; hipótese sem validação de mercado | Aprovada | GRO-02 |
| Evento abaixo do mínimo no prazo é cancelado, liberando a alocação uma vez e sinalizando o parceiro | Sinalizar sem cancelar | Reduz risco operacional e financeiro | Aprovada | GRO-06 e docs/12 |
| Pilares apresentados como Descobrir, Planejar e Crescer (Discover, Go, Growth) | Rótulos em inglês | Mesmos módulos | Aprovada | Interface |
| Modelo de IA escolhido depois, por testes; sem chamadas pagas nesta etapa | Fixar agora | Custo, qualidade e latência medidos | Aprovada; orçamento de US$ 5 condicionado à capacidade da candidata, não ativado | Incremento 3 |
| Prazo interno: produto funcional domingo à noite; revisão, apresentação e submissão segunda de manhã | Contar com segunda inteira | Horário limite não informado | Aprovada | Cronograma |

## Interface e publicação — 05/12/2026 (Prompt 05)
| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| Adotar o template visual da referência | Visual anterior | Referência aprovada pela candidata | Aprovada | Interface |
| Remover coração, compartilhar, sino e Relatórios | Manter como elemento visual | Fora do MVP; nenhum botão sem ação | Aprovada | Interface |
| Manter fotografias e identidade Comer Fora | Ilustrações | Desejo e continuidade da vertical | Aprovada | Interface |
| Publicar o Incremento 0 em produção | Publicar depois | Garantir link funcionando | Aprovada | Deploy |
| Banco compartilhado entre desenvolvimento, preview e produção, temporariamente | Bancos separados | Suficiente para o MVP; sem operações destrutivas | Aprovada | Isolamento por workspace no Incremento 1 |

## Refinamento do Incremento 2 — 05/12/2026 (Prompts 09 e 10)
Incremento 1 aprovado. A partir do Incremento 2 há etapas obrigatórias de aprovação: refinamento, decisões, Artifact, aprovação das telas, implementação, testes e aprovação de merge e deploy. Isso substitui, para este incremento, a orientação do Prompt 05 de não criar novos protótipos. As alternativas abaixo foram apresentadas no refinamento. Status "aprovada" vale para o protótipo; a implementação depende da aprovação do Artifact.

| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| 1. Escopo enxuto, preservando Descobrir, Planejar e Crescer; uma rodada de protótipo e uma de ajustes | Escopo completo; completo adiando parte do Go | Prazo | Aprovada | Menos telas e acabamento |
| 2. Demanda sintética global somada aos registros da sessão, com contagens distintas (base, novos interesses, consumidores únicos, participantes potenciais, reservas) | Consumidores falsos por sessão; só o interesse real | Um consumidor por sessão; interesse não é venda | Aprovada | Tabela de demanda base |
| 3. Restaurante pode "simular outras reservas", identificado como simulação e sob as mesmas regras | Participantes sintéticos ao publicar; forçar mínimo até 8 | Mostrar a passagem de pendente a confirmado | Aprovada | Ação de demonstração com testes |
| 4. Horários sugeridos pela baixa movimentação, em janelas de manhã, tarde e noite | Janelas fixas às 10h e 15h; horários atuais | Revisão da recomendação: limitar o período enfraquece a inteligência do produto | Aprovada | Janelas noturnas sobrepõem mesas de jantar; alocação em várias faixas |
| 5. Ociosidade a partir de 40% de vagas livres, configurável e não validada; destacar intensidade | Refazer a ocupação; mudar o limiar | Não alterar o Incremento 1 | Aprovada | Padrão sintético para as novas janelas |
| 6. Seis categorias com atividades associadas, em vocabulário controlado | Quatro atividades; texto livre | Matching, deduplicação e preparação para IA | Aprovada | Seed e modelos de proposta maiores |
| 7. Priorizar produtor que fornece materiais, permitindo avaliar alternativas | Eliminar quem não fornece; aceitar todos somando custo | Restaurante não assume compra especializada por padrão | Aprovada | Controle no matching |
| 8. Valores hipotéticos editáveis; preço pode partir da mediana dos orçamentos | Valores definidos manualmente; campos vazios | Fluidez, sem tratar mediana como disposição a pagar | Aprovada | Simulador identifica inviáveis |
| 9. Seletor de restaurante fictício | Restaurante fixo; visão de todos | Sem login | Aprovada | Indicadores por restaurante |
| 10. Prazo padrão de 48h, editável; publicar, acompanhar, confirmar no mínimo, cancelar no prazo ou manualmente; sem edição | Sem cancelamento manual; rascunho e edição | Gestão mínima real | Aprovada | Cancelamento atualiza reservas e libera capacidade uma vez |
| 11. De 6 a 8 experiências reserváveis, sem a de cerâmica; reduzir se afetar o prazo | Cerca de 3; catálogo vazio; ilustrativas sem reserva | Início com diversidade; preservar o roteiro de demanda | Aprovada | Ampliação do seed |
| 12. Registrar interesse sem resultado ou com resultado insuficiente; Meus interesses e indicação de compatível | Só no vazio; com notificações | Captar demanda sem processo de fundo | Aprovada | Sem notificações reais |
| 13. Modo viagem como descoberta visual de gastronomia local; produtores dentro do matching | Atalho simples; módulo de produtores | Valor sem GPS, roteiros ou portal | Aprovada | Reuso do catálogo |
| 14. Nova página no canvas editável existente | Artifact separado | Preserva identidade e edições | Aprovada | 10 telas anteriores mantidas |
| 15. Reserva inteligente: mesa, pedido antecipado, pagamento simulado e transporte opcionais, em até três etapas; reserva simples sempre possível | Go apresentado só como integração de transporte | A reserva convencional atende quase todo consumidor | Aprovada para protótipo | Amplia o PRD; ver impacto em docs/17 |
| 16. Nome permanece iFood Comer Fora, um único produto com três pilares | Três produtos | Experiência integrada | Aprovada | Navegação única |

## Revisão final do Artifact — 05/12/2026 (Prompt 11)
A candidata aprovou a direção geral do produto e a estrutura de telas e jornadas, **condicionada aos ajustes abaixo**. A aprovação final das telas e a autorização de implementação continuam pendentes. Atualiza as decisões 12 a 15 da seção anterior sem substituí-la.

| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| Pagamento antecipado simulado só em reservas convencionais com pratos pedidos antes; experiências pagas no local | Permitir também em experiências | Menos estados e regras de estorno | Aprovada | Reserva de experiência sem estado de pagamento |
| Cancelamento após o início do preparo, com pagamento simulado, fica "estorno em avaliação", sujeito à decisão do restaurante | Estorno automático; bloquear o cancelamento | O custo do preparo já ocorreu | Aprovada | Estado novo e ação do restaurante |
| Retirar o link externo da Uber, mantendo o planejamento e o agendamento simulados de transporte | Manter o link; retirar o transporte | Restaurantes fictícios não têm endereço; o valor da jornada permanece | Aprovada | GO-06 deixa de ter link; sem API da Uber, localização pessoal ou corrida real |
| Renomear "Almoço sem espera" para "Almoço sem perder tempo" | Manter o nome | Não prometer ausência de espera | Aprovada | Textos e atalho |
| Almoço com cenário próprio, reaproveitando catálogo, filtros, reserva e pré-pedido | Sistema ou algoritmo separado; atalho para o jantar | Intervalo limitado pede horários coerentes | Aprovada | Filtro e linha do tempo; sem garantia de duração |
| Publicação valida a disponibilidade na data e durante toda a duração real, além do histórico sintético | Só o mapa habitual | O histórico não representa a data | Aprovada | Validação na transação de publicação |
| Prazo de confirmação com pelo menos 24h no futuro para publicar, como parâmetro inicial configurável; padrão de 48h antes do evento | Sem antecedência mínima | Evitar evento que nasce vencido | Aprovada | Regra de publicação |
| Evento confirmado aceita reservas depois do prazo, enquanto houver vagas e antes do início | Encerrar no prazo | Não desperdiçar vagas | Aprovada | Regra de reserva de experiência |
| Reserva inteligente é o diferencial, com destaque na Início, em poucos cliques e com a reserva só de mesa preservada | Tratar como função secundária | Atende quem já decidiu sair | Aprovada | Destaque na Início; reuso da reserva atual |
| Detalhe de experiência em um modelo único, alimentado pelo registro | Uma tela desenhada por experiência | Menos manutenção | Aprovada | Uma página para qualquer experiência cadastrada |
| IA essencial integrada antes do Go; reserva inteligente garantida; comparação ampla de modelos depois dos dois fluxos, sem eliminar testes essenciais de qualidade e segurança | Go antes da IA; comparar modelos antes de integrar | Requisito de IA com prazo curto | Aprovada | Nova ordem de incrementos (docs/09) |
| Prazo oficial 07/12 sem horário informado; domingo à noite é o prazo interno para o produto funcional | Usar o dia 07 inteiro | Margem de correção e preparação | Registrada | Planejamento |
| Se o prazo for ameaçado, apresentar alternativas de simplificação antes de retirar item P0 | Cortar direto | Preservar o escopo aprovado | Aprovada | Processo |
| Correção da análise AS IS só depois de apresentada com evidência | Corrigir direto | Conclusões de pesquisa não mudam sem revisão | Aguardando | docs/05 inalterado |
| Autorizar o push da branch `incremento-2-refinamento`, preservando as proteções de publicação, sem merge na main | Manter só local | Registro versionado | Aprovada | Pode gerar preview na Vercel; produção inalterada |

## Aprovação final e implementação do Incremento 2 — 05/12/2026 (Prompt 12)
A candidata aprovou direção visual, telas e jornadas e encerrou a prototipação. Atualiza o status "Aguardando" da correção do AS IS e a regra de almoço do protótipo, sem apagar os registros anteriores.

| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| Corrigir o AS IS preservando o relato original | Reescrever o item 5 | Rastreabilidade | Aprovada | docs/05 acrescido |
| O horário da reserva é sempre a chegada prevista ao restaurante, em qualquer ocasião ou transporte | Horário de saída do trabalho no almoço (protótipo) | Um só significado para o horário reservado | Aprovada | Substitui a linha do almoço de docs/17; vale no Incremento 4 |
| Estados simulados de pagamento: no local, antecipado simulado, estornado, estorno em avaliação, estorno recusado | Sem desfecho da avaliação | Fechar o ciclo | Aprovada | Incremento 4; sem cartão nem transação |
| Manter o agendamento de transporte simulado, opcional e persistido; pode reduzir a só UberX | Retirar o transporte | Valor da jornada | Aprovada | Incremento 4 |
| Datas relativas só nos dados demonstrativos iniciais; registros gravados mantêm as datas | Datas fixas | Catálogo não vencer na avaliação | Aprovada | Modelos calculados |
| Migration aditiva autorizada em banco compartilhado, com revisão, preservação e recuperação | Banco separado | Prazo | Aprovada e executada | docs/18 |
| Reservas de experiência em tabela própria | `reservations.experience_id` | Migration sem alterar tabelas publicadas | Decisão técnica, a validar pela candidata | Cancelamento de mesa inalterado |
| Ordem de cortes sob risco de prazo (recomendação pós-visita, 6 experiências, só UberX, estorno, gráficos, almoço sem página, cozinha em lista), apresentando impacto antes | Cortar direto | Preservar jornadas integradas | Aprovada | Nenhum corte aplicado no Incremento 2 |
| Imagens: acervo atual e espaço neutro | Bloquear à espera das fotos | Prazo | Aprovada | Fotos entram depois sem mudar dados |

## Aprovação do Incremento 2 — 05/12/2026 (Prompt 13)

| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| Reservas de experiência em tabela própria | `reservations.experience_id` | Regras de negócio diferentes e migration aditiva | Aprovada pela candidata | Encerra o "a validar" do Prompt 12 |
| Minhas reservas continua unificada para mesas e experiências | Telas separadas | Uma só visão para o consumidor | Aprovada | Já implementado |
| Experiências iniciais disputam a mesma capacidade das mesas, com alocação transacional | Manter fora da conta | Sem overbooking | Exigida; implementada | Consultar passa a gravar no primeiro acesso (docs/18) |
| Oferta já publicada não reaparece como nova; a demanda é preservada | Remover a demanda atendida | Outros horários continuam possíveis | Exigida; implementada | docs/18 |
| Reserva simulada não conta como adesão | Somar tudo | Honestidade dos indicadores | Exigida; implementada | Painel e experiências |
| Merge e deploy do Incremento 2 após correções e validação do preview | — | Publicar o que foi verificado | Autorizada | Produção |
| Orçamento total de até US$ 5 para a IA, com bloqueio no próprio sistema; chave só em variável de ambiente | Só alertas de gasto | Impedir consumo excessivo | Autorizada; integração aguarda aprovação do refinamento | Incremento 3 |

## Incrementos 3 e 4 e release — 06/12/2026 (Prompts 14 a 17)

| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| Modelo único Claude Haiku 5.5 para as duas IAs; sem testar Sonnet | Sonnet 5.5, rodadas extras | Atendeu aos critérios com custo mínimo e prazo curto | Aprovada (Prompt 16) | docs/21 |
| `intencao@v1` mantido; `intencao@v2` descartada; `proposta@v2` adotada | Manter v2 de intenção; manter v1 de proposta | v2 de intenção regrediu (20 de 24); v1 de proposta falhava em tamanho | Aprovada | Resultados das duas rodadas, inclusive as sem sucesso, preservados |
| Orçamento da IA: US$ 5, teto interno de US$ 4,50, bloqueio no próprio sistema, sem recarga automática | Só alertas de gasto | Proteger o crédito dos avaliadores | Aprovada | Consumo total até 06/12: US$ 0,078 |
| `ANTHROPIC_WORKSPACE_ID` opcional, enviado como cabeçalho | Nova chave por workspace | A chave não estava vinculada a um workspace (erro 400) | Aprovada | docs/20 |
| Migrations `0004` e `0005` aditivas no banco compartilhado, com impressão digital, ensaio com `ROLLBACK` e reversão não executada | Banco separado | Prazo; compatibilidade com o código anterior | Autorizada | docs/22 |
| Transporte em estruturas ligadas à reserva (`visit_plans`), pagamento simulado persistido e opcional, sem cartão nem gateway | Colunas em `reservations` | Reserva só de mesa permanece inalterada | Aprovada | docs/22 |
| Capacidade da cozinha por horário, em pratos; acima dela, oferecer outro horário ou só a mesa | Fila de espera | Simplicidade determinística | Aprovada | docs/22 |
| Almoço reutiliza filtros e a mesma reserva, sem página própria | Página independente | Corte autorizado | Aprovada | docs/22 |
| Planejamento do preparo em cinco conceitos: original, atualizado, vigente na confirmação, registro efetivo da ação e previsão de chegada; atrasos depois do início só alertam | Recalcular sempre pelo atraso atual | Corrigiu a inconsistência apontada na revisão (19:25 × 19:05) | Exigida (Prompt 17); implementada | Migration `0005`, docs/22 |
| Saída exibida como sugestão original, sem reagendar o transporte simulado | Recalcular a saída com o atraso | Evitar a ideia de nova corrida | Exigida; implementada | Telas |
| Merge do Incremento 3 depois do preview com IA real; merge do 4 depois da correção, da responsividade, da regressão e da integração | — | Publicar o que foi verificado | Autorizada (Prompts 16 e 17); executada | `main` = `c1d0879` |
| 403 do firewall registrados como inconclusivos; uma única varredura de exposição | Repetir varreduras | Não acionar o firewall antes da avaliação | Exigida; observado que o checkpoint passou a aparecer para o IP do teste | docs/23 |

## Incremento 5 e release final — 06/12/2026 (Prompts 18 e 19)

| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| Terceiro perfil "Sou produtor de experiências"; revoga o corte do portal do produtor | Manter só consumidor e restaurante | Fecha o ecossistema de três partes | Aprovada (Prompt 18) | docs/25 e 26 |
| Detecção por eventos (interesse, perfil salvo, recusa, expiração) e por botão, determinística | Só botão; processo em segundo plano | O botão não pode ser o único caminho; sem worker | Exigida; implementada | docs/26 |
| Proposta da IA só depois do interesse do produtor | Gerar ao convidar | Economiza crédito e evita proposta sem produtor | Aprovada | Custo de IA |
| `material_cost_cents` é reembolso, contado uma vez; produtor vê "cachê + reembolso" | Somar como ganho; coluna nova | Sem dupla contagem nem leitura de materiais como ganho extra | Exigida (Prompt 18 e aprovação técnica); implementada | Convite, proposta, simulador, agenda e ganhos |
| Mudança que afeta o produtor volta a ele (`terms_version + 1`); só preço mantém a aprovação | Reaprovar tudo | Cada parte aprova o que a afeta | Exigida; implementada | Teste de versão antiga recusada |
| Radar: simulação, desligado por padrão, 3 avisos por dia simulado, um por alvo, raio de 3,5 km entre bairros | Geolocalização real, push | Sem dados pessoais nem segundo plano | Aprovada | docs/26 |
| Um aviso "Seu interesse virou realidade!" por experiência | Um por interesse | Evitar duplicata visível | Corrigida na validação | Teste de integração |
| Texto da IA: "incluso" agrupado por responsável e limitado a 300 caracteres, senão fallback | Truncar o texto | Texto bloqueava a publicação na revalidação | Corrigida na validação | `src/ia/proposta.ts` |
| Preview da Vercel protegido por SSO: não desligar a proteção; validar em build de produção local e, depois do merge, no domínio público | Desproteger o preview | Segurança | Exigida; aceita (Prompt 19) | docs/23 |
| Merge do Incremento 5 e deploy de produção, com tag `estavel-incremento-4` como ponto de recuperação | — | Entrega e apresentação do case | Autorizada (Prompt 19); executada (`1707c89`) | `main` |
| Encerrar o desenvolvimento de funcionalidades, sem novos incrementos nem novas varreduras de segurança | — | Prioridade: entrega e apresentação | Exigida (Prompt 19) | — |

## Demanda ampliada — 06/12/2026 (frente 2 das entregas finais)

| Decisão | Alternativas consideradas | Justificativa | Status | Impacto |
|---|---|---|---|---|
| Ampliar a demanda sintética de 58 para 186 sinais (128 novos) em seis bairros e 18 atividades, só dados, sem migration nem mudança de regra | Alterar regras ou limiares; ampliar só um bairro | Mais cenários comerciais para sessões novas, sem mexer no produto | Aprovada (distribuição e preservação dos cenários congelados) | docs/29 |
| Congelar Vila Madalena, os 11 pares originais, Cerâmica×Pinheiros, Cerâmica×Moema e Jazz×Pinheiros | Redistribuir tudo | Testes de integração e jornadas prioritárias dependem desses números | Exigida; implementada | `tests/demanda-ampliada.test.ts` |
| Ids estáveis (`sinal-ampliado:...`), gravação idempotente por `on conflict do nothing` e reversão exclusiva por ids | Seed que reescreve tudo | Poder gravar de novo e desfazer sem tocar nos originais nem nas sessões | Exigida; implementada | `scripts/demanda/operacoes.mjs` |
| A reversão só remove o sinal novo com o conteúdo declarado; alterado depois é preservado (saída 3) | Apagar por id | Evita apagar registro modificado depois | Exigida na revisão; implementada | docs/29 |
| Manter o seed ampliado separado do `db:seed` | Incorporar ao `db:seed` | `db:seed` é rotineiro e o banco é compartilhado; a gravação exige autorização e confirmação | Aprovada | docs/29 |
| PGlite 0.6.1 como dependência só de desenvolvimento (versão fixa) para validar SQL e reversão em banco isolado; não substitui o Neon | Contêiner Postgres; só testes simulados | Ambiente sem contêiner; SQL real precisa ser exercitado | Aprovada (opção A) | `tests/isolado/` |
| Corrigir só a preparação dos dados de `visita.int.ts` (datas calculadas do dia, não da janela de reservas) e permitir fixar a hora nos testes (`INTEGRACAO_HORA`, `ISOLADO_HORA`) | Rodar só antes das 20:30; mudar a janela de datas da aplicação | Teste dependia da hora; regras e relógio de produção intocados | Exigida; validada antes e depois das 20:30, no PGlite e no Neon | `tests/integracao/visita.int.ts` |
| Gravar os 128 sinais no Neon depois do isolado, da referência 80/80 no Neon e do `--verificar` | Gravar direto | Banco compartilhado; vale na hora para a produção | Autorizada; executada (186 sinais, 0 inseridos na repetição, demais tabelas intactas) | docs/29 |
| Painel real como referência oficial; divergência de 2 combinações da simulação unitária registrada como limitação conhecida, sem alterar regras | Ajustar regras para igualar | Escopo: sem mudar regra de negócio | Exigida | docs/23 e 29 |
| Encerrar o refinamento visual com o lote 1 de imagens, sem novos lotes | Aguardar lotes de restaurantes, pratos, ocasiões e produtores | Decisão do dono do projeto (06/12/2026); estado atual já cobre as telas principais | Aprovada; merge `d2ec8fc`, tag `entrega-final` | docs/16 e 28 |
| Mostrar a imagem do modelo do catálogo nas experiências já gravadas (`imagemDaExperiencia`), sem alterar o banco | Migração das colunas `photo` | Sessões antigas gravaram a imagem anterior; banco sem mudanças nesta etapa | Aprovada | `src/domain/catalogoExperiencias.ts` |
| `cantina-intimista.webp` não corrigida: não há defeito (item oculto abaixo de 1024 px e carregamento adiado) | Alterar a Início | Escopo | Verificada | docs/16 |
| Simplificar a área do restaurante a pedido do dono do projeto: Oportunidades só com o que é viável (`viavel`, com produtor e vagas), painel sem os quatro indicadores de interesse, proposta em resumo simples com ajustes e detalhes recolhidos | Manter a apresentação completa | Apresentação complexa demais; só o essencial para o parceiro. Só apresentação: regras, cálculos, validações e publicação inalterados | Aguardando aprovação do merge (branch `simplificacao-parceiro`) | `src/components/parceiro/`, `src/app/parceiro/` |
| Retirar a escolha de quem fornece os materiais no perfil do produtor (sempre o produtor, com reembolso da casa) e criar o botão "Ver com dados de exemplo" que cadastra um produtor fictício na sessão e leva convites até cada etapa pelas funções normais, sem IA | Manter as duas opções; carga de dados global no banco | Pedido do dono do projeto: só uma opção e telas do produtor com dados; dados por sessão exigem criar o perfil na sessão, sem alterar o banco compartilhado | Aprovada; merge `e89e325`, em produção | `src/domain/produtorDeExemplo.ts`, `tests/integracao/produtor-exemplo.int.ts` |
| Achar restaurante pelo nome na caixa de busca da Início e do Explorar, sem IA e sem chamada ao servidor (lista dos restaurantes já carregada na tela) | Mandar o nome para a IA; criar nova tela de busca | A IA interpreta só pedidos de experiência e dava aviso confuso para um nome de restaurante | Aguardando aprovação do merge (branch `busca-restaurante`) | `src/domain/buscaDeRestaurante.ts`, `tests/busca-de-restaurante.test.ts` |
