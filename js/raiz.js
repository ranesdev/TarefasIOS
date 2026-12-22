/* Nexus — raiz de cada módulo.
   No shell (etapa 2, sem iframe) cada módulo vive num Shadow DOM próprio:
   IDs e classes repetidos não colidem e o CSS fica contido. Este ajudante
   entrega aos scripts do módulo um `document`/`window` limitados à sua raiz.
   Na página direta do módulo, entrega os objetos reais, sem mudar nada. */
(function () {
  'use strict';
  var realDoc = document, realWin = window;

  function contexto() { return realWin.NexusShellRoot || null; }
  function emShell() { return !!contexto() || location.search.indexOf('shell') >= 0; }

  function documento() {
    var ctx = contexto();
    if (!ctx) return realDoc;
    var root = ctx.root, wrap = ctx.wrap;
    return {
      body: wrap,
      scrollingElement: null,
      get hidden() { return realDoc.hidden; },
      get activeElement() { return root.activeElement; },
      querySelector: function (s) { return root.querySelector(s); },
      querySelectorAll: function (s) { return root.querySelectorAll(s); },
      getElementById: function (id) { return root.getElementById(id); },
      createElement: function (t) { return realDoc.createElement(t); },
      createElementNS: function (ns, t) { return realDoc.createElementNS(ns, t); },
      createDocumentFragment: function () { return realDoc.createDocumentFragment(); },
      execCommand: function (c) { return realDoc.execCommand(c); },
      addEventListener: function (tipo, fn, opts) {
        if (tipo === 'visibilitychange') { realDoc.addEventListener(tipo, fn, opts); return; }
        root.addEventListener(tipo, fn, opts);
      },
      removeEventListener: function (tipo, fn, opts) {
        if (tipo === 'visibilitychange') { realDoc.removeEventListener(tipo, fn, opts); return; }
        root.removeEventListener(tipo, fn, opts);
      }
    };
  }

  function janela() {
    var ctx = contexto();
    if (!ctx) return realWin;
    var host = ctx.host;
    function visivel() { return host && !host.hidden; }
    return {
      get innerHeight() { return realWin.innerHeight; },
      get visualViewport() { return realWin.visualViewport; },
      addEventListener: function (tipo, fn, opts) {
        realWin.addEventListener(tipo, function (e) { if (visivel()) fn(e); }, opts);
      },
      removeEventListener: function (tipo, fn, opts) { realWin.removeEventListener(tipo, fn, opts); },
      scrollTo: function (x, y) { if (visivel()) realWin.scrollTo(x, y); }
    };
  }


  /* Tema manual (2026-12-22): toggle sol/lua persiste em nexus.tema
     ('light'/'dark'; ausente = aparelho). Aplica data-tema no <html> e
     nos hosts shadow (.tela-modulo) para o CSS :root/:host([data-tema])
     vencer o prefers-color-scheme nos dois sentidos, sem quebrar quem
     nunca escolheu. Carregado no <head> do shell/calendario: o <html>
     ja nasce com o tema certo, sem flash; o shell reaplica nos hosts.
     Storage bloqueado/corrompido nao quebra: a escolha vale na sessao. */
  var CHAVE_TEMA = 'nexus.tema';
  var temaMemoria = null;
  function temaSalvo() {
    if (temaMemoria) return temaMemoria;
    try {
      var t = localStorage.getItem(CHAVE_TEMA);
      return t === 'light' || t === 'dark' ? t : null;
    } catch (e) { return null; }
  }
  function temaEfetivo() {
    return temaSalvo() || (realWin.matchMedia &&
      realWin.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  }
  function aplicarTema() {
    var salvo = temaSalvo(), efetivo = temaEfetivo();
    var raiz = realDoc.documentElement;
    if (salvo) raiz.setAttribute('data-tema', salvo);
    else raiz.removeAttribute('data-tema');
    realDoc.querySelectorAll('.tela-modulo').forEach(function (host) {
      if (salvo) host.setAttribute('data-tema', salvo);
      else host.removeAttribute('data-tema');
    });
    var cor = efetivo === 'light' ? '#eee9db' : '#0a0b0f';
    realDoc.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      m.setAttribute('content', cor);
    });
    var btn = realDoc.getElementById('btn-tema');
    if (btn) {
      btn.setAttribute('aria-pressed', String(efetivo === 'light'));
      btn.setAttribute('aria-label', efetivo === 'light' ? 'Modo escuro' : 'Modo claro');
    }
    return efetivo;
  }
  function alternarTema() {
    var novo = temaEfetivo() === 'light' ? 'dark' : 'light';
    temaMemoria = novo;
    try { localStorage.setItem(CHAVE_TEMA, novo); } catch (e) { /* vale na sessao */ }
    aplicarTema();
    return novo;
  }
  realWin.NexusTema = { aplicar: aplicarTema, alternar: alternarTema,
    efetivo: temaEfetivo, salvo: temaSalvo };
  if (realWin.matchMedia) {
    var mq = realWin.matchMedia('(prefers-color-scheme: light)');
    var aoMudarAparelho = function () { if (!temaSalvo()) aplicarTema(); };
    if (mq.addEventListener) mq.addEventListener('change', aoMudarAparelho);
    else if (mq.addListener) mq.addListener(aoMudarAparelho);
  }
  realWin.addEventListener('storage', function (e) {
    if (e.key === CHAVE_TEMA) { temaMemoria = null; aplicarTema(); }
  });
  aplicarTema();

  realWin.NexusRaiz = { documento: documento, janela: janela, emShell: emShell };
})();
