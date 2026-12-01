# Padrão visual e técnico dos apps

Tudo que vale para **Tarefas, Treinos, Investimentos (Rumo a Leipzig)** vale para **Mercado** e para qualquer app novo.
`style.css` e `common.js` são **idênticos** em todas as pastas: se mudar um, copie para os outros.

## Estrutura de cada app (pasta própria)
`index.html` · `style.css` · `common.js` · `<app>.js` · `manifest.json` · `sw.js` · `icon.svg` · `icon-180.png`
- Chave de armazenamento própria (`mercado.v1`, `investimentos.v1`…), sem ler dados de outro app.
- `sw.js` com nome de cache próprio; ao mudar arquivos, aumente o número da versão.
- Ícone próprio (PNG 180×180 para o iOS), gradiente de uma cor + símbolo branco.

## Layout (nesta ordem)
1. **Cabeçalho** `.app-header`: data em caixa alta (`.eyebrow`) · título `h1` · resumo (`.resumo`) · links `.nav-links` (Backup sempre) · **anel** à direita (progresso que faça sentido no app; "–" se não houver dado).
2. **Segmented control** com 2 ou 3 abas (`tabs(n)`), contadores `.count` quando fizer sentido.
3. **Painéis** deslizantes (`.viewport > .slider > .panel`), com estado vazio `.empty`.
4. **FAB +** à direita (só onde existe "novo"), folha modal `.overlay > .sheet` com `Cancelar · Título · Salvar`.
5. Aviso `.toast`; toda exclusão tem **Desfazer**.

## Componentes
- **Cartão** `.card > .card-main`: círculo/indicador à esquerda (cor da categoria em `--c`), título `.card-title .t`, linha `.card-meta` com `.tag` (categoria) e `.badge` (detalhes), valor à direita `.valor-col`.
- **Seção** `.secao-titulo`; **métrica grande** `.big`; **barra** `.bar`; **campo** `.field`; botões `.act` / `.act.strong` / `.act.danger`; link azul `.clear-link`.
- Dinheiro sempre com `brl()`; números digitados com `num()` (aceita vírgula).
- Valores sensíveis levam a classe `.valor` (some com "Ocultar").

## Cores
Fundo `#1c1c1e`, cartões `#2c2c2e`, azul `#007aff`, verde `#34c759`, vermelho `#ff3b30`, laranja `#ff9500`. Claro/escuro automático. Cor por categoria em `--c` ("R,G,B"). Verde = bom/concluído, vermelho = estourou/perda, cinza = neutro.

## Regras técnicas (iPhone)
- Alvo de toque ≥ 44 px; campos com 16 px; `touch-action: pan-y`.
- Sem `innerHTML`, sem `style=""` no HTML (use `el.style.x = …`), sem script inline (CSP).
- **Nunca `scrollIntoView`** em campos (trava a rolagem no iOS).
- Dados sanitizados ao carregar e ao importar backup; Backup por copiar/colar em todo app.
- Chamadas externas só com domínio liberado no `connect-src` da CSP daquele app.

## Mercado (aplicação)
Abas **A pegar** e **No carrinho** (contadores) · anel = carrinho ÷ orçamento (vermelho ao estourar) · categorias com cor · toque no item marca · "Limpar comprados" na aba do carrinho · ✎ edita e ✕ exclui (com Desfazer) · ordem alfabética dentro de cada categoria · sugestões de itens e preços a partir do histórico.
