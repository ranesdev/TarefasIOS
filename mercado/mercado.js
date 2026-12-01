(function () {
  'use strict';
  const { $, el, svgCheck, brl, num, txt, uid, toast, abrir, fechar, tabs, anel, backup } = App;
  const KEY = 'mercado.v1';
  const COR = { Hortifruti: '52,199,89', Mercearia: '255,149,0', Carnes: '255,59,48', 'Laticínios': '90,200,250', Padaria: '255,204,0', Bebidas: '0,122,255', Limpeza: '175,82,222', Outros: '142,142,147' };
  const CATS = Object.keys(COR);

  function sanItem(i) {
    if (!i || typeof i !== 'object') return null;
    const nome = txt(i.nome, 60); if (!nome) return null;
    return { id: txt(i.id, 20) || uid(), nome, qtd: Math.min(num(i.qtd) || 1, 999), preco: num(i.preco), cat: CATS.includes(i.cat) ? i.cat : 'Outros', ok: i.ok === true };
  }
  function normalizar(d) {
    d = d && typeof d === 'object' ? d : {};
    const hist = [], vistos = new Set();
    for (const h of Array.isArray(d.hist) ? d.hist : []) {
      const n = sanItem(h);
      if (n && hist.length < 300 && !vistos.has(n.nome.toLowerCase())) { vistos.add(n.nome.toLowerCase()); hist.push({ nome: n.nome, cat: n.cat, preco: n.preco }); }
    }
    return { orc: num(d.orc), itens: (Array.isArray(d.itens) ? d.itens : []).slice(0, 500).map(sanItem).filter(Boolean), hist };
  }
  let S;
  try { S = normalizar(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = normalizar(null); }
  const salvar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignora */ } };

  const sub = (i) => i.qtd * i.preco;
  const fmtq = (q) => Number.isInteger(q) ? String(q) : q.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const fmtIn = (n) => n ? String(n).replace('.', ',') : '';

  function card(i, comCat) {
    const c = el('div', { class: 'card' + (i.ok ? ' done' : '') });
    c.style.setProperty('--c', COR[i.cat]);
    c.append(el('div', { class: 'card-main', 'data-act': 'marca', 'data-id': i.id },
      el('button', { class: 'check', type: 'button', 'data-act': 'marca', 'data-id': i.id, 'aria-pressed': String(i.ok), 'aria-label': 'Marcar ' + i.nome }, el('span', { class: 'check-circle' }, svgCheck())),
      el('div', { class: 'card-body' },
        el('div', { class: 'card-title' }, el('span', { class: 't', text: i.nome })),
        el('div', { class: 'card-meta' }, comCat ? el('span', { class: 'tag', text: i.cat }) : null, el('span', { class: 'badge gray', text: `${fmtq(i.qtd)} × ${i.preco ? brl(i.preco) : 'sem preço'}` }))),
      el('div', { class: 'valor-col' }, i.preco ? el('strong', { text: brl(sub(i)) }) : null),
      el('button', { class: 'sub-del', type: 'button', 'data-act': 'edit', 'data-id': i.id, 'aria-label': 'Editar ' + i.nome, text: '✎' }),
      el('button', { class: 'sub-del', type: 'button', 'data-act': 'del', 'data-id': i.id, 'aria-label': 'Excluir ' + i.nome, text: '✕' })));
    return c;
  }

  function render() {
    const pend = S.itens.filter((i) => !i.ok), feitos = S.itens.filter((i) => i.ok);
    const A = $('#lista-pegar'), B = $('#lista-carrinho');
    A.replaceChildren(); B.replaceChildren();
    for (const c of CATS) { const g = pend.filter((i) => i.cat === c).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); if (g.length) { A.append(el('p', { class: 'secao-titulo', text: c })); g.forEach((i) => A.append(card(i, false))); } }
    [...feitos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).forEach((i) => B.append(card(i, true)));
    $('#empty-pegar').hidden = pend.length > 0; $('#empty-carrinho').hidden = feitos.length > 0; $('#toolbar-carrinho').hidden = feitos.length === 0;
    $('#count-pegar').textContent = String(pend.length); $('#count-carrinho').textContent = String(feitos.length);

    const prev = S.itens.reduce((a, i) => a + sub(i), 0), car = feitos.reduce((a, i) => a + sub(i), 0);
    $('#resumo').textContent = S.itens.length ? `${S.itens.length} ${S.itens.length === 1 ? 'item' : 'itens'} · previsto ${brl(prev)}` : 'Nada na lista';
    const base = S.orc || prev, estourou = !!S.orc && car > S.orc;
    $('#bar b').style.width = (base ? Math.min(100, car / base * 100) : 0) + '%';
    $('#bar').classList.toggle('over', estourou);
    $('#orc-txt').textContent = S.orc
      ? `No carrinho ${brl(car)} · ${estourou ? 'estourou ' + brl(car - S.orc) : 'resta ' + brl(S.orc - car)}`
      : `No carrinho ${brl(car)} de ${brl(prev)} previstos`;
    rapidos();
    anel(base ? car / base : null, base ? `Carrinho: ${Math.round(car / base * 100)}% ${S.orc ? 'do orçamento' : 'da lista'}` : 'Sem valores ainda', estourou);
  }

  // Sugestões de adição rápida: seus itens mais recentes + uma lista básica
  const BASE = [['Arroz', 'Mercearia'], ['Feijão', 'Mercearia'], ['Macarrão', 'Mercearia'], ['Açúcar', 'Mercearia'], ['Café', 'Mercearia'], ['Óleo', 'Mercearia'], ['Sal', 'Mercearia'], ['Ovos', 'Mercearia'],
    ['Leite', 'Laticínios'], ['Queijo', 'Laticínios'], ['Iogurte', 'Laticínios'], ['Manteiga', 'Laticínios'], ['Pão', 'Padaria'], ['Frango', 'Carnes'], ['Carne moída', 'Carnes'],
    ['Banana', 'Hortifruti'], ['Tomate', 'Hortifruti'], ['Cebola', 'Hortifruti'], ['Batata', 'Hortifruti'], ['Alface', 'Hortifruti'], ['Água', 'Bebidas'], ['Suco', 'Bebidas'],
    ['Detergente', 'Limpeza'], ['Papel higiênico', 'Limpeza'], ['Sabão em pó', 'Limpeza'], ['Sabonete', 'Outros'], ['Creme dental', 'Outros']];
  function rapidos() {
    const naLista = new Set(S.itens.filter((i) => !i.ok).map((i) => i.nome.toLowerCase()));
    const conhecidos = new Set(S.hist.map((h) => h.nome.toLowerCase()));
    const todos = [...S.hist.map((h) => [h.nome, h.cat, h.preco]), ...BASE.filter((b) => !conhecidos.has(b[0].toLowerCase())).map((b) => [b[0], b[1], 0])];
    $('#rapidos').replaceChildren(...todos.filter((x) => !naLista.has(x[0].toLowerCase())).slice(0, 30).map(([n, c, p]) => {
      const b = el('button', { type: 'button', class: 'sug-chip', text: n });
      b.addEventListener('click', () => {
        const it = sanItem({ nome: n, qtd: 1, preco: p, cat: c });
        S.itens.push(it); lembrar(it); salvar(); render(); sugestoes(); toast(n + ' adicionado');
      });
      return b;
    }));
  }

  function lembrar(it) {
    const k = it.nome.toLowerCase();
    S.hist = [{ nome: it.nome, cat: it.cat, preco: it.preco }, ...S.hist.filter((h) => h.nome.toLowerCase() !== k)].slice(0, 300);
  }
  const sugestoes = () => $('#sugestoes').replaceChildren(...S.hist.map((h) => el('option', { value: h.nome })));

  $('#viewport').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.getAttribute('data-id'), idx = S.itens.findIndex((i) => i.id === id), act = b.getAttribute('data-act');
    if (act === 'edit' && idx >= 0) abrirItem(S.itens[idx]);
    else if (act === 'marca' && idx >= 0) { S.itens[idx].ok = !S.itens[idx].ok; salvar(); render(); }
    else if (act === 'del' && idx >= 0) {
      const [it] = S.itens.splice(idx, 1); salvar(); render();
      toast('Item removido', 'Desfazer', () => { S.itens.splice(Math.min(idx, S.itens.length), 0, it); salvar(); render(); });
    }
  });
  $('#btn-limpar').addEventListener('click', () => {
    const fora = S.itens.filter((i) => i.ok); if (!fora.length) return;
    S.itens = S.itens.filter((i) => !i.ok); salvar(); render();
    toast(`${fora.length} removido${fora.length > 1 ? 's' : ''}`, 'Desfazer', () => { S.itens.push(...fora); salvar(); render(); });
  });

  $('#i-cat').replaceChildren(...CATS.map((c) => el('option', { value: c, text: c })));
  let editId = null;
  function abrirItem(it) {
    editId = it ? it.id : null;
    $('#i-titulo').textContent = it ? 'Editar item' : 'Novo item'; $('#i-salvar').textContent = it ? 'Salvar' : 'Adicionar';
    $('#i-nome').value = it ? it.nome : ''; $('#i-qtd').value = it ? fmtIn(it.qtd) : '1'; $('#i-preco').value = it ? fmtIn(it.preco) : ''; $('#i-cat').value = it ? it.cat : CATS[0];
    $('#bloco-rapido').hidden = !!it;
    abrir('ov-item'); if (!it) setTimeout(() => $('#i-nome').focus(), 360);
  }
  $('#fab').addEventListener('click', () => abrirItem(null));
  $('#i-fechar').addEventListener('click', () => { fechar('ov-item'); document.activeElement.blur(); });
  $('#i-nome').addEventListener('input', () => {
    const h = S.hist.find((x) => x.nome.toLowerCase() === $('#i-nome').value.trim().toLowerCase());
    if (h) { $('#i-cat').value = h.cat; if (!$('#i-preco').value && h.preco) $('#i-preco').value = fmtIn(h.preco); }
  });
  $('#f-item').addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = txt($('#i-nome').value, 60);
    if (!nome) { $('#i-nome').focus(); return; }
    const dados = { nome, qtd: num($('#i-qtd').value) || 1, preco: num($('#i-preco').value), cat: $('#i-cat').value };
    if (editId) {
      const it = S.itens.find((x) => x.id === editId);
      if (it) Object.assign(it, sanItem(Object.assign({}, it, dados)));
      lembrar(it || dados); salvar(); render(); sugestoes(); fechar('ov-item'); document.activeElement.blur(); toast('Item atualizado'); return;
    }
    const it = sanItem(dados);
    S.itens.push(it); lembrar(it); salvar(); render(); sugestoes();
    $('#i-nome').value = ''; $('#i-preco').value = ''; $('#i-qtd').value = '1'; $('#i-nome').focus();
    toast(nome + ' adicionado');
  });

  $('#orc').addEventListener('change', () => { S.orc = num($('#orc').value); $('#orc').value = fmtIn(S.orc); salvar(); render(); });
  backup(() => S, (o) => {
    if (!o || typeof o !== 'object' || !Array.isArray(o.itens)) return false;
    S = normalizar(o); salvar(); $('#orc').value = fmtIn(S.orc); render(); sugestoes(); return true;
  });

  tabs(2);
  $('#data-hoje').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#orc').value = fmtIn(S.orc); sugestoes(); render();
})();
