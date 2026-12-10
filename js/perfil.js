/* =========================================================
   Aptta — Perfil do cliente
   ========================================================= */
let CURRENT = null, PVIEW = 'geral', CFGTAB = 'dados', COBR = 0;
const BACK_MAP = { desempenho:'geral', config:'geral', cobranca:'financeiro', visita:'visitas' };

const CHARGES = [
  { ref:'Mensalidade de outubro', venc:'10/10/2026', v:450, st:'Pago', cls:'on', forma:'Link de pagamento', emiss:'01/10/2026',
    hist:[{t:'Cobrança criada',d:'01/10/2026 às 09:12'},{t:'Link de pagamento enviado ao cliente',d:'01/10/2026 às 09:13'},{t:'Cliente abriu o link',d:'03/10/2026 às 18:40'},{t:'Pagamento confirmado',d:'08/10/2026 às 11:05'}] },
  { ref:'Mensalidade de novembro', venc:'25/11/2026', v:450, st:'Pendente', cls:'warn', forma:'Link de pagamento', emiss:'01/11/2026',
    hist:[{t:'Cobrança criada',d:'01/11/2026 às 09:10'},{t:'Link de pagamento enviado ao cliente',d:'01/11/2026 às 09:11'},{t:'Aguardando pagamento',d:'—',pending:1}] },
  { ref:'Visita avulsa', venc:'28/09/2026', v:200, st:'Atrasado', cls:'late', forma:'Apenas lembrete', emiss:'20/09/2026',
    hist:[{t:'Cobrança criada',d:'20/09/2026 às 14:00'},{t:'Lembrete enviado para você',d:'27/09/2026 às 10:00'},{t:'Venceu sem pagamento',d:'28/09/2026',pending:1}] },
];
const VISITS = [
  { id:'v1', kind:'visita', t:'Visita técnica', d:'30/09/2026', hora:'14h05 às 15h40', dur:'1h35', nota:'8,6', sl:'nota', ic:'notebook-pen' },
  { id:'v2', kind:'checklist', t:'Checklist padrão de limpeza', d:'15/08/2026', hora:'09h10 às 10h25', dur:'1h15', nota:'92%', sl:'conformidade', ic:'list-checks' },
  { id:'v3', kind:'visita', t:'Visita técnica', d:'20/06/2026', hora:'15h00 às 16h20', dur:'1h20', nota:'8,0', sl:'nota', ic:'notebook-pen' },
  { id:'v4', kind:'checklist', t:'Checklist padrão de limpeza', d:'02/05/2026', hora:'10h00 às 11h05', dur:'1h05', nota:'85%', sl:'conformidade', ic:'list-checks' },
];
let VSEL = 0, VFROM = '';
/* alguns clientes com histórico próprio; os demais usam o de exemplo */
const CLIENT_VISITS = {
  'Nostra Pizzaria': [
    { id:'n1', kind:'checklist', t:'Checklist padrão de limpeza', d:'27/08/2026', hora:'10h00 às 11h10', dur:'1h10', nota:'85%', sl:'conformidade', ic:'list-checks' },
    { id:'n2', kind:'visita', t:'Visita técnica', d:'20/07/2026', hora:'14h30 às 15h50', dur:'1h20', nota:'8,0', sl:'nota', ic:'notebook-pen' } ],
  'Escola Aprender': [
    { id:'e1', kind:'checklist', t:'Checklist padrão de limpeza', d:'10/07/2026', hora:'08h30 às 09h40', dur:'1h10', nota:'92%', sl:'conformidade', ic:'list-checks' } ]
};

/* relatório de cada visita do histórico (protótipo: dados de exemplo + o que foi emitido neste navegador) */
function visitDoc(v, c){
  if (v.doc) return Object.assign({}, v.doc, { pages:{} });
  const base = JSON.parse(JSON.stringify(AptReport.SAMPLE[v.kind]));
  base.cliente = c.n; base.data = v.d; base.hora = v.hora; base.gerado = v.d + ' às ' + v.hora.split(' às ')[1];
  if (v.id === 'v3' || v.id === 'n2') [7, 8, 8, 9, 8].forEach((g, i) => { if (base.topics[i]) base.topics[i].grade = g; });
  if (v.id === 'v4' || v.id === 'n1') base.topics = AptReport.CK_TOPICS({ 1:'NC', 8:'NC', 15:'NC', 24:'NC', 12:'NA' });
  if (base.kind === 'checklist') base.topics.forEach(t => t.items.forEach(i => { if (i.fix){ i.fix.from = v.d; } }));
  return base;
}
function visitsFor(c){
  const novos = AptReport.saved().filter(r => String(r.visit).startsWith('novo-') && r.client === c.n)
    .map(r => { const d = r.data, isV = r.kind === 'visita';
      const all = isV ? [] : d.topics.flatMap(t => t.items), na = all.filter(i => i.a === 'NA').length;
      const graded = isV ? d.topics.filter(t => t.grade !== null && t.grade !== undefined) : [];
      return { id:r.visit, kind:r.kind, t: isV ? 'Visita técnica' : d.modelo, d:d.data, hora:d.hora, dur:'–', ic: isV ? 'notebook-pen' : 'list-checks', doc:d,
        nota: isV ? (graded.length ? (graded.reduce((s, t) => s + t.grade, 0) / graded.length).toLocaleString('pt-BR', { maximumFractionDigits:1, minimumFractionDigits:1 }) : '–')
                  : Math.round(all.filter(i => i.a === 'C').length / Math.max(1, all.length - na) * 100) + '%',
        sl: isV ? 'nota' : 'conformidade' }; });
  return novos.concat(CLIENT_VISITS[c.n] || VISITS);
}
/* relatórios emitidos de uma visita: o primeiro, ao finalizar; os outros, depois de editar (nunca substituem) */
function visitReports(v, c){
  const first = { doc: visitDoc(v, c), label:'Emitido ao finalizar a visita' };
  const later = AptReport.saved().filter(r => r.visit === v.id && !String(r.visit).startsWith('novo-')).reverse()
    .map(r => ({ doc: r.data, label:'Emitido depois de editar a visita' }));
  return [first].concat(later).reverse();
}

document.addEventListener('click', e => { if (e.target.closest('[data-nova-visita-home]')) openNovaVisita(true); });

/* abre o perfil a partir de qualquer elemento com data-idx (cartão, linha, próxima visita) */
content.addEventListener('click', e => {
  const el = e.target.closest('[data-idx]');
  if (el){ CURRENT = +el.dataset.idx; PVIEW = 'geral'; CFGTAB = 'dados'; renderProfile(); }
});

function renderProfile(){
  const c = CLIENTES[CURRENT];
  document.getElementById('pageTitle').textContent = 'Clientes';
  app.classList.remove('hide-topsearch', 'on-clientes', 'has-fab', 'on-inicio');
  app.classList.add('in-detail');
  setActive('clientes');
  const parent = PVIEW === 'visita' && VFROM === 'hist' ? null : BACK_MAP[PVIEW];
  const back = parent
    ? `<button class="back" data-pview="${parent}"><i data-lucide="arrow-left"></i>Voltar</button>`
    : `<button class="back" data-back><i data-lucide="arrow-left"></i>Voltar</button>`;

  let body;
  if (PVIEW === 'desempenho') body = viewDesempenho(c);
  else if (PVIEW === 'visita') body = viewVisita(c);
  else if (PVIEW === 'cobranca') body = viewCobranca();
  else if (PVIEW === 'config') body = viewConfig(c);
  else body = `
    <div class="tabs ph-tabs">
      ${[['geral','Visão geral'],['visitas','Visitas'],['planos','Planos de ação'],['financeiro','Financeiro']].map(([k, l]) => `<button class="tab ${PVIEW===k?'active':''}" data-pview="${k}">${l}</button>`).join('')}
    </div>
    ${PVIEW === 'financeiro' ? tabFinanceiro() : PVIEW === 'planos' ? tabPlanos(c) : PVIEW === 'visitas' ? tabVisitas() : tabGeral(c)}`;

  content.innerHTML = `<div class="v-gap">
    <div>${back}</div>
    ${PVIEW === 'desempenho' || PVIEW === 'visita' ? '' : `
    <div class="card profile-head ph-compact">
      <div class="ph-left">
        <div class="cc-ava">${clientFace(c)}</div>
        <div><h2 class="ph-title">${c.n}</h2><div class="ph-type">${c.t} – ${c.s === 2 ? 'Lead' : c.s === 1 ? 'Cliente ativo' : 'Cliente inativo'}</div></div>
      </div>
      <div class="ph-actions">${c.s === 2 ? '<button class="btn btn-outline btn-sm" data-convert><i data-lucide="badge-check"></i>Converter em cliente</button>' : `<button class="btn btn-primary btn-sm" data-nova-visita><i data-lucide="plus"></i>Nova visita</button>`}
      <button class="icon-btn" data-pview="config" aria-label="Configurações do cliente" title="Configurações do cliente"><i data-lucide="settings"></i></button></div>
    </div>
    ${c.ov ? `<button class="card ov-alert" data-plans-client aria-label="Ver planos de ação vencidos deste cliente">
      <span class="ov-ic"><i data-lucide="triangle-alert"></i></span>
      <span class="ov-txt"><b>1 plano de ação vencido</b><small>O prazo de correção já passou. Veja o plano e combine a solução com o cliente.</small></span>
      <span class="ov-go">Ver plano<i data-lucide="chevron-right"></i></span>
    </button>` : ''}`}
    ${body}
  </div>`;
  window.scrollTo(0,0);
  wireProfile();
  icons();
  const crumb = PVIEW === 'visita' ? (visitsFor(c)[VSEL] || {}).t + ' de ' + (visitsFor(c)[VSEL] || {}).d : { desempenho:'Desempenho', cobranca:'Cobrança', config:'Configurações' }[PVIEW];
  detailHeader(['Clientes', c.n].concat(crumb ? [crumb] : []));
}

/* ===== Visão geral do cliente: números, evolução e acompanhamento ===== */
function tabGeral(c){
  if (c.s === 2) return tabVisitas();
  const DS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const e = (typeof AGENDA !== 'undefined' ? AGENDA : []).filter(x => x.i === CURRENT && x.d >= TODAY).sort((x, y) => x.d.localeCompare(y.d))[0];
  const prox = !e ? 'Nenhuma agendada' : e.d === TODAY ? `Hoje, às ${e.h}` : `${DS[new Date(e.d + 'T12:00').getDay()]}, ${e.d.slice(8)}/${e.d.slice(5,7)} às ${e.h}`;
  const nv = visitsFor(c).length;
  return `
    <div class="kpis kpi3">
      <div class="card mini-kpi"><div><div class="lbl">Nota média</div><div class="val">8,6</div><div class="meta"><span class="trend-up">+0,7</span> que a anterior</div></div></div>
      <div class="card mini-kpi"><div><div class="lbl">Visitas realizadas</div><div class="val">${nv}</div><div class="meta">desde maio</div></div></div>
      <div class="card mini-kpi is-link" data-pview="planos" role="link" tabindex="0"><i data-lucide="arrow-up-right" class="kpi-go"></i><div><div class="lbl">Planos abertos</div><div class="val">2</div><div class="meta">1 vencido</div></div></div>
    </div>
    <div class="pg-grid">
      <div class="card pg-evo">
        <div class="card-head"><div class="card-title">Evolução do cliente</div><button class="card-link" data-pview="desempenho">Ver desempenho completo</button></div>
        <div id="pgChart">${perfChart(window.innerWidth <= 640 ? 340 : 560)}</div>
      </div>
      <div class="card pg-acomp">
        <div class="card-head"><div class="card-title">Acompanhamento</div></div>
        <dl class="pg-dl"><div><dt>Próxima visita</dt><dd>${prox}</dd></div><div><dt>Última visita</dt><dd>${c.d || '–'}</dd></div><div><dt>Planos de ação</dt><dd>2 em aberto</dd></div></dl>
        <button class="card-link" data-pview="planos">Ver planos de ação</button>
      </div>
    </div>
    <button class="card perf-link" data-pview="visitas"><span class="ic"><i data-lucide="history"></i></span><span class="txt"><b>Histórico de visitas</b><small>${nv} visitas finalizadas</small></span><i data-lucide="chevron-right"></i></button>`;
}
/* ===== Planos de ação do cliente: o que foi pedido nas visitas ===== */
function tabPlanos(c){
  const rows = [];
  visitsFor(c).slice(0, 2).forEach(v => { const d = visitDoc(v, c);
    const fixes = d.kind === 'visita' ? d.topics.filter(t => t.fix).map(t => ({ ...t.fix, area:t.name })) : d.topics.flatMap(t => t.items.filter(i => i.fix).map(i => ({ ...i.fix, area:t.name })));
    fixes.forEach(f => rows.push({ f, v })); });
  const st = r => r.v.id === visitsFor(c)[0].id ? (c.ov && rows.indexOf(r) === 0 ? ['late','Vencido'] : ['warn','Em aberto']) : ['on','Concluído'];
  return `<div class="table-card"><table>
    <thead><tr><th>O que fazer</th><th>Visita</th><th>Responsável</th><th>Prazo</th><th>Situação</th></tr></thead>
    <tbody>${rows.map(r => `<tr>
      <td><b>${escM(r.f.what)}</b><div class="cell-sub">${escM(r.f.area)}</div></td>
      <td data-th="Visita">${r.v.kind === 'visita' ? 'Visita técnica' : 'Checklist'}<div class="cell-sub">${r.v.d}</div></td>
      <td data-th="Responsável">${escM(r.f.who)}</td>
      <td data-th="Prazo">${r.f.until}</td>
      <td data-th="Situação"><span class="badge ${st(r)[0]}">${st(r)[1]}</span></td></tr>`).join('')}</tbody></table></div>`;
}

function tabVisitas(){
  const c = CLIENTES[CURRENT];
  if (c.s === 2) return `
    <div class="section-head"><div><h3>Suas visitas</h3></div></div>
    <div class="card lead-empty">
      <div class="le-anim" aria-hidden="true">
        <span class="le-ic from"><i data-lucide="user-round-search"></i></span>
        <span class="le-arrow"><i></i><i></i><i></i></span>
        <span class="le-ic to"><i data-lucide="badge-check"></i></span>
      </div>
      <h4>Transforme este lead em cliente</h4>
      <p>Leads ainda não têm visitas. Ao iniciar a primeira visita, ${escM(c.n)} vira cliente ativo.</p>
      <button class="btn btn-primary" data-lead-visit><i data-lucide="play"></i>Iniciar primeira visita</button>
    </div>`;
  return `
    <div class="table-card vh-table"><div class="card-head" style="padding:20px 20px 0;margin-bottom:8px"><div><div class="card-title">Histórico de visitas</div><div class="card-sub">Da mais recente para a mais antiga</div></div></div><table class="vh">
      <thead><tr><th>Visita</th><th>Data</th><th style="text-align:right">Resultado</th><th></th></tr></thead>
      <tbody>${visitsFor(c).map((v, vi) => `<tr class="is-click" data-visit="${vi}" tabindex="0">
        <td><div class="cell-main"><div class="row-ic"><i data-lucide="${v.ic}" style="width:16px;height:16px"></i></div><b>${v.t}</b></div></td>
        <td data-th="Data">${v.d}<div class="cell-sub">Finalizada</div></td>
        <td data-th="Resultado" class="hres-cell"><span class="hres"><b>${v.nota}</b><small>${v.sl}</small></span></td>
        <td class="cell-go m-hide"><i data-lucide="chevron-right"></i></td>
      </tr>`).join('')}</tbody></table></div>
    <div class="card vh-list">
      <div class="card-title">Histórico de visitas</div>
      ${visitsFor(c).map((v, vi) => `<button class="vh-row" data-visit="${vi}">
        <span class="row-ic"><i data-lucide="${v.ic}"></i></span>
        <span class="vh-txt"><b>${v.t}</b><small>${v.d}</small></span>
        <span class="hres"><b>${v.nota}</b><small>${v.sl}</small></span>
        <i data-lucide="chevron-right" class="vh-go"></i>
      </button>`).join('')}
    </div>`;
}

/* ===== Visita do histórico: consultar, editar e reabrir os relatórios (HU_F4.10) ===== */
function viewVisita(c){
  const v = visitsFor(c)[VSEL]; if (!v) return '';
  const reps = visitReports(v, c), last = reps[0].doc;
  return `
    <div class="card vd-head">
      <div class="vd-id"><span class="row-ic"><i data-lucide="${v.ic}"></i></span>
        <div class="vd-id-txt"><h2>${escM(v.t)}</h2><p>${escM(c.n)}</p></div></div>
      <dl class="vd-meta">
        <div><dt>Data</dt><dd>${v.d}</dd></div>
        <div><dt>Atendimento</dt><dd>${escM(v.hora)}${v.dur !== '–' ? ` – ${v.dur}` : ''}</dd></div>
        <div><dt>${v.sl === 'nota' ? 'Nota média' : 'Conformidade'}</dt><dd>${v.nota}</dd></div>
        <div><dt>Situação</dt><dd>Finalizada</dd></div>
      </dl>
      <div class="vd-actions"><button class="btn btn-outline" data-vd="edit"><i data-lucide="pencil"></i>Editar visita</button></div>
    </div>
    <div class="card vd-reps">
      <div class="card-title">Relatório</div>
      ${repRow(reps[0], 0, v)}
      ${reps.length > 1 ? `<p class="vd-old">Versões anteriores</p>${reps.slice(1).map((r, i) => repRow(r, i + 1, v)).join('')}` : ''}
    </div>`;
}
function repRow(r, i, v){
  const act = (k, ic, lb, txt) => `<button class="vd-act ${txt ? 'has-txt' : ''}" data-vd="${k}" data-r="${i}" aria-label="${lb}" title="${lb}"><i data-lucide="${ic}"></i>${txt ? `<span>${lb}</span>` : ''}</button>`;
  return `<div class="vd-rep">
    <span class="vd-rep-ic"><i data-lucide="file-text"></i></span>
    <div class="vd-rep-txt"><b>${v.kind === 'visita' ? 'Relatório de visita técnica' : 'Relatório de checklist'}</b><small><span class="m-hide">Gerado em </span>${escM(r.doc.gerado)}</small></div>
    <div class="vd-rep-act">${act('open', 'eye', 'Ver', true)}${act('download', 'download', 'Baixar PDF')}${act('share', 'share-2', 'Compartilhar')}</div>
  </div>`;
}
function wireVisita(){
  if (PVIEW !== 'visita') return;
  const c = CLIENTES[CURRENT], v = visitsFor(c)[VSEL]; if (!v) return;
  const reps = visitReports(v, c);
  content.querySelectorAll('[data-vd]').forEach(b => b.onclick = () => {
    const k = b.dataset.vd, r = reps[+b.dataset.r || 0];
    if (k === 'open') AptReport.view(r.doc, toast);
    if (k === 'download') AptReport.print(r.doc);
    if (k === 'share') AptReport.share(r.doc, toast);
    if (k === 'edit'){
      try{ localStorage.removeItem('apttaEditando');
        if (v.kind === 'checklist') localStorage.removeItem('checklistTemplateAtivo');
        else localStorage.setItem('visitaTecnicaInicio', JSON.stringify({ mode:'zero', client:c.n }));
      }catch(e){}
      const q = new URLSearchParams({ editar:v.id, data:v.d, hora:v.hora, cliente:c.n, voltar:`visita/${CURRENT}/${v.id}${VFROM === 'hist' ? '/hist' : ''}` });
      window.location.href = (v.kind === 'checklist' ? 'checklist.html?' : 'visita-tecnica.html?') + q;
    }
  });
}

function tabFinanceiro(){
  return `
    <div class="section-head"><div><h3>Financeiro</h3><p>Cobranças e pagamentos deste cliente</p></div><button class="btn btn-primary"><i data-lucide="plus"></i>Nova cobrança</button></div>
    <div class="kpis">
      <div class="card mini-kpi"><div><div class="lbl">Recebido</div><div class="val" style="color:var(--green-700)">${money(450)}</div><div class="meta">1 cobrança paga</div></div></div>
      <div class="card mini-kpi"><div><div class="lbl">Atrasado</div><div class="val" style="color:var(--danger)">${money(200)}</div><div class="meta">1 cobrança vencida</div></div></div>
      <div class="card mini-kpi span feature">${MARK('mark','#fff')}<div><div class="lbl">Pendente</div><div class="val">${money(450)}</div><div class="meta">Mensalidade de novembro – vence em 25/11</div></div></div>
    </div>
    <div class="table-card"><div class="card-head" style="padding:20px 20px 0;margin-bottom:8px"><div><div class="card-title">Cobranças</div></div></div><table>
      <thead><tr><th>Cobrança</th><th>Vencimento</th><th>Valor</th><th>Status</th><th></th></tr></thead>
      <tbody>${CHARGES.map((x,i) => `<tr data-cobr="${i}">
        <td><div class="cell-main"><div class="row-ic"><i data-lucide="receipt" style="width:16px;height:16px"></i></div><div><b>${x.ref}</b><div class="cell-sub">${x.forma}</div></div></div></td>
        <td data-th="Vencimento">${x.venc}</td>
        <td data-th="Valor">${money(x.v)}</td>
        <td data-th="Status"><span class="badge ${x.cls}">${x.st}</span></td>
        <td class="cell-go m-hide"><i data-lucide="chevron-right"></i></td>
      </tr>`).join('')}</tbody></table></div>`;
}

function viewCobranca(){
  const x = CHARGES[COBR];
  return `
    <div class="card">
      <div class="card-head"><div><div class="card-sub">Cobrança</div><div class="card-title" style="font-size:16px">${x.ref}</div></div><span class="badge ${x.cls}">${x.st}</span></div>
      <div class="detail-rows">
        <div><small>Valor</small><b>${money(x.v)}</b></div>
        <div><small>Vencimento</small><b>${x.venc}</b></div>
        <div><small>Forma de cobrança</small><b>${x.forma}</b></div>
        <div><small>Criada em</small><b>${x.emiss}</b></div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div><div class="card-title">Histórico da cobrança</div><div class="card-sub">Cada etapa, da criação ao pagamento</div></div></div>
      <div class="timeline">${x.hist.map(h => `<div class="tl-item ${h.pending?'pending':''}"><b>${h.t}</b><small>${h.d}</small></div>`).join('')}</div>
    </div>`;
}

let PERF_KIND = 'visita';
const PERF = {
  visita:    { label:'Visita técnica', unit:'nota', meta:null, step:0.5, min:0, max:10,
               labels:['20/03','12/04','20/06','28/07','30/09'], values:[6.9,7.4,7.9,7.6,8.6] },
  checklist: { label:'Checklist', unit:'conformidade', meta:null, step:5, min:0, max:100,
               labels:['10/03','02/05','03/07','15/08','14/10'], values:[78,85,89,92,95] },
};
/* prévia da evolução das notas (visitas técnicas) para o card do perfil */
function perfMini(){
  const P = PERF.visita, W = 260, H = 76, L = 6, R = 34, T = 14, B = 18;
  const n = P.values.length, x = i => L + i * (W - L - R) / (n - 1);
  const lo = Math.min(...P.values) - 0.6, hi = Math.max(...P.values) + 0.3;
  const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const pts = P.values.map((v, i) => [x(i), y(v)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ` L ${x(n - 1).toFixed(1)} ${H - B} L ${L} ${H - B} Z`;
  const last = pts[n - 1];
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <path d="${area}" fill="var(--green-50)"/>
    <path d="${line}" fill="none" stroke="var(--green-500)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === n - 1 ? 4 : 2.5}" fill="${i === n - 1 ? 'var(--green-700)' : '#fff'}" stroke="var(--green-500)" stroke-width="${i === n - 1 ? 0 : 1.5}"/>`).join('')}
    <text x="${(last[0] + 8).toFixed(1)}" y="${(last[1] + 4).toFixed(1)}" class="pc-last">${fmtNota(P.values[n - 1])}</text>
    <text x="${L}" y="${H - 3}" class="pc-axis">${P.labels[0]}</text>
    <text x="${x(n - 1).toFixed(1)}" y="${H - 3}" class="pc-axis" text-anchor="end">${P.labels[n - 1]}</text>
  </svg>`;
}
const fmtNota = v => v.toLocaleString('pt-BR', { minimumFractionDigits:1, maximumFractionDigits:1 });
function perfFmt(k){ return k === 'visita' ? fmtNota : v => Math.round(v) + '%'; }
function perfDelta(k){ return k === 'visita' ? fmtNota : v => Math.round(v) + ' p.p.'; }

function viewDesempenho(c){
  return `
    <div class="section-head"><div><h3>Desempenho</h3><p>Evolução dos resultados de ${c.n}</p></div><button class="btn btn-primary" data-download><i data-lucide="download"></i>Baixar imagem</button></div>
    <div class="card perf-card" id="perfCard">${perfBody()}</div>`;
}
function perfScale(){
  const P = PERF[PERF_KIND], vals = P.values, meta = P.meta;
  const all = meta !== null ? [...vals, meta] : vals;
  const step = PERF_KIND === 'visita' ? 1 : 10;
  const min = Math.max(P.min, Math.floor((Math.min(...all) - step / 2) / step) * step);
  const max = Math.min(P.max, Math.ceil((Math.max(...all) + step / 2) / step) * step);
  return { min, max, ticks: (max - min) / step };
}
function perfChart(width){
  const P = PERF[PERF_KIND], sc = perfScale();
  return perfLine({ width, height: width < 500 ? 260 : 300, labels:P.labels, values:P.values, meta:P.meta, min:sc.min, max:sc.max, ticks:sc.ticks, fmt:perfFmt(PERF_KIND) });
}
function perfBody(){
  const P = PERF[PERF_KIND];
  const w = Math.max(300, content.clientWidth - 48);
  return `
    <div class="perf-top">
      <div class="seg perf-seg" role="tablist">
        <button class="${PERF_KIND==='visita'?'active':''}" data-kind="visita">Visita técnica</button>
        <button class="${PERF_KIND==='checklist'?'active':''}" data-kind="checklist">Checklist</button>
      </div>
      <label class="meta-field"><span>${PERF_KIND === 'visita' ? 'Nota ideal' : 'Conformidade ideal (%)'}</span>
        <input id="perfMeta" type="text" inputmode="decimal" placeholder="Sem meta" value="${P.meta === null ? '' : String(P.meta).replace('.', ',')}"></label>
    </div>
    <div class="perf-head"><b>${PERF_KIND === 'visita' ? 'Notas das visitas técnicas' : 'Conformidade dos checklists'}</b><small>${PERF_KIND === 'visita' ? 'De 0 a 10, por visita' : 'Percentual de itens conformes, por aplicação'}</small></div>
    <div class="evo-chart" id="perfChart">${perfChart(w)}</div>`;
}
function wirePerf(){
  const card = document.getElementById('perfCard'); if (!card) return;
  const bindMeta = () => {
    const inp = card.querySelector('#perfMeta'); if (!inp) return;
    inp.oninput = () => {
      const P = PERF[PERF_KIND], raw = inp.value.replace(',', '.').trim(), v = parseFloat(raw);
      P.meta = raw === '' || isNaN(v) || v <= 0 ? null : Math.min(P.max, v);
      document.getElementById('perfChart').innerHTML = perfChart(Math.max(300, content.clientWidth - 48));
    };
  };
  card.onclick = e => {
    const k = e.target.closest('[data-kind]');
    if (k){ PERF_KIND = k.dataset.kind; card.innerHTML = perfBody(); icons(); bindMeta(); }
  };
  bindMeta();
  const dl = content.querySelector('[data-download]'); if (dl) dl.onclick = downloadPerf;
}

/* gera a imagem (PNG) do desempenho para enviar ao cliente */
function downloadPerf(){
  const c = CLIENTES[CURRENT], P = PERF[PERF_KIND], f = perfFmt(PERF_KIND);
  const W = 1200, H = 640, chart = perfChart(1100).replace('width="100%"', 'x="50" y="222" width="1100" height="300"');
  const titulo = PERF_KIND === 'visita' ? 'Notas das visitas técnicas' : 'Conformidade dos checklists';
  const sub = (PERF_KIND === 'visita' ? 'De 0 a 10, por visita' : 'Percentual de itens conformes') + (P.meta !== null ? ` – Meta: ${f(P.meta)}` : '');
  const hoje = new Date().toLocaleDateString('pt-BR');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="font-family:'Open Sans',Arial,sans-serif">
    <rect width="${W}" height="${H}" fill="#fff"/>
    <text x="50" y="70" font-size="15" font-weight="600" fill="#0F6E56">Desempenho</text>
    <text x="50" y="112" font-size="34" font-weight="700" fill="#181B19" style="font-family:'Playfair Display',Georgia,serif">${esc(c.n)}</text>
    <text x="50" y="160" font-size="18" font-weight="600" fill="#181B19">${esc(titulo)}</text>
    <text x="50" y="186" font-size="14" fill="#6B726E">${esc(sub)}</text>
    ${chart}
    <line x1="50" x2="1150" y1="580" y2="580" stroke="#E5E7E3"/>
    <text x="50" y="606" font-size="12" fill="#9AA19D">Gerado em ${hoje}</text>
    <text x="1150" y="606" font-size="12" fill="#9AA19D" text-anchor="end">aptta</text>
  </svg>`;
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2;
    const ctx = cv.getContext('2d'); ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
    cv.toBlob(b => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `desempenho-${c.n.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}-${PERF_KIND}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      toast('Imagem do desempenho baixada');
    }, 'image/png');
  };
  img.onerror = () => toast('Não foi possível gerar a imagem');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function viewConfig(c){
  const tabs = [
    {k:'dados', ic:'file-text', lb:'Dados cadastrais'},
    {k:'notif', ic:'bell', lb:'Notificações e cobrança'},
    {k:'equipe', ic:'users', lb:'Equipe do restaurante'},
    {k:'inativar', ic:'power', lb:'Inativar cliente'},
  ];
  const sec = CFGTAB === 'notif' ? cfgNotif() : CFGTAB === 'equipe' ? cfgEquipe() : CFGTAB === 'inativar' ? cfgInativar() : cfgDados(c);
  return `<div class="cfg">
    <nav class="cfg-nav">${tabs.map(t => `<button class="cfg-item ${CFGTAB===t.k?'active':''} ${t.k==='inativar'?'danger':''}" data-cfgtab="${t.k}"><i data-lucide="${t.ic}"></i>${t.lb}</button>`).join('')}</nav>
    <div class="card">${sec}</div>
  </div>`;
}
function cfgDados(c){
  return `<div class="card-head"><div><div class="card-title">Dados cadastrais</div><div class="card-sub">Edite as informações do cliente a qualquer momento</div></div></div>
    <div class="nc-photo" style="margin-bottom:18px">
      <label class="nc-ava" for="cfgLogo" title="Trocar logomarca">${c.logo ? `<img src="${c.logo}" alt="">` : initials(c.n)}<span class="nc-cam"><i data-lucide="camera"></i></span></label>
      <input id="cfgLogo" type="file" accept="image/*" hidden>
      <div><b>Logomarca do estabelecimento</b>
        <div class="nc-photo-actions"><label for="cfgLogo" class="btn btn-outline btn-sm"><i data-lucide="upload"></i>${c.logo ? 'Trocar imagem' : 'Enviar imagem'}</label>
        ${c.logo ? `<button class="btn btn-ghost btn-sm" data-cfg-rmlogo>Remover</button>` : ''}</div></div>
    </div>
    <div class="form-grid">
      <div class="field full"><label>Nome fantasia</label><input value="${c.n}"></div>
      <div class="field"><label>Tipo de estabelecimento</label><input value="${c.t}"></div>
      <div class="field"><label>WhatsApp de contato</label><input value="(62) 9 9856-0741"></div>
      <div class="field"><label>CNPJ ou CPF</label><input placeholder="000.000.000/0001-01"></div>
      <div class="field"><label>Razão social</label><input placeholder="Razão social"></div>
      <div class="field"><label>Nome do responsável</label><input placeholder="Nome do responsável"></div>
      <div class="field"><label>E-mail de contato</label><input placeholder="empresa@exemplo.com"></div>
      <div class="field"><label>CEP</label><input placeholder="00000-000"></div>
      <div class="field"><label>Endereço completo</label><input placeholder="Rua, número, bairro e cidade"></div>
    </div>
    <div class="form-foot"><button class="btn btn-ghost">Cancelar</button><button class="btn btn-primary">Salvar alterações</button></div>`;
}
function cfgNotif(){
  return `<div class="card-head"><div><div class="card-title">Notificações e cobrança</div><div class="card-sub">Vale só para este cliente</div></div></div>
    <div class="setting"><div><b>Habilitar cobranças</b><small>Permite criar cobranças para este cliente</small></div><div class="switch on"></div></div>
    <div class="setting"><div><b>Forma de cobrança padrão</b><small>Link de pagamento: o cliente recebe um link para pagar. Apenas lembrete: só você é avisada.</small></div>
      <select class="sel"><option>Link de pagamento</option><option>Apenas lembrete</option></select></div>
    <div class="setting"><div><b>Avisos automáticos ao cliente</b><small>Lembrete de vencimento e confirmação de pagamento do link</small></div><div class="switch on"></div></div>
    <div class="setting"><div><b>Lembretes para você</b><small>Aviso quando uma cobrança deste cliente vencer</small></div><div class="switch"></div></div>
    <div class="form-foot"><button class="btn btn-primary">Salvar</button></div>`;
}
function cfgEquipe(){
  const m = [{n:'Carlos Mendes',cg:'Gerente',sign:1},{n:'Ana Souza',cg:'Nutricionista responsável',sign:1},{n:'Pedro Lima',cg:'Cozinheiro-chefe',sign:0}];
  return `<div class="card-head"><div><div class="card-title">Equipe do restaurante</div><div class="card-sub">Pessoas do estabelecimento (sem acesso ao sistema)</div></div><button class="btn btn-outline btn-sm"><i data-lucide="plus"></i>Adicionar membro</button></div>
    ${m.map(x => `<div class="member"><div class="avatar" style="width:36px;height:36px;font-size:13px">${initials(x.n)}</div><div class="txt"><b>${x.n}</b><small>${x.cg}</small></div>${x.sign?'<span class="badge on">Assina relatórios</span>':''}<button class="kebab" aria-label="Editar"><i data-lucide="pencil"></i></button></div>`).join('')}`;
}
function cfgInativar(){
  return `<div class="danger-card"><div><b>Inativar cliente</b><small>O cadastro e todo o histórico são mantidos. Novas visitas ficam bloqueadas até você reativar.</small></div><button class="btn btn-danger">Inativar cliente</button></div>`;
}

function wireProfile(){
  const cv = content.querySelector('[data-convert]');
  const lv = content.querySelector('[data-lead-visit]');
  if (lv) lv.onclick = () => { const c = CLIENTES[CURRENT]; c.s = 1; renderProfile(); toast(`${c.n} agora é cliente ativo`); openNovaVisita(); };
  content.querySelectorAll('[data-visit]').forEach(r => r.onclick = () => { VSEL = +r.dataset.visit; VFROM = ''; PVIEW = 'visita'; renderProfile(); });
  wireVisita();
  if (cv) cv.onclick = () => { const c = CLIENTES[CURRENT]; c.s = 1; renderProfile(); toast(`${c.n} agora é cliente ativo`); };
  content.querySelectorAll('[data-pview]').forEach(el => el.addEventListener('click', e => { e.stopPropagation(); PVIEW = el.dataset.pview; renderProfile(); }));
  const back = content.querySelector('[data-back]'); if (back) back.onclick = () => go(LAST_PAGE || 'clientes');
  content.querySelectorAll('[data-cfgtab]').forEach(el => el.onclick = () => { CFGTAB = el.dataset.cfgtab; renderProfile(); });
  content.querySelectorAll('tr[data-cobr]').forEach(tr => tr.onclick = () => { COBR = +tr.dataset.cobr; PVIEW = 'cobranca'; renderProfile(); });
  content.querySelectorAll('.switch').forEach(s => s.onclick = () => s.classList.toggle('on'));
  const lg = content.querySelector('#cfgLogo');
  if (lg) lg.onchange = e => { const file = e.target.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => { CLIENTES[CURRENT].logo = r.result; renderProfile(); }; r.readAsDataURL(file); };
  const rm = content.querySelector('[data-cfg-rmlogo]'); if (rm) rm.onclick = () => { CLIENTES[CURRENT].logo = ''; renderProfile(); };
  const nv = content.querySelector('[data-nova-visita]'); if (nv) nv.onclick = () => openNovaVisita();
  wirePerf();
}

/* ===== Enviar desempenho ao cliente ===== */
function openSend(){
  const c = CLIENTES[CURRENT];
  const team = [{n:'Carlos Mendes',cg:'Gerente',on:1},{n:'Ana Souza',cg:'Nutricionista responsável',on:0}];
  let canal = 'whatsapp';
  const m = document.createElement('div');
  m.className = 'modal';
  const draw = () => {
    m.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="sendTitle">
      <div class="modal-head"><div><h3 id="sendTitle">Enviar desempenho</h3><p>O cliente recebe um link com os gráficos desta página</p></div><button class="kebab" data-close aria-label="Fechar"><i data-lucide="x"></i></button></div>
      <div class="modal-body">
        <div><div class="field-lbl">Para quem</div><div style="display:grid;gap:8px">
          ${team.map((t,i) => `<div class="pick ${t.on?'on':''}" data-pick="${i}"><div class="avatar" style="width:34px;height:34px;font-size:12px">${initials(t.n)}</div><div class="txt"><b>${t.n}</b><small>${t.cg}</small></div><span class="ck"><i data-lucide="check"></i></span></div>`).join('')}
        </div></div>
        <div><div class="field-lbl">Enviar por</div><div class="seg">
          <button class="${canal==='whatsapp'?'active':''}" data-canal="whatsapp"><i data-lucide="message-circle"></i>WhatsApp</button>
          <button class="${canal==='email'?'active':''}" data-canal="email"><i data-lucide="mail"></i>E-mail</button>
        </div></div>
        <div><div class="field-lbl">Mensagem</div><div class="preview">Olá! Segue o acompanhamento da ${c.n}: a nota média subiu para 8,6 e a conformidade dos checklists chegou a 95%. Veja os detalhes: <a>aptta.com/r/7KQ2</a></div></div>
      </div>
      <div class="modal-foot"><button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary" data-go><i data-lucide="send"></i>Enviar</button></div>
    </div>`;
    icons();
  };
  m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('[data-close]')) return m.remove();
    const pk = e.target.closest('[data-pick]'); if (pk){ team[+pk.dataset.pick].on ^= 1; return draw(); }
    const cn = e.target.closest('[data-canal]'); if (cn){ canal = cn.dataset.canal; return draw(); }
    if (e.target.closest('[data-go]')){
      const who = team.filter(t => t.on).map(t => t.n.split(' ')[0]);
      if (!who.length) return;
      m.remove();
      toast(`Desempenho enviado para ${who.join(' e ')} por ${canal === 'whatsapp' ? 'WhatsApp' : 'e-mail'}`);
    }
  });
  document.body.appendChild(m);
  draw();
}
function toast(msg){
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role','status');
  t.innerHTML = `<i data-lucide="circle-check"></i>${msg}`;
  document.body.appendChild(t); icons();
  setTimeout(() => t.remove(), 3200);
}


/* ===== Novo cliente (HU_F2.1 — cadastro progressivo) ===== */
const TIPOS_ESTAB = ['Restaurante','Padaria','Confeitaria','Pizzaria','Lanchonete','Cafeteria','Cozinha industrial','Hotel','Escola','Indústria de alimentos','Outro'];
function openNovoCliente(){
  const f = { lead:false, logo:'', n:'', t:'', w:'', doc:'', rs:'', resp:'', mail:'', cep:'', end:'', cob:true, forma:'Link de pagamento', avisos:true, lembr:false };
  let openSec = { extra:false, fin:false }, cnpjMsg = null, tried = false;
  const m = document.createElement('div');
  m.className = 'modal';
  const req = () => f.n.trim() && f.t && f.w.replace(/\D/g,'').length >= 10;
  const err = (k, msg) => tried && !k ? `<small class="f-err">${msg}</small>` : '';
  const draw = () => {
    const ok = req();
    m.innerHTML = `<div class="modal-box nc-box" role="dialog" aria-modal="true" aria-labelledby="ncTitle">
      <div class="modal-head"><div><h3 id="ncTitle">Novo cliente</h3><p>Só os campos com * são obrigatórios. O resto pode ser completado depois, no perfil.</p></div>
        <button class="kebab" data-close aria-label="Fechar"><i data-lucide="x"></i></button></div>
      <div class="modal-body">
        <div class="nc-photo">
          <label class="nc-ava" for="ncLogo" title="Adicionar logomarca">${f.logo ? `<img src="${f.logo}" alt="">` : (f.n.trim() ? initials(f.n) : '<i data-lucide="store"></i>')}
            <span class="nc-cam"><i data-lucide="camera"></i></span></label>
          <input id="ncLogo" type="file" accept="image/*" hidden>
          <div><b>Logomarca do estabelecimento</b>
            <div class="nc-photo-actions"><label for="ncLogo" class="btn btn-outline btn-sm"><i data-lucide="upload"></i>${f.logo ? 'Trocar imagem' : 'Enviar imagem'}</label>
            ${f.logo ? `<button class="btn btn-ghost btn-sm" data-rmlogo>Remover</button>` : ''}</div></div>
        </div>
        <div class="form-grid">
          <div class="field full"><label for="ncN">Nome fantasia *</label><input id="ncN" data-k="n" value="${f.n}" placeholder="Ex.: Padaria Central">${err(f.n.trim(),'Informe o nome fantasia')}</div>
          <div class="field"><label for="ncT">Tipo de estabelecimento *</label><select id="ncT" data-k="t"><option value="">Selecione</option>${TIPOS_ESTAB.map(t => `<option ${f.t===t?'selected':''}>${t}</option>`).join('')}</select>${err(f.t,'Escolha o tipo')}</div>
          <div class="field"><label for="ncW">WhatsApp de contato *</label><input id="ncW" data-k="w" value="${f.w}" inputmode="tel" placeholder="(00) 0 0000-0000">${err(f.w.replace(/\D/g,'').length >= 10,'Informe um WhatsApp válido')}</div>
        </div>

        <div class="nc-lead" data-sw="lead" role="switch" aria-checked="${f.lead}" tabindex="0">
          <div><b>Cadastrar como lead</b><small>Contato em negociação, que ainda não fechou contrato</small></div>
          <div class="switch ${f.lead?'on':''}" aria-hidden="true"></div>
        </div>

        <button class="nc-sec ${openSec.extra?'open':''}" data-sec="extra"><span><b>Dados complementares</b><small>CNPJ, razão social, endereço, responsável e e-mail</small></span><i data-lucide="chevron-down"></i></button>
        ${openSec.extra ? `<div class="form-grid nc-sec-body">
          <div class="field full"><label for="ncDoc">CNPJ ou CPF</label>
            <div class="nc-inline"><input id="ncDoc" data-k="doc" value="${f.doc}" inputmode="numeric" placeholder="00.000.000/0001-00"><button class="btn btn-outline btn-sm" data-cnpj><i data-lucide="search"></i>Buscar dados</button></div>
            ${cnpjMsg ? `<small class="${cnpjMsg.ok?'f-ok':'f-warn'}">${cnpjMsg.t}</small>` : ''}</div>
          <div class="field full"><label for="ncRs">Razão social</label><input id="ncRs" data-k="rs" value="${f.rs}" placeholder="Razão social"></div>
          <div class="field"><label for="ncCep">CEP</label><input id="ncCep" data-k="cep" value="${f.cep}" inputmode="numeric" placeholder="00000-000"></div>
          <div class="field"><label for="ncEnd">Endereço completo</label><input id="ncEnd" data-k="end" value="${f.end}" placeholder="Rua, número, bairro e cidade"></div>
          <div class="field"><label for="ncResp">Nome do responsável</label><input id="ncResp" data-k="resp" value="${f.resp}" placeholder="Quem atende você"></div>
          <div class="field"><label for="ncMail">E-mail de contato</label><input id="ncMail" data-k="mail" value="${f.mail}" type="email" placeholder="empresa@exemplo.com">
            <small class="f-hint" ${f.mail.trim() ? 'hidden' : ''}>Sem e-mail, o cliente não recebe avisos por e-mail.</small></div>
        </div>` : ''}

        <button class="nc-sec ${openSec.fin?'open':''}" data-sec="fin"><span><b>Cobrança e avisos</b><small>Pode configurar agora ou depois</small></span><i data-lucide="chevron-down"></i></button>
        ${openSec.fin ? `<div class="nc-sec-body">
          <div class="setting" style="border-top:0"><div><b>Habilitar cobranças</b><small>Permite criar cobranças para este cliente</small></div><div class="switch ${f.cob?'on':''}" data-sw="cob" role="switch" aria-checked="${f.cob}"></div></div>
          ${f.cob ? `<div class="setting"><div><b>Forma de cobrança padrão</b><small>Link de pagamento: o cliente recebe um link para pagar. Apenas lembrete: só você é avisada.</small></div>
            <select class="sel" data-k="forma"><option ${f.forma==='Link de pagamento'?'selected':''}>Link de pagamento</option><option ${f.forma==='Apenas lembrete'?'selected':''}>Apenas lembrete</option></select></div>
          <div class="setting"><div><b>Avisos automáticos ao cliente</b><small>Lembrete de vencimento e confirmação de pagamento</small></div><div class="switch ${f.avisos?'on':''}" data-sw="avisos" role="switch" aria-checked="${f.avisos}"></div></div>` : ''}
          <div class="setting"><div><b>Lembretes para você</b><small>Aviso quando uma cobrança deste cliente vencer</small></div><div class="switch ${f.lembr?'on':''}" data-sw="lembr" role="switch" aria-checked="${f.lembr}"></div></div>
        </div>` : ''}
      </div>
      <div class="modal-foot"><button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary" data-create><i data-lucide="check"></i>${f.lead ? 'Cadastrar lead' : 'Cadastrar cliente'}</button></div>
    </div>`;
    icons();
    m.querySelectorAll('[data-k]').forEach(el => {
      el.addEventListener('input', () => {
        let v = el.value;
        if (el.dataset.k === 'w'){ const d = v.replace(/\D/g,'').slice(0,11); v = d.length > 10 ? `(${d.slice(0,2)}) ${d.slice(2,3)} ${d.slice(3,7)}-${d.slice(7)}` : d.length > 6 ? `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}` : d.length > 2 ? `(${d.slice(0,2)}) ${d.slice(2)}` : d; el.value = v; }
        if (el.dataset.k === 'cep'){ const d = v.replace(/\D/g,'').slice(0,8); v = d.length > 5 ? d.slice(0,5) + '-' + d.slice(5) : d; el.value = v; }
        f[el.dataset.k] = v;
        if (el.dataset.k === 'n' && !f.logo){
          m.querySelector('.nc-ava').innerHTML = (f.n.trim() ? initials(f.n) : '<i data-lucide="store"></i>') + '<span class="nc-cam"><i data-lucide="camera"></i></span>'; icons();
        }
        if (el.dataset.k === 'mail'){ const h = el.parentNode.querySelector('.f-hint'); if (h) h.hidden = !!v.trim(); }
        const er = el.parentNode.querySelector('.f-err'); if (er) er.remove();
      });
      el.addEventListener('change', () => { f[el.dataset.k] = el.value; const er = el.parentNode.querySelector('.f-err'); if (er) er.remove(); });
    });
    m.querySelector('#ncLogo').onchange = e => {
      const file = e.target.files[0]; if (!file) return;
      const r = new FileReader(); r.onload = () => { f.logo = r.result; draw(); }; r.readAsDataURL(file);
    };
  };
  m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('[data-close]')) return m.remove();
    const sec = e.target.closest('[data-sec]'); if (sec){ openSec[sec.dataset.sec] = !openSec[sec.dataset.sec]; return draw(); }
    const sw = e.target.closest('[data-sw]'); if (sw){ f[sw.dataset.sw] = !f[sw.dataset.sw]; return draw(); }
    if (e.target.closest('[data-rmlogo]')){ f.logo = ''; return draw(); }
    if (e.target.closest('[data-cnpj]')){
      const d = f.doc.replace(/\D/g,'');
      if (d.length === 14){ f.rs = f.rs || (f.n.trim() ? f.n.trim() + ' Comércio de Alimentos LTDA' : 'Comércio de Alimentos LTDA'); f.end = f.end || 'Av. T-63, 1200, Setor Bueno, Goiânia - GO'; f.cep = f.cep || '74230-100';
        cnpjMsg = { ok:true, t:'Dados encontrados. Confira a razão social e o endereço antes de salvar.' }; }
      else cnpjMsg = { ok:false, t:'Não foi possível consultar este documento. Preencha os dados manualmente.' };
      return draw();
    }
    if (e.target.closest('[data-create]')){
      tried = true;
      if (!req()) return draw();
      CLIENTES.unshift({ n:f.n.trim(), t:f.t, s:f.lead ? 2 : 1, d:'', r:'', logo:f.logo });
      m.remove();
      if (typeof PAGE !== 'undefined') PAGE = 1;
      if (typeof FILTER !== 'undefined') FILTER = f.lead ? 'leads' : 'ativos';
      go('clientes');
      toast(f.lead ? `${f.n.trim()} cadastrado como lead` : `${f.n.trim()} cadastrado como cliente ativo`);
    }
  });
  m.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && e.target.classList.contains('nc-lead')){ e.preventDefault(); f.lead = !f.lead; draw(); m.querySelector('.nc-lead').focus(); } });
  document.body.appendChild(m);
  draw();
  setTimeout(() => { const n = m.querySelector('#ncN'); n && n.focus(); }, 30);
}
document.addEventListener('click', e => { if (e.target.closest('[data-novo-cliente]')) openNovoCliente(); });

/* ===== Agendar visita ===== */
function openAgendar(){
  const ativos = CLIENTES.map((c, i) => ({ c, i })).filter(x => x.c.s);
  const hoje = new Date(), iso = d => d.toISOString().slice(0, 10);
  const f = { i: '', d: iso(new Date(hoje.getTime() + 86400000)), h: '09:00', k: 'v', obs: '' };
  let tried = false;
  const m = document.createElement('div');
  m.className = 'modal';
  const draw = () => {
    m.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="agTitle">
      <div class="modal-head"><div><h3 id="agTitle">Agendar visita</h3><p>A visita aparece no calendário e é sincronizada com o Google Agenda</p></div>
        <button class="kebab" data-close aria-label="Fechar"><i data-lucide="x"></i></button></div>
      <div class="modal-body">
        <div class="form-grid">
          <div class="field full"><label for="agC">Cliente *</label><select id="agC" data-k="i"><option value="">Selecione o cliente</option>${ativos.map(x => `<option value="${x.i}" ${String(f.i)===String(x.i)?'selected':''}>${x.c.n}</option>`).join('')}</select>${tried && f.i === '' ? '<small class="f-err">Escolha o cliente</small>' : ''}</div>
          <div class="field"><label for="agD">Data *</label><input id="agD" type="date" data-k="d" value="${f.d}" min="${iso(hoje)}"></div>
          <div class="field"><label for="agH">Horário *</label><input id="agH" type="time" data-k="h" value="${f.h}" step="900"></div>
        </div>
        <div><div class="field-lbl">Tipo de visita</div><div class="seg">
          <button class="${f.k==='v'?'active':''}" data-k2="v"><i data-lucide="notebook-pen"></i>Visita técnica</button>
          <button class="${f.k==='c'?'active':''}" data-k2="c"><i data-lucide="list-checks"></i>Checklist</button>
        </div></div>
        <div class="field"><label for="agO">Observação</label><input id="agO" data-k="obs" value="${f.obs}" placeholder="Ex.: retorno dos planos da cozinha"></div>
      </div>
      <div class="modal-foot"><button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary" data-ag-save><i data-lucide="check"></i>Agendar</button></div>
    </div>`;
    icons();
    m.querySelectorAll('[data-k]').forEach(el => el.addEventListener('input', () => { f[el.dataset.k] = el.value; const er = el.parentNode.querySelector('.f-err'); if (er) er.remove(); }));
  };
  m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('[data-close]')) return m.remove();
    const k = e.target.closest('[data-k2]'); if (k){ f.k = k.dataset.k2; return draw(); }
    if (e.target.closest('[data-ag-save]')){
      tried = true;
      if (f.i === '' || !f.d || !f.h) return draw();
      const hh = f.h.split(':'), hora = +hh[0] + 'h' + (hh[1] !== '00' ? hh[1] : '');
      if (typeof AGENDA !== 'undefined') AGENDA.push({ d: f.d, h: hora, i: +f.i, k: f.k });
      AGENDA.sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
      m.remove();
      const [y, mo] = f.d.split('-').map(Number);
      CAL_Y = y; CAL_M = mo - 1; CAL_SEL = f.d;
      go('calendario');
      toast(`Visita agendada: ${CLIENTES[+f.i].n}, ${f.d.split('-').reverse().slice(0, 2).join('/')} às ${hora}`);
    }
  });
  document.body.appendChild(m);
  draw();
}
document.addEventListener('click', e => { if (e.target.closest('[data-agendar]')) openAgendar(); });
/* card de planos do perfil: abre Planos de ação filtrado pelo cliente */
document.addEventListener('click', e => {
  if (!e.target.closest('[data-plans-client]')) return;
  PLANS_CLIENT = CLIENTES[CURRENT].n;
  go('planos');
});

/* ===== Nova visita: tipo → modelo (checklist) ou início (visita técnica) ===== */
const TEMPLATES = MODELOS;
const TEMPLATE_TAG_LABEL = { padrao:'Aptta', meus:'Meus' };
/* visitas técnicas anteriores (simulação; no app real vem do backend) */
const PREVIOUS_VISITS = {
  'Padaria Central': {
    date: '01/09/2026',
    topics: [
      { name:'Sorveteria (produção)', grade:6,
        items:[
          { text:'Manter a porta do refrigerador sempre limpa.', photos:['static/imagem1.jpg'] },
          { text:'Atentar para a data de validade dos produtos das prateleiras (03/09).', photos:[] }
        ],
        plan:{ whatToFix:'Limpeza diária da porta do refrigerador e conferência das validades.', howToFix:'Incluir os dois itens no checklist de abertura da equipe.', responsible:'estabelecimento', startDate:'01/09/2026', endDate:'08/09/2026' } },
      { name:'Confeitaria', grade:7,
        items:[ { text:'Aparas de bolo vencidas no freezer. Realizar o descarte.', photos:['static/imagem2.jpg'] } ],
        plan:null },
      { name:'Cozinha', grade:5,
        items:[
          { text:'Ralo da pia com acúmulo de sujeira.', photos:['static/imagem3.jpg', 'static/imagem4.jpg'] },
          { text:'', photos:['static/imagem5.jpg'] }
        ],
        plan:{ whatToFix:'Higienização do ralo e da pia ao fim de cada turno.', howToFix:'Definir escala de limpeza e treinar a equipe da cozinha.', responsible:'estabelecimento', startDate:'01/09/2026', endDate:'15/09/2026' } },
      { name:'Panificação e câmara fria', grade:4,
        items:[ { text:'Caixas de papelão (manteigas) diretamente no piso da câmara.', photos:['static/imagem6.jpg'] } ],
        plan:{ whatToFix:'Retirar caixas do piso e armazenar em estrados.', howToFix:'Comprar estrados plásticos e reorganizar a câmara.', responsible:'externo', startDate:'01/09/2026', endDate:'30/09/2026' } },
      { name:'Estoque', grade:8,
        items:[ { text:'Bolacha Maizena vencendo em 19/10/26, aproximadamente 20 unidades.', photos:[] } ],
        plan:null }
    ]
  }
};

function openNovaVisita(fromHome){
  fromHome = fromHome === true;
  let cIdx = fromHome ? null : CURRENT;
  let client = cIdx === null ? null : CLIENTES[cIdx].n;
  let last = client ? (PREVIOUS_VISITS[client] || null) : null;
  let step = fromHome ? 'client' : 'type', type = null, tpl = null, start = null, wip = false, q = '';
  const m = document.createElement('div');
  m.className = 'modal';
  const opt = (attr, val, on, ic, title, sub, desc, dashed) => `
    <button class="nv-opt ${on?'on':''}" ${attr}="${val}">
      <span class="ic ${dashed?'dashed':''}"><i data-lucide="${ic}"></i></span>
      <span class="txt"><b>${title}</b>${sub ? `<span class="sub">${sub}</span>` : ''}<small>${desc}</small></span>
      <span class="radio"></span>
    </button>`;
  const head = (title, sub, back) => `
    <div class="modal-head"><div>
      ${back ? `<button class="nv-back" data-nv-back><i data-lucide="arrow-left"></i>Voltar</button><div style="height:10px"></div>` : ''}
      <h3 id="nvTitle">${title}</h3><p>${sub}</p></div>
      <button class="kebab" data-close aria-label="Fechar"><i data-lucide="x"></i></button></div>`;
  const draw = () => {
    let body, ok;
    if (step === 'client'){
      ok = cIdx !== null;
      const list = CLIENTES.map((c, i) => ({ c, i })).filter(x => x.c.s);
      body = head('Nova visita', 'Para qual cliente é esta visita?') + `<div class="modal-body">
        <div class="nv-search"><i data-lucide="search"></i><input id="nvQ" type="text" placeholder="Buscar cliente" value="${q}" autocomplete="off"></div>
        <div class="nv-clients">${list.map(x => `<button class="nv-client ${cIdx===x.i?'on':''}" data-client="${x.i}" data-name="${x.c.n.toLowerCase()} ${x.c.t.toLowerCase()}">
            <span class="cc-ava">${clientFace(x.c)}</span><span class="txt"><b>${x.c.n}</b><small>${x.c.t}</small></span><span class="radio"></span></button>`).join('')}
          <p class="nv-none" hidden>Nenhum cliente encontrado.</p></div>
      </div>`;
    } else if (step === 'type'){
      ok = !!type;
      body = head(fromHome ? 'Tipo de visita' : 'Nova visita', 'Escolha como você quer fazer a avaliação de ' + client, fromHome) + `<div class="modal-body"><div class="nv-list">
        ${opt('data-type','checklist', type==='checklist', 'list-checks', 'Checklist', 'Avaliação guiada', 'Responda aos itens definidos para garantir que todos os pontos sejam verificados.')}
        ${opt('data-type','visita', type==='visita', 'notebook-pen', 'Visita técnica', 'Você define o que registrar', 'Registre observações, fotos e informações relevantes conforme a visita.')}
      </div></div>`;
    } else if (step === 'template'){
      ok = !!tpl;
      body = head('Escolha o modelo', 'Selecione o modelo de checklist que será aplicado nesta visita', true) + `<div class="modal-body"><div class="nv-list">
        ${TEMPLATES.map(t => `<button class="nv-opt no-ic ${tpl===t.id?'on':''}" data-tpl="${t.id}">
          <span class="txt"><b>${t.name}</b><small>${t.desc}</small><span class="tag ${t.tag==='padrao'?'green':'gray'}">${TEMPLATE_TAG_LABEL[t.tag]}</span></span>
          <span class="radio"></span></button>`).join('')}
        <button class="nv-opt new" data-new-tpl>
          <span class="ic dashed"><i data-lucide="plus"></i></span>
          <span class="txt"><b>Criar novo modelo</b><small>Monte um modelo com os seus tópicos, itens e respostas.</small></span></button>
        ${wip ? `<div class="nv-note"><i data-lucide="info"></i>A criação de modelos personalizados ainda está sendo implementada. Em breve isso estará disponível no seu perfil.</div>` : ''}
      </div></div>`;
    } else {
      ok = !!start;
      body = head('Como quer começar?', client + ' já tem uma visita técnica registrada', true) + `<div class="modal-body"><div class="nv-list">
        ${opt('data-start','anterior', start==='anterior', 'history', 'Partir da última visita', 'Visita de ' + last.date, 'Os mesmos tópicos, sem apontamentos. Dentro de cada um você vê o que foi registrado da última vez.')}
        ${opt('data-start','zero', start==='zero', 'plus', 'Começar do zero', '', 'Nenhum tópico pronto. Você cria cada um conforme avança pela visita.', true)}
      </div></div>`;
    }
    m.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="nvTitle">${body}
      <div class="modal-foot"><button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary" data-nv-go ${ok?'':'disabled'}>Continuar</button></div></div>`;
    icons();
    const qi = m.querySelector('#nvQ');
    if (qi){
      const filter = () => { q = qi.value; const t = q.trim().toLowerCase(); let n = 0;
        m.querySelectorAll('[data-client]').forEach(b => { const show = !t || b.dataset.name.includes(t); b.hidden = !show; if (show) n++; });
        m.querySelector('.nv-none').hidden = n > 0; };
      qi.oninput = filter; filter();
      if (!q) setTimeout(() => qi.focus(), 30);
    }
  };
  const leave = (url) => {
    const back = fromHome ? (LAST_PAGE || 'inicio') : 'cliente/' + cIdx;
    window.location.href = url + (url.includes('?') ? '&' : '?') + 'voltar=' + encodeURIComponent(back);
  };
  const startVisit = mode => {
    const payload = { mode, client };
    if (mode === 'anterior' && last) payload.previous = last;
    try{ localStorage.setItem('visitaTecnicaInicio', JSON.stringify(payload)); }catch(e){}
    leave('visita-tecnica.html');
  };
  m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('[data-close]')) return m.remove();
    if (e.target.closest('[data-nv-back]')){
      if (step === 'type'){ step = 'client'; type = null; return draw(); }
      step = 'type'; tpl = null; start = null; wip = false; return draw(); }
    const cl = e.target.closest('[data-client]'); if (cl){ cIdx = +cl.dataset.client; client = CLIENTES[cIdx].n; last = PREVIOUS_VISITS[client] || null; return draw(); }
    const t = e.target.closest('[data-type]'); if (t){ type = t.dataset.type; return draw(); }
    const tp = e.target.closest('[data-tpl]'); if (tp){ tpl = tpl === tp.dataset.tpl ? null : tp.dataset.tpl; return draw(); }
    if (e.target.closest('[data-new-tpl]')){ m.remove(); return openEditor(null); }
    const st = e.target.closest('[data-start]'); if (st){ start = st.dataset.start; return draw(); }
    const go = e.target.closest('[data-nv-go]');
    if (go && !go.disabled){
      if (step === 'client'){ step = 'type'; return draw(); }
      if (step === 'type'){
        if (type === 'checklist'){ step = 'template'; return draw(); }
        if (last){ step = 'start'; return draw(); }
        return startVisit('zero');
      }
      if (step === 'template'){
        const t = TEMPLATES.find(x => x.id === tpl);
        try{ localStorage.setItem('checklistTemplateAtivo', JSON.stringify({ id:t.id, name:t.name, tag:t.tag, client, options:t.options, sections:t.sections })); }catch(err){}
        return leave('checklist.html');
      }
      return startVisit(start);
    }
  });
  document.body.appendChild(m);
  draw();
}



/* ===== Histórico de visitas (todas as clientes): abre a visita no perfil do cliente ===== */
const toISO = d => d.split('/').reverse().join('');
function histAll(){
  const out = [];
  CLIENTES.forEach((c, ci) => { if (ci === 0 || CLIENT_VISITS[c.n] || AptReport.saved().some(r => r.client === c.n))
    visitsFor(c).forEach((v, vi) => out.push({ c, ci, v, vi })); });
  return out.sort((a, b) => toISO(b.v.d).localeCompare(toISO(a.v.d)));
}
let HQ = '', HF = 'todos';
const HTYPE = { visita:'Visitas técnicas', checklist:'Checklists' };
function renderHistorico(){
  const all = histAll(), n = k => all.filter(r => r.v.kind === k).length;
  return `<div class="toolbar">
      <label class="search"><input id="histSearch" type="text" placeholder="Buscar cliente pelo nome" value="${escM(HQ)}" /><i data-lucide="search"></i></label>
      <div class="pills pills-box" id="histFilter">
        <button data-f="todos" class="${HF==='todos'?'active':''}">Todas<span class="n">${all.length}</span></button>
        <button data-f="visita" class="${HF==='visita'?'active':''}">Visitas técnicas<span class="n">${n('visita')}</span></button>
        <button data-f="checklist" class="${HF==='checklist'?'active':''}">Checklists<span class="n">${n('checklist')}</span></button>
      </div>
      <span class="spacer"></span>
      <button class="btn btn-primary page-primary" data-nova-visita-home><i data-lucide="plus"></i>Nova visita</button>
    </div>
    <div id="histList"></div>`;
}
function histRows(){
  const q = HQ.trim().toLowerCase();
  return histAll().filter(r => (HF === 'todos' || r.v.kind === HF) && (!q || r.c.n.toLowerCase().includes(q)));
}
function drawHist(){
  const rows = histRows(), box = document.getElementById('histList'); if (!box) return;
  const res = v => `<span class="hres"><b>${v.nota}</b><small>${v.sl}</small></span>`;
  box.innerHTML = !rows.length ? `<div class="card"><div class="placeholder"><div class="ic"><i data-lucide="search-x"></i></div><h3>Nenhuma visita encontrada</h3><p>Confira o nome do cliente ou troque o tipo de visita.</p></div></div>` : `
    <div class="table-card vh-table hist-table"><table class="vh">
      <thead><tr><th>Cliente</th><th>Visita</th><th>Data</th><th style="text-align:right">Resultado</th><th></th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr class="is-click" data-hist="${i}" tabindex="0">
        <td><div class="cell-main"><div class="vc-ava">${clientFace(r.c)}</div><b>${escM(r.c.n)}</b></div></td>
        <td>${escM(r.v.t)}</td><td>${r.v.d}</td>
        <td class="hres-cell">${res(r.v)}</td>
        <td class="cell-go"><i data-lucide="chevron-right"></i></td></tr>`).join('')}</tbody></table></div>
    <div class="card vh-list">
      ${rows.map((r, i) => `<button class="vh-row" data-hist="${i}">
        <span class="vc-ava">${clientFace(r.c)}</span>
        <span class="vh-txt"><b>${escM(r.c.n)}</b><small>${escM(r.v.kind === 'visita' ? 'Visita técnica' : 'Checklist')} – ${r.v.d}</small></span>
        ${res(r.v)}
        <i data-lucide="chevron-right" class="vh-go"></i></button>`).join('')}
    </div>`;
  box.querySelectorAll('[data-hist]').forEach(el => {
    el.onclick = () => { const r = rows[+el.dataset.hist]; LAST_PAGE = 'visitas-hist'; CURRENT = r.ci; VSEL = r.vi; VFROM = 'hist'; PVIEW = 'visita'; renderProfile(); };
    el.onkeydown = e => { if (e.key === 'Enter') el.click(); };
  });
  icons();
}
function wireHistorico(){
  drawHist();
  document.getElementById('histSearch').addEventListener('input', e => { HQ = e.target.value; drawHist(); });
  document.querySelectorAll('#histFilter button').forEach(b => b.onclick = () => {
    HF = b.dataset.f; document.querySelectorAll('#histFilter button').forEach(x => x.classList.toggle('active', x === b)); drawHist();
  });
}
PAGES['visitas-hist'].render = renderHistorico;
PAGES['visitas-hist'].after = wireHistorico;

/* inicia: volta para onde a pessoa estava antes de abrir a visita (index.html#rota) */
(function(){
  const h = decodeURIComponent(location.hash.slice(1));
  if (h) history.replaceState(null, '', location.pathname + location.search);
  const [kind, a, b, c] = h.split('/');
  if (kind === 'visita' && CLIENTES[+a]){
    go(c === 'hist' ? 'visitas-hist' : 'clientes');
    CURRENT = +a; VSEL = Math.max(0, visitsFor(CLIENTES[CURRENT]).findIndex(v => v.id === b));
    VFROM = c === 'hist' ? 'hist' : ''; PVIEW = 'visita'; renderProfile();
  } else if (kind === 'cliente' && CLIENTES[+a]){ go('clientes'); CURRENT = +a; PVIEW = 'geral'; renderProfile(); }
  else if (PAGES[kind]) go(kind);
  else go('inicio');
})();
