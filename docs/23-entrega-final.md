# Entrega final: estado, arquitetura, testes e limites (Incrementos 0 a 5)
06/12/2026. Link público: **https://prodifood.vercel.app** (sem login; cada navegador recebe uma sessão anônima de 7 dias). Código dos Incrementos 0 a 5 integrado na `main`: Incrementos 0 a 4 no merge `c1d0879` e Incremento 5 no merge `1707c89` (aprovação final em [prompt 19](../prompts/19-aprovacao-final-incremento-5.md)). Desenvolvimento de funcionalidades encerrado; a prioridade é a apresentação. Registro detalhado do Incremento 5: [docs/26](26-incremento-5.md); índice de capturas: [docs/27](27-indice-de-evidencias.md). Autorizações: [prompt 16](../prompts/16-aprovacao-incremento-3-e-inicio-do-4.md) e [prompt 17](../prompts/17-aprovacao-incremento-4-qa-e-release.md). Roteiros de demonstração em [docs/24](24-roteiros-de-demonstracao.md).

## 1. O que existe
| Implementado e verificado | Simulado (sem integração real) | Hipótese comercial não validada |
|---|---|---|
| **Descobrir:** filtros, cardápio, reserva de mesa e cancelamento; busca por IA com confirmação dos critérios e busca determinística; interesse não atendido | Pagamento antecipado (só um estado gravado, sem cartão nem gateway) | Que consumidores registrem interesse e comprem experiências |
| **Crescer:** demanda, ociosidade, oportunidades, matching de produtores, proposta por IA ou por template, simulador financeiro, publicação, experiências com mínimo de participantes, reservas, cancelamento e capacidade | Corrida de transporte (UberX e Comfort, duração e custo fictícios) | Que restaurantes tenham ociosidade aproveitável por esse modelo |
| **Go:** pedido antecipado, planejamento de saída, preparo e chegada, atraso, painel da cozinha, estorno simulado, avaliação | Participantes que "fecham" o grupo, estorno, chegada ao restaurante | Que o pré-pedido reduza a espera real |
| **Orquestração e engajamento (Incremento 5):** terceiro perfil (produtor de experiências) com cadastro, edição, agenda e ganhos estimados; detecção automática de oportunidades (interesse, perfil salvo, recusa, expiração); convites com validade de 48 h; proposta comercial depois do interesse do produtor; caixa de propostas do restaurante; reaprovação quando um termo que afeta o produtor muda; publicação só com as duas confirmações e revalidação; central de notificações ("Seu interesse virou realidade!"); Radar Comer Fora | Localização e horário do Radar (bairro e horário escolhidos, sem geolocalização real, sem push); produtores da base sintética respondem por botão de simulação; grupo que fecha o mínimo | Que produtores e restaurantes se interessem por esse fluxo; cachê, reembolso de materiais e taxa (hipóteses) |
| Controle de gasto da IA, fallback identificado, isolamento por sessão | Demanda, ocupação, restaurantes, produtores e cardápios (sintéticos) | Preço, cachê, taxa e contribuição estimada (hipóteses editáveis) |

Nada neste produto é resultado comercial real. Nenhum número de demanda, ocupação, receita ou ganho de tempo foi medido com pessoas.

## 2. Arquitetura efetivamente implementada
Next.js 16 (App Router, React 19), TypeScript, Tailwind 4, Drizzle ORM e PostgreSQL Neon (um único banco para desenvolvimento, preview e produção, aceito como decisão temporária), hospedagem Vercel (conta pessoal). Sessão anônima por cookie; todo dado gravado pertence a uma sessão e nenhuma consulta cruza sessões. Valores em centavos; fuso de São Paulo.
- **Regras determinísticas** em `src/domain/` (filtros, horários, reservas, demanda, oportunidades, produtores, propostas, simulador, experiências, visita e visitas), sem chamada externa. Capacidade, preços, quantidades e transições de estado são validados no servidor e gravados em transação com travas de linha.
- **IA generativa** isolada em `src/ia/`: IA 1 interpreta o pedido livre (Haiku 5.5, `intencao@v1`) e devolve critérios que o consumidor confirma antes de qualquer busca; IA 2 escreve o texto da proposta (Haiku 5.5, `proposta@v2`) a partir de fatos já calculados. Saída estruturada validada por esquema e por regras (trechos literais, orçamento exato, números só os fornecidos, nomes só os fornecidos, sem links nem promessas). A chamada só ocorre por envio explícito de formulário; recarregar nunca chama o modelo. Chave e `ANTHROPIC_WORKSPACE_ID` só no servidor; 0 ocorrências no bundle do navegador.
- **Controle de gasto** em nanodólares: reserva do pior caso antes da chamada e acerto depois; tetos global (US$ 4,50), diário e por sessão; `IA_HABILITADA=nao` desliga; falha, recusa e validação reprovada caem em fallback identificado como tal. Telemetria sem texto do usuário.
- **Banco:** 21 tabelas, 7 migrations (`0000` a `0006`; a `0006` acrescentou `producer_invitations`, `experience_proposals`, `notifications` e `radar_settings` e colunas anuláveis em `producers`), todas aditivas desde a `0002`, cada uma aplicada com impressão digital, ensaio com `ROLLBACK` e comparação; scripts de reversão (não executados) em `scripts/recuperacao/`.
- **Orquestração (Incremento 5):** `src/domain/orquestracao.ts` (detecção, convites, respostas, decisões, publicação idempotente por proposta, expiração com reavaliação), `notificacoes.ts` (deduplicação por sessão e chave; um aviso por experiência) e `radar.ts` (dia simulado, raio de 3,5 km entre bairros, máximo de 3 avisos por dia simulado e um por alvo). Condições comerciais calculadas uma única vez pelo sistema: o custo de materiais por participante (`material_cost_cents`) é reembolso ao produtor e custo do restaurante, nunca ganho extra; qualquer mudança que afete o produtor volta a ele com `terms_version + 1`. A IA só escreve o texto da proposta, e o campo "incluso" é agrupado por responsável e limitado a 300 caracteres.
- **Go:** `visit_plans` (um por reserva de mesa) e `order_items` (preço e preparo copiados do cardápio no servidor). O planejamento separa original, atualizado, vigente na confirmação e registro efetivo ([docs/22](22-incremento-4.md)).

## 3. Testes (06/12)
| Verificação | Resultado |
|---|---|
| `npm run check` (tipos, lint, unitários, build) | sem erros; **153 testes unitários** em 9 arquivos |
| `npm run test:integracao` (banco real, arquivos em sequência) | **80 testes** em 6 arquivos: reservas, descoberta e crescimento, experiências, controle de gasto da IA e fallback, propostas, reserva inteligente (13) e orquestração (26: unicidade e concorrência de convites, expiração, respostas, publicação idempotente, reaprovação, consistência dos valores, notificações sem duplicata, limite do Radar) |
| **Total de testes (06/12, antes do merge do Incremento 5)** | **233** (153 unitários + 80 de integração), todos passando, executados em sequência; tipos e lint sem erros |
| Avaliação real da IA | baseline × Haiku 5.5, 24 casos de intenção e 6 de proposta, em duas rodadas ([docs/21](21-avaliacao-ia.md)) |
| Responsividade 360, 768 e 1280 px (build local) | sem rolagem horizontal, imagens quebradas nem alvos de toque abaixo de 32 px nas telas do Go (cardápio, quantidades, pagamento, transporte, confirmação, acompanhamento, cozinha, cancelamento, estorno e avaliação) |
| Preview da Vercel, IA real | busca e proposta nos previews das duas branches; recargas sem novas chamadas (contagens de `ai_calls` idênticas) |
| **Produção, sessão anônima, `https://prodifood.vercel.app`** | ver seção 4 |

### 3.1 Atualização: demanda ampliada (06/12, noite)
Depois do Incremento 5, a base de demanda passou de 58 para 186 sinais (128 novos, só dados, sem alteração de regra; detalhes e reversão em [docs/29](29-demanda-ampliada.md)). Nova contagem: **189 testes unitários** (11 arquivos) e **80 de integração** (6 arquivos) = **269**, executados no banco real (Neon) antes (58 sinais) e depois (186 sinais) da gravação, 80 de 80 nas duas vezes, e 80 de 80 em PGlite isolado nos estados 58, 186 e revertido. O `visita.int.ts` deixou de depender do horário do dia (antes falhava depois das 20:30). Em produção: painéis das 15 casas em sessão anônima nova, jornadas de cerâmica e MPB à mesa, Radar, busca por IA e reserva inteligente, sem falha.

## 3.2 Entrega final (07/12/2026): refinamento visual e números definitivos
O refinamento visual foi encerrado com o lote 1 de imagens (merge `d2ec8fc` na `main`, deploy em https://prodifood.vercel.app, tag **`entrega-final`**, depois movida para a versão com a área do restaurante simplificada, merge `018a46e`; a versão anterior é o commit `f74777e`). Só imagens, manifesto, mapas de exibição e testes; nenhuma regra de negócio, migration, script ou dado do banco foi alterado (diferença contra `estavel-demanda-ampliada`: `git diff estavel-demanda-ampliada..d2ec8fc -- src/domain src/app` contém só os identificadores de imagem dos modelos e das atividades, a função `imagemDaExperiencia` e o campo `catalogo` lido na lista de reservas). Tags de recuperação preservadas: `estavel-incremento-4`, `estavel-incremento-5`, `estavel-demanda-ampliada`.

| Verificação | Resultado |
|---|---|
| Tipos, lint, build (`npm run check`) | Sem erros |
| Testes unitários | **203** em 11 arquivos, todos passando |
| Integração no Neon (`npm run test:integracao`, 06/12 às 23:56, relógio real depois das 20:30) | **80 de 80** em 6 arquivos |
| Integração em PGlite isolado | 80 de 80 (executado antes do merge, no lote 1) |
| **Total de testes** | **283** (203 unitários + 80 de integração) |
| Produção, sessões anônimas novas (07/12) | Consumidor, restaurante e produtor sem falha; ver abaixo |

**Produção em 07/12 (duas sessões anônimas novas, 390 e 1280 px).**
- `/api/saude`: `{"banco":"conectado"}`; telas do consumidor sem imagem quebrada, espaço neutro ou rolagem horizontal.
- **IA real:** busca "algo criativo com uma amiga no sábado à tarde, até R$ 130 por pessoa" → "Interpretado por IA · Claude Haiku 5.5" com critérios confirmáveis (Arte e artesanato, até R$ 130, sábado 12/12, tarde, 2 pessoas); proposta "Gerada por IA · Claude Haiku 5.5" no simulador do restaurante; proposta comercial "Elaborado com IA (proposta@v2)" na jornada prioritária.
- **Jornada prioritária (12 passos, sessão nova):** interesse em Cerâmica (Pinheiros, 4 pessoas, qua. 16/12, tarde, até R$ 130) → perfil do produtor "Ateliê Argila Viva (fictício)" → convite automático da Doceria Demo Buriti (R$ 626,00 a R$ 714,00) → aceite → proposta recebida pelo restaurante → aprovação → confirmação e publicação pelo produtor → "Seu interesse virou realidade!" → reserva de 4 pessoas (pendente, 4 de 8) → simulação do grupo (8 de 12, "Grupo confirmado") → reserva "Confirmada" com a imagem nova na tela de Reservas.
- **Reserva inteligente:** Restaurante Demo Aroeira, 2 pessoas às 19h, 2× Prato do dia + 1× Risoto (R$ 140,00), pagamento antecipado simulado, UberX R$ 34,50: saída 18:30, preparo 18:35, chegada 19:00; "+20 min": chegada 19:20, preparo 18:55; o painel da cozinha mostra o planejamento atualizado (original 18:35).
- **Radar:** ligado, Pinheiros, 19h30: 2 de 3 avisos do dia ("Explore onde você está" para a Oficina de Cerâmica e "Tem lugar para você" no Café Demo Ipê).
- **Reserva de experiência com imagem nova:** "Café & Crochê" (antes sem foto) reservada em sessão separada e exibida com `croche-cafe` em Reservas.

**Números definitivos do projeto.**
| Item | Valor |
|---|---|
| Perfis | 3 (consumidor, restaurante, produtor de experiências) |
| Restaurantes fictícios / pratos no cardápio | 15 / 90 |
| Produtores fictícios no catálogo | 17 |
| Sinais de demanda sintéticos | 186 (58 originais + 128 da demanda ampliada) |
| Modelos de experiência no catálogo | 8 |
| Imagens no acervo | 60 (todas geradas por IA, com aviso em todas as telas) |
| Banco | 21 tabelas, 7 migrations (`0000` a `0006`) |
| Testes | 283 (203 unitários + 80 de integração no Neon) |
| IA | Claude Haiku 5.5; 158 chamadas registradas; custo acumulado US$ 0,0905 (90.457.900 nanodólares; teto global US$ 4,50) |
| Sessões anônimas no banco (acumulado, inclui testes) | 103 |

Limitações visuais restantes (fotografias ausentes, arquivos de baixa resolução e avatares neutros): [docs/16](16-acervo-de-imagens.md#limitações-visuais-restantes). Capturas definitivas: [evidencias-entrega-final](evidencias-entrega-final), índice em [docs/27](27-indice-de-evidencias.md).

## 4. Validação em produção (06/12, depois do deploy da `main`)
| Item | Resultado |
|---|---|
| Domínio sem login | Abre direto; "Sou consumidor" e "Sou restaurante" criam a sessão anônima |
| Banco | `/api/saude` responde `{"banco":"conectado"}` e a tela inicial mostra "Banco de dados conectado" |
| Jornada A | Busca por IA ("algo criativo com uma amiga no sábado, até R$ 130") → "Interpretado por IA · Claude Haiku 5.5" em 3,2 s → critérios Arte e artesanato, até R$ 130, sábado, 2 pessoas → interesse registrado → oportunidade "MPB à mesa" → proposta "Gerada por IA" em 7,8 s → publicação com "texto com apoio de IA (Claude Haiku 5.5, proposta@v2)" → reserva do consumidor (pendente) → simulação do grupo até "Grupo confirmado" → consumidor vê "Confirmada" → cancelamento devolve as vagas (12 de 19) e o grupo volta a "Aguardando mínimo" |
| Jornada B | Reserva só da mesa confirma; reserva completa (2 Prato do dia + 1 Risoto, R$ 140,00, pagamento antecipado simulado, UberX R$ 34,50): saída sugerida 19:00, chegada 19:30 → +20 min: chegada 19:50, início sugerido 19:25 → restaurante confirma: planejamento vigente 19:25 (original 19:05) → +30 min: alerta no painel com chegada 20:00 e planejamento vigente mantido em 19:25 → pronto, chegada, entregue, concluída → nota 5 mantida após recarregar |
| Cenários alternativos | Cozinha sem capacidade, cancelamento antes e depois do início, estorno aprovado e recusado e isolamento entre sessões foram verificados no preview integrado do mesmo código (docs/22) e pelos testes de integração; não foram repetidos em produção |
| Falha e limite da IA | Cobertos pelos testes de integração; o desligamento (`IA_HABILITADA`) não foi acionado em produção para não afetar quem avalia |
| Proteção de documentos e credenciais | `npm run verificar:exposicao`, uma única execução, 238 caminhos: **0 expostos**, 117 × 404 e 121 × 403. Os 403 são do firewall da Vercel e foram tratados como **inconclusivos**, não como prova de proteção. Depois da varredura o firewall passou a exibir o "Vercel Security Checkpoint" para este IP; o navegador o conclui sozinho e o site carrega normalmente. Não repeti a varredura. Bundle: 0 ocorrências de `sk-ant`, `wrkspc_`, `ANTHROPIC_API_KEY` ou URL de banco |
| Consumo da IA | US$ 0,078 comprometidos até o Incremento 4 (avaliação, previews e produção), contra o teto interno de US$ 4,50 e os US$ 5 de crédito, sem recarga automática. Depois do Incremento 5 (validação local e em produção): **US$ 0,084677** |

### 4.1 Incremento 5 em produção (06/12, sessões anônimas novas, sem dados de outra sessão)
| Item | Resultado |
|---|---|
| Variáveis da IA | Sem variável nova; as de produção já existentes funcionaram: busca por IA ("Interpretado por IA · Claude Haiku 5.5") e proposta `proposta@v2` ("Elaborado com IA") |
| Jornada prioritária (12 passos) | Consumidora registra interesse em cerâmica (Pinheiros, 4 pessoas) → produtor cadastra o perfil → o sistema identifica a oportunidade sozinho (convite da Doceria Demo Buriti, quarta 15h–17h, R$ 626 a R$ 714) → produtor aceita → IA redige a proposta → restaurante a recebe com valores, data, horário e condições (cachê R$ 450 + reembolso de materiais R$ 22 por participante) → aprova → produtor confirma → experiência "Oficina de Cerâmica na Doceria Demo Buriti" publicada → aviso "Seu interesse virou realidade!" com link → reserva de 2 pessoas (pendente, 2 de 8) → simulação do grupo (6 de 8, depois 11 de 12) → reserva "Confirmada". A experiência publicada tem a mesma atividade, região, orçamento (R$ 130), dia e período do interesse original |
| Radar | Desligado por padrão; simular desligado avisa que está desligado; ligado em Pinheiros enviou 2 avisos (almoço no Café Demo Ipê com mesa às 12h00 e a experiência próxima com vagas); repetir a simulação mostra "Já avisado hoje" e não cria duplicata; notificações persistidas; o aviso do almoço abre a reserva já preenchida (restaurante, hora, 2 pessoas) |
| Regressão | Busca inteligente por IA real; reserva convencional (confirmada); reserva inteligente iniciada pelo Radar (2 pratos, pagamento antecipado simulado, UberX simulado) → atraso +20 min (chegada 12:20, início sugerido 12:06) → cozinha: confirmar início, chegada, pronto, entregue, concluir visita → nota 5; cancelamento com pagamento antecipado → "Estorno simulado de R$ 29,00" |
| Falha crítica | Nenhuma; não foi necessário restaurar a versão anterior |

Capturas desta validação em [docs/evidencias-producao-incremento-5](evidencias-producao-incremento-5).

## 5. Problemas encontrados e corrigidos
- Chave da Anthropic sem workspace (erro 400): cabeçalho `anthropic-workspace-id` opcional por variável de ambiente.
- Falhas intermitentes nos testes de integração em paralelo (livro-razão global compartilhado): arquivos executados em sequência.
- **Sincronização do preparo** (apontada na revisão): depois do início, o texto voltava a mostrar o planejamento original (19:05) em vez do vigente (19:25). Corrigido com a coluna `prep_planned_start_at` (migration `0005`), gravada no mesmo comando que inicia o preparo, com teste unitário e de integração de atrasos sucessivos.
- Rótulo da saída: depois de um atraso, identificada como "sugestão original, sem novo agendamento de transporte".
- `intencao@v2` reprovada na avaliação (regressão) e descartada; `proposta@v1` reprovada por tamanho de justificativa e substituída por `proposta@v2`.
- No preview, um erro 500 inicial veio do proxy local de teste (origem da requisição); sem alteração na aplicação.
- **Incremento 5, na validação anterior ao merge** ([docs/26](26-incremento-5.md), seção 7): o campo "incluso" do texto da IA podia passar de 300 caracteres e bloquear a publicação na revalidação (agora agrupado por responsável e recusado se passar do limite); dois interesses parecidos geravam avisos duplicados (agora um por experiência); "1 interesses" e "1 vagas livres"; rótulo do resultado do Radar; convites vencidos só eram tratados quando o produtor respondia (agora as telas expiram e reavaliam).
- **Em produção:** nenhum problema novo. Observações menores: a IA às vezes escreve a data em formato ISO e pode truncar uma palavra de um item de composição ("inscriçõe"); não afetam valores nem regras.

## 6. Limitações e riscos conhecidos
- Amostra pequena de IA (24 e 6 casos, uma execução por caso e rodada), sem avaliação humana da qualidade comercial das propostas, casos e ajustes na mesma amostra, variação de 1 a 3 casos entre rodadas.
- Evidência literal não prova sentido: a IA 1 pode citar um trecho real com interpretação errada (caso demo5); por isso o consumidor confirma os critérios.
- O horário de saída não é recalculado com o atraso; o cálculo do preparo assume pratos em paralelo e não garante comida pronta; capacidade da cozinha por horário, em pratos.
- Banco compartilhado por desenvolvimento, preview e produção; testes de integração gravam sessões próprias e as removem.
- **Limitação conhecida (demanda ampliada):** a simulação sem banco dos testes unitários (`tests/dados/oportunidades-simuladas.ts`) aproxima a ocupação das vagas e difere do painel real em 2 das 38 combinações originais (Massas em `jequitiba` e Jazz em `pitanga`), com ou sem a demanda nova. O painel real é a referência oficial; as regras de negócio não foram alteradas para igualá-los (docs/29).
- Testes de concorrência e bloqueios só têm valor no Neon: o PGlite isolado serializa tudo (docs/29).
- Cota de crédito da IA é finita e compartilhada com quem avalia: ao atingir o teto, o sistema usa fallback e avisa.
- Firewall da Vercel pode exibir verificação a quem faz muitas requisições automatizadas; navegadores comuns passam.
- Sem teste com usuários reais nem em aparelho físico; sem push, sem integração real de pagamento, transporte ou iFood.
- **Incremento 5:** a validade de 48 h do convite usa o relógio real e não pode ser demonstrada ao vivo (foi validada vencendo o prazo de um convite de teste da própria sessão); o Radar usa distância estimada entre bairros e horário escolhido, não localização real; o aceite do produtor não é contrato e o evento depende do mínimo; depois que o restaurante muda um termo que exige nova aprovação, o texto volta ao modelo por regras até alguém pedir a IA de novo; o link de preview da Vercel é protegido por SSO e não foi usado, a validação anterior ao merge foi num build de produção local com o mesmo banco e IA real, e a final, no domínio público.
- O banco é um só para desenvolvimento, preview e produção; as sessões de validação (nomes marcados como "demo") continuam no banco por até 7 dias e depois são removidas com a sessão.

## 7. O que usa IA real, regras determinísticas ou simulação
| Funcionalidade | IA real (Claude Haiku 5.5) | Regras determinísticas | Simulação |
|---|---|---|---|
| Busca inteligente (frase livre → critérios) | Interpreta; o consumidor confirma (`intencao@v1`) | Busca, filtros e ordenação | — |
| Texto da proposta comercial | Redige, só depois do interesse do produtor (`proposta@v2`); fallback por regras | Valores, datas, capacidade, remuneração, cálculos e validação do texto | — |
| Demanda, ociosidade, matching de produtor, convites, expiração, reaprovação, publicação, mínimo, capacidade, cancelamento | — | Tudo | Produtores da base respondem por botão; reservas de outros participantes |
| Notificações e Radar | — | Compatibilidade, deduplicação, limite de 3 avisos por dia simulado, raio de 3,5 km | Posição e horário escolhidos; sem push nem segundo plano |
| Reserva de mesa, pedido antecipado, planejamento, atraso, cozinha, avaliação | — | Tudo | Pagamento antecipado, estorno, corrida UberX/Comfort e chegada são simulados |
| Simulador financeiro | — | Tudo (hipóteses editáveis) | Dados de demanda e ocupação são sintéticos |

## 8. Recuperação se um deploy apresentar problema
- **Marco estável anterior:** tag `estavel-incremento-4` (commit `fe93b25`, Incrementos 0 a 4, implantação `prodifood-7cly18nro`). Incremento 5 integrado no merge `1707c89`.
- **Rápido (sem código):** no painel da Vercel, Deployments → implantação anterior de produção → *Promote to Production* (rollback instantâneo).
- **Pelo Git:** `git revert -m 1 1707c89` na `main` e push (gera nova implantação com o código anterior).
- **Banco:** a migration `0006` é somente aditiva (tabelas novas e colunas anuláveis ou com default); o código do Incremento 4 funciona com ela, então reverter o código não exige mexer no banco. A reversão do esquema (`scripts/recuperacao/0006_reverter.sql`) existe, não foi executada e só deve ser usada se necessário. Integridade confirmada antes do merge: as 7 migrations constam como aplicadas e a impressão digital da `0006` registrada no banco é a do arquivo versionado.

## 9. Configuração para executar
Node 24. `npm install`; `.env.local` a partir de `.env.example`: `DATABASE_URL` (e `DATABASE_URL_UNPOOLED`) do Neon, `ANTHROPIC_API_KEY` e `ANTHROPIC_WORKSPACE_ID` (opcionais: sem chave a IA fica indisponível e o fallback é usado), limites `IA_*`. `npm run db:migrate`, `npm run db:seed`, `npm run dev`. Verificações: `npm run check`, `npm run test:integracao`, `npm run ia:avaliar` (consome crédito real), `npm run verificar:exposicao`. Na Vercel, as duas variáveis da Anthropic existem em Production e em Preview; o Incremento 5 não criou variáveis novas.
