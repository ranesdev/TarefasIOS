/* =====================================================
   HOJE — tela viva do dia
   Escala 12x36 (19/12/2026 = plantão, alternando) e
   ciclo de treino ABC seguido + 1 descanso
   (20/12/2026 = A, 21 = B, 22 = C, 23 descanso).
   Única escrita: foco do dia em nexus.hoje.foco.v1.
   Nenhuma chave existente é alterada.
   ===================================================== */
(() => {
  'use strict';

  const PLANTAO_REFERENCIA = '2026-12-19'; // plantão confirmado
  const TREINO_A_REFERENCIA = '2026-12-20'; // primeiro dia do ciclo (A)
  const CHAVE_FOCO = 'nexus.hoje.foco.v1';
  const MS_DIA = 86400000;
  const $ = (s) => document.querySelector(s);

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
  function cartao(href, cor, rotulo, titulo, detalhe, sticker) {
    const a = el('a', { class: 'card', href },
      el('div', { class: 'rotulo', text: rotulo }),
      el('div', { class: 'titulo', text: titulo }),
      detalhe ? el('div', { class: 'detalhe', text: detalhe }) : null);
    a.style.setProperty('--c', cor);
    if (sticker) a.append(el('span', { class: 'sticker', text: sticker }));
    return a;
  }

  let hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  let hojeISO = hoje.toLocaleDateString('en-CA');
  let editandoFoco = false;

  function diasDesde(referencia) {
    return Math.round((hoje - new Date(referencia + 'T00:00:00')) / MS_DIA);
  }
  function ehPlantao() {
    return ((diasDesde(PLANTAO_REFERENCIA) % 2) + 2) % 2 === 0;
  }
  function treinoDoDia() {
    const pos = ((diasDesde(TREINO_A_REFERENCIA) % 4) + 4) % 4;
    return ['A', 'B', 'C', null][pos]; // null = descanso do ciclo
  }

  /* ---------- Escala ---------- */
  function escala(plantao) {
    return cartao('./calendario/', plantao ? '255,159,10' : '48,209,88', 'Dia',
      plantao ? 'Plantão' : 'Folga',
      plantao ? 'Plantão 10:00–22:00 · amanhã é folga.' : 'Sem pressa. Um passo de cada vez.',
      plantao ? 'PLANTÃO' : 'FOLGA');
  }

  /* ---------- Treino ---------- */
  function treino(plantao) {
    const letra = treinoDoDia();
    if (!letra) {
      return cartao('./treinos/', '151,202,100', 'Treinos', 'Descanso',
        plantao ? 'Descanso do ciclo. Plantão 10:00–22:00.' : 'Descanso do ciclo. Amanhã volta o A.');
    }
    const hora = plantao ? '07:30' : '08:00';
    const detalhe = plantao
      ? 'Smart Fit Imirim · sair da academia 09:00 · plantão 10:00–22:00'
      : 'Smart Fit Imirim';
    return cartao('./treinos/', '151,202,100', 'Treinos', `Treino ${letra} · ${hora}`, detalhe);
  }

  /* ---------- Foco do dia (editável) ---------- */
  function lerFoco() {
    try {
      const d = JSON.parse(localStorage.getItem(CHAVE_FOCO));
      return d && d.data === hojeISO && typeof d.texto === 'string' ? d.texto : '';
    } catch (e) { return ''; }
  }
  function foco() {
    const texto = lerFoco();
    const card = el('section', { class: 'card foco-card', 'aria-label': 'Foco do dia' });
    card.style.setProperty('--c', '151,202,100');
    card.append(el('div', { class: 'rotulo', text: 'Foco do dia' }));

    if (!editandoFoco) {
      card.append(el('div', { class: 'titulo foco-texto', text: texto || 'Nenhum foco definido.' }));
      const btn = el('button', { type: 'button', class: 'foco-btn', text: texto ? 'Editar foco' : 'Definir foco' });
      btn.addEventListener('click', () => { editandoFoco = true; render(true); });
      card.append(btn);
      return card;
    }

    const campo = el('input', {
      class: 'foco-campo', type: 'text', maxlength: '120',
      placeholder: 'Ex.: preparar pra chegada da mãe', 'aria-label': 'Texto do foco do dia',
    });
    campo.value = texto;
    const salvar = el('button', { type: 'button', class: 'foco-btn foco-salvar', text: 'Salvar' });
    const cancelar = el('button', { type: 'button', class: 'foco-btn', text: 'Cancelar' });
    const fechar = () => { editandoFoco = false; render(true); };
    salvar.addEventListener('click', () => {
      try {
        localStorage.setItem(CHAVE_FOCO, JSON.stringify({ data: hojeISO, texto: campo.value.trim() }));
      } catch (e) { /* sem espaço: mantém o texto na tela */ }
      fechar();
    });
    cancelar.addEventListener('click', fechar);
    campo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') salvar.click();
      if (e.key === 'Escape') fechar();
    });
    card.append(campo, el('div', { class: 'foco-acoes' }, salvar, cancelar));
    requestAnimationFrame(() => campo.focus());
    return card;
  }

  /* ---------- Montagem + atualização ---------- */
  function render(forcar) {
    const agora = new Date(); agora.setHours(0, 0, 0, 0);
    const virouDia = agora.getTime() !== hoje.getTime();
    hoje = agora;
    hojeISO = hoje.toLocaleDateString('en-CA');
    if (editandoFoco && !virouDia && !forcar) return; // não apagar o que ele está digitando
    if (virouDia) editandoFoco = false;
    const diaSemana = hoje.toLocaleDateString('pt-BR', { weekday: 'long' });
    const dd = String(hoje.getDate()).padStart(2, '0');
    const mm = String(hoje.getMonth() + 1).padStart(2, '0');
    $('#data-hoje').textContent = `${diaSemana[0].toUpperCase()}${diaSemana.slice(1)}, ${dd}/${mm}`;
    const plantao = ehPlantao();
    $('#resumo').textContent = plantao
      ? (treinoDoDia() ? 'Sair da academia 09:00 · Plantão 10:00–22:00' : 'Plantão 10:00–22:00')
      : 'No seu ritmo. O resto está nas abas, quando você quiser.';
    $('#cards').replaceChildren(escala(plantao), treino(plantao), foco());
  }
  render();
  setInterval(render, 30000); // vira o dia sem recarregar
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  window.addEventListener('focus', render);
  window.addEventListener('pageshow', render);
  window.addEventListener('nexus:aba', (e) => { if (e.detail === 'hoje') render(); });
})();
