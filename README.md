# GlaTu Tecnologia — Rafaela Abreu

Site institucional estático, responsivo e sem etapa de build, criado em HTML, CSS e JavaScript para a GlaTu Tecnologia.

## Experiência celeste

A tela inicial convida a entrar em uma exploração interativa do céu calculada para a data, o horário local e a localização escolhida. A experiência pode usar a localização aproximada do visitante com consentimento; sem permissão, usa Brasília como referência. Em dispositivos compatíveis, a bússola e o giroscópio podem ser ativados pelo visitante para orientar a visualização; o mapa também aceita arraste e toque. O botão **Abrir site** leva ao conteúdo institucional, cuja navegação permite voltar à galáxia.

Os scripts, catálogos e licenças do d3-celestial e de suas dependências estão incluídos localmente em `assets/celestial/`. Créditos e condições estão nos arquivos `UPSTREAM-README.md` e `LICENSE-*` dessa pasta. A camada visual acrescenta nebulosas, halos nas estrelas mais brilhantes, figuras artísticas translúcidas (Hércules, Lebre e Órion) e um reflexo ondulado do mapa, sem esconder os controles.

Os pontos rotulados **Satellite** vêm do grupo `visual` do CelesTrak, são propagados pelo modelo SGP4 da biblioteca satellite.js e só são desenhados quando a posição calculada está acima do horizonte para a localização ativa. As posições são recalculadas a cada cinco segundos; os elementos orbitais são armazenados no navegador por até duas horas. Se o feed não puder ser consultado e não houver cache, nenhum satélite fictício será mostrado. A exploração 360° usa os sensores de orientação do aparelho quando disponíveis; não é uma sobreposição de câmera/realidade aumentada. A nitidez acompanha a resolução e os recursos do dispositivo, sem alegação de 8K em telas que não tenham essa resolução. A trilha tenta iniciar automaticamente, conforme pedido; como alguns navegadores bloqueiam reprodução automática, o controle **Toque para ouvir** permite ativá-la após uma interação.

### Introdução, ilustrações e controles

A tela inicial usa o vídeo enviado pela usuária em `assets/celestial/intro-background.mp4` como fundo em reprodução silenciosa e contínua. Sobre ele, a interface carrega as **88 ilustrações de constelações** da coleção Universum; as imagens originais WebP (1254 × 1254) ficam em `assets/celestial/constellations/images/` e as miniaturas de abertura, otimizadas para celular, em `assets/celestial/constellations/thumbs/`. A atribuição “Universum · Steve Cimolino”, o link da biblioteca e o aviso de que são ilustrações artísticas ficam visíveis na abertura; a licença e o manifesto acompanham os arquivos. GlaTu informou possuir autorização comercial específica para esta publicação; a licença-base CC BY-NC 4.0 e os créditos originais foram preservados.

Os sprites do Sol e dos oito planetas em `assets/celestial/planets/images/` são ilustrações da coleção Universum, não fotografias nem texturas científicas calibradas. Sua posição na tela vem da API planetária e da projeção do d3-celestial para a data/localização atuais; a camada artística permanece separada dos pontos e das linhas factuais do mapa. Os controles **+**, **−** e **↺** complementam o arraste e o gesto de pinça e permitem ampliar até 8×, reduzir e restaurar a escala padrão.

## Conteúdo e acessibilidade

O banner inicial usa `assets/rafaela-tempestade-verde.mp4`, um clipe curto, silencioso e em loop derivado da foto completa da Rafaela em `assets/rafaela-destaque.webp`. Cabelos e vestido se movem ao vento, as pedras flutuam e relâmpagos verdes iluminam o céu. O vídeo só inicia quando o site é aberto e não tem controles nem interação; a foto original aparece como pôster durante o carregamento. O vídeo de bastidores também funciona como quadro ambiente mudo, em reprodução contínua e sem controles. As sete capas aprovadas são incluídas localmente em `assets/project-covers/` para evitar dependência de links externos.

A nave espacial pode ser arrastada por mouse ou toque, ou movida pelas setas do teclado; ao segurá-la, acendem os propulsores e toca um efeito sonoro sintetizado. Ela inicia no canto superior direito com o lembrete **“ME PEGA PARA DECOLAR”** logo abaixo. Seus controles permitem silenciar o som e recuperar a posição. A interface respeita a preferência por movimento reduzido. Não há formulários de captura de dados.

## Publicação

O workflow `.github/workflows/pages.yml` publica automaticamente a raiz do repositório no GitHub Pages a cada push na branch `main`. Na primeira ativação do Pages, configure **GitHub Actions** como fonte em **Settings → Pages**. O site não requer build nem configuração adicional de dependências.
