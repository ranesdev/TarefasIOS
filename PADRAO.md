# Padrão do Nexus

> Padrão oficial do projeto, aprovado por Ranes em 2026-12-16.
> A definição visual completa vive em `DESIGN.md`; este arquivo resume as regras
> de construção que toda tela e módulo devem seguir.

## Produto

- Um app só: **Nexus**. Tela inicial: **Hoje** (enxuta — escala e foco).
- Abas: Hoje · Tarefas · Treinos · Investimentos · Mercado.
  - "Leipzig" é uma meta dentro de Investimentos, não uma aba.
  - Tarefas é um módulo, não um app.
- Na tela inicial do iPhone fica **só o Nexus (Hoje)**. Os módulos se acessam pelas abas.
- Discreto e simples: pouca informação por tela, valores ocultáveis,
  nada de painel lotado. Se chamar atenção, que seja pela simplicidade.

## Visual (resumo do DESIGN.md)

- "O ponto que decide": grafite `#0a0b0f` + volt `#97ca64` (dark) / papel quente `#eee9db` + volt de texto `#426b01` (light, 2026-12-22), pontos e pílulas, sem glow, sem animações elaboradas.
- Símbolo: núcleo e órbita (`icon.svg`). Ícones de traço 1.8px, sempre os mesmos.
- Camada rua/lab: risco de marcador sob o título, stickers de estado,
  rótulos em mono de terminal, vermelho marcador só para atenção.
- Cor de módulo só em rótulo, risco, ponto e barra — nunca fundo de tela.
- Sem gradiente decorativo, sem glow em tudo, sem emoji na interface.

## Técnico

- HTML, CSS e JavaScript puros. Sem framework sem aprovação de Ranes.
- Chaves de dados nunca mudam sem migração planejada:
  `tarefas-ios.v2`, `treinos.v1`, `leipzigPanel.v1`, `mercado.v1`.
- CSP restritiva, sem script inline, sem `innerHTML` com dado do usuário.
- Alvo de toque mínimo 44px; campo de texto com fonte 16px.
- Toda exclusão tem desfazer. Backup por copiar/colar em cada módulo.
- Migração módulo a módulo, um PR por vez, dados preservados.

## Processo

- Muse executa e verifica sozinho; só pergunta quando for muito escalável
  ou muito importante. Cartões de permissão do sistema são inevitáveis.
- Toda entrega é verificada no site publicado antes de ser dada como pronta.
- Link de teste permanente: https://ranesdev.github.io/TarefasIOS/

## Shell etapa 2 (2026-12-17)

- Sem iframe: cada módulo vive num Shadow DOM próprio dentro do shell
  (`shell.js` busca o HTML do módulo, tira a barra de abas própria e monta).
- CSS compartilhado em `css/modulo.css` + `nexus-theme.css`; JS compartilhado
  em `js/common.js`; `js/raiz.js` limita `document`/`window` à raiz do módulo.
- Páginas dos módulos seguem acessíveis direto, com os mesmos arquivos.
- Um service worker na raiz (`sw.js`) para o app inteiro; módulos mantêm os
  seus para acesso direto.
- Chaves de dados nunca mudam: `tarefas-ios.v2`, `treinos.v1`,
  `leipzigPanel.v1`, `mercado.v1`, `nexus.abas.v1`, `nexus.invest.secoes.v1`.
- Cópias antigas `*/style.css` e `*/common.js` removidas na limpeza
  dedicada (2026-12-17); só existem `css/modulo.css` e `js/common.js`.

## Light novo, toggle e treino pausado (2026-12-22)

- Light: `#eee9db`/`#fdfcf8`/`#14161a`/`#565b63`, volt de texto
  `#426b01`, volt-strong `#528204`, linha `#d3c9b0`; dark intocado.
- Toggle sol/lua (Hoje) persiste em `nexus.tema` (`light`/`dark`,
  ausente = aparelho) e vale para shell, módulos e Calendário via
  `data-tema` no `<html>` e nos hosts shadow.
- Ciclo de treino ABC pausado: Hoje não presume treino; amanhã segue a
  escala 12x36 e "Ao chegar" só em dia de plantão.
