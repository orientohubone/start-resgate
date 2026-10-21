# Start Resgate

Site institucional do projeto missionário Start Resgate, com páginas para Brasil, África e Ásia e versões em português, inglês e espanhol.

## Requisitos

- Node.js 18 ou mais recente

O projeto não possui dependências externas de runtime ou build.

## Executar localmente

```sh
npm run build
npm run dev
```

Acesse http://localhost:8000.

## Atualizar as páginas

O código editável fica em `src/`, os arquivos públicos em `public/` e `dist/` contém apenas a saída gerada para publicação.

```sh
npm run build
```

- `src/js/render.js`: estrutura da página inicial.
- `src/js/content.js`: missionários, galeria e vídeos.
- `src/js/i18n.js`: traduções da página inicial.
- `create-regions.cjs`: geração das páginas regionais nos três idiomas.
- `src/css/style.css` e `src/css/regions.css`: estilos.
- `public/assets/`: imagens, fontes e mapas distribuídos sem transformação.
- `prepare-map.py` e `prepare-region-contours.py`: geração dos mapas SVG a partir de `source-data/world-countries.geojson`.

Antes de publicar, execute:

```sh
npm run check
```

Esse comando recria `dist/`, valida as traduções e confere as referências locais das páginas HTML.

## Hospedagem

Publique a pasta `dist` em uma hospedagem estática com o site na raiz do domínio. Os caminhos de imagens, scripts e páginas são absolutos.

O arquivo `.openai/hosting.json` mantém a referência ao site original no Sites. Copiar este repositório não transfere automaticamente a hospedagem, o domínio ou a publicação existente.

## Conteúdo e fontes

Consulte `ASSET_SOURCES.md` e os registros em `source-data` para as referências dos ativos. Parte das fotos e vídeos é de exemplo e deve ser substituída por registros oficiais da equipe. As composições das bandeiras foram geradas a partir de referências nacionais.
