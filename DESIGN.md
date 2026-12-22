# Nexus — Definição visual

> Documento de direção visual do Nexus. Toda tela nova ou alterada deve passar por este crivo.
> Regra de ouro: o Nexus deve parecer feito para uma pessoa específica (Ranes), não gerado para qualquer um.
> Se uma escolha visual serviria igual para qualquer app de IA, ela está errada aqui.

## 1. Identidade em uma frase

**"O ponto que decide": grafite + verde-limão volt, pontos e pílulas.**
Aprovada por Ranes em 2026-12-20 e aplicada no app em 2026-12-21, sem
animações elaboradas — só transições simples e discretas de estado.
Dark e light pelo aparelho. Sem glow, sem emoji na interface, cor com
parcimônia: o ponto volt é o único acento, em todos os módulos.
Referências: Reis.Studio e Fôlego (Behance).
(A direção anterior — grafite/vidro/violeta — fica registrada no histórico.)

## 1.1 Logo — cyberdeck (definida por Ranes em 2026-12-16)

Cyberdeck desenhado à mão em contorno branco fino sobre folha pautada escura:
gadget deitado, tela com ponto violeta e LED vermelho minúsculo. É o Nexus em
objeto — o sistema pessoal que Ranes carrega, montado por ele. Substitui o
tubarão discreto, que foi a logo anterior.
Arquivo no repo: `icon.svg` (arte definida embutida). Os PNGs `icon-180.png` e
`icon-512.png` foram gerados a partir da mesma arte; enquanto a rota de publicação
não aceita binário, o ícone servido é o `icon.svg`.
Uso: ícone do app na tela inicial e favicon, na tela Hoje e nos módulos.
Nunca girar, nunca recolorir, nunca aplicar glow.

## 2. Princípios anti-genérico

1. **Uma cor manda.** O volt é o acento da marca, igual em todos os módulos.
   Cor de categoria (dado do usuário) só em rótulo, ponto e barra — nunca fundo de tela.
2. **Sem gradiente decorativo.** Fundo sólido: grafite no dark, off-white quente no light.
3. **Glow só para estado.** Brilho indica "agora / ativo / atenção". Se tudo brilha, nada brilha.
4. **Número grande, texto curto.** Cada cartão tem um dado principal legível de longe
   e uma linha de contexto. Sem parágrafos dentro de cartão.
5. **Texto com voz de gente.** "Hoje é folga." e não "Você está em seu dia de descanso!".
   Sem exclamação, sem emoji na interface, sem "vamos lá".
6. **Densidade honesta.** Espaço em branco é respiro, não vazio para encher com enfeite.
7. **Movimento curto e físico.** Transições de 160–240 ms, só opacidade e escala leve.
   Nada flutua, nada pulsa sem motivo. Respeitar `prefers-reduced-motion`.

## 3. Cor

### Base
| Token | Valor | Uso |
|---|---|---|
| `--fundo` | `#0a0b0f` | fundo de todas as telas |
| `--vidro` | `rgba(255,255,255,.06)` | superfície de cartão |
| `--vidro-forte` | `rgba(255,255,255,.10)` | cartão em destaque / barra de abas |
| `--borda` | `rgba(255,255,255,.10)` | borda de vidro (1px) |
| `--texto` | `#f5f5f7` | texto principal |
| `--texto-2` | `rgba(235,235,245,.62)` | texto secundário |
| `--texto-3` | `rgba(235,235,245,.38)` | texto terciário / desativado |

### Acento da marca
| Token | Valor | Uso |
|---|---|---|
| `--acento` | `#97ca64` dark / `#426b01` light (volt-strong `#528204`, 2026-12-22) | aba ativa (ponto), foco, links, ação primária |
| `--acento-suave` | `rgba(151,202,100,.16)` | fundo de item selecionado |

### Cores de módulo (só rótulo, ponto e barra)
| Módulo | Cor | Valor |
|---|---|---|
| Escala / folga | verde | `#30d158` |
| Trabalho / atenção | laranja | `#ff9f0a` |
| Tarefas | azul | `#0a84ff` |
| Treinos | rosa | `#ff375f` |
| Leipzig / dinheiro | âmbar | `#ffd60a` |
| Mercado | teal | `#64d2ff` |
| Erro / atraso | vermelho | `#ff453a` |

Contraste: texto principal e secundário sobre `--fundo` passam WCAG AA.
Cor de módulo nunca é o único sinal — sempre acompanha texto ou forma.

## 4. Tipografia

- Fonte do sistema (`-apple-system`), sem fonte externa: rápida, nativa, sem cara de template.
- Escala: título de tela 30/700 · número de cartão 22/700 · corpo 16/400 ·
  secundário 14/400 · rótulo 12/700 caixa alta com `letter-spacing: .06em`.
- Números tabulares (`font-variant-numeric: tabular-nums`) em valores e horários.
- No máximo dois pesos por tela além do rótulo.

## 5. Forma e espaçamento

- Raio: cartão 20px · botão 14px · campo 12px · ponto/pílula 999px.
- Grade de espaçamento múltipla de 4: 4, 8, 12, 16, 20, 24, 32.
- Margem lateral da tela: 16px. Distância entre cartões: 12px.
- Alvo de toque mínimo: 44×44px. Campo de texto: fonte 16px (evita zoom no iOS).
- Sombra: uma só, suave (`0 10px 30px rgba(0,0,0,.35)`), sem sombra colorida.
- Blur do vidro: `blur(16px) saturate(140%)`, com fundo sólido de reserva
  (`@supports not (backdrop-filter: blur(1px))` → `--vidro` vira `#17181d`).

## 6. Componentes

### Cartão de módulo (tela Hoje)
Rótulo colorido do módulo → dado principal → uma linha de contexto → barra fina (se houver progresso).
Toque: escala 0.98 + borda na cor do módulo. O cartão inteiro é o alvo.

### Barra de abas
Vidro forte, flutuante com margem de 12px, raio 24px. Ícone de linha (1.8px) + rótulo 11px.
Aba ativa: ícone e rótulo em `--acento` + ponto de 4px sob o rótulo. Inativas: `--texto-3`.
Abas ocultáveis nas configurações; ordem fixa: Hoje · Tarefas · Treinos · Leipzig · Mercado.

### Botão primário
Fundo `--acento`, texto branco, raio 14px, altura 50px. Um por tela, no máximo.
Botão secundário: vidro com borda. Destrutivo: texto vermelho sobre vidro, nunca fundo vermelho cheio.

### Lista
Linhas separadas por fio `rgba(255,255,255,.08)`, sem cartão por item.
Ação de concluir: círculo vazio → preenchido na cor do módulo, com desfazer (toast).

### Toast
Pílula de vidro forte acima da barra de abas, texto curto + ação "Desfazer". Some em 5 s.

### Estados
- **Vazio:** uma frase seca do que falta + botão da ação. Sem ilustração genérica.
- **Carregando:** esqueleto de vidro sem brilho animado; se passar de 1 s, texto "Carregando…".
- **Erro:** o que aconteceu + o que fazer, em duas linhas. Sem código de erro na tela.

## 7. Ícones

- Traço (outline), 1.8px, cantos arredondados, grade 24px. SVG inline próprio.
- Um ícone por conceito, sempre o mesmo em todo o app. Sem emoji como ícone.
- Conjunto base: casa (Hoje), círculo-check (Tarefas), haltere (Treinos),
  avião/mapa (Leipzig), carrinho (Mercado), calendário, engrenagem (configurações),
  olho / olho-cortado (mostrar/ocultar aba).

## 8. Movimento

- Troca de aba: conteúdo entra com fade + 6px de subida, 180 ms.
- Abrir folha/modal: sobe do rodapé, 240 ms, com fundo escurecendo.
- Concluir item: check desenha em 160 ms; item sai da lista após o toast.
- Sem animação ambiente, sem parallax, sem brilho pulsante.

## 9. Voz da interface

- Frases curtas, verbo no presente, sem exclamação.
- Dizer o fato e a consequência: "3 tarefas em foco · 1 atrasada".
- Datas como gente fala: "amanhã", "sexta", "18 de dezembro".
- Dinheiro: `R$ 7.400` sem centavos quando for resumo; com centavos em fatura/lançamento.

## 10. O que nunca fazer (lista de rejeição)

- Gradiente roxo-azul-rosa de fundo; texto com gradiente.
- Glow em título, rótulo e barra ao mesmo tempo.
- Cartão dentro de cartão; borda colorida em tudo.
- Emoji na interface; ilustração de banco de imagem; mascote.
- Estatística inventada para encher tela ("produtividade +32%").
- Botão primário repetido; mais de um acento competindo na mesma tela.
- Copiar código ou layout de dashboard de terceiros — referência é inspiração, não molde.

## 10.1 Camada rua/lab (referências de Ranes, 2026-12-16)

Mistura pedida por Ranes a partir dos salvos dele: graffiti desenhado à mão em caderno
pautado + cyberdeck/gadget hacker + FPV. A base continua grafite/vidro/violeta;
a camada entra como tempero, nunca como fundo de tela inteira:

- **Traço de marcador:** sublinhado à mão (SVG irregular) sob o título da tela e em
  destaques pontuais, na cor do módulo. Um por tela, no máximo.
- **Etiqueta/sticker:** selos pequenos levemente rotacionados (-2° a 2°) para estado
  ("folga", "atrasada", "novo"), como adesivo colado no vidro.
- **Tipografia mono de terminal** (`ui-monospace`) só em rótulos técnicos e números
  de sistema (versão, horário, contadores) — o lado cyberdeck.
- **Papel pautado sutil** apenas em estados vazios e na tela de configurações,
  como folha de caderno atrás do vidro, opacidade baixa.
- **Vermelho marcador** (`#ff2d2d`) como acento secundário raro: tag/assinatura,
  marca de atenção desenhada à mão. Não substitui o violeta da marca.
- **Tag do Nexus:** assinatura manuscrita "nexus" desenhada uma vez, usada no rodapé
  das configurações e na tela de abertura — não como logo principal (essa é o tubarão discreto).

Fora da mistura: foto de fundo, textura pesada, fonte graffiti em texto corrido,
personagem/mascote na interface principal. O desenho à mão aparece como gesto, não como tema.

## 11. Acessibilidade

- Contraste AA no texto; foco visível com contorno `--acento` de 2px.
- `prefers-reduced-motion` desliga transições.
- Toda cor de estado acompanhada de texto ou forma.
- Tamanhos em `rem`/relativos onde possível; suportar zoom de texto do iOS sem quebrar layout.

## 12. Light novo, toggle e treino pausado (2026-12-22)

- Light aprovado: fundo `#eee9db`, superfície `#fdfcf8`, texto `#14161a`,
  muted `#565b63`, volt de texto `#426b01`, volt-strong `#528204`,
  linha `#d3c9b0`. Dark intocado (`#0a0b0f`/`#12141a`/`#f5f5f0`/
  `#9aa0aa`/`#97ca64`/`#84cc16`/`#23262f`).
- Toggle manual sol/lua na tela Hoje, persistido em `nexus.tema`
  (`light`/`dark`; ausente = aparelho). Aplica `data-tema` no `<html>`
  e nos hosts shadow dos módulos e do Calendário; `theme-color`
  acompanha o tema efetivo.
- Treino: ciclo ABC pausado — a tela Hoje não presume treino de
  hoje/amanhã ("Ciclo pausado. Retoma quando você disser."). Amanhã é
  dinâmico pela escala 12x36 (21/12/2026 plantão 10h–22h, 22 folga) e
  o card "Ao chegar" só aparece em dia de plantão.
