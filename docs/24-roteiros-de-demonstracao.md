# Roteiros de demonstração
Para quem avalia o produto em **https://prodifood.vercel.app**, sem login e sem dados prévios. Cada navegador (ou janela anônima) cria a própria sessão de 7 dias, e nada criado em outra sessão aparece nem é necessário. Os dados são sintéticos e os horários são sempre calculados a partir do dia em que a sessão começa; por isso os roteiros não dependem de datas fixas: use a data indicada como "qualquer dia dos próximos 14" no seletor. Pagamento, transporte e grupo de participantes são simulações. Cada roteiro leva de 5 a 7 minutos. Os dois perfis (consumidor e restaurante) compartilham a mesma sessão; para alternar, use **Trocar perfil** no topo ou o link **Ver como o restaurante** na reserva.

## Roteiro 1: do interesse do consumidor à experiência reservada
1. Tela inicial → **Sou consumidor** → **Explorar**.
2. No campo de pedido, escrever: *"Quero fazer algo criativo com uma amiga no sábado, gastando até R$ 130 por pessoa."* e tocar **Interpretar com IA**. Em poucos segundos aparece "Interpretado por IA · Claude Haiku 5.5" com os critérios (Arte e artesanato, até R$ 130, sábado, 2 pessoas) para conferir e corrigir. Se a IA estiver indisponível, a tela avisa e oferece os filtros manuais.
3. **Buscar experiências com estes critérios.** Sem resultado, tocar **Registrar meu interesse**, escolher uma atividade (ex.: Cerâmica) e uma região (ex.: Pinheiros), marcar a confirmação e **Registrar interesse**. O interesse passa a contar na demanda da sessão.
4. **Trocar perfil → Sou restaurante.** Em **Oportunidades**, escolher **Restaurante Demo Aroeira · Pinheiros** e uma oportunidade viável (ex.: **MPB à mesa**) → **Analisar proposta**.
5. **Gerar proposta com IA** (cerca de 10 s). A proposta mostra "Gerada por IA · Claude Haiku 5.5", por que agora, limitações e os produtores rejeitados. O simulador financeiro ao lado é editável e determinístico. Recarregar a página não chama a IA de novo.
6. **Revisar e publicar → Aprovar e publicar.** A experiência passa a existir no catálogo do consumidor, com "texto com apoio de IA".
7. **Ver como o consumidor** (ou Trocar perfil → Sou consumidor) → **Explorar → Experiências** → abrir a experiência → **Reservar vagas → Confirmar reserva**. A reserva fica **Pendente** até o grupo atingir o mínimo.
8. No restaurante, em **Experiências**, abrir a experiência e tocar **Simular outras reservas** até aparecer "Grupo confirmado". No consumidor, a reserva passa a **Confirmada**.
9. Cancelar a reserva do consumidor: as vagas voltam e o grupo retorna a "Aguardando mínimo" se ficar abaixo do mínimo.

O que isto demonstra: IA que interpreta e escreve, com regras que calculam e decidem; o restaurante revisa e publica; a reserva respeita mínimo e capacidade. O que não demonstra: compra real nem demanda real.

## Roteiro 2: reserva inteligente, do pedido à avaliação
1. **Sou consumidor** → abrir **Restaurante Demo Aroeira** (Início ou Explorar → Restaurantes).
2. Escolher um dia dos próximos 14, **19h30**, **2 pessoas**. A reserva comum (**Confirmar reserva**) continua disponível; neste roteiro tocar **Incluir pratos e transporte**.
3. Adicionar **2 Prato do dia** e **1 Risoto da casa** (total R$ 140,00; o preparo mais longo é 25 min). Em pagamento, **Pagar antecipadamente · simulação**; em transporte, **Agendar UberX**. O planejamento mostra saída sugerida **19:00**, início sugerido do preparo **19:05** e chegada **19:30**, com o aviso de que assume preparo em paralelo e não garante comida pronta.
4. **Confirmar a saída e simular pagamento.** A reserva abre com o andamento Aguardando → Preparando → Pronto → Entregue.
5. Em **Houve algum imprevisto?**, tocar **+20 min**: chegada **19:50**, início sugerido **19:25**; o horário reservado 19:30 e a saída original 19:00 continuam visíveis, e a saída aparece como "sugestão original, sem novo agendamento".
6. **Ver como o restaurante** → **Cozinha** → Restaurante Demo Aroeira. O pedido mostra pratos, total, pagamento e "Início sugerido do preparo: 19:25 (planejamento original 19:05)". Tocar **Confirmar início do preparo**: aparece "planejamento vigente das 19:25" e a hora real da ação.
7. De volta ao consumidor, tocar **+30 min**: "O preparo já começou conforme o planejamento das 19:25"; chegada **20:00**. No painel da cozinha surge o alerta de atraso depois do início, com o planejamento vigente mantido em 19:25.
8. Na cozinha: **Marcar pronto → Registrar chegada → Marcar entregue → Concluir visita**. No consumidor, dar a **nota** (1 a 5); recarregar a página mantém a avaliação.
9. Variações curtas: pedir 24 pratos no mesmo horário mostra "cozinha lotada" com **Escolher outro horário** e **Reservar só a mesa**; cancelar antes do preparo mostra "Estorno simulado"; cancelar depois do início mostra "Estorno em avaliação" e o restaurante **Aprova** ou **Recusa** o estorno.

O que isto demonstra: pedido antecipado e planejamento consistentes entre os dois lados, com regras que preservam o horário original e separam o planejamento vigente da ação registrada. O que não demonstra: pagamento, corrida ou cozinha reais.

## Capturas finais (produção, 06/12)
[docs/evidencias-final](evidencias-final): busca por IA, proposta por IA, checkout, reserva confirmada, painel da cozinha com o alerta e avaliação registrada. Capturas anteriores, por incremento, em [docs/avaliacao-ia/evidencias](avaliacao-ia/evidencias) e [docs/evidencias-incremento-4](evidencias-incremento-4).
