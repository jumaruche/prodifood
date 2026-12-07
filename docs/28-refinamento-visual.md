# Refinamento visual: briefing de imagens e diagnóstico da base
06/12/2026. Branch `refinamento-visual`. Autorização: registro do diagnóstico aprovado pela autora. Ponto de recuperação: tag `estavel-incremento-5` (`9e99d6d`).

Escopo: somente imagens. Sem migration, sem alteração de regra de negócio. As imagens serão providenciadas pela autora, com os **nomes, formatos e caminhos deste documento**. A substituição ocorre nesta branch, com validação antes do merge.

## 1. Especificação comum
WebP, qualidade 85 ou mais, sRGB, 2× para telas de alta densidade. Sem texto, logotipo, marca d'água, marca de terceiros nem pessoa real identificável. Estilo e iluminação coerentes entre as imagens. Todas continuam **ilustrativas e geradas por IA**, como o rodapé do site declara.

Prioridades: **P1** aparece na Início, nas experiências do catálogo ou nas jornadas de demonstração. **P2** tela secundária. **P3** opcional ou sem uso hoje.

Como a imagem é recortada (`object-cover`): o assunto deve ficar no centro. Nenhum rosto ou elemento essencial nas bordas.

## 2. Diagnóstico das imagens atuais
- As 57 imagens do acervo são pequenas para o tamanho em que aparecem: banners com 400 a 457 px, cartões de restaurante com 177 a 313 px, experiências com 177 a 317 px, ocasiões com 106 a 122 px, produtores com 147 a 165 px. Pratos (380 px) ficam aceitáveis.
- **14 dos 30 pratos distintos** do cardápio não têm foto (aparece o ícone de talheres).
- **3 das 8 experiências do catálogo** não têm foto (Café & Crochê, Mesa de jogos, Do grão à xícara). Atividades sem imagem para experiências publicadas: Crochê, Bordado, Jogos de tabuleiro, Atividades coletivas, Tradições locais, Doces, Chocolates, MPB, Acústico e Cafés.
- **14 dos 17 produtores** da base não têm foto.
- Jequitibá, Embaúba, Cedro e Buriti usam a foto antiga (1004×360, 612×500 e 404×248 px): a resolução é suficiente, mas o estilo destoa do acervo.
- "Pintura" usa a imagem de cerâmica; "Sabores tradicionais" (Viagem) usa `feijoada` (108×114), muito ampliada.
- `banners/gastronomia.webp`, `ocasioes/a-dois.webp`, `ocasioes/aprender.webp`, `produtores/cervejeiro.webp` e quatro imagens de experiências não têm uso no código atual.

## 3. Tabelas de imagens

### 3.1 Banners (`public/fotos/acervo/banners/`)
Formato único: **2:1, 1600×800**, assunto no terço central (a altura é cortada em 8:3 e 12:5). Terço inferior limpo: em "Explorar" há degradê e texto sobre a imagem.

| Arquivo | Descrição | Tela | Prior. |
|---|---|---|---|
| `amigos-jantar.webp` (hoje 457×151) | Grupo diverso de amigos à mesa de um restaurante acolhedor, luz quente, pratos e taças, clima de celebração. | Início, destaque principal | **P1** |
| `sao-paulo.webp` (hoje 400×151) | Paisagem urbana de São Paulo ao entardecer, prédios e luz dourada. Sem monumentos nem marcas reais identificáveis. | Início ("Está viajando?"), Explorar (ocasião "de viagem"), abertura de Viagem | **P1** |
| `gastronomia.webp` (hoje 411×151) | Risoto e mesa posta, estilo editorial. | Sem uso | P3, não gerar |

### 3.2 Experiências (`public/fotos/acervo/experiencias/`)
Formato único: **3:2, 1200×800**, assunto no centro (a página de detalhe corta em 2:1).

| Arquivo | Descrição | Onde aparece | Prior. |
|---|---|---|---|
| `jazz.webp` (hoje 310×122) | Trio de jazz ao vivo em salão de restaurante, mesas com velas, luz baixa e quente. | Jazz à luz de velas; atividade Jazz | **P1** |
| `aula-culinaria.webp` (hoje 303×122) | Mesa de aula de massa fresca: mãos abrindo massa, farinha, utensílios e avental. | Mão na massa; atividade Massas | **P1** |
| `pintura.webp` (hoje 177×167) | Mesa com telas e tintas e um brunch ao lado (pães, frutas, café). | Brunch & Pintura; atividade Pintura (hoje usa a imagem de cerâmica) | **P1** |
| `harmonizacao.webp` (hoje 307×122) | Tábua de queijos e taças de vinho em mesa de degustação. | Entre taças e sabores; tema "Experiências culturais" em Viagem | **P1** |
| `ceramica-cafe.webp` (hoje 204×118) | Oficina de cerâmica numa mesa de restaurante, peças de barro e uma xícara de café. | Atividade Cerâmica (a jornada principal publica esta imagem) | **P1** |
| `croche-cafe.webp` (novo) | Linhas, agulhas de crochê e um café sobre a mesa, tarde calma. | Café & Crochê; atividades Crochê e Bordado | **P1** |
| `mesa-de-jogos.webp` (novo) | Grupo jogando tabuleiro numa mesa de restaurante, porção para compartilhar. | Mesa de jogos; Jogos de tabuleiro e Atividades coletivas | **P1** |
| `degustacao-de-cafes.webp` (novo) | Sequência de xícaras de café, grãos e uma balança, estilo torrefação. | Do grão à xícara; atividade Cafés | **P1** |
| `sabores-de-sao-paulo.webp` (novo) | Mesa com pratos regionais paulistanos e um grupo à volta, sem texto. | Sabores de São Paulo; Gastronomia regional e Tradições locais | **P1** |
| `vinhos-queijos.webp` (hoje 193×167) | Queijos variados e vinho em tábua rústica. | Atividade Queijos | P2 |
| `pizza-artesanal.webp` (hoje 121×114, em `extras/`) | Pizza artesanal saindo do forno, vista em ângulo. | Atividade Pizzas | P2 |
| `musica-acustica.webp` (novo) | Voz e violão num canto de restaurante. | Atividades MPB e Acústico | P2 |
| `doces-chocolates.webp` (novo) | Bancada de confeitaria com bombons e doces. | Atividades Doces e Chocolates | P2 |
| `cerveja-artesanal`, `cozinha-em-grupo`, `jazz-ao-vivo`, `torno-ceramica` | Sem uso hoje. | | P3, não substituir |

### 3.3 Restaurantes (`public/fotos/acervo/restaurantes/`)
Formato único: **4:3, 1200×900**. A capa do detalhe usa 4:3; a Início recorta em quadrado; as miniaturas em 7:6. Nomear por slug (`<slug>.webp`) para ter uma imagem por casa; o manifesto passa a apontar para esses arquivos. Salão, terraço ou fachada, sem pessoas em primeiro plano e sem placa legível.

| Arquivo | Restaurante · bairro · cozinha · preço por pessoa | Descrição | Prior. |
|---|---|---|---|
| `pitanga.webp` | Casa Demo Pitanga · Vila Madalena · Brasileira · R$ 78 | Casa brasileira charmosa, mesa de madeira, pratos brasileiros. | **P1** |
| `cambuci.webp` | Bistrô Demo Cambuci · Vila Madalena · Vegetariana · R$ 48 | Bistrô com muitas plantas, luz natural, bowls e saladas. | **P1** |
| `ipe.webp` | Café Demo Ipê · Pinheiros · Cafeteria · R$ 40 | Café com terraço luminoso, balcão com bolos. | **P1** |
| `jatoba.webp` | Cantina Demo Jatobá · Pinheiros · Italiana · R$ 75 | Cantina rústica, toalhas xadrez, luz quente. | **P1** |
| `aroeira.webp` | Restaurante Demo Aroeira · Pinheiros · Brasileira contemporânea · R$ 55 | Salão com jardim interno. | **P1** |
| `buriti.webp` | Doceria Demo Buriti · Pinheiros · Sobremesas e café · R$ 38 | Doceria com vitrine de sobremesas, ambiente claro. | **P1** |
| `sapucaia.webp` | Mesa Demo Sapucaia · Moema · Contemporânea · R$ 180 | Salão sofisticado, luz suave, mesa posta. | **P1** |
| `manaca.webp` | Trattoria Demo Manacá · Vila Mariana · Italiana · R$ 68 | Trattoria intimista, massas à vista. | **P1** |
| `araca.webp` | Cozinha Demo Araçá · Vila Mariana · Brasileira · R$ 45 | Cozinha aberta, balcão e panelas. | **P1** |
| `cedro.webp` | Padaria Demo Cedro · Santana · Cafeteria · R$ 35 | Padaria de bairro, balcão de pães. | **P1** |
| `guabiroba.webp` | Balcão Demo Guabiroba · Itaim Bibi · Brasileira · R$ 62 | Balcão e salão aconchegante. | P2 |
| `jucara.webp` | Cantina Demo Juçara · Santana · Italiana · R$ 58 | Cantina com tijolos aparentes. | P2 |
| `caju.webp` | Verde Demo Caju · Moema · Vegetariana · R$ 52 | Terraço arborizado, pratos verdes. | P2 |
| `jequitiba.webp` | Izakaya Demo Jequitibá · Vila Madalena · Japonesa · R$ 120 | Izakaya com balcão de madeira, luminárias de papel, petiscos. | P2 |
| `embauba.webp` | Sushi Demo Embaúba · Itaim Bibi · Japonesa · R$ 150 | Balcão de sushi, peixes e arroz. | P2 |

Os P1 hospedam uma experiência do catálogo ou aparecem nas jornadas de demonstração.

### 3.4 Pratos sem imagem (`public/fotos/acervo/pratos/`)
Formato único: **3:2, 900×600**, prato centralizado, fundo neutro. O banco **não tem descrição de prato**: a tabela `menu_items` guarda nome, preço, tempo de preparo, disponibilidade e foto. A descrição visual abaixo foi derivada do nome e da cozinha e deve ser revisada antes de gerar. O mapa exige o **nome exato do banco** (acentos incluídos).

| Arquivo | Prato no banco (preço) | Cozinha · restaurantes | Descrição visual | Prior. |
|---|---|---|---|---|
| `bowl-de-graos.webp` | Bowl de grãos (R$ 38) | Vegetariana · Caju, Cambuci | Bowl com quinoa, grão-de-bico, legumes assados e folhas. | **P1** |
| `curry-de-grao-de-bico.webp` | Curry de grão-de-bico (R$ 44) | Vegetariana · Caju, Cambuci | Prato fundo de curry cremoso com arroz e coentro. | P2 |
| `hamburguer-de-cogumelo.webp` | Hambúrguer de cogumelo (R$ 42) | Vegetariana · Caju, Cambuci | Hambúrguer de cogumelo no pão, folhas e tomate, sem carne. | P2 |
| `sopa-do-dia.webp` | Sopa do dia (R$ 28) | Vegetariana · Caju, Cambuci | Tigela de sopa de legumes com um fio de azeite e pão. | P2 |
| `torta-de-banana.webp` | Torta de banana (R$ 18) | Vegetariana · Caju, Cambuci | Fatia de torta de banana com canela. | P2 |
| `wrap-verde.webp` | Wrap verde (R$ 32) | Vegetariana · Caju, Cambuci | Wrap cortado ao meio, recheio verde visível. | P2 |
| `cafe-da-manha-completo.webp` | Café da manhã completo (R$ 39) | Cafeteria · Ipê, Cedro, Buriti | Mesa com pães, ovos, frutas, suco e café. | **P1** |
| `pao-na-chapa-com-ovos.webp` | Pão na chapa com ovos (R$ 22) | Cafeteria · Ipê, Cedro, Buriti | Pão na chapa com ovos mexidos. | P2 |
| `croissant-recheado.webp` | Croissant recheado (R$ 24) | Cafeteria · Ipê, Cedro, Buriti | Croissant aberto com recheio. | P2 |
| `panqueca-com-frutas.webp` | Panqueca com frutas (R$ 29) | Cafeteria · Ipê, Cedro, Buriti | Pilha de panquecas com frutas vermelhas. | P2 |
| `cafe-filtrado.webp` | Café filtrado (R$ 10) | Cafeteria · Ipê, Cedro, Buriti | Xícara de café coado, fumaça leve. | **P1** |
| `iogurte-com-granola.webp` | Iogurte com granola (R$ 19) | Cafeteria · Ipê, Cedro, Buriti | Copo de iogurte com granola e frutas. | P2 |
| `tempura-misto.webp` | Tempurá misto (R$ 44) | Japonesa · Embaúba, Jequitibá | Tempurá de camarão e legumes, crocante, com molho. | P2 |
| `sorvete-de-gergelim.webp` | Sorvete de gergelim (R$ 18) | Japonesa · Embaúba, Jequitibá | Bola de sorvete de gergelim preto. | P2 |

O nome do arquivo `tempura-misto` não leva acento; o manifesto liga o arquivo ao nome exato "Tempurá misto". P1 são os cafés, que aparecem nas jornadas do Café Demo Ipê.

### 3.5 Ocasiões (`public/fotos/acervo/ocasioes/`)
Formato único: **1:1, 512×512**. A tela mostra um círculo de 64 px: assunto grande e simples.

| Arquivo | Descrição | Tela | Prior. |
|---|---|---|---|
| `comemorar.webp` (hoje 121×125) | Bolo com velas, close. | Início, ocasião "Comemorar" | **P1** |
| `viajando.webp` (hoje 106×125) | Mala e mapa, ou bonde, em plano fechado. | Início, ocasião "De viagem" | **P1** |
| `almoco-rapido.webp` (novo) | Prato executivo visto de cima. Hoje reaproveita "Prato do dia". | Início, ocasião "Almoço rápido" | P2 |
| `em-grupo.webp` (novo) | Mesa grande com várias pessoas de costas ou em silhueta. Hoje reaproveita "Encontro entre amigos". | Início, ocasião "Em grupo" | P2 |
| `a-dois`, `aprender` | Sem uso no código atual. | | P3, não gerar |

### 3.6 Produtores (`public/fotos/acervo/produtores/`)
Formato único: **1:1, 512×512**, retrato ilustrativo e claramente ficcional. Aparece em 56 px (detalhe da experiência) e 64 px (lista de produtores do restaurante). Hoje só 3 dos 17 produtores têm foto. Proposta de 10 arquétipos reaproveitados.

| Arquivo | Arquétipo · produtores atendidos | Prior. |
|---|---|---|
| `chef.webp` (hoje 158×101) | Chef de massas · Chef Farina | **P1** |
| `ceramista.webp` (hoje 165×101) | Ceramista · Ateliê Barro, Ceramista Terra, Coletivo Argila, Estúdio Forma, Torno Livre | **P1** |
| `musico.webp` (hoje 147×101) | Músico de jazz ou MPB · Trio Sopro, Quarteto Brisa, Duo Varanda | **P1** |
| `pintora.webp` (novo) | Pintora, com paleta · Ateliê Aquarela | **P1** |
| `bordadeira.webp` (novo) | Artesã de crochê e bordado · Ateliê Ponto | **P1** |
| `sommelier.webp` (novo) | Sommelier e queijeiro · Coletivo Adega, Queijaria Serra | **P1** |
| `mediador-de-jogos.webp` (novo) | Mediador de jogos · Clube Tabuleiro | **P1** |
| `torrefador.webp` (novo) | Torrefador de café · Torra Aurora | **P1** |
| `contadora-de-historias.webp` (novo) | Cozinheira regional · Coletivo Memória | **P1** |
| `confeiteira.webp` (novo) | Confeiteira · Confeitaria Nuvem | P2 |
| `cervejeiro.webp` | Sem produtor no banco | P3, não substituir |

Os P1 são os produtores das 8 experiências do catálogo.

## 4. Reaproveitamento seguro entre telas
- **Restaurante:** a mesma imagem 4:3 serve à Início (quadrado), Explorar, Viagem, capa do detalhe e reservas.
- **Experiência:** a mesma 3:2 serve ao cartão, à miniatura, ao detalhe (2:1) e às reservas. Em Viagem, "Experiências culturais" reaproveita `harmonizacao`.
- **Banner de São Paulo:** serve à Início, a Explorar (viagem) e à abertura de Viagem. "Sabores de São Paulo" ganha imagem própria.
- **Temas de Viagem:** "Cantinas" e "Cafés" podem reaproveitar `jatoba` e `ipe` (restaurantes); "Sabores tradicionais" pode reaproveitar `pitanga` ou `araca`. Sem arquivo novo.
- **Produtores:** um retrato por arquétipo.
- **Não reaproveitar:** nenhum dos 14 pratos pode usar a imagem de outro prato, e imagens de restaurante não servem de foto de prato (o manifesto proíbe associar o que não corresponde).

**Total para gerar:** cerca de 58 imagens, das quais cerca de 34 são P1: 2 banners, 12 de experiências, 15 de restaurantes, 14 de pratos, 4 de ocasiões e 10 de produtores (menos as P3 não geradas).

## 5. Pontos que tocam código (sem regra de negócio nem migration)
- Manifesto de imagens e `src/domain/imagens.ts`: nomes novos de restaurantes e pratos.
- `IMAGEM_DA_ATIVIDADE` em `src/domain/experiencias.ts`: hoje não cobre Crochê, Bordado, Jogos, Atividades coletivas, Tradições locais, Cafés, MPB, Acústico, Doces e Chocolates. É um mapa de exibição.
- Produtores: para os 14 sem foto no banco, o vínculo seria por slug no código de imagens, porque o banco não muda.
- `Foto.tsx`: não precisa mudar se os arquivos novos forem maiores.
- Testes do acervo e documentação (`docs/16-acervo-de-imagens.md`, índice de evidências) atualizados.

## 6. Diagnóstico da população do banco (06/12/2026, consultas somente leitura)
| Item | Valor |
|---|---|
| Restaurantes | 15, todos sintéticos (Pinheiros 4, Vila Madalena 3, Vila Mariana 2, Moema 2, Itaim Bibi 2, Santana 2) |
| Itens de cardápio | 90 linhas, 30 pratos distintos (16 com foto, 14 sem) |
| Produtores da base | 17 (globais, somente leitura); 6 criados em sessões de teste |
| Sinais de demanda da base | 58, só em Pinheiros (22) e Vila Madalena (36), 11 combinações região+atividade |
| Interesses em sessões | 19 (todos de sessões de teste: Cerâmica em Pinheiros, Vila Madalena e Moema) |
| Experiências em sessões | 281 (cada sessão grava as ocorrências do catálogo no primeiro acesso); 8 modelos no catálogo, definidos em código |
| Convites e propostas em sessões | 27 e 6 |
| Sessões anônimas | 90 ativas (92 após esta verificação) |

**Sessão anônima nova (produção, duas sessões, resultados idênticos):** o painel do restaurante abre na Casa Demo Pitanga com os 15 restaurantes na lista; as 8 experiências do catálogo aparecem (5 com foto, 3 com o ícone neutro); 0 interesses; produtor sem perfil.

**Cenários disponíveis hoje, pela demanda da base:** Cerâmica em Vila Madalena (12 sinais, 21 pessoas, mediana R$ 120), Jazz em Vila Madalena (9), Massas em Vila Madalena (6), Queijos em Pinheiros (8), MPB e Jogos em Pinheiros, Cafés em Vila Madalena, Pizzas e Bordado em Pinheiros.

**Lacunas:**
- Moema, Itaim Bibi, Santana e Vila Mariana não têm nenhum sinal: um interesse nesses bairros não gera convite.
- Só 10 das 18 atividades dos produtores têm demanda.
- O Radar só fica rico em Pinheiros e Vila Madalena.
- 14 dos 17 produtores não têm foto.

## 7. Plano da substituição
1. A autora gera as imagens com os nomes e formatos acima. Os P1 bastam para a entrega.
2. Nesta branch: substituir os arquivos, atualizar manifesto, mapas e testes do acervo. Sem migration nem mudança de regra.
3. Antes do merge: `npm run check`, testes de integração em sequência, validação das telas em 360, 390, 768 e 1280 px (sem imagem quebrada, largura natural maior ou igual à exibida), atualização de `docs/16` e do índice de evidências.
4. O merge só ocorre com aprovação. A tag `estavel-incremento-5` é o ponto de recuperação.

## 8. Andamento
- **Lote 1 (06/12/2026): integrado.** 10 imagens (2 banners e 5 experiências substituídos, 3 experiências novas). Detalhes em [docs/16](16-acervo-de-imagens.md#refinamento-visual-lote-1-06122026-branch-refinamento-visual-ainda-sem-merge).
- **Encerrado em 06/12/2026 com o lote 1, sem novos lotes.** Merge `d2ec8fc` na `main` e deploy em produção; validação e limitações restantes em [docs/16](16-acervo-de-imagens.md#encerramento-do-refinamento-visual-06-e-07122026). As tabelas das seções 3 e 6 acima ficam como diagnóstico e registro do que não foi substituído (restaurantes, pratos, ocasiões, produtores e as fotos de 14 produtores).
- Recuperação: tag `estavel-demanda-ampliada` (`5c64509`).
