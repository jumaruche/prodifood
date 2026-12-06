# Infraestrutura — decisão de arquitetura
> **Estado final (06/12/2026, Incrementos 0 a 5):** a arquitetura efetivamente implementada e seus limites estão em [docs/23](23-entrega-final.md#2-arquitetura-efetivamente-implementada); procedimento de recuperação na seção 8 do mesmo documento. O texto abaixo é o registro da decisão original.

04/12/2026. A candidata escolheu Vercel para hospedagem responsiva e gerenciamento do banco. PostgreSQL via Neon no Vercel Marketplace é a recomendação técnica que substitui a sugestão anterior de Supabase; provedor ainda precisa ser provisionado.

## Stack proposta
Next.js App Router + TypeScript + Tailwind CSS; Route Handlers no servidor; PostgreSQL gerenciado via Neon; Drizzle ORM e migrations (proposta); Vercel para deploy; GitHub jumaruche/prodifood para versionamento; Claude Code para desenvolvimento. Provedor de LLM ainda não definido.

Atualização 04/12/2026 (Prompt 02): a stack acima está definida pela candidata, incluindo Neon e Drizzle. Provedor de LLM: Anthropic; modelo pendente (docs/14). Estado verificado das contas, do projeto Vercel e riscos de publicação em docs/13-incremento-0.md.

## Justificativa
Dados relacionais, integridade referencial e transações para reservas, pedidos e capacidade; integração de infraestrutura e deploy reduz esforço no prazo do case. Vercel não é o motor do banco: o fornecedor integrado é responsável pelo PostgreSQL. Não usar filesystem de funções ou localStorage como banco principal. Consultar limites e preços antes de provisionar.

## Segurança e implantação
DATABASE_URL e chave LLM exclusivamente no servidor, nunca NEXT_PUBLIC; .env.local ignorado; .env.example sem valores secretos. Usar migrations versionadas e seed sintético idempotente, separar ambientes quando possível, evitar reset destrutivo em produção. Reservas com atualização atômica/transação e isolamento por workspace demo. Sem dados pessoais reais. Link público testado em janela anônima, sem desproteger segredos ou banco.

## Fontes oficiais verificadas
https://vercel.com/docs/postgres
https://vercel.com/docs/marketplace-storage
https://vercel.com/marketplace/neon

## Status
Decisão de plataforma registrada; banco, projeto Vercel, deploy e código ainda não criados/verificados. Próxima etapa: modelagem relacional e implementação incremental.