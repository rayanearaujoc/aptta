/* =========================================================
   Aptta — Avisos (sino da barra superior)
   Lembra a consultora das visitas e do que precisa de atenção:
   visitas do dia e do dia seguinte, planos de ação vencidos,
   cobranças e clientes sem visita.
   ========================================================= */
const AVISOS = [
  { g:'Hoje', ic:'calendar-clock', tone:'green', unread:true, when:'Há 2 h',
    t:'Visita hoje às 14h', d:'Padaria Central, visita técnica de retorno. Leve os planos da cozinha e da câmara fria.',
    act:{ label:'Ver na agenda', day:'2026-11-18' } },
  { g:'Hoje', ic:'triangle-alert', tone:'danger', unread:true, when:'Há 3 h',
    t:'Plano de ação vencido', d:'Nostra Pizzaria: a higienização da coifa venceu ontem.',
    act:{ label:'Ver plano', plans:'Nostra Pizzaria' } },
  { g:'Hoje', ic:'bell-ring', tone:'green', unread:true, when:'Às 8h',
    t:'Visita amanhã às 10h', d:'Nostra Pizzaria, checklist padrão de limpeza.',
    act:{ label:'Ver na agenda', day:'2026-11-19' } },
  { g:'Hoje', ic:'receipt', tone:'warn', unread:true, when:'Às 8h',
    t:'Cobrança vence em 3 dias', d:'Buffet Festa & Sabor, R$ 450,00, mensalidade de novembro.',
    act:{ label:'Ver cobrança', page:'financeiro' } },
  { g:'Esta semana', ic:'calendar-x', tone:'warn', unread:false, when:'Seg, 16/11',
    t:'Cliente sem visita há 6 meses', d:'Nossa senhora Aparecida P. ainda não tem visita marcada.',
    act:{ label:'Agendar visita', agendar:true } },
  { g:'Esta semana', ic:'file-check', tone:'gray', unread:false, when:'Dom, 15/11',
    t:'Relatório visualizado', d:'Moriá pães abriu o relatório da visita de 03/11.' },
  { g:'Esta semana', ic:'circle-check', tone:'gray', unread:false, when:'Sex, 13/11',
    t:'Ações concluídas', d:'Escola Aprender marcou 2 ações do plano como resolvidas.',
    act:{ label:'Ver planos', plans:'Escola Aprender' } },
];
let AV_TAB = 'todos';
const bell = document.querySelector('.top-icon[aria-label="Notificações"]');
const avPanel = document.createElement('div');
avPanel.className = 'av-panel';
avPanel.setAttribute('role', 'dialog');
avPanel.setAttribute('aria-label', 'Avisos');
document.body.appendChild(avPanel);

function avUnread(){ return AVISOS.filter(a => a.unread).length; }
function avBadge(){
  const n = avUnread(), el = bell.querySelector('.count');
  if (el){ el.textContent = n; el.hidden = !n; }
  bell.setAttribute('aria-label', n ? `Avisos, ${n} não lidos` : 'Avisos');
}
function drawAvisos(){
  const list = AVISOS.map((a, i) => ({ ...a, i })).filter(a => AV_TAB === 'todos' || a.unread);
  const groups = [...new Set(list.map(a => a.g))];
  const n = avUnread();
  avPanel.innerHTML = `
    <div class="av-head">
      <button class="av-x" data-av-close aria-label="Fechar avisos"><i data-lucide="arrow-left"></i></button>
      <h3>Avisos</h3>
      <button class="link-btn" data-av-all ${n ? '' : 'disabled'}><i data-lucide="check-check"></i>Marcar como lidos</button>
    </div>
    <div class="tabs av-tabs">
      <button class="tab ${AV_TAB==='todos'?'active':''}" data-av-tab="todos">Todos</button>
      <button class="tab ${AV_TAB==='nao'?'active':''}" data-av-tab="nao">Não lidos${n ? ` (${n})` : ''}</button>
    </div>
    <div class="av-body">
      ${list.length ? groups.map(g => `<div class="av-group">${g}</div>${list.filter(a => a.g === g).map(a => `
        <div class="av-item ${a.unread ? 'unread' : ''}" data-av="${a.i}">
          <span class="av-ic ${a.tone}"><i data-lucide="${a.ic}"></i></span>
          <div class="av-txt">
            <b>${a.t}</b><p>${a.d}</p>
            <div class="av-foot"><small>${a.when}</small>${a.act ? `<button class="btn btn-outline btn-sm" data-av-act="${a.i}">${a.act.label}</button>` : ''}</div>
          </div>
          ${a.unread ? '<span class="av-dot" aria-label="Não lido"></span>' : ''}
        </div>`).join('')}`).join('')
      : `<div class="av-empty"><span><i data-lucide="bell-off"></i></span><b>Tudo em dia</b><small>Você leu todos os avisos.</small></div>`}
    </div>
    <div class="av-cfg">
      <span class="av-cfg-ic"><i data-lucide="alarm-clock"></i></span>
      <div><b>Lembretes de visita</b><small>Um dia antes e 2 horas antes, no app e no WhatsApp</small></div>
      <button class="link-btn" data-av-cfg>Alterar</button>
    </div>`;
  icons();
}
function openAvisos(){ drawAvisos(); avPanel.classList.add('open'); bell.classList.add('active'); document.body.classList.add('av-lock'); }
function closeAvisos(){ avPanel.classList.remove('open'); bell.classList.remove('active'); document.body.classList.remove('av-lock'); }

bell.addEventListener('click', e => { e.stopPropagation(); avPanel.classList.contains('open') ? closeAvisos() : openAvisos(); });
document.addEventListener('click', e => { if (avPanel.classList.contains('open') && !avPanel.contains(e.target)) closeAvisos(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && avPanel.classList.contains('open')) closeAvisos(); });

avPanel.addEventListener('click', e => {
  e.stopPropagation();
  const t = e.target.closest('button, .av-item'); if (!t) return;
  const d = t.dataset;
  if ('avClose' in d) return closeAvisos();
  if ('avAll' in d){ AVISOS.forEach(a => a.unread = false); avBadge(); return drawAvisos(); }
  if (d.avTab){ AV_TAB = d.avTab; return drawAvisos(); }
  if ('avCfg' in d){ closeAvisos(); return go('cfg'); }
  if (d.avAct != null){
    const a = AVISOS[+d.avAct]; a.unread = false; avBadge(); closeAvisos();
    if (a.act.day){ CAL_SEL = a.act.day; const [y, m] = a.act.day.split('-').map(Number); CAL_Y = y; CAL_M = m - 1; return go('calendario'); }
    if (a.act.plans){ PLANS_CLIENT = a.act.plans; return go('planos'); }
    if (a.act.page) return go(a.act.page);
    if (a.act.agendar) return openAgendar();
    return;
  }
  if (d.av != null){ AVISOS[+d.av].unread = false; avBadge(); drawAvisos(); }
});
avBadge();
