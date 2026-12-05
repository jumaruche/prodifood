# Incremento 0 — fundação e primeiro deploy
04/12/2026. Plano para aprovação. Nenhum código de aplicação escrito, nenhum banco provisionado.

## Estado verificado do ambiente
- Local: Windows 11, Node 24.18.0, npm 11.16.0, Git 2.54.0. Docker instalado e parado; psql ausente.
- GitHub: conta pessoal ativa no CLI; repositório privado com permissão de administração.
- Vercel: conta pessoal autenticada em diretório de configuração separado (`%USERPROFILE%\.vercel-jumaruche`). A sessão padrão da máquina pertence a terceiro e não foi alterada; todo comando deste projeto usa `--global-config`.
- Projeto Vercel `prodifood`: plano Hobby, ligado ao GitHub com produção na `main`, preset "Other", Node 26.x, região de funções iad1, sem variáveis de ambiente.
- Banco: nenhum provisionamento identificado.

## Riscos encontrados
1. Todo push na `main` gera deploy de produção. Aprovar um push é aprovar um deploy.
2. Em 04/12, arquivos de `docs/` e `prompts/` respondiam HTTP 200 no domínio público de produção, apesar do repositório privado. Correção preparada em `.vercelignore`; só terá efeito após commit e push. Ainda não verificada. Depois, conferir também se as URLs de deploys antigos exigem autenticação.

## Entrega
Um link público que mostra a entrada demo (consumidor e parceiro), o aviso de proposta independente e a confirmação de leitura do banco.

## Passos
| # | Passo | Precisa de aprovação |
|---|---|---|
| 0.1 | Commit da documentação e do `.vercelignore`; push; verificar que os documentos deixam de responder | Sim (publica) |
| 0.2 | Passar a trabalhar em branch; merge na `main` apenas com aprovação. Push em branch gera deploy de preview | Sim |
| 0.3 | Gerar o projeto Next.js em pasta temporária e copiar para a raiz sem sobrescrever README e documentos; unir `.gitignore` | Alteração de arquivos |
| 0.4 | Fixar versões: next 16.5.0, react 19.3.1, typescript 6.0.3 (a 7.0.2 não foi verificada com o Next), tailwindcss 4.3.5, drizzle-orm 0.45.4, drizzle-kit 0.31.11, @neondatabase/serverless 1.2.2, zod 4.6.7, vitest 5.1.2; `engines.node` 24.x | Não |
| 0.5 | `vercel.json`: framework Next.js e região gru1 | Incluído no deploy |
| 0.6 | Provisionar Neon pelo Marketplace, na conta pessoal, somente plano gratuito, região São Paulo se disponível; parar se exigir pagamento | Sim (cria recurso) |
| 0.7 | Schema mínimo (`workspaces`), primeira migration, driver com Pool via WebSocket | Migration no banco: sim |
| 0.8 | Entrada demo, aviso permanente, noindex por metadado e cabeçalho, rota de saúde sem expor segredos | Não |
| 0.9 | `.env.example` sem valores; `.env.local` ignorado | Não |
| 0.10 | Verificação: typecheck, lint, build, um teste unitário, leitura do banco local | Não |
| 0.11 | Merge, deploy e teste em janela anônima | Sim |

## Critérios de aceite
- Link abre em janela anônima, sem login, e lê o banco.
- Aviso visível; resposta com noindex; nenhum segredo no cliente ou no repositório.
- `docs/` e `prompts/` não acessíveis pelo site.
- Resultados reais de cada verificação registrados aqui.

## Fora deste incremento
Catálogo, seed, reservas, regras de negócio, IA e Go.

## Cronograma proposto (estimativas, não medições)
| Quando | Trabalho |
|---|---|
| Sáb. 05/12 | Incremento 0 (3h), 1 (6h), início do 2 |
| Dom. 06/12 manhã | Fim do 2; ponto de controle ao meio-dia |
| Dom. 06/12 tarde | 3 (4h) e 4 (6,5h com conclusão e avaliação) |
| Dom. 06/12 20h | Congelamento de funcionalidades |
| Seg. 07/12 | Testes, correções, slide e ensaio (5h) |

O total, perto de 31h, deixa pouca margem. Horário limite de segunda: não informado.

## Registro de execução desta etapa (04/12/2026)
| Comando | Resultado |
|---|---|
| `gh auth status` | Duas contas; a ativa não era a proprietária |
| `gh auth switch --user jumaruche` | Sucesso. Reversível com o mesmo comando e a outra conta; afeta os demais repositórios desta máquina |
| `gh auth setup-git` | Sucesso |
| `gh repo view` | Falhou antes da troca; depois: privado, ADMIN |
| `git fetch` e `git pull --ff-only` | Um commit novo do remoto incorporado |
| `vercel login --global-config` | Autenticado na conta pessoal; usado no lugar de `vercel logout` para não encerrar sessão de terceiro |
| `vercel project inspect`, `vercel ls`, `vercel api` (GET) | Estado do projeto acima |
| Requisições HTTP ao domínio de produção | Raiz 404; documentos testados em `docs/` e `prompts/` 200 |

## Execução autorizada — Prompt 03 (04 e 05/12/2026)
O texto acima é o plano original e foi mantido. Esta seção registra o que foi feito. Situação: **incremento incompleto**.

### Incidente de exposição
| Momento | Fato |
|---|---|
| 04/12, 22:35 às 23:19 | 14 arquivos de `docs/` e `prompts/` públicos em prodifood.vercel.app, desde o primeiro deploy |
| Correção | `.vercelignore` em lista de permissão (commit 8b27676) e script de verificação (0ae046e), na `main` |
| Após o deploy | 27 de 27 caminhos testados responderam 404 |
| 05/12, 00:22 | `npm run verificar:exposicao`: 53 caminhos, todos 404 |
| 05/12, 00:22 | Três deploys antigos que contêm os documentos redirecionam acesso anônimo para o login da Vercel (302) |

Recomendada a exclusão dos deploys antigos `prodifood-40wu27qen`, `-mqr8vbptl` e `-32bdgswvy`; aguarda aprovação.

### Fundação construída na branch `incremento-0`
- Next.js 16.5.0, React 19.3.1, TypeScript 6.0.3, Tailwind 4.3.5, Drizzle ORM 0.45.4, Vitest 5.1.2, ESLint 9.39.5, Node 24.x; região gru1.
- ESLint 10 e TypeScript 7 apresentaram incompatibilidade; versões anteriores fixadas.
- Tabela `workspaces` e migration `drizzle/0000`, gerada e **não aplicada**.
- Entrada demo provisória, aviso de proposta independente, não indexação e rota `/api/saude`.

### Verificações
| Verificação | Resultado |
|---|---|
| 05/12: `npm run check` (typecheck, lint, testes, build) | Aprovado; 8 de 8 testes em 2 arquivos |
| 04/12: `npm audit` de produção | 0 vulnerabilidades; 4 moderadas em desenvolvimento (esbuild via drizzle-kit) |
| 04/12: navegador local | Sem rolagem horizontal no celular; `/api/saude` responde 503 `nao_configurado`; noindex presente; caminhos de documentos 404 |

### Critérios de aceite
| Critério | Situação |
|---|---|
| Link anônimo lendo o banco | Não atendido: sem banco e sem aplicação publicada |
| Aviso visível e noindex | Verificado apenas localmente |
| `docs/` e `prompts/` inacessíveis | Verificado em produção |
| Nenhum segredo no repositório | `.env.example` sem valores; arquivos de ambiente ignorados |

### Pendências
1. Aceitar os termos do Neon na conta pessoal da Vercel; depois provisionar o plano gratuito, conectar e aplicar a migration.
2. Aprovar o template das telas (prompts/04-template-telas.md) e decidir o destino das telas provisórias.
3. Merge na `main` (gera deploy de produção) e teste em janela anônima.

### Atualização de 05/12, 00:27 — banco e limpeza dos deploys antigos
| Ação | Resultado |
|---|---|
| Exclusão, aprovada pela candidata, dos deploys `prodifood-40wu27qen`, `-mqr8vbptl` e `-32bdgswvy`, anteriores à correção | Removidos; endereços respondem 404 |
| Aceite dos termos do Neon pela candidata e provisionamento (`prodifood-db`, plano gratuito, gru1) | Criado e conectado ao projeto |
| Variáveis do banco | Criadas pela integração, criptografadas; cópia local em `.env.local`, ignorada pelo Git |
| `npm run db:migrate` | Migration aplicada; tabela `workspaces` presente |
| Aplicação compilada e iniciada localmente | `/api/saude` 200 `conectado`; página informa banco conectado; cabeçalho noindex presente |
| Busca pela senha do banco no JavaScript do cliente, no HTML e nos arquivos versionados | Nenhuma ocorrência |

Pendências restantes: aprovação do template das telas; merge na `main` e teste do link em janela anônima. Limitação: produção, preview e desenvolvimento usam o mesmo banco.

### Publicação e validação em produção — 05/12, 11:20
Template aprovado sem coração, compartilhar, sino e Relatórios; merge na `main` autorizado (prompts/05-conclusao-incremento-0.md).

| Verificação em https://prodifood.vercel.app, sem login | Resultado |
|---|---|
| `/`, `/comer-fora`, `/parceiro` | 200 |
| `/api/saude` | 200 `{"banco":"conectado"}` |
| Cabeçalhos | noindex, DENY, nosniff, referrer-policy |
| Larguras 360, 390, 768 e 1280 px nas três rotas | Sem rolagem horizontal, sem imagem quebrada, sem erro no console |
| Navegação entrada, consumidor e volta | Funcionou |
| `npm run verificar:exposicao` | 58 caminhos, todos 404 |
| Senha e host do banco na página inicial e nos scripts carregados por ela | Nenhuma ocorrência |

Incremento 0 concluído segundo os critérios de aceite. Limitações: fotografias são recortes de baixa resolução da imagem de referência e precisam ser substituídas; teste em navegador automatizado, ainda não em aparelho físico.

Erro desta etapa: uma consulta a fontes externas de fotografias foi bloqueada pelo controle de permissões da ferramenta; nenhuma imagem externa foi incorporada.
