# Acervo de imagens ilustrativas
05/12/2026. Branch `imagens-acervo`. Autorização: prompts/07-acervo-de-imagens.md. Merge em `main` aprovado em 05/12.

## Origem
57 imagens entregues pela autora do projeto com `LEIA-ME.md` e manifesto, declaradas como **geradas por IA e ilustrativas**. Não são fotos de estabelecimentos, pratos ou produtores reais, nem vêm de bancos de imagens. A ferramenta de geração não foi informada. Arquivos em `public/fotos/acervo/`; manifesto em `src/dados/manifesto-imagens.json`, fora da pasta pública. O rodapé do site informa o caráter ilustrativo.

As fotos anteriores em `public/fotos/` são recortes da imagem de referência enviada antes e continuam em uso onde não há correspondência.

## Associação
A imagem é escolhida na exibição (`src/domain/imagens.ts`). O banco não foi alterado e o seed não foi executado: preview e produção compartilham o banco, e gravar caminhos novos antes do merge quebraria imagens no site publicado.

| Uso | Regra | Imagens |
|---|---|---|
| Pratos | Nome exato; sem correspondência, espaço neutro | 16 dos 30 nomes distintos |
| Restaurantes | Mapa sugerido; sem correspondência, foto anterior | 11 restaurantes; Jequitibá, Embaúba, Cedro e Buriti mantêm a anterior |
| Banners da Início | Cada um leva a um filtro existente | 3 |
| Ocasiões | Comemorar e De viagem pelo acervo de ocasiões; Almoço rápido usa "Prato do dia"; Em grupo usa "Encontro entre amigos" | 4 |
| Modo viagem | Não há modo próprio; imagem de São Paulo no banner e no filtro "De viagem" | reaproveita o banner |

33 imagens em uso. Sem uso: 11 de experiências, 4 de produtores, 5 extras, "A dois", "Aprender", terraço panorâmico e bar noturno. Experiências e produtores ainda não têm tela nem registros (Incremento 2). As extras não correspondem a nenhum prato do cardápio.

## Mudanças visuais
- Início: o destaque único virou três banners deslizáveis; ícones de ocasião viraram fotos; restaurantes em destaque passaram a grade de duas colunas com texto abaixo.
- Restaurante: capa emoldurada, perto do tamanho original, sobre fundo desfocado.
- Cardápio: miniaturas 3:2 em todos os pratos.

## Carregamento e falhas
`next/image` com tamanhos por contexto, qualidade 90, carregamento antecipado só na imagem principal e adiado nas demais. `src/components/Foto.tsx` mostra espaço neutro quando não há imagem ou ela falha.

## Verificações (05/12, build local com o banco real)
| Verificação | Resultado |
|---|---|
| `npm run check` | Aprovado; 27 testes, 4 deles do acervo |
| `npm run test:integracao` | 7 de 7 |
| Fluxo no navegador: filtrar, reservar, recarregar, ver no restaurante, cancelar, isolamento, horário adulterado | Aprovado |
| Seis telas em 360, 390, 768 e 1280 px, com rolagem | Nenhuma imagem quebrada, rolagem horizontal ou erro no console |
| Dois arquivos de prato bloqueados de propósito | Espaço neutro nos dois, sem imagem quebrada |

## Limitações
- As imagens são pequenas: restaurantes com 177 a 313 px de largura e banners com 400 a 457 px. Em celulares de alta densidade, banners, cards e capas perdem nitidez. Pratos (380 px) e miniaturas ficam bons.
- 14 nomes de prato sem imagem; os cardápios de cafeteria e vegetariano ficam inteiros com espaço neutro.
- Teste em aparelho físico pendente.

## Produção (05/12, após o merge `309086f`)
Conferência leve em https://prodifood.vercel.app, em 390 px, sem varredura, para não acionar a proteção da Vercel: Início, restaurante Aroeira e filtro "De viagem" com 13, 8 e 7 imagens, nenhuma quebrada, sem rolagem horizontal, aviso de conteúdo gerado por IA no rodapé e nenhuma resposta de erro nas páginas. O caminho do manifesto responde 404. O fluxo de reserva e a verificação completa de exposição não foram repetidos em produção após este merge.

## Revisão da Início do consumidor (branch `home-referencia`, aprovada em 05/12)
Pedido com captura de referência: "quero que a home inicial se pareça mais com isso". Cabeçalho branco com marca e busca claras, um destaque grande com faixa vermelha, dois cards quadrados, bloco "Está viajando?" e ocasiões abaixo. Substitui o carrossel de três banners.

Diferenças deliberadas em relação à referência: o nome mantém "iFood"; os dois cards mostram restaurantes, porque experiências ainda não existem; a busca usa lupa, sem o símbolo associado a IA, ainda não integrada; sem botões de compartilhar ou rolar. As fotografias da referência não estão no acervo; foram usadas "Amigos em um jantar" e "Vista urbana de São Paulo", ambas pequenas para esse tamanho.
