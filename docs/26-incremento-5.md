# Incremento 5 — Orquestração e Engajamento (implementação)

Estado em 06/12/2026: implementado na branch `incremento-5`, **sem merge e sem deploy de produção** (aguardam aprovação). A migration `0006` foi aplicada ao banco compartilhado com ensaio e comparação prévios; o script de reversão existe e **não foi executado**.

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

- Unitários (`npm test`): 149 passando, incluindo `tests/orquestracao.test.ts` (validação do perfil, remuneração, o que exige reaprovação do produtor, "interesse atendido", distância do Radar).
- Integração (`npm run test:integracao`), `tests/integracao/orquestracao.int.ts`, 23 casos contra o banco real, cada um com sessão própria removida ao final: unicidade e concorrência de convites (5 execuções paralelas, nenhuma duplicata), resposta duplicada/paralela gera uma só proposta, recusa não reconvida o mesmo produtor, expiração em 48 h simuladas, ajuste do produtor, fluxo completo até publicar uma única vez (idempotente), publicação bloqueada quando o produtor já está ocupado, reaprovação por mudança de mínimo e versão antiga recusada, ajustes inviáveis recusados, isolamento entre sessões, exclusão em cascata da sessão, dedup de notificações, limite do Radar inclusive com execuções paralelas.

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
- Ainda por fazer nesta branch: validação em preview da Vercel com chamada real de IA, capturas de tela de evidência e atualização do README/status do PRD após o merge aprovado.
