# Revisão de escopo — jornada Go — 04/12/2026
Registro histórico. A decisão pendente foi resolvida: Go é P0 com transporte simulado (docs/03-decisoes.md e docs/09-prd.md).

A candidata reiterou a importância de reserva + escolha antecipada de cardápio + Uber. Este registro propõe revisar a priorização de docs/07, sem apagar a decisão anterior.

## Proposta
Três pilares: Descobrir (intenção, viagens, experiências), Planejar (reserva, orçamento, pré-pedido, transporte), Crescer (demanda, ocupação, produtores e viabilidade).
Go: extensão opcional da reserva comum, com cardápio sintético, quantidades, total, tempo de preparo, previsão de chegada e fila de cozinha. Não obrigar pré-pedido em experiências com menu fixo.

## Escopo candidato
P0 adicional enxuto: pré-pedido persistido ligado à reserva; horário de chegada informado ou simulado; cálculo determinístico de início de preparo; painel do restaurante com estados aguardando, liberado, preparando, pronto, entregue/cancelado. Simulador manual de atraso recalcula previsão antes de início; após início alerta operador, sem reiniciar automaticamente. Aceite humano e disponibilidade dos pratos. Não prometer prontidão exata.
P1: deep link Uber opcional, com destino sintético e sem solicitar corrida real na demonstração; simulação explicitamente identificada de deslocamento. P2: corrida real agendada, preço e ETA em tempo real, webhooks, pagamentos e integração com cozinha real; dependem de acesso e permissões. Não usar localização pessoal real.

## Evidências públicas
Uber e iFood anunciaram parceria em 14/05/2025 e posteriormente início de integração de apps e fidelidade. Não comprova acesso da candidata às APIs internas nem sincronização de cozinha.
https://www.uber.com/br/pt-br/newsroom/uber-e-ifood-anunciam-parceria-no-brasil/
https://www.uber.com/br/pt-br/newsroom/ifood-e-uber-iniciam-parceria-que-conecta-apps-e-programas-de-fidelidade/
https://developer.uber.com/products/ride-requests
https://developer.uber.com/docs/riders/ride-requests/tutorials/api/best-practices

## Regras e riscos
Horário sugerido de início = chegada prevista menos tempo de preparo estimado (MVP assume pratos em paralelo e capacidade validada pelo parceiro); considerar fila e margem de segurança antes de piloto. Atraso, no-show, desperdício, segurança alimentar, indisponibilidade e capacidade da cozinha requerem tratamento. Não liberar pedido irreversível sem confirmação do parceiro. Não apresentar simulação como integração real. Métricas candidatas: tempo chegada→serviço, taxa de pré-pedido, cancelamento, desperdício e adesão do parceiro.
## Decisão pendente
Candidata quer incluir Go; recorte técnico acima é sugestão, não implementação. Priorizar ciclo principal de demanda→publicação→reserva; cortar P1 de gamificação antes de ampliar escopo. Nenhum código ou teste executado.
