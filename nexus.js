/* ───── shell: tema compartilhado + troca de aba ───── */
const TELAS=['hoje','tarefas','treinos','investimentos','mercado'];
const hosts=TELAS.map(s=>document.getElementById('tela-'+s));
/* monta cada tela no seu Shadow DOM a partir do template dela */
for(const s of TELAS){
  const host=document.getElementById('tela-'+s);
  host.attachShadow({mode:'open'}).appendChild(
    document.getElementById('tpl-'+s).content.cloneNode(true));
}
function aplicaTema(claro){
  const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.setAttribute('content',claro?'#eee9db':'#0a0b0f');
  document.documentElement.classList.toggle('light',claro);
  document.body.classList.toggle('light',claro);
  hosts.forEach(h=>{
    h.classList.toggle('light',claro);
    const t=h.shadowRoot&&h.shadowRoot.querySelector('button.toggle');
    if(t){t.setAttribute('aria-pressed',String(claro));t.setAttribute('aria-label',claro?'Modo escuro':'Modo claro');}
  });
}
window.__nxTema=function(t){ /* legado do Mercado: tema salvo antigo */
  aplicaTema(t==='light');
  try{localStorage.setItem('nexus.tema',t)}catch(e){}
};
function alternaTema(){
  const claro=!document.body.classList.contains('light');
  aplicaTema(claro);
  try{localStorage.setItem('nexus.tema',claro?'light':'dark')}catch(e){}
}
(function(){var t=null;try{t=localStorage.getItem('nexus.tema')}catch(e){}
  aplicaTema(t==='light'||(!t&&window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches));})();

let abaAtual=null;
const rolagem={};
function abreAba(slug){
  if(!TELAS.includes(slug))slug='hoje';
  if(abaAtual&&abaAtual!==slug){
    rolagem[abaAtual]=document.getElementById('tela-'+abaAtual).scrollTop;
    /* foco dentro da tela que vai sumir volta pra aba, nao se perde no body */
    if(document.activeElement===document.getElementById('tela-'+abaAtual))
      document.getElementById('aba-'+slug).focus();
  }
  abaAtual=slug;
  for(const s of TELAS){
    const host=document.getElementById('tela-'+s),ativa=s===slug;
    host.classList.toggle('ativa',ativa);
    host.toggleAttribute('inert',!ativa);
    host.setAttribute('aria-hidden',String(!ativa));
    const btn=document.getElementById('aba-'+s);
    btn.classList.toggle('active',ativa);
    btn.setAttribute('aria-selected',String(ativa));
    btn.tabIndex=ativa?0:-1;
  }
  document.getElementById('tela-'+slug).scrollTop=rolagem[slug]||0;
  document.title=slug==='hoje'?'nexus.':'nexus. '+slug;
  try{history.replaceState(null,'','#'+slug)}catch(e){}
}
document.querySelector('nav').addEventListener('click',e=>{
  const btn=e.target.closest('button[data-aba]');
  if(btn)abreAba(btn.dataset.aba);
});
document.querySelector('nav').addEventListener('keydown',e=>{
  if(e.key==='Home'||e.key==='End'){
    const prox=e.key==='Home'?TELAS[0]:TELAS[TELAS.length-1];
    abreAba(prox);document.getElementById('aba-'+prox).focus();return;
  }
  if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
  const i=TELAS.indexOf(abaAtual),d=e.key==='ArrowRight'?1:-1;
  const prox=TELAS[(i+d+TELAS.length)%TELAS.length];
  abreAba(prox);document.getElementById('aba-'+prox).focus();
});
window.addEventListener('hashchange',()=>abreAba(location.hash.slice(1)));
abreAba(location.hash.slice(1)||'hoje');

/* ───── Hoje ───── */
(function(){const host=document.getElementById('tela-hoje');const root=host.shadowRoot;
function atualizaHoje__hoje(){
  const rows=[...root.querySelectorAll('.row:not([data-chegar])')];
  const done=rows.filter(r=>r.classList.contains('done')).length;
  const prog=root.getElementById('progresso');
  prog.innerHTML=rows.map((_,i)=>'<i class="'+(i<done?'on':'')+'"></i>').join('');
  prog.setAttribute('role','img');
  prog.setAttribute('aria-label','Progresso do foco: '+done+' de '+rows.length);
  /* foco fechado: a frase do topo troca, sem festa */
  root.getElementById('hoje-status').textContent=(rows.length&&done===rows.length)?'Foco do dia fechado.':baseStatus;
}
/* ═══ ESCALA E TREINO — EDITE AQUI se a escala mudar ═══
   PLANTAO_BASE: um dia (aaaa-mm-dd) em que ele trabalha; o 12x36 alterna a partir dele.
   Referencia real: 16/12/2026 folga, 19 plantao, 20 folga, 21 plantao, 22 folga, 23 plantao.
   PLANTAO_HORA: horario registrado (10h-22h), referencia editavel, nao permanente.
   TREINO_PAUSADO: ciclo ABC pausado (sem treino 20 e 21/12/2026); reancorar so quando ele retomar:
   ponha TREINO_PAUSADO=false e TREINO_BASE no dia/treino da retomada (0=A, 1=B, 2=C, 3=descanso). */
const PLANTAO_BASE='2026-12-21', PLANTAO_HORA='10h–22h';
const TREINO_PAUSADO=true;
const TREINO_BASE={data:'2026-12-21',treino:0}, CICLO=['Treino A','Treino B','Treino C','Descanso'];
let baseStatus='Uma coisa por vez. O ponto decide.';
const diasDesde=(iso,d)=>{const[a,m,dd]=iso.split('-').map(Number);return Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(a,m-1,dd))/864e5)};
const ehPlantaoBase=d=>((diasDesde(PLANTAO_BASE,d)%2)+2)%2===0;
const treinoDe=d=>CICLO[(((diasDesde(TREINO_BASE.data,d)+TREINO_BASE.treino)%4)+4)%4];
/* Exceções do calendário (troca de plantão, folga extra): chave nova própria,
   mapa aaaa-mm-dd -> 'plantao'|'folga'. Exceção vence a base 12x36. */
const CHAVE_EXCECOES='nexus.escala.excecoes.v1';
let excecoes={};
try{const lido=JSON.parse(localStorage.getItem(CHAVE_EXCECOES)||'{}');
  if(lido&&typeof lido==='object')for(const k in lido)
    if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&(lido[k]==='plantao'||lido[k]==='folga'))excecoes[k]=lido[k];
}catch(e){excecoes={}}
const chaveData=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const temExcecao=d=>Object.prototype.hasOwnProperty.call(excecoes,chaveData(d));
const ehPlantao=d=>temExcecao(d)?excecoes[chaveData(d)]==='plantao':ehPlantaoBase(d);
const gravaExcecoes=()=>{try{localStorage.setItem(CHAVE_EXCECOES,JSON.stringify(excecoes))}catch(e){}};
window.NEXUS_ESCALA={CICLO,treinoDe,diasDesde,TREINO_BASE,TREINO_PAUSADO,ehPlantao,ehPlantaoBase}; /* Treinos usa o mesmo ciclo */
function aplicaEscala__hoje(){
  const h=new Date(),am=new Date(h.getFullYear(),h.getMonth(),h.getDate()+1);
  const pl=ehPlantao(h),plA=ehPlantao(am);
  baseStatus=pl?'Plantão hoje · '+PLANTAO_HORA:'Folga hoje.';
  root.getElementById('chegar').classList.toggle('oculto',!pl);
  root.getElementById('amanha-titulo').textContent=(plA?'Plantão · '+PLANTAO_HORA:'Folga')+(TREINO_PAUSADO?' · treino pausado':' · '+treinoDe(am));
  root.getElementById('amanha-det').classList.toggle('oculto',!plA);
  atualizaHoje__hoje();
}
const DIAS=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
function atualizaDia__hoje(){root.getElementById('dia-semana').textContent=DIAS[new Date().getDay()];aplicaEscala__hoje();const ov=root.getElementById('calendario-escala');if(ov&&!ov.classList.contains('oculto')&&typeof renderCalendario==='function')renderCalendario();}
atualizaDia__hoje();
setInterval(atualizaDia__hoje,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)atualizaDia__hoje()});

/* ───── Calendário de escala (Mescla 1): 14 dias + mês, sheet sobre o Hoje ───── */
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const MESES_CURTO=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const DIAS_CURTO=['dom','seg','ter','qua','qui','sex','sáb'];
const calOverlay=root.getElementById('calendario-escala');
let calSelecionado=new Date(), calMes=new Date(calSelecionado.getFullYear(),calSelecionado.getMonth(),1);
const mesmoDia=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
function calBotaoDia(d,classe){
  const b=document.createElement('button');b.type='button';
  const pl=ehPlantao(d);
  b.className=classe+(pl?' plantao':'')+(mesmoDia(d,new Date())?' hoje':'')
    +(mesmoDia(d,calSelecionado)?' selecionado':'')+(temExcecao(d)?' excecao':'');
  b.setAttribute('aria-label',DIAS[d.getDay()]+', '+d.getDate()+' de '+MESES[d.getMonth()]
    +': '+(pl?'plantão '+PLANTAO_HORA:'folga')+(temExcecao(d)?', exceção da escala':''));
  b.setAttribute('aria-pressed',String(mesmoDia(d,calSelecionado)));
  b.addEventListener('click',()=>{calSelecionado=new Date(d.getFullYear(),d.getMonth(),d.getDate());
    calMes=new Date(d.getFullYear(),d.getMonth(),1);renderCalendario();});
  return b;
}
function renderCalendario(){
  const hoje=new Date();
  /* próxima folga a partir de amanhã */
  let prox=null;
  for(let i=1;i<=366;i++){const d=new Date(hoje.getFullYear(),hoje.getMonth(),hoje.getDate()+i);
    if(!ehPlantao(d)){prox=d;break}}
  root.getElementById('cal-proxima-folga').innerHTML=prox
    ?'Próxima folga: <b>'+DIAS_CURTO[prox.getDay()]+' · '+prox.getDate()+' '+MESES_CURTO[prox.getMonth()]+'</b>':'';
  /* faixa dos próximos 14 dias */
  const faixa=root.getElementById('cal-faixa');faixa.innerHTML='';
  for(let i=0;i<14;i++){
    const d=new Date(hoje.getFullYear(),hoje.getMonth(),hoje.getDate()+i);
    const b=calBotaoDia(d,'cal-chip');
    b.innerHTML='<span class="sem">'+DIAS_CURTO[d.getDay()]+'</span><span class="num">'+d.getDate()
      +'</span><span class="mes">'+MESES_CURTO[d.getMonth()]+'</span><i class="cal-ponto"></i>';
    faixa.appendChild(b);
  }
  /* mês enxuto, seg–dom */
  root.getElementById('cal-mes-titulo').textContent=MESES[calMes.getMonth()]+' '+calMes.getFullYear();
  const grade=root.getElementById('cal-grade');grade.innerHTML='';
  const vazios=(new Date(calMes.getFullYear(),calMes.getMonth(),1).getDay()+6)%7;
  for(let i=0;i<vazios;i++){const v=document.createElement('span');v.className='cal-dia vazio';grade.appendChild(v)}
  const total=new Date(calMes.getFullYear(),calMes.getMonth()+1,0).getDate();
  for(let n=1;n<=total;n++){
    const d=new Date(calMes.getFullYear(),calMes.getMonth(),n);
    const b=calBotaoDia(d,'cal-dia');
    b.innerHTML=n+'<i class="cal-ponto"></i>';
    grade.appendChild(b);
  }
  /* detalhe do dia selecionado */
  const d=calSelecionado,pl=ehPlantao(d);
  const amanha=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);
  const extras=[TREINO_PAUSADO?'treino pausado':treinoDe(d).toLowerCase()];
  if(pl)extras.push('ônibus cerca de 1h antes');
  if(ehPlantao(amanha))extras.push('véspera: mochila e marmita');
  if(temExcecao(d))extras.push('exceção da escala base');
  root.getElementById('cal-detalhe').innerHTML=
    '<div class="data">'+DIAS[d.getDay()]+' · '+d.getDate()+' '+MESES_CURTO[d.getMonth()]+' '+d.getFullYear()+'</div>'
    +'<div class="estado">'+(pl?'Plantão · '+PLANTAO_HORA:'Folga')+'</div>'
    +'<div class="extra">'+extras.join(' · ')+'</div>';
  const btnExc=root.getElementById('cal-alternar-excecao');
  btnExc.textContent=temExcecao(d)?'Voltar à escala base neste dia'
    :(pl?'Marcar este dia como folga (exceção)':'Marcar este dia como plantão (exceção)');
  btnExc.classList.toggle('ativa',temExcecao(d));
}
function abreCalendario(){
  const hoje=new Date();
  calSelecionado=new Date(hoje.getFullYear(),hoje.getMonth(),hoje.getDate());
  calMes=new Date(hoje.getFullYear(),hoje.getMonth(),1);
  renderCalendario();
  calOverlay.classList.remove('oculto');
  root.getElementById('abrir-calendario').setAttribute('aria-expanded','true');
  root.getElementById('fechar-calendario').focus();
}
function fechaCalendario(){
  calOverlay.classList.add('oculto');
  root.getElementById('abrir-calendario').setAttribute('aria-expanded','false');
  root.getElementById('abrir-calendario').focus();
}
root.getElementById('abrir-calendario').addEventListener('click',abreCalendario);
root.getElementById('fechar-calendario').addEventListener('click',fechaCalendario);
root.getElementById('cal-mes-anterior').addEventListener('click',()=>{
  calMes=new Date(calMes.getFullYear(),calMes.getMonth()-1,1);renderCalendario();});
root.getElementById('cal-mes-proximo').addEventListener('click',()=>{
  calMes=new Date(calMes.getFullYear(),calMes.getMonth()+1,1);renderCalendario();});
root.getElementById('cal-voltar-hoje').addEventListener('click',()=>{
  const hoje=new Date();
  calSelecionado=new Date(hoje.getFullYear(),hoje.getMonth(),hoje.getDate());
  calMes=new Date(hoje.getFullYear(),hoje.getMonth(),1);renderCalendario();});
root.getElementById('cal-alternar-excecao').addEventListener('click',()=>{
  const k=chaveData(calSelecionado);
  if(temExcecao(calSelecionado))delete excecoes[k];
  else excecoes[k]=ehPlantaoBase(calSelecionado)?'folga':'plantao';
  gravaExcecoes();aplicaEscala__hoje();renderCalendario();
});
root.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!calOverlay.classList.contains('oculto'))fechaCalendario();
});
function marcaHoje__hoje(row){
  row.classList.toggle('done');
  row.setAttribute('aria-checked',row.classList.contains('done'));
  atualizaHoje__hoje();
}
root.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('#chegar-head')){e.preventDefault();e.target.click();return}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('.row')){e.preventDefault();marcaHoje__hoje(e.target)}
});
atualizaHoje__hoje();
window.atualizaHoje__hoje=atualizaHoje__hoje;
window.marcaHoje__hoje=marcaHoje__hoje;
/* clique delegado: substitui os onclick inline da tela */
root.addEventListener('click',e=>{
  const hc=e.target.closest('#chegar-head');
  if(hc){const f=hc.parentElement.classList.toggle('closed');hc.setAttribute('aria-expanded',!f);return}
  const el=e.target.closest('[data-acao]');if(!el)return;
  const a=el.dataset.acao;
  if(a==='alternaTema()'){alternaTema();}
  else if(a==='marcaHoje__hoje(this)'){marcaHoje__hoje(el);}
});
})();

/* ───── Tarefas ───── */
(function(){const host=document.getElementById('tela-tarefas');const root=host.shadowRoot;
function refresh__tarefas(card){
  const rows=[...card.querySelectorAll('.row')];
  const done=rows.filter(r=>r.classList.contains('done')).length;
  const count=card.querySelector('.count');
  count.textContent=done+'/'+rows.length;
  count.classList.toggle('full',done===rows.length);
  const prog=card.querySelector('.progress');
  prog.innerHTML=rows.map((_,i)=>'<i class="'+(i<done?'on':'')+'"></i>').join('');
  prog.setAttribute('role','img');
  prog.setAttribute('aria-label','Progresso: '+done+' de '+rows.length);
}
function abreCard__tarefas(head){
  const fechado=head.parentElement.classList.toggle('closed');
  head.setAttribute('aria-expanded',!fechado);
}
function toggleRow__tarefas(row){
  row.classList.toggle('done');
  row.setAttribute('aria-checked',row.classList.contains('done'));
  refresh__tarefas(row.closest('[data-task]'));
}
root.querySelectorAll('[data-task]').forEach(refresh__tarefas);
root.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  if(e.target.matches('.row')){e.preventDefault();toggleRow__tarefas(e.target)}
  else if(e.target.matches('.task-head')){e.preventDefault();abreCard__tarefas(e.target)}
});
window.refresh__tarefas=refresh__tarefas;
window.abreCard__tarefas=abreCard__tarefas;
window.toggleRow__tarefas=toggleRow__tarefas;
/* clique delegado: substitui os onclick inline da tela */
root.addEventListener('click',e=>{
  const el=e.target.closest('[data-acao]');if(!el)return;
  const a=el.dataset.acao;
  if(a==='alternaTema()'){alternaTema();}
  else if(a==='abreCard__tarefas(this)'){abreCard__tarefas(el);}
  else if(a==='toggleRow__tarefas(this)'){toggleRow__tarefas(el);}
});
})();

/* ───── Treinos ───── */
(function(){const host=document.getElementById('tela-treinos');const root=host.shadowRoot;
function refresh__treinos(card){
  const rows=[...card.querySelectorAll('.row')];
  const done=rows.filter(r=>r.classList.contains('done')).length;
  const count=card.querySelector('.count');
  count.textContent=done+'/'+rows.length;
  count.classList.toggle('full',done===rows.length);
  const prog=card.querySelector('.progress');
  prog.innerHTML=rows.map((_,i)=>'<i class="'+(i<done?'on':'')+'"></i>').join('');
  prog.setAttribute('role','img');
  prog.setAttribute('aria-label','Progresso: '+done+' de '+rows.length);
}
function abreCard__treinos(head){
  const fechado=head.parentElement.classList.toggle('closed');
  head.setAttribute('aria-expanded',!fechado);
}
function toggleRow__treinos(row){
  row.classList.toggle('done');
  const feito=row.classList.contains('done');
  const db=row.querySelector('.dotbtn');if(db)db.setAttribute('aria-checked',feito);
  if(feito){registraUlt__treinos(row);iniciaDescanso__treinos(row)}
  else if(rest&&rest.row===row)paraDescanso__treinos();
  refresh__treinos(row.closest('[data-task]'));
}

/* ═══ EDITE: segundos de descanso depois de cada exercício ═══ */
const DESCANSO_S=90;
const SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];

/* dias do ciclo: cada card mostra quando o treino cai (hoje, amanhã, dia da semana), em ordem */
function pintaCiclo__treinos(){
  const E=window.NEXUS_ESCALA;if(!E)return;
  if(E.TREINO_PAUSADO){
    root.getElementById('treino-status').textContent='Ciclo pausado. Retoma quando você disser — sem presumir treino de hoje.';
    root.querySelectorAll('[data-day]').forEach(c=>{
      c.classList.remove('hoje');
      if(c.hasAttribute('data-task')){
        c.querySelector('h2').textContent=c.dataset.day.toUpperCase()+' · pausado';
        c.classList.add('closed');c.querySelector('.task-head').setAttribute('aria-expanded','false');
        c.querySelectorAll('.pill').forEach(p=>{p.textContent='base';p.classList.remove('foco')});
      }else{
        c.querySelector('.mono').textContent='Pausa';
        c.querySelector('.sub').textContent='Descanso do ciclo, quando retomar.';
      }
    });
    return;
  }
  const h=new Date(),prox={},cards=[];
  for(let i=0;i<4;i++){const d=new Date(h.getFullYear(),h.getMonth(),h.getDate()+i),k=E.treinoDe(d);if(!prox[k])prox[k]={i,d}}
  const rot=x=>x.i===0?'hoje':x.i===1?'amanhã':SEM[x.d.getDay()];
  root.querySelectorAll('[data-day]').forEach(c=>{
    const k=c.dataset.day==='descanso'?'Descanso':'Treino '+c.dataset.day.toUpperCase(),x=prox[k];if(!x)return;
    c.classList.toggle('hoje',x.i===0);
    if(c.hasAttribute('data-task')){
      c.querySelector('h2').textContent=c.dataset.day.toUpperCase()+' · '+rot(x);
      const fecha=x.i!==0;c.classList.toggle('closed',fecha);
      c.querySelector('.task-head').setAttribute('aria-expanded',!fecha);
      c.querySelectorAll('.pill').forEach((p,j)=>{const ho=x.i===0&&j===0;p.textContent=ho?'hoje':'base';p.classList.toggle('foco',ho)});
    }else{
      const m=rot(x);c.querySelector('.mono').textContent=m.charAt(0).toUpperCase()+m.slice(1);
      c.querySelector('.sub').textContent='O ciclo recomeça no dia seguinte.';
    }
    cards.push({c,i:x.i});
  });
  const fr=document.createDocumentFragment();
  cards.sort((a,b)=>a.i-b.i).forEach(o=>fr.appendChild(o.c));
  root.querySelector('.viewline').after(fr);
}

/* carga por exercício: ± 2,5 kg, guarda a atual e a da última vez que você concluiu */
const CK='nexus.treinos.carga';let cargas={};
try{cargas=JSON.parse(localStorage.getItem(CK))||{}}catch(e){cargas={}}
if(typeof cargas!=='object'||Array.isArray(cargas))cargas={};
const gravaCargas=()=>{try{localStorage.setItem(CK,JSON.stringify(cargas))}catch(e){}};
const fmtKg=n=>n?String(n).replace('.',',')+' kg':'— kg';
const chaveEx=r=>r.closest('[data-day]').dataset.day+'|'+(r.querySelector('.label').childNodes[0].textContent||'').trim(); /* por exercicio (dia+nome), nao por posicao: trocar a lista nao mistura cargas */
function pintaCarga__treinos(r){
  const c=cargas[chaveEx(r)]||{};
  r.querySelector('.cv').textContent=fmtKg(c.kg);
  r.querySelector('.ult').textContent=c.ult?'última '+fmtKg(c.ult):'';
}
function montaCargas__treinos(){
  root.querySelectorAll('[data-task] .row').forEach(r=>{
    /* interativo dentro de interativo nao: a linha sai do papel de checkbox,
       o ponto vira o checkbox (44px de alvo via padding negativo visual) e
       os botoes de carga ficam irmaos dele, nao filhos de um checkbox */
    r.removeAttribute('role');r.removeAttribute('tabindex');r.removeAttribute('aria-checked');
    const dot=r.querySelector('.dot');
    const btn=document.createElement('button');btn.type='button';btn.className='dotbtn';
    btn.setAttribute('role','checkbox');btn.setAttribute('aria-checked',r.classList.contains('done'));
    btn.setAttribute('aria-label','Marcar exercício');
    dot.replaceWith(btn);btn.appendChild(dot);
    const s=document.createElement('span');s.className='carga';
    s.innerHTML='<button type="button" class="cb" data-d="-1" aria-label="Menos 2,5 quilos">−</button><span class="cv"></span><button type="button" class="cb" data-d="1" aria-label="Mais 2,5 quilos">+</button><span class="ult"></span>';
    r.querySelector('.label').appendChild(s);pintaCarga__treinos(r);
  });
}
function ajustaCarga__treinos(b){
  const r=b.closest('.row'),k=chaveEx(r),c=cargas[k]=cargas[k]||{},d=+b.dataset.d;
  /* sem carga definida, o primeiro + parte de 2,5 kg (passo neutro), nao inventa 10 kg */
  c.kg=Math.max(0,(c.kg||c.ult||0)+d*2.5);
  gravaCargas();pintaCarga__treinos(r);
}
function registraUlt__treinos(r){const c=cargas[chaveEx(r)];if(c&&c.kg){c.ult=c.kg;gravaCargas();pintaCarga__treinos(r)}}

/* descanso: nasce ao marcar o exercício, dentro da lista, e some sozinho */
let rest=null;
function paraDescanso__treinos(){if(!rest)return;clearInterval(rest.iv);clearTimeout(rest.to);rest.el.remove();rest=null}
function pintaDescanso__treinos(){
  if(!rest)return;
  const t=Math.max(0,Math.ceil((rest.fim-Date.now())/1000));
  rest.el.querySelector('.rt').textContent=t?Math.floor(t/60)+':'+String(t%60).padStart(2,'0'):'pronto';
  if(!t&&!rest.acabou){rest.acabou=true;clearInterval(rest.iv);rest.el.querySelector('.rt').setAttribute('aria-live','polite');try{if(navigator.vibrate)navigator.vibrate([120,60,120])}catch(e){} /* avisa e fica visivel ate marcar outro ou desmarcar; nao some sozinho nem ao trocar de aba */}
}
function iniciaDescanso__treinos(row){
  paraDescanso__treinos();
  const el=document.createElement('div');el.className='restline';
  el.innerHTML='<span>descanso</span><span class="rt" role="timer"></span><button type="button" class="mais15">+15 s</button>';
  row.after(el);
  rest={el,row,fim:Date.now()+DESCANSO_S*1000,acabou:false,iv:setInterval(pintaDescanso__treinos,250)};
  pintaDescanso__treinos();
}
function maisDescanso__treinos(){
  if(!rest)return;
  rest.fim+=15000;
  if(rest.acabou){rest.acabou=false;clearTimeout(rest.to);rest.iv=setInterval(pintaDescanso__treinos,250)}
  pintaDescanso__treinos();
}
pintaCiclo__treinos();montaCargas__treinos();
root.querySelectorAll('[data-task]').forEach(refresh__treinos);
root.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  if(e.target.matches('.row')){e.preventDefault();toggleRow__treinos(e.target)}
  else if(e.target.matches('.task-head')){e.preventDefault();abreCard__treinos(e.target)}
  else if(e.target.matches('.viewline')){e.preventDefault();setView__treinos(!host.classList.contains('only-today'))}
});
function setView__treinos(only){
  host.classList.toggle('only-today',only);
  root.getElementById('v-label').textContent=only?'Treino · Hoje':'Todos os treinos';
  root.querySelector('.viewline').setAttribute('aria-checked',only);
  try{localStorage.setItem('nexus.treinos.verTodos', only?'0':'1')}catch(e){}
}
let verTodos=null;try{verTodos=localStorage.getItem('nexus.treinos.verTodos')}catch(e){}
setView__treinos(window.NEXUS_ESCALA&&window.NEXUS_ESCALA.TREINO_PAUSADO?false:verTodos!=='1');
window.refresh__treinos=refresh__treinos;
window.abreCard__treinos=abreCard__treinos;
window.toggleRow__treinos=toggleRow__treinos;
window.setView__treinos=setView__treinos;
/* clique delegado: substitui os onclick inline da tela */
root.addEventListener('click',e=>{
  if(e.target.closest('.mais15')){maisDescanso__treinos();return}
  const cb=e.target.closest('.cb');if(cb){ajustaCarga__treinos(cb);return}
  if(e.target.closest('.carga'))return; /* ajustar carga nao marca exercicio */
  const el=e.target.closest('[data-acao]');if(!el)return;
  const a=el.dataset.acao;
  if(a==='alternaTema()'){alternaTema();}
  else if(a==="setView__treinos(!this.getRootNode().host.classList.contains('only-today'))"){setView__treinos(!host.classList.contains('only-today'));}
  else if(a==='abreCard__treinos(this)'){abreCard__treinos(el);}
  else if(a==='toggleRow__treinos(this)'){toggleRow__treinos(el);}
});
})();

/* ───── Investimentos ───── */
(function(){const host=document.getElementById('tela-investimentos');const root=host.shadowRoot;
const reduz=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const $=(s,r=root)=>r.querySelector(s);
const subsDe=g=>[...g.querySelectorAll('.sub')];

/* Leipzig: 2028, sem mes fechado por ele — sem contagem inventada */
(function(){
  const el=root.getElementById('faltam-leipzig');if(!el)return;
  el.textContent='2028 · mês a definir com você';
})();

/* ═══ EDITE: tempo de segurar (ms). Pra pedir segurar numa subtarefa, ponha data-hold nela no HTML ═══ */
const HOLD_MS=1000;
let hold=null,suprime=false;
root.addEventListener('pointerdown',e=>{
  const s=e.target.closest('.sub[data-hold]');
  if(!s||s.classList.contains('done')||e.button>0)return;
  const t0=performance.now();
  s.classList.add('segurando');
  const fim=()=>{if(!hold)return;cancelAnimationFrame(hold.raf);s.classList.remove('segurando');s.style.removeProperty('--h');hold=null};
  const passo=agora=>{
    const p=Math.min(1,(agora-t0)/HOLD_MS);s.style.setProperty('--h',p);
    if(p>=1){fim();suprime=true;setTimeout(()=>{suprime=false},500);clicaSub__investimentos(s);return}
    hold.raf=requestAnimationFrame(passo);
  };
  hold={x:e.clientX,y:e.clientY,raf:0,fim};
  hold.raf=requestAnimationFrame(passo);
});
const cancelaHold=()=>{if(hold)hold.fim()};
root.addEventListener('pointerup',cancelaHold);
root.addEventListener('pointercancel',cancelaHold);
root.addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10)hold.fim()});
root.addEventListener('contextmenu',e=>{if(e.target.closest('.sub[data-hold]'))e.preventDefault()});

/* ───── card: contador, bolinhas, "completo" e placar ───── */
function refresh__investimentos(card){
  const goals=[...card.querySelectorAll('.goal')];
  const done=goals.filter(g=>g.classList.contains('done')).length;
  const completo=done===goals.length;
  const count=$('.count',card);
  count.textContent=done+'/'+goals.length;
  count.classList.toggle('full',completo);
  card.classList.toggle('completo',completo);
  $('.progress',card).innerHTML=goals.map((_,i)=>'<i class="'+(i<done?'on':'')+'"></i>').join('');
  if(card.hasAttribute('data-placar')) atualizaPlacar__investimentos(card,completo);
}

/* ───── placar de estação do Leipzig ───── */
const STATUS=[['GEPLANT','planejado'],['UNTERWEGS','em caminho'],['ANGEKOMMEN','chegou']];
const N_FLAP=10, flapEl=$('#flap'), glossEl=$('#gloss');
let placarSt=-1;
for(let i=0;i<N_FLAP;i++){const t=document.createElement('span');t.className='fl';flapEl.appendChild(t);}
function setPlacar__investimentos(st){
  const txt=STATUS[st][0].padEnd(N_FLAP,' ');
  const primeira=placarSt===-1;
  placarSt=st;
  flapEl.classList.toggle('chegou',st===2);
  flapEl.setAttribute('aria-label','Status: '+STATUS[st][1]);
  glossEl.style.opacity=0;                       // a tradução só aparece quando o placar termina de virar
  setTimeout(()=>{if(placarSt!==st)return;glossEl.textContent=STATUS[st][1];glossEl.style.opacity=1;},(primeira||reduz)?0:N_FLAP*50+450);
  [...flapEl.children].forEach((t,i)=>{
    const ch=txt[i].trim();
    t.dataset.alvo=ch;
    if(primeira||reduz){t.textContent=ch;return;}
    if((t.textContent||'')===ch) return;
    t.style.setProperty('--k',i);
    t.classList.remove('vira'); void t.offsetWidth; t.classList.add('vira');
    setTimeout(()=>{t.textContent=t.dataset.alvo;},i*50+210);   // troca a letra no meio do giro
    setTimeout(()=>t.classList.remove('vira'),i*50+450);
  });
}
function atualizaPlacar__investimentos(card,completo){
  const algum=card.querySelectorAll('.sub.done').length>0;
  const st=completo?2:algum?1:0;
  if(st!==placarSt) setPlacar__investimentos(st);
}

/* ───── Reserva em euros: a barra do Nomad avança com as subtarefas ───── */
const euroTrilho=$('#trilho-euro');
let euroBase=0;
function aplicaEuro__investimentos(){
  const g=$('[data-fx="euro"]');
  const n=+g.dataset.n||0, tot=subsDe(g).length||1;
  euroTrilho.parentElement.classList.toggle('cheia',n===tot);
  euroTrilho.style.width=(euroBase+(100-euroBase)*n/tot)+'%';
}

/* ───── Leipzig: rota São Paulo → Leipzig, uma parada por subtarefa da Ausbildung ───── */
const P0=[30,88],P1=[160,-6],P2=[290,34];
const bez=t=>{const u=1-t;return[u*u*P0[0]+2*u*t*P1[0]+t*t*P2[0],u*u*P0[1]+2*u*t*P1[1]+t*t*P2[1]];};
const NS=240,tab=[0];
{let prev=bez(0);for(let i=1;i<=NS;i++){const q=bez(i/NS);tab[i]=tab[i-1]+Math.hypot(q[0]-prev[0],q[1]-prev[1]);prev=q;}}
const Ltot=tab[NS];
function pontoEm__investimentos(f){
  const alvo=f*Ltot;let lo=0,hi=NS;
  while(lo<hi){const mid=(lo+hi)>>1;if(tab[mid]<alvo)lo=mid+1;else hi=mid;}
  const i=Math.max(1,lo),seg=(tab[i]-tab[i-1])||1;
  return bez((i-1+(alvo-tab[i-1])/seg)/NS);
}
const dRota='M'+P0+' Q'+P1+' '+P2;
$('#rota-base').setAttribute('d',dRota);
$('#rota-feita').setAttribute('d',dRota);
const feita=$('#rota-feita'),viajante=$('#viajante'),destino=$('#destino'),labLeipzig=$('#lab-leipzig');
const totDestino=subsDe($('[data-fx="destino"]')).length;
const paradas=[];
for(let i=1;i<totDestino;i++){
  const [x,y]=pontoEm__investimentos(i/totDestino);
  const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
  c.setAttribute('class','wp');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',3.5);
  viajante.parentNode.insertBefore(c,viajante);
  paradas.push({el:c,f:i/totDestino});
}
let rotaP=0,rotaRaf=0,rotaChegou=false;
function ondaDestino__investimentos(){
  const o=$('#onda');o.classList.remove('ativa');void o.getBoundingClientRect();o.classList.add('ativa');
}
function desenhaRota__investimentos(){
  feita.style.strokeDashoffset=100-rotaP*100;
  const [x,y]=pontoEm__investimentos(rotaP);
  viajante.setAttribute('cx',x);viajante.setAttribute('cy',y);
  viajante.style.opacity=(rotaP>0.001&&rotaP<0.999)?1:0;
  paradas.forEach(p=>p.el.classList.toggle('on',rotaP>=p.f-0.002));
  const chegou=rotaP>=0.999;
  if(chegou&&!rotaChegou) ondaDestino__investimentos();
  rotaChegou=chegou;
  destino.classList.toggle('cheio',chegou);
  labLeipzig.classList.toggle('chegou',chegou);
}
function animaRota__investimentos(para){
  cancelAnimationFrame(rotaRaf);
  const de=rotaP,dur=reduz?0:700+Math.abs(para-de)*900,t0=performance.now();
  const passo=t=>{
    const k=dur?Math.min(1,(t-t0)/dur):1;
    const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    rotaP=k>=1?para:de+(para-de)*e;
    desenhaRota__investimentos();
    if(k<1)rotaRaf=requestAnimationFrame(passo);
  };
  rotaRaf=requestAnimationFrame(passo);
}

/* ───── meta ⇄ subtarefas ───── */
function sincroniza__investimentos(g){
  const subs=subsDe(g),tot=subs.length;
  const n=subs.filter(s=>s.classList.contains('done')).length;
  const feito=n===tot;
  g.classList.toggle('done',feito);
  g.dataset.n=n;
  g.style.setProperty('--p',n/tot);
  $('.dot',g).setAttribute('aria-pressed',feito);
  $('.n-count',g).textContent=n+'/'+tot;
  g.querySelectorAll('[data-i]').forEach(el=>el.classList.toggle('on',subs[+el.dataset.i].classList.contains('done')));
  if(g.dataset.fx==='euro') aplicaEuro__investimentos();
  if(g.dataset.fx==='destino') animaRota__investimentos(n/tot);
  refresh__investimentos(g.closest('[data-task]'));
}
function setSub__investimentos(s,v){s.classList.toggle('done',v);s.setAttribute('aria-checked',v);}
function clicaSub__investimentos(s){
  const g=s.closest('.goal');
  g.style.setProperty('--stagger','0ms');
  setSub__investimentos(s,!s.classList.contains('done'));
  sincroniza__investimentos(g);
}
function toggleGoal__investimentos(g){                       // o botão da meta marca (ou desmarca) as subtarefas comuns;
  const subs=subsDe(g),todas=subs.every(s=>s.classList.contains('done'));
  g.style.setProperty('--stagger','130ms');
  /* subtarefa final com data-hold nao entra pelo ponto da meta: decisao com peso
     se marca segurando nela mesma. Desmarcar tudo continua valendo pra todas. */
  subs.forEach(s=>{if(todas||!s.hasAttribute('data-hold'))setSub__investimentos(s,!todas)});
  sincroniza__investimentos(g);
}
function abre__investimentos(g){
  const a=g.classList.toggle('aberta');
  const ch=$('.gchev',g);
  ch.setAttribute('aria-expanded',a);
  ch.setAttribute('aria-label',a?'Fechar subtarefas':'Abrir subtarefas');
}

root.addEventListener('click',e=>{
  const dot=e.target.closest('.goal .dot');if(dot){toggleGoal__investimentos(dot.closest('.goal'));return;}
  const sub=e.target.closest('.goal .sub');if(sub){if(suprime||(sub.hasAttribute('data-hold')&&!sub.classList.contains('done')))return;clicaSub__investimentos(sub);return;}
  const row=e.target.closest('.goal .row');if(row){abre__investimentos(row.parentElement);}
});
let holdTecla=null;
root.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const t=e.target;
  if(t.matches('.goal .sub[data-hold]')&&!t.classList.contains('done')){
    e.preventDefault();if(e.repeat||holdTecla)return;
    const t0=performance.now();t.classList.add('segurando');
    const passo=agora=>{const p=Math.min(1,(agora-t0)/HOLD_MS);t.style.setProperty('--h',p);
      if(p>=1){cancelaTecla();clicaSub__investimentos(t);return}
      holdTecla=requestAnimationFrame(passo)};
    holdTecla=requestAnimationFrame(passo);return;
  }
  if(t.matches('.goal .sub')){e.preventDefault();clicaSub__investimentos(t);}
  else if(t.matches('.task-head')){e.preventDefault();t.click();}
  else if(t.matches('.viewline')){e.preventDefault();toggleValor__investimentos();}
});
function cancelaTecla(){if(holdTecla)cancelAnimationFrame(holdTecla);holdTecla=null;
  root.querySelectorAll('.sub.segurando').forEach(x=>{x.classList.remove('segurando');x.style.removeProperty('--h')});}
root.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')cancelaTecla()});
root.addEventListener('focusout',cancelaTecla);
root.querySelectorAll('.task-head').forEach(h=>{h.tabIndex=0;h.setAttribute('role','button');h.setAttribute('aria-expanded',!h.parentElement.classList.contains('closed'));});
root.querySelectorAll('[data-i]').forEach(el=>el.style.setProperty('--i',el.dataset.i));

/* ───── Guardado: valores editáveis direto na tela ─────
   Toque no valor de cada banco abre edição inline. Começa indefinido
   ("a definir com você"), sem número inventado. Total soma só reais
   (reserva + bolsa); Nomad em euros fica separado, sem câmbio inventado.
   Barras mensais seguem neutras: não há histórico mensal pra desenhar. */
const CHAVE_VALORES='nexus.invest.valores.v1';
const BANCOS={reserva:{moeda:'BRL',nome:'reserva de emergência'},bolsa:{moeda:'BRL',nome:'bolsa'},euros:{moeda:'EUR',nome:'euros no Nomad'}};
let valores={reserva:null,bolsa:null,euros:null};
try{
  const lido=JSON.parse(localStorage.getItem(CHAVE_VALORES)||'null');
  if(lido&&typeof lido==='object'&&!Array.isArray(lido))
    for(const k of Object.keys(valores)){
      const v=lido[k];
      if(typeof v==='number'&&Number.isFinite(v)&&v>=0) valores[k]=Math.round(v*100)/100;
    }
}catch(e){/* storage bloqueado/corrompido: tela abre indefinida, sem quebrar */}
let valorVisivel=false;
const fmtValor=(v,moeda)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:moeda}).format(v);
function totalReais(){
  if(valores.reserva===null&&valores.bolsa===null) return null;
  return (valores.reserva||0)+(valores.bolsa||0);
}
function renderValores__investimentos(){
  const total=totalReais();
  root.getElementById('valor').textContent=!valorVisivel?'••••••':(total===null?'a definir com você':fmtValor(total,'BRL'));
  root.querySelectorAll('[data-v]').forEach(btn=>{
    const k=btn.dataset.v;
    btn.textContent=!valorVisivel?'••••':(valores[k]===null?'a definir':fmtValor(valores[k],BANCOS[k].moeda));
  });
  /* proporções dos bancos em reais a partir do dado real digitado */
  const trilhos=root.querySelectorAll('.bank .track i');
  trilhos[0].style.width=(total>0&&valores.reserva!==null?valores.reserva/total*100:0)+'%';
  trilhos[1].style.width=(total>0&&valores.bolsa!==null?valores.bolsa/total*100:0)+'%';
  root.querySelectorAll('#bars i').forEach(b=>{b.style.height='12%';b.classList.remove('on')});
  euroBase=0;               /* trilho do Nomad segue as subtarefas da reserva */
  aplicaEuro__investimentos();
  root.getElementById('v-label').textContent=valorVisivel?'Ocultar valor':'Mostrar valor';
  root.querySelector('.viewline').setAttribute('aria-checked',valorVisivel);
  root.getElementById('vdot').style.background=valorVisivel?'var(--volt-strong)':'';
  root.getElementById('vdot').style.borderColor=valorVisivel?'var(--volt-strong)':'';
}
function toggleValor__investimentos(){valorVisivel=!valorVisivel;renderValores__investimentos();}
/* aceita "1.234,56", "1234,56", "1234.56", com ou sem R$/€; vazio = indefinido */
function parseValor__investimentos(txt){
  const t=String(txt).replace(/R\$|€/gi,'').replace(/[\s\u00a0]/g,'').trim();
  if(t==='') return null;
  let n;
  if(/^\d{1,3}(\.\d{3})*(,\d{1,2})?$/.test(t)||/^\d+(,\d{1,2})?$/.test(t))
    n=Number(t.replace(/\./g,'').replace(',','.'));
  else if(/^\d+\.\d{1,2}$/.test(t)) n=Number(t);
  else return undefined;
  return Number.isFinite(n)&&n>=0?Math.round(n*100)/100:undefined;
}
function gravaValores__investimentos(){
  try{localStorage.setItem(CHAVE_VALORES,JSON.stringify(valores))}catch(e){/* sem storage: vale nesta sessão */}
}
function fechaFormValor__investimentos(form,devolveFoco=true){
  form.classList.remove('aberto');
  if(!root.querySelector('.valor-form.aberto'))host.classList.remove('editando');
  const btn=root.querySelector('[data-v="'+form.dataset.form+'"]');
  btn.setAttribute('aria-expanded','false');
  if(devolveFoco) btn.focus();
}
function abreFormValor__investimentos(k){
  root.querySelectorAll('.valor-form.aberto').forEach(f=>{if(f.dataset.form!==k)fechaFormValor__investimentos(f,false)});
  const form=root.querySelector('[data-form="'+k+'"]');
  const input=form.querySelector('input');
  input.classList.remove('erro');input.removeAttribute('aria-invalid');
  input.value=valores[k]===null?'':valores[k].toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
  form.classList.add('aberto');
  host.classList.add('editando');
  root.querySelector('[data-v="'+k+'"]').setAttribute('aria-expanded','true');
  input.focus();input.select();
  /* com o teclado aberto, garante o campo na parte visivel da tela */
  setTimeout(()=>{try{form.scrollIntoView&&form.scrollIntoView({block:'nearest'})}catch(e){}},350);
}
function salvaValor__investimentos(k,v){
  valores[k]=v;
  gravaValores__investimentos();
  renderValores__investimentos();
  root.getElementById('valor-status').textContent=v===null?('Valor de '+BANCOS[k].nome+' limpo.'):('Valor de '+BANCOS[k].nome+' salvo.');
}
root.querySelectorAll('[data-v]').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const form=root.querySelector('[data-form="'+btn.dataset.v+'"]');
    if(form.classList.contains('aberto')) fechaFormValor__investimentos(form);
    else abreFormValor__investimentos(btn.dataset.v);
  });
});
root.querySelectorAll('.valor-form').forEach(form=>{
  const k=form.dataset.form, input=form.querySelector('input');
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const v=parseValor__investimentos(input.value);
    if(v===undefined){
      input.classList.add('erro');input.setAttribute('aria-invalid','true');
      root.getElementById('valor-status').textContent='Valor não reconhecido. Use por exemplo 1.234,56.';
      input.focus();input.select();return;
    }
    salvaValor__investimentos(k,v);
    fechaFormValor__investimentos(form);
  });
  form.querySelector('.fechar').addEventListener('click',()=>fechaFormValor__investimentos(form));
  form.querySelector('.limpar').addEventListener('click',()=>{
    salvaValor__investimentos(k,null);
    fechaFormValor__investimentos(form);
  });
  form.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();fechaFormValor__investimentos(form);}
  });
  input.addEventListener('input',()=>{input.classList.remove('erro');input.removeAttribute('aria-invalid')});
});
renderValores__investimentos();
root.querySelectorAll('.goal').forEach(sincroniza__investimentos);
window.refresh__investimentos=refresh__investimentos;
window.setPlacar__investimentos=setPlacar__investimentos;
window.atualizaPlacar__investimentos=atualizaPlacar__investimentos;
window.aplicaEuro__investimentos=aplicaEuro__investimentos;
window.pontoEm__investimentos=pontoEm__investimentos;
window.ondaDestino__investimentos=ondaDestino__investimentos;
window.desenhaRota__investimentos=desenhaRota__investimentos;
window.animaRota__investimentos=animaRota__investimentos;
window.sincroniza__investimentos=sincroniza__investimentos;
window.setSub__investimentos=setSub__investimentos;
window.clicaSub__investimentos=clicaSub__investimentos;
window.toggleGoal__investimentos=toggleGoal__investimentos;
window.abre__investimentos=abre__investimentos;
window.renderValores__investimentos=renderValores__investimentos;
window.parseValor__investimentos=parseValor__investimentos;
window.toggleValor__investimentos=toggleValor__investimentos;
/* clique delegado: substitui os onclick inline da tela */
root.addEventListener('click',e=>{
  const el=e.target.closest('[data-acao]');if(!el)return;
  const a=el.dataset.acao;
  if(a==='alternaTema()'){alternaTema();}
  else if(a==='toggleValor__investimentos()'){toggleValor__investimentos();}
  else if(a==="const f=this.parentElement.classList.toggle('closed');this.setAttribute('aria-expanded',!f)"){const f=el.parentElement.classList.toggle('closed');el.setAttribute('aria-expanded',!f);}
});
})();

/* ───── Mercado ───── */
(function(){const host=document.getElementById('tela-mercado');const root=host.shadowRoot;
/* ════════════════════════════════════════════════════════════════════
   LISTA DA COMPRA DO MÊS — EDITE AQUI
   É só mexer neste bloco: trocar o nome, a quantidade, adicionar ou
   apagar linha. A lista final é sua; os itens abaixo são exemplo com
   o que você já relatou + itens comuns de compra do mês.
   - "acabando": true  → ganha a pílula verde "acabando"
   - categoria fechada: true → card nasce fechado (casa e saúde)
   O estado salvo usa o nome do item, então reordenar não perde marcação.
   ════════════════════════════════════════════════════════════════════ */
const COMPRA = [
  { categoria:"Base do mês", itens:[
    { nome:"Arroz · pacote do mês" },
    { nome:"Feijão preto · pacote do mês" },
    { nome:"Tapioca · pacotes do mês" },
    { nome:"Ovos · bandeja grande", acabando:true },
    { nome:"Macarrão" },
    { nome:"Farinha de mandioca" },
    { nome:"Óleo" },
    { nome:"Açúcar" },
    { nome:"Sal" },
    { nome:"Leite" },
  ]},
  { categoria:"Proteína", itens:[
    { nome:"Frango a passarinho · 2 pacotes" },
    { nome:"Frango sem osso · 600 g" },
    { nome:"Costela suína · 1 kg" },
    { nome:"Linguiça suína · 1 kg" },
    { nome:"Linguiça fina · 500 g" },
    { nome:"Fraldinha" },
    { nome:"Carne moída" },
    { nome:"Atum em lata" },
  ]},
  { categoria:"Frescos e geladeira", itens:[
    { nome:"Batata congelada · 1 kg" },
    { nome:"Cebola" },
    { nome:"Alho" },
    { nome:"Tomate" },
    { nome:"Banana" },
    { nome:"Queijo" },
    { nome:"Manteiga ou margarina" },
    { nome:"Iogurte" },
  ]},
  { categoria:"Casa e saúde", fechada:true, itens:[
    { nome:"Isca em gel pras baratas" },
    { nome:"Potes anti-mofo" },
    { nome:"Soro fisiológico" },
    { nome:"Papel higiênico" },
    { nome:"Detergente" },
    { nome:"Sabão em pó" },
    { nome:"Água sanitária" },
    { nome:"Pasta de dente" },
  ]},
];
/* ════════════════ fim da lista editável ════════════════ */

const $=(s,el=root)=>el.querySelector(s), $$=(s,el=root)=>[...el.querySelectorAll(s)];

/* estado salvo no aparelho (teste): itens pegos, filtro e tema sobrevivem
   a fechar e abrir no meio da compra */
const CHAVE='nexus.mercado.teste.v2';
let salvo={pegos:[],filtro:'todos',expandidos:[],adicionados:[]};
try{const lido=JSON.parse(localStorage.getItem(CHAVE)||'{}');
  if(lido&&typeof lido==='object'&&!Array.isArray(lido))salvo={...salvo,...lido}}catch(e){}
/* estado salvo pode vir corrompido ou de versao velha: saneia tudo antes
   de montar, senao um item invalido derruba a tela inteira */
const soTextos=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'):[];
const pegos=new Set(soTextos(salvo.pegos));
const expandidos=new Set(soTextos(salvo.expandidos));
/* itens que ele adicionou na tela, por categoria — ficam salvos junto com
   o resto do estado e voltam ao fechar e reabrir. So entra o que e valido:
   categoria que existe, nome de verdade e sem duplicar base nem adicionado */
const nomesBase=new Set(COMPRA.flatMap(g=>g.itens.map(i=>i.nome.toLowerCase())));
let adicionados=[];
for(const a of (Array.isArray(salvo.adicionados)?salvo.adicionados:[])){
  if(!a||typeof a!=='object')continue;
  const nome=typeof a.nome==='string'?a.nome.trim().replace(/\s+/g,' '):'';
  if(!nome||!COMPRA.some(g=>g.categoria===a.categoria))continue;
  if(nomesBase.has(nome.toLowerCase()))continue;
  nomesBase.add(nome.toLowerCase());
  adicionados.push({categoria:a.categoria,nome});
}
function grava__mercado(){try{localStorage.setItem(CHAVE,JSON.stringify({...salvo,pegos:[...pegos],expandidos:[...expandidos],adicionados}))}catch(e){}}
try{if(!localStorage.getItem('nexus.tema')&&salvo.tema==='light')window.__nxTema('light')}catch(e){}
$('#tema').onclick=alternaTema;

function criaRow__mercado(item,adicionado){
  const row=document.createElement('div');
  row.className='row'+(pegos.has(item.nome)?' done':'');
  row.setAttribute('role','checkbox');row.tabIndex=0;
  row.setAttribute('aria-checked',pegos.has(item.nome));
  row.dataset.nome=item.nome;
  if(adicionado)row.dataset.adicionado='1';
  row.innerHTML='<div class="dot"></div><div class="label"><span class="nome"></span></div>'+
    (item.acabando?'<div class="pill">acabando</div>':'')+
    (adicionado?'<button class="remover" type="button" aria-label="Remover item">×</button>':'');
  $('.nome',row).textContent=item.nome;
  return row;
}

/* monta os cards uma vez; marcar item só troca classe, sem remontar a lista
   (é isso que mantém o toque rápido com 30+ itens) */
const lista=$('#lista');
for(const grupo of COMPRA){
  const card=document.createElement('section');
  card.className='card'+(grupo.fechada?' closed':'');
  card.innerHTML=
    '<div class="head-wrap"><div class="task-head" role="button" tabindex="0" aria-expanded="'+(!grupo.fechada)+'">'+
      '<h2><span class="t"></span></h2><span class="count"></span><span class="chev">▾</span>'+
    '</div><span class="mover"><button type="button" data-mv="-1" aria-label="Subir categoria">▲</button><button type="button" data-mv="1" aria-label="Descer categoria">▼</button></span></div><div class="rows"></div>'+
    '<button class="mais oculto" type="button" aria-expanded="false"></button>'+
    '<div class="adicionar-wrap">'+
      '<button class="adicionar-btn" type="button"><span class="sinal">+</span> adicionar</button>'+
      '<form class="adicionar-form">'+
        '<input type="text" placeholder="nome do item" autocomplete="off" aria-label="Nome do item novo">'+
        '<button class="ok" type="submit">adicionar</button>'+
        '<button class="cancelar" type="button">fechar</button>'+
      '</form>'+
    '</div>'+
    '<p class="vazio">Tudo pego nesta categoria.</p>';
  card.dataset.categoria=grupo.categoria;
  $('.t',card).textContent=grupo.categoria;
  const rows=$('.rows',card);
  for(const item of grupo.itens)rows.appendChild(criaRow__mercado(item,false));
  for(const item of adicionados.filter(a=>a.categoria===grupo.categoria))
    rows.appendChild(criaRow__mercado(item,true));
  lista.appendChild(card);
}

let filtro=['todos','faltam','pegos'].includes(salvo.filtro)?salvo.filtro:'todos';

/* ordem das categorias = rota dele no mercado (salva no aparelho) */
for(const nomeCat of soTextos(salvo.ordem).reverse()){
  const c=[...lista.children].find(x=>x.dataset&&x.dataset.categoria===nomeCat);
  if(c)lista.prepend(c);
}

/* barra de desfazer: aparece ao marcar item, remover item ou zerar a compra */
let ordenando=false,undo=null,undoT=0;
function mostraDesfazer__mercado(msg,fn){
  clearTimeout(undoT);undo=fn;
  $('#desfazer-txt').textContent=msg;$('#desfazer').classList.add('show');
  undoT=setTimeout(escondeDesfazer__mercado,8000);
}
function escondeDesfazer__mercado(){clearTimeout(undoT);undo=null;$('#desfazer').classList.remove('show')}

/* nova compra: zera os pegos pro mês seguinte (com confirmação e desfazer) */
function aplicaPegos__mercado(set){
  $$('.row',lista).forEach(r=>{cancelaSaida__mercado(r);const p=set.has(r.dataset.nome);r.classList.toggle('done',p);r.setAttribute('aria-checked',p)});
  pegos.clear();set.forEach(n=>pegos.add(n));
  grava__mercado();refresh__mercado();
}
function zeraCompra__mercado(){
  const antes=new Set(pegos);
  aplicaPegos__mercado(new Set());
  mostraDesfazer__mercado('Compra zerada',()=>aplicaPegos__mercado(antes));
}
function fechaNova__mercado(){$('#nova-conf').classList.add('oculto');$('#nova-btn').classList.remove('oculto')}

/* ordem da rota: ▲ ▼ em cada categoria; o app guarda a sequência */
function alternaOrdem__mercado(){
  ordenando=!ordenando;
  if(ordenando&&filtro!=='todos'){filtro='todos';salvo.filtro=filtro}
  escondeDesfazer__mercado();
  $$('.adicionar-form.aberto',lista).forEach(fechaForm__mercado);
  lista.classList.toggle('ordenando',ordenando);
  const b=$('#ordem-btn');b.textContent=ordenando?'pronto':'ordem da rota';b.setAttribute('aria-pressed',ordenando);
  grava__mercado();refresh__mercado();
}
function moveCat__mercado(btn){
  const card=btn.closest('.card'),d=+btn.dataset.mv;
  const cards=$$('.card',lista),alvo=cards[cards.indexOf(card)+d];
  if(!alvo)return;
  d<0?lista.insertBefore(card,alvo):lista.insertBefore(card,alvo.nextSibling);
  salvo.ordem=$$('.card',lista).map(c=>c.dataset.categoria);
  grava__mercado();btn.focus();
}

function refresh__mercado(){
  /* Faltam e Pegos são lista única: o main ganha o modo-lista (cards viram
     um bloco só, categoria é separador) e o cabeçalho de categoria sai da
     navegação por teclado, porque ali não abre nem fecha nada */
  lista.classList.toggle('modo-lista',filtro!=='todos');
  lista.dataset.filtro=filtro;
  $$('.task-head',lista).forEach(h=>{const t=filtro==='todos';h.tabIndex=t?0:-1;
    if(t){h.setAttribute('role','button');h.setAttribute('aria-expanded',!h.closest('.card').classList.contains('closed'))}
    else{h.removeAttribute('role');h.removeAttribute('aria-expanded')}});
  let total=0,feitos=0,visiveisTotal=0;
  for(const card of $$('.card',lista)){
    const rows=$$('.row',card);
    const done=rows.filter(r=>r.classList.contains('done')).length;
    total+=rows.length;feitos+=done;
    const completo=done===rows.length&&rows.length>0;
    const count=$('.count',card);
    count.textContent=done+'/'+rows.length;
    count.classList.toggle('full',completo);
    card.classList.toggle('completo',completo);
    /* concluído desaparece da vista principal: Todos e Faltam mostram só o
       que falta; Pegos mostra os concluídos riscados pra desfazer. Item em
       saída (riscando/fechando) continua visível até a transição acabar.
       No Todos, poucos à mostra no início (pedido dele): cada categoria
       mostra os primeiros JANELA itens que faltam e o resto fica atrás do
       "ver mais" — expandir revela a categoria inteira. Faltam e
       Pegos seguem lista completa, como ele pediu antes: ali ele quer ver
       tudo de uma vez, então janela ali esconderia o que ele chamou.
       Item em saída ocupa o lugar dele na janela; quando some, o próximo
       da fila sobe pra janela visível no refresh__mercado seguinte */
    const JANELA=5;
    const expandido=expandidos.has(card.dataset.categoria);
    let visiveis=0,naJanela=0,escondidos=0;
    for(const r of rows){
      const feito=r.classList.contains('done');
      let mostra;
      if(r.dataset.saindo){mostra=true;if(filtro==='todos')naJanela++}
      else if(filtro==='pegos')mostra=feito;
      else if(filtro==='faltam')mostra=!feito;
      else if(feito)mostra=false;
      else if(expandido||naJanela<JANELA){mostra=true;naJanela++}
      else{mostra=false;escondidos++}
      r.classList.toggle('oculto',!mostra);
      if(mostra)visiveis++;
    }
    const mais=$('.mais',card);
    const temControle=filtro==='todos'&&(escondidos>0||(expandido&&naJanela>JANELA));
    mais.classList.toggle('oculto',!temControle);
    /* só "ver mais" / "ver menos", sem número do lado (pedido dele) */
    mais.textContent=expandido?'ver menos':'ver mais';
    mais.setAttribute('aria-expanded',expandido);
    card.classList.toggle('sem-visiveis',visiveis===0);
    visiveisTotal+=visiveis;
  }
  const faltam=total-feitos;
  const el=$('#total');
  el.innerHTML=faltam===0?'<b>'+feitos+'/'+total+'</b> · compra fechada'
                         :'<b>'+feitos+'/'+total+'</b> · faltam '+faltam;
  el.classList.toggle('full',faltam===0&&total>0);
  $('#nova').classList.toggle('oculto',feitos===0||ordenando);
  if(feitos===0)fechaNova__mercado();
  $$('.filtro').forEach(b=>{
    b.classList.toggle('on',b.dataset.filtro===filtro);
    b.setAttribute('aria-pressed',b.dataset.filtro===filtro);
  });
  /* estado vazio da lista única: só aparece quando não há item nenhum à
     vista (item riscando/saindo ainda conta como visível, então a frase
     não surge por cima da animação do último item) */
  const vl=$('#vazio-lista');
  const vazio=filtro!=='todos'&&visiveisTotal===0;
  vl.textContent=filtro==='pegos'?'Nada pego ainda.':'Nada faltando — compra fechada.';
  vl.classList.toggle('show',vazio);
}

/* saída do item concluído: primeiro o risco (280ms), depois fecha altura e
   opacidade e some. Cada item tem seu timer, então marcar vários em
   sequência não trava. Tocar de novo durante o risco desfaz na hora.
   Movimento reduzido: some direto, sem animação */
const timers=new WeakMap();
const reduzMovimento=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function cancelaSaida__mercado(row){
  const t=timers.get(row);
  if(t){clearTimeout(t);timers.delete(row)}
  delete row.dataset.saindo;
  row.classList.remove('saindo');
  row.style.height='';
}
function saiDaLista__mercado(row){
  if(reduzMovimento()){refresh__mercado();return}
  row.dataset.saindo='1';
  refresh__mercado(); /* contagem atualiza já; o item fica visível riscando */
  timers.set(row,setTimeout(()=>{
    row.style.height=row.offsetHeight+'px';
    void row.offsetHeight; /* força o navegador a registrar a altura inicial */
    row.classList.add('saindo');
    timers.set(row,setTimeout(()=>{
      const tinhaFoco=root.activeElement===row;
      cancelaSaida__mercado(row);
      refresh__mercado();
      if(tinhaFoco){
        const visiveis=$$('.row:not(.oculto)',lista);
        const prox=visiveis.find(r=>r.compareDocumentPosition(row)&Node.DOCUMENT_POSITION_PRECEDING)
                ||visiveis[visiveis.length-1];
        (prox||$('.task-head',row.closest('.card')))?.focus?.();
      }
    },320));
  },300));
}

function toggleRow__mercado(row){
  cancelaSaida__mercado(row); /* tocar durante a saída = desfazer */
  const nome=row.dataset.nome, pego=!row.classList.contains('done');
  row.classList.toggle('done',pego);
  row.setAttribute('aria-checked',pego);
  pego?pegos.add(nome):pegos.delete(nome);
  grava__mercado();
  /* se o item não pertence mais ao filtro atual, ele risca e desaparece;
     senão só atualiza (ex.: desmarcar em Pegos volta pra lista principal) */
  const ficaNoFiltro=filtro==='pegos'?pego:!pego;
  ficaNoFiltro?refresh__mercado():saiDaLista__mercado(row);
  if(pego)mostraDesfazer__mercado('Pego · '+nome,()=>toggleRow__mercado(row));
}

/* adicionar item na categoria (pedido dele): entra no fim daquela lista,
   no que falta, conta no x/y, aparece em Faltam e fica salvo no aparelho.
   A categoria expande pra ele ver o item que acabou de entrar. Nome
   repetido não entra — o estado é pelo nome, duplicar quebraria a marcação */
function adicionaItem__mercado(card,nomeBruto){
  const nome=nomeBruto.trim().replace(/\s+/g,' ');
  if(!nome)return false;
  const existe=$$('.row',lista).some(r=>r.dataset.nome.toLowerCase()===nome.toLowerCase());
  if(existe)return false;
  adicionados.push({categoria:card.dataset.categoria,nome});
  $('.rows',card).appendChild(criaRow__mercado({nome},true));
  expandidos.add(card.dataset.categoria);
  card.classList.remove('closed');
  $('.task-head',card).setAttribute('aria-expanded','true');
  grava__mercado();refresh__mercado();
  return true;
}
/* remover só o que ele adicionou, pelo × discreto na linha */
function removeItem__mercado(row){
  cancelaSaida__mercado(row);
  const card=row.closest('.card');
  const tinhaFoco=card.contains(root.activeElement);
  const nomeRem=row.dataset.nome;
  adicionados=adicionados.filter(a=>a.nome!==row.dataset.nome);
  pegos.delete(row.dataset.nome);
  row.remove();
  mostraDesfazer__mercado('Removido · '+nomeRem,()=>adicionaItem__mercado(card,nomeRem));
  grava__mercado();refresh__mercado();
  if(tinhaFoco){
    const prox=$('.row:not(.oculto)',card)||$('.adicionar-btn',card);
    prox?.focus?.();
  }
}
function fechaForm__mercado(form,devolverFoco){
  form.classList.remove('aberto');
  if(!$('.adicionar-form.aberto',lista))host.classList.remove('editando');
  $('input',form).value='';$('input',form).classList.remove('erro');$('input',form).removeAttribute('aria-invalid');
  const btn=$('.adicionar-btn',form.closest('.card'));
  btn.classList.remove('oculto');
  if(devolverFoco)btn.focus();
}
root.addEventListener('submit',e=>{
  const form=e.target.closest('.adicionar-form');
  if(!form)return;
  e.preventDefault();
  const input=$('input',form);
  if(adicionaItem__mercado(form.closest('.card'),input.value)){
    input.value='';input.classList.remove('erro');input.removeAttribute('aria-invalid');
    input.focus(); /* campo fica aberto pra adicionar o próximo */
  }else{
    input.classList.add('erro');input.setAttribute('aria-invalid','true');input.select();
  }
});

root.addEventListener('click',e=>{
  const mv=e.target.closest('[data-mv]');if(mv){moveCat__mercado(mv);return}
  if(e.target.closest('#desfazer-btn')){const f=undo;escondeDesfazer__mercado();if(f)f();return}
  if(e.target.closest('#ordem-btn')){alternaOrdem__mercado();return}
  if(e.target.closest('#nova-btn')){
    $('#nova-txt').textContent='Zerar '+pegos.size+(pegos.size===1?' pego':' pegos')+' e começar a próxima compra?';
    $('#nova-btn').classList.add('oculto');$('#nova-conf').classList.remove('oculto');$('#nova-no').focus();return}
  if(e.target.closest('#nova-no')){fechaNova__mercado();$('#nova-btn').focus();return}
  if(e.target.closest('#nova-ok')){fechaNova__mercado();zeraCompra__mercado();return}
  const remover=e.target.closest('.remover');
  if(remover){removeItem__mercado(remover.closest('.row'));return}
  const btnAdd=e.target.closest('.adicionar-btn');
  if(btnAdd){
    const form=$('.adicionar-form',btnAdd.closest('.card'));
    btnAdd.classList.add('oculto');form.classList.add('aberto');host.classList.add('editando');
    $('input',form).focus();
    setTimeout(()=>{try{form.scrollIntoView&&form.scrollIntoView({block:'nearest'})}catch(e){}},350);return;
  }
  const cancelar=e.target.closest('.cancelar');
  if(cancelar){fechaForm__mercado(cancelar.closest('.adicionar-form'),true);return}
  const f=e.target.closest('.filtro');
  if(f){
    $$('.row',lista).forEach(r=>{if(r.dataset.saindo)cancelaSaida__mercado(r)});
    $$('.adicionar-form.aberto',lista).forEach(fechaForm__mercado);
    escondeDesfazer__mercado();fechaNova__mercado();
    filtro=f.dataset.filtro;salvo.filtro=filtro;grava__mercado();refresh__mercado();return;
  }
  const mais=e.target.closest('.mais');
  if(mais){
    const cat=mais.closest('.card').dataset.categoria;
    expandidos.has(cat)?expandidos.delete(cat):expandidos.add(cat);
    grava__mercado();refresh__mercado();return;
  }
  const row=e.target.closest('.row');if(row){toggleRow__mercado(row);return}
  const head=e.target.closest('.task-head');
  if(head&&filtro==='todos'&&!ordenando){ /* em Faltam/Pegos o cabeçalho é só separador */
    const card=head.closest('.card'), fechado=card.classList.toggle('closed');
    head.setAttribute('aria-expanded',!fechado);
  }
});
root.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    const form=e.target.closest&&e.target.closest('.adicionar-form');
    if(form)fechaForm__mercado(form,true);
    return;
  }
  if(e.key!=='Enter'&&e.key!==' ')return;
  const t=e.target;
  if(t.matches('.row')){e.preventDefault();toggleRow__mercado(t)}
  else if(t.matches('.task-head')){e.preventDefault();t.click()}
});

root.addEventListener('input',e=>{
  if(e.target.matches('.adicionar-form input')){e.target.classList.remove('erro');e.target.removeAttribute('aria-invalid')}
});
refresh__mercado();
window.grava__mercado=grava__mercado;
window.criaRow__mercado=criaRow__mercado;
window.refresh__mercado=refresh__mercado;
window.cancelaSaida__mercado=cancelaSaida__mercado;
window.saiDaLista__mercado=saiDaLista__mercado;
window.toggleRow__mercado=toggleRow__mercado;
window.adicionaItem__mercado=adicionaItem__mercado;
window.removeItem__mercado=removeItem__mercado;
window.fechaForm__mercado=fechaForm__mercado;
})();

/* PWA: registra o service worker (cache novo a cada subida) */
if('serviceWorker' in navigator){addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}
