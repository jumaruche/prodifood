# Incremento 5: Orquestração e Engajamento (refinamento antes de implementar)
06/12/2026, branch `incremento-5` (a partir da `main` em produção). **Nada foi implementado, nenhuma migration foi executada, nenhum merge foi feito.** Este documento cumpre o item 9 do [prompt 18](../prompts/18-incremento-5-orquestracao-e-engajamento.md): análise do código, reaproveitamento, estados, migration aditiva proposta, riscos de concorrência e duplicidade, mecanismo de detecção e dúvidas em uma rodada. As telas estão no Artifact existente, em uma nova linha abaixo do Painel do restaurante (seção "Incremento 5").

## 1. O que já existe e será reaproveitado
| Necessidade | Já existe | Mudança |
|---|---|---|
| Cadastro de produtores | `producers` (global, só leitura, sintética; `experiences.producer_id` aponta para ela) | **Estender** com `workspace_id` nulo (nulo = base sintética) e colunas opcionais; um produtor por sessão |
| Matching com explicação | `combinarProdutores` / `avaliarProdutor` (regras: região, agenda, capacidade, contribuição) | Acrescentar mínimo de participantes, custo variável, infraestrutura e "aceita propostas"; produtor da sessão entra na mesma lista |
| Demanda × ociosidade × produtores | `carregarPainel`, `montarOportunidade`, `sugerirJanela` | Chamados por `identificarOportunidades` (nova função de orquestração), sem reescrever |
| Proposta (texto) | `gerarPropostaComIA`, `prepararProposta`, `ai_proposals` (idempotente por chave), controle de gasto, fallback, telemetria | **Sem novo prompt**: `proposta@v2` já recebe só fatos calculados. A chave (hash da entrada) faz reaproveitar a proposta quando nada mudou |
| Simulação financeira | `simular`, `entradaSugerida` | Reusado na caixa de propostas do restaurante |
| Publicação | `publicarExperiencia` (transação, trava por sessão, idempotência, `verificarPublicacao`, alocação em mesas) | Chamada só depois das duas confirmações, com chave `proposta:<id>` |
| Agenda do produtor sem choque | `produtoresOcupados` | Reexecutada na publicação |
| Interesse × experiência | `experienciaCompativel`, `registrarInteresse`, `interests` | Base da notificação "interesse virou realidade" |
| Isolamento, sessão, trava | `comSessao`, `bloquearSessao`, `workspace_id` em tudo | Idem em todas as novas tabelas |
| Reserva, mínimo, prazo, cancelamento | `experiencias.ts`, `capacidade.ts` | **Inalterados** (a experiência publicada é uma experiência comum, origem `partner`) |

Onde o código lê `producers` e passará a filtrar `workspace_id is null or workspace_id = sessão`: `capacidade.ts` (~linha 100), `experiencias.ts` (~124, 127, 449), `painel.ts` (~33).

## 2. Estados
### 2.1 Convite ao produtor (`producer_invitations`)
`enviado` → `visto` → **`interessado`** | **`recusado`** | **`ajuste_solicitado`**; também `expirado` (48 h simuladas, avaliado na leitura) e `substituido` (outro produtor chamado ou oportunidade encerrada).
| De → Para | Quem | Efeito |
|---|---|---|
| (criação) → enviado | Sistema (regras) | Só se não houver convite ativo para a mesma oportunidade; ranking determinístico |
| enviado → visto | Produtor abre | Só registro |
| enviado/visto → interessado | Produtor | Grava disponibilidade e termos comerciais aceitos (não é contrato); dispara a geração da proposta (única chamada de IA do fluxo) |
| enviado/visto → recusado | Produtor | Sistema convida o próximo compatível (novo convite), nunca o mesmo produtor duas vezes na oportunidade |
| enviado/visto → ajuste_solicitado | Produtor | Pedido estruturado (cachê, mínimo ou janela) vai ao restaurante; **P0: só registro e decisão do restaurante; contraproposta automática é P1** |
| enviado/visto → expirado | Sistema | Igual a recusado para o próximo convite |

### 2.2 Proposta ao restaurante (`experience_proposals`, uma viva por oportunidade)
`aguardando_restaurante` → `aprovada_pelo_restaurante` → `aguardando_confirmacao_do_produtor` → `publicada`. Saídas: `recusada_pelo_restaurante`, `recusada_pelo_produtor`, `reaprovacao_do_produtor` (restaurante mudou termo que afeta o produtor), `bloqueada` (a revalidação na publicação falhou), `expirada`.
| De → Para | Quem | Regra |
|---|---|---|
| (criação) → aguardando_restaurante | Sistema | Só existe se há convite `interessado`; termos congelados com `versao_dos_termos` |
| aguardando_restaurante → aprovada | Restaurante | Sem mudança nos termos do produtor |
| aguardando_restaurante → reaprovacao_do_produtor | Restaurante | Mudou data/horário, mínimo, máximo, cachê, custo variável ou responsável pelos materiais: `versao_dos_termos + 1`; ajustes só de preço ao consumidor ou texto **não** exigem reaprovação |
| reaprovacao_do_produtor → aprovada | Produtor | Confirma a versão atual; recusa leva a `recusada_pelo_produtor` |
| aprovada → aguardando_confirmacao | Sistema | Produtor vê aviso: depende do mínimo de participantes e do prazo de confirmação |
| aguardando_confirmacao → publicada | Produtor (confirma) + Sistema | Transação de revalidação (seção 4); se falhar → `bloqueada` com o motivo |
| qualquer pendente → recusada / expirada | Restaurante, produtor ou sistema | Libera o produtor e a janela |
Depois de `publicada`, a vida da experiência segue as regras existentes (pendente/confirmada/cancelada, mínimo e prazo).

### 2.3 Notificação (`notifications`)
`criada` → `lida`. Sem reenvio. Tipos: `interesse_atendido`, `radar` (modalidades `tem_lugar`, `explore_onde_esta`, `almoco_sem_perder_tempo`, `experiencia_para_hoje`) e, para os outros perfis, `convite` e `proposta` (apenas contadores no menu).

## 3. Migration proposta (somente aditiva, `0006_orquestracao_engajamento`)
**Não executada.** Seguirá o protocolo já usado nas migrations 0004/0005: impressão digital do banco, ensaio com `ROLLBACK`, `npm run db:migrate`, comparação, script de reversão em `scripts/recuperacao/` (não executado). Nenhuma coluna ou tabela existente é removida ou tem tipo alterado.
```sql
-- 1) producers: produtor cadastrado na sessão (nulo = base sintética global)
ALTER TABLE producers ADD COLUMN workspace_id uuid NULL REFERENCES workspaces(id) ON DELETE CASCADE;
ALTER TABLE producers ADD COLUMN description text NULL;
ALTER TABLE producers ADD COLUMN capacity_min integer NULL;          -- nulo = sem mínimo próprio
ALTER TABLE producers ADD COLUMN duration_min integer NULL;          -- duração da atividade
ALTER TABLE producers ADD COLUMN variable_cost_cents integer NOT NULL DEFAULT 0;  -- por participante
ALTER TABLE producers ADD COLUMN infrastructure text[] NOT NULL DEFAULT '{}';
ALTER TABLE producers ADD COLUMN accepts_proposals boolean NOT NULL DEFAULT true;
ALTER TABLE producers ADD COLUMN updated_at timestamptz NULL;
CREATE UNIQUE INDEX producers_um_por_sessao ON producers (workspace_id) WHERE workspace_id IS NOT NULL;

-- 2) convites
CREATE TABLE producer_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  opportunity_key text NOT NULL,       -- restaurante|atividade|data|início (determinística)
  restaurant_id uuid NOT NULL REFERENCES restaurants(id),
  producer_id uuid NOT NULL REFERENCES producers(id),
  rank integer NOT NULL,               -- posição no matching
  terms jsonb NOT NULL,                -- data, início/fim, mín./máx., cachê, custo variável, materiais, infraestrutura, remuneração estimada
  match_explanation jsonb NOT NULL,    -- por que foi escolhido e quem foi descartado, com a regra
  status text NOT NULL,
  response jsonb NULL,                 -- aceite, recusa ou pedido de ajuste
  created_at timestamptz NOT NULL, viewed_at timestamptz NULL, responded_at timestamptz NULL, expires_at timestamptz NOT NULL,
  UNIQUE (workspace_id, opportunity_key, producer_id)                       -- nunca convida o mesmo produtor duas vezes
);
CREATE UNIQUE INDEX convite_ativo_por_oportunidade ON producer_invitations (workspace_id, opportunity_key)
  WHERE status IN ('enviado','visto','interessado','ajuste_solicitado');    -- um convite ativo por vez

-- 3) propostas
CREATE TABLE experience_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  invitation_id uuid NOT NULL REFERENCES producer_invitations(id),
  opportunity_key text NOT NULL,
  restaurant_id uuid NOT NULL REFERENCES restaurants(id),
  producer_id uuid NOT NULL REFERENCES producers(id),
  terms jsonb NOT NULL, terms_version integer NOT NULL DEFAULT 1,
  financial jsonb NOT NULL,            -- resultado de simular(), calculado pelo sistema
  ai_proposal_id uuid NULL REFERENCES ai_proposals(id),   -- texto; nulo = modelo determinístico
  status text NOT NULL,
  experience_id uuid NULL REFERENCES experiences(id),
  created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL,
  UNIQUE (workspace_id, invitation_id),
  UNIQUE (experience_id)
);
CREATE UNIQUE INDEX proposta_viva_por_oportunidade ON experience_proposals (workspace_id, opportunity_key)
  WHERE status NOT IN ('recusada_pelo_restaurante','recusada_pelo_produtor','expirada');

-- 4) notificações (consumidor, restaurante e produtor) e ajustes do Radar
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  audience text NOT NULL, kind text NOT NULL,
  dedup_key text NOT NULL, title text NOT NULL, body text NOT NULL, link text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL, read_at timestamptz NULL,
  UNIQUE (workspace_id, dedup_key)                                          -- sem duplicata
);
CREATE INDEX notifications_nao_lidas ON notifications (workspace_id, audience) WHERE read_at IS NULL;
CREATE TABLE radar_settings (
  workspace_id uuid PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  region text NULL, simulated_at timestamptz NULL, context text NULL,
  updated_at timestamptz NOT NULL
);
```
Sem tabela de eventos do Radar: a frequência é controlada pelo histórico em `notifications`. Sem coordenadas no banco: as coordenadas sintéticas das regiões ficam numa constante de código (`regioes.ts`), com distância entre bairros por tabela fixa. `experiences`, `experience_bookings`, `visit_plans` e `order_items` não mudam. O produto já usa 17 tabelas; ficaria com 20 e a coluna extra em `producers`.

## 4. Riscos de concorrência e duplicidade
| Risco | Mitigação |
|---|---|
| Convite duplicado (dois cliques, dois disparos da detecção) | `UNIQUE (workspace, oportunidade, produtor)` + índice parcial de convite ativo + `bloquearSessao` na detecção; `INSERT ... ON CONFLICT DO NOTHING` |
| Duas propostas vivas para a mesma oportunidade | Índice parcial `proposta_viva_por_oportunidade` |
| Aprovações em ordem trocada ou repetidas (duplo clique, duas abas) | Transição por `UPDATE ... WHERE status = <esperado> RETURNING`; zero linhas = já tratado, resposta idempotente |
| Termos velhos aprovados (restaurante editou depois que o produtor viu) | `terms_version` na confirmação: a ação carrega a versão vista; divergente = recusada com "termos mudaram" |
| Produtor com duas experiências na mesma janela | Revalidação com `produtoresOcupados` dentro da transação de publicação, sob `bloquearSessao` |
| Publicar sem as duas aprovações, ou duas vezes | Publicação só chama `publicarExperiencia` com chave `proposta:<id>` (já idempotente) a partir de `aguardando_confirmacao`; `UNIQUE (experience_id)` |
| Acima da capacidade ou mesa ocupada entre a aprovação e a publicação | `verificarPublicacao` + `alocarNasMesas` já fazem rollback com `SemEspaco`; a proposta vira `bloqueada` com motivo |
| Condições financeiras defasadas | `simular` reexecutado na publicação com os termos congelados; contribuição negativa bloqueia |
| Notificação duplicada | `UNIQUE (workspace, dedup_key)`; chaves `interesse:<id>:<experiência>` e `radar:<modalidade>:<alvo>:<dia>` |
| Radar excessivo | No máximo 3 notificações de Radar por dia simulado e 1 por alvo; desligado por padrão; não notifica quem já reservou o alvo |
| Chamadas repetidas de IA | Só na transição `interessado`; chave = hash da entrada; recarregar ou reabrir lê `ai_proposals`; mudanças que não alteram a entrada não chamam; limites, fallback e telemetria existentes |
| Sessões misturadas | `workspace_id` em tudo; produtor da sessão só aparece para a própria sessão; base sintética sem `workspace_id` é somente leitura |

## 5. Detecção automática de oportunidades (sem infraestrutura em segundo plano)
`identificarOportunidades(banco, sessao, agora)` é uma função determinística e idempotente que, para cada restaurante sintético: lê demanda × janelas ociosas (`carregarPainel`), escolhe oportunidades viáveis, aplica o matching e cria **no máximo um convite ativo por oportunidade**. Dispara em três eventos (todos já são ações do servidor com sessão) e também manualmente:
1. interesse registrado (consumidor); 2. perfil ou disponibilidade do produtor salvos; 3. proposta recusada ou convite recusado/expirado (chama o próximo); 4. botão **Rodar radar de oportunidades** no painel do restaurante e na caixa do produtor (simulação explícita, útil para a demonstração). Não há cron nem fila: a vida do produto acontece em ações do usuário, e isso é dito na tela.

## 6. Radar Comer Fora (simulado)
Região escolhida ou "Simular chegada" + relógio simulado (manhã, almoço, tarde, noite). Proximidade: tabela fixa de distância entre bairros. Considera disponibilidade real do banco sintético, horário, preferências (interesses e categorias já vistas), orçamento, capacidade e o limite de notificações. Quatro modalidades: *Tem lugar para você* (mesa livre perto, dentro do orçamento), *Explore onde você está* (experiências publicadas na região), *Almoço sem perder tempo* (reserva inteligente com pré-pedido, entre 11h e 14h simuladas) e *Uma experiência para hoje* (vagas para a data simulada). Resultado em notificações dentro do app, com link funcional. Interruptor ligado/desligado. A tela diz "simulação, sem localização real nem notificação push".

## 7. Dúvidas (uma rodada) e decisões
**Decididas em 06/12/2026: todas as recomendações abaixo foram aprovadas, a migration `0006` foi autorizada (sem merge nem deploy de produção sem nova aprovação) e o commit de documentação na `incremento-5` foi autorizado.**

1. **Quem responde pelos produtores da base sintética?** Recomendo: o produtor cadastrado na sessão tem prioridade quando compatível e disponível (explicado no matching); sem produtor da sessão ou sem compatibilidade, o convite vai ao melhor da base e o restaurante vê um botão rotulado **Simular resposta do produtor (base sintética)**, para a demonstração não depender de cadastro.
2. **Pedido de ajuste do produtor no P0:** só registrar e o restaurante decidir (aceitar atualiza os termos e volta ao produtor; recusar chama o próximo), sem contraproposta automática (P1). Recomendo.
3. **Validade do convite:** 48 h simuladas, avaliada ao abrir as telas. Recomendo.
4. **Janela do Radar:** limite de 3 notificações por dia simulado e 1 por alvo. Recomendo.
5. **Autorizo a migration `0006` conforme a seção 3**, com ensaio e reversão, e o início da implementação em ordem de prioridade (P0 primeiro)?

## 8. Plano de implementação (após aprovação)
Ordem P0: migration 0006 → perfil e cadastro do produtor + produtor no matching → detecção e convite → resposta do produtor → proposta (reaproveitando IA) → caixa do restaurante e aprovação → confirmação do produtor e publicação com revalidação → notificação "interesse virou realidade" → Radar → testes (unitários, integração com concorrência, jornada de 16 passos em sessão limpa) → preview e evidências. P1 só se sobrar tempo: contraproposta, agenda visual, ganhos estimados detalhados, contextos avançados do Radar.
