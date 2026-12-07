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

## Refinamento visual, lote 1 (06/12/2026, branch `refinamento-visual`, ainda sem merge)
Integração de `banco-imagens-comer-fora-refinamento-lote-1.zip` conforme [docs/28](28-refinamento-visual.md). Só imagens e mapas de exibição; nenhuma migration, regra de negócio ou dado do banco foi alterado. Ponto de recuperação da versão anterior: tag `estavel-demanda-ampliada` (`5c64509`).

| Item | Resultado |
|---|---|
| Substituídas (mesmo nome e caminho) | Banners `amigos-jantar` e `sao-paulo` (1600×800); experiências `aula-culinaria`, `ceramica-cafe`, `harmonizacao`, `jazz` e `pintura` (1200×800) |
| Novas | `experiencias/croche-cafe`, `experiencias/degustacao-de-cafes`, `experiencias/mesa-de-jogos` (1200×800) |
| Preservadas | Todos os arquivos anteriores, inclusive `ceramica-pintura`, `mesa-compartilhada` e `vinhos-queijos`; nada foi removido |
| Manifesto | 57 para 60 imagens: largura e altura das 7 existentes atualizadas, 3 entradas novas com a mesma origem padrão (gerada por IA, ilustrativa); mapas de pratos e restaurantes intactos |
| Modelos do catálogo | Pintura e Brunch usam `pintura`; Café e Crochê, `croche-cafe`; Mesa de jogos, `mesa-de-jogos`; Do grão à xícara, `degustacao-de-cafes` |
| Mapa por atividade | Crochê e Bordado, `croche-cafe`; Cafés, `degustacao-de-cafes`; Jogos de tabuleiro e Atividades coletivas, `mesa-de-jogos`; Pintura, `pintura`; Gastronomia regional, `sao-paulo` |

**Experiências de sessões já existentes.** Cada sessão grava o identificador da imagem na criação (`experiences.photo`) e não pode ser alterado sem escrita no banco. A exibição passou a usar `imagemDaExperiencia(catalogo, gravada)`: a imagem do modelo do catálogo, em código, tem prioridade e a gravada serve de reserva. Resultado: sessões antigas mostram as imagens novas sem migração. Leitura apenas, sem mudança de regra.

**Verificações locais (build de produção, 06/12).**
| Verificação | Resultado |
|---|---|
| Typecheck, lint e testes unitários | Aprovado; 203 testes (imagens: 18, incluindo dimensões de cada arquivo, arquivos anteriores preservados, modelos com imagem e prioridade do modelo) |
| Integração em banco isolado (PGlite) | 80 de 80, sem usar o banco compartilhado |
| Telas em 360, 390, 768 e 1280 px (Início, Viagem, De viagem, Experiências) | Nenhuma imagem quebrada, nenhum espaço neutro, nenhuma rolagem horizontal |
| Resolução | O arquivo servido pelo otimizador é maior ou igual à área exibida em todas as imagens do lote (por exemplo, 128 px para 104 px e 384 px para 305 px). A propriedade `naturalWidth` do navegador aparece 1 px abaixo em miniaturas porque o `sizes` declarado a converte por densidade; não é falta de resolução |

**Observações.**
- Sem captura de tela de evidência neste lote; ficam para o conjunto final, depois dos demais lotes.
- Detalhes de experiência e Reservas: validados depois, no encerramento (seção abaixo).
- A validação local criou uma sessão anônima no banco compartilhado, pelo uso normal da interface. Nenhum dado de demanda, catálogo ou seed foi alterado.
- `cantina-intimista.webp`: sem defeito (ver seção abaixo).
- A limitação de resolução citada acima continua valendo para restaurantes, pratos, ocasiões e produtores, que ainda não foram substituídos.

O lote 1 foi o único: o refinamento visual foi encerrado com ele (decisão de 06/12/2026).

## Encerramento do refinamento visual (06 e 07/12/2026)
Decisão: encerrar com as imagens do lote 1, sem novos lotes. Merge `d2ec8fc` na `main` e deploy em https://prodifood.vercel.app.

**`cantina-intimista.webp` não tem defeito.** O arquivo é um WebP válido (199×181) e o otimizador de imagens responde 200 em todas as larguras. O que se observou foi uma imagem que nunca carrega porque está num item `<li class="hidden lg:block">` da Início (terceiro cartão de "Restaurantes em destaque"), oculto abaixo de 1024 px e com `loading=lazy`; no desktop ela carrega e aparece. Sem correção necessária e sem mudança de código.

**Detalhes das experiências (build local, 06/12).** As 8 experiências do catálogo, em 360, 768 e 1280 px: imagem principal carregada (arquivo servido de 640, 828 e 750 px para 345, 448 e 672 px exibidos), sem rolagem horizontal. O espaço neutro que aparece em 6 delas é o avatar do produtor sem foto (limitação já conhecida), não a imagem da experiência.

**Reservas.** Validadas em produção (aviso: não foram abertas localmente, pois reservar grava no banco compartilhado). Reserva de "Café & Crochê" (antes sem foto) e de "Oficina de Cerâmica": miniatura `croche-cafe` e `ceramica-cafe` (arquivo de 96 px para 80 exibidos), sem espaço neutro, em celular e desktop.

**Produção (07/12, depois do deploy).** Início, Explorar, "De viagem", Viagem, Experiências e Reservas em 390 e 1280 px: nenhuma imagem quebrada, nenhum espaço neutro, nenhuma rolagem horizontal. `croche-cafe.webp` responde 200 pelo otimizador. Capturas em [evidencias-entrega-final](evidencias-entrega-final).

### Limitações visuais restantes
Não há fotografias reais: todas as imagens são ilustrações geradas por IA (aviso no rodapé de todas as telas). Largura dos arquivos do acervo por categoria, depois do lote 1:
| Categoria | Arquivos | Largura | Efeito |
|---|---|---|---|
| Banners | 3 (2 renovados) | 1600 e 411 | Os dois principais ficaram nítidos; 1 banner antigo continua pequeno |
| Experiências | 15 (8 do lote com 1200) | 180 a 1200 | Os 7 anteriores continuam pequenos e sem uso nas telas principais |
| Restaurantes | 13 | 177 a 313 | Os mais afetados: cartões e capas ficam suavizados, principalmente em telas de alta densidade (visível em "Sabores tradicionais") |
| Pratos | 16 | 380 | Aceitáveis; 14 nomes de prato do cardápio continuam sem imagem (cardápios de cafeteria e vegetariano com espaço neutro) |
| Ocasiões | 4 | 106 a 122 | Muito pequenas; só aparecem como miniaturas |
| Produtores | 4 | 147 a 165 | 14 dos 17 produtores do catálogo sem foto: avatar neutro |
| Extras | 5 | 108 a 250 | Miniaturas |
- Experiências distintas compartilham imagem (Crochê e Bordado usam `croche-cafe`; Jogos e Atividades coletivas, `mesa-de-jogos`; "Sabores de São Paulo" usa o banner da cidade).
- Teste em aparelho físico de alta densidade não foi feito.
