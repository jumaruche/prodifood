# Prompt 07 — acervo de imagens ilustrativas
05/12/2026. Ferramenta: Claude Code (Claude Sonnet 5.5). As imagens foram geradas por IA fora desta interação; ferramenta não informada.

## Prompt
Resumo fiel: ler o `LEIA-ME.md` e o `manifesto-imagens.json` da pasta enviada, com 57 imagens geradas por IA, e usá-las nos banners, cards de restaurantes, cardápios, experiências, ocasiões, produtores e modo viagem; preservar regras, IDs, preços, reservas e dados; não associar imagens incorretas a pratos; usar espaço neutro sem correspondência; garantir carregamento otimizado, responsividade, proporções e tratamento de falhas; registrar a origem como conteúdo ilustrativo gerado por IA; não alterar o escopo do MVP; testar e apresentar antes do merge.

## Resultado
Detalhes em [docs/16](../docs/16-acervo-de-imagens.md). Experiências e produtores não receberam imagens porque ainda não existem no produto.

## Aprovação
"sobe as alterações", em resposta ao pedido de commit, envio e merge em produção.

## Erros durante a execução
- Uma alteração duplicou um campo já existente na consulta de reservas; a checagem de tipos acusou e foi desfeita.
- A primeira versão da capa do restaurante continuou ampliada; o enquadramento foi corrigido após inspeção das capturas.
