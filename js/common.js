{
/* Shell etapa 2: document/window limitados a raiz do modulo (ver js/raiz.js) */
const document = globalThis.NexusRaiz.documento();
const window = globalThis.NexusRaiz.janela();
/* Utilidades compartilhadas (sem dependências, sem innerHTML). Idêntico em todos os apps. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  function el(tag, attrs) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'text') n.textContent = v;
      else if (k === 'class') n.className = v;
      else n.setAttribute(k, v === true ? '' : String(v));
    }
    for (let i = 2; i < arguments.length; i++) { const c = arguments[i]; if (c) n.append(c); }
    return n;
  }
  const NS = 'http://www.w3.org/2000/svg';
  function svgCheck() {
    const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    for (const [k, v] of [['width', '14'], ['height', '14'], ['viewBox', '0 0 24 24'], ['aria-hidden', 'true']]) s.setAttribute(k, v);
    for (const [k, v] of [['d', 'M5 12.5l4.5 4.5L19 7.5'], ['fill', 'none'], ['stroke', '#fff'], ['stroke-width', '3.4'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) p.setAttribute(k, v);
    s.append(p); return s;
  }
  const brl = (v) => (Number.isFinite(v) ? v : 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  // aceita "12,50", "1.234,56" e "12.5"; nunca negativo
  function num(x) {
    let s = String(x == null ? '' : x).trim();
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    const n = parseFloat(s);
    return Number.isFinite(n) && n > 0 ? Math.min(n, 1e9) : 0;
  }
  const txt = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const lerLS = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const gravarLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignora */ } };

  let tt;
  function toast(msg, rot, fn) {
    const t = $('#toast');
    t.replaceChildren(el('span', { text: msg }));
    t.classList.toggle('acao', !!fn);
    if (fn) {
      const b = el('button', { type: 'button', class: 'toast-btn', text: rot || 'Desfazer' });
      b.addEventListener('click', () => { t.classList.remove('show'); clearTimeout(tt); fn(); });
      t.append(b);
    }
    t.classList.add('show');
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove('show'), fn ? 6000 : 2400);
  }
  function abrir(id) { const o = $('#' + id); o.classList.add('open'); o.setAttribute('aria-hidden', 'false'); }
  function fechar(id) { const o = $('#' + id); o.classList.remove('open'); o.setAttribute('aria-hidden', 'true'); }
  document.addEventListener('click', (e) => { if (e.target.classList && e.target.classList.contains('overlay') && e.target.id === 'ov-backup') fechar('ov-backup'); });

  // Segmented control + slider (+ deslizar com o dedo). n = número de abas (2 ou 3)
  function tabs(n, onChange) {
    const segs = document.querySelectorAll('.seg'), pill = $('#tab-indicator'), slider = $('#slider'), vp = $('#viewport');
    $('.app').style.setProperty('--n', String(n));
    let atual = 0;
    function ir(i) {
      i = Math.max(0, Math.min(n - 1, i)); atual = i;
      pill.style.transform = `translateX(${i * 100}%)`;
      slider.style.transform = `translateX(${-i * 100 / n}%)`;
      segs.forEach((s, k) => { s.classList.toggle('active', k === i); s.setAttribute('aria-selected', String(k === i)); });
      if (onChange) onChange(i);
    }
    segs.forEach((s, k) => s.addEventListener('click', () => ir(k)));
    let x0 = 0, y0 = 0, t0 = 0;
    vp.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); }, { passive: true });
    vp.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - t0 < 600) ir(atual + (dx < 0 ? 1 : -1));
    }, { passive: true });
    ir(0);
    return ir;
  }

  // Anel de progresso do cabeçalho (0..1, ou null para "–")
  function anel(p, rotulo, estourou) {
    const ring = $('#ring');
    $('#ring-bar').style.strokeDashoffset = String(138.23 * (1 - Math.max(0, Math.min(1, p || 0))));
    $('#ring-label').textContent = p == null ? '–' : Math.min(100, Math.round(p * 100)) + '%';
    ring.classList.toggle('over', !!estourou);
    ring.setAttribute('aria-label', rotulo);
  }

  // Backup por copiar/colar (o Safari pode apagar dados de sites pouco usados)
  function backup(get, set) {
    const ta = $('#bk-texto');
    $('#bk-abrir').addEventListener('click', () => { ta.value = JSON.stringify(get()); abrir('ov-backup'); });
    $('#bk-fechar').addEventListener('click', () => fechar('ov-backup'));
    $('#bk-copiar').addEventListener('click', async () => {
      ta.focus(); ta.select();
      try { await navigator.clipboard.writeText(ta.value); toast('Copiado'); }
      catch (e) { try { document.execCommand('copy'); toast('Copiado'); } catch (e2) { toast('Selecione e copie o texto'); } }
    });
    $('#bk-importar').addEventListener('click', () => {
      let o; try { o = JSON.parse(ta.value); } catch (e) { toast('Texto inválido'); return; }
      if (!confirm('Substituir os dados atuais pelo backup?')) return;
      if (!set(o)) { toast('Backup não reconhecido'); return; }
      fechar('ov-backup'); toast('Backup importado');
    });
  }

  // iOS: contêineres com overflow:hidden nunca devem rolar (evita o cabeçalho "sumir" e a tela travar).
  // Por isso NÃO se usa scrollIntoView em campos de formulário.
  function travar() {
    for (const n of [$('.app'), $('.viewport'), document.scrollingElement]) if (n && (n.scrollTop || n.scrollLeft)) { n.scrollTop = 0; n.scrollLeft = 0; }
  }
  for (const n of [$('.app'), $('.viewport')]) if (n) n.addEventListener('scroll', travar, { passive: true });
  window.addEventListener('scroll', travar, { passive: true });
  document.addEventListener('focusout', () => setTimeout(() => {
    const a = document.activeElement;
    if (!a || !a.matches || !a.matches('input, textarea, select')) { window.scrollTo(0, 0); travar(); }
  }, 150));

  if (window.visualViewport) {
    const vv = window.visualViewport;
    const ajustar = () => {
      const a = document.activeElement, campo = a && a.matches && a.matches('input, textarea, select');
      const kb = Math.round(window.innerHeight - vv.height - vv.offsetTop);
      $('.app').style.setProperty('--kb', (campo && kb > 120 ? kb : 0) + 'px');
      travar();
    };
    vv.addEventListener('resize', ajustar); vv.addEventListener('scroll', ajustar);
    document.addEventListener('focusout', () => setTimeout(ajustar, 200));
  }

  if (!globalThis.NexusRaiz.emShell() && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
  globalThis.App = { $, el, svgCheck, brl, num, txt, uid, lerLS, gravarLS, toast, abrir, fechar, tabs, anel, backup, travar };
})();
}
