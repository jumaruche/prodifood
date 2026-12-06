# Incremento 5 — Orquestração e Engajamento (implementação)

Estado em 06/12/2026: **integrado na `main` (merge `1707c89`) e em produção**, com aprovação final no [prompt 19](../prompts/19-aprovacao-final-incremento-5.md); validação em produção em [docs/23](23-entrega-final.md#41-incremento-5-em-produção-0612-sessões-anônimas-novas-sem-dados-de-outra-sessão). A migration `0006` foi aplicada ao banco compartilhado com ensaio e comparação prévios; o script de reversão existe e **não foi executado**. Ponto de recuperação: tag `estavel-incremento-4`.

Refinamento e decisões: [docs/25](25-incremento-5-refinamento.md). Este documento registra o que foi de fato construído e onde divergiu daquele plano.

## 1. O que existe

| Parte | Onde | Observação |
|---|---|---|
| Terceiro perfil "Sou produtor de experiências" | `src/app/page.tsx`, `src/app/produtor/*` | Visão geral, meu perfil, oportunidades, aguardando aprovação, eventos, agenda, ganhos estimados |
| Produtor da sessão | `src/domain/produtorDaSessao.ts` | Reaproveita a tabela `producers` (uma linha por sessão, índice único parcial). Entra no matching existente |
| Detecção de oportunidades | `identificarOportunidades` em `src/domain/orquestracao.ts` | Determinística, idempotente, no máximo 3 convites por execução. Dispara por evento (interesse registrado, perfil salvo) e pelo botão "Rodar radar de oportunidades" |
| Convite → resposta → proposta | `responderConvite`, `decidirAjusteDoProdutor` | Interesse não é contrato; a proposta só nasce com o interesse do produtor |
| Texto por IA | `src/ia/propostaDoConvite.ts` | Mesma IA `proposta@v2`; só depois do interesse; reaproveitada por hash da entrada; falha cai no texto por regras |
| Caixa do restaurante | `src/app/parceiro/propostas/*` | Aprovar, ajustar (preço, mínimo, capacidade), recusar; simulação financeira; "Simular resposta do produtor" rotulada para produtores da base sintética |
| Confirmação e publicação | `confirmarDefinitivo` | Só publica com os dois confirmados; revalida capacidade, agenda e finanças na mesma transação; idempotente pela chave = id da proposta |
| Central de notificações | `src/domain/notificacoes.ts`, `/comer-fora/notificacoes` | Persistida, dedup por `(workspace, chave)`, marcar lida, sino com contador |
| "Seu interesse virou realidade!" | `notificarInteressesAtendidos` | Só quando atividade, região, orçamento, vagas, período e data batem |
| Radar Comer Fora | `src/domain/radar.ts`, `/comer-fora/radar` | Local e hora simulados; 4 modalidades; ligar/desligar; máx. 3 avisos por dia simulado; 1 por alvo; rotulado como simulação; sem push nem processo em segundo plano |

## 2. Divergências em relação ao docs/25

- **Custo variável:** não foi criada a coluna `variable_cost_cents`. O custo variável por participante é o `material_cost_cents` já existente em `producers`; o cachê fixo é `fee_cents`; quem fornece os materiais é `supplies_materials`.
- **`experience_proposals`** ganhou `content` (texto vigente da proposta), `ai_proposal_id` (vínculo com o texto de IA reaproveitado) e `block_reason` (motivo do bloqueio na revalidação), além das colunas previstas.
- **Ajuste aceito pelo restaurante** devolve o convite ao produtor com os termos novos (status `enviado`); a proposta só nasce quando ele registra interesse. Antes de a proposta existir não há o que "reaprovar".
- **Ajuste de preço** na proposta mantém `aguardando_produtor`; mudar mínimo, capacidade, cachê, data ou materiais leva a `reaprovacao_do_produtor` com `versao_dos_termos + 1`, e o texto volta ao modelo por regras (a IA só roda de novo por pedido explícito).
- **Radar em modo leitura:** a tela de resultado não repete a detecção; descreve o que a última simulação enviou. `rodarRadar(…, { leitura: true })` nunca cria avisos.
- Duração do perfil limitada a 30–120 min (as janelas de experiência têm 2 h).

## 3. Migration 0006

Arquivo `drizzle/0006_orquestracao_engajamento.sql`. Somente aditiva: colunas novas e anuláveis ou com default em `producers`; tabelas novas `producer_invitations`, `experience_proposals`, `notifications`, `radar_settings`; índices únicos (um convite ativo por oportunidade e produtor, uma proposta viva por oportunidade, dedup de notificações). Dados de base do Incremento 4 e anteriores ficaram idênticos (impressão digital comparada antes e depois). Reversão: `scripts/recuperacao/0006_reverter.sql` (não executada).

## 4. Testes

- Unitários (`npm test`): 153 passando (9 arquivos), incluindo `tests/orquestracao.test.ts` (validação do perfil, remuneração, o que exige reaprovação do produtor, "interesse atendido", distância do Radar).
- Integração (`npm run test:integracao`), `tests/integracao/orquestracao.int.ts`, 26 casos contra o banco real (80 no total nos 6 arquivos de integração), cada um com sessão própria removida ao final: unicidade e concorrência de convites (5 execuções paralelas, nenhuma duplicata), resposta duplicada/paralela gera uma só proposta, recusa não reconvida o mesmo produtor, expiração em 48 h simuladas, ajuste do produtor, fluxo completo até publicar uma única vez (idempotente), publicação bloqueada quando o produtor já está ocupado, reaprovação por mudança de mínimo e versão antiga recusada, ajustes inviáveis recusados, isolamento entre sessões, exclusão em cascata da sessão, dedup de notificações, limite do Radar inclusive com execuções paralelas, um único aviso por experiência mesmo com dois interesses compatíveis. As suítes foram executadas em sequência (typecheck, lint, unitários, integração), todas verdes.

## 5. Jornada de demonstração (sessão nova)

1. Início → "Sou produtor de experiências".
2. Meu perfil → o formulário vem com valores de demonstração (Cerâmica, Pinheiros e Vila Madalena, quarta a sábado à tarde e noite, cachê R$ 450, custo variável R$ 22 por participante, mínimo 8, máximo 12) → "Criar meu perfil".
3. Trocar perfil → "Sou consumidor" → Interesses → novo: Cerâmica, Pinheiros, orçamento até R$ 130, data sugerida, período tarde, confirmar.
4. Trocar perfil → produtor → Oportunidades: convite do Café Demo Ipê (quarta, 15h–17h), remuneração estimada R$ 626 a R$ 714, mínimo 8, "Por que você?" e aviso de que depende da aprovação e do mínimo.
5. "Tenho interesse e disponibilidade" → a IA redige a proposta (só agora).
6. Trocar perfil → restaurante → Propostas → escolher Café Demo Ipê → Analisar e decidir (texto da IA rotulado, simulação financeira para mínimo, esperado e lotação).
7. "Aprovar e enviar ao produtor para confirmação".
8. Produtor → Aguardando aprovação → "Confirmar participação e publicar" (revalidação na hora).
9. Produtor → Eventos: evento publicado; consumidor → sino/Notificações: "Seu interesse virou realidade!" com link para a experiência.

Radar: consumidor → Radar → ligar, Pinheiros, Almoço 12h15 → "Simular chegada em Pinheiros": até 3 avisos; simular de novo não repete.

Produtor da base sintética: na caixa do restaurante, "Simular resposta do produtor" cria a proposta e, depois, "Simular confirmação do produtor e publicar".

## 6. Limites e riscos conhecidos

- O banco é um só para desenvolvimento, preview e produção; o isolamento é por sessão (`workspace_id`), e as linhas do produtor da sessão são removidas pela exclusão em cascata.
- Os convites usam relógio real; a "validade de 48 h" é avaliada com a data do servidor.
- O Radar usa distância estimada entre bairros (coordenadas fixas), não localização real.
- A IA só é chamada depois do interesse do produtor e sob os limites existentes (kill switch, limite por sessão, teto de gasto, fallback por regras).
- O link de preview da Vercel (`prodifood-git-incremento-5-portfolio-c07a.vercel.app`) está protegido por SSO e a CLI/OIDC disponível nesta máquina não tem acesso ao time do projeto; a validação ponta a ponta foi feita em build de produção local (`next build` + `next start`) apontando para o mesmo banco e com chamadas reais de IA. A proteção não foi desligada nem contornada.
- O texto da IA mostra a data em formato ISO em alguns casos (ex.: `2026-12-16`); é cosmético e não afeta valores.
- Depois de o restaurante mudar um termo que exige nova aprovação, o texto volta ao modelo por regras até alguém pedir a IA de novo (decisão de custo).

## 7. Validação ponta a ponta e problemas encontrados

Sessões novas, build de produção local, IA real (Haiku 5.5, `proposta@v2`).

- **Produtor cadastrado de verdade participa do matching:** perfil salvo dispara a identificação sozinho; convites apareceram em Oportunidades sem usar nenhum botão. Interesse novo do consumidor também dispara (convites para outros restaurantes).
- **Respostas do produtor:** recusa (convite encerrado, restaurante reavalia), pedido de ajuste (restaurante vê o pedido; aceitar devolve o convite ao produtor com termos novos, cachê R$ 520 e mínimo recalculado para 11; remuneração R$ 762 a R$ 784 conferida: 520 + 22 x 11 e 520 + 22 x 12), expiração (validade vencida em uma linha de teste da própria sessão: convite vira Expirado, sem botões, e o restaurante convida o próximo produtor), interesse (proposta nasce só aqui), mudança de mínimo pelo restaurante (volta ao produtor, que vê os novos termos 670 a 714), confirmação definitiva (publica, agenda e ganhos atualizados).
- **Radar:** desligado por padrão; desligado não envia nada; ligado em Pinheiros enviou 2 avisos (restaurante próximo com mesa e experiência próxima com vagas), limite de 3 por dia simulado, sem repetição; aviso abre a reserva; notificação lida persiste.
- **Regressão em tela:** reserva inteligente com pagamento antecipado simulado e cancelamento com "Estorno simulado de R$ 29,00", atraso, painel da cozinha, avaliação de visita.

### Problemas encontrados e corrigidos nesta validação

1. **Texto da IA bloqueava a publicação:** o campo "incluso" era montado repetindo o nome do responsável em cada item e podia passar de 300 caracteres, limite da revalidação; a proposta ficava "Bloqueada na revalidação". Agora o incluso é agrupado por responsável e a validação da IA recusa o que passaria do limite (cai no texto por regras). Teste unitário novo.
2. **Avisos duplicados:** dois interesses parecidos do mesmo consumidor geravam dois "Seu interesse virou realidade!" iguais. Agora há um aviso por experiência. Teste de integração novo.
3. **Gramática:** "1 interesses", "1 vagas livres" e repetição do nome do restaurante no Radar corrigidos.
4. **Radar:** a tela de resultado rotulava como "Já avisado" o que acabara de ser enviado; agora a ação informa as modalidades novas (`novas`) e a tela só descreve.
5. **Expiração:** convites vencidos só eram tratados quando o produtor respondia; agora as telas do produtor e do restaurante expiram e reavaliam (`expirarEReavaliar`).

### Custo de IA

Comprometido no orçamento global: US$ 0,078866 antes da validação, US$ 0,083243 depois (US$ 0,004377 nesta rodada). Propostas do app: 9 chamadas `proposta@v2` ok, p50 6,9 s.

### Evidências

Capturas em `docs/evidencias-incremento-5/` (dados sintéticos, sem informação pessoal); índice em `docs/evidencias-incremento-5/LEIAME.md`.
