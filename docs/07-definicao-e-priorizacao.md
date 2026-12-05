# Definição e priorização — 04/12/2026

Registro histórico. Priorização, métricas e duração da demonstração foram revistas; vale docs/09-prd.md (1.1) e docs/03-decisoes.md.

Status original: proposta para revisão da candidata; pesquisa primária ainda não realizada. A candidata acrescentou explicitamente o contexto de viagem e descoberta de gastronomia em regiões desconhecidas.

## Problemas candidatos
B2C: dificuldade de descobrir, escolher e planejar experiências gastronômicas conforme intenção, interesses, orçamento, localização e disponibilidade, incluindo viagens, ocasiões e saída da rotina.
B2B restaurante: dificuldade de gerar demanda incremental e aproveitar capacidade ociosa com rentabilidade e baixo esforço operacional.
Produtor: dificuldade de acessar espaços e público. Hipótese ainda não validada.

## JTBD
Viagem: explorar gastronomia local; rotina: encontrar programa diferente; ocasião: celebrar; orçamento: prever gastos; grupo: conciliar preferências; hobby: aprender/socializar; tempo limitado: planejar refeição rápida. Não são personas validadas.

## Proposta de valor candidata
iFood Comer Fora: descobrir experiências pelo que se deseja viver, conectando demanda declarada a restaurantes e produtores compatíveis. Segmento inicial: consumidores adultos buscando experiências em São Paulo e restaurantes com horários ociosos; viajantes são um contexto de uso, não um segmento separado no MVP.

## Recorte P0 proposto
1. Consumidor demo informa intenção, região, orçamento por pessoa, horário e interesses; pesquisa retorna experiências existentes compatíveis ou registra interesse não atendido.
2. Parceiro demo visualiza demanda agregada sintética e horários ociosos; solicita proposta com produtor previamente cadastrado.
3. Motor valida disponibilidade, capacidade, custos, orçamento e estrutura. IA interpreta intenções e redige proposta fundamentada nos registros. Não inventar dados.
4. Parceiro simula viabilidade com código determinístico e publica após aprovação; produtor e disponibilidade simulados explicitamente.
5. Consumidor encontra experiência publicada e reserva; persistência e controle atômico de vagas; consulta/cancelamento da própria reserva demo.
6. Registro de eventos de uso, decisões de IA e resultados de testes, sem dados pessoais reais.

P1 somente após P0: surpresa como modo de descoberta, check-in simulado e avaliação/passaporte básico. P2: match coletivo, Uber, preparo antecipado, fidelidade delivery, laboratório completo, portal de produtores e pagamentos.

## Critérios de aceitação candidatos
- Interesse persistido aparece na demanda agregada do parceiro.
- Proposta não viola restrições nem inventa disponibilidade; inviabilidade é comunicada.
- Simulação exibe receita, custos informados, contribuição estimada e mínimo econômico; não chama contribuição de lucro líquido.
- Publicação reflete no catálogo após atualização; reserva reduz vagas e impede exceder capacidade, inclusive concorrência.
- Cancelamento devolve vagas conforme estado; dados persistem após recarregar.
- Erro da IA não impede acesso ao catálogo/reservas; fallback explícito.
- Link público com perfis fictícios isolados por sessão ou ambiente demo; sem segredos no cliente.
- Demonstração ponta a ponta em até oito minutos.

## Métricas
Métrica de negócio candidata: consumidores únicos com experiência presencial concluída por mês (proxy própria; definição oficial de usuário ativo não fornecida). MVP sem check-in mede reservas, não visitas concluídas. Conversão busca→reserva, demanda não atendida, ocupação incremental e contribuição incremental são métricas auxiliares; resultados reais exigem piloto e contrafactual. Guardrails: cancelamentos, violações de regras, esforço operacional e qualidade de recomendações.

## Priorização qualitativa
P0 escolhido por coerência causal entre interesse, oferta e reserva; não por pontuações inventadas. Radar limitado a histórico sintético e capacidade informada; sem previsão meteorológica. Viagem reutiliza localização e intenção existentes, sem itinerário turístico ou GPS. Adiar funcionalidades que não fecham o ciclo principal. Prazo de três dias exige cortes se necessário.

## Pendências
Aprovação da candidata, PRD detalhado e arquitetura, revisão de fontes anteriores, testes e validação comercial futura. Documentação proposta com auxílio de ChatGPT; nenhuma implementação ou validação executada nesta etapa.
