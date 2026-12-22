{
/* Shell etapa 2: document/window limitados a raiz do modulo (ver js/raiz.js) */
const document = globalThis.NexusRaiz.documento();
const window = globalThis.NexusRaiz.janela();
/* Personalizar Investimentos: mostrar/ocultar seções (controle total de Ranes).
   Preferência só neste aparelho, em chave própria. Não toca leipzigPanel.v1.
   A engrenagem fica sempre visível, mesmo com cabeçalho oculto. */
(function () {
  'use strict';
  var CHAVE = 'nexus.invest.secoes.v1';
  var SECOES = [
    ['logo', 'Logo'],
    ['cabecalho', 'Cabeçalho (Guardado)'],
    ['abas', 'Abas Metas / Checklist'],
    ['checklist', 'Checklist'],
    ['rota', 'Rota Leipzig (no checklist)'],
    ['guardado', 'Guardado (valores editáveis)'],
    ['bancos', 'Bancos'],
    ['total', 'Total guardado'],
    ['meta-saida', 'Meta de saída Brasil'],
    ['reserva', 'Reserva Leipzig e cotação'],
    ['outras-metas', 'Outras metas e nova meta'],
    ['lancamentos', 'Lançamentos e backup']
  ];

  function ler() {
    try {
      var bruto = localStorage.getItem(CHAVE);
      var obj = bruto ? JSON.parse(bruto) : {};
      return (obj && typeof obj === 'object') ? obj : {};
    } catch (e) { return {}; }
  }
  function salvar(pref) {
    try { localStorage.setItem(CHAVE, JSON.stringify(pref)); } catch (e) {}
  }

  var pref = ler();
  /* Visão calma: na primeira abertura após esta versão, o detalhe começa
     oculto (meta de saída, reserva/cotação, lançamentos). O marcador fica
     na mesma chave; depois disso vale só a escolha dele no painel.
     Guardado e rota (novos) nascem visíveis também para quem já tem
     preferência salva: chave ausente = mostrando, sem mexer no resto. */
  if (!pref._calmo) {
    ['meta-saida', 'reserva', 'outras-metas', 'lancamentos'].forEach(function (k) {
      if (pref[k] === undefined) pref[k] = false;
    });
    pref._calmo = true;
    salvar(pref);
  }
  Object.keys(pref).forEach(function (k) { if (k !== '_calmo' && pref[k] !== false) delete pref[k]; });

  function aplicar() {
    var pintores = [];
  SECOES.forEach(function (par) {
      var visivel = pref[par[0]] !== false;
      document.querySelectorAll('[data-secao="' + par[0] + '"]').forEach(function (el) {
        el.classList.toggle('secao-oculta', !visivel);
      });
    });
    // Checklist oculto: some também o botão da aba e volta para Metas.
    var segs = document.querySelectorAll('#tabs .seg');
    if (segs[1]) segs[1].classList.toggle('secao-oculta', pref.checklist === false);
    if (pref.checklist === false && segs[0] && segs[1] && segs[1].classList.contains('active')) segs[0].click();
  }

  var lista = document.getElementById('secoes-lista');
  var overlay = document.getElementById('ov-secoes');
  if (!lista || !overlay) { aplicar(); return; }

  var pintores = [];
  SECOES.forEach(function (par) {
    var linha = document.createElement('div');
    linha.className = 'secao-linha';
    var nome = document.createElement('span');
    nome.textContent = par[1];
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'secao-toggle';
    function pintar() {
      var visivel = pref[par[0]] !== false;
      btn.textContent = visivel ? 'Mostrando' : 'Oculto';
      btn.classList.toggle('on', visivel);
      btn.setAttribute('aria-pressed', visivel ? 'true' : 'false');
      btn.setAttribute('aria-label', (visivel ? 'Ocultar ' : 'Mostrar ') + par[1]);
    }
    btn.addEventListener('click', function () {
      pref[par[0]] = pref[par[0]] === false ? true : false;
      salvar(pref);
      aplicar();
      pintar();
    });
    pintar();
    pintores.push(pintar);
    linha.appendChild(nome);
    linha.appendChild(btn);
    lista.appendChild(linha);
  });

  function abrir() { overlay.classList.add('open'); overlay.setAttribute('aria-hidden', 'false'); }
  function fechar() { overlay.classList.remove('open'); overlay.setAttribute('aria-hidden', 'true'); }
  document.getElementById('btn-secoes').addEventListener('click', abrir);
  document.getElementById('secoes-fechar').addEventListener('click', fechar);
  var btnTudo = document.getElementById('secoes-tudo');
  if (btnTudo) btnTudo.addEventListener('click', function () {
    pref = { _calmo: true }; salvar(pref); aplicar(); pintores.forEach(function (f) { f(); });
  });
  overlay.addEventListener('click', function (e) { if (e.target === overlay) fechar(); });

  /* Segunda camada: um toque discreto abre/fecha metas e detalhes,
     sem empilhar tudo na tela principal. */
  var btnDetalhes = document.getElementById('btn-detalhes');
  if (btnDetalhes) {
    var DETALHE = ['meta-saida', 'reserva', 'outras-metas', 'lancamentos'];
    var pintarDetalhes = function () {
      var aberto = DETALHE.some(function (k) { return pref[k] !== false; });
      btnDetalhes.textContent = aberto ? 'Ocultar metas e detalhes' : 'Metas e detalhes';
      btnDetalhes.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    };
    btnDetalhes.addEventListener('click', function () {
      var abrir = !DETALHE.some(function (k) { return pref[k] !== false; });
      DETALHE.forEach(function (k) { pref[k] = abrir ? true : false; });
      salvar(pref); aplicar(); pintores.forEach(function (f) { f(); }); pintarDetalhes();
    });
    pintarDetalhes();
  }

  aplicar();
})();
}
