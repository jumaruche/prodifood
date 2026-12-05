# Prompt 02 — refinamento e aprovação técnica
Data: 04/12/2026. Ferramenta: Claude Code, modelo Claude Sonnet 5.5. Enviado dentro de uma mensagem maior, junto com comentários de apoio sobre a análise do Prompt 01.

## Objetivo
Resolver ambiguidades, estabelecer decisões humanas e limitar a execução ao próximo incremento.

## Prompt
Sua análise foi avaliada. Vamos incorporar as melhorias identificadas, com as seguintes decisões de produto:
1. O PRD está aprovado como referência, mantendo Discover, Growth e Go.
2. O consumidor é o usuário primário. O restaurante é o viabilizador da oferta e também recebe valor direto do produto.
3. A North Star proposta é consumidores únicos com visitas presenciais concluídas no mês. Reservas originadas de interesses registrados serão uma métrica específica de Growth. Não apresentar métricas sintéticas como impacto comercial real.
4. Go permanece P0, pois resolve uma necessidade de conveniência que pode contribuir para frequência e retenção. Manter reserva, cardápio, pré-pedido, transporte simulado, atraso e painel da cozinha. Não implementar agendamento real de Uber.
5. Incluir conclusão de visita e avaliação simples. Uma recomendação relacionada poderá ser apresentada após a conclusão, caso não comprometa o fluxo principal.
6. Retirar restrições alimentares do escopo inicial.
7. Aprovar as regras propostas na seção 4, incluindo:
- Mínimo de participantes maior ou igual a 1 e nunca inferior ao mínimo econômico.
- Separação dos custos de materiais, alimentação, cachê e taxa.
- Contagem de interesses e consumidores únicos.
- Exclusão de interesses vencidos.
- Deduplicação por campos estruturados.
- Separação entre capacidade alocada e efetivamente reservada.
- Capacidade da cozinha medida em pratos por faixa horária.
- Cálculo simplificado de preparo pelo maior tempo entre os pratos, com a limitação explícita.
- Pré-pedido somente para reservas convencionais.
- Cancelamentos após início do preparo sujeitos à avaliação do parceiro.
8. Não implementar compartilhamento entre dispositivos nesta versão. Informar que os ambientes consumidor e parceiro compartilham os dados dentro da mesma sessão demonstrativa.
9. Aprovar a arquitetura de desenvolvimento incremental, construindo o ciclo determinístico antes da integração com IA.
10. Considerar Anthropic como provedor de IA. Verificar os modelos, preços e compatibilidade na documentação oficial antes de selecionar. Não realizar chamadas pagas sem configuração e autorização de orçamento.
11. Manter o nome iFood Comer Fora e incluir identificação discreta e permanente de proposta conceitual independente. Evitar indexação em mecanismos de busca.
12. Corrigir as inconsistências da documentação apontadas na análise, mantendo o histórico de decisões. O discovery preliminar está encerrado para fins de construção do MVP, mas as hipóteses comerciais continuam sem validação primária.
13. Os oito minutos da entrevista incluem apresentação e demonstração. Planejar o fluxo demonstrativo para aproximadamente cinco minutos.
14. Verificar novamente as contas do GitHub e da Vercel. Não criar recursos em contas de terceiros.
Após confirmar o ambiente, apresente as alterações documentais necessárias e o plano detalhado do Incremento 0.

Não implemente os demais incrementos ainda. Não provisione recursos pagos sem autorização. Registre as decisões, comandos executados, erros e resultados reais. Solicite minha aprovação antes de fazer commits e deploys.

## Resultado observado
- Contas pessoais autenticadas no GitHub e na Vercel.
- Identificado projeto Vercel já ligado ao repositório, com deploy automático e documentos acessíveis publicamente.
- Documentação revisada localmente (PRD 1.1, decisões, plano do Incremento 0, protocolo de avaliação); sem commit.
- Preços e compatibilidade de modelos consultados na documentação oficial; nenhuma chamada paga.
- Nenhum código de aplicação, banco ou teste de produto.

## Aprendizado
Verificar o ambiente de verdade revelou um risco que a leitura da documentação não mostrava: repositório privado não garante conteúdo privado quando há deploy automático.
