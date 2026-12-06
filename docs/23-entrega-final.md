# Entrega final: estado, arquitetura, testes e limites
06/12/2026. Link público: **https://prodifood.vercel.app** (sem login; cada navegador recebe uma sessão anônima de 7 dias). Código dos Incrementos 0 a 4 integrado na `main` (merge `c1d0879`), implantação de produção `prodifood-7cly18nro`. Autorizações: [prompt 16](../prompts/16-aprovacao-incremento-3-e-inicio-do-4.md) e [prompt 17](../prompts/17-aprovacao-incremento-4-qa-e-release.md). Roteiros de demonstração em [docs/24](24-roteiros-de-demonstracao.md).

## 1. O que existe
| Implementado e verificado | Simulado (sem integração real) | Hipótese comercial não validada |
|---|---|---|
| **Descobrir:** filtros, cardápio, reserva de mesa e cancelamento; busca por IA com confirmação dos critérios e busca determinística; interesse não atendido | Pagamento antecipado (só um estado gravado, sem cartão nem gateway) | Que consumidores registrem interesse e comprem experiências |
| **Crescer:** demanda, ociosidade, oportunidades, matching de produtores, proposta por IA ou por template, simulador financeiro, publicação, experiências com mínimo de participantes, reservas, cancelamento e capacidade | Corrida de transporte (UberX e Comfort, duração e custo fictícios) | Que restaurantes tenham ociosidade aproveitável por esse modelo |
| **Go:** pedido antecipado, planejamento de saída, preparo e chegada, atraso, painel da cozinha, estorno simulado, avaliação | Participantes que "fecham" o grupo, estorno, chegada ao restaurante | Que o pré-pedido reduza a espera real |
| Controle de gasto da IA, fallback identificado, isolamento por sessão | Demanda, ocupação, restaurantes, produtores e cardápios (sintéticos) | Preço, cachê, taxa e contribuição estimada (hipóteses editáveis) |

Nada neste produto é resultado comercial real. Nenhum número de demanda, ocupação, receita ou ganho de tempo foi medido com pessoas.

## 2. Arquitetura efetivamente implementada
Next.js 16 (App Router, React 19), TypeScript, Tailwind 4, Drizzle ORM e PostgreSQL Neon (um único banco para desenvolvimento, preview e produção, aceito como decisão temporária), hospedagem Vercel (conta pessoal). Sessão anônima por cookie; todo dado gravado pertence a uma sessão e nenhuma consulta cruza sessões. Valores em centavos; fuso de São Paulo.
- **Regras determinísticas** em `src/domain/` (filtros, horários, reservas, demanda, oportunidades, produtores, propostas, simulador, experiências, visita e visitas), sem chamada externa. Capacidade, preços, quantidades e transições de estado são validados no servidor e gravados em transação com travas de linha.
- **IA generativa** isolada em `src/ia/`: IA 1 interpreta o pedido livre (Haiku 5.5, `intencao@v1`) e devolve critérios que o consumidor confirma antes de qualquer busca; IA 2 escreve o texto da proposta (Haiku 5.5, `proposta@v2`) a partir de fatos já calculados. Saída estruturada validada por esquema e por regras (trechos literais, orçamento exato, números só os fornecidos, nomes só os fornecidos, sem links nem promessas). A chamada só ocorre por envio explícito de formulário; recarregar nunca chama o modelo. Chave e `ANTHROPIC_WORKSPACE_ID` só no servidor; 0 ocorrências no bundle do navegador.
- **Controle de gasto** em nanodólares: reserva do pior caso antes da chamada e acerto depois; tetos global (US$ 4,50), diário e por sessão; `IA_HABILITADA=nao` desliga; falha, recusa e validação reprovada caem em fallback identificado como tal. Telemetria sem texto do usuário.
- **Banco:** 17 tabelas, 6 migrations (`0000` a `0005`), todas aditivas desde a `0002`, cada uma aplicada com impressão digital, ensaio com `ROLLBACK` e comparação; scripts de reversão (não executados) em `scripts/recuperacao/`.
- **Go:** `visit_plans` (um por reserva de mesa) e `order_items` (preço e preparo copiados do cardápio no servidor). O planejamento separa original, atualizado, vigente na confirmação e registro efetivo ([docs/22](22-incremento-4.md)).

## 3. Testes (06/12)
| Verificação | Resultado |
|---|---|
| `npm run check` (tipos, lint, unitários, build) | sem erros; **116 testes unitários** em 8 arquivos |
| `npm run test:integracao` (banco real, arquivos em sequência) | **54 testes** em 5 arquivos: reservas, descoberta e crescimento, experiências, controle de gasto da IA e fallback (falha, limite, validação reprovada, concorrência), propostas, reserva inteligente (13) |
| Avaliação real da IA | baseline × Haiku 5.5, 24 casos de intenção e 6 de proposta, em duas rodadas ([docs/21](21-avaliacao-ia.md)) |
| Responsividade 360, 768 e 1280 px (build local) | sem rolagem horizontal, imagens quebradas nem alvos de toque abaixo de 32 px nas telas do Go (cardápio, quantidades, pagamento, transporte, confirmação, acompanhamento, cozinha, cancelamento, estorno e avaliação) |
| Preview da Vercel, IA real | busca e proposta nos previews das duas branches; recargas sem novas chamadas (contagens de `ai_calls` idênticas) |
| **Produção, sessão anônima, `https://prodifood.vercel.app`** | ver seção 4 |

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
| Consumo da IA | US$ 0,078 comprometidos no total (avaliação, previews e produção), contra o teto interno de US$ 4,50 e os US$ 5 de crédito, sem recarga automática |

## 5. Problemas encontrados e corrigidos
- Chave da Anthropic sem workspace (erro 400): cabeçalho `anthropic-workspace-id` opcional por variável de ambiente.
- Falhas intermitentes nos testes de integração em paralelo (livro-razão global compartilhado): arquivos executados em sequência.
- **Sincronização do preparo** (apontada na revisão): depois do início, o texto voltava a mostrar o planejamento original (19:05) em vez do vigente (19:25). Corrigido com a coluna `prep_planned_start_at` (migration `0005`), gravada no mesmo comando que inicia o preparo, com teste unitário e de integração de atrasos sucessivos.
- Rótulo da saída: depois de um atraso, identificada como "sugestão original, sem novo agendamento de transporte".
- `intencao@v2` reprovada na avaliação (regressão) e descartada; `proposta@v1` reprovada por tamanho de justificativa e substituída por `proposta@v2`.
- No preview, um erro 500 inicial veio do proxy local de teste (origem da requisição); sem alteração na aplicação.

## 6. Limitações e riscos conhecidos
- Amostra pequena de IA (24 e 6 casos, uma execução por caso e rodada), sem avaliação humana da qualidade comercial das propostas, casos e ajustes na mesma amostra, variação de 1 a 3 casos entre rodadas.
- Evidência literal não prova sentido: a IA 1 pode citar um trecho real com interpretação errada (caso demo5); por isso o consumidor confirma os critérios.
- O horário de saída não é recalculado com o atraso; o cálculo do preparo assume pratos em paralelo e não garante comida pronta; capacidade da cozinha por horário, em pratos.
- Banco compartilhado por desenvolvimento, preview e produção; testes de integração gravam sessões próprias e as removem.
- Cota de crédito da IA é finita e compartilhada com quem avalia: ao atingir o teto, o sistema usa fallback e avisa.
- Firewall da Vercel pode exibir verificação a quem faz muitas requisições automatizadas; navegadores comuns passam.
- Sem teste com usuários reais nem em aparelho físico; sem notificações, sem integração real de pagamento, transporte ou iFood.

## 7. Configuração para executar
Node 24. `npm install`; `.env.local` a partir de `.env.example`: `DATABASE_URL` (e `DATABASE_URL_UNPOOLED`) do Neon, `ANTHROPIC_API_KEY` e `ANTHROPIC_WORKSPACE_ID` (opcionais: sem chave a IA fica indisponível e o fallback é usado), limites `IA_*`. `npm run db:migrate`, `npm run db:seed`, `npm run dev`. Verificações: `npm run check`, `npm run test:integracao`, `npm run ia:avaliar` (consome crédito real), `npm run verificar:exposicao`. Na Vercel, as duas variáveis da Anthropic existem em Production e em Preview.
