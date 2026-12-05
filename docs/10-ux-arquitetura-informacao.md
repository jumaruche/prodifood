# UX e arquitetura da informação — iFood Comer Fora
Data: 04/12/2026. Proposta de UX para revisão; não é reprodução oficial do aplicativo nem resultado de teste de usabilidade. Nome definido pela candidata: iFood Comer Fora. PRD em docs/09-prd.md prevalece quanto a regras de negócio.

## Ajustes 1.2 — 05/12/2026 (prevalecem sobre o texto abaixo)
- Identidade implementada: vermelho #d50a28, fonte Figtree e fotografias do acervo (docs/16). O "Design system proposto" abaixo, com #EA1D2C e Inter, ficou como histórico.
- Rotas implementadas: /, /comer-fora, /comer-fora/explorar, /comer-fora/restaurantes/[slug], /comer-fora/reservar, /comer-fora/reservas, /comer-fora/reservas/[id] e /parceiro. As demais abaixo são propostas.
- Telas e jornadas do Incremento 2 em aprovação no protótipo descrito em docs/17.

## Ajustes 1.1 — 04/12/2026
- Aviso discreto e permanente de proposta conceitual independente em todas as telas; páginas sem indexação.
- Entrada demo informa que consumidor e parceiro compartilham dados apenas na mesma sessão do navegador.
- /reservas ganha conclusão da visita e avaliação simples; recomendação relacionada é condicional.
- Pré-pedido aparece somente em reservas convencionais. Painel do parceiro separa vagas alocadas de reservadas.
- Demonstração planejada para cerca de 5 minutos.

## Princípios
Familiaridade com a vertical, mobile first no consumidor, desktop first no parceiro, descoberta por intenção, navegação convencional sem IA obrigatória, transparência de preços e dados simulados, acessibilidade e aprovação humana. Home do iFood com maior destaque para Comer Fora é hipótese de distribuição futura; não reconstruir delivery.

## Entrada demo
Página inicial com acesso ao consumidor e ao parceiro (mesmo workspace demo isolado por sessão). Explicar que é case independente, dados sintéticos e transporte simulado. Não exigir cadastro pessoal. Troca de papel preserva workspace e dados.

## Sitemap consumidor
- /comer-fora: localização escolhida, busca por intenção, categorias de ocasião/viagem, restaurantes e experiências, navegação Início/Explorar/Reservas.
- /explorar: resultados com filtros explícitos de região, orçamento por pessoa, data e quantidade; editar intenção interpretada; estado vazio com opção de registrar interesse.
- /restaurantes/[id]: detalhes, preços, cardápio e slots de mesa.
- /experiencias/[id]: atividade, produtor, materiais incluídos, preço, vagas, mínimo e prazo de confirmação.
- /reservar: etapas curtas de horário/pessoas, pré-pedido opcional para reserva comum, revisão e confirmação; transporte simulado opcional.
- /reservas: reservas e acompanhamento; detalhe com ETA, saída e preparo estimados, status, atraso simulado e cancelamento permitido. Experiência pendente de mínimo não deve parecer confirmada.
Rotas são propostas, podem ser consolidadas em componentes sem perder fluxo.

## Sitemap parceiro
- /parceiro: indicadores calculados, ocupação por horário e demanda agregada; seletor de restaurante sintético.
- /parceiro/oportunidades: grupos de interesse, slots elegíveis, produtores compatíveis; ação gerar proposta.
- /parceiro/experiencias: proposta editável, simulador, justificativa da IA, validação e publicação; gestão de reservas e mínimo.
- /parceiro/cozinha: pré-pedidos, ETA e início sugerido, confirmação manual, estados e alertas.
- /parceiro/reservas: gestão de reservas (pode integrar experiências/cozinha).

## Jornadas críticas
A: buscar experiência inexistente → confirmar interesse → trocar para parceiro → visualizar demanda → gerar proposta baseada em registros → simular custos → publicar → retornar ao consumidor → reservar → verificar disponibilidade e persistência.
B: descobrir restaurante → escolher slot e pessoas → selecionar pratos opcionais → confirmar reserva e pré-pedido → planejar transporte simulado → parceiro acompanha → atraso simulado altera ETA e horário sugerido antes de preparo, alerta após início → parceiro confirma preparo/pronto/entregue → consumidor acompanha.
C (falha): IA indisponível → mensagem explícita → filtros convencionais/template; sem vaga → impedir reserva e sugerir alternativa; inviabilidade → impedir publicação; dados ausentes → não inventar.

## Design system proposto
Vermelho #EA1D2C como destaque, fundo #FFFFFF/#F7F7F7, texto #202020, texto secundário #595959; verde #167343 para sucesso e âmbar escuro #946200 para atenção, sempre acompanhados de texto/ícone. Fonte Inter ou system sans; escala 12/14/16/20/24/32, espaçamento 4/8/12/16/24/32, raios 8/12/16. Contraste deve ser testado; não alegar conformidade sem teste. Componentes: botões, filtros, cards, chips, inputs, resumo de reserva, status, timeline, indicadores, tabela e mapa de ocupação. Estados loading, vazio, erro, sucesso e desabilitado. Foco visível, labels, navegação por teclado, alvos de toque adequados. Não depender de cor para significado. Imagens próprias/licenciadas ou placeholders; sem copiar telas ou ativos proprietários sem autorização.

## Estratégia de entrega
Wireframes de baixa fidelidade suficientes; não gastar horas no Canva. Reutilizar catálogo, cards, formulário de reserva e componentes de status. P1 (passaporte, surpresa, link externo) somente depois de P0. Critério: avaliador percorre os dois fluxos sem auxílio e identifica o que é simulado. Revisar IDs do PRD antes de implementar; inconsistências de numeração em apresentações anteriores não criam novos requisitos. Nenhum teste de UX realizado.

## Ajustes 1.3 — 05/12/2026 (Prompt 11)
- Início: bloco de destaque da reserva inteligente logo após os quatro atalhos.
- Nova rota proposta de almoço: intervalo disponível, horário de saída, opções compatíveis e linha do tempo; a reserva continua no fluxo de reserva inteligente.
- Detalhe de experiência: um modelo único para todos os registros.
- Transporte dentro da própria etapa de pratos e pagamento, sem tela extra; confirmação do agendamento antes de confirmar a saída.
- Painel do restaurante: resumo de novas oportunidades e de operação acima dos indicadores.
- Cozinha: transporte agendado no cartão do pedido e decisão de estorno quando houver cancelamento após o início.
