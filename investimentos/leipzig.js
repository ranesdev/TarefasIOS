{
/* Shell etapa 2: document/window limitados a raiz do modulo (ver js/raiz.js) */
const document = globalThis.NexusRaiz.documento();
const window = globalThis.NexusRaiz.janela();
/* Rumo a Leipzig — lógica do painel original (mesmos dados, regras e chave de armazenamento) */
(function () {
  'use strict';
  const { $, el, svgCheck, brl, num, uid, lerLS, gravarLS, toast, tabs, anel, backup } = App;
  const KEY = 'leipzigPanel.v1', PROOF = 2466, VISA = 75, TETO = 35000;
  const eur = (v) => v.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  const FASE_COR = { 'Caminho suave · Ausbildung em TI': '255,214,10', 'Outro caminho · estudar e entregar': '151,202,100' };
  /* Checklist zerado e editavel (pedido de Ranes): comeca vazio, ele adiciona
     os itens. Abaixo so sugestoes tocaveis dos dois caminhos, nada pre-preenchido.
     Principal: Ausbildung em TI; se nao der certo, estudar la e entregas em Leipzig. */
  const SUGESTOES = [
    ['Caminho suave · Ausbildung em TI', 'Alemão até o B1', ''],
    ['Caminho suave · Ausbildung em TI', 'Documentos e escolaridade prontos', ''],
    ['Caminho suave · Ausbildung em TI', 'Reserva guardada', ''],
    ['Caminho suave · Ausbildung em TI', 'Contrato de Ausbildung', ''],
    ['Caminho suave · Ausbildung em TI', 'Visto e mudança', ''],
    ['Outro caminho · estudar e entregar', 'Alemão básico', ''],
    ['Outro caminho · estudar e entregar', 'Escola escolhida lá', ''],
    ['Outro caminho · estudar e entregar', 'Reserva guardada', ''],
    ['Outro caminho · estudar e entregar', 'Visto de estudo', ''],
    ['Outro caminho · estudar e entregar', 'Mudança e trabalho de entrega', ''],
  ];
  const METAS_PADRAO = [
    { id: 'b1a', g: 1, name: 'Passaporte & Taxa do Visto', goal: 1000 },
    { id: 'b1b', g: 1, name: 'Seguro Viagem Anual', desc: 'Cobertura mínima € 30.000', goal: 2000 },
    { id: 'b1c', g: 1, name: 'Passagem Aérea Ida e Volta', desc: 'GRU → LEJ · teto da faixa estimada (R$ 6.200 a R$ 8.600)', goal: 8600 },
    { id: 'b1d', g: 1, name: 'Extras & Margem de Erro', desc: 'Fotos, impressões, transporte SP', goal: 1400 },
    { id: 'b2', g: 2, name: 'Reserva Nomad', desc: 'Dinheiro limpo na conta para visto e primeiros meses', goal: 22000 },
  ];

  /* ---------- dados (mesmo formato do painel original; sanitizado ao carregar/importar) ---------- */
  const def = () => ({ target: '2028-02-01', rate: 6.53, live: true, liveRate: 0, liveAt: 0, fee: 4.6, itens: [], checklistV: 3, paid: {}, entries: [], open2: false, metas: METAS_PADRAO.map((m) => ({ ...m })) });
  function normalizar(d) {
    const b = def(); d = d && typeof d === 'object' ? d : {};
    if (/^\d{4}-\d{2}-\d{2}$/.test(d.target) && !isNaN(new Date(d.target + 'T00:00:00'))) b.target = d.target;
    const r = Number(d.rate); if (r > 0 && r < 1000) b.rate = r;
    b.live = d.live !== false;
    const lr = Number(d.liveRate); if (lr > 0 && lr < 1000) b.liveRate = lr;
    const la = Number(d.liveAt); if (Number.isFinite(la) && la > 0) b.liveAt = la;
    const fee = Number(d.fee); if (Number.isFinite(fee) && fee >= 0 && fee <= 100) b.fee = fee;
    /* checklistV < 3: checklist antigo zerado de proposito; valores/caixinhas intactos */
    if (d.checklistV === 3 && Array.isArray(d.itens)) b.itens = d.itens.slice(0, 200).map((x) => {
      if (!x || typeof x !== 'object') return null;
      const texto = String(x.texto == null ? '' : x.texto).trim().slice(0, 120);
      if (!texto) return null;
      const grupo = SUGESTOES.some((g) => g[0] === x.grupo) ? x.grupo : '';
      return { id: String(x.id == null ? uid() : x.id).slice(0, 40), texto, grupo, ok: x.ok === true };
    }).filter(Boolean);
    if (Array.isArray(d.metas)) {
      const vistos = new Set();
      b.metas = d.metas.slice(0, 100).map((m) => {
        if (!m || typeof m !== 'object') return null;
        const id = String(m.id == null ? '' : m.id).slice(0, 40);
        const name = String(m.name == null ? '' : m.name).trim().slice(0, 60);
        const goal = Number(m.goal);
        if (!id || vistos.has(id) || !name || !(goal > 0) || goal > 1e8) return null;
        vistos.add(id);
        return { id, g: [1, 2, 3].includes(m.g) ? m.g : 3, name, desc: String(m.desc == null ? '' : m.desc).trim().slice(0, 120), goal: Math.round(goal * 100) / 100 };
      }).filter(Boolean);
    }
    for (const x of b.metas) if (d.paid && d.paid[x.id] === true) b.paid[x.id] = true;
    b.open2 = d.open2 === true;
    b.entries = (Array.isArray(d.entries) ? d.entries : []).slice(0, 2000).map((e) => {
      if (!e || typeof e !== 'object' || !b.metas.some((x) => x.id === e.box)) return null;
      const v = Number(e.v), t = new Date(e.d);
      if (!Number.isFinite(v) || v === 0 || Math.abs(v) > 1e8 || isNaN(t)) return null;
      return { id: String(e.id == null ? uid() : e.id).slice(0, 40), box: e.box, v: Math.round(v * 100) / 100, d: t.toISOString() };
    }).filter(Boolean);
    return b;
  }
  let S;
  try { S = normalizar(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = def(); }
  const salvar = () => gravarLS(KEY, JSON.stringify(S));

  const baseRate = () => (S.live && S.liveRate > 0) ? S.liveRate : (S.rate > 0 ? S.rate : 6.53);
  const rate = () => baseRate() * (1 + S.fee / 100);
  const saved = (id) => Math.max(0, S.entries.filter((e) => e.box === id).reduce((a, e) => a + e.v, 0));
  const sumG = (g) => S.metas.filter((b) => b.g === g).reduce((a, b) => a + saved(b.id), 0);
  const metaGoal = (g) => S.metas.filter((b) => b.g === g).reduce((a, b) => a + b.goal, 0);
  const pct = (v, g) => g > 0 ? Math.min(100, Math.round(v / g * 100)) : 0;
  const hora = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const fmtIn = (n) => String(n).replace('.', ',');

  /* ---------- cotação do euro (AwesomeAPI, com Frankfurter de reserva) ---------- */
  async function get(url) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
    try { const r = await fetch(url, { signal: c.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status); return await r.json(); }
    finally { clearTimeout(t); }
  }
  async function getRate() {
    try { const j = await get('https://economia.awesomeapi.com.br/json/last/EUR-BRL'); const v = parseFloat(j.EURBRL.bid); if (v > 0) return v; } catch (e) { /* tenta a reserva */ }
    try { const j = await get('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=BRL'); if (j.rates.BRL > 0) return j.rates.BRL; } catch (e) { /* sem conexão */ }
    return 0;
  }
  async function refreshRate(manual) {
    $('#btn-cot').textContent = '€ atualizando…';
    const v = await getRate();
    if (v) { S.liveRate = v; S.liveAt = Date.now(); salvar(); } else if (manual) toast('Sem conexão: usando a cotação manual');
    update();
  }
  function chip() {
    const ok = S.live && S.liveRate > 0 && S.liveAt;
    const st = !S.live ? 'manual' : ok ? 'ao vivo ' + hora(S.liveAt) : 'sem conexão · manual';
    $('#btn-cot').textContent = `€ 1 = ${brl(rate())} · ${st}`;
    $('#m-live').classList.toggle('strong', S.live); $('#m-man').classList.toggle('strong', !S.live);
    const rt = $('#rate'), fe = $('#fee'); rt.disabled = S.live;
    if (document.activeElement !== rt) rt.value = fmtIn(S.rate);      // não sobrescreve o que está sendo digitado
    if (document.activeElement !== fe) fe.value = fmtIn(S.fee);
    $('#fx-note').textContent = `Mercado ${brl(baseRate())} + ${S.fee}% = ${brl(rate())} por €`;
  }

  /* ---------- caixinhas (construídas uma vez; atualizadas em update) ---------- */
  const refs = {};
  function buildBox(b) {
    let mode = 1;
    const R = refs[b.id] = {};
    const root = el('div', { class: 'box' });
    R.ok = el('span', { class: 'badge green', text: 'Concluída', hidden: true });
    R.pd = el('span', { class: 'badge gray', text: 'Pago', hidden: true });
    R.desc = el('p', { class: 'dica' });
    R.v = el('strong', { class: 'valor' }); R.g = el('span', { class: 'dica' });
    R.eu = el('p', { class: 'eu valor' });
    R.bar = el('b'); R.m = el('p', { class: 'dica' });
    const bDep = el('button', { type: 'button', class: 'act strong', text: 'Depositar' }), bRet = el('button', { type: 'button', class: 'act', text: 'Retirar' });
    const add = (x) => {
      x = num(x); if (!(x > 0)) return;
      if (mode < 0) { x = Math.min(x, saved(b.id)); if (!(x > 0)) { toast('Nada guardado para retirar'); return; } }
      x = Math.round(x * 100) / 100;
      S.entries.unshift({ id: uid(), box: b.id, v: mode * x, d: new Date().toISOString() }); salvar(); update();
    };
    const setMode = (m) => {
      mode = m; bDep.classList.toggle('strong', m > 0); bRet.classList.toggle('strong', m < 0); root.classList.toggle('wd', m < 0);
      quick.forEach((q) => { q.textContent = (m > 0 ? '+' : '−') + ' R$ ' + q.dataset.a; }); addBtn.textContent = m > 0 ? 'Adicionar' : 'Retirar';
    };
    const quick = [50, 100, 250].map((x) => { const q = el('button', { type: 'button', class: 'act', text: '+ R$ ' + x, 'data-a': x }); q.addEventListener('click', () => add(x)); return q; });
    const inp = el('input', { type: 'text', inputmode: 'decimal', placeholder: 'Outro valor (R$)', maxlength: 10, autocomplete: 'off', 'aria-label': 'Valor em ' + b.name });
    const addBtn = el('button', { type: 'button', class: 'act strong', text: 'Adicionar' });
    const aplicar = () => { add(inp.value); inp.value = ''; };
    addBtn.addEventListener('click', aplicar);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') aplicar(); });
    bDep.addEventListener('click', () => setMode(1)); bRet.addEventListener('click', () => setMode(-1));
    R.tgl = el('button', { type: 'button', class: 'act' });
    R.tgl.addEventListener('click', () => { S.paid[b.id] = !S.paid[b.id]; salvar(); update(); });
    const edNome = el('input', { type: 'text', maxlength: 60, autocomplete: 'off', 'aria-label': 'Nome da meta' });
    const edValor = el('input', { type: 'text', inputmode: 'decimal', maxlength: 12, autocomplete: 'off', 'aria-label': 'Valor alvo da meta' });
    const edSalvar = el('button', { type: 'button', class: 'act strong', text: 'Salvar' });
    const edCancelar = el('button', { type: 'button', class: 'act', text: 'Cancelar' });
    const edForm = el('div', { class: 'meta-editar', hidden: true },
      el('div', { class: 'row-in' }, edNome), el('div', { class: 'row-in' }, edValor, edSalvar), el('div', { class: 'actions' }, edCancelar));
    const bEditar = el('button', { type: 'button', class: 'act', text: 'Editar meta' });
    const bExcluir = el('button', { type: 'button', class: 'act', text: 'Excluir meta' });
    bEditar.addEventListener('click', () => { edNome.value = b.name; edValor.value = fmtIn(b.goal); edForm.hidden = !edForm.hidden; if (!edForm.hidden) edNome.focus(); });
    edCancelar.addEventListener('click', () => { edForm.hidden = true; });
    edSalvar.addEventListener('click', () => {
      const nome = edNome.value.trim().slice(0, 60), valor = num(edValor.value);
      if (!nome || !(valor > 0)) { toast('Informe nome e valor alvo'); return; }
      b.name = nome; b.goal = Math.round(valor * 100) / 100; salvar(); build(); update(); toast('Meta atualizada');
    });
    bExcluir.addEventListener('click', () => {
      const i = S.metas.findIndex((x) => x.id === b.id); if (i < 0) return;
      const [meta] = S.metas.splice(i, 1);
      const lancs = S.entries.filter((e) => e.box === b.id);
      S.entries = S.entries.filter((e) => e.box !== b.id);
      const pago = S.paid[b.id]; delete S.paid[b.id];
      salvar(); build(); update();
      toast('Meta excluída', 'Desfazer', () => {
        S.metas.splice(Math.min(i, S.metas.length), 0, meta);
        S.entries = lancs.concat(S.entries);
        if (pago) S.paid[b.id] = true;
        salvar(); build(); update();
      });
    });
    R.root = root;
    root.append(
      el('div', { class: 'box-top' }, el('span', { class: 'card-title' }, el('span', { class: 't', text: b.name })), R.ok, R.pd),
      R.desc, el('div', { class: 'amt' }, R.v, R.g), R.eu, el('div', { class: 'bar' }, R.bar), R.m,
      el('div', { class: 'actions' }, bDep, bRet), el('div', { class: 'actions' }, ...quick), el('div', { class: 'row-in' }, inp, addBtn), el('div', { class: 'actions' }, R.tgl), el('div', { class: 'actions meta-acoes' }, bEditar, bExcluir), edForm);
    return root;
  }
  function build() {
    for (const k of Object.keys(refs)) delete refs[k];
    $('#b1-boxes').replaceChildren(); $('#b2-boxes').replaceChildren(); $('#b3-boxes').replaceChildren();
    for (const b of S.metas) {
      const box = buildBox(b);
      if (b.g === 1) { const c = el('div', { class: 'card card-pad' }); c.append(box); $('#b1-boxes').append(c); }
      else if (b.g === 2) $('#b2-boxes').append(box);
      else { const c = el('div', { class: 'card card-pad' }); c.append(box); $('#b3-boxes').append(c); }
    }
    if (!S.metas.length) $('#b3-boxes').append(el('p', { class: 'empty', text: 'Nenhuma meta. Crie a primeira abaixo.' }));
  }

  const fold = () => {
    const open = !!S.open2, body = $('#body2');
    $('#blk2').classList.toggle('open', open); $('#hd2').setAttribute('aria-expanded', String(open));
    body.style.maxHeight = open ? body.scrollHeight + 'px' : '0px';
    if ('inert' in body) body.inert = !open;
  };

  function update() {
    const r = rate(); chip();
    for (const b of S.metas) {
      const x = refs[b.id]; if (!x) continue; const v = saved(b.id), p = pct(v, b.goal), paid = !!S.paid[b.id];
      x.root.classList.toggle('cheio', v >= b.goal); x.root.classList.toggle('pago', paid);
      x.ok.hidden = v < b.goal; x.pd.hidden = !paid;
      x.desc.textContent = b.id === 'b1a' ? `Passaporte R$ 257,25 + visto € ${VISA} (≈ ${brl(VISA * r)}) = ${brl(257.25 + VISA * r)}` : (b.desc || ''); x.desc.hidden = !x.desc.textContent;
      x.v.textContent = brl(v); x.g.textContent = 'de ' + brl(b.goal);
      x.eu.textContent = `≈ ${eur(v / r)} de ${eur(b.goal / r)}`;
      x.bar.style.width = p + '%';
      x.m.textContent = `${p}% · ${v >= b.goal ? 'Meta batida' : 'Faltam ' + brl(b.goal - v)}`;
      x.tgl.classList.toggle('on', paid); x.tgl.textContent = paid ? 'Pago/Executado ✓' : 'Marcar como Pago/Executado';
    }
    $('#sec1').hidden = !S.metas.some((b) => b.g === 1); $('#card1').hidden = $('#sec1').hidden; $('#b1-boxes').hidden = $('#sec1').hidden;
    $('#sec2').hidden = !S.metas.some((b) => b.g === 2); $('#blk2').hidden = $('#sec2').hidden;
    $('#sec3').hidden = !S.metas.some((b) => b.g === 3) && S.metas.length > 0;
    $('#sec1').textContent = 'Meta de saída Brasil · ' + brl(metaGoal(1));
    $('#sec2').textContent = 'Reserva líquida Leipzig · ' + brl(metaGoal(2));
    for (const [g, goal] of [[1, metaGoal(1)], [2, metaGoal(2)]]) {
      const v = sumG(g);
      if (g === 1) { $('#b1-txt').textContent = `${brl(v)} de ${brl(goal)}`; $('#b1-pct').textContent = pct(v, goal) + '% · ' + eur(v / r); $('#b1-bar').style.width = pct(v, goal) + '%'; }
      else { $('#b2-txt').textContent = `${brl(v)} de ${brl(goal)}`; $('#b2-pct').textContent = pct(v, goal) + '% · ' + eur(v / r); $('#b2-bar').style.width = pct(v, goal) + '%'; }
    }
    const need = PROOF * r, have = saved('b2');
    $('#proof').textContent = `Comprovação do visto: ${eur(PROOF)} ≈ ${brl(need)} · ` + (have >= need ? 'coberta' : `faltam ${brl(need - have)}`);
    const tot = S.metas.reduce((a, b) => a + saved(b.id), 0);
    const teto = S.metas.reduce((a, b) => a + b.goal, 0) || TETO;
    $('#banco-nomad').textContent = eur(saved('b2') / r); $('#rt-brl').textContent = brl(tot); $('#rt-eur').textContent = '≈ ' + eur(tot / r); $('#rt-pct').textContent = `${pct(tot, teto)}% de ${brl(teto)}`;
    $('#rt-bar').style.width = pct(tot, teto) + '%';
    anel(Math.min(1, tot / teto), `Guardado: ${brl(tot)} de ${brl(teto)}`, false);
    log(); countdown(); fold();
  }

  function log() {
    const L = $('#log'); L.replaceChildren();
    if (!S.entries.length) { L.append(el('p', { class: 'empty', text: 'Nenhum lançamento ainda.\nUse os botões de depósito nas caixinhas.' })); return; }
    for (const e of S.entries.slice(0, 15)) {
      const b = S.metas.find((x) => x.id === e.box) || { name: 'Meta removida' }, c = el('div', { class: 'card' });
      c.style.setProperty('--c', e.v < 0 ? '255,59,48' : '52,199,89');
      c.append(el('div', { class: 'card-main sem-check' },
        el('div', { class: 'card-body' },
          el('div', { class: 'card-title' }, el('span', { class: 't ' + (e.v < 0 ? 'neg' : 'pos valor'), text: `${e.v < 0 ? '−' : '+'} ${brl(Math.abs(e.v))}` })),
          el('div', { class: 'card-meta' }, el('span', { class: 'tag', text: b.name }), el('span', { class: 'badge gray', text: new Date(e.d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) }))),
        el('button', { class: 'sub-del', type: 'button', 'data-id': e.id, 'aria-label': 'Excluir lançamento', text: '✕' })));
      L.append(c);
    }
  }
  $('#log').addEventListener('click', (ev) => {
    const b = ev.target.closest('.sub-del'); if (!b) return;
    const i = S.entries.findIndex((x) => x.id === b.getAttribute('data-id')); if (i < 0) return;
    const [e] = S.entries.splice(i, 1); salvar(); update();
    toast('Lançamento removido', 'Desfazer', () => { S.entries.splice(Math.min(i, S.entries.length), 0, e); salvar(); update(); });
  });

  function countdown() {
    const t = new Date(S.target + 'T00:00:00'), n = new Date(); n.setHours(0, 0, 0, 0);
    const days = Math.round((t - n) / 864e5), R = $('#resumo');
    if (isNaN(days)) { R.textContent = 'Defina uma data'; return; }
    if (days <= 0) { R.textContent = 'Dia do embarque'; return; }
    let m = (t.getFullYear() - n.getFullYear()) * 12 + t.getMonth() - n.getMonth(); if (t.getDate() < n.getDate()) m--;
    R.textContent = `${days} dias · ${m} ${m === 1 ? 'mês' : 'meses'} para o embarque`;
  }

  /* ---------- checklist zerado, editavel, com sugestoes ---------- */
  function checklist() {
    const todo = $('#todo'), done = $('#done'); todo.replaceChildren(); done.replaceChildren(); let n = 0;
    S.itens.forEach((it) => {
      if (it.ok) n++;
      const marco = ehMarcoFinal(it.texto);
      const c = el('div', { class: 'card' + (it.ok ? ' done' : '') });
      if (it.grupo) c.style.setProperty('--c', FASE_COR[it.grupo]);
      const meta = [];
      if (it.grupo) meta.push(el('span', { class: 'tag', text: it.grupo }));
      if (marco && !it.ok) meta.push(el('span', { class: 'tag tag-segurar', text: 'segurar p/ marcar' }));
      c.append(el('div', { class: 'card-main' },
        el('button', { class: 'check' + (marco && !it.ok ? ' check-final' : ''), type: 'button', 'data-id': it.id, 'data-final': marco ? '1' : null, 'aria-pressed': String(it.ok), 'aria-label': it.ok ? 'Desmarcar item' : marco ? 'Segurar por 1 segundo para marcar este marco' : 'Marcar item' }, el('span', { class: 'check-circle' }, svgCheck())),
        el('div', { class: 'card-body' }, el('div', { class: 'card-title' }, el('span', { class: 't', text: it.texto })),
          meta.length ? el('div', { class: 'card-meta' }, ...meta) : null),
        el('button', { class: 'sub-del', type: 'button', 'data-del': it.id, 'aria-label': 'Apagar item', text: '✕' })));
      (it.ok ? done : todo).append(c);
    });
    if (!S.itens.length) todo.append(el('p', { class: 'empty', text: 'Checklist vazio. Adicione um item acima ou toque numa sugestão abaixo.' }));
    else if (!todo.children.length) todo.append(el('p', { class: 'empty', text: 'Tudo concluído. Boa viagem!' }));
    if (!done.children.length) done.append(el('p', { class: 'empty', text: 'Nenhum item concluído ainda.' }));
    const total = S.itens.length, p = total ? Math.round(n / total * 100) : 0;
    $('#prog-txt').textContent = total ? `${n} de ${total} ${total === 1 ? 'item concluído' : 'itens concluídos'} · ${p}%` : 'Seu checklist, do seu jeito';
    $('#prog-bar').style.width = p + '%';
    $('#count-check').textContent = String(total - n);
    /* Rota/placar discretos: só o progresso real deste checklist,
       sem data nem número inventado (GEPLANT → UNTERWEGS → ANGEKOMMEN). */
    const rotaBar = $('#rota-bar'), rotaStatus = $('#rota-status');
    if (rotaBar) rotaBar.style.width = p + '%';
    if (rotaStatus) rotaStatus.textContent = total && n === total ? 'ANGEKOMMEN · chegou' : n > 0 ? 'UNTERWEGS · em caminho' : 'GEPLANT · planejado';
    sugestoes();
  }
  function sugestoes() {
    const box = $('#sugestoes'); if (!box) return; box.replaceChildren();
    let grupoAtual = '';
    SUGESTOES.forEach((g, i) => {
      if (g[0] !== grupoAtual) { grupoAtual = g[0]; box.append(el('p', { class: 'sug-grupo', text: g[0] })); }
      const jaTem = S.itens.some((x) => x.texto === g[1] && x.grupo === g[0]);
      box.append(el('button', { class: 'sug' + (jaTem ? ' usada' : ''), type: 'button', 'data-sug': i, disabled: jaTem ? '' : null, text: (jaTem ? '✓ ' : '+ ') + g[1] }));
    });
  }
  function adicionarItem(texto, grupo) {
    texto = String(texto || '').trim().slice(0, 120); if (!texto) return false;
    if (S.itens.some((x) => x.texto.toLowerCase() === texto.toLowerCase() && x.grupo === (grupo || ''))) { toast('Esse item já está no checklist'); return false; }
    S.itens.push({ id: uid(), texto, grupo: grupo || '', ok: false });
    salvar(); checklist(); return true;
  }
  /* ---------- segurar pra marcar marco final (~1s) ----------
     Marcos finais pelo texto real das sugestões: B1 ("Alemão até o B1"),
     reserva completa/guardada, contrato e visto. Vale também para item
     manual com essas palavras. Só para MARCAR; desmarcar é clique. */
  const SEGURAR_MS = 1000;
  function ehMarcoFinal(texto) {
    const t = String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    return /\bb1\b/.test(t) || /reserva\s+(completa|guardada)/.test(t) || /contrato/.test(t) || /visto/.test(t);
  }
  let segurando = null, suprimirCliqueAte = 0, suprimirId = null;
  function cancelarSegurar() {
    if (!segurando) return;
    cancelAnimationFrame(segurando.raf);
    segurando.btn.classList.remove('segurando');
    segurando.btn.style.removeProperty('--h');
    segurando = null;
  }
  function iniciarSegurar(btn, it, origem) {
    cancelarSegurar();
    const t0 = performance.now();
    btn.classList.add('segurando');
    const passo = (agora) => {
      if (!segurando) return;
      const p = Math.min(1, (agora - t0) / SEGURAR_MS);
      btn.style.setProperty('--h', String(p));
      if (p >= 1) {
        cancelarSegurar();
        suprimirCliqueAte = Date.now() + 600; suprimirId = it.id;
        it.ok = true; salvar(); checklist(); toast('Marco marcado');
        return;
      }
      segurando.raf = requestAnimationFrame(passo);
    };
    segurando = { btn, it, raf: 0, x: origem.x || 0, y: origem.y || 0, pointerId: origem.pointerId, tecla: !!origem.tecla };
    segurando.raf = requestAnimationFrame(passo);
  }
  function itemDoBotao(btn) {
    return btn ? S.itens.find((x) => x.id === btn.getAttribute('data-id')) : null;
  }
  function ligarSegurar(caixa) {
    caixa.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      const btn = e.target.closest('.check.check-final[data-id]'); if (!btn) return;
      const it = itemDoBotao(btn); if (!it || it.ok || !ehMarcoFinal(it.texto)) return;
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* sem captura: mover/soltar ainda cancela */ }
      iniciarSegurar(btn, it, { x: e.clientX, y: e.clientY, pointerId: e.pointerId });
    });
    caixa.addEventListener('pointermove', (e) => {
      if (segurando && !segurando.tecla && Math.hypot(e.clientX - segurando.x, e.clientY - segurando.y) > 10) cancelarSegurar();
    });
    caixa.addEventListener('pointerup', () => { if (segurando && !segurando.tecla) cancelarSegurar(); });
    caixa.addEventListener('pointercancel', () => { if (segurando && !segurando.tecla) cancelarSegurar(); });
    caixa.addEventListener('contextmenu', (e) => { if (e.target.closest('.check.check-final')) e.preventDefault(); });
    caixa.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const btn = e.target.closest ? e.target.closest('.check.check-final[data-id]') : null; if (!btn) return;
      const it = itemDoBotao(btn); if (!it || it.ok || !ehMarcoFinal(it.texto)) return;
      e.preventDefault();   // sem clique nativo: teclado também segura
      if (e.repeat || segurando) return;
      iniciarSegurar(btn, it, { tecla: true });
    });
    caixa.addEventListener('keyup', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && segurando && segurando.tecla) cancelarSegurar();
    });
    caixa.addEventListener('focusout', () => { if (segurando && segurando.tecla) cancelarSegurar(); });
  }
  function cliqueChecklist(e) {
    const bSup = e.target.closest('.check[data-id]');
    if (bSup && bSup.getAttribute('data-id') === suprimirId && Date.now() < suprimirCliqueAte) return;   // clique que fecha o segurar não desmarca (só neste item)
    const del = e.target.closest('[data-del]');
    if (del) {
      const i = S.itens.findIndex((x) => x.id === del.getAttribute('data-del')); if (i < 0) return;
      const [it] = S.itens.splice(i, 1); salvar(); checklist();
      toast('Item apagado', 'Desfazer', () => { S.itens.splice(Math.min(i, S.itens.length), 0, it); salvar(); checklist(); });
      return;
    }
    const b = e.target.closest('.check[data-id]'); if (!b) return;
    const it = S.itens.find((x) => x.id === b.getAttribute('data-id')); if (!it) return;
    /* Marco final só marca segurando (abaixo); clique simples não marca.
       Desmarcar continua clique normal. Nenhum outro caminho da tela
       marca item: sugestão só adiciona desmarcado. */
    if (!it.ok && ehMarcoFinal(it.texto)) { toast('Segure por 1 segundo para marcar este marco'); return; }
    it.ok = !it.ok; salvar(); checklist();
  }
  $('#todo').addEventListener('click', cliqueChecklist); $('#done').addEventListener('click', cliqueChecklist);
  ligarSegurar($('#todo')); ligarSegurar($('#done'));
  $('#sugestoes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sug]'); if (!b) return;
    const g = SUGESTOES[Number(b.getAttribute('data-sug'))]; if (g) adicionarItem(g[1], g[0]);
  });
  function adicionarManual() {
    const inp = $('#novo-item');
    if (adicionarItem(inp.value, '')) inp.value = '';
    inp.focus();
  }
  $('#btn-item').addEventListener('click', adicionarManual);
  $('#novo-item').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarManual(); } });

  /* ---------- Guardado: valores editáveis direto na tela ----------
     Chave própria nexus.invest.valores.v1 {reserva,bolsa,euros},
     número|null saneado; começa indefinido, sem número inventado.
     Total soma só reais (reserva + bolsa); euros no Nomad ficam
     separados, sem câmbio inventado. O olho mostrar/ocultar do
     cabeçalho vale aqui também (classe .valor, mesmo blur). */
  const KEYV = 'nexus.invest.valores.v1';
  const VALOR_MAX = 1e8;
  const saneiaValor = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= VALOR_MAX) ? Math.round(v * 100) / 100 : null;
  let valores = { reserva: null, bolsa: null, euros: null };
  try {
    const lido = JSON.parse(localStorage.getItem(KEYV));
    if (lido && typeof lido === 'object' && !Array.isArray(lido))
      for (const k of Object.keys(valores)) valores[k] = saneiaValor(lido[k]);
  } catch (e) { /* storage corrompido/bloqueado: abre indefinido, sem quebrar */ }
  const fmtGuardado = (v, moeda) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: moeda }).format(v);
  function gravarValores() {
    try { localStorage.setItem(KEYV, JSON.stringify(valores)); } catch (e) { /* sem storage: vale nesta sessão */ }
  }
  function renderValores() {
    document.querySelectorAll('[data-valor-btn]').forEach((btn) => {
      const k = btn.getAttribute('data-valor-btn');
      btn.textContent = valores[k] === null ? 'a definir' : fmtGuardado(valores[k], k === 'euros' ? 'EUR' : 'BRL');
    });
    const total = (valores.reserva === null && valores.bolsa === null) ? null : (valores.reserva || 0) + (valores.bolsa || 0);
    const tot = $('#guardado-total');
    if (tot) tot.textContent = total === null ? 'a definir' : fmtGuardado(total, 'BRL');
  }
  /* aceita "1.234,56", "1234,56", "1234.56", com ou sem R$/€;
     vazio = indefinido (null); texto inválido = undefined */
  function parseValor(txt) {
    const t = String(txt == null ? '' : txt).replace(/R\$|€/gi, '').replace(/[\s ]/g, '').trim();
    if (t === '') return null;
    let n;
    if (/^\d{1,3}(\.\d{3})*(,\d{1,2})?$/.test(t) || /^\d+(,\d{1,2})?$/.test(t)) n = Number(t.replace(/\./g, '').replace(',', '.'));
    else if (/^\d+\.\d{1,2}$/.test(t)) n = Number(t);
    else return undefined;
    return (Number.isFinite(n) && n >= 0 && n <= VALOR_MAX) ? Math.round(n * 100) / 100 : undefined;
  }
  const NOMES_VALOR = { reserva: 'reserva de emergência', bolsa: 'bolsa', euros: 'euros no Nomad' };
  function statusValor(msg) { const s = $('#valor-status'); if (s) s.textContent = msg; }
  function fecharFormValor(form, devolverFoco) {
    form.hidden = true;
    const btn = document.querySelector('[data-valor-btn="' + form.getAttribute('data-valor-form') + '"]');
    if (btn) { btn.setAttribute('aria-expanded', 'false'); if (devolverFoco !== false) btn.focus(); }
  }
  function abrirFormValor(k) {
    document.querySelectorAll('[data-valor-form]').forEach((f) => { if (f.getAttribute('data-valor-form') !== k && !f.hidden) fecharFormValor(f, false); });
    const form = document.querySelector('[data-valor-form="' + k + '"]'); if (!form) return;
    const input = form.querySelector('input');
    input.classList.remove('erro'); input.removeAttribute('aria-invalid');
    input.value = valores[k] === null ? '' : valores[k].toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    form.hidden = false;
    const btn = document.querySelector('[data-valor-btn="' + k + '"]');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    input.focus(); if (input.select) input.select();
    /* com o teclado aberto, garante o formulário na parte visível */
    setTimeout(() => { try { if (form.scrollIntoView) form.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignora */ } }, 350);
  }
  function salvarValor(k, v) {
    valores[k] = v; gravarValores(); renderValores();
    statusValor(v === null ? 'Valor de ' + NOMES_VALOR[k] + ' limpo.' : 'Valor de ' + NOMES_VALOR[k] + ' salvo.');
  }
  document.querySelectorAll('[data-valor-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-valor-btn');
      const form = document.querySelector('[data-valor-form="' + k + '"]');
      if (form && !form.hidden) fecharFormValor(form); else abrirFormValor(k);
    });
  });
  document.querySelectorAll('[data-valor-form]').forEach((form) => {
    const k = form.getAttribute('data-valor-form'), input = form.querySelector('input');
    const salvar = () => {
      const v = parseValor(input.value);
      if (v === undefined) {
        input.classList.add('erro'); input.setAttribute('aria-invalid', 'true');
        statusValor('Valor não reconhecido. Use por exemplo 1.234,56.');
        input.focus(); if (input.select) input.select(); return;
      }
      salvarValor(k, v); fecharFormValor(form);
    };
    form.querySelectorAll('[data-valor-acao]').forEach((b) => {
      b.addEventListener('click', () => {
        const acao = b.getAttribute('data-valor-acao');
        if (acao === 'salvar') salvar();
        else if (acao === 'limpar') { salvarValor(k, null); fecharFormValor(form); }
        else fecharFormValor(form);
      });
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); salvar(); }
      else if (e.key === 'Escape') { e.preventDefault(); fecharFormValor(form); }
    });
    form.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); fecharFormValor(form); } });
    input.addEventListener('input', () => { input.classList.remove('erro'); input.removeAttribute('aria-invalid'); });
  });
  renderValores();

  /* ---------- eventos ---------- */
  $('#target').value = S.target;
  $('#target').addEventListener('change', (e) => { if (e.target.value) { S.target = e.target.value; salvar(); countdown(); } });
  $('#rate').addEventListener('change', (e) => { const v = num(e.target.value); if (v > 0) { S.rate = v; salvar(); update(); } else chip(); });
  $('#fee').addEventListener('change', (e) => { const raw = String(e.target.value).trim(); const v = raw === '0' ? 0 : num(raw); if (v >= 0 && v <= 100) { S.fee = v; salvar(); update(); } else chip(); });
  $('#hd2').addEventListener('click', () => { S.open2 = !S.open2; salvar(); fold(); });
  $('#m-live').addEventListener('click', () => { S.live = true; salvar(); update(); refreshRate(true); });
  $('#m-man').addEventListener('click', () => { S.live = false; salvar(); update(); });
  $('#olho').addEventListener('click', () => { const oculto = document.body.classList.toggle('valores-ocultos'); const b = $('#olho'); b.setAttribute('aria-pressed', String(oculto)); b.setAttribute('aria-label', oculto ? 'Mostrar valores' : 'Ocultar valores'); b.textContent = oculto ? '◉ mostrar' : '◉ ocultar'; });
  $('#btn-cot').addEventListener('click', () => { if (S.live) { refreshRate(true); } else toast('Modo manual: ajuste em Reserva → Cotação'); });
  $('#reset').addEventListener('click', () => {
    if (!confirm('Apagar todos os dados salvos deste painel?')) return;
    try { localStorage.removeItem(KEY); localStorage.removeItem(KEYV); } catch (e) { /* ignora */ }
    valores = { reserva: null, bolsa: null, euros: null }; renderValores();
    S = def(); $('#target').value = S.target; build(); checklist(); update(); refreshRate(false);
  });
  backup(() => S, (o) => {
    if (!o || typeof o !== 'object' || !Array.isArray(o.entries)) return false;
    S = normalizar(o); salvar(); $('#target').value = S.target; build(); checklist(); update(); return true;
  });

  function criarMeta() {
    const nome = $('#nova-meta-nome').value.trim().slice(0, 60);
    const valor = num($('#nova-meta-valor').value);
    if (!nome || !(valor > 0)) { toast('Informe nome e valor alvo da meta'); return; }
    S.metas.push({ id: uid(), g: 3, name: nome, desc: '', goal: Math.round(valor * 100) / 100 });
    $('#nova-meta-nome').value = ''; $('#nova-meta-valor').value = '';
    salvar(); build(); update(); toast('Meta criada');
  }
  $('#btn-meta').addEventListener('click', criarMeta);
  $('#nova-meta-valor').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); criarMeta(); } });

  tabs(2);
  build(); checklist(); update(); refreshRate(false); setInterval(() => refreshRate(false), 3e5);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - S.liveAt > 3e5) refreshRate(false); });
  window.addEventListener('resize', fold);
})();
}
