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

  realWin.NexusRaiz = { documento: documento, janela: janela, emShell: emShell };
})();
