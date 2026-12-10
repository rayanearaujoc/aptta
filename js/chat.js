/* =========================================================
   Aptta — Assistente (chat com IA, protótipo)
   HU_F8.2 preencher checklist – HU_F8.3 preencher relatório de visita –
   HU_F8.4 revisar e confirmar. Toda conversa fica presa a um cliente,
   uma inspeção e um documento; nada é salvo sem a confirmação da consultora,
   e o chat nunca emite o relatório.
   O mesmo componente aparece no painel flutuante e na página "Assistente".
   ========================================================= */
(function(){
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ic = n => `<i data-lucide="${n}"></i>`;
  const now = () => { const d = new Date(); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };

  /* avatar do assistente: um rostinho verde, simples */
  const FACE = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="10" fill="#0F6E56"/><circle cx="11.5" cy="13.5" r="2.1" fill="#fff"/><circle cx="20.5" cy="13.5" r="2.1" fill="#fff"/><path d="M10.5 19.2c1.4 2 3.3 3 5.5 3s4.1-1 5.5-3" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>`;

  /* contexto de cada tipo de documento (dados do protótipo) */
  const CTX = {
    checklist: { cliente:'Padaria Central', inspecao:'Visita de hoje, 18/11 às 14h', doc:'Checklist padrão de limpeza', tipo:'checklist', link:'checklist.html' },
    visita:    { cliente:'Padaria Central', inspecao:'Visita de hoje, 18/11 às 14h', doc:'Relatório de visita técnica', tipo:'visita', link:'visita-tecnica.html' }
  };
  const EXEMPLO = {
    checklist: 'A farinha do estoque estava com mofo e fora da validade. Achei uma barata perto do rodapé da cozinha. Uniformes e descarte de resíduos estavam ok.',
    visita: 'Na cozinha, a bancada estava com gordura acumulada embaixo. No estoque seco, farinha com mofo num pote sem tampa. Atendimento limpo, vitrine a 4 graus.'
  };
  /* conversas anteriores (lista da página) */
  const HIST = [
    { g:'Hoje', t:'Padaria Central', s:'Checklist padrão de limpeza', on:true },
    { g:'Ontem', t:'Nostra Pizzaria', s:'Relatório de visita técnica' },
    { g:'Ontem', t:'Resumo do dia', s:'Agenda e pendências' },
    { g:'Esta semana', t:'Escola Aprender', s:'Checklist de boas práticas' },
    { g:'Esta semana', t:'Buffet Festa & Sabor', s:'Relatório de visita técnica' }
  ];

  function mount(root, mode){
    let flow = null, step = 'start', timers = [];
    root.classList.add('ac', 'ac-' + mode);
    root.innerHTML = `
      ${mode === 'page' ? `<aside class="ac-list" aria-label="Conversas">
        <div class="ac-list-head"><b>Conversas</b><button class="btn btn-primary btn-sm" data-ac="new">${ic('plus')}Nova</button></div>
        ${['Hoje','Ontem','Esta semana'].map(g => `<p class="ac-group">${g}</p>${HIST.filter(h => h.g === g).map(h => `<button class="ac-conv ${h.on ? 'on' : ''}"><b>${esc(h.t)}</b><small>${esc(h.s)}</small></button>`).join('')}`).join('')}
      </aside>` : ''}
      <section class="ac-main">
        <header class="ac-head">
          <span class="ac-ava" aria-hidden="true"><img src="images/logo.svg" alt=""></span>
          <div class="ac-title"><b>Assistente Aptta</b><small class="ac-ctxline">Preenche checklists e relatórios pela conversa</small></div>
          ${mode === 'panel' ? `<button class="ac-icon" data-ac="expand" aria-label="Abrir em tela cheia" title="Abrir em tela cheia">${ic('maximize-2')}</button>
          <button class="ac-icon" data-ac="close" aria-label="Fechar" title="Fechar">${ic('x')}</button>` : `<button class="ac-icon" data-ac="new" aria-label="Nova conversa" title="Nova conversa">${ic('square-pen')}</button>`}
        </header>
        <div class="ac-ctx" hidden></div>
        <div class="ac-body" aria-live="polite"></div>
        <footer class="ac-foot">
          <div class="ac-input">
            <textarea rows="1" placeholder="Conte o que você viu ou peça algo" aria-label="Mensagem"></textarea>
            <button class="ac-mic" data-ac="mic" aria-label="Falar" title="Falar">${ic('mic')}</button>
            <button class="ac-send" data-ac="send" aria-label="Enviar" title="Enviar">${ic('arrow-up')}</button>
          </div>
          <p class="ac-note">Nada é salvo sem a sua confirmação. O relatório só é emitido na revisão da visita.</p>
        </footer>
      </section>`;
    const body = root.querySelector('.ac-body'), ta = root.querySelector('textarea'), ctxBar = root.querySelector('.ac-ctx');
    const draw = () => { if (window.lucide) lucide.createIcons(); body.scrollTop = body.scrollHeight; };
    const add = html => { body.insertAdjacentHTML('beforeend', html); draw(); };
    const me = t => add(`<div class="ac-msg me"><p>${esc(t)}</p><time>${now()}</time></div>`);
    const bot = html => add(`<div class="ac-msg bot"><div class="ac-bot-body">${html}</div></div>`);
    const typing = (fn, ms = 800) => {
      add(`<div class="ac-msg bot ac-typing"><span class="ac-dots"><i></i><i></i><i></i></span></div>`);
      timers.push(setTimeout(() => { body.querySelector('.ac-typing')?.remove(); fn(); }, ms));
    };
    const setCtx = c => {
      if (!c){ ctxBar.hidden = true; root.querySelector('.ac-ctxline').textContent = 'Preenche checklists e relatórios pela conversa'; return; }
      ctxBar.hidden = false;
      ctxBar.innerHTML = `${ic(c.tipo === 'visita' ? 'notebook-pen' : 'list-checks')}<span><b>${esc(c.cliente)}</b> – ${esc(c.doc)}</span><button data-ac="swap">Trocar</button>`;
      root.querySelector('.ac-ctxline').textContent = c.inspecao;
      draw();
    };

    function start(){
      timers.forEach(clearTimeout); timers = []; flow = null; step = 'start'; setCtx(null);
      body.innerHTML = '';
      bot(`<p>Oi, Ana Paula. Me diga o que você quer preencher e depois conte o que viu, do seu jeito. Eu organizo nos itens certos e você confirma antes de salvar.</p>
        <div class="ac-starts">
          <button data-ac="go" data-k="checklist">${ic('list-checks')}<span><b>Preencher checklist</b><small>Respostas e comentários nos itens</small></span>${ic('chevron-right')}</button>
          <button data-ac="go" data-k="visita">${ic('notebook-pen')}<span><b>Preencher relatório de visita</b><small>Apontamentos por área e planos de ação</small></span>${ic('chevron-right')}</button>
          <button data-ac="go" data-k="resumo">${ic('calendar-check')}<span><b>Resumo do dia</b><small>Agenda, prazos e cobranças</small></span>${ic('chevron-right')}</button>
        </div>`);
    }

    /* 1) identifica cliente, inspeção e documento (HU_F8.2/F8.3 ação 1) */
    function choose(k){
      if (k === 'resumo'){
        me('Qual é o resumo do meu dia?');
        return typing(() => bot(`<p>Seu dia, 18/11:</p>
          <ul class="ac-sum">
            <li>${ic('map-pin')}<span><b>Padaria Central às 14h</b><small>Visita técnica – retorno dos planos da cozinha</small></span></li>
            <li class="late">${ic('clipboard-x')}<span><b>2 planos de ação vencidos</b><small>Nostra Pizzaria e Padaria Central</small></span></li>
            <li>${ic('wallet')}<span><b>R$ 200,00 em atraso</b><small>1 cobrança vencida</small></span></li>
          </ul>
          <p>Quer começar o checklist da Padaria Central?</p>
          <div class="ac-acts"><button class="btn btn-primary btn-sm" data-ac="go" data-k="checklist">Começar checklist</button></div>`));
      }
      flow = k; step = 'ctx';
      me(k === 'visita' ? 'Quero preencher o relatório de visita' : 'Quero preencher um checklist');
      const c = CTX[k];
      typing(() => bot(`<p>Encontrei este documento na visita de hoje. É esse?</p>
        <div class="ac-card ac-ctxcard">
          <dl><div><dt>Cliente</dt><dd>${esc(c.cliente)}</dd></div><div><dt>Inspeção</dt><dd>${esc(c.inspecao)}</dd></div><div><dt>Documento</dt><dd>${esc(c.doc)}</dd></div></dl>
          <div class="ac-acts"><button class="btn btn-primary btn-sm" data-ac="ctx-ok">É esse</button><button class="btn btn-outline btn-sm" data-ac="ctx-swap">Escolher outro</button></div>
        </div>`));
    }
    function ctxOk(){
      step = 'tell'; setCtx(CTX[flow]);
      me('É esse');
      typing(() => bot(`<p>Pode contar o que você viu. Fale como falaria com a equipe, eu separo por ${flow === 'visita' ? 'área' : 'item do checklist'}.</p>
        <button class="ac-example" data-ac="example">${ic('text-quote')}Usar um exemplo</button>`));
    }

    /* 2) organiza nos itens / áreas e 3) apresenta para revisão (HU_F8.4) */
    function told(text){
      step = 'review'; me(text);
      if (flow === 'checklist') typing(() => bot(`<p>Organizei assim no <b>Checklist padrão de limpeza</b>. Confira e corrija o que precisar:</p>
        <div class="ac-card ac-review">
          <div class="ac-rv-head"><b>Preparado para revisão</b><span>4 itens</span></div>
          ${[['8','As matérias-primas são usadas pela ordem de validade?','NC','Farinha com mofo e fora da validade no estoque.'],
             ['15','As áreas estão livres de pragas e de sinais da presença delas?','NC','Barata encontrada perto do rodapé da cozinha.'],
             ['4','Os funcionários utilizam uniformes adequados e limpos?','C',''],
             ['3','O descarte dos resíduos atende à legislação?','C','']].map(([n, q, a, c]) => `
            <div class="ac-item"><div class="ac-item-top"><p><b>${n}.</b> ${esc(q)}</p>${a === 'NC' ? `<span class="ac-ans nc">${ic('x')}Não conforme</span>` : `<span class="ac-ans c">${ic('check')}Conforme</span>`}</div>
            ${c ? `<p class="ac-cm"><span>Comentário</span>${esc(c)}</p>` : ''}</div>`).join('')}
          <p class="ac-rv-note">Os outros 23 itens continuam sem resposta.</p>
          <div class="ac-acts"><button class="btn btn-primary btn-sm" data-ac="confirm">${ic('check')}Confirmar e salvar</button><button class="btn btn-outline btn-sm" data-ac="fix">Corrigir</button></div>
        </div>`), 1100);
      else typing(() => bot(`<p>Separei por área no <b>Relatório de visita técnica</b>:</p>
        <div class="ac-card ac-review">
          <div class="ac-rv-head"><b>Preparado para revisão</b><span>3 áreas</span></div>
          ${[['Cozinha','Gordura acumulada embaixo da bancada de preparo.', true],['Estoque seco','Farinha com mofo em pote sem tampa.', true],['Área de atendimento','Ambiente limpo e vitrine refrigerada a 4 °C.', false]].map(([a, t, p], i) => `
            <div class="ac-item"><div class="ac-item-top"><p><b>${a}</b></p></div><p class="ac-ap">${esc(t)}</p>
            ${p ? `<button class="ac-link" data-ac="plan" data-i="${i}">${ic('list-plus')}Sugerir plano de ação</button><div class="ac-plan-slot" data-slot="${i}"></div>` : ''}</div>`).join('')}
          <div class="ac-acts"><button class="btn btn-primary btn-sm" data-ac="confirm">${ic('check')}Confirmar e salvar</button><button class="btn btn-outline btn-sm" data-ac="fix">Corrigir</button></div>
        </div>`), 1100);
    }
    const PLANS = [
      { what:'Limpar a estrutura da bancada e o piso embaixo dos equipamentos.', how:'No fim de cada turno, limpar com desengordurante e depois passar sanitizante clorado.', until:'25/11/2026' },
      { what:'Jogar fora a farinha estragada e guardar em recipiente com tampa.', how:'Descartar o pote, limpar a prateleira e usar potes com tampa e etiqueta de validade.', until:'19/11/2026' }
    ];
    function plan(i, btn){
      const slot = root.querySelector(`[data-slot="${i}"]`), p = PLANS[i];
      btn.remove();
      slot.innerHTML = `<dl class="ac-plan"><div><dt>O que fazer</dt><dd>${esc(p.what)}</dd></div><div><dt>Como fazer</dt><dd>${esc(p.how)}</dd></div><div><dt>Deve ser feito até</dt><dd>${p.until}</dd></div></dl>`;
      draw();
    }
    function confirm(){
      step = 'done';
      root.querySelectorAll('.ac-review .ac-acts').forEach(a => a.remove());
      const c = CTX[flow];
      me('Confirmar e salvar');
      typing(() => bot(`<div class="ac-saved">${ic('circle-check')}<span><b>Salvo em ${esc(c.doc)}</b><small>${esc(c.cliente)} – ${esc(c.inspecao)}</small></span></div>
        <p>O relatório continua em preenchimento. Para emitir, faça a revisão e a prévia da visita.</p>
        <div class="ac-acts"><a class="btn btn-primary btn-sm" href="${c.link}?voltar=assistente">${ic('external-link')}Abrir ${flow === 'visita' ? 'relatório' : 'checklist'}</a><button class="btn btn-outline btn-sm" data-ac="example2">Continuar contando</button></div>`), 700);
    }

    function send(){
      const t = ta.value.trim(); if (!t) return;
      ta.value = ''; ta.style.height = '';
      if (step === 'tell') return told(t);
      if (/resumo|dia|agenda/i.test(t)) return choose('resumo');
      if (/relat|visita/i.test(t)) return choose('visita');
      if (/check/i.test(t)) return choose('checklist');
      me(t); typing(() => bot('<p>Posso preencher um checklist, o relatório de uma visita ou te dar o resumo do dia. Qual deles?</p>'));
    }

    /* voz simulada: escreve a fala no campo, palavra por palavra */
    function mic(){
      const b = root.querySelector('.ac-mic');
      if (b.classList.contains('on')) return;
      const fala = step === 'tell' ? EXEMPLO[flow] : 'Qual é o resumo do meu dia?';
      b.classList.add('on'); ta.value = ''; ta.placeholder = 'Ouvindo...';
      const w = fala.split(' ');
      w.forEach((_, i) => timers.push(setTimeout(() => { ta.value = w.slice(0, i + 1).join(' '); grow(); }, 300 + i * 120)));
      timers.push(setTimeout(() => { b.classList.remove('on'); ta.placeholder = 'Conte o que você viu ou peça algo'; }, 400 + w.length * 120));
    }
    const grow = () => { ta.style.height = ''; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; };

    root.addEventListener('click', e => {
      const a = e.target.closest('[data-ac]'); if (!a) return;
      const k = a.dataset.ac;
      if (k === 'go') choose(a.dataset.k);
      else if (k === 'ctx-ok') ctxOk();
      else if (k === 'ctx-swap' || k === 'swap' || k === 'new') start();
      else if (k === 'example'){ ta.value = EXEMPLO[flow]; grow(); ta.focus(); }
      else if (k === 'example2'){ step = 'tell'; ta.focus(); }
      else if (k === 'plan') plan(+a.dataset.i, a);
      else if (k === 'confirm') confirm();
      else if (k === 'fix'){ step = 'tell'; ta.value = ''; ta.placeholder = 'Diga o que corrigir, por exemplo: o item 4 não se aplica'; ta.focus(); }
      else if (k === 'send') send();
      else if (k === 'mic') mic();
      else if (k === 'expand'){ app.classList.remove('chat-open'); go('assistente'); }
      else if (k === 'close') app.classList.remove('chat-open');
    });
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); send(); } });
    start();
  }

  window.AptChat = { mount };
})();
