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
