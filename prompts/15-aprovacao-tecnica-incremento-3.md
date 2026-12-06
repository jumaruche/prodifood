# Prompt 15: Incremento 3, aprovação técnica e avaliação real da IA (06/12/2026)

Aprovo a estrutura implementada no Incremento 3.

Autorizo: commit do código na branch incremento-3; push para o GitHub; deploy de preview; execução da avaliação real após a configuração da ANTHROPIC_API_KEY.
Ainda não autorizo o merge na main.

1. Configuração e orçamento: manter o máximo de US$ 5 em créditos, sem recarga automática. Confirmar a chave apenas por presença e pelo resultado da autenticação, sem imprimir o valor. Verificar os limites de gasto antes das chamadas. Preservar parte dos créditos para os avaliadores.

2. Avaliação comparativa: após a chave, executar npm run ia:avaliar, com os mesmos casos e a baseline já medida; não alterar casos depois de observar resultados. Apresentar: casos executados; acurácia por campo; % de solicitações totalmente corretas; validade estrutural; acurácia semântica; invenções antes e depois dos guardrails; violações de regras; latência média, mediana e p95; tokens de entrada e saída; custo total e médio por chamada; falhas e fallbacks; modelo e versão do prompt. Separar intenção de propostas. Não apresentar resultados sintéticos ou simulados como chamadas reais.

3. Evolução dos prompts: se houver problemas, identificar a causa, registrar a versão original, propor alteração fundamentada, reexecutar os testes relevantes e comparar antes e depois. Preservar as evidências (serão usadas na apresentação). Não confundir resultado após ajuste na amostra conhecida com desempenho comprovado em dados inéditos.

4. Verificações adicionais: orçamento exato; datas relativas; ambiguidades; interesses fora do vocabulário; instruções maliciosas; informações inexistentes; propostas que inventem valores ou produtores; limites de consumo; falhas de API; persistência da proposta; ausência de chamadas ao recarregar; segurança da chave. Verificar se os trechos de evidência correspondem ao significado dos campos, e não só à presença literal de palavras.

5. Validação do preview com chamadas reais. Consumidor: frase → interpretação → revisão dos critérios → busca determinística → registro de interesse, quando aplicável. Restaurante: oportunidade → produtores validados → proposta com IA → revisão → simulador → publicação. Confirmar que a experiência publicada registra a origem do texto, o modelo e a versão do prompt.

6. Prazo: a reserva inteligente continua obrigatória. Sem rodadas excessivas de otimização ou comparação de modelos. Se o Haiku cumprir os critérios essenciais de qualidade e segurança, mantê-lo. Se não, apresentar rapidamente problemas, resultados e alternativas.

7. Apresentação: registrar os resultados em formato utilizável em slides (problema resolvido pela IA; comparação com a baseline; evolução dos prompts; escolha do modelo; custo; latência; guardrails; limitações; evidências visuais das chamadas reais). Ao concluir, apresentar resultados, preview, commits e recomendação de publicação. Não avançar para o Incremento 4 sem apresentar esses resultados, mas manter sua implementação preparada para início imediato após aprovação.
