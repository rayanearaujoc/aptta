/* =========================================================
   Aptta — shell: navegação, Início (dashboard), Clientes
   ========================================================= */
const app = document.getElementById('app');
const content = document.getElementById('content');
const icons = () => { if (window.lucide) lucide.createIcons(); };

const PAGES = {
  'assistente':      { title:'Assistente', render: () => '<div class="ac-page" id="acPage"></div>', after: () => { app.classList.remove('chat-open'); AptChat.mount(document.getElementById('acPage'), 'page'); } },
  'inicio':          { title:'Início', render: renderInicio },
  'clientes':        { title:'Clientes', render: renderClientes, after: wireClientes },
  'visitas-hist':    { title:'Histórico de visitas', icon:'history', desc:'Visitas técnicas e checklists já realizados, com os relatórios.' },
  'visitas-modelos': { title:'Modelos de checklist', render: () => renderModelos(), after: () => wireModelos() },
  'calendario':      { title:'Calendário', render: renderCalendario, after: wireCalendario },
  'planos':          { title:'Planos de ação', render: () => renderPlanos() },
  'financeiro':      { title:'Financeiro', icon:'wallet', desc:'Recebimentos, despesas e cobranças em um só lugar.' },
  'cfg':             { title:'Configurações', icon:'settings', desc:'Perfil, plano, notificações e integrações da sua conta.' },
};

function placeholder(p){
  const action = p.title === 'Histórico de visitas' ? `<div class="toolbar"><span class="spacer"></span><button class="btn btn-primary page-primary" data-nova-visita-home><i data-lucide="plus"></i>Nova visita</button></div>` : '';
  return `${action}<div class="card"><div class="placeholder">
    <div class="ic"><i data-lucide="${p.icon}"></i></div>
    <h3>${p.title}</h3><p>${p.desc}</p></div></div>`;
}

function setActive(page){
  const MAIN = ['inicio','clientes','visitas-hist','calendario'];
  document.querySelectorAll('.bnav [data-bn]').forEach(b => { const on = b.dataset.bn === page || (b.dataset.bn === 'mais' && !MAIN.includes(page)); b.classList.toggle('active', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.subnav a').forEach(a => a.classList.remove('active'));
  const top = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (top) top.classList.add('active');
  const sub = document.querySelector(`.subnav a[data-page="${page}"]`);
  if (sub){
    sub.classList.add('active');
    const parent = sub.parentElement.previousElementSibling;
    parent.classList.add('active','open');
  }
}

/* ação principal de cada página: no celular vira botão flutuante */
const PAGE_FAB = {
  'clientes':        { label:'Novo cliente', attr:'data-novo-cliente' },
  'visitas-hist':    { label:'Nova visita',  attr:'data-nova-visita-home' },
  'visitas-modelos': { label:'Criar modelo', attr:'data-mod-new' },
  'calendario':      { label:'Agendar visita', attr:'data-agendar' },
};
function setPageFab(page){
  const f = PAGE_FAB[page], el = document.getElementById('pageFab');
  app.classList.toggle('has-fab', !!f);
  if (!el || !f) return;
  ['data-novo-cliente','data-nova-visita-home','data-mod-new','data-agendar'].forEach(a => el.removeAttribute(a));
  el.setAttribute(f.attr, '');
  el.setAttribute('aria-label', f.label);
  el.innerHTML = `<i data-lucide="plus"></i>${f.label}`;
}

let PLANS_CLIENT = null;
function renderPlanos(){
  const c = PLANS_CLIENT; PLANS_CLIENT = null;
  return `${c ? `<div class="filter-note"><span>Mostrando os planos de ação de <b>${c}</b></span><button class="btn btn-ghost btn-sm" data-page="planos">Ver todos</button></div>` : ''}
    <div class="card"><div class="placeholder"><div class="ic"><i data-lucide="list-todo"></i></div>
    <h3>Planos de ação</h3><p>${c ? `Planos abertos, vencidos e concluídos de ${c}.` : 'Painel dos planos de ação de todos os clientes: abertos, vencidos e concluídos.'}</p></div></div>`;
}

let LAST_PAGE = 'clientes';
/* páginas de detalhe (perfil do cliente, editor de modelo): no computador o "Voltar"
   e o caminho ficam na barra branca do topo, como nos sistemas de mercado */
function detailHeader(crumbs){
  const t = document.getElementById('pageTitle');
  t.innerHTML = crumbs.map((c, i) => i < crumbs.length - 1 ? `<span class="crumb">${c}</span><i data-lucide="chevron-right" class="crumb-sep"></i>` : `<span class="crumb-cur">${c}</span>`).join('');
  icons();
}
document.getElementById('topBack').onclick = () => { const b = content.querySelector('.back'); if (b) b.click(); };
function go(page){
  const p = PAGES[page]; if (!p) return;
  LAST_PAGE = page;
  document.getElementById('pageTitle').textContent = p.title;
  app.classList.toggle('hide-topsearch', page === 'clientes' || page === 'calendario');
  app.classList.toggle('on-clientes', page === 'clientes');
  app.classList.toggle('on-inicio', page === 'inicio');
  app.classList.toggle('on-assistente', page === 'assistente');
  app.classList.remove('in-detail');
  setPageFab(page);
  content.innerHTML = p.render ? p.render() : placeholder(p);
  setActive(page);
  app.classList.remove('nav-open');
  window.scrollTo(0,0);
  if (p.after) p.after();
  icons();
}

/* símbolo da marca, para usar esmaecido no fundo */
const MARK = (cls, fill) => `<svg class="${cls}" viewBox="0 0 62 62" aria-hidden="true"><path fill="${fill}" d="M51.334 0C57.0037 0.00020936 61.5996 4.59684 61.5996 10.2666V61.5986H43.8672C38.1973 61.5986 33.6006 57.002 33.6006 51.332V25.666H0.000976562V9.1416C0.00118129 4.09287 4.09478 0 9.14355 0H51.334ZM26.0137 48.9902C26.0137 55.953 20.369 61.5975 13.4062 61.5977H0V45.5908C3.00486e-05 38.628 5.64465 32.9835 12.6074 32.9834H26.0137V48.9902Z"/></svg>`;

/* ================= INÍCIO ================= */
function renderInicio(){
  const proximas = [
    { i:0, tipo:'Visita técnica', desc:'Retorno: conferir os planos de ação da cozinha e da câmara fria.', feitos:3, total:5, data:'Hoje, 14h' },
    { i:2, tipo:'Checklist', desc:'Checklist padrão de limpeza. 1 plano de ação vencido.', feitos:1, total:4, data:'Qui, 19/11, 10h' },
    { i:6, tipo:'Checklist', desc:'Auditoria de boas práticas da cantina.', feitos:4, total:4, data:'Sex, 20/11, 9h' },
    { i:4, tipo:'Visita técnica', desc:'Primeira visita do mês. Partir da última visita.', feitos:2, total:6, data:'Seg, 23/11, 14h' },
  ];
  const tipos = [['Padaria e confeitaria',3],['Restaurante',2],['Lanchonete',2],['Pizzaria',1],['Cantina escolar',1],['Outros',4]];
  const tmax = Math.max(...tipos.map(t => t[1]));
  return `<div class="dash home">

    <div class="col-12 h-greet"><h2>Olá, Ana Paula</h2></div>

    <div class="col-12 mini-row h-kpis kpi4">
      <div class="card mini-kpi is-link" data-page="clientes" role="link" tabindex="0" aria-label="Ver clientes ativos"><i data-lucide="arrow-up-right" class="kpi-go"></i><div><div class="lbl">Clientes ativos</div><div class="val">10</div><div class="meta">de 13 na carteira</div></div></div>
      <div class="card mini-kpi is-link" data-page="calendario" role="link" tabindex="0" aria-label="Ver visitas no calendário"><i data-lucide="arrow-up-right" class="kpi-go"></i><div><div class="lbl">Visitas no mês</div><div class="val">${mesFeitas()}</div><div class="meta">de ${mesTotal()} agendadas</div></div></div>
      <div class="card mini-kpi is-link" data-page="planos" role="link" tabindex="0" aria-label="Ver planos vencidos"><i data-lucide="arrow-up-right" class="kpi-go"></i><div><div class="lbl">Planos vencidos</div><div class="val" style="color:var(--danger)">2</div><div class="meta">precisam de atenção</div></div></div>
      <div class="card mini-kpi is-link" data-page="financeiro" role="link" tabindex="0" aria-label="Ver valores a receber no financeiro"><i data-lucide="arrow-up-right" class="kpi-go"></i><div><div class="lbl">A receber</div><div class="val">${money(1350)}</div><div class="meta"><span class="trend-down">${money(200)}</span> em atraso</div></div></div>
    </div>

    <div class="col-8 h-main">
      ${agendaSemana()}
      <div class="card col-12 h-vis" id="visCard">${visitasChart()}</div>
    </div>

    <div class="col-4 h-rail">
      ${heroSemana()}
      <div class="card h-att">
        <div class="card-head"><div class="card-title">Precisam de atenção</div></div>
        <button class="att-row" data-page="planos"><span class="att-ic late"><i data-lucide="clipboard-x"></i></span><span class="att-txt"><b>2 planos de ação vencidos</b><small>Nostra Pizzaria e Padaria Central</small></span><i data-lucide="chevron-right"></i></button>
        <button class="att-row" data-page="financeiro"><span class="att-ic warn"><i data-lucide="wallet"></i></span><span class="att-txt"><b>${money(200)} em atraso</b><small>1 cobrança vencida</small></span><i data-lucide="chevron-right"></i></button>
        <p class="att-lbl">Próximos prazos</p>
        <div class="pl-list">${PRAZOS.map(p => { const c = CLIENTES[p.i]; return `
          <button class="pl-row" data-plans-home="${escM(c.n)}">
            <div class="next-ava">${clientFace(c)}</div>
            <div class="pl-txt"><b>${p.t}</b><small>${c.n}</small></div>
            <span class="badge ${p.st}">${p.q}</span>
          </button>`; }).join('')}</div>
      </div>
    </div>

  </div>`;
}

const PRAZOS = [
  { i:2, t:'Higienização da coifa', q:'Vencido', st:'late' },
  { i:0, t:'Termômetro da câmara fria', q:'Vencido', st:'late' },
  { i:6, t:'Lixeiras com tampa e pedal', q:'Em 3 dias', st:'off' },
  { i:3, t:'Treinamento dos manipuladores', q:'Em 5 dias', st:'off' },
];
/* semana atual (domingo a sábado) e visitas do mês, a partir da agenda */
const MES_EV = () => AGENDA.filter(e => e.d.startsWith(TODAY.slice(0, 7)));
const mesFeitas = () => MES_EV().filter(e => e.d < TODAY).length;
const mesTotal = () => MES_EV().length;
function semanaAtual(){
  const t = new Date(TODAY + 'T12:00'), ini = new Date(t); ini.setDate(t.getDate() - t.getDay());
  const fim = new Date(ini); fim.setDate(ini.getDate() + 6);
  const f = d => iso(d.getFullYear(), d.getMonth(), d.getDate());
  return AGENDA.filter(e => e.d >= TODAY && e.d >= f(ini) && e.d <= f(fim)).sort((a, b) => (a.d + a.h.padStart(3,'0')).localeCompare(b.d + b.h.padStart(3,'0')));
}
/* agenda dos próximos 7 dias: faixa de dias + lista */
function agendaSemana(){
  const DS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'], t = new Date(TODAY + 'T12:00');
  const dias = [...Array(7)].map((_, k) => { const d = new Date(t); d.setDate(t.getDate() + k); return iso(d.getFullYear(), d.getMonth(), d.getDate()); });
  const evs = AGENDA.filter(e => e.d >= dias[0] && e.d <= dias[6]).sort((a, b) => (a.d + a.h.padStart(3,'0')).localeCompare(b.d + b.h.padStart(3,'0')));
  const quando = e => e.d === TODAY ? `Hoje, ${e.h}` : `${DS[new Date(e.d + 'T12:00').getDay()]} ${e.d.slice(8)}/${e.d.slice(5,7)}, ${e.h}`;
  return `<div class="card h-agenda">
    <div class="card-head"><div class="card-title">Agenda da semana</div><button class="card-link" data-page="calendario">Ver calendário</button></div>
    <div class="ag-days">${dias.map(d => { const n = evs.filter(e => e.d === d).length, dt = new Date(d + 'T12:00');
      return `<div class="ag-day ${d === TODAY ? 'today' : ''}"><span>${DS[dt.getDay()]}</span><b>${dt.getDate()}</b><i class="${n ? 'on' : ''}"></i></div>`; }).join('')}</div>
    <div class="next-list">${evs.length ? evs.map(e => { const c = CLIENTES[e.i]; return `
      <div class="next-row" data-idx="${e.i}">
        <span class="ag-when">${quando(e)}</span>
        <div class="next-ava">${clientFace(c)}</div>
        <div class="next-txt"><b>${c.n}</b><small>${evTipo(e)}</small></div>
        <i data-lucide="chevron-right"></i>
      </div>`; }).join('') : '<p class="hv-empty">Nenhuma visita nos próximos 7 dias.</p>'}</div>
  </div>`;
}

function heroSemana(){
  const sem = semanaAtual(), n = sem.length, prox = sem[0];
  const DIAS = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  const quando = e => e.d === TODAY ? `hoje às ${e.h}` : `${DIAS[new Date(e.d + 'T12:00').getDay()]} às ${e.h}`;
  return `<div class="col-12 hero-v hv-next-card">
      ${MARK('mark','#fff')}
      <p class="hv-kicker">Próxima visita</p>
      ${prox ? `<button class="hv-client" data-idx="${prox.i}"><span class="next-ava">${clientFace(CLIENTES[prox.i])}</span>
          <span><b>${CLIENTES[prox.i].n}</b><small>${evTipo(prox)}, ${quando(prox)}</small></span></button>` : '<p class="hv-empty">Nenhuma visita agendada até o fim da semana.</p>'}
      <button class="btn btn-light hv-btn" ${prox ? `data-iniciar="${prox.i}"` : 'data-nova-visita-home'}><i data-lucide="play"></i>Iniciar visita</button>
    </div>`;
}

/* gráfico de visitas por semana: barras empilhadas por tipo; semanas futuras
   mostram o que está agendado. Tocar (ou passar o mouse) numa semana mostra o detalhe. */
let VIS_SEL = null;
function semanasDoMes(){
  const [y, m] = TODAY.slice(0, 7).split('-').map(Number), last = new Date(y, m, 0).getDate(), mes = MES_EV();
  const out = [];
  for (let d = 1, k = 1; d <= last; k++){
    const end = Math.min(last, d + (6 - new Date(y, m - 1, d).getDay()));
    const ev = mes.filter(e => +e.d.slice(8) >= d && +e.d.slice(8) <= end);
    out.push({ k, d, end, m, ev, v: ev.filter(e => e.d < TODAY && e.k === 'v').length, c: ev.filter(e => e.d < TODAY && e.k === 'c').length, ag: ev.filter(e => e.d >= TODAY).length, now: TODAY >= iso(y, m - 1, d) && TODAY <= iso(y, m - 1, end) });
    d = end + 1;
  }
  return out;
}
function visitasChart(){
  const W = semanasDoMes(), max = Math.max(4, ...W.map(w => w.v + w.c + w.ag));
  if (VIS_SEL === null) VIS_SEL = (W.find(w => w.now) || W[0]).k;
  const sel = W.find(w => w.k === VIS_SEL) || W[0];
  const mm = String(sel.m).padStart(2, '0');
  const pct = v => (v / max * 100).toFixed(1) + '%';
  return `
      <div class="card-head"><div><div class="card-title">Visitas realizadas</div><div class="card-sub">Por semana, em ${MESES[sel.m - 1].toLowerCase()}</div></div>
        <div class="legend"><span><i style="background:var(--green-500)"></i>Visita técnica</span><span><i style="background:var(--green-700)"></i>Checklist</span><span><i class="lg-ag"></i>Agendada</span></div></div>
      <div class="vw-wrap"><div class="vw-chart" role="tablist" aria-label="Semanas">${W.map(w => `
        <button class="vw-col ${w.k === sel.k ? 'on' : ''}" data-vw="${w.k}" role="tab" aria-selected="${w.k === sel.k}" aria-label="Semana ${w.k}: ${w.v + w.c} realizadas, ${w.ag} agendadas">
          <span class="vw-total">${w.v + w.c + w.ag || ''}</span>
          <span class="vw-bar">
            ${w.ag ? `<i class="ag" style="height:${pct(w.ag)}"></i>` : ''}
            ${w.c ? `<i class="c" style="height:${pct(w.c)}"></i>` : ''}
            ${w.v ? `<i class="v" style="height:${pct(w.v)}"></i>` : ''}
          </span>
          <span class="vw-lbl">${w.now ? 'Esta semana' : `${w.d} a ${w.end}`}</span>
        </button>`).join('')}</div>
      <div class="vw-detail">
        <div class="vw-dh"><b>${sel.d} a ${sel.end}/${mm}</b><span>${sel.v + sel.c} ${sel.v + sel.c === 1 ? 'realizada' : 'realizadas'}${sel.ag ? `, ${sel.ag} ${sel.ag === 1 ? 'agendada' : 'agendadas'}` : ''}</span></div>
        ${sel.ev.length ? sel.ev.map(e => `<div class="vw-ev" data-idx="${e.i}">
          <span class="vw-dot ${e.d >= TODAY ? 'ag' : e.k}"></span>
          <span class="vw-ev-txt"><b>${CLIENTES[e.i].n}</b><small>${evTipo(e)}, ${e.d.slice(8)}/${mm} às ${e.h}</small></span>
          <span class="vw-st">${e.d >= TODAY ? 'Agendada' : 'Realizada'}</span>
          <span class="vw-when">${e.d.slice(8)}/${mm}, ${e.h}</span>
        </div>`).join('') : '<p class="vw-empty">Nenhuma visita nesta semana.</p>'}
      </div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-vw]'); if (!b) return;
  VIS_SEL = +b.dataset.vw;
  const card = document.getElementById('visCard'); card.innerHTML = visitasChart(); icons();
});

function saudacao(){ const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }

/* Visitas do mês: responde "estou em dia com a agenda?" — feitas x agendadas,
   o ritmo por semana e quem ainda não tem visita marcada no mês. */
function visitasMes(){
  const ym = TODAY.slice(0, 7), mes = AGENDA.filter(e => e.d.startsWith(ym));
  const feitas = mes.filter(e => e.d < TODAY).length, total = mes.length, falta = total - feitas;
  const [y, m] = ym.split('-').map(Number), last = new Date(y, m, 0).getDate(), start = new Date(y, m - 1, 1).getDay();
  const weeks = [];
  for (let d = 1; d <= last; ){
    const end = Math.min(last, d + (6 - new Date(y, m - 1, d).getDay()));
    const ev = mes.filter(e => +e.d.slice(8) >= d && +e.d.slice(8) <= end);
    const a = iso(y, m - 1, d), b = iso(y, m - 1, end);
    weeks.push({ lbl: `${d} a ${end}`, ev, done: ev.filter(e => e.d < TODAY).length, now: TODAY >= a && TODAY <= b, past: b < TODAY });
    d = end + 1;
  }
  const comVisita = new Set(mes.map(e => e.i));
  const pend = CLIENTES.map((c, i) => ({ c, i })).filter(x => x.c.s === 1 && !comVisita.has(x.i));
  const week = w => w.past ? `<b>${w.done}</b><em>${w.done === 1 ? 'feita' : 'feitas'}</em>`
    : w.now ? `<b>${w.done} de ${w.ev.length}</b><em>feitas</em>`
    : `<b>${w.ev.length}</b><em>${w.ev.length === 1 ? 'agendada' : 'agendadas'}</em>`;
  return `
      <div class="card-head"><div><div class="card-title">Visitas de ${MESES[m - 1].toLowerCase()}</div><div class="card-sub">Quanto da agenda do mês você já cumpriu</div></div>
        <button class="btn btn-ghost btn-sm" data-page="calendario">Ver agenda</button></div>
      <div class="vm-top"><b>${feitas} de ${total}</b><span>visitas feitas até hoje</span></div>
      <div class="vm-bar" role="img" aria-label="${feitas} de ${total} visitas feitas"><i style="width:${total ? feitas / total * 100 : 0}%"></i></div>
      <div class="vm-legend"><span><i style="background:var(--green-500)"></i>${feitas} ${feitas === 1 ? 'feita' : 'feitas'}</span><span><i style="background:var(--green-100)"></i>${falta} ${falta === 1 ? 'agendada' : 'agendadas'} até o fim do mês</span></div>
      <div class="vm-weeks">${weeks.map(w => `<div class="vm-week ${w.now ? 'now' : ''}"><small>${w.now ? 'Esta semana' : w.lbl}</small>${week(w)}</div>`).join('')}</div>
      ${pend.length ? pend.slice(0, 2).map(x => `<div class="vm-pend">
        <div class="next-ava">${clientFace(x.c)}</div>
        <div><b>${x.c.n}</b><small>Cliente ativo sem visita marcada em ${MESES[m - 1].toLowerCase()}</small></div>
        <button class="btn btn-outline btn-sm" data-agendar><i data-lucide="calendar-plus"></i>Agendar</button></div>`).join('')
      : `<div class="vm-ok"><i data-lucide="circle-check"></i>Todos os clientes ativos têm visita marcada neste mês.</div>`}`;
}

/* ================= CALENDÁRIO ================= */
/* hoje: 18/11/2026. tipo: v = visita técnica, c = checklist */
const AGENDA = [
  {d:'2026-11-03', h:'9h',  i:5,  k:'v'}, {d:'2026-11-05', h:'10h', i:6,  k:'c'},
  {d:'2026-11-06', h:'14h', i:4,  k:'v'}, {d:'2026-11-10', h:'9h',  i:3,  k:'c'},
  {d:'2026-11-12', h:'15h', i:9,  k:'v'}, {d:'2026-11-13', h:'10h', i:8,  k:'c'},
  {d:'2026-11-17', h:'9h',  i:11, k:'v'}, {d:'2026-11-18', h:'14h', i:0,  k:'v'},
  {d:'2026-11-19', h:'10h', i:2,  k:'c'}, {d:'2026-11-20', h:'9h',  i:6,  k:'c'},
  {d:'2026-11-20', h:'15h', i:12, k:'v'}, {d:'2026-11-23', h:'14h', i:4,  k:'v'},
  {d:'2026-11-26', h:'10h', i:1,  k:'v'}, {d:'2026-11-27', h:'15h', i:7,  k:'c'},
  {d:'2026-12-02', h:'9h',  i:5,  k:'c'}, {d:'2026-12-04', h:'14h', i:0,  k:'c'},
];
const TODAY = '2026-11-18';
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
let CAL_Y = 2026, CAL_M = 10, CAL_SEL = TODAY;
const iso = (y,m,d) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const evCls = e => e.d < TODAY ? 'done' : (e.k === 'c' ? 'chk' : '');
const evTipo = e => e.k === 'c' ? 'Checklist' : 'Visita técnica';

function renderCalendario(){
  return `<div class="cal">
    <div class="card" id="calMain"></div>
    <div class="card" id="calSide"></div>
  </div>`;
}
function drawCalendario(){
  const first = new Date(CAL_Y, CAL_M, 1), start = first.getDay();
  const days = new Date(CAL_Y, CAL_M + 1, 0).getDate();
  const prevDays = new Date(CAL_Y, CAL_M, 0).getDate();
  const cells = [];
  for (let k = 0; k < 42; k++){
    const n = k - start + 1;
    let y = CAL_Y, m = CAL_M, d = n, out = false;
    if (n < 1){ m = CAL_M - 1; d = prevDays + n; out = true; }
    else if (n > days){ m = CAL_M + 1; d = n - days; out = true; }
    if (m < 0){ m = 11; y--; } if (m > 11){ m = 0; y++; }
    cells.push({ key: iso(y,m,d), d, out });
  }
  const rows = cells.slice(35).every(c => c.out) ? cells.slice(0,35) : cells;
  const total = AGENDA.filter(e => e.d.startsWith(iso(CAL_Y,CAL_M,1).slice(0,7))).length;
  document.getElementById('calMain').innerHTML = `
    <div class="cal-head">
      <div class="cal-month">
        <button class="icon-btn" data-cal="-1" aria-label="Mês anterior"><i data-lucide="chevron-left"></i></button>
        <div class="cal-title"><h3>${MESES[CAL_M]} ${CAL_Y}</h3><small>${total ? `${total} ${total === 1 ? 'visita' : 'visitas'}` : 'Nenhuma visita'}</small></div>
        <button class="icon-btn" data-cal="1" aria-label="Próximo mês"><i data-lucide="chevron-right"></i></button>
      </div>
      <button class="btn btn-primary btn-sm page-primary" data-agendar><i data-lucide="plus"></i>Agendar visita</button>
    </div>
    <div class="cal-week">${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(w => `<div>${w}</div>`).join('')}</div>
    <div class="cal-grid">${rows.map(c => {
      const evs = AGENDA.filter(e => e.d === c.key);
      return `<div class="cal-day ${c.out?'out':''} ${c.key===TODAY?'today':''} ${c.key===CAL_SEL?'sel':''}" data-day="${c.key}">
        <span class="n">${c.d}</span>
        ${evs.slice(0,2).map(e => `<span class="ev ${evCls(e)}">${e.h} ${CLIENTES[e.i].n}</span>`).join('')}
        ${evs.length > 2 ? `<span class="ev-more">+${evs.length-2} mais</span>` : ''}
        ${evs.length ? `<span class="dots">${evs.map(e => `<i class="${evCls(e)}"></i>`).join('')}</span>` : ''}
      </div>`; }).join('')}</div>
    <div class="cal-legend"><span><i class="lg-v"></i>Visita técnica</span><span><i class="lg-c"></i>Checklist</span><span><i class="lg-d"></i>Já realizada</span></div>`;

  const [y,m,d] = CAL_SEL.split('-').map(Number);
  const dt = new Date(y, m-1, d);
  const label = CAL_SEL === TODAY ? 'Hoje' : (w => w[0].toUpperCase() + w.slice(1))(dt.toLocaleDateString('pt-BR', { weekday:'long' }));
  const dayEvs = AGENDA.filter(e => e.d === CAL_SEL);
  const prox = AGENDA.filter(e => e.d > CAL_SEL).slice(0,3);
  const item = (e, showDate) => `<div class="agenda-item" data-idx="${e.i}">
      <span class="time">${showDate ? e.d.slice(8)+'/'+e.d.slice(5,7) : e.h}</span><span class="bar ${evCls(e)}"></span>
      <div><b>${CLIENTES[e.i].n}</b><small>${evTipo(e)}${showDate ? ', ' + e.h : ''}${e.d < TODAY ? ', realizada' : ''}</small></div></div>`;
  document.getElementById('calSide').innerHTML = `
    <div class="card-head" style="margin-bottom:8px"><div><div class="card-title">${label}</div><div class="card-sub">${dt.toLocaleDateString('pt-BR', { day:'numeric', month:'long' })}</div></div></div>
    ${dayEvs.length ? dayEvs.map(e => item(e)).join('') : '<div class="agenda-empty">Nenhuma visita neste dia.</div>'}
    ${prox.length ? `<div class="card-title" style="font-size:14px;margin-top:18px">Depois</div>${prox.map(e => item(e, true)).join('')}` : ''}
    <div class="sync"><i data-lucide="refresh-cw"></i>Sincronizado com o Google Agenda</div>`;
  icons();
}
function wireCalendario(){
  drawCalendario();
  document.getElementById('calMain').addEventListener('click', e => {
    const nav = e.target.closest('[data-cal]');
    if (nav){
      CAL_M += +nav.dataset.cal; if (CAL_M < 0){ CAL_M = 11; CAL_Y--; } if (CAL_M > 11){ CAL_M = 0; CAL_Y++; }
      return drawCalendario();
    }
    const day = e.target.closest('[data-day]');
    if (day){ CAL_SEL = day.dataset.day; drawCalendario(); }
  });
}

/* ================= CLIENTES ================= */
let FILTER = 'ativos', QUERY = '', VIEW = 'list', PAGE = 1;
const PER_PAGE = 8;

function renderClientes(){
  const cnt = k => CLIENTES.filter(c => c.s === k).length;
  return `
    <div class="toolbar">
      <label class="search"><input id="cliSearch" type="text" placeholder="Buscar cliente pelo nome" value="${QUERY}" /><i data-lucide="search"></i></label>
      <div class="pills pills-box" id="cliFilter">
        <button data-f="todos" class="${FILTER==='todos'?'active':''}">Todos<span class="n">${CLIENTES.length}</span></button>
        <button data-f="ativos" class="${FILTER==='ativos'?'active':''}">Ativos<span class="n">${cnt(1)}</span></button>
        <button data-f="leads" class="${FILTER==='leads'?'active':''}">Leads<span class="n">${cnt(2)}</span></button>
        <button data-f="inativos" class="${FILTER==='inativos'?'active':''}">Inativos<span class="n">${cnt(0)}</span></button>
      </div>
      <span class="spacer"></span>
      <div class="view-toggle" id="cliView">
        <button data-v="list" class="${VIEW==='list'?'active':''}" aria-label="Ver em lista"><i data-lucide="list"></i></button>
        <button data-v="grid" class="${VIEW==='grid'?'active':''}" aria-label="Ver em cartões"><i data-lucide="layout-grid"></i></button>
      </div>
      <button class="btn btn-primary cli-new page-primary" data-novo-cliente><i data-lucide="plus"></i>Novo cliente</button>
    </div>
    <div id="cliList"></div>`;
}

function filteredClients(){
  const q = QUERY.trim().toLowerCase();
  return CLIENTES.map((c,i) => ({...c, i})).filter(c =>
    (FILTER === 'todos' || c.s === { ativos:1, leads:2, inativos:0 }[FILTER]) && (!q || c.n.toLowerCase().includes(q)));
}

function pager(total){
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const from = total ? (PAGE - 1) * PER_PAGE + 1 : 0, to = Math.min(total, PAGE * PER_PAGE);
  let nums = '';
  for (let i = 1; i <= pages; i++) nums += `<button class="pg-num ${i===PAGE?'active':''}" data-pg="${i}" ${i===PAGE?'aria-current="page"':''}>${i}</button>`;
  return `<div class="pager"><span class="pg-info">Mostrando <b>${from}–${to}</b> de <b>${total}</b> clientes</span>
    <div class="pg-btns"><button class="pg-arrow" data-pg="${PAGE-1}" ${PAGE===1?'disabled':''} aria-label="Página anterior"><i data-lucide="chevron-left"></i></button>${nums}
    <button class="pg-arrow" data-pg="${PAGE+1}" ${PAGE===pages?'disabled':''} aria-label="Próxima página"><i data-lucide="chevron-right"></i></button></div></div>`;
}

function drawClients(){
  const all = filteredClients(), box = document.getElementById('cliList');
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  if (PAGE > pages) PAGE = pages;
  /* no celular a lista é contínua (sem páginas) */
  const mobile = window.innerWidth <= 640;
  const list = mobile ? all : all.slice((PAGE - 1) * PER_PAGE, PAGE * PER_PAGE);
  if (!list.length){
    box.innerHTML = `<div class="card"><div class="placeholder"><div class="ic"><i data-lucide="search-x"></i></div>
      <h3>Nenhum cliente encontrado</h3><p>Nenhum resultado para "${QUERY}".</p>
      <button class="btn btn-ghost btn-sm" id="clearSearch" style="margin-top:14px">Limpar busca</button></div></div>`;
    document.getElementById('clearSearch').onclick = () => { QUERY = ''; document.getElementById('cliSearch').value = ''; drawClients(); };
    icons(); return;
  }
  const status = c => `<span class="badge ${stOf(c).k}">${stOf(c).l}</span>`;
  /* no celular usa sempre o cartão compacto (logo, nome, tipo e seta) */
  if (VIEW === 'grid' || window.innerWidth <= 640){
    box.innerHTML = `<div class="client-grid">${list.map(c => `
      <div class="client-card" data-idx="${c.i}">
        <div class="cc-top">
          <div class="cc-ava">${clientFace(c)}<span class="st ${stOf(c).k}"></span></div>
          <div style="min-width:0"><div class="cc-name">${c.n}</div><div class="cc-type">${c.t}</div>
            ${c.ov ? `<div class="cc-link is-alert">Plano de ação vencido</div>` : c.s === 2 ? `<div class="cc-link is-lead">Lead</div>` : `<div class="cc-link">Ver perfil</div>`}</div>
          <i data-lucide="chevron-right" class="cc-go"></i>
        </div>
        <div class="cc-rows">
          <div class="cc-row"><span class="ic"><i data-lucide="calendar-check"></i></span>${c.d ? `Última visita ${c.d}` : 'Nenhuma visita ainda'}</div>
          ${c.r ? `<div class="cc-row"><span class="ic"><i data-lucide="clock-3"></i></span>${c.r}</div>` : ''}
        </div>
      </div>`).join('')}</div>
      ${mobile ? "" : pager(all.length)}`;
  } else {
    const DS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
    const prox = c => { const e = AGENDA.filter(x => x.i === c.i && x.d >= TODAY).sort((x, y) => x.d.localeCompare(y.d))[0];
      if (!e) return '<span class="cell-sub">–</span>';
      return e.d === TODAY ? `Hoje, ${e.h}` : `${e.d.slice(8)}/${e.d.slice(5,7)}, ${e.h}`; };
    const showSt = FILTER === 'todos';
    box.innerHTML = `<div class="table-card cli-table"><table>
      <thead><tr><th>Cliente</th>${showSt ? '<th>Status</th>' : ''}<th>Última visita</th><th>Próxima visita</th><th>Pendências</th><th></th></tr></thead>
      <tbody>${list.map(c => `<tr data-idx="${c.i}">
        <td><div class="cell-main"><div class="vc-ava">${clientFace(c)}</div><div><b>${c.n}</b><div class="cell-sub">${c.t}</div></div></div></td>
        ${showSt ? `<td data-th="Status">${status(c)}</td>` : ''}
        <td data-th="Última visita">${c.d || '<span class="cell-sub">Nenhuma visita</span>'}</td>
        <td data-th="Próxima visita">${prox(c)}</td>
        <td data-th="Pendências">${c.ov ? '<span class="pend-late">1 plano vencido</span>' : '<span class="cell-sub">–</span>'}</td>
        <td class="cell-go m-hide"><i data-lucide="chevron-right"></i></td>
      </tr>`).join('')}</tbody></table></div>${mobile ? "" : pager(all.length)}`;
  }
  box.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { PAGE = +b.dataset.pg; drawClients(); document.getElementById('content').scrollIntoView({block:'start'}); window.scrollTo({top:0, behavior:'smooth'}); });
  icons();
}

function wireClientes(){
  drawClients();
  document.getElementById('cliSearch').addEventListener('input', e => { QUERY = e.target.value; PAGE = 1; drawClients(); });
  document.querySelectorAll('#cliFilter button').forEach(b => b.onclick = () => {
    FILTER = b.dataset.f; PAGE = 1;
    document.querySelectorAll('#cliFilter button').forEach(x => x.classList.toggle('active', x === b));
    drawClients();
  });
  document.querySelectorAll('#cliView button').forEach(b => b.onclick = () => {
    VIEW = b.dataset.v;
    document.querySelectorAll('#cliView button').forEach(x => x.classList.toggle('active', x === b));
    drawClients();
  });
}

/* ================= EVENTOS GLOBAIS ================= */
document.addEventListener('click', e => {
  const pg = e.target.closest('[data-page]');
  if (pg && !e.target.closest('#content [data-idx]')){ e.preventDefault(); go(pg.dataset.page); return; }
  const tg = e.target.closest('.nav-item[data-toggle]');
  if (tg){ if (app.classList.contains('collapsed')) app.classList.remove('collapsed'); tg.classList.toggle('open'); }
});

document.getElementById('menuBtn').onclick = () => {
  if (window.innerWidth <= 960) app.classList.toggle('nav-open');
  else app.classList.toggle('collapsed');
};
document.getElementById('backdrop').onclick = () => app.classList.remove('nav-open');
document.getElementById('bnMore').onclick = e => { e.stopPropagation(); app.classList.toggle('nav-open'); };

const userMenu = document.getElementById('userMenu');
userMenu.addEventListener('click', e => { e.stopPropagation(); userMenu.classList.toggle('open'); });
document.addEventListener('click', () => userMenu.classList.remove('open'));

/* assistente: ver js/assistente.js */
document.addEventListener('click', e => { const b = e.target.closest('[data-iniciar]'); if (b){ CURRENT = +b.dataset.iniciar; openNovaVisita(); } });
document.addEventListener('click', e => { const p = e.target.closest('[data-plans-home]'); if (p){ PLANS_CLIENT = p.dataset.plansHome; go('planos'); } });
