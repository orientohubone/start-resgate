# Start Resgate

Site institucional do projeto missionário Start Resgate, com páginas para Brasil, África e Ásia e versões em português, inglês, espanhol, francês e suaíli (Kiswahili).

## Requisitos

- Node.js 22.x

O projeto não possui dependências externas de runtime ou build.

## Executar localmente

```sh
npm run build
npm run dev
```

Acesse http://localhost:8000.

Se a porta 8000 estiver ocupada, o servidor tenta automaticamente as próximas
20 portas. Abra o endereço exibido no terminal.

## Atualizar as páginas

O código editável fica em `src/`, os arquivos públicos em `public/` e `dist/` contém apenas a saída gerada para publicação.

```sh
npm run build
```

- `src/js/render.js`: estrutura da página inicial.
- `src/js/content.js`: missionários, galeria e vídeos.
- `src/js/i18n.js`: traduções da página inicial.
- `src/js/locales.js`: idiomas disponíveis, ícones e textos complementares.
- `src/data/regions-locales.cjs`: traduções regionais de francês e suaíli.
- `create-regions.cjs`: geração das páginas regionais nos cinco idiomas.
- `src/css/style.css` e `src/css/regions.css`: estilos.
- `public/assets/`: imagens, fontes e mapas distribuídos sem transformação.
- `prepare-map.py` e `prepare-region-contours.py`: geração dos mapas SVG a partir de `source-data/world-countries.geojson`.

### Adicionar uma sequência de fotos

Coloque as imagens em uma pasta dentro de `public/fotos/`. Em `src/js/content.js`,
adicione um item à lista `albums`, com `id` único, `title`, `story` e `photos`.
Cada foto usa `photo` (caminho público, como `/fotos/nova-sequencia/01.jpg`) e
`caption`. Título, relato e legenda aceitam objetos com `pt`, `en`, `es`, `fr` e `sw`.
Cada foto também pode ter `title` (frase de destaque), `reflection` (percepção)
e `alt` (descrição visual acessível), nos mesmos cinco idiomas. Esses campos
alimentam a apresentação ampliada da foto.
A ordem dos álbuns e das fotos no arquivo define a ordem exibida. A lista para
ampliação é montada automaticamente. Execute `npm run build` após editar.

Na home, a galeria alterna automaticamente as fotos do destaque selecionado a cada
5 segundos, inclusive após mudar de destaque, sem botão de reprodução.
Setas, indicadores e gestos permitem navegar. A reprodução respeita movimento
reduzido e pausa enquanto a foto recebe hover ou foco, fora da tela, com a aba
oculta ou com o modal aberto. Ao sair dessas condições, retoma sozinha. Use `npm test`
para verificar os controles do carrossel.

Na galeria ampliada, o botão “Tela cheia” ou a tecla `F` inicia o modo de
apresentação. As setas do teclado continuam navegando pelas fotos; `Esc` sai
da tela cheia. Em navegadores sem suporte, o modal ocupa a janela inteira.
As barras de rolagem do modal e das miniaturas são finas e laranja.
Em celulares e dispositivos de toque, o modo de apresentação ocupa a janela
sem acionar a API nativa de fullscreen: assim preserva o viewport responsivo,
inclusive na rotação. Foto e relato usam uma coluna com rolagem, mantendo os
controles e as miniaturas acessíveis. No desktop, a tela cheia nativa continua disponível.

Os elementos entram suavemente quando aparecem na tela, com animação executada
uma vez. Sem JavaScript, sem suporte ou com movimento reduzido, o conteúdo
permanece visível.

Antes de publicar, execute:

```sh
npm run check
```

Esse comando recria `dist/`, valida as traduções e confere as referências locais das páginas HTML.

O seletor preserva a página regional e a âncora ao trocar de idioma. Os ícones
usam Brasil (português), Reino Unido (inglês), Espanha (espanhol), França
(francês) e Tanzânia (suaíli). O nome do idioma permanece visível no menu.
Os mapas são localizados pelo build Node, sem exigir Python para executar o site.

O idioma inicial é escolhido automaticamente entre `pt`, `en`, `es`, `fr` e `sw`.
O país de acesso tem prioridade sobre o idioma do navegador. No servidor Node,
os cabeçalhos geográficos do provedor (`CF-IPCountry` ou `X-Vercel-IP-Country`)
permitem decidir antes de servir a página. Sem esses cabeçalhos, inclusive na
hospedagem estática, o cliente consulta o país do IP no GeoJS, com limite de
1,8 segundo e cache de sessão de uma hora. Não envia cookies nem o endereço
da página ao serviço e guarda somente o código do país, não o IP retornado.
Se a consulta falhar, usa o fuso horário quando reconhecido e então os idiomas
do navegador. Um visitante do Brasil com navegador em inglês recebe português.
A escolha manual, lembrada por cookie e armazenamento local, continua prioritária.
A detecção preserva região, parâmetros e âncora e corrige versões abertas por
redirecionamentos automáticos anteriores. Reinicie o servidor após atualizar.

## Hospedagem

### Vercel

O repositório está preparado para deploy estático. Não é necessário executar
`npm start` nem configurar servidor ou porta em produção.

1. Envie as alterações para o GitHub e importe o repositório em **Add New → Project** na Vercel.
2. Selecione a raiz do repositório como **Root Directory** e **Other** como framework.
3. O `vercel.json` configura automaticamente o build (`npm run check && npm test`),
   a saída (`dist`) e as URLs com barra final. Use Node.js 22.x.
4. Clique em **Deploy**. Não há variáveis obrigatórias nem dependências externas.

Ao adicionar um domínio próprio, configure `SITE_URL` na Vercel com a origem
completa (por exemplo `https://startresgate.org.br`, sem caminhos) e faça um
novo deploy. Essa variável alimenta os links canonical e as alternativas de
idioma das 20 páginas. Sem ela, o build usa o domínio de produção informado
pela Vercel, depois a URL do deployment; fora da Vercel mantém o domínio original.
O arquivo `.env.example` é apenas referência; o build não carrega `.env` automaticamente.

Na Vercel, o site usa a detecção de idioma do cliente (GeoJS, fuso e navegador),
respeitando a escolha manual. O servidor de desenvolvimento não é executado lá;
portanto sua leitura de cabeçalhos geográficos não participa do deploy estático.

Após publicar, confira `/`, `/brasil/`, `/africa/`, `/asia/`, `/fr/` e `/sw/`,
o seletor de idiomas e a reprodução do vídeo. Fotos e MP4 são arquivos estáticos
de `dist`, não passam por Functions. Não adicione rewrite global para `index.html`:
as páginas regionais e os idiomas possuem seus próprios HTMLs.

O vídeo oficial `public/fotos/criancas-cantando.mp4` é apresentado em formato
vertical, com controles nativos e reflexão nos cinco idiomas. Título, reflexão
e caminho do arquivo ficam em `src/js/content.js`, na lista `videos`.
O autoplay começa sem som para respeitar as políticas dos navegadores. Um botão
laranja com ícone de áudio permite ativar o som com um toque e permanece
sincronizado com o volume dos controles nativos, nos cinco idiomas.
O servidor local suporta `video/mp4` e requisições por intervalo de bytes,
permitindo avançar e voltar no vídeo. Reinicie `npm run dev` após atualizar
o código do servidor.

Publique a pasta `dist` em uma hospedagem estática com o site na raiz do domínio. Os caminhos de imagens, scripts e páginas são absolutos.

O arquivo `.openai/hosting.json` mantém a referência ao site original no Sites. Copiar este repositório não transfere automaticamente a hospedagem, o domínio ou a publicação existente.

## Conteúdo e fontes

### Imagem de compartilhamento

`public/assets/og-start-resgate-square.png` é a capa Open Graph quadrada
(1254 × 1254 px), com logo e informações centralizadas para o compartilhamento.
A versão horizontal `public/assets/og-start-resgate.png` (1730 × 909 px)
foi preservada para o Twitter Card largo. As 20 páginas incluem Open Graph e
Twitter Card no HTML estático, com título e descrição próprios de cada página.
A URL absoluta da imagem usa a mesma origem configurada em `SITE_URL`.
Após atualizar a arte ou o domínio, gere um novo deploy. As redes podem manter
uma prévia antiga em cache; a visualização real deve ser conferida no link público.

Direção da arte, criada com a ferramenta integrada de geração de imagens:
composição horizontal com logo oficial, foto real de Tandaboso/Kiriate,
fundo escuro, detalhes amarelos e laranja, texto “START RESGATE”,
“Fé que acolhe. Amor que transforma.” e “BRASIL · ÁFRICA · ÁSIA”.

Consulte `ASSET_SOURCES.md` e os registros em `source-data` para as referências dos ativos. Parte das fotos e vídeos é de exemplo e deve ser substituída por registros oficiais da equipe. As composições das bandeiras foram geradas a partir de referências nacionais.
