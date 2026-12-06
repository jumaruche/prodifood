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

## Roteiro 3: do interesse ao evento, com o produtor (Incremento 5)
Cada perfil compartilha a mesma sessão; alternar por **Trocar perfil**. Tempo: 6 a 8 minutos.
1. **Sou consumidor** → Interesses → **Registrar novo interesse**: Cerâmica, Pinheiros, 4 pessoas, confirmar.
2. **Trocar perfil → Sou produtor de experiências** → **Criar meu perfil** (nome fictício; Cerâmica, Pinheiros, todos os dias e períodos).
3. **Oportunidades**: o convite já chegou, sem nenhum botão (ex.: Doceria Demo Buriti, quarta 15h às 17h, **Total a receber** R$ 626 a R$ 714 = cachê R$ 450 + reembolso de materiais). Abrir e **Tenho interesse e disponibilidade** (a IA redige a proposta só agora).
4. **Trocar perfil → Sou restaurante → Propostas** (escolher a casa do convite) → **Analisar e decidir**: texto com "Elaborado com IA", termos, tabela para mínimo, esperado e lotação, **Repasse total ao produtor**. **Aprovar e enviar ao produtor para confirmação**.
5. **Produtor → Aguardando aprovação → Confirmar participação e publicar**. Agenda e **Ganhos estimados** são atualizados.
6. **Consumidor → sino**: "Seu interesse virou realidade!" → abrir → **Reservar vagas → Confirmar reserva** (pendente). No restaurante, **Experiências → Gerenciar → Simular outras reservas** duas vezes: "Grupo confirmado"; a reserva do consumidor passa a **Confirmada**.
7. Variações: o produtor pode **Recusar** ou **Pedir ajuste** (o restaurante aceita ou mantém); se o restaurante mudar o mínimo, o produtor precisa aprovar de novo.

## Roteiro 4: Radar Comer Fora (simulado)
**Radar** (atalho no Início do consumidor): começa **Desligado** → mudar para **Ligado**, escolher o bairro (ex.: Pinheiros) e o horário (Almoço, 12h15) → **Salvar ajustes** → **Simular chegada em Pinheiros**. Aparecem até 3 avisos por dia simulado (restaurante próximo com mesa e experiência próxima com vagas); repetir mostra "Já avisado hoje". **Abrir** no aviso do almoço inicia a reserva inteligente já preenchida; **Ver notificações** mostra os avisos guardados. Nada usa localização real nem push.

## Demonstração ao vivo em 4 a 5 minutos (versão reduzida)
Preparação: uma janela anônima em https://prodifood.vercel.app, tela inicial aberta. Falar o mínimo de cada tela e deixar o relógio correr.
| Tempo | Ação | O que dizer |
|---|---|---|
| 0:00 | **Sou consumidor** → campo de pedido: "oficina de cerâmica com uma amiga na quarta à tarde em Pinheiros" → **Interpretar com IA** | A IA só transforma a frase em critérios; o consumidor confirma. A busca é por regras |
| 0:40 | Sem oferta compatível → **Registrar meu interesse** (Cerâmica, Pinheiros, confirmar) | O interesse vira demanda de verdade |
| 1:10 | **Trocar perfil → Sou produtor** → **Criar meu perfil** (valores já preenchidos) → **Oportunidades** | O sistema achou sozinho: demanda + janela ociosa + produtor compatível. Total a receber = cachê + reembolso de materiais |
| 2:00 | Abrir o convite → **Tenho interesse e disponibilidade** | Só agora a IA redige a proposta, com os números do sistema |
| 2:30 | **Trocar perfil → Sou restaurante → Propostas** → **Analisar e decidir** → **Aprovar e enviar** | O restaurante recebe a proposta pronta, com simulação financeira |
| 3:10 | **Produtor → Aguardando aprovação → Confirmar participação e publicar** | Publica só com as duas confirmações, revalidando capacidade e agenda |
| 3:30 | **Consumidor → sino → "Seu interesse virou realidade!"** → **Reservar vagas → Confirmar reserva** | Continuidade: a experiência é a do interesse original |
| 4:10 | Restaurante → Experiências → **Simular outras reservas** (2×) → "Grupo confirmado" | Mínimo atingido; reserva confirmada. Pagamento, transporte e grupo são simulados |
| 4:40 | (Se sobrar tempo) **Radar → Simular chegada** → **Abrir** o aviso do almoço | Do aviso à reserva inteligente. Encerrar com: dados sintéticos, nada é validação de negócio |

## Capturas finais (produção, 06/12)
[docs/evidencias-final](evidencias-final): busca por IA, proposta por IA, checkout, reserva confirmada, painel da cozinha com o alerta e avaliação registrada. Capturas anteriores, por incremento, em [docs/avaliacao-ia/evidencias](avaliacao-ia/evidencias) e [docs/evidencias-incremento-4](evidencias-incremento-4); Incremento 5 em [docs/evidencias-incremento-5](evidencias-incremento-5) e [docs/evidencias-producao-incremento-5](evidencias-producao-incremento-5). Índice consolidado: [docs/27](27-indice-de-evidencias.md).
