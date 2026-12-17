{
/* Shell etapa 2: document/window limitados a raiz do modulo (ver js/raiz.js) */
const document = globalThis.NexusRaiz.documento();
const window = globalThis.NexusRaiz.janela();
/* Calendário — escala 12x36 + prazos das tarefas (somente leitura) */
(() => {
  'use strict';
  const FOLGA_REFERENCIA = '2026-12-16'; // mesma referência da tela Hoje
  const MS_DIA = 86400000;
  const $ = (s) => document.querySelector(s);
  const iso = (d) => d.toLocaleDateString('en-CA');
  const ref = new Date(FOLGA_REFERENCIA + 'T00:00:00');
  const ehFolga = (d) => ((Math.round((d - ref) / MS_DIA) % 2) + 2) % 2 === 0;

  let prazos = {};
  function lerPrazos() {
    let tarefas = [];
    try { const t = JSON.parse(localStorage.getItem('tarefas-ios.v2')); if (Array.isArray(t)) tarefas = t; } catch (e) { /* sem dados */ }
    prazos = {};
    tarefas.filter((t) => t && t.status !== 'concluido' && t.prazo)
      .forEach((t) => { (prazos[t.prazo] = prazos[t.prazo] || []).push(t.titulo || 'Tarefa'); });
  }
  lerPrazos();

  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  let cursor = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  let selecionado = new Date(hoje);

  function detalhe() {
    const d = selecionado;
    const caixa = $('#dia');
    caixa.replaceChildren();
    const h = document.createElement('h3');
    h.textContent = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    const p = document.createElement('p');
    p.textContent = ehFolga(d) ? 'Folga na escala 12x36.' : 'Dia de trabalho na escala 12x36.';
    caixa.append(h, p);
    const lista = prazos[iso(d)] || [];
    if (lista.length) {
      const ul = document.createElement('ul');
      lista.forEach((titulo) => { const li = document.createElement('li'); li.textContent = titulo; ul.append(li); });
      const rot = document.createElement('p'); rot.textContent = 'Prazos neste dia:';
      caixa.append(rot, ul);
    }
  }

  function render() {
    $('#mes-nome').textContent = cursor.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    const grade = $('#grade');
    grade.replaceChildren();
    const inicio = new Date(cursor);
    inicio.setDate(1 - cursor.getDay());
    for (let i = 0; i < 42; i++) {
      const d = new Date(inicio); d.setDate(inicio.getDate() + i);
      const cel = document.createElement('button');
      cel.type = 'button';
      cel.className = 'cel' + (d.getMonth() !== cursor.getMonth() ? ' fora' : '')
        + (iso(d) === iso(hoje) ? ' hoje' : '') + (iso(d) === iso(selecionado) ? ' sel' : '');
      cel.textContent = String(d.getDate());
      const marcas = document.createElement('span'); marcas.className = 'marcas';
      const p1 = document.createElement('span'); p1.className = 'ponto ' + (ehFolga(d) ? 'folga' : 'trabalho');
      marcas.append(p1);
      if (prazos[iso(d)]) { const p2 = document.createElement('span'); p2.className = 'ponto prazo'; marcas.append(p2); }
      cel.append(marcas);
      cel.addEventListener('click', () => { selecionado = new Date(d); render(); });
      grade.append(cel);
    }
    detalhe();
  }

  $('#ant').addEventListener('click', () => { cursor.setMonth(cursor.getMonth() - 1); render(); });
  $('#prox').addEventListener('click', () => { cursor.setMonth(cursor.getMonth() + 1); render(); });
  /* No shell o voltar fica visivel e aponta para a aba Hoje (#hoje);
     o shell tambem intercepta o clique. Na pagina direta vale o ../#hoje. */
  if (globalThis.NexusRaiz.emShell()) { const v = document.querySelector('.voltar'); if (v) v.setAttribute('href', '#hoje'); }
  globalThis.addEventListener('nexus:aba', (e) => { if (e.detail === 'calendario') { lerPrazos(); render(); } });
  render();
})();
}
