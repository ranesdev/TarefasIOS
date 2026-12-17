/* Nexus — quais abas ficam a mostra (preferencia do aparelho).
   Chave propria, sem tocar nas chaves de dados dos modulos.
   Hoje sempre visivel; as outras quatro podem ser ocultadas nos ajustes. */
(function () {
  'use strict';
  var CHAVE = 'nexus.abas.v1';
  var MODULOS = ['tarefas', 'treinos', 'investimentos', 'mercado'];
  function ler() {
    var pref = {};
    try { pref = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { pref = {}; }
    var vis = {};
    MODULOS.forEach(function (m) { vis[m] = pref[m] !== false; });
    return vis;
  }
  function salvar(vis) {
    try { localStorage.setItem(CHAVE, JSON.stringify(vis)); } catch (e) { /* sem espaco: ignora */ }
  }
  function aplicar() {
    var vis = ler();
    document.querySelectorAll('.abas .aba').forEach(function (a) {
      var nome = a.getAttribute('data-aba');
      if (!nome) {
        var href = a.getAttribute('href') || '';
        MODULOS.forEach(function (m) { if (href.indexOf(m + '/') >= 0) nome = m; });
      }
      if (nome && MODULOS.indexOf(nome) >= 0) a.hidden = !vis[nome];
    });
    return vis;
  }
  window.NexusAbas = { MODULOS: MODULOS, ler: ler, salvar: salvar, aplicar: aplicar };
  aplicar();
})();
