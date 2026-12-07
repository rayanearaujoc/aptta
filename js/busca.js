/* =========================================================
   Aptta — Busca do topo
   Procura em clientes, visitas da agenda, planos de ação e modelos.
   Abre ao focar (com recentes e atalhos), filtra enquanto digita,
   navega com as setas, Enter abre e Esc fecha. "/" foca a busca.
   ========================================================= */
(function(){
  const input = document.getElementById('gsInput');
  const panel = document.getElementById('gsPanel');
  if (!input || !panel) return;
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const escH = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const mark = (txt, q) => {
    if (!q) return escH(txt);
    const i = norm(txt).indexOf(norm(q));
    return i < 0 ? escH(txt) : escH(txt.slice(0, i)) + '<mark>' + escH(txt.slice(i, i + q.length)) + '</mark>' + escH(txt.slice(i + q.length));
  };
  let RECENTES = [0, 2];           // índices de clientes abertos pela busca
  let items = [], sel = -1;

  function results(q){
    const n = norm(q), groups = [];
    const cli = CLIENTES.map((c, i) => ({ c, i })).filter(x => norm(x.c.n).includes(n) || norm(x.c.t).includes(n)).slice(0, 4);
    if (cli.length) groups.push({ t:'Clientes', items: cli.map(x => ({
      html:`<span class="gs-ava next-ava">${clientFace(x.c)}</span><span class="gs-txt"><b>${mark(x.c.n, q)}</b><small>${mark(x.c.t, q)}</small></span><span class="badge ${stOf(x.c).k}">${stOf(x.c).l}</span>`,
      go: () => abrirCliente(x.i) })) });
    const vis = AGENDA.filter(e => norm(CLIENTES[e.i].n).includes(n) || norm(evTipo(e)).includes(n)).slice(0, 4);
    if (vis.length) groups.push({ t:'Visitas', items: vis.map(e => ({
      html:`<span class="gs-ic"><i data-lucide="${e.k === 'c' ? 'list-checks' : 'notebook-pen'}"></i></span><span class="gs-txt"><b>${mark(CLIENTES[e.i].n, q)}</b><small>${mark(evTipo(e), q)} – ${e.d.slice(8)}/${e.d.slice(5,7)} às ${e.h}</small></span><span class="gs-meta">${e.d < TODAY ? 'Realizada' : 'Agendada'}</span>`,
      go: () => { CAL_SEL = e.d; CAL_Y = +e.d.slice(0,4); CAL_M = +e.d.slice(5,7) - 1; go('calendario'); } })) });
    const pl = PRAZOS.filter(p => norm(p.t).includes(n) || norm(CLIENTES[p.i].n).includes(n)).slice(0, 4);
    if (pl.length) groups.push({ t:'Planos de ação', items: pl.map(p => ({
      html:`<span class="gs-ic"><i data-lucide="list-todo"></i></span><span class="gs-txt"><b>${mark(p.t, q)}</b><small>${mark(CLIENTES[p.i].n, q)}</small></span><span class="badge ${p.st}">${p.q}</span>`,
      go: () => { PLANS_CLIENT = CLIENTES[p.i].n; go('planos'); } })) });
    const mods = (typeof MODELOS !== 'undefined' ? MODELOS : []).filter(m => norm(m.name).includes(n)).slice(0, 3);
    if (mods.length) groups.push({ t:'Modelos de checklist', items: mods.map(m => ({
      html:`<span class="gs-ic"><i data-lucide="clipboard-list"></i></span><span class="gs-txt"><b>${mark(m.name, q)}</b><small>${escH(m.tipo || 'Modelo')}</small></span>`,
      go: () => { go('visitas-modelos'); openEditor(m.id); } })) });
    return groups;
  }
  function inicial(){
    return [
      { t:'Recentes', items: RECENTES.map(i => ({
        html:`<span class="gs-ava next-ava">${clientFace(CLIENTES[i])}</span><span class="gs-txt"><b>${escH(CLIENTES[i].n)}</b><small>${escH(CLIENTES[i].t)}</small></span><i data-lucide="history" class="gs-hint"></i>`,
        go: () => abrirCliente(i) })) },
      { t:'Atalhos', items: [
        { html:`<span class="gs-ic"><i data-lucide="play"></i></span><span class="gs-txt"><b>Nova visita</b></span>`, go: () => openNovaVisita(true) },
        { html:`<span class="gs-ic"><i data-lucide="calendar-plus"></i></span><span class="gs-txt"><b>Agendar visita</b></span>`, go: () => openAgendar() },
        { html:`<span class="gs-ic"><i data-lucide="user-plus"></i></span><span class="gs-txt"><b>Novo cliente</b></span>`, go: () => openNovoCliente() },
      ] },
    ];
  }
  function abrirCliente(i){
    RECENTES = [i, ...RECENTES.filter(x => x !== i)].slice(0, 3);
    CURRENT = i; PVIEW = 'visitas'; CFGTAB = 'dados'; renderProfile();
  }
  function draw(){
    const q = input.value.trim();
    const groups = q ? results(q) : inicial();
    items = groups.flatMap(g => g.items);
    sel = q && items.length ? 0 : -1;
    let k = 0;
    panel.innerHTML = groups.length ? groups.map(g => `<div class="gs-group">${g.t}</div>` + g.items.map(it => `<button class="gs-item" role="option" data-k="${k++}">${it.html}</button>`).join('')).join('')
      : `<div class="gs-empty"><b>Nenhum resultado para "${escH(q)}"</b><small>Confira a grafia ou busque pelo tipo de estabelecimento.</small>
           <button class="gs-item gs-new" data-new><span class="gs-ic"><i data-lucide="user-plus"></i></span><span class="gs-txt"><b>Cadastrar "${escH(q)}" como cliente</b></span></button></div>`;
    panel.insertAdjacentHTML('beforeend', `<div class="gs-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> fechar</span></div>`);
    paint(); icons();
  }
  function paint(){
    panel.querySelectorAll('.gs-item[data-k]').forEach(b => b.classList.toggle('on', +b.dataset.k === sel));
    const on = panel.querySelector('.gs-item.on'); if (on) on.scrollIntoView({ block:'nearest' });
  }
  function open(){ if (!panel.classList.contains('open')){ panel.classList.add('open'); input.setAttribute('aria-expanded','true'); } draw(); }
  function close(){ panel.classList.remove('open'); input.setAttribute('aria-expanded','false'); }
  function pick(k){ const it = items[k]; if (!it) return; close(); input.value = ''; input.blur(); it.go(); }

  input.addEventListener('focus', open);
  input.addEventListener('input', () => { if (!panel.classList.contains('open')) open(); else draw(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown'){ e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); paint(); }
    else if (e.key === 'ArrowUp'){ e.preventDefault(); sel = Math.max(0, sel - 1); paint(); }
    else if (e.key === 'Enter'){ e.preventDefault(); if (sel >= 0) pick(sel); else if (panel.querySelector('[data-new]')){ const q = input.value.trim(); close(); input.value = ''; openNovoCliente(); setTimeout(() => { const n = document.getElementById('ncN'); if (n){ n.value = q; n.dispatchEvent(new Event('input', { bubbles:true })); } }, 60); } }
    else if (e.key === 'Escape'){ close(); input.blur(); }
  });
  panel.addEventListener('mousedown', e => e.preventDefault());
  panel.addEventListener('click', e => {
    const b = e.target.closest('.gs-item'); if (!b) return;
    if ('new' in b.dataset){ const q = input.value.trim(); close(); input.value = ''; openNovoCliente(); setTimeout(() => { const n = document.getElementById('ncN'); if (n){ n.value = q; n.dispatchEvent(new Event('input', { bubbles:true })); } }, 60); return; }
    pick(+b.dataset.k);
  });
  panel.addEventListener('mousemove', e => { const b = e.target.closest('.gs-item[data-k]'); if (b && +b.dataset.k !== sel){ sel = +b.dataset.k; paint(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.top-search')) close(); });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ e.preventDefault(); input.focus(); }
  });
})();
