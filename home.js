/* =====================================================
   HOJE — resumo do dia (somente leitura)
   Lê as chaves dos apps na mesma origem, sem escrever nelas:
   tarefas-ios.v2 · treinos.v1 · leipzigPanel.v1 · mercado.v1
   A única escrita é a própria configuração: home.v1
   (data de folga de referência da escala 12x36).
   ===================================================== */
(() => {
  'use strict';

  const FOLGA_REFERENCIA = '2026-12-16'; // folga confirmada; ajustar aqui se a escala mudar
  const MS_DIA = 86400000;
  const $ = (s) => document.querySelector(s);
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

  function ler(chave) {
    try { return JSON.parse(localStorage.getItem(chave)); } catch (e) { return null; }
  }
  function el(tag, attrs, ...filhos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v);
    }
    for (const f of filhos) if (f) n.append(f);
    return n;
  }
  function cartao(href, cor, rotulo, titulo, detalhe, pct, estourou, sticker, stickerClasse) {
    const a = el('a', { class: 'card', href },
      el('div', { class: 'rotulo', text: rotulo }),
      el('div', { class: 'titulo', text: titulo }),
      detalhe ? el('div', { class: 'detalhe', text: detalhe }) : null);
    a.style.setProperty('--c', cor);
    if (sticker) a.append(el('span', { class: 'sticker' + (stickerClasse ? ' ' + stickerClasse : ''), text: sticker }));
    if (pct !== null && pct !== undefined) {
      const bar = el('div', { class: 'bar' + (estourou ? ' over' : '') }, el('b'));
      bar.firstChild.style.width = Math.min(100, Math.max(0, pct)) + '%';
      a.append(bar);
    }
    return a;
  }

  let hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  let hojeISO = hoje.toLocaleDateString('en-CA'); // AAAA-MM-DD local

  /* ---------- Escala 12x36 ---------- */
  function escala() {
    const ref = new Date(FOLGA_REFERENCIA + 'T00:00:00');
    const dias = Math.round((hoje - ref) / MS_DIA);
    const folga = ((dias % 2) + 2) % 2 === 0;
    return cartao('./calendario/', folga ? '48,209,88' : '255,159,10', 'Dia',
      folga ? 'Dia livre' : 'Dia de trabalho',
      folga ? 'Sem pressa. Um passo de cada vez.' : 'Amanhã é livre. Foco no essencial.', null, false, folga ? 'FOLGA' : 'TRABALHO');
  }

  /* ---------- Tarefas ---------- */
  function tarefas() {
    const lista = Array.isArray(ler('tarefas-ios.v2')) ? ler('tarefas-ios.v2') : [];
    const abertas = lista.filter((t) => t && t.status !== 'concluido');
    const foco = abertas.filter((t) => t.status === 'foco');
    const vencem = abertas.filter((t) => t.prazo && t.prazo <= hojeISO);
    const titulo = foco.length ? plural(foco.length, 'tarefa em foco', 'tarefas em foco') : 'Nada em foco';
    const detalhe = vencem.length
      ? `${plural(vencem.length, 'vence hoje ou atrasou', 'vencem hoje ou atrasaram')} · ${abertas.length} abertas no total`
      : `${plural(abertas.length, 'tarefa aberta', 'tarefas abertas')} · nenhuma vencendo hoje`;
    return cartao('./tarefas/', '10,132,255', 'Tarefas', titulo, detalhe, null, false,
      vencem.length ? `${vencem.length} ${vencem.length === 1 ? 'ATRASADA' : 'ATRASADAS'}` : null, 'atraso');
  }

  /* ---------- Treinos (ciclo A → B → C → folga) ---------- */
  function treinos() {
    const d = ler('treinos.v1') || {};
    const hist = Array.isArray(d.historico) ? d.historico : [];
    const plano = d.plano || {};
    const nome = (dia) => (plano[dia] && plano[dia].nome) || `Treino ${dia}`;
    if (d.sessao && d.sessao.dia) {
      return cartao('./treinos/', '255,55,95', 'Treinos', 'Treino em andamento', nome(d.sessao.dia));
    }
    const ult = hist[0];
    if (!ult) return cartao('./treinos/', '255,55,95', 'Treinos', 'Começar pelo Treino A', 'Nenhum treino registrado ainda.');
    const DIAS = ['A', 'B', 'C'];
    const i = DIAS.indexOf(ult.dia);
    const dataUlt = new Date(String(ult.data || '') + 'T00:00:00');
    const dd = isNaN(dataUlt) ? 99 : Math.round((hoje - dataUlt) / MS_DIA);
    if (i >= 0 && i < 2) {
      const prox = DIAS[i + 1];
      return cartao('./treinos/', '255,55,95', 'Treinos', `Próximo: ${nome(prox)}`, dd === 0 ? 'Você já treinou hoje.' : `Último treino há ${plural(dd, 'dia', 'dias')}.`);
    }
    if (dd <= 1) return cartao('./treinos/', '255,55,95', 'Treinos', 'Folga do ciclo', 'Depois do Treino C vem descanso. Amanhã volta o A.');
    return cartao('./treinos/', '255,55,95', 'Treinos', `Próximo: ${nome('A')}`, `Último treino há ${plural(dd, 'dia', 'dias')}.`);
  }

  /* ---------- Rumo a Leipzig ---------- */
  function leipzig() {
    const d = ler('leipzigPanel.v1') || {};
    const entries = Array.isArray(d.entries) ? d.entries : [];
    const guardado = Math.max(0, entries.reduce((a, e) => a + num(e && e.v), 0));
    const META = 35000; // teto das caixinhas no app de Investimentos
    const pct = META ? guardado / META * 100 : 0;
    const alvo = /^\d{4}-\d{2}-\d{2}$/.test(d.target || '') ? d.target : '2028-02-01';
    const meses = Math.max(0, Math.round((new Date(alvo + 'T00:00:00') - hoje) / (MS_DIA * 30.44)));
    return cartao('./investimentos/', '255,214,10', 'Rumo a Leipzig',
      `${brl(guardado)} guardados`,
      `${Math.round(pct)}% da meta · faltam ~${plural(meses, 'mês', 'meses')} para ${alvo.slice(0, 4)}`, pct);
  }

  /* ---------- Mercado ---------- */
  function mercado() {
    const d = ler('mercado.v1') || {};
    const itens = Array.isArray(d.itens) ? d.itens : [];
    const pend = itens.filter((i) => i && !i.ok);
    const carrinho = itens.filter((i) => i && i.ok)
      .reduce((a, i) => a + num(i.qtd || 1) * num(i.preco), 0);
    const orc = num(d.orc);
    const titulo = pend.length ? `${plural(pend.length, 'item a pegar', 'itens a pegar')}` : 'Lista em dia';
    const detalhe = orc
      ? `Carrinho ${brl(carrinho)} de ${brl(orc)}${carrinho > orc ? ' · estourou' : ''}`
      : `Carrinho ${brl(carrinho)}`;
    return cartao('./mercado/', '100,210,255', 'Mercado', titulo, detalhe,
      orc ? carrinho / orc * 100 : null, orc && carrinho > orc);
  }

  /* ---------- Montagem + atualização ---------- */
  function render() {
    hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    hojeISO = hoje.toLocaleDateString('en-CA');
    $('#data-hoje').textContent = hoje.toLocaleDateString('pt-BR',
      { weekday: 'long', day: 'numeric', month: 'long' });
    const cards = $('#cards');
    cards.replaceChildren(escala(), tarefas());
  }
  render();
  setInterval(render, 30000); // vira o dia sem recarregar
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  window.addEventListener('focus', render);
  window.addEventListener('pageshow', render);
  window.addEventListener('nexus:aba', (e) => { if (e.detail === 'hoje') render(); }); // resumo fresco ao voltar das abas
})();
