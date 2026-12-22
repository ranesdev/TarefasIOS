/* Nexus shell (etapa 2): módulos sem iframe, dentro do mesmo documento.
   Cada módulo vive num Shadow DOM próprio (IDs/CSS contidos), com CSS e JS
   compartilhados, e continua vivo depois da 1ª abertura. As páginas dos
   módulos seguem existindo para acesso direto; o shell busca o HTML delas,
   tira a barra de abas própria e monta a tela aqui dentro.
   Anti-flash: os módulos são pré-montados em segundo plano logo após a
   abertura e a troca de aba só acontece quando a tela já está pronta
   (HTML + CSS carregados + JS inicializado), sem frame vazio/sem estilo.
   Chaves de dados intactas: tarefas-ios.v2, treinos.v1, leipzigPanel.v1,
   mercado.v1, nexus.abas.v1, nexus.invest.secoes.v1, nexus.tema. */
(function () {
  'use strict';
  var V = '20261222a';
  var ABAS = ['hoje', 'tarefas', 'treinos', 'investimentos', 'mercado'];
  var MODULOS = {
    tarefas: {
      css: ['./css/modulo.css?v=' + V, './tarefas/tarefas.css?v=' + V, './nexus-theme.css?v=' + V],
      js: ['./tarefas/script.js?v=' + V]
    },
    treinos: {
      css: ['./css/modulo.css?v=' + V, './treinos/treinos.css?v=' + V, './nexus-theme.css?v=' + V],
      js: ['./treinos/treinos.js?v=' + V]
    },
    investimentos: {
      css: ['./css/modulo.css?v=' + V, './investimentos/leipzig.css?v=' + V, './nexus-theme.css?v=' + V],
      js: ['./js/common.js?v=' + V, './investimentos/leipzig.js?v=' + V, './investimentos/secoes.js?v=' + V]
    },
    mercado: {
      css: ['./css/modulo.css?v=' + V, './mercado/mercado.css?v=' + V, './nexus-theme.css?v=' + V],
      js: ['./js/common.js?v=' + V, './mercado/mercado.js?v=' + V]
    },
    calendario: {
      css: ['./calendario/calendario.css?v=' + V],
      js: ['./calendario/calendario.js?v=' + V]
    }
  };
  var botoes = {};
  document.querySelectorAll('[data-aba]').forEach(function (b) { botoes[b.dataset.aba] = b; });
  var carregados = {};   // nome -> Promise (carrega uma vez, mantém vivo)
  var prontos = {};      // nome -> true quando HTML+CSS+JS já montaram
  var filaMontagem = Promise.resolve();   // um módulo por vez: o contexto da raiz é global durante a carga
  var atual = 'hoje';    // tela visível agora
  var pedido = 0;        // último pedido de troca (ignora trocas ultrapassadas)

  function carregarScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.body.append(s);
    });
  }

  /* Espera o CSS de fato aplicar antes de mostrar o conteúdo (sem FOUC).
     Se um arquivo falhar/demorar, segue mesmo assim após o limite. */
  function carregarCss(root, href) {
    return new Promise(function (resolve) {
      var link = document.createElement('link');
      var feito = false;
      var fim = function () { if (!feito) { feito = true; resolve(); } };
      link.rel = 'stylesheet'; link.href = href;
      link.onload = fim; link.onerror = fim;
      setTimeout(fim, 1500);
      root.append(link);
    });
  }

  function montar(nome) {
    if (carregados[nome]) return carregados[nome];
    var host = document.getElementById('tela-' + nome);
    var cfg = MODULOS[nome];
    carregados[nome] = filaMontagem.then(function () {
      return fetch('./' + nome + '/index.html', { credentials: 'same-origin' });
    })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var root = host.shadowRoot || host.attachShadow({ mode: 'open' });
        return Promise.all(cfg.css.map(function (href) { return carregarCss(root, href); }))
          .then(function () { return { doc: doc, root: root }; });
      })
      .then(function (ctx) {
        var wrap = document.createElement('div');
        wrap.className = 'mod-root em-shell ' + (ctx.doc.body.className || '');
        var corpo = ctx.doc.body.cloneNode(true);
        corpo.querySelectorAll('script, nav.abas').forEach(function (n) { n.remove(); });
        corpo.querySelectorAll('img[src]').forEach(function (img) {
          img.src = new URL(img.getAttribute('src'), new URL('./' + nome + '/', location.href)).href;
        });
        while (corpo.firstChild) wrap.append(corpo.firstChild);
        ctx.root.append(wrap);
        window.NexusShellRoot = { root: ctx.root, wrap: wrap, host: host };
        var fila = Promise.resolve();
        cfg.js.forEach(function (src) {
          fila = fila.then(function () { return carregarScript(src); });
        });
        return fila.then(function () { window.NexusShellRoot = null; });
      })
      .then(function () {
        /* Dois frames para o navegador pintar a tela montada (ainda oculta)
           antes de ela poder virar a tela visível. */
        return new Promise(function (resolve) {
          requestAnimationFrame(function () { requestAnimationFrame(resolve); });
        });
      })
      .then(function () { prontos[nome] = true; })
      .catch(function (e) {
        window.NexusShellRoot = null;
        delete carregados[nome];   // permite tentar de novo ao reabrir a aba
        throw e;
      });
    filaMontagem = carregados[nome].catch(function () {});
    return carregados[nome];
  }

  function aplicar(nome) {
    atual = nome;
    ABAS.concat(['calendario']).forEach(function (n) {
      var tela = document.getElementById('tela-' + n);
      if (tela) tela.hidden = n !== nome;
    });
    window.dispatchEvent(new CustomEvent('nexus:aba', { detail: nome }));
  }

  function mostrar(nome) {
    if (ABAS.indexOf(nome) < 0 && nome !== 'calendario') nome = 'hoje';
    var meuPedido = ++pedido;
    ABAS.forEach(function (n) {
      var b = botoes[n]; if (!b) return;
      var ativa = n === nome || (nome === 'calendario' && n === 'hoje');
      b.classList.toggle('ativa', ativa);
      if (ativa) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (location.hash !== '#' + nome) history.replaceState(null, '', '#' + nome);
    document.title = nome === 'hoje' ? 'Nexus — Hoje'
      : 'Nexus — ' + nome.charAt(0).toUpperCase() + nome.slice(1);
    if (nome === 'hoje' || prontos[nome]) { aplicar(nome); return; }
    /* Módulo ainda montando: mantém a tela atual visível (sem frame vazio)
       e só troca quando estiver pronto, se o pedido ainda for o último. */
    montar(nome).then(function () {
      if (meuPedido === pedido) aplicar(nome);
    }).catch(function () {
      if (meuPedido === pedido) aplicar(nome);   // erro: mostra mesmo assim, tenta de novo ao reabrir
    });
  }

  Object.keys(botoes).forEach(function (n) {
    botoes[n].addEventListener('click', function () { mostrar(n); });
  });

  /* Links internos abrem a tela correspondente, sem sair do app.
     Dentro do Shadow DOM o clique chega retargetado ao host, entao o
     alvo real vem de composedPath(); sem isso o 'voltar' do calendario
     (href='../') resolvia a partir da raiz do shell e escapava do
     subpath do projeto (/TarefasIOS/) para a raiz do GitHub Pages (404). */
  document.addEventListener('click', function (e) {
    var caminho = e.composedPath ? e.composedPath() : [e.target];
    var a = null;
    for (var i = 0; i < caminho.length; i++) {
      var n = caminho[i];
      if (n && n.tagName === 'A' && n.getAttribute && n.getAttribute('href')) { a = n; break; }
    }
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var m = /^\.\/(tarefas|treinos|investimentos|mercado|calendario)\/?(#.*)?$/.exec(href)
      || /^\.\.\/(tarefas|treinos|investimentos|mercado|calendario)\/?(#.*)?$/.exec(href);
    if (m) { e.preventDefault(); mostrar(m[1]); return; }
    if (/^\.\.\/?(#hoje)?$/.test(href) || href === '#hoje') {
      e.preventDefault(); mostrar('hoje');
    }
  });

  /* Ajustes: mostrar/ocultar abas (Hoje sempre). Preferência em abas.js. */
  var btnAjustes = document.getElementById('btn-ajustes');
  var painel = document.getElementById('painel-abas');
  if (btnAjustes && painel && window.NexusAbas) {
    var sincronizar = function () {
      var vis = window.NexusAbas.aplicar();
      painel.querySelectorAll('[data-aba-vis]').forEach(function (c) { c.checked = vis[c.dataset.abaVis]; });
    };
    btnAjustes.addEventListener('click', function () {
      painel.hidden = !painel.hidden;
      btnAjustes.setAttribute('aria-expanded', String(!painel.hidden));
      if (!painel.hidden) sincronizar();
    });
    painel.addEventListener('change', function (e) {
      var c = e.target.closest('[data-aba-vis]'); if (!c) return;
      var vis = window.NexusAbas.ler(); vis[c.dataset.abaVis] = c.checked;
      window.NexusAbas.salvar(vis); sincronizar();
      if (!c.checked && location.hash === '#' + c.dataset.abaVis) mostrar('hoje');
    });
    sincronizar();
  }

  /* Toggle sol/lua: escolha manual persiste em nexus.tema e vale para
     o shell e todos os hosts shadow (ver js/raiz.js, NexusTema).
     Reaplica aqui porque os hosts ja existem neste ponto. */
  var btnTema = document.getElementById('btn-tema');
  if (window.NexusTema) {
    window.NexusTema.aplicar();
    if (btnTema) btnTema.addEventListener('click', function () { window.NexusTema.alternar(); });
  }

  /* Um service worker só, na raiz, para o app inteiro funcionar offline. */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }

  window.addEventListener('hashchange', function () { mostrar(location.hash.slice(1) || 'hoje'); });
  mostrar(location.hash.slice(1) || 'hoje');

  /* Pré-monta os módulos em segundo plano (um por vez, sem travar a tela
     atual) para a primeira troca de aba já ser instantânea. */
  function preMontar() {
    ['tarefas', 'treinos', 'investimentos', 'mercado', 'calendario'].forEach(function (nome) {
      montar(nome).catch(function () { /* tenta de novo ao abrir a aba */ });
    });
  }
  if ('requestIdleCallback' in window) requestIdleCallback(preMontar, { timeout: 2000 });
  else setTimeout(preMontar, 300);
})();
