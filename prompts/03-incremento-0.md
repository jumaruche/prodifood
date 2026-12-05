# Prompt 03 — autorização para construção do Incremento 0
Data: 04/12/2026. Ferramenta: Claude Code, modelo Claude Sonnet 5.5.

## Objetivo
Corrigir a exposição da documentação e construir a fundação, sem avançar para o Incremento 1.

## Prompt (trecho enviado como autorização)
Aprovo as decisões A a F, com as seguintes orientações complementares.
1. Segurança — prioridade imediata: corrigir a exposição pública; configurar o .vercelignore; verificar documentos, prompts, briefing e configuração após o novo deploy; verificar deployments anteriores; avaliar restrição ou exclusão e apresentar as ações; implementar prevenção; registrar as verificações realizadas.
2. Governança: trabalhar em branches; commits pequenos e rastreáveis; atualizar documentação; não reescrever o histórico de decisões; verificar a branch remota antes de alterar.
3. Infraestrutura: Neon no plano gratuito autorizado; contas pessoais; nada pago sem autorização; proteger variáveis de ambiente; versionar migrations e dados sintéticos.
4. Regras de produto: registro simulado de chegada e conclusão pelo restaurante; avaliação após a conclusão; 40% de vagas livres como parâmetro configurável de ociosidade, documentado como hipótese; cancelamento de eventos sem mínimo no prazo; manter Descobrir, Planejar e Crescer; manter o nome iFood Comer Fora.
5. IA: modelo escolhido depois, por testes; sem chamadas pagas.
6. Execução: Incremento 0 autorizado, com alterações, commits, banco gratuito e primeiro deploy funcional. Apresentar arquivos, decisões, comandos, testes, commits, link, riscos, pendências e critérios atendidos. Não avançar automaticamente. Não declarar concluído o que não foi verificado.

Texto condensado a partir da mensagem recebida.

## Resultado
Ver docs/13-incremento-0.md.

## Aprendizado para a apresentação
| Momento | Fato |
|---|---|
| Identificação | Repositório privado não garantia deploy privado |
| Diagnóstico | Deploy automático publicava os arquivos do repositório; 14 caminhos respondiam 200 no domínio de produção |
| Mitigação | Lista de permissão no `.vercelignore` |
| Prevenção | Teste automatizado da lista e script de verificação do ambiente publicado |
| Validação | Após o deploy, 27 de 27 caminhos testados responderam 404 em produção |
