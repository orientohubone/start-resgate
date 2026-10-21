# Start Resgate

Site institucional do projeto missionário Start Resgate, com páginas para Brasil, África e Ásia e versões em português, inglês e espanhol.

## Executar localmente

O site é estático e não exige instalação de dependências JavaScript.

```sh
python3 -m http.server 8000 --directory dist
```

Acesse http://localhost:8000.

## Atualizar as páginas

Com Node.js instalado:

```sh
node build-static.cjs
```

- `dist/render.js`: estrutura da página inicial.
- `dist/content.js`: missionários, galeria e vídeos.
- `dist/i18n.js`: traduções da página inicial.
- `create-regions.cjs`: geração das páginas regionais nos três idiomas.
- `dist/style.css` e `dist/regions.css`: estilos.
- `prepare-map.py` e `prepare-region-contours.py`: geração dos mapas SVG a partir de `source-data/world-countries.geojson`.

## Hospedagem

Publique a pasta `dist` em uma hospedagem estática com o site na raiz do domínio. Os caminhos de imagens, scripts e páginas são absolutos.

O arquivo `.openai/hosting.json` mantém a referência ao site original no Sites. Copiar este repositório não transfere automaticamente a hospedagem, o domínio ou a publicação existente.

## Conteúdo e fontes

Consulte `ASSET_SOURCES.md` e os registros em `source-data` para as referências dos ativos. Parte das fotos e vídeos é de exemplo e deve ser substituída por registros oficiais da equipe. As composições das bandeiras foram geradas a partir de referências nacionais.
