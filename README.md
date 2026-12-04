# Design de Nanda

Landing page de Fernanda de Menezes — designer gráfica e editora de vídeos.

Site estático, sem build e sem dependências: `index.html`, `css/style.css` e `js/main.js`.

## Rodar localmente

```bash
python -m http.server 5500
```

Abra http://localhost:5500.

## Estrutura

- **Hero** — tipografia em Fraunces com entrada mascarada; a mão reage ao mouse com uma mola suave (só com mouse e sem "movimento reduzido").
- **Serviços** — lista editorial; cada linha abre um e-mail de orçamento já com o assunto.
- **Portfólio** — no desktop, a rolagem vertical conduz a galeria na horizontal; no mobile é um carrossel nativo com scroll-snap. Clique em um trabalho para ampliar.
- **Sobre**, **Avaliações** e **Contato** (com botão de copiar e-mail).

## Movimento

Curvas e durações seguem os princípios de design engineering de Emil Kowalski:
curvas `ease-out` fortes, só `transform`/`opacity`/`clip-path`, hover apenas em
dispositivos com mouse, e `prefers-reduced-motion` reduz tudo a fades simples.

## Trocar conteúdo

- Imagens do portfólio: `assets/img/work-01.webp` … `work-08.webp` (proporção 4:5).
- Textos: direto no `index.html`.
