/* Nexus shell (etapa 1): abas abrem dentro do app, sem trocar de pagina.
   Cada modulo continua na sua pasta, com suas chaves de dados; o shell so
   mostra/esconde as telas e mantem cada modulo vivo depois da 1a abertura. */
(function () {
  'use strict';
  var ABAS = ['hoje', 'tarefas', 'treinos', 'investimentos', 'mercado'];
  var botoes = {};
  document.querySelectorAll('[data-aba]').forEach(function (b) { botoes[b.dataset.aba] = b; });

  function mostrar(nome) {
    if (ABAS.indexOf(nome) < 0 && nome !== 'calendario') nome = 'hoje';
    ABAS.concat(['calendario']).forEach(function (n) {
      var tela = document.getElementById('tela-' + n);
      if (!tela) return;
      var ativa = n === nome;
      tela.hidden = !ativa;
      if (ativa) {
        var frame = tela.querySelector('iframe[data-src]');
        if (frame && !frame.getAttribute('src')) frame.setAttribute('src', frame.dataset.src);
      }
    });
    ABAS.forEach(function (n) {
      var b = botoes[n]; if (!b) return;
      var ativa = n === nome || (nome === 'calendario' && n === 'hoje');
      b.classList.toggle('ativa', ativa);
      if (ativa) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (location.hash !== '#' + nome) history.replaceState(null, '', '#' + nome);
    document.title = nome === 'hoje' ? 'Nexus — Hoje'
      : 'Nexus — ' + nome.charAt(0).toUpperCase() + nome.slice(1);
  }

  Object.keys(botoes).forEach(function (n) {
    botoes[n].addEventListener('click', function () { mostrar(n); });
  });

  /* Cartoes da tela Hoje abrem a aba correspondente, sem sair do app. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || a.closest('.abas')) return;
    var m = /^\.\/(tarefas|treinos|investimentos|mercado|calendario)\/$/.exec(a.getAttribute('href') || '');
    if (m) { e.preventDefault(); mostrar(m[1]); }
  });

  window.addEventListener('hashchange', function () { mostrar(location.hash.slice(1) || 'hoje'); });
  mostrar(location.hash.slice(1) || 'hoje');
})();
