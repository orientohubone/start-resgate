# Start Resgate

Site institucional do projeto missionário Start Resgate, com páginas para Brasil, África e Ásia e versões em português, inglês, espanhol, francês e suaíli (Kiswahili).

## Requisitos

- Node.js 18 ou mais recente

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

Antes de publicar, execute:

```sh
npm run check
```

Esse comando recria `dist/`, valida as traduções e confere as referências locais das páginas HTML.

O seletor preserva a página regional e a âncora ao trocar de idioma. Os ícones
usam Brasil (português), Reino Unido (inglês), Espanha (espanhol), França
(francês) e Tanzânia (suaíli). O nome do idioma permanece visível no menu.
Os mapas são localizados pelo build Node, sem exigir Python para executar o site.

## Hospedagem

Publique a pasta `dist` em uma hospedagem estática com o site na raiz do domínio. Os caminhos de imagens, scripts e páginas são absolutos.

O arquivo `.openai/hosting.json` mantém a referência ao site original no Sites. Copiar este repositório não transfere automaticamente a hospedagem, o domínio ou a publicação existente.

## Conteúdo e fontes

Consulte `ASSET_SOURCES.md` e os registros em `source-data` para as referências dos ativos. Parte das fotos e vídeos é de exemplo e deve ser substituída por registros oficiais da equipe. As composições das bandeiras foram geradas a partir de referências nacionais.
