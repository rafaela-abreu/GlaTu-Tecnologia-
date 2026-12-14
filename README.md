# GlaTu Tecnologia — Rafaela Abreu

Site institucional estático, responsivo e sem etapa de build, criado em HTML, CSS e JavaScript para a GlaTu Tecnologia.

## Experiência celeste

A tela inicial convida a entrar em uma exploração interativa do céu calculada para a data, o horário local e a localização escolhida. A experiência pode usar a localização aproximada do visitante com consentimento; sem permissão, usa Brasília como referência. Em dispositivos compatíveis, a bússola e o giroscópio podem ser ativados pelo visitante para orientar a visualização; o mapa também aceita arraste e toque. O botão **Abrir site** leva ao conteúdo institucional, cuja navegação permite voltar à galáxia.

Os scripts, catálogos e licenças do d3-celestial e de suas dependências estão incluídos localmente em `assets/celestial/`. Créditos e condições estão nos arquivos `UPSTREAM-README.md` e `LICENSE-*` dessa pasta. A trilha tenta iniciar automaticamente, conforme pedido; como alguns navegadores bloqueiam reprodução automática, o controle **Toque para ouvir** permite ativá-la após uma interação.

## Conteúdo e acessibilidade

Os vídeos usam `object-fit: contain` para exibir o quadro completo, sem cortes. Todos têm controles de reprodução, começam pausados e não reiniciam em loop. O vídeo profissional abre a página; o vídeo criativo vem antes da grade de projetos. As sete capas aprovadas são incluídas localmente em `assets/project-covers/` para evitar dependência de links externos.

A nave espacial pode ser arrastada por mouse ou toque, ou movida pelas setas do teclado; ao segurá-la, acendem os propulsores e toca um efeito sonoro sintetizado. Ela inicia no canto superior direito com o lembrete **“ME PEGA PARA DECOLAR”** logo abaixo. Seus controles permitem silenciar o som e recuperar a posição. A interface respeita a preferência por movimento reduzido. Não há formulários de captura de dados.

## Publicação

O workflow `.github/workflows/pages.yml` publica automaticamente a raiz do repositório no GitHub Pages a cada push na branch `main`. Na primeira ativação do Pages, configure **GitHub Actions** como fonte em **Settings → Pages**. O site não requer build nem configuração adicional de dependências.
