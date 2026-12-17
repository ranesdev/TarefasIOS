{
/* Shell etapa 2: document/window limitados a raiz do modulo (ver js/raiz.js) */
const document = globalThis.NexusRaiz.documento();
const window = globalThis.NexusRaiz.janela();
(function () {
  'use strict';
  const { $, el, svgCheck, num, txt, uid, toast, abrir, fechar, anel, backup } = App;
  const KEY = 'mercado.v1';
  const COR = { Hortifruti: '52,199,89', Mercearia: '255,149,0', Carnes: '255,59,48', 'Laticínios': '90,200,250', Padaria: '255,204,0', Bebidas: '0,122,255', Limpeza: '175,82,222', Outros: '142,142,147' };
  const CATS = Object.keys(COR);

  function sanItem(i) {
    if (!i || typeof i !== 'object') return null;
    const nome = txt(i.nome, 60); if (!nome) return null;
    // preco/cat/orc antigos são preservados nos dados, só saíram da interface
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
  const fmtq = (q) => Number.isInteger(q) ? String(q) : q.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const fmtIn = (n) => n ? String(n).replace('.', ',') : '';

  function card(i) {
    const c = el('div', { class: 'card' + (i.ok ? ' done' : '') });
    c.style.setProperty('--c', COR[i.cat] || COR.Outros);
    c.append(el('div', { class: 'card-main', 'data-act': 'marca', 'data-id': i.id },
      el('button', { class: 'check', type: 'button', 'data-act': 'marca', 'data-id': i.id, 'aria-pressed': String(i.ok), 'aria-label': 'Marcar ' + i.nome + ' como pego' }, el('span', { class: 'check-circle' }, svgCheck())),
      el('div', { class: 'card-body' },
        el('div', { class: 'card-title' }, el('span', { class: 't', text: i.nome })),
        i.qtd !== 1 ? el('div', { class: 'card-meta' }, el('span', { class: 'badge gray', text: '× ' + fmtq(i.qtd) })) : null),
      el('button', { class: 'sub-del', type: 'button', 'data-act': 'edit', 'data-id': i.id, 'aria-label': 'Editar ' + i.nome, text: '✎' }),
      el('button', { class: 'sub-del', type: 'button', 'data-act': 'del', 'data-id': i.id, 'aria-label': 'Excluir ' + i.nome, text: '✕' })));
    return c;
  }

  function render() {
    const pend = S.itens.filter((i) => !i.ok), pegos = S.itens.filter((i) => i.ok);
    const L = $('#lista');
    L.replaceChildren();
    [...pend].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).forEach((i) => L.append(card(i)));
    if (pegos.length) {
      L.append(el('p', { class: 'secao-titulo', text: 'Pegos' }));
      [...pegos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).forEach((i) => L.append(card(i)));
    }
    $('#empty-lista').hidden = S.itens.length > 0;
    $('#toolbar-pegos').hidden = pegos.length === 0;
    $('#resumo').textContent = !S.itens.length ? 'Nada na lista'
      : pend.length ? `${pend.length} ${pend.length === 1 ? 'item' : 'itens'} para pegar`
      : 'Tudo pego';
    rapidos();
    anel(S.itens.length ? pegos.length / S.itens.length : 0,
      S.itens.length ? `Pegos: ${pegos.length} de ${S.itens.length}` : 'Lista vazia', false);
    $('#ring-label').textContent = `${pegos.length}/${S.itens.length}`;
  }

  const BASE = ['Arroz', 'Feijão', 'Macarrão', 'Açúcar', 'Café', 'Óleo', 'Sal', 'Ovos', 'Leite', 'Queijo', 'Iogurte', 'Manteiga', 'Pão', 'Frango', 'Carne moída', 'Banana', 'Tomate', 'Cebola', 'Batata', 'Alface', 'Água', 'Suco', 'Detergente', 'Papel higiênico', 'Sabão em pó', 'Sabonete', 'Creme dental'];
  function rapidos() {
    const naLista = new Set(S.itens.filter((i) => !i.ok).map((i) => i.nome.toLowerCase()));
    const conhecidos = new Set(S.hist.map((h) => h.nome.toLowerCase()));
    const todos = [...S.hist.map((h) => h.nome), ...BASE.filter((b) => !conhecidos.has(b.toLowerCase()))];
    $('#rapidos').replaceChildren(...todos.filter((n) => !naLista.has(n.toLowerCase())).slice(0, 30).map((n) => {
      const b = el('button', { type: 'button', class: 'sug-chip', text: n });
      b.addEventListener('click', () => {
        const it = sanItem({ nome: n, qtd: 1 });
        S.itens.push(it); lembrar(it); salvar(); render(); sugestoes(); toast(n + ' adicionado');
      });
      return b;
    }));
  }

  function lembrar(it) {
    const k = it.nome.toLowerCase();
    S.hist = [{ nome: it.nome, cat: it.cat || 'Outros', preco: it.preco || 0 }, ...S.hist.filter((h) => h.nome.toLowerCase() !== k)].slice(0, 300);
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
    toast(`${fora.length} pego${fora.length > 1 ? 's' : ''} removido${fora.length > 1 ? 's' : ''}`, 'Desfazer', () => { S.itens.push(...fora); salvar(); render(); });
  });

  let editId = null;
  function abrirItem(it) {
    editId = it ? it.id : null;
    $('#i-titulo').textContent = it ? 'Editar item' : 'Novo item'; $('#i-salvar').textContent = it ? 'Salvar' : 'Adicionar';
    $('#i-nome').value = it ? it.nome : ''; $('#i-qtd').value = it ? fmtIn(it.qtd) : '1';
    $('#bloco-rapido').hidden = !!it;
    abrir('ov-item'); if (!it) setTimeout(() => $('#i-nome').focus(), 360);
  }
  $('#fab').addEventListener('click', () => abrirItem(null));
  $('#i-fechar').addEventListener('click', () => { fechar('ov-item'); document.activeElement.blur(); });
  $('#f-item').addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = txt($('#i-nome').value, 60);
    if (!nome) { $('#i-nome').focus(); return; }
    const dados = { nome, qtd: num($('#i-qtd').value) || 1 };
    if (editId) {
      const it = S.itens.find((x) => x.id === editId);
      if (it) Object.assign(it, sanItem(Object.assign({}, it, dados)));
      lembrar(it || dados); salvar(); render(); sugestoes(); fechar('ov-item'); document.activeElement.blur(); toast('Item atualizado'); return;
    }
    const it = sanItem(dados);
    S.itens.push(it); lembrar(it); salvar(); render(); sugestoes();
    $('#i-nome').value = ''; $('#i-qtd').value = '1'; $('#i-nome').focus();
    toast(nome + ' adicionado');
  });

  backup(() => S, (o) => {
    if (!o || typeof o !== 'object' || !Array.isArray(o.itens)) return false;
    S = normalizar(o); salvar(); render(); sugestoes(); return true;
  });

  $('#data-hoje').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  sugestoes(); render();
})();
}
