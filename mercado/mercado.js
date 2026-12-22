{
/* Shell etapa 2: document/window limitados a raiz do modulo (ver js/raiz.js) */
const document = globalThis.NexusRaiz.documento();
const window = globalThis.NexusRaiz.janela();
(function () {
  'use strict';
  const { $, el, svgCheck, num, txt, uid, toast, abrir, fechar, anel, backup } = App;
  const KEY = 'mercado.v1';
  /* Ordem da rota: chave nova, porque o normalizador de mercado.v1 não
     preserva campo desconhecido no objeto raiz. Array de categorias. */
  const KEY_ORDEM = 'nexus.mercado.ordem.v1';
  const JANELA = 5;
  const CATS = ['Hortifruti', 'Mercearia', 'Carnes', 'Laticínios', 'Padaria', 'Bebidas', 'Limpeza', 'Outros'];
  const SEM_CAT = 'Lista'; // categoria neutra de exibição; nunca gravada no item

  /* ---------- dados: preservar tudo, sanear só o necessário ----------
     preco/cat/orc saíram da interface, mas são dado guardado de propósito:
     nenhum campo do objeto, de item ou de hist é apagado na escrita. */
  function sanItem(i) {
    if (!i || typeof i !== 'object' || Array.isArray(i)) return null;
    const nome = txt(i.nome, 60); if (!nome) return null;
    const o = Object.assign({}, i); // campos extras sobrevivem
    o.id = txt(i.id, 20) || uid();
    o.nome = nome;
    o.qtd = Math.min(num(i.qtd) || 1, 999);
    o.ok = i.ok === true;
    if ('preco' in o) o.preco = num(i.preco);
    if ('cat' in o) {
      const c = txt(i.cat, 40);
      if (c) o.cat = c; else delete o.cat; // sem categoria: não inventar uma
    }
    return o;
  }
  function sanHist(h) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) return null;
    const nome = txt(h.nome, 60); if (!nome) return null;
    const o = Object.assign({}, h);
    o.nome = nome;
    if ('preco' in o) o.preco = num(h.preco);
    if ('cat' in o) {
      const c = txt(h.cat, 40);
      if (c) o.cat = c; else delete o.cat;
    }
    return o;
  }
  function normalizar(d) {
    const base = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const o = Object.assign({}, base); // orc e qualquer campo raiz sobrevivem
    if ('orc' in o) o.orc = num(base.orc);
    const ids = new Set();
    o.itens = (Array.isArray(base.itens) ? base.itens : []).slice(0, 500).map(sanItem).filter(Boolean)
      .map((it) => { // id repetido quebraria marcar/editar: só o repetido ganha id novo
        if (ids.has(it.id)) it.id = uid();
        ids.add(it.id);
        return it;
      });
    const hist = [], vistos = new Set();
    for (const h of Array.isArray(base.hist) ? base.hist : []) {
      const n = sanHist(h);
      if (n && hist.length < 300 && !vistos.has(n.nome.toLowerCase())) { vistos.add(n.nome.toLowerCase()); hist.push(n); }
    }
    o.hist = hist;
    return o;
  }
  let S;
  try { S = normalizar(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = normalizar(null); }
  const salvar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignora */ } };

  let ordem = [];
  try {
    const lida = JSON.parse(localStorage.getItem(KEY_ORDEM));
    if (Array.isArray(lida)) ordem = lida.filter((c) => typeof c === 'string' && txt(c, 40)).map((c) => txt(c, 40));
  } catch (e) { ordem = []; }
  const salvarOrdem = () => { try { localStorage.setItem(KEY_ORDEM, JSON.stringify(ordem)); } catch (e) { /* ignora */ } };

  const fmtq = (q) => Number.isInteger(q) ? String(q) : q.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const fmtIn = (n) => n ? String(n).replace('.', ',') : '';
  const catDe = (i) => (typeof i.cat === 'string' && txt(i.cat, 40)) ? txt(i.cat, 40) : SEM_CAT;
  const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');
  const escSel = (s) => (globalThis.CSS && CSS.escape) ? CSS.escape(s) : String(s).replace(/(["\\])/g, '\\$1');
  const reduzMovimento = () => !!(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- estado da tela (não grava em mercado.v1) ---------- */
  let filtro = 'todos'; // todos | faltam | pegos
  let ordenando = false;
  const expandidos = new Set();
  const timersSaida = new Map(); // id -> timer do risco/saída
  let formAberto = null; // {cat, nome, qtd, foco} preservado entre renders

  function categorias() {
    const presentes = [...new Set(S.itens.map(catDe))];
    const rank = (c) => {
      const o = ordem.indexOf(c);
      if (o >= 0) return o;
      const k = CATS.indexOf(c);
      if (k >= 0) return 100 + k;
      return c === SEM_CAT ? 300 : 200;
    };
    return presentes.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'pt-BR'));
  }
  const itensDa = (cat) => S.itens.filter((i) => catDe(i) === cat).sort(porNome);

  /* ---------- desfazer (~8s, acima da tab bar, sem cobrir o fim) ---------- */
  let undoFn = null, undoT = 0;
  function mostraDesfazer(msg, fn) {
    clearTimeout(undoT); undoFn = fn;
    $('#desfazer-txt').textContent = msg;
    $('#desfazer').hidden = false;
    $('#app').classList.add('com-desfazer'); // painel ganha respiro no fim
    undoT = setTimeout(escondeDesfazer, 8000);
  }
  function escondeDesfazer() {
    clearTimeout(undoT); undoFn = null;
    $('#desfazer').hidden = true;
    $('#app').classList.remove('com-desfazer');
  }
  $('#desfazer-btn').addEventListener('click', () => {
    const f = undoFn; escondeDesfazer(); if (f) f();
  });

  /* ---------- linha do item ---------- */
  function linha(i) {
    const row = el('div', { class: 'mrow' + (i.ok ? ' done' : ''), 'data-id': i.id },
      el('button', {
        class: 'check', type: 'button', 'data-act': 'marca', 'data-id': i.id,
        'aria-pressed': String(i.ok),
        'aria-label': (i.ok ? 'Devolver ' : 'Marcar ') + i.nome + (i.ok ? ' para a lista' : ' como pego')
      }, el('span', { class: 'check-circle' }, svgCheck())),
      el('div', { class: 'mrow-body', 'data-act': 'marca', 'data-id': i.id },
        el('span', { class: 'm-nome', text: i.nome }),
        i.qtd !== 1 ? el('span', { class: 'badge gray', text: '× ' + fmtq(i.qtd) }) : null),
      el('button', { class: 'sub-del', type: 'button', 'data-act': 'edit', 'data-id': i.id, 'aria-label': 'Editar ' + i.nome, text: '✎' }),
      el('button', { class: 'sub-del', type: 'button', 'data-act': 'del', 'data-id': i.id, 'aria-label': 'Excluir ' + i.nome, text: '✕' }));
    return row;
  }

  function formAdicionar(cat) {
    const nome = el('input', {
      type: 'text', class: 'm-add-nome', list: 'sugestoes', maxlength: '60',
      placeholder: 'nome do item', autocomplete: 'off', enterkeyhint: 'done',
      'aria-label': 'Nome do item novo em ' + cat
    });
    const qtd = el('input', {
      type: 'text', class: 'm-add-qtd', inputmode: 'decimal', maxlength: '6',
      placeholder: 'qtd', autocomplete: 'off', 'aria-label': 'Quantidade (opcional)'
    });
    const form = el('form', { class: 'm-add-form', 'data-cat': cat, novalidate: true },
      nome, qtd,
      el('button', { class: 'm-add-ok', type: 'submit', text: 'adicionar' }),
      el('button', { class: 'm-add-fechar', type: 'button', 'data-act': 'fecha-add', text: 'fechar' }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (adicionar(nome.value, qtd.value, cat)) {
        formAberto = { cat, nome: '', qtd: '', foco: true, limpar: true }; // fica aberto pro próximo
        render();
      } else {
        nome.classList.add('erro'); nome.setAttribute('aria-invalid', 'true'); nome.select();
      }
    });
    nome.addEventListener('input', () => { nome.classList.remove('erro'); nome.removeAttribute('aria-invalid'); });
    return form;
  }

  function blocoCategoria(cat, indice, totalCats) {
    const itens = itensDa(cat);
    const faltam = itens.filter((i) => !i.ok);
    const pegosCat = itens.length - faltam.length;
    const expandido = expandidos.has(cat);
    let visiveis;
    if (filtro === 'pegos') visiveis = itens.filter((i) => i.ok);
    else if (filtro === 'faltam') visiveis = faltam;
    else visiveis = expandido ? faltam : faltam.slice(0, JANELA);

    const head = el('div', { class: 'mcat-head' },
      el('h2', { class: 'mcat-nome' }, el('span', { class: 't', text: cat })),
      el('span', { class: 'count' + (faltam.length === 0 && itens.length ? ' full' : ''), text: pegosCat + '/' + itens.length }),
      ordenando ? el('span', { class: 'm-mover' },
        el('button', { type: 'button', 'data-act': 'sobe', 'data-cat': cat, disabled: indice === 0, 'aria-label': 'Subir ' + cat + ' na rota', text: '▲' }),
        el('button', { type: 'button', 'data-act': 'desce', 'data-cat': cat, disabled: indice === totalCats - 1, 'aria-label': 'Descer ' + cat + ' na rota', text: '▼' })) : null);

    const bloco = el('section', { class: 'mcat', 'data-cat': cat }, head);
    const rows = el('div', { class: 'mrows' });
    visiveis.forEach((i) => rows.append(linha(i)));
    bloco.append(rows);

    if (filtro === 'todos' && faltam.length === 0 && itens.length) {
      bloco.append(el('p', { class: 'm-vazio-cat', text: 'Tudo pego nesta categoria.' }));
    }
    if (filtro === 'todos' && (faltam.length > JANELA)) {
      bloco.append(el('button', {
        class: 'm-mais', type: 'button', 'data-act': 'mais', 'data-cat': cat,
        'aria-expanded': String(expandido), text: expandido ? 'ver menos' : 'ver mais'
      }));
    }
    if (filtro !== 'pegos' && !ordenando) {
      const aberto = formAberto && formAberto.cat === cat;
      if (aberto) bloco.append(formAdicionar(cat));
      else bloco.append(el('button', {
        class: 'm-add-btn', type: 'button', 'data-act': 'abre-add', 'data-cat': cat,
        'aria-label': 'Adicionar item em ' + cat
      }, el('span', { class: 'sinal', text: '+ ' }), el('span', { text: 'adicionar' })));
    }
    return { bloco, visiveis: visiveis.length };
  }

  function capturarForm() {
    const form = $('.m-add-form');
    // so preserva rascunho do form que ja estava aberto na mesma categoria;
    // fechar/trocar de categoria e decisao explicita, nao ressuscita
    if (!form || !formAberto || formAberto.limpar) return;
    if (form.getAttribute('data-cat') !== formAberto.cat) return;
    const nome = $('.m-add-nome', form), qtd = $('.m-add-qtd', form);
    formAberto = {
      cat: form.getAttribute('data-cat'),
      nome: nome ? nome.value : '',
      qtd: qtd ? qtd.value : '',
      foco: !!(document.activeElement && form.contains(document.activeElement))
    };
  }
  function restaurarForm() {
    if (!formAberto) return;
    const form = $('.m-add-form');
    if (!form || form.getAttribute('data-cat') !== formAberto.cat) return;
    const nome = $('.m-add-nome', form), qtd = $('.m-add-qtd', form);
    if (nome) nome.value = formAberto.nome || '';
    if (qtd) qtd.value = formAberto.qtd || '';
    if (formAberto.foco && nome) nome.focus();
    delete formAberto.limpar;
  }

  function atualizarContagens() {
    const total = S.itens.length;
    const pegos = S.itens.filter((i) => i.ok).length;
    const faltam = total - pegos;
    const totalEl = $('#m-total');
    totalEl.replaceChildren(
      el('b', { text: pegos + '/' + total }),
      el('span', { text: total === 0 ? ' · nada na lista' : faltam === 0 ? ' · compra fechada' : ' · faltam ' + faltam }));
    totalEl.classList.toggle('full', total > 0 && faltam === 0);
    document.querySelectorAll('.m-filtro').forEach((b) => {
      const on = b.getAttribute('data-filtro') === filtro;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    $('#resumo').textContent = !total ? 'Nada na lista'
      : faltam ? `${faltam} ${faltam === 1 ? 'item' : 'itens'} para pegar`
      : 'Tudo pego';
    anel(total ? pegos / total : 0, total ? `Pegos: ${pegos} de ${total}` : 'Lista vazia', false);
    $('#ring-label').textContent = `${pegos}/${total}`;
    $('#nova-wrap').hidden = pegos === 0 || ordenando;
    if (pegos === 0) fechaNova();
    $('#btn-limpar').hidden = pegos === 0 || ordenando;
    $('#ordem-btn').hidden = categorias().length < 2;
    $('#ordem-btn').textContent = ordenando ? 'pronto' : 'ordem da rota';
    $('#ordem-btn').setAttribute('aria-pressed', String(ordenando));
  }

  function render() {
    capturarForm();
    const L = $('#lista');
    L.className = 'm-lista' + (filtro !== 'todos' ? ' modo-lista' : '') + (ordenando ? ' ordenando' : '');
    L.setAttribute('data-filtro', filtro);
    L.replaceChildren();
    const cats = categorias();
    let visiveisTotal = 0;
    cats.forEach((cat, idx) => {
      const { bloco, visiveis } = blocoCategoria(cat, idx, cats.length);
      if (filtro !== 'todos' && visiveis === 0) return; // separador só onde há item
      visiveisTotal += visiveis;
      L.append(bloco);
    });
    const vl = $('#vazio-lista');
    const mostraVazio = filtro !== 'todos' && visiveisTotal === 0 && S.itens.length > 0;
    vl.textContent = filtro === 'pegos' ? 'Nada pego ainda.' : 'Nada faltando — compra fechada.';
    vl.hidden = !mostraVazio;
    $('#empty-lista').hidden = S.itens.length > 0;
    atualizarContagens();
    rapidos();
    restaurarForm();
  }

  /* ---------- chips rápidos + autocomplete (hist + base) ---------- */
  const BASE = [
    ['Arroz', 'Mercearia'], ['Feijão', 'Mercearia'], ['Macarrão', 'Mercearia'], ['Açúcar', 'Mercearia'],
    ['Café', 'Mercearia'], ['Óleo', 'Mercearia'], ['Sal', 'Mercearia'],
    ['Ovos', 'Hortifruti'], ['Banana', 'Hortifruti'], ['Tomate', 'Hortifruti'], ['Cebola', 'Hortifruti'],
    ['Batata', 'Hortifruti'], ['Alface', 'Hortifruti'],
    ['Leite', 'Laticínios'], ['Queijo', 'Laticínios'], ['Iogurte', 'Laticínios'], ['Manteiga', 'Laticínios'],
    ['Pão', 'Padaria'], ['Frango', 'Carnes'], ['Carne moída', 'Carnes'],
    ['Água', 'Bebidas'], ['Suco', 'Bebidas'],
    ['Detergente', 'Limpeza'], ['Papel higiênico', 'Limpeza'], ['Sabão em pó', 'Limpeza'],
    ['Sabonete', 'Limpeza'], ['Creme dental', 'Limpeza']
  ];
  const catSugerida = (nome) => {
    const k = nome.toLowerCase();
    const h = S.hist.find((x) => x.nome.toLowerCase() === k);
    if (h && h.cat) return h.cat;
    const b = BASE.find(([n]) => n.toLowerCase() === k);
    return b ? b[1] : null;
  };
  function lembrar(it) {
    const k = it.nome.toLowerCase();
    const anterior = S.hist.find((h) => h.nome.toLowerCase() === k) || {};
    const entrada = Object.assign({}, anterior, { nome: it.nome });
    if (it.cat) entrada.cat = it.cat;
    if ('preco' in it) entrada.preco = it.preco;
    else if (!('preco' in entrada)) entrada.preco = 0;
    S.hist = [entrada, ...S.hist.filter((h) => h.nome.toLowerCase() !== k)].slice(0, 300);
  }
  const sugestoes = () => $('#sugestoes').replaceChildren(...S.hist.map((h) => el('option', { value: h.nome })));

  function rapidos() {
    const naLista = new Set(S.itens.filter((i) => !i.ok).map((i) => i.nome.toLowerCase()));
    const conhecidos = new Set(S.hist.map((h) => h.nome.toLowerCase()));
    const todos = [...S.hist.map((h) => h.nome), ...BASE.map(([n]) => n).filter((b) => !conhecidos.has(b.toLowerCase()))];
    $('#rapidos').replaceChildren(...todos.filter((n) => !naLista.has(n.toLowerCase())).slice(0, 30).map((n) => {
      const b = el('button', { type: 'button', class: 'sug-chip', text: n });
      b.addEventListener('click', () => {
        const existente = S.itens.find((i) => i.nome.toLowerCase() === n.toLowerCase());
        if (existente) { // já pego: volta pra lista, sem duplicar
          existente.ok = false; salvar(); render(); sugestoes();
          toast(n + ' voltou pra lista');
          return;
        }
        const it = sanItem({ nome: n, qtd: 1, cat: catSugerida(n) || undefined });
        S.itens.push(it); lembrar(it); salvar(); render(); sugestoes(); toast(n + ' adicionado');
      });
      return b;
    }));
  }

  /* ---------- adicionar (inline por categoria e folha do +) ---------- */
  function adicionar(nomeBruto, qtdBruta, cat) {
    const nome = txt(nomeBruto, 60);
    if (!nome) return false;
    if (S.itens.some((i) => i.nome.toLowerCase() === nome.toLowerCase())) return false; // dedupe
    const dados = { nome, qtd: num(qtdBruta) || 1 };
    if (cat && cat !== SEM_CAT) dados.cat = cat;
    else if (!cat) { const s = catSugerida(nome); if (s) dados.cat = s; }
    // cat === SEM_CAT: fica sem categoria, onde ele digitou
    const it = sanItem(dados);
    S.itens.push(it); lembrar(it); salvar(); sugestoes();
    expandidos.add(catDe(it)); // ele vê o item que acabou de entrar
    return true;
  }

  /* ---------- marcar: risco volt ~280ms, some; tocar de novo desfaz ---------- */
  function cancelaSaida(id) {
    const t = timersSaida.get(id);
    if (t) { clearTimeout(t); timersSaida.delete(id); }
  }
  function cancelaTodasSaidas() { [...timersSaida.keys()].forEach(cancelaSaida); }

  function alternar(item, row) {
    const saindo = timersSaida.has(item.id);
    cancelaSaida(item.id); // tocar durante o risco = desfazer
    item.ok = !item.ok;
    salvar();
    const ficaNoFiltro = filtro === 'pegos' ? item.ok : !item.ok;
    if (!row || reduzMovimento() || (ficaNoFiltro && !saindo)) { render(); }
    else {
      // risca no lugar (sem remontar a lista); contagem já atualiza
      row.classList.toggle('done', item.ok);
      const btn = $('.check', row);
      if (btn) btn.setAttribute('aria-pressed', String(item.ok));
      atualizarContagens();
      if (ficaNoFiltro) { render(); }
      else {
        timersSaida.set(item.id, setTimeout(() => {
          row.style.height = row.offsetHeight + 'px';
          void row.offsetHeight;
          row.classList.add('saindo');
          timersSaida.set(item.id, setTimeout(() => {
            timersSaida.delete(item.id);
            const tinhaFoco = row.contains(document.activeElement);
            render();
            if (tinhaFoco) {
              const prox = $('.mrow .check') || $('.m-filtro.on');
              if (prox) prox.focus();
            }
          }, 320));
        }, 300));
      }
    }
    if (item.ok) {
      const id = item.id;
      mostraDesfazer('Pego · ' + item.nome, () => {
        const it = S.itens.find((x) => x.id === id);
        if (!it) return;
        cancelaSaida(id); it.ok = false; salvar(); render();
      });
    } else if (!saindo) {
      escondeDesfazer();
    }
  }

  /* ---------- nova compra / limpar pegos / ordem da rota ---------- */
  function fechaNova() {
    $('#nova-conf').hidden = true;
    $('#nova-btn').hidden = false;
  }
  $('#nova-btn').addEventListener('click', () => {
    const n = S.itens.filter((i) => i.ok).length;
    if (!n) return;
    $('#nova-txt').textContent = 'Zerar ' + n + (n === 1 ? ' pego' : ' pegos') + ' e começar a próxima compra?';
    $('#nova-btn').hidden = true;
    $('#nova-conf').hidden = false;
    $('#nova-no').focus(); // foco no fechar seguro
  });
  $('#nova-no').addEventListener('click', () => { fechaNova(); $('#nova-btn').focus(); });
  $('#nova-ok').addEventListener('click', () => {
    fechaNova();
    cancelaTodasSaidas();
    const antes = new Set(S.itens.filter((i) => i.ok).map((i) => i.id));
    S.itens.forEach((i) => { i.ok = false; });
    salvar(); render();
    mostraDesfazer('Compra zerada', () => {
      S.itens.forEach((i) => { i.ok = antes.has(i.id); });
      salvar(); render();
    });
  });
  $('#btn-limpar').addEventListener('click', () => {
    const fora = S.itens.map((it, idx) => ({ it, idx })).filter(({ it }) => it.ok);
    if (!fora.length) return;
    cancelaTodasSaidas();
    S.itens = S.itens.filter((i) => !i.ok);
    salvar(); render();
    mostraDesfazer(
      fora.length + (fora.length === 1 ? ' pego removido' : ' pegos removidos'),
      () => {
        fora.forEach(({ it, idx }) => S.itens.splice(Math.min(idx, S.itens.length), 0, it));
        salvar(); render();
      });
  });
  $('#ordem-btn').addEventListener('click', () => {
    ordenando = !ordenando;
    if (ordenando) filtro = 'todos';
    cancelaTodasSaidas(); escondeDesfazer(); fechaNova();
    formAberto = null;
    render();
    $('#ordem-btn').focus();
  });
  function moverCategoria(cat, dir) {
    const cats = categorias();
    const i = cats.indexOf(cat), j = i + dir;
    if (i < 0 || j < 0 || j >= cats.length) return;
    [cats[i], cats[j]] = [cats[j], cats[i]];
    ordem = cats;
    salvarOrdem();
    render();
    const btn = document.querySelector('[data-act="' + (dir < 0 ? 'sobe' : 'desce') + '"][data-cat="' + escSel(cat) + '"]');
    if (btn && !btn.disabled) btn.focus();
    else { const outro = document.querySelector('.m-mover button:not([disabled])'); if (outro) outro.focus(); }
  }

  /* ---------- cliques da lista e da barra ---------- */
  $('#viewport').addEventListener('click', (e) => {
    const f = e.target.closest('.m-filtro');
    if (f) {
      cancelaTodasSaidas(); escondeDesfazer(); fechaNova();
      formAberto = null;
      filtro = f.getAttribute('data-filtro');
      render();
      return;
    }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.getAttribute('data-act');
    if (act === 'mais') {
      const cat = b.getAttribute('data-cat');
      expandidos.has(cat) ? expandidos.delete(cat) : expandidos.add(cat);
      render();
      const novo = document.querySelector('[data-act="mais"][data-cat="' + escSel(cat) + '"]');
      if (novo) novo.focus();
      return;
    }
    if (act === 'sobe' || act === 'desce') { moverCategoria(b.getAttribute('data-cat'), act === 'sobe' ? -1 : 1); return; }
    if (act === 'abre-add') {
      formAberto = { cat: b.getAttribute('data-cat'), nome: '', qtd: '', foco: true };
      render();
      const form = $('.m-add-form');
      if (form) setTimeout(() => { // campo livre do teclado, sem scrollIntoView
        const painel = form.closest('.panel');
        if (!painel) return;
        const dif = form.getBoundingClientRect().bottom - painel.getBoundingClientRect().bottom + 140;
        if (dif > 0) painel.scrollTop += dif;
      }, 350);
      return;
    }
    if (act === 'fecha-add') {
      const cat = formAberto && formAberto.cat;
      formAberto = null; render();
      const btn = cat && document.querySelector('[data-act="abre-add"][data-cat="' + escSel(cat) + '"]');
      if (btn) btn.focus();
      return;
    }
    const id = b.getAttribute('data-id');
    const idx = S.itens.findIndex((i) => i.id === id);
    if (idx < 0) return;
    if (act === 'edit') abrirItem(S.itens[idx]);
    else if (act === 'marca') alternar(S.itens[idx], b.closest('.mrow'));
    else if (act === 'del') {
      cancelaSaida(id);
      const [it] = S.itens.splice(idx, 1);
      salvar(); render();
      mostraDesfazer('Removido · ' + it.nome, () => {
        S.itens.splice(Math.min(idx, S.itens.length), 0, it);
        salvar(); render();
      });
    }
  });
  $('#viewport').addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && e.target.closest && e.target.closest('.m-add-form')) {
      const cat = formAberto && formAberto.cat;
      formAberto = null; render();
      const btn = cat && document.querySelector('[data-act="abre-add"][data-cat="' + escSel(cat) + '"]');
      if (btn) btn.focus();
    }
  });

  /* ---------- folha de item (editar nome/qtd; novo com chips) ---------- */
  let editId = null;
  function abrirItem(it) {
    editId = it ? it.id : null;
    $('#i-titulo').textContent = it ? 'Editar item' : 'Novo item'; $('#i-salvar').textContent = it ? 'Salvar' : 'Adicionar';
    $('#i-nome').value = it ? it.nome : ''; $('#i-qtd').value = it ? fmtIn(it.qtd) : '1';
    $('#bloco-rapido').hidden = !!it;
    abrir('ov-item'); if (!it) setTimeout(() => $('#i-nome').focus(), 360);
  }
  $('#fab').addEventListener('click', () => abrirItem(null));
  $('#i-fechar').addEventListener('click', () => { fechar('ov-item'); if (document.activeElement) document.activeElement.blur(); });
  $('#f-item').addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = txt($('#i-nome').value, 60);
    if (!nome) { $('#i-nome').focus(); return; }
    if (editId) {
      const it = S.itens.find((x) => x.id === editId);
      if (!it) { fechar('ov-item'); return; }
      if (S.itens.some((x) => x.id !== editId && x.nome.toLowerCase() === nome.toLowerCase())) {
        toast('Já tem um item com esse nome'); $('#i-nome').focus(); return;
      }
      it.nome = nome; // só nome/qtd mudam: cat/preco/extras ficam
      it.qtd = Math.min(num($('#i-qtd').value) || 1, 999);
      lembrar(it); salvar(); render(); sugestoes(); fechar('ov-item');
      if (document.activeElement) document.activeElement.blur();
      toast('Item atualizado'); return;
    }
    if (!adicionar(nome, $('#i-qtd').value, null)) {
      toast('Já está na lista'); $('#i-nome').select(); return;
    }
    render();
    $('#i-nome').value = ''; $('#i-qtd').value = '1'; $('#i-nome').focus();
    toast(nome + ' adicionado');
  });

  backup(() => S, (o) => {
    if (!o || typeof o !== 'object' || !Array.isArray(o.itens)) return false;
    cancelaTodasSaidas(); escondeDesfazer();
    S = normalizar(o); salvar(); render(); sugestoes(); return true;
  });

  $('#data-hoje').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  sugestoes(); render();
})();
}
